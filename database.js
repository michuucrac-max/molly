// =========================================================
// 🐾 BIXIE • DISCORD-PRIMARY DOCUMENT STORAGE
// Encrypted Discord JSON documents are authoritative by default.
// PostgreSQL remains an optional secondary cache and migration fallback.
// =========================================================

import pg from "pg";
import fs from "node:fs";
import path from "node:path";
import { mirrorDiscordStoredJson, readDiscordStoredJson, flushDiscordJsonStorage, isDiscordJsonStorageReady } from "./discordJsonStorage.js";

const { Pool } = pg;
let pool = null;
let ready = false;
const discordBackfillsPending = new Set();

// Centralized write-behind queue: repeated updates to the same JSON document
// are coalesced and sent in one PostgreSQL statement.
const pendingJsonWrites = new Map();
// Keys requested before Discord became ready are retried after ClientReady.
// This avoids treating the startup window as a genuinely missing backup.
const deferredDiscordRecoveries = new Map();
const JSON_WRITE_DEBOUNCE_MS = 750;
const JSON_WRITE_MAX_WAIT_MS = 2500;
let jsonWriteTimer = null;
let jsonWriteMaxTimer = null;
let jsonWriteRetryTimer = null;
let jsonWriteInFlight = null;

function clearJsonWriteTimers() {
    if (jsonWriteTimer) clearTimeout(jsonWriteTimer);
    if (jsonWriteMaxTimer) clearTimeout(jsonWriteMaxTimer);
    jsonWriteTimer = null;
    jsonWriteMaxTimer = null;
    if (jsonWriteRetryTimer) clearTimeout(jsonWriteRetryTimer);
    jsonWriteRetryTimer = null;
}

function scheduleJsonWriteRetry() {
    if (jsonWriteRetryTimer || !pendingJsonWrites.size) return;
    jsonWriteRetryTimer = setTimeout(() => {
        jsonWriteRetryTimer = null;
        flushStoredJsonWrites().catch(error =>
            console.error("[BIXIE][DB] Reintento de escritura pendiente fallido:", error.message)
        );
    }, 10_000);
    jsonWriteRetryTimer.unref?.();
}

function scheduleJsonWriteFlush() {
    if (!jsonWriteMaxTimer) {
        jsonWriteMaxTimer = setTimeout(() => {
            jsonWriteMaxTimer = null;
            flushStoredJsonWrites().catch(error =>
                console.error("[BIXIE][DB] No se pudieron vaciar las escrituras agrupadas:", error.message)
            );
        }, JSON_WRITE_MAX_WAIT_MS);
        jsonWriteMaxTimer.unref?.();
    }
    if (jsonWriteTimer) clearTimeout(jsonWriteTimer);
    jsonWriteTimer = setTimeout(() => {
        jsonWriteTimer = null;
        flushStoredJsonWrites().catch(error =>
            console.error("[BIXIE][DB] No se pudieron vaciar las escrituras agrupadas:", error.message)
        );
    }, JSON_WRITE_DEBOUNCE_MS);
    jsonWriteTimer.unref?.();
}

const LEGACY_JSON_FILES = [
    "profile.json",
    "interactions.json",
    "external-interactions.json",
    "interaction-data.json",
    "interaction-links.json",
    "utility.json",
    "social-profiles.json",
    "updates-state.json",
    "release-notes.json",
    "economy-state.json",
    "economy-items.json",
    "economy-config.json",
    "molly-races.json",
    "multi-server-community.json",
    "server-tools-config.json",
    "community-config.json",
    "community-state.json",
    "molly-community-automation.json",
    "moderation-data.json",
    "tickets-state.json",
    "birthday-data.json",
    "community-engagement.json",
    "bot-profile-settings.json",
    "saved-embeds.json",
    "prefix-config.json",
    "status.json",
    "embed-templates.json",
    "tts-config.json",
    "molly-command-usage-v1"
];

