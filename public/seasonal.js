(() => {
  "use strict";
  const root = document.documentElement;
  const month = Number(new Intl.DateTimeFormat("en-US", { month: "numeric" }).format(new Date()));
  const season = month >= 3 && month <= 5 ? "spring"
    : month >= 6 && month <= 8 ? "summer"
    : month >= 9 && month <= 11 ? "autumn" : "winter";
  const labels = { spring: "Primavera", summer: "Verano", autumn: "Otoño", winter: "Invierno" };
  root.dataset.season = season;
  root.dataset.atmosphere = "seasonal";
  root.dataset.background = "seasonal";
  root.dataset.particles = "seasonal";
  root.dataset.seasonName = labels[season];
  root.style.setProperty("--molly-season-background", 'url("/assets/' + season + '.webp")');

  const install = () => {
    if (!document.body || document.getElementById("molly-seasonal-particles")) return;
    const canvas = document.createElement("canvas");
    canvas.id = "molly-seasonal-particles";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;opacity:.8;contain:strict";
    document.body.prepend(canvas);
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const rand = (min, max) => min + Math.random() * (max - min);
    let width = 1, height = 1, ratio = 1, particles = [], frame = 0, lastFrame = 0;
    const palette = {
      spring: ["rgba(255,190,220,.70)", "rgba(255,229,239,.76)", "rgba(245,177,208,.66)"],
      summer: ["rgba(255,226,151,.65)", "rgba(255,248,210,.72)", "rgba(172,227,255,.58)"],
      autumn: ["rgba(230,145,81,.72)", "rgba(188,91,59,.68)", "rgba(235,194,113,.68)"],
      winter: ["rgba(236,245,255,.82)", "rgba(203,224,255,.76)", "rgba(255,255,255,.88)"]
    }[season];
    function resize() {
      width = Math.max(1, innerWidth);
      height = Math.max(1, innerHeight);
      ratio = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.max(26, Math.min(84, Math.round(width * height / 19000)));
      particles = Array.from({ length: count }, () => ({
        x: rand(0, width), y: rand(0, height), size: rand(2, season === "winter" ? 5 : 7),
        speed: rand(.18, season === "summer" ? .7 : 1.15), drift: rand(-.32, .32),
        phase: rand(0, Math.PI * 2), rotation: rand(0, Math.PI * 2),
        spin: rand(-.012, .012), color: palette[Math.floor(Math.random() * palette.length)]
      }));
      draw(0);
    }
    function draw(time) {
      ctx.clearRect(0, 0, width, height);
      const elapsed = Math.min(32, Math.max(0, time - lastFrame));
      lastFrame = time;
      for (const p of particles) {
        const sway = Math.sin(time * .0007 + p.phase) * 1.15;
        const pulse = .66 + Math.sin(time * .001 + p.phase) * .22;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = season === "summer" ? pulse : .62 + pulse * .32;
        ctx.fillStyle = p.color;
        if (season === "summer") {
          ctx.shadowBlur = 10;
          ctx.shadowColor = p.color;
          ctx.beginPath(); ctx.arc(0, 0, p.size * .42, 0, Math.PI * 2); ctx.fill();
        } else if (season === "winter") {
          ctx.beginPath(); ctx.arc(0, 0, p.size * .45, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * (season === "spring" ? .48 : .66), p.size * (season === "spring" ? .85 : .43), 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        if (!reduce.matches) {
          p.x += p.drift * elapsed * .055 + sway * .05;
          p.y += p.speed * elapsed * .055;
          p.rotation += p.spin * elapsed;
          if (p.y > height + 14) { p.y = -14; p.x = rand(0, width); }
          if (p.x < -16) p.x = width + 12;
          if (p.x > width + 16) p.x = -12;
        }
      }
      if (!reduce.matches) frame = requestAnimationFrame(draw);
    }
    window.addEventListener("resize", resize, { passive: true });
    reduce.addEventListener?.("change", () => { cancelAnimationFrame(frame); lastFrame = 0; draw(performance.now()); });
    resize();
    if (!reduce.matches) frame = requestAnimationFrame(draw);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, { once: true });
  else install();
})();
