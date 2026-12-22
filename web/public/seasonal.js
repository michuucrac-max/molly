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
  root.style.setProperty("--molly-season-image", "none");
  root.style.setProperty("--molly-season-background", "none");

  const installParticles = () => {
    if (!document.body || document.getElementById("molly-season-particles")) return;
    if (root.dataset.animation === "none" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const optimized = root.dataset.optimization === "true";
    const mobile = window.matchMedia("(max-width: 760px)").matches;
    const host = document.createElement("div");
    host.id = "molly-season-particles";
    host.setAttribute("aria-hidden", "true");
    const updateDocumentHeight = () => {
      const height = Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight,
        document.documentElement.offsetHeight,
        window.innerHeight
      );
      host.style.setProperty("--bixie-document-height", height + "px");
      host.style.height = height + "px";
    };
    updateDocumentHeight();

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
      const depth = kind === "surface-fish" ? random(9, 27)
        : kind === "shark" ? random(80, 88)
        : kind === "jellyfish" || kind === "ray" ? random(87, 97)
        : random(83, 97);
      item.style.setProperty("--y", depth + "%");
      const direction = Math.random() < .5 ? "right" : "left";
      item.dataset.direction = direction;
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

    const bubbleCount = optimized ? 12 : mobile ? 20 : 34;
    const fishCount = optimized ? 2 : mobile ? 5 : 9;
    const surfaceFishCount = optimized ? 2 : mobile ? 4 : 7;
    const sharkCount = optimized ? 0 : mobile ? 1 : 2;
    const jellyfishCount = optimized ? 1 : mobile ? 2 : 4;
    const rayCount = optimized ? 0 : mobile ? 1 : 2;
    for (let i = 0; i < bubbleCount; i++) addBubble();
    for (let i = 0; i < fishCount; i++) addCreature("fish", i);
    for (let i = 0; i < surfaceFishCount; i++) addCreature("surface-fish", i);
    for (let i = 0; i < sharkCount; i++) addCreature("shark", i);
    for (let i = 0; i < jellyfishCount; i++) addCreature("jellyfish", i);
    for (let i = 0; i < rayCount; i++) addCreature("ray", i);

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
    document.body.append(host);
    updateDocumentHeight();
    window.addEventListener("resize", updateDocumentHeight, { passive: true });
    if (typeof ResizeObserver === "function") {
      const resizeObserver = new ResizeObserver(updateDocumentHeight);
      resizeObserver.observe(document.body);
      resizeObserver.observe(document.documentElement);
    }
    const contentObserver = new MutationObserver(updateDocumentHeight);
    contentObserver.observe(document.body, { childList: true, subtree: true });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", installParticles, { once: true });
  } else {
    installParticles();
  }
})();


// Bixie: tooltips e iconos unicos por accion.
(function installBixieActionIcons(){
  const uniqueIcons={"add-embed-button":"➕","form-add-question":"❔","add-server":"🌐"};
  const rules=[
    [/^(?:guardar|save)\b/,"💾"],
    [/^(?:volver|regresar|back)\b/,"↩️"],
    [/^cerrar sesion\b/,"🚪"],
    [/^(?:cerrar|close|dismiss)\b/,"✕"],
    [/^(?:eliminar|borrar|delete|remove)\b/,"🗑️"],
    [/^(?:anadir|agregar|add|crear otro|new)\b/,"🧩"],
    [/^(?:actualizar|refrescar|refresh)\b/,"🔄"],
    [/^(?:copiar|copy)\b/,"📋"],
    [/^(?:publicar|publish)\b/,"📤"],
    [/^(?:cancelar|cancel)\b/,"✖️"],
    [/^(?:editar|edit)\b/,"✏️"],
    [/^(?:probar|test)\b/,"🧪"],
    [/^(?:restablecer|reset)\b/,"↺"],
    [/^(?:enviar|send)\b/,"📨"],
    [/^(?:seleccionar|select)\b/,"☑️"],
    [/^(?:comenzar|iniciar|login|continuar con discord)\b/,"🔑"],
    [/^completar verificacion\b/,"✅"],
    [/^(?:comprobar|verificar)\b/,"🔎"],
    [/^(?:ejecutar|run)\b/,"▶️"],
    [/^(?:desactivar|disable)\b/,"⏻"],
    [/^(?:rechazar|decline)\b/,"🚫"],
    [/^(?:reintentar|retry)\b/,"🔁"],
    [/^(?:descargar|download)\b/,"⬇️"],
    [/^(?:subir|upload)\b/,"⬆️"],
    [/^(?:mostrar|show)\b/,"👁️"],
    [/^(?:registrar|register)\b/,"📝"],
    [/^(?:invitar|invite)\b/,"👥"],
    [/^construir ejemplo\b/,"🛠️"],
    [/^reemplazar y guardar\b/,"🔁"]
  ];
  function normalize(label){
    return label.normalize("NFD").replace(/[\u0300-\u036f]/g,"")
      .replace(/^[←↩↪＋+✕×✓✔️\s]+/u,"").toLowerCase().replace(/\s+/g," ").trim();
  }
  function iconFor(element,label){
    if(uniqueIcons[element.id])return uniqueIcons[element.id];
    const normalized=normalize(label);
    if(!normalized||/^\p{Extended_Pictographic}/u.test(normalized))return "";
    const match=rules.find(([pattern])=>pattern.test(normalized));
    return match?match[1]:"";
  }
  function cleanPreviousIcon(element){
    element.classList.remove("molly-icon-action");
    element.removeAttribute("data-molly-icon");
    element.removeAttribute("data-molly-tooltip");
    if(element.dataset.mollyIconAddedAria==="true")element.removeAttribute("aria-label");
    if(element.dataset.mollyIconAddedTitle==="true")element.removeAttribute("title");
    delete element.dataset.mollyIconLabel;
    delete element.dataset.mollyIcon;
    delete element.dataset.mollyIconAddedAria;
    delete element.dataset.mollyIconAddedTitle;
  }
  function apply(){
    document.querySelectorAll("button,[role='button'],a.btn,a.button").forEach(element=>{
      if(element.querySelector("svg,img")||element.children.length)return;
      const label=(element.textContent||"").replace(/\s+/g," ").trim();
      const icon=iconFor(element,label);
      if(!icon){if(element.classList.contains("molly-icon-action"))cleanPreviousIcon(element);return;}
      if(element.dataset.mollyIconLabel===label&&element.dataset.mollyIcon===icon)return;
      element.dataset.mollyIconLabel=label;
      element.dataset.mollyIcon=icon;
      element.setAttribute("data-molly-icon",icon);
      element.setAttribute("data-molly-tooltip",label);
      element.classList.add("molly-icon-action");
      if(!element.hasAttribute("aria-label")){element.setAttribute("aria-label",label);element.dataset.mollyIconAddedAria="true";}
      if(!element.hasAttribute("title")){element.setAttribute("title",label);element.dataset.mollyIconAddedTitle="true";}
    });
  }
  function start(){
    if(!document.body)return;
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
