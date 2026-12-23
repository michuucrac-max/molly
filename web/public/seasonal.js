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
  root.dataset.atmosphere = "minimal";
  root.dataset.animation = root.dataset.animation || "seasonal";
  root.dataset.buttonAnimation = "glow";
  root.dataset.background = "solid";
  root.dataset.particles = "subtle";
  root.dataset.seasonName = labels[season];
  root.style.removeProperty("--molly-season-image");
  root.style.removeProperty("--molly-season-background");
  root.dataset.oceanEvents = "true";

  const installParticles = () => {
    if (!document.body || document.getElementById("molly-season-particles")) return;
    if (root.dataset.animation === "none" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const optimized = root.dataset.optimization === "true";
    const mobile = window.matchMedia("(max-width: 760px)").matches;
    const host = document.createElement("div");
    host.id = "molly-season-particles";
    host.setAttribute("aria-hidden", "true");
    const random = (min, max) => min + Math.random() * (max - min);
    const addBubble = () => {
      const item = document.createElement("span");
      item.className = "molly-season-particle molly-water-bubble";
      item.style.setProperty("--x", random(0, 100) + "%");
      item.style.setProperty("--bubble-size", random(optimized ? 2.5 : 3, optimized ? 5 : 8) + "px");
      item.style.setProperty("--duration", random(optimized ? 48 : 26, optimized ? 68 : 48) + "s");
      item.style.setProperty("--delay", (-random(0, 55)) + "s");
      item.style.setProperty("--drift", random(-34, 34) + "px");
      item.style.setProperty("--bubble-opacity", String(random(.08, optimized ? .13 : .22)));
      host.append(item);
    };
    const addCreature = (kind, index) => {
      const item = document.createElement("span");
      item.className = "molly-underwater-creature molly-underwater-" + kind;
      const depth = kind === "surface-fish" ? random(5, 12)
        : kind === "fish" ? random(12, 30)
        : kind === "glow-fish" ? random(76, 92)
        : kind === "shark" ? random(72, 86)
        : kind === "jellyfish" ? random(42, 62)
        : kind === "ray" ? random(72, 90)
        : random(38, 58);
      item.dataset.depth = kind === "surface-fish" ? "surface"
        : kind === "fish" ? "upper-water"
        : kind === "glow-fish" || kind === "shark" || kind === "ray" ? "abyss" : "deepwater";
      item.style.setProperty("--y", depth + "%");
      const direction = Math.random() < .5 ? "right" : "left";
      item.dataset.direction = direction;
      if (kind === "fish" || kind === "surface-fish" || kind === "glow-fish") item.classList.add("molly-underwater-fish");
      item.style.left = direction === "right" ? "-20vw" : "120vw";
      item.style.setProperty("--travel-x", direction === "right" ? "145vw" : "-145vw");
      item.style.setProperty("--mid-x", (direction === "right" ? 1 : -1) * random(48, 88) + "vw");
      item.style.setProperty("--mid-y", random(-1.5, 1.5) + "vh");
      item.style.setProperty("--travel-y", random(-1, 1) + "vh");
      item.style.setProperty("--duration", random(
        kind === "shark" ? 72 : kind === "ray" ? 48 : kind === "jellyfish" ? 38 : 24,
        kind === "shark" ? 112 : kind === "ray" ? 76 : kind === "jellyfish" ? 64 : 48
      ) + "s");
      item.style.setProperty("--delay", (-random(0, 60)) + "s");
      item.style.setProperty("--scale", String(random(kind === "shark" ? .72 : .58, kind === "shark" ? 1.12 : 1.08)));
      item.style.setProperty("--opacity", String(random(kind === "shark" ? .10 : .20, kind === "shark" ? .18 : .38)));
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const viewBox = kind === "shark" ? "0 0 180 76"
        : kind === "jellyfish" ? "0 0 90 110"
        : kind === "ray" ? "0 0 150 88" : "0 0 110 58";
      svg.setAttribute("viewBox", viewBox);
      svg.setAttribute("focusable", "false");
      svg.setAttribute("aria-hidden", "true");
      const body = document.createElementNS("http://www.w3.org/2000/svg", "path");
      if (kind === "shark") {
        body.setAttribute("d", "M8 39 C28 13 83 9 130 31 L168 12 L158 39 L170 62 L130 47 C84 68 30 61 8 39 Z M77 20 L91 2 L107 25 Z");
      } else if (kind === "jellyfish") {
        body.setAttribute("d", "M12 49 C12 15 28 5 45 5 C63 5 79 17 79 49 C66 42 58 42 45 49 C31 42 23 42 12 49 Z M20 49 Q14 68 22 83 Q29 68 29 50 M37 49 Q31 76 39 99 Q47 76 45 50 M55 49 Q52 70 60 88 Q68 69 64 49 M70 49 Q68 67 76 79 Q83 64 78 48");
      } else if (kind === "ray") {
        body.setAttribute("d", "M6 35 C25 5 47 10 75 30 C103 10 126 5 144 35 C126 53 108 61 88 56 L75 82 L62 56 C42 61 23 53 6 35 Z");
      } else {
        body.setAttribute("d", "M8 29 C25 4 72 4 91 29 C72 54 25 54 8 29 Z M88 29 L108 9 L108 49 Z M47 9 L58 0 L66 13 Z");
      }
      body.setAttribute("fill", "currentColor");
      svg.append(body);
      if (kind !== "jellyfish" && kind !== "ray") {
        const eye = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        eye.setAttribute("cx", kind === "shark" ? "35" : "29");
        eye.setAttribute("cy", kind === "shark" ? "31" : "24");
        eye.setAttribute("r", kind === "shark" ? "2.2" : "1.8");
        eye.setAttribute("fill", "rgba(255,255,255,.9)");
        svg.append(eye);
      }
      item.append(svg);
      host.append(item);
    };

    const addMarineFlora = (kind, index) => {
      const item = document.createElement("span");
      item.className = "molly-marine-flora molly-marine-flora-" + kind;
      item.setAttribute("aria-hidden", "true");
      const groundY = kind === "kelp" ? random(82, 97)
        : kind === "seagrass" ? random(86, 98)
        : random(90, 99);
      item.style.setProperty("--flora-ground-y", groundY + "%");
      item.style.setProperty("--flora-x", random(4, 96) + "%");
      item.style.setProperty("--flora-scale", String(random(.72, 1.12)));
      item.style.setProperty("--flora-duration", random(7, 11) + "s");
      item.style.setProperty("--flora-delay", (-random(0, 7)) + "s");
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const viewBoxes = {
        kelp: "0 0 120 190",
        seagrass: "0 0 110 170",
        coral: "0 0 130 125",
        anemone: "0 0 110 110",
        reef: "0 0 150 92"
      };
      svg.setAttribute("viewBox", viewBoxes[kind]);
      svg.setAttribute("focusable", "false");
      svg.setAttribute("aria-hidden", "true");

      const filledShapes = {
        kelp: [
          "M55 188 C47 159 58 137 51 112 C43 86 46 57 35 30 C31 18 34 8 41 3 C49 17 47 31 48 43 C61 67 60 91 63 111 C72 88 79 72 75 51 C72 35 80 24 88 16 C95 29 89 44 85 57 C83 82 74 105 66 127 C63 151 69 170 64 188 Z",
          "M49 91 C29 83 20 67 19 51 C36 57 46 68 52 81 Z",
          "M65 139 C84 125 97 109 100 91 C81 99 69 112 63 129 Z"
        ],
        seagrass: [
          "M52 169 C29 143 16 98 8 35 C26 52 35 94 48 139 Z",
          "M54 169 C73 132 80 80 101 19 C107 52 87 124 61 169 Z",
          "M52 169 C39 138 42 101 35 67 C52 91 57 132 58 169 Z",
          "M57 169 C79 143 93 117 107 77 C106 115 84 151 64 169 Z",
          "M54 169 C49 137 58 104 67 82 C72 117 65 151 59 169 Z"
        ],
        reef: [
          "M4 88 C8 68 21 57 39 56 C43 37 61 27 80 37 C89 20 110 24 117 43 C136 44 147 60 146 88 Z",
          "M22 54 C18 44 25 35 36 37 C44 40 44 51 38 58 Z",
          "M106 47 C102 33 115 23 126 31 C135 37 132 48 124 54 Z"
        ]
      };
      const strokedBranches = {
        coral: [
          "M65 121 C60 96 37 82 37 51",
          "M65 121 C69 92 96 79 96 39",
          "M64 96 C43 86 44 65 49 47",
          "M69 84 C84 70 78 47 75 22",
          "M37 51 L22 34 M37 51 L49 32",
          "M96 40 L81 24 M96 40 L111 25"
        ],
        anemone: [
          "M55 105 C25 86 22 66 20 34",
          "M55 105 C36 81 40 57 35 18",
          "M55 105 C49 77 54 51 54 10",
          "M55 105 C65 80 65 55 75 19",
          "M55 105 C83 87 88 63 93 35",
          "M55 105 C28 92 15 80 8 61",
          "M55 105 C82 93 97 82 104 63"
        ]
      };
      const appendPath = (d, filled) => {
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", d);
        if (filled) {
          path.setAttribute("fill", "currentColor");
          path.setAttribute("stroke", "none");
        } else {
          path.setAttribute("fill", "none");
          path.setAttribute("stroke", "currentColor");
          path.setAttribute("stroke-width", kind === "coral" ? "9" : "6");
          path.setAttribute("stroke-linecap", "round");
          path.setAttribute("stroke-linejoin", "round");
        }
        svg.append(path);
      };
      for (const d of filledShapes[kind] || []) appendPath(d, true);
      for (const d of strokedBranches[kind] || []) appendPath(d, false);
      item.append(svg);
      host.append(item);
    };

    const bubbleCount = optimized ? 12 : mobile ? 20 : 34;
    const fishCount = optimized ? 3 : mobile ? 7 : 12;
    const surfaceFishCount = optimized ? 2 : mobile ? 4 : 7;
    const glowFishCount = optimized ? 1 : mobile ? 2 : 4;
    const sharkCount = optimized ? 0 : mobile ? 1 : 2;
    const jellyfishCount = optimized ? 1 : mobile ? 2 : 4;
    const rayCount = optimized ? 0 : mobile ? 1 : 2;
    const floraCounts = {
      kelp: optimized ? 2 : mobile ? 3 : 6,
      seagrass: optimized ? 3 : mobile ? 5 : 10,
      coral: optimized ? 2 : mobile ? 3 : 6,
      anemone: optimized ? 1 : mobile ? 2 : 5,
      reef: optimized ? 2 : mobile ? 3 : 7
    };
    for (let i = 0; i < bubbleCount; i++) addBubble();
    for (let i = 0; i < fishCount; i++) addCreature("fish", i);
    for (let i = 0; i < surfaceFishCount; i++) addCreature("surface-fish", i);
    for (let i = 0; i < glowFishCount; i++) addCreature("glow-fish", i);
    for (let i = 0; i < sharkCount; i++) addCreature("shark", i);
    for (let i = 0; i < jellyfishCount; i++) addCreature("jellyfish", i);
    for (let i = 0; i < rayCount; i++) addCreature("ray", i);
    for (const [kind, count] of Object.entries(floraCounts)) {
      for (let i = 0; i < count; i++) addMarineFlora(kind, i);
    }

    if (!optimized) {
      const shadow = document.createElement("div");
      shadow.className = "molly-underwater-ship";
      shadow.setAttribute("aria-hidden", "true");
      shadow.style.setProperty("--ship-duration", random(105, 145) + "s");
      shadow.style.setProperty("--ship-delay", (-random(0, 100)) + "s");
      const fishingLine = document.createElement("span");
      fishingLine.className = "molly-ship-fishing-line";
      fishingLine.setAttribute("aria-hidden", "true");
      const lure = document.createElement("span");
      lure.className = "molly-ship-lure";
      fishingLine.append(lure);
      shadow.append(fishingLine);
      host.append(shadow);
    }
    const addRandomOceanEvent = () => {
      if (document.visibilityState !== "visible") return;
      const kinds = ["whale", "school", "deep-ray", "dolphins", "turtle"];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const event = document.createElement("span");
      event.className = "molly-ocean-event molly-ocean-event-" + kind;
      event.setAttribute("aria-hidden", "true");
      const leftToRight = Math.random() < .5;
      event.dataset.direction = leftToRight ? "right" : "left";
      event.style.left = leftToRight ? "-42vw" : "112vw";
      const eventDepth = kind === "school" ? random(20, 35)
        : kind === "dolphins" ? random(29, 47)
        : kind === "whale" ? random(45, 63)
        : kind === "turtle" ? random(48, 70) : random(78, 92);
      event.dataset.depth = kind === "school" ? "upper-water"
        : kind === "dolphins" ? "midwater"
        : kind === "whale" || kind === "turtle" ? "deepwater" : "abyss";
      event.style.setProperty("--event-y", eventDepth + "%");
      event.style.setProperty("--event-travel", leftToRight ? "155vw" : "-155vw");
      event.style.setProperty("--event-mid", leftToRight ? "50vw" : "-50vw");
      event.style.setProperty("--event-mid-2", leftToRight ? "105vw" : "-105vw");
      event.style.setProperty("--event-face", leftToRight ? "1" : "-1");
      event.style.setProperty("--event-duration", random(kind === "whale" ? 44 : 24, kind === "whale" ? 58 : kind === "dolphins" ? 42 : 36) + "s");
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      const viewBox = kind === "whale" ? "0 0 360 150"
        : kind === "deep-ray" ? "0 0 180 100"
        : kind === "turtle" ? "0 0 125 100"
        : kind === "dolphins" ? "0 0 300 110" : "0 0 250 100";
      svg.setAttribute("viewBox", viewBox);
      svg.setAttribute("focusable", "false");
      svg.setAttribute("aria-hidden", "true");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      if (kind === "whale") {
        path.setAttribute("d", "M18 78 C42 37 105 24 181 36 C231 43 268 62 302 72 L345 39 L336 82 L351 119 L300 91 C252 117 202 126 145 116 C88 106 42 99 18 78 Z M150 39 L169 9 L195 41 Z");
      } else if (kind === "deep-ray") {
        path.setAttribute("d", "M8 46 C36 8 67 12 91 37 C116 12 147 8 172 46 C146 68 126 75 101 65 L90 97 L78 65 C51 75 29 68 8 46 Z");
      } else if (kind === "dolphins") {
        path.setAttribute("d", "M8 62 C26 35 57 31 91 43 L124 23 L117 48 L132 61 L94 55 C65 70 32 76 8 62 Z M151 82 C168 57 197 53 228 64 L260 45 L252 69 L267 83 L231 76 C204 89 174 94 151 82 Z");
      } else if (kind === "turtle") {
        path.setAttribute("d", "M30 49 C34 25 57 15 79 25 C98 33 100 57 82 70 C59 85 32 72 30 49 Z M34 39 L10 20 L22 48 M35 63 L12 83 L45 70 M78 32 L99 13 L91 43 M79 65 L103 83 L92 57 M91 47 C105 41 117 48 114 58 C108 67 97 61 91 47 Z");
      } else {
        path.setAttribute("d", "M8 26 C24 5 58 5 74 26 C58 47 24 47 8 26 Z M72 26 L91 9 L91 43 Z M104 52 C120 31 154 31 170 52 C154 73 120 73 104 52 Z M168 52 L187 35 L187 69 Z M53 78 C69 57 103 57 119 78 C103 99 69 99 53 78 Z M117 78 L136 61 L136 95 Z");
      }
      path.setAttribute("fill", "currentColor");
      svg.append(path);
      event.append(svg);
      host.append(event);
      event.addEventListener("animationend", () => event.remove(), { once: true });
    };
    const scheduleOceanEvent = () => {
      const delay = random(28_000, optimized ? 62_000 : 48_000);
      window.setTimeout(() => {
        addRandomOceanEvent();
        scheduleOceanEvent();
      }, delay);
    };
    document.body.append(host);
    window.setTimeout(addRandomOceanEvent, random(12_000, 24_000));
    scheduleOceanEvent();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", installParticles, { once: true });
  } else {
    installParticles();
  }
})();


