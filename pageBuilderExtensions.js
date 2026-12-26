const VALID_EXTENSION_IDS = new Set([
  "motion-reveal", "gradient-heading", "faq-section", "media-optimizer",
  "emoji-divider", "sticker-gallery", "safe-external-links", "reading-progress"
]);
const VALID_POSITIONS = new Set(["before", "after", "inside-start", "inside-end", "page-start", "page-end"]);
const cleanText = (value, max = 240) => String(value ?? "")
  .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim().slice(0, max);
const safeImageUrl = value => {
  try {
    const url = new URL(String(value || "").trim());
    return url.protocol === "https:" ? url.href.slice(0, 700) : "";
  } catch { return ""; }
};
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const SAFE_SELECTOR = /^body(?:\s*>\s*[a-z][a-z0-9-]*(?::nth-of-type\([1-9][0-9]{0,3}\))?)*$/i;

export function sanitizePageExtensions(input) {
  const result = [];
  const seen = new Set();
  for (const value of (Array.isArray(input) ? input : []).slice(0, 24)) {
    const id = cleanText(value?.id, 48);
    if (!VALID_EXTENSION_IDS.has(id)) continue;
    const rawSelector = cleanText(value?.selector, 240);
    if (rawSelector && !SAFE_SELECTOR.test(rawSelector)) continue;
    const selector = rawSelector;
    const placementKey = id + "|" + selector;
    if (seen.has(placementKey)) continue;
    const position = VALID_POSITIONS.has(value?.position) ? value.position : "page-end";
    const raw = value?.settings && typeof value.settings === "object" ? value.settings : {};
    const settings = {
      title: cleanText(raw.title, 90),
      text: cleanText(raw.text, 700),
      emoji: cleanText(raw.emoji, 16) || "✨",
      stickers: (Array.isArray(raw.stickers) ? raw.stickers : [])
        .slice(0, 8).map(safeImageUrl).filter(Boolean)
    };
    result.push({ id, selector, position, settings });
    seen.add(placementKey);
  }
  return result;
}

function extensionMarkup(item) {
  const title = escapeHtml(item.settings.title || "Preguntas frecuentes");
  const text = escapeHtml(item.settings.text || "Consulta las respuestas a las dudas más habituales.");
  if (item.id === "faq-section") {
    return '<section class="bixie-ext-faq" data-bixie-extension="faq-section"><h2>' + title +
      '</h2><details><summary>¿Cómo funciona este sitio?</summary><p>' + text +
      '</p></details><details><summary>¿Dónde puedo obtener más información?</summary><p>Actualiza esta respuesta desde la configuración de la extensión.</p></details></section>';
  }
  if (item.id === "emoji-divider") {
    return '<div class="bixie-ext-emoji-divider" data-bixie-extension="emoji-divider" aria-label="Separador decorativo"><span>' +
      escapeHtml(item.settings.emoji || "✨") + '</span></div>';
  }
  if (item.id === "sticker-gallery") {
    const stickers = item.settings.stickers.length
      ? item.settings.stickers.map((url, index) => '<figure><img loading="lazy" decoding="async" src="' +
        escapeHtml(url) + '" alt="Sticker ' + (index + 1) + '"></figure>').join("")
      : '<span class="bixie-ext-sticker-placeholder" aria-hidden="true">' +
        escapeHtml(item.settings.emoji || "✨") + '</span><span class="bixie-ext-sticker-placeholder" aria-hidden="true">🌟</span>';
    return '<section class="bixie-ext-stickers" data-bixie-extension="sticker-gallery"><h2>' +
      escapeHtml(item.settings.title || "Stickers") + '</h2><div>' + stickers + '</div></section>';
  }
  if (item.id === "reading-progress") {
    return '<div class="bixie-ext-reading-progress" data-bixie-extension="reading-progress" role="progressbar" aria-label="Progreso de lectura" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div>';
  }
  return "";
}

