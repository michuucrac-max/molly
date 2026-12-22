(() => {
  "use strict";
  const root = document.documentElement;
  // Recupera el calendario estacional original de Molly (hora de Nueva York),
  // pero usa las imágenes locales para no depender de enlaces temporales.
  const month = Number(new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    month: "numeric"
  }).format(new Date()));
  const season = month === 12 || month <= 2 ? "winter"
    : month <= 5 ? "spring"
    : month <= 8 ? "summer" : "autumn";
  const labels = { spring: "Primavera", summer: "Verano", autumn: "Otoño", winter: "Invierno" };
  const image = 'url("/assets/' + season + '.webp")';

  root.dataset.season = season;
  root.dataset.atmosphere = "seasonal";
  root.dataset.animation = root.dataset.animation || "seasonal";
  root.dataset.buttonAnimation = "glow";
  root.dataset.background = "seasonal";
  root.dataset.particles = "seasonal";
  root.dataset.seasonName = labels[season];
  root.style.setProperty("--molly-season-image", image);
  root.style.setProperty("--molly-season-background", image);

  const installParticles = () => {
    if (!document.body || document.getElementById("molly-season-particles")) return;
    if (root.dataset.animation === "none" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Partículas originales: nieve, pétalos, destellos y hojas según la estación.
    const symbols = {
      winter: ["❄", "✧", "❅"],
      spring: ["✿", "❀", "❁"],
      summer: ["✦", "✧", "☼"],
      autumn: ["🍂", "🍁", "✧"]
    };
    const glyphs = symbols[season];
    const optimized = root.dataset.optimization === "true";
    const count = optimized ? 8 : 24;
    const host = document.createElement("div");
    host.id = "molly-season-particles";
    host.setAttribute("aria-hidden", "true");

    for (let i = 0; i < count; i++) {
      const item = document.createElement("span");
      item.className = "molly-season-particle";
      item.textContent = glyphs[i % glyphs.length];
      item.style.setProperty("--x", (Math.random() * 100) + "%");
      item.style.setProperty("--size", (optimized ? 8 + Math.random() * 6 : 10 + Math.random() * 12) + "px");
      item.style.setProperty("--duration", (optimized ? 22 + Math.random() * 18 : 13 + Math.random() * 18) + "s");
      item.style.setProperty("--delay", (-Math.random() * 30) + "s");
      item.style.setProperty("--drift", (-70 + Math.random() * 140) + "px");
      item.style.setProperty("--spin", (Math.random() * 540 - 270) + "deg");
      item.style.setProperty("--alpha", String(optimized ? .35 : .7));
      host.append(item);
    }
    document.body.append(host);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", installParticles, { once: true });
  } else {
    installParticles();
  }
})();

// Bixie: sustituye acciones breves y reconocibles por iconos accesibles.
(function installBixieActionIcons(){
  const rules = [
    [/^(?:guardar|save)\b/, "💾"],
    [/^(?:volver|regresar|back)\b/, "↩️"],
    [/^cerrar sesion\b/, "🚪"],
    [/^(?:cerrar|close|dismiss)\b/, "✕"],
    [/^(?:eliminar|borrar|delete|remove)\b/, "🗑️"],
    [/^(?:anadir|agregar|add|crear otro|new)\b/, "➕"],
    [/^(?:actualizar|refrescar|refresh)\b/, "🔄"],
    [/^(?:copiar|copy)\b/, "📋"],
    [/^(?:publicar|publish)\b/, "📤"],
    [/^(?:cancelar|cancel)\b/, "✖️"],
    [/^(?:editar|edit)\b/, "✏️"],
    [/^(?:probar|test)\b/, "🧪"],
    [/^(?:restablecer|reset)\b/, "↺"],
    [/^(?:enviar|send)\b/, "📨"],
    [/^(?:seleccionar|select)\b/, "☑️"],
    [/^(?:comenzar|iniciar|login|iniciar sesion|continuar con discord)\b/, "🔑"],
    [/^completar verificacion\b/, "✅"],
    [/^(?:comprobar|verificar)\b/, "🔎"],
    [/^(?:ejecutar|run)\b/, "▶️"],
    [/^(?:desactivar|disable)\b/, "⏻"],
    [/^(?:rechazar|decline)\b/, "🚫"],
    [/^(?:reintentar|retry)\b/, "🔁"],
    [/^(?:descargar|download)\b/, "⬇️"],
    [/^(?:subir|upload)\b/, "⬆️"],
    [/^(?:mostrar|show)\b/, "👁️"],
    [/^(?:registrar|register)\b/, "📝"],
    [/^(?:invitar|invite)\b/, "➕"],
    [/^construir ejemplo\b/, "🛠️"],
    [/^reemplazar y guardar\b/, "🔁"]
  ];

  function iconFor(label){
    const normalized = label.normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/^[←↩↪＋+✕×✓✔️\s]+/u, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
    if (!normalized || /^\p{Extended_Pictographic}/u.test(normalized)) return "";
    const match = rules.find(([pattern]) => pattern.test(normalized));
    return match ? match[1] : "";
  }

  function apply(){
    document.querySelectorAll("button,[role='button'],a.btn,a.button").forEach(element => {
      if (element.querySelector("svg,img") || element.children.length) return;
      const label = (element.textContent || "").replace(/\s+/g, " ").trim();
      const icon = iconFor(label);
      if (!icon) {
        if (element.classList.contains("molly-icon-action") && element.dataset.mollyIconLabel !== label) {
          element.classList.remove("molly-icon-action");
          element.removeAttribute("data-molly-icon");
          if (element.dataset.mollyIconAddedAria === "true") element.removeAttribute("aria-label");
          if (element.dataset.mollyIconAddedTitle === "true") element.removeAttribute("title");
          delete element.dataset.mollyIconLabel;
          delete element.dataset.mollyIconAddedAria;
          delete element.dataset.mollyIconAddedTitle;
        }
        return;
      }
      if (element.dataset.mollyIconLabel === label && element.dataset.mollyIcon === icon) return;
      element.dataset.mollyIconLabel = label;
      element.dataset.mollyIcon = icon;
      element.setAttribute("data-molly-icon", icon);
      element.classList.add("molly-icon-action");
      if (!element.hasAttribute("aria-label")) {
        element.setAttribute("aria-label", label);
        element.dataset.mollyIconAddedAria = "true";
      }
      if (!element.hasAttribute("title")) {
        element.setAttribute("title", label);
        element.dataset.mollyIconAddedTitle = "true";
      }
    });
  }

  function start(){
    if (!document.body) return;
    apply();
    const observer = new MutationObserver(() => {
      if (start.pending) return;
      start.pending = true;
      requestAnimationFrame(() => {
        start.pending = false;
        apply();
      });
    });
    observer.observe(document.body, {subtree:true,childList:true,characterData:true});
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, {once:true});
  } else {
    start();
  }
})();
