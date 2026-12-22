// =========================================================
// 🐾 BIXIE • POSTGRESQL STORAGE
// Persistent JSON document storage and safe legacy import.
// Legacy files are retained until each feature is fully migrated.
// =========================================================

import pg from "pg";
import fs from "node:fs";
import path from "node:path";
import { mirrorDiscordStoredJson, readDiscordStoredJson } from "./discordJsonStorage.js";

const { Pool } = pg;
let pool = null;
let ready = false;

// Centralized write-behind queue: repeated updates to the same JSON document
// are coalesced and sent in one PostgreSQL statement.
const pendingJsonWrites = new Map();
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
    "utility.json",
    "social-profiles.json",
    "updates-state.json",
    "release-notes.json",
    "economy-state.json",
    "economy-items.json",
    "economy-config.json",
    "multi-server-community.json",
    "server-tools-config.json",
    "community-config.json",
    "community-state.json",
    "tickets-state.json",
    "community-engagement.json",
    "saved-embeds.json",
    "prefix-config.json",
    "status.json",
    "embed-templates.json"
];

export function isDatabaseReady() {
    return ready;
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
        console.warn("[BIXIE][DB] DATABASE_URL no está configurada. Se mantiene el almacenamiento local.");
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

    const migrationKey = "legacy-json-import-v3";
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
    } else {
        console.error("[BIXIE][DB] La importación queda pendiente para reintentar los archivos fallidos.");
    }

    return { imported, skipped, errors, completed: errors === 0 };
}

export async function getStoredJson(key, fallback = null) {
    const normalizedKey = String(key);
    if (!ready || !pool) {
        if (String(process.env.BIXIE_DISCORD_STORAGE_MODE || process.env.MOLLY_DISCORD_STORAGE_MODE || "shadow").toLowerCase() !== "off") {
            try {
                const remote = await readDiscordStoredJson(normalizedKey);
                if (remote.found) return remote.value;
            } catch (error) {
                console.warn("[BIXIE][DB] PostgreSQL no disponible y Discord no pudo recuperar " + normalizedKey + ":", error.message);
            }
        }
        return fallback;
    }
    if (pendingJsonWrites.has(normalizedKey)) await flushStoredJsonWrites();
    const result = await pool.query(
        "SELECT value FROM molly_json_store WHERE store_key = $1",
        [normalizedKey]
    );
    if (result.rows[0]?.value !== undefined) return result.rows[0].value;
    if (String(process.env.BIXIE_DISCORD_STORAGE_MODE || process.env.MOLLY_DISCORD_STORAGE_MODE || "shadow").toLowerCase() !== "off") {
        try {
            const remote = await readDiscordStoredJson(normalizedKey);
            if (remote.found) {
                const serialized = JSON.stringify(remote.value);
                await pool.query(
                    "INSERT INTO molly_json_store (store_key, value, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (store_key) DO NOTHING",
                    [normalizedKey, serialized]
                );
                console.warn("[BIXIE][DB] Documento recuperado desde el espejo cifrado de Discord:", normalizedKey);
                return remote.value;
            }
        } catch (error) {
            console.warn("[BIXIE][DB] No se pudo recuperar desde Discord; se usará el valor alternativo:", error.message);
        }
    }
    return fallback;
}

export function setStoredJson(key, value) {
    if (!ready || !pool) {
        return Promise.reject(new Error("PostgreSQL no está disponible; no se guardó el documento."));
    }
    const normalizedKey = String(key);
    let serialized;
    try { serialized = JSON.stringify(value); }
    catch (error) { return Promise.reject(error); }

    return new Promise((resolve, reject) => {
        const pending = pendingJsonWrites.get(normalizedKey) || { value: null, waiters: [] };
        // Keep only the newest complete snapshot for each document.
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
        if (String(process.env.BIXIE_DISCORD_STORAGE_MODE || process.env.MOLLY_DISCORD_STORAGE_MODE || "shadow").toLowerCase() !== "off") {
            for (const [key, entry] of batch) {
                mirrorDiscordStoredJson(key, JSON.parse(entry.value)).catch(error =>
                    console.error("[BIXIE][DB] Réplica Discord pendiente para " + key + ":", error.message)
                );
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
    if (!ready || !pool) return false;
    await flushStoredJsonWrites();
    const result = await pool.query(
        "DELETE FROM molly_json_store WHERE store_key = $1",
        [String(key)]
    );
    return result.rowCount > 0;
}

export async function closeDatabase() {
    if (!pool) return;
    try { await flushStoredJsonWrites(); }
    catch (error) { console.error("[BIXIE][DB] Error al guardar la cola antes del cierre:", error.message); }
    await pool.end();
    pool = null;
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