const LEGACY_LOCAL_PATHS = {
    "community-config.json": [".molly-data/community-config.json", "community-config.json"],
    "community-state.json": [".molly-data/community-state.json", "community-state.json"],
    "birthday-data.json": [".molly-data/birthday-data.json", "birthday-data.json"],
    "molly-command-usage-v1": [".molly-data/command-usage.json"]
};

function storageBackend() {
    return String(process.env.BIXIE_STORAGE_BACKEND || "discord").trim().toLowerCase() === "postgres"
        ? "postgres"
        : "discord";
}

function discordMirrorEnabled() {
    return String(process.env.BIXIE_DISCORD_STORAGE_MODE || process.env.MOLLY_DISCORD_STORAGE_MODE || "shadow").toLowerCase() !== "off";
}

function isTombstone(value) {
    return Boolean(value && typeof value === "object" && value.__bixieStorageTombstone === 1);
}

export function isDatabaseReady() {
    // Feature modules must only treat the configured primary as ready.
    // A connected PostgreSQL cache must never imply Discord is available.
    return storageBackend() === "discord"
        ? isDiscordJsonStorageReady()
        : ready && Boolean(pool);
}

export function isPostgresReady() {
    return ready && Boolean(pool);
}

function normalizePostgresConnectionString(value) {
    try {
        const url = new URL(value);
        const sslMode = String(url.searchParams.get("sslmode") || "").toLowerCase();
        if (["prefer", "require", "verify-ca"].includes(sslMode)) {
            // pg-connection-string currently treats these as verify-full.
            // Make that behaviour explicit so a future major release cannot weaken it.
            url.searchParams.set("sslmode", "verify-full");
        }
        return url.toString();
    } catch {
        return value;
    }
}