// Bixie: iconos SVG transparentes, temáticos y con etiquetas siempre visibles.
(function installBixieThemedIcons(){
  const SVG_NS = "http://www.w3.org/2000/svg";
  const iconPaths = {
    save:'<path d="M5 3h12l4 4v14H3V3h2z"/><path d="M7 3v6h9V3M7 21v-8h10v8"/>',
    back:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-2"/>',
    door:'<path d="M5 21V4.8a2 2 0 0 1 1.5-1.9l9-2A2 2 0 0 1 18 2.8V21"/><path d="M3 21h18M14 11h.01"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    trash:'<path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6M14 11v6"/>',
    sparkle:'<path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
    star:'<path d="m12 2 2.5 6.5L21 11l-6.5 2.5L12 20l-2.5-6.5L3 11l6.5-2.5L12 2Z"/>',
    refresh:'<path d="M20 7v5h-5"/><path d="M4.8 9A7.5 7.5 0 0 1 18 6l2 1M4 17v-5h5"/><path d="M19.2 15A7.5 7.5 0 0 1 6 18l-2-1"/>',
    copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h2"/>',
    upload:'<path d="M12 16V3M7 8l5-5 5 5"/><path d="M4 15v5h16v-5"/>',
    download:'<path d="M12 3v13m-5-5 5 5 5-5"/><path d="M4 17v4h16v-4"/>',
    edit:'<path d="m4 16-.8 4.8L8 20l11.5-11.5a2.1 2.1 0 0 0-3-3L5 17"/><path d="m14.5 6.5 3 3"/>',
    flask:'<path d="M9 3h6M10 3v6l-5.5 9.2A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.8L14 9V3"/><path d="M8 15h8"/>',
    send:'<path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    key:'<circle cx="8" cy="15" r="5"/><path d="m12 11 8-8 2 2-2 2 2 2-3 3-2-2-3 3"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    play:'<path d="m8 5 12 7-12 7V5Z"/>',
    power:'<path d="M12 2v10"/><path d="M6.2 5.8a8 8 0 1 0 11.6 0"/>',
    block:'<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',
    eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 8v6m3-3h-6"/>',
    wrench:'<path d="M14.7 6.3a5 5 0 0 0-6.9 6.9L3 18l3 3 4.8-4.8a5 5 0 0 0 6.9-6.9l-3 3-3-3 3-3Z"/>',
    shield:'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
    ticket:'<path d="M3 7a2 2 0 0 0 0 4v2a2 2 0 0 0 0 4h18a2 2 0 0 0 0-4v-2a2 2 0 0 0 0-4H3Z"/><path d="M13 7v2m0 3v2m0 3v2"/>',
    heart:'<path d="M20.8 8.7c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.7 4.7 0 0 1 12 6.2a4.7 4.7 0 0 1 8.8 2.5Z"/>',
    gear:'<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1A8 8 0 0 1 7 13l-1.8-.3V9.9L7 9.6a8 8 0 0 1 .8-1.7L6.4 6.5l1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.4a8 8 0 0 1 .8 1.7l1.8.3v2.8l-1.8.3a8 8 0 0 1-.7 2Z"/>',
    globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    rocket:'<path d="M14 4c2-2 5-2 6-2 0 1 0 4-2 6l-6 6-4-4 6-6Z"/><path d="m8 10-4 1-2 4 6-1m6 2-1 4-4 2 1-6"/><circle cx="15.5" cy="6.5" r="1.2"/>',
    pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    wave:'<path d="M2 9c2.5-3 5.5-3 8 0s5.5 3 8 0 5.5-3 8 0M2 16c2.5-3 5.5-3 8 0s5.5 3 8 0 5.5-3 8 0"/>',
    fish:'<path d="M3 12c4-6 12-7 17-1l3-3v8l-3-3c-5 6-13 5-17-1Z"/><circle cx="9" cy="11" r="1" fill="currentColor" stroke="none"/>',
    moon:'<path d="M20.5 15.2A8.5 8.5 0 0 1 8.8 3.5 8.7 8.7 0 1 0 20.5 15.2Z"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    home:'<path d="m3 11 9-8 9 8v10H4V11Z"/><path d="M9 21v-7h6v7"/>',
    book:'<path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 0-4 0V4Z"/><path d="M8 4v16"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    flower:'<path d="M12 12c-4-6-9-2-5 2-7 4-1 9 5 4 6 5 12 0 5-4 4-4-1-8-5-2Z"/><circle cx="12" cy="14" r="1.5"/>'
  };
  const actionRules = [
    [/^(?:guardar|save)\b/,"save"],[/^(?:volver|regresar|back)\b/,"back"],
    [/^cerrar sesion\b/,"door"],[/^(?:cerrar|close|dismiss)\b/,"close"],
    [/^(?:eliminar|borrar|delete|remove)\b/,"trash"],[/^(?:anadir|agregar|add|crear otro|new)\b/,"sparkle"],
    [/^(?:actualizar|refrescar|refresh)\b/,"refresh"],[/^(?:copiar|copy)\b/,"copy"],
    [/^(?:publicar|publish)\b/,"upload"],[/^(?:cancelar|cancel)\b/,"close"],
    [/^(?:editar|edit)\b/,"edit"],[/^(?:probar|test)\b/,"flask"],
    [/^(?:restablecer|reset)\b/,"refresh"],[/^(?:enviar|send)\b/,"send"],
    [/^(?:seleccionar|select)\b/,"check"],[/^(?:comenzar|iniciar|login|continuar con discord)\b/,"key"],
    [/^completar verificacion\b/,"check"],[/^(?:comprobar|verificar)\b/,"search"],
    [/^(?:ejecutar|run)\b/,"play"],[/^(?:desactivar|disable)\b/,"power"],
    [/^(?:rechazar|decline)\b/,"block"],[/^(?:reintentar|retry)\b/,"refresh"],
    [/^(?:descargar|download)\b/,"download"],[/^(?:subir|upload)\b/,"upload"],
    [/^(?:mostrar|show)\b/,"eye"],[/^(?:registrar|register)\b/,"copy"],
    [/^(?:invitar|invite)\b/,"users"],[/^construir ejemplo\b/,"wrench"],
    [/^reemplazar y guardar\b/,"save"]
  ];
  const emojiIcons = new Map([
    ["🛡","shield"],["🎟","ticket"],["💜","heart"],["⚙","gear"],["✨","sparkle"],["✦","star"],
    ["♡","heart"],["➕","sparkle"],["❔","book"],["🌐","globe"],["💾","save"],["↩","back"],
    ["🚪","door"],["✕","close"],["🗑","trash"],["🧩","sparkle"],["🔄","refresh"],["📋","copy"],
    ["📤","upload"],["✖","close"],["✏","edit"],["🧪","flask"],["↺","refresh"],["📨","send"],
    ["☑","check"],["🔑","key"],["✅","check"],["🔎","search"],["▶","play"],["⏻","power"],
    ["🚫","block"],["🔁","refresh"],["⬇","download"],["⬆","upload"],["👁","eye"],["📝","copy"],
    ["👥","users"],["🛠","wrench"],["🚀","rocket"],["📌","pin"],["🌊","wave"],["🐟","fish"],
    ["🐠","fish"],["🐬","fish"],["🐋","fish"],["🌙","moon"],["☀","sun"],["🏠","home"],
    ["📖","book"],["📅","calendar"],["⏰","clock"],["🌸","flower"],["🔒","shield"],["🔓","shield"]
  ]);
  function createIcon(name, className="bixie-theme-icon"){
    const svg=document.createElementNS(SVG_NS,"svg");
    svg.setAttribute("viewBox","0 0 24 24");
    svg.setAttribute("fill","none");
    svg.setAttribute("stroke","currentColor");
    svg.setAttribute("stroke-width","1.8");
    svg.setAttribute("stroke-linecap","round");
    svg.setAttribute("stroke-linejoin","round");
    svg.setAttribute("focusable","false");
    svg.setAttribute("aria-hidden","true");
    svg.classList.add(className);
    svg.innerHTML=iconPaths[name]||iconPaths.sparkle;
    return svg;
  }
  function normalize(value){
    return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"")
      .replace(/^[←↩↪＋+✕×✓✔️\s]+/u,"").toLowerCase().replace(/\s+/g," ").trim();
  }
  function actionIconFor(label){
    const clean=normalize(label);
    return actionRules.find(([pattern])=>pattern.test(clean))?.[1]||"";
  }
  function applyActionIcons(){
    document.querySelectorAll("button,[role='button'],a.btn,a.button").forEach(element=>{
      if(element.querySelector("svg,img")||element.children.length)return;
      const label=String(element.textContent||"").replace(/\s+/g," ").trim();
      const icon=actionIconFor(label);
      if(!icon)return;
      if(element.dataset.bixieIconLabel===label&&element.dataset.bixieActionIcon===icon)return;
      const svg=createIcon(icon,"bixie-action-icon");
      const text=document.createElement("span");
      text.className="bixie-action-label";
      text.textContent=label;
      element.replaceChildren(svg,text);
      element.dataset.bixieIconLabel=label;
      element.dataset.bixieActionIcon=icon;
      element.classList.add("bixie-action-button");
      if(!element.hasAttribute("aria-label"))element.setAttribute("aria-label",label);
      if(!element.hasAttribute("title"))element.setAttribute("title",label);
    });
  }
  const emojiPattern=/(?:\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?|[↗↻↩✓✔✕×✦♡])/gu;
  const emojiDetection=/(?:\p{Extended_Pictographic}|[↗↻↩✓✔✕×✦♡])/u;
  const emojiSegmenter=typeof Intl!=="undefined"&&typeof Intl.Segmenter==="function"
    ?new Intl.Segmenter("es",{granularity:"grapheme"})
    :null;
  function iconForEmoji(token){
    const key=String(token||"").replace(/[\uFE0F\uFE0E\u200D\p{Emoji_Modifier}]/gu,"");
    return emojiIcons.get(key)||"sparkle";
  }
  function convertEmojiTextNode(node){
    const source=node.nodeValue||"",matches=[];
    if(emojiSegmenter){
      for(const part of emojiSegmenter.segment(source)){
        if(emojiDetection.test(part.segment))matches.push({index:part.index,token:part.segment});
      }
    }else{
      emojiPattern.lastIndex=0;
      let match;
      while((match=emojiPattern.exec(source)))matches.push({index:match.index,token:match[0]});
    }
    if(!matches.length)return;
    const fragment=document.createDocumentFragment();
    let last=0;
    for(const match of matches){
      if(match.index>last)fragment.append(document.createTextNode(source.slice(last,match.index)));
      fragment.append(createIcon(iconForEmoji(match.token)));
      last=match.index+match.token.length;
    }
    if(last<source.length)fragment.append(document.createTextNode(source.slice(last)));
    node.parentNode?.replaceChild(fragment,node);
  }
  function convertStaticEmojiText(){
    if(!document.body)return;
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{
      acceptNode(node){
        const parent=node.parentElement;
        if(!parent||parent.closest("script,style,textarea,input,select,option,code,pre,svg,[contenteditable='true'],.user-generated-content,.user-content,.update-copy,.bio,.profile-bio,.username,.user-name"))return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes=[];
    while(walker.nextNode())nodes.push(walker.currentNode);
    nodes.forEach(convertEmojiTextNode);
  }
  function apply(){
    applyActionIcons();
    convertStaticEmojiText();
  }
  function start(){
    if(!document.body||document.documentElement.dataset.bixieIconsReady==="true")return;
    document.documentElement.dataset.bixieIconsReady="true";
    apply();
    const observer=new MutationObserver(()=>{
      if(start.pending)return;
      start.pending=true;
      requestAnimationFrame(()=>{start.pending=false;apply();});
    });
    observer.observe(document.body,{subtree:true,childList:true,characterData:true});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
})();
