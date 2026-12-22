import { readDiscordStoredJson } from "./discordJsonStorage.js";

export async function recoverDiscordStoredJson(key, fallback = null, {
    read = readDiscordStoredJson,
    persist = null,
    onDeferred = null,
    onMissing = null,
    onFound = null
} = {}) {
    const normalizedKey = String(key);
    if (typeof read !== "function") throw new TypeError("Se requiere una función de lectura del espejo Discord.");
    try {
        const remote = await read(normalizedKey);
        // A database module can request a document while the Discord client is
        // still starting. That is not the same as a missing backup: keep the
        // key queued so the ready handler can retry it after both services start.
        if (remote?.deferred) {
            onDeferred?.(normalizedKey);
            return fallback;
        }
        if (!remote?.found) {
            onMissing?.(normalizedKey);
            return fallback;
        }
        if (persist) {
            await persist(remote.value);
            console.warn("[BIXIE][DB] Documento recuperado desde el espejo cifrado de Discord:", normalizedKey);
        } else {
            onFound?.(normalizedKey, remote.value);
            console.warn("[BIXIE][DB] Documento leído desde Discord; PostgreSQL no está disponible para restaurarlo:", normalizedKey);
        }
        return remote.value;
    } catch (error) {
        console.warn("[BIXIE][DB] No se pudo recuperar desde Discord; se usará el valor alternativo:", error.message);
        return fallback;
    }
}