export async function initializeDatabase() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
        console.info("[BIXIE][DB] Discord es la base principal. DATABASE_URL no está configurada; se omitirá la caché secundaria de PostgreSQL.");
        return false;
    }

    if (!pool) {
        pool = new Pool({
            connectionString: normalizePostgresConnectionString(connectionString),
            max: 5,
            idleTimeoutMillis: 30_000,
            connectionTimeoutMillis: 10_000,
            keepAlive: true
        });

        pool.on("error", error => {
            console.error("[BIXIE][DB] Error inesperado en el pool:", error.message);
            ready = false;
        });
    }

    try {
        await pool.query("SELECT 1");
        await pool.query(`
            CREATE TABLE IF NOT EXISTS molly_json_store (
                store_key TEXT PRIMARY KEY,
                value JSONB NOT NULL,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);
        // Repair an older/incompatible column definition without dropping rows.
        // The JSON store must use JSONB; convert scalar legacy SQL types safely.
        const valueColumn = await pool.query(`
            SELECT data_type
            FROM information_schema.columns
            WHERE table_schema = current_schema()
              AND table_name = 'molly_json_store'
              AND column_name = 'value'
            LIMIT 1
        `);
        const valueDataType = valueColumn.rows[0]?.data_type;
        if (valueDataType && valueDataType !== "jsonb") {
            const conversion = ["text", "character varying", "character"].includes(valueDataType)
                ? "value::jsonb"
                : "to_jsonb(value)";
            console.warn(`[BIXIE][DB] Ajustando molly_json_store.value de ${valueDataType} a JSONB sin eliminar registros.`);
            await pool.query(`ALTER TABLE molly_json_store ALTER COLUMN value TYPE JSONB USING ${conversion}`);
        }

        await pool.query(`
            CREATE TABLE IF NOT EXISTS molly_migrations (
                migration_key TEXT PRIMARY KEY,
                completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                details JSONB NOT NULL DEFAULT '{}'::jsonb
            )
        `);
        ready = true;

        await importLegacyJsonFiles();
        return true;
    } catch (error) {
        ready = false;
        console.error("[BIXIE][DB] No se pudo inicializar PostgreSQL:", error.message);
        return false;
    }
}

// One-time, non-destructive import: never overwrites a document already in PostgreSQL.
// Local JSON files remain untouched as a rollback copy while feature modules are migrated.
export async function importLegacyJsonFiles() {
    if (!ready || !pool) return { imported: 0, skipped: 0, errors: 0 };

    const migrationKey = "legacy-json-import-v4";
    const prior = await pool.query(
        "SELECT migration_key FROM molly_migrations WHERE migration_key = $1",
        [migrationKey]
    );
    if (prior.rowCount) {

        return { imported: 0, skipped: LEGACY_JSON_FILES.length, errors: 0, alreadyCompleted: true };
    }

    let imported = 0;
    let skipped = 0;
    let errors = 0;

    for (const filename of LEGACY_JSON_FILES) {
        const filePath = path.resolve(process.cwd(), filename);
        if (!fs.existsSync(filePath)) {
            skipped++;
            continue;
        }

        try {
            const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
            const result = await pool.query(
                `INSERT INTO molly_json_store (store_key, value, updated_at)
                 VALUES ($1, $2::jsonb, NOW())
                 ON CONFLICT (store_key) DO NOTHING`,
                [filename, JSON.stringify(parsed)]
            );
            if (result.rowCount) imported++;
            else skipped++;
        } catch (error) {
            errors++;
            console.error(`[BIXIE][DB] No se pudo importar ${filename}:`, error.message);
        }
    }

    // Do not mark this migration complete while any file failed. A later
    // restart can retry the missing documents; ON CONFLICT keeps prior data safe.
    if (errors === 0) {
        await pool.query(
            "INSERT INTO molly_migrations (migration_key, details) VALUES ($1, $2::jsonb) ON CONFLICT (migration_key) DO NOTHING",
            [migrationKey, JSON.stringify({ imported, skipped, errors, files: LEGACY_JSON_FILES })]
        );
        console.info("[BIXIE][DB] Importación local agrupada completada:", { imported, skipped, errors, migration: migrationKey });
    } else {
        console.error("[BIXIE][DB] La importación queda pendiente para reintentar los archivos fallidos.");
    }

    return { imported, skipped, errors, completed: errors === 0 };
}

async function readPostgresStoredJson(key) {
    if (!ready || !pool) return { found: false, value: undefined };
    if (pendingJsonWrites.has(String(key))) await flushStoredJsonWrites();
    const result = await pool.query(
        "SELECT value FROM molly_json_store WHERE store_key = $1",
        [String(key)]
    );
    return result.rows[0]?.value === undefined
        ? { found: false, value: undefined }
        : { found: true, value: result.rows[0].value };
}

function queuePostgresSecondaryWrite(key, serialized) {
    if (!ready || !pool) return false;
    const normalizedKey = String(key);
    const pending = pendingJsonWrites.get(normalizedKey) || { value: null, waiters: [] };
    pending.value = serialized;
    pendingJsonWrites.set(normalizedKey, pending);
    scheduleJsonWriteFlush();
    return true;
}

function scheduleDiscordBackfill(key, value) {
    const normalizedKey = String(key);
    if (discordBackfillsPending.has(normalizedKey)) return;
    discordBackfillsPending.add(normalizedKey);
    mirrorDiscordStoredJson(normalizedKey, value)
        .then(() => console.info("[BIXIE][DISCORD-DB] Documento heredado copiado a la base principal:", normalizedKey))
        .catch(error => console.error("[BIXIE][DISCORD-DB] No se pudo copiar el documento heredado:", normalizedKey, error.message))
        .finally(() => discordBackfillsPending.delete(normalizedKey));
}

async function persistRecoveredDiscordJson(key, value) {
    if (!ready || !pool) return false;
    const serialized = JSON.stringify(value);
    await pool.query(
        "INSERT INTO molly_json_store (store_key, value, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (store_key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()",
        [String(key), serialized]
    );
    return true;
}

export async function recoverDeferredDiscordStoredJson() {
    const entries = [...deferredDiscordRecoveries.entries()];
    const summary = {
        queued: entries.length,
        keys: entries.map(([key]) => key),
        attempted: 0,
        recovered: 0,
        backfilled: 0,
        missing: 0,
        deferred: 0,
        failed: 0,
        skipped: 0
    };
    if (!isDiscordJsonStorageReady()) {
        summary.deferred = entries.length;
        return summary;
    }

    for (const [key] of entries) {
        if (pendingJsonWrites.has(key)) {
            deferredDiscordRecoveries.delete(key);
            summary.skipped++;
            continue;
        }

        try {
            summary.attempted++;
            const remote = await readDiscordStoredJson(key);
            if (remote?.deferred) {
                summary.deferred++;
                continue;
            }
            if (remote?.found) {
                if (ready && pool) {
                    await persistRecoveredDiscordJson(key, remote.value);
                }
                deferredDiscordRecoveries.delete(key);
                summary.recovered++;
                continue;
            }

            // Discord remains authoritative. If this document exists only in the
            // previous PostgreSQL store, copy that exact value to Discord first.
            const legacy = await readPostgresStoredJson(key);
            if (legacy.found) {
                await mirrorDiscordStoredJson(key, legacy.value);
                deferredDiscordRecoveries.delete(key);
                summary.backfilled++;
            } else {
                deferredDiscordRecoveries.delete(key);
                summary.missing++;
            }
        } catch (error) {
            summary.failed++;
            console.warn("[BIXIE][DISCORD-DB] La recuperación diferida sigue pendiente para " + key + ":", error.message);
        }
    }

    return summary;
}

export async function getStoredJson(key, fallback = null) {
    const normalizedKey = String(key);

    if (storageBackend() === "discord") {
        let discordReadFailed = false;
        if (isDiscordJsonStorageReady()) {
            try {
                const remote = await readDiscordStoredJson(normalizedKey);
                if (remote?.found) {
                    return isTombstone(remote.value) ? fallback : remote.value;
                }
                if (remote?.deferred) deferredDiscordRecoveries.set(normalizedKey, fallback);
            } catch (error) {
                discordReadFailed = true;
                console.warn("[BIXIE][DISCORD-DB] No se pudo leer el documento principal; se consultará el respaldo sin sobrescribirlo:", normalizedKey, error.message);
            }
        } else {
            deferredDiscordRecoveries.set(normalizedKey, fallback);
        }

        const secondary = await readPostgresStoredJson(normalizedKey).catch(error => {
            console.warn("[BIXIE][DB] No se pudo consultar la caché secundaria:", normalizedKey, error.message);
            return { found: false };
        });
        if (secondary.found) {
            if (isTombstone(secondary.value)) return fallback;
            if (isDiscordJsonStorageReady() && !discordReadFailed) scheduleDiscordBackfill(normalizedKey, secondary.value);
            return secondary.value;
        }
        return fallback;
    }

    if (!ready || !pool) return fallback;
    const result = await readPostgresStoredJson(normalizedKey);
    if (result.found) return isTombstone(result.value) ? fallback : result.value;
    if (!discordMirrorEnabled()) return fallback;

    try {
        const remote = await readDiscordStoredJson(normalizedKey);
        if (remote?.found) {
            queuePostgresSecondaryWrite(normalizedKey, JSON.stringify(remote.value));
            return isTombstone(remote.value) ? fallback : remote.value;
        }
        if (remote?.deferred) deferredDiscordRecoveries.set(normalizedKey, fallback);
    } catch (error) {
        console.warn("[BIXIE][DB] No se pudo recuperar el documento desde Discord:", normalizedKey, error.message);
    }
    return fallback;
}

export async function importLegacyJsonFilesToDiscord() {
    if (!isDiscordJsonStorageReady()) {
        return { scanned: 0, existing: 0, imported: 0, missing: 0, failed: 0, deferred: true };
    }

    const summary = { scanned: 0, existing: 0, imported: 0, missing: 0, failed: 0 };
    const pendingImports = [];

    for (const filename of LEGACY_JSON_FILES) {
        summary.scanned++;
        try {
            const remote = await readDiscordStoredJson(filename);
            if (remote?.deferred) {
                summary.failed++;
                continue;
            }
            if (remote?.found) {
                summary.existing++;
                continue;
            }

            const source = await readPostgresStoredJson(filename);
            let value;
            if (source.found) {
                value = source.value;
            } else {
                const candidates = LEGACY_LOCAL_PATHS[filename] || [filename];
                const filePath = candidates
                    .map(candidate => path.resolve(process.cwd(), candidate))
                    .find(candidate => fs.existsSync(candidate));
                if (!filePath) {
                    summary.missing++;
                    continue;
                }
                value = JSON.parse(fs.readFileSync(filePath, "utf8"));
            }

            pendingImports.push(
                mirrorDiscordStoredJson(filename, value).then(() => {
                    summary.imported++;
                })
            );
        } catch (error) {
            summary.failed++;
            console.error("[BIXIE][DISCORD-DB] No se pudo migrar el documento legado " + filename + ":", error.message);
        }
    }

    // All eligible files are queued together; the storage layer coalesces writes
    // per key and edits an existing Bixie message rather than deleting it.
    const outcomes = await Promise.allSettled(pendingImports);
    summary.failed += outcomes.filter(result => result.status === "rejected").length;
    console.info("[BIXIE][DISCORD-DB] Migración inicial a Discord:", summary);
    return summary;
}

export function setStoredJson(key, value) {
    const normalizedKey = String(key);
    let serialized;
    try { serialized = JSON.stringify(value); }
    catch (error) { return Promise.reject(error); }

    if (storageBackend() === "discord") {
        // Discord receives the write first. PostgreSQL is refreshed only after
        // success, or used as a durable failover if Discord is temporarily down.
        return mirrorDiscordStoredJson(normalizedKey, JSON.parse(serialized)).then(() => {
            queuePostgresSecondaryWrite(normalizedKey, serialized);
            return true;
        }).catch(async discordError => {
            if (!ready || !pool) throw discordError;
            queuePostgresSecondaryWrite(normalizedKey, serialized);
            try {
                await flushStoredJsonWrites();
                console.warn("[BIXIE][DISCORD-DB] Discord no aceptó temporalmente " + normalizedKey + "; el cambio quedó guardado en PostgreSQL como respaldo y se reintentará la réplica.");
                return true;
            } catch (postgresError) {
                postgresError.cause ||= discordError;
                throw postgresError;
            }
        });
    }

    if (!ready || !pool) {
        return Promise.reject(new Error("PostgreSQL no está disponible y BIXIE_STORAGE_BACKEND=postgres."));
    }

    return new Promise((resolve, reject) => {
        const pending = pendingJsonWrites.get(normalizedKey) || { value: null, waiters: [] };
        pending.value = serialized;
        pending.waiters.push({ resolve, reject });
        pendingJsonWrites.set(normalizedKey, pending);
        scheduleJsonWriteFlush();
    });
}

export async function flushStoredJsonWrites() {
    clearJsonWriteTimers();
    if (jsonWriteInFlight) {
        await jsonWriteInFlight;
        if (pendingJsonWrites.size) return flushStoredJsonWrites();
        return true;
    }
    if (!pendingJsonWrites.size) return true;
    if (!pool) throw new Error("PostgreSQL no está disponible para vaciar las escrituras pendientes.");
    if (!ready) {
        try {
            await pool.query("SELECT 1");
            ready = true;
        } catch (error) {
            scheduleJsonWriteRetry();
            throw new Error("PostgreSQL sigue sin responder; las escrituras permanecen en cola: " + error.message);
        }
    }

    const batch = [...pendingJsonWrites.entries()];
    for (const [key] of batch) pendingJsonWrites.delete(key);

    const writeTask = (async () => {
        // Keep statements bounded while still collapsing many document writes.
        for (let offset = 0; offset < batch.length; offset += 100) {
            const chunk = batch.slice(offset, offset + 100);
            const values = [];
            const tuples = chunk.map(([key, entry], index) => {
                const base = index * 2;
                values.push(key, entry.value);
                return `($${base + 1}, $${base + 2}::jsonb, NOW())`;
            });
            await pool.query(
                `INSERT INTO molly_json_store (store_key, value, updated_at)
                 VALUES ${tuples.join(", ")}
                 ON CONFLICT (store_key)
                 DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
                values
            );
        }
    })();
    jsonWriteInFlight = writeTask;
    try {
        await writeTask;
        if (storageBackend() === "postgres" && discordMirrorEnabled()) {
            const results = await Promise.allSettled(batch.map(([key, entry]) =>
                mirrorDiscordStoredJson(key, JSON.parse(entry.value))
            ));
            const failed = results
                .map((result, index) => result.status === "rejected" ? batch[index][0] : null)
                .filter(Boolean);
            if (failed.length) {
                console.error("[BIXIE][DB] Réplica secundaria de Discord pendiente:", {
                    failedDocuments: failed.length,
                    keys: failed
                });
            }
        }
        for (const [, entry] of batch) for (const waiter of entry.waiters) waiter.resolve(true);
    } catch (error) {
        // Requeue failed snapshots so a transient database outage does not
        // silently discard the newest in-memory document state.
        for (const [key, entry] of batch) {
            for (const waiter of entry.waiters) waiter.reject(error);
            if (!pendingJsonWrites.has(key)) {
                pendingJsonWrites.set(key, { value: entry.value, waiters: [] });
            }
        }
        scheduleJsonWriteRetry();
        throw error;
    } finally {
        jsonWriteInFlight = null;
    }

    if (pendingJsonWrites.size) return flushStoredJsonWrites();
    return true;
}

