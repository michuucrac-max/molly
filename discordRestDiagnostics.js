const EMOJI_ROUTE_PATTERN = /\/guilds\/[^/]+\/emojis(?:\/|$)/i;

function getRoute(request = {}) {
  const route = request.route;
  const routeValue = typeof route === "string"
    ? route
    : route?.fullRoute || route?.bucketRoute || route?.path || route?.route || "";
  return String(request.fullRoute || routeValue || request.path || request.url || "");
}

function getRetryAfter(response = {}) {
  const headers = response.headers;
  const value = typeof headers?.get === "function"
    ? headers.get("retry-after")
    : headers?.["retry-after"] ?? headers?.["Retry-After"];
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function safeRequestDetails(request = {}) {
  return {
    method: String(request.method || "UNKNOWN").toUpperCase(),
    route: getRoute(request).split("?")[0].slice(0, 180) || "unknown"
  };
}

/**
 * Adds low-volume diagnostics for Discord REST emoji requests.
 * Never logs request bodies, headers other than Retry-After, credentials or raw debug messages.
 */
export function attachDiscordRestDiagnostics(rest, options = {}) {
  if (!rest || typeof rest.on !== "function") {
    throw new TypeError("Se requiere una instancia REST compatible con EventEmitter.");
  }

  const logger = options.logger || console;
  const now = typeof options.now === "function" ? options.now : Date.now;
  const startedAt = now();
  const listeners = [];

  const listen = (event, handler) => {
    rest.on(event, handler);
    listeners.push([event, handler]);
  };

  listen("response", (request = {}, response = {}) => {
    const details = safeRequestDetails(request);
    if (!EMOJI_ROUTE_PATTERN.test(details.route)) return;
    const status = Number(response.status ?? response.statusCode ?? response.status_code ?? 0) || null;
    logger.info?.("[BIXIE][REST][EMOJI] Respuesta HTTP de Discord.", {
      ...details,
      status,
      retryAfterMs: getRetryAfter(response),
      elapsedSinceDiagnosticsStartMs: Math.max(0, now() - startedAt)
    });
  });

  listen("rateLimited", (data = {}) => {
    const details = safeRequestDetails(data);
    const global = Boolean(data.global);
    if (!global && !EMOJI_ROUTE_PATTERN.test(details.route)) return;
    logger.warn?.("[BIXIE][REST][RATE-LIMIT] Discord aplicó un límite de solicitudes.", {
      ...details,
      global,
      retryAfterMs: Number(data.retryAfter ?? data.timeToReset ?? data.sublimitTimeout) || null,
      limit: Number(data.limit) || null,
      scope: String(data.scope || "unknown").slice(0, 40)
    });
  });

  listen("invalidRequestWarning", (data = {}) => {
    logger.warn?.("[BIXIE][REST] Aviso de solicitudes inválidas de Discord.", {
      count: Number(data.count) || null,
      remainingTimeMs: Number(data.remainingTime) || null
    });
  });

  listen("restDebug", message => {
    const value = String(message || "");

    // An initial 429 on an unknown bucket is reported through restDebug by
    // discord.js 14.25.x; the rateLimited event is used for known bucket waits.
    if (/Encountered unexpected 429 rate limit/i.test(value)) {
      const field = label => {
        const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\  listen("restDebug", message => {
    const value = String(message || "");
    const category = /rate.?limit|429/i.test(value)
      ? "rate-limit"
      : /retry|queue/i.test(value)
        ? "queue"
        : /timeout|socket|fetch|network|connect/i.test(value)
          ? "transport"
          : /request|response/i.test(value)
            ? "request"
            : null;
    if (!category) return;
    logger.info?.("[BIXIE][REST][DEBUG] Actividad interna REST.", {
      category,
      messageLength: value.length
    });
  });");
        return value.match(new RegExp("^\\s*" + escaped + "\\s*:\\s*(.+)$", "im"))?.[1]?.trim() || null;
      };
      const numberMs = label => {
        const raw = field(label);
        const match = raw && raw.match(/^(\\d+(?:\\.\\d+)?)\\s*ms$/i);
        return match ? Number(match[1]) : null;
      };
      logger.warn?.("[BIXIE][REST][429] Discord devolvió un límite inesperado; discord.js gestionará el reintento.", {
        global: field("Global") === null ? null : /^true$/i.test(field("Global")),
        method: field("Method")?.toUpperCase() || null,
        route: field("Bucket")?.slice(0, 180) || null,
        retryAfterMs: numberMs("Retry After"),
        sublimitTimeoutMs: numberMs("Sublimit"),
        scope: field("Scope")?.slice(0, 40) || null
      });
      return;
    }

    const wait = value.match(/Waiting (\\d+(?:\\.\\d+)?)ms for rate limit to pass/i);
    if (wait) {
      logger.info?.("[BIXIE][REST][QUEUE] Solicitud esperando que se libere su límite de ruta.", {
        waitMs: Number(wait[1])
      });
      return;
    }

    const globalWait = value.match(/Global rate limit hit, blocking all requests for (\\d+(?:\\.\\d+)?)ms/i);
    if (globalWait) {
      logger.warn?.("[BIXIE][REST][QUEUE] Discord aplicó un límite global.", {
        waitMs: Number(globalWait[1])
      });
      return;
    }

    const category = /rate.?limit|429/i.test(value)
      ? "rate-limit"
      : /retry|queue/i.test(value)
        ? "queue"
        : /timeout|socket|fetch|network|connect/i.test(value)
          ? "transport"
          : /request|response/i.test(value)
            ? "request"
            : null;
    if (!category) return;
    logger.info?.("[BIXIE][REST][DEBUG] Actividad interna REST.", {
      category,
      messageLength: value.length
    });
  });

  return () => {
    for (const [event, handler] of listeners) {
      if (typeof rest.off === "function") rest.off(event, handler);
      else rest.removeListener?.(event, handler);
    }
    listeners.length = 0;
  };
}
