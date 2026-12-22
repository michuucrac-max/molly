import { readDiscordStoredJson } from "./discordJsonStorage.js";

export async function recoverDiscordStoredJson(key, fallback = null, { read = readDiscordStoredJson, persist = null } = {}) {
    const normalizedKey = String(key);
    if (typeof read !== "function") throw new TypeError("Se requiere una función de lectura del espejo Discord.");
    try {
        const remote = await read(normalizedKey);
        if (!remote?.found) return fallback;
        if (persist) {
            await persist(remote.value);
            console.warn("[BIXIE][DB] Documento recuperado desde el espejo cifrado de Discord:", normalizedKey);
        } else {
            console.warn("[BIXIE][DB] Documento leído desde Discord; PostgreSQL no está disponible para restaurarlo:", normalizedKey);
        }
        return remote.value;
    } catch (error) {
        console.warn("[BIXIE][DB] No se pudo recuperar desde Discord; se usará el valor alternativo:", error.message);
        return fallback;
    }
}
