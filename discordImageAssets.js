export const BIXIE_IMAGE_CHANNEL_ID = "1567006532531658794";

export const BIXIE_IMAGE_ASSETS = Object.freeze({
  bumpReminder: Object.freeze({
    attachmentId: "1585645749172043776",
    fallbackUrl: "https://cdn.discordapp.com/attachments/1567006532531658794/1585645749172043776/Gato_chibi_anuncia_un_Bixie_bump.png?ex=6b2e6b2e&is=6b2d19ae&hm=7e4d358abf36dd14461cc8675496e20c7016442f32704c3646b6c5eb64b86a31"
  }),
  bumpThanks: Object.freeze({
    attachmentId: "1585645750388264970",
    fallbackUrl: "https://cdn.discordapp.com/attachments/1567006532531658794/1585645750388264970/Gatito_kawaii_agradeciendo_a_la_comunidad.png?ex=6b2e6b2e&is=6b2d19ae&hm=a3dbb388f3e4adf63c0fb4b3413361858b1d3596803bd392333e6dc7afba128a"
  }),
  honeypot: Object.freeze({
    attachmentId: "1585645749721505974",
    legacyAttachmentIds: Object.freeze(["1585057676994412644"]),
    fallbackUrl: "https://cdn.discordapp.com/attachments/1567006532531658794/1585645749721505974/Gatita_sonando_con_miel.png?ex=6b2e6b2e&is=6b2d19ae&hm=26c6f5222a2fefc81713e0d37fccf2a3102b70d1843447d0bfa041406f3c1270"
  })
});

// Discord attachment URLs are signed and expire. Refresh them from the source
// channel so long-lived embeds never depend on a stale ex/is/hm query string.
export function createDiscordAttachmentAssetResolver({
  channelId = BIXIE_IMAGE_CHANNEL_ID,
  assets = BIXIE_IMAGE_ASSETS,
  cacheTtlMs = 15 * 60_000,
  maxPages = 3
} = {}) {
  let cachedUrls = new Map();
  let expiresAt = 0;
  let refreshPromise = null;

  async function refresh(client) {
    if (!refreshPromise) {
      refreshPromise = (async () => {
        const channel = client?.channels?.cache?.get?.(String(channelId))
          || await client?.channels?.fetch?.(String(channelId));
        if (!channel?.messages?.fetch) {
          throw new Error("El canal de imágenes no está disponible o Bixie no puede leer su historial.");
        }

        const wanted = new Set(Object.values(assets).map(asset => String(asset.attachmentId)));
        for (const asset of Object.values(assets)) {
          for (const legacyId of asset.legacyAttachmentIds || []) wanted.add(String(legacyId));
        }
        const next = new Map();
        let before;
        for (let page = 0; page < Math.max(1, Math.min(5, Number(maxPages) || 3)); page++) {
          const messages = await channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
          for (const message of messages.values()) {
            for (const attachment of message.attachments?.values?.() || []) {
              if (wanted.has(String(attachment.id)) && attachment.url) {
                next.set(String(attachment.id), String(attachment.url));
              }
            }
          }
          if ([...wanted].every(id => next.has(id)) || messages.size < 100) break;
          const oldest = [...messages.values()].at(-1);
          if (!oldest?.id || oldest.id === before) break;
          before = oldest.id;
        }
        cachedUrls = next;
        expiresAt = Date.now() + cacheTtlMs;
        return next;
      })().finally(() => { refreshPromise = null; });
    }
    return refreshPromise;
  }

  return async function resolveDiscordAttachmentAsset(client, assetName) {
    const asset = assets[assetName];
    if (!asset) throw new Error("Recurso de imagen de Bixie desconocido: " + assetName);
    if (Date.now() >= expiresAt) {
      try {
        await refresh(client);
      } catch (error) {
        // Retry soon if access was temporarily unavailable; keep the supplied
        // URL as a short-lived fallback instead of breaking the Discord notice.
        expiresAt = Date.now() + 60_000;
        console.warn("[BIXIE][ASSETS] No se pudo renovar el enlace de " + assetName + ":", error?.message || error);
      }
    }
    const current = cachedUrls.get(String(asset.attachmentId));
    if (current) return current;
    for (const legacyId of asset.legacyAttachmentIds || []) {
      const legacy = cachedUrls.get(String(legacyId));
      if (legacy) return legacy;
    }
    return asset.fallbackUrl;
  };
}

export const resolveBixieImageAsset = createDiscordAttachmentAssetResolver();