export async function deleteStoredJson(key) {
    const normalizedKey = String(key);
    if (storageBackend() === "discord") {
        // Discord storage records are immutable history entries from the user's
        // perspective. A tombstone hides a document without deleting messages.
        const current = await getStoredJson(normalizedKey, null);
        if (current === null) return false;
        await setStoredJson(normalizedKey, {
            __bixieStorageTombstone: 1,
            deletedAt: new Date().toISOString()
        });
        return true;
    }
    if (!ready || !pool) return false;
    await flushStoredJsonWrites();
    const result = await pool.query(
        "DELETE FROM molly_json_store WHERE store_key = $1",
        [normalizedKey]
    );
    return result.rowCount > 0;
}

export async function closeDatabase() {
    // PostgreSQL legacy mode writes through PG then mirrors to Discord. In
    // Discord-primary mode the durable queue must be flushed before cache writes.
    if (storageBackend() === "postgres") {
        if (pool) {
            try { await flushStoredJsonWrites(); }
            catch (error) { console.error("[BIXIE][DB] Error al guardar PostgreSQL antes del cierre:", error.message); }
        }
        try { await flushDiscordJsonStorage(); }
        catch (error) { console.error("[BIXIE][DB] Error al replicar a Discord antes del cierre:", error.message); }
    } else {
        try { await flushDiscordJsonStorage(); }
        catch (error) { console.error("[BIXIE][DISCORD-DB] Error guardando la cola principal antes del cierre:", error.message); }
        if (pool) {
            try { await flushStoredJsonWrites(); }
            catch (error) { console.error("[BIXIE][DB] Error al guardar la caché secundaria antes del cierre:", error.message); }
        }
    }

    if (pool) {
        await pool.end();
        pool = null;
    }
    ready = false;
}

// Initialize PostgreSQL during module evaluation so feature modules that
// load their stores at startup see the database as ready before reading data.
// index.js may call initializeDatabase() again safely; the operation is idempotent.
try {
    await initializeDatabase();
} catch (error) {
    console.error("[BIXIE][DB] Inicialización temprana fallida:", error.message);
}