export function buildPageExtensionRuntime(input) {
  const extensions = sanitizePageExtensions(input);
  if (!extensions.length) return { css: "", script: "" };
  const css = [
    ".bixie-ext-motion{opacity:0;transform:translateY(18px);transition:opacity .65s ease,transform .65s cubic-bezier(.2,.7,.2,1)}",
    ".bixie-ext-motion.is-visible{opacity:1;transform:translateY(0)}",
    ".bixie-ext-gradient-heading{background:linear-gradient(100deg,#647fe0,#a27ad8 55%,#d38cb9);background-clip:text;-webkit-background-clip:text;color:transparent!important}",
    ".bixie-ext-faq,.bixie-ext-stickers{margin:28px 0;padding:22px;border:1px solid #8b91b633;border-radius:16px;background:#8994b00c}",
    ".bixie-ext-faq h2,.bixie-ext-stickers h2{margin:0 0 14px}",
    ".bixie-ext-faq details{padding:13px 0;border-top:1px solid #8b91b633}.bixie-ext-faq summary{cursor:pointer;font-weight:700}.bixie-ext-faq details p{margin:8px 0 0;line-height:1.65}",
    ".bixie-ext-emoji-divider{display:flex;align-items:center;gap:14px;margin:28px 0;color:inherit}.bixie-ext-emoji-divider:before,.bixie-ext-emoji-divider:after{content:'';height:1px;flex:1;background:currentColor;opacity:.2}.bixie-ext-emoji-divider span{font-size:1.4rem}",
    ".bixie-ext-stickers>div{display:flex;flex-wrap:wrap;gap:12px;align-items:center}.bixie-ext-stickers figure{margin:0;width:clamp(76px,13vw,128px);height:clamp(76px,13vw,128px);display:grid;place-items:center}.bixie-ext-stickers img{max-width:100%;max-height:100%;object-fit:contain}.bixie-ext-sticker-placeholder{display:grid;place-items:center;width:86px;height:86px;border-radius:22px;background:#8c95b31c;font-size:2.5rem}",
    ".bixie-ext-reading-progress{position:fixed;z-index:2147483000;inset:0 0 auto;height:4px;background:transparent;pointer-events:none}.bixie-ext-reading-progress span{display:block;width:0;height:100%;background:linear-gradient(90deg,#6b87e8,#bc8de0);transition:width .12s linear}",
    "@media(prefers-reduced-motion:reduce){.bixie-ext-motion{opacity:1;transform:none;transition:none}}"
  ].join("\n");
  const entries = extensions.map(item => ({ ...item, html: extensionMarkup(item) }));
  const runtime = function(items) {
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const query = selector => { try { return selector ? document.querySelector(selector) : null; } catch { return null; } };
    const insert = item => {
      const target = query(item.selector);
      const host = document.querySelector("main") || document.body;
      if (!item.html) return;
      const template = document.createElement("template");
      template.innerHTML = item.html;
      const node = template.content.firstElementChild;
      if (!node) return;
      if (target && item.position === "before") target.before(node);
      else if (target && item.position === "inside-start") target.prepend(node);
      else if (target && item.position === "inside-end") target.append(node);
      else if (target && item.position === "after") target.after(node);
      else if (item.position === "page-start") host.prepend(node);
      else host.append(node);
      if (item.id === "reading-progress") {
        const bar = node.querySelector("span");
        const update = () => {
          const max = document.documentElement.scrollHeight - window.innerHeight;
          const value = max > 0 ? Math.max(0, Math.min(100, window.scrollY / max * 100)) : 0;
          bar.style.width = value + "%";
          node.setAttribute("aria-valuenow", String(Math.round(value)));
        };
        window.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update, { passive: true });
        update();
      }
    };
    for (const item of items) {
      if (item.id === "motion-reveal") {
        const nodes = item.selector ? [query(item.selector)].filter(Boolean)
          : [...document.querySelectorAll("main > header, main > section, main > article")];
        if (reduced || !("IntersectionObserver" in window)) nodes.forEach(node => node.classList.add("is-visible"));
        else {
          const observer = new IntersectionObserver(records => records.forEach(record => {
            if (record.isIntersecting) {
              record.target.classList.add("is-visible");
              observer.unobserve(record.target);
            }
          }), { threshold: .12 });
          nodes.forEach(node => { node.classList.add("bixie-ext-motion"); observer.observe(node); });
        }
      } else if (item.id === "gradient-heading") {
        const nodes = item.selector ? [query(item.selector)].filter(Boolean)
          : [...document.querySelectorAll("main h1, main h2, main h3")];
        nodes.forEach(node => node.classList.add("bixie-ext-gradient-heading"));
      } else if (item.id === "media-optimizer") {
        const optimize = root => {
          (root.matches && root.matches("img,video") ? [root] : []).concat(root.querySelectorAll ? [...root.querySelectorAll("img,video")] : [])
            .forEach(node => {
              if (node.tagName === "IMG") { node.loading = "lazy"; node.decoding = "async"; }
              if (node.tagName === "VIDEO") { node.loading = "lazy"; node.preload = "none"; }
            });
        };
        optimize(document);
        new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
          if (node.nodeType === 1) optimize(node);
        }))).observe(document.documentElement, { childList: true, subtree: true });
      } else if (item.id === "safe-external-links") {
        document.querySelectorAll('a[href^="https://"]').forEach(anchor => {
          try {
            const url = new URL(anchor.href, location.href);
            if (url.origin !== location.origin && anchor.target === "_blank") {
              const rel = new Set((anchor.rel || "").split(/\s+/).filter(Boolean));
              rel.add("noopener"); rel.add("noreferrer");
              anchor.rel = [...rel].join(" ");
            }
          } catch {}
        });
      } else {
        insert(item);
      }
    }
  };
  const script = "(" + runtime.toString() + ")(" + JSON.stringify(entries).replace(/</g, "\\u003c") + ");";
  return { css, script };
}
