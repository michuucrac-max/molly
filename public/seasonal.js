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