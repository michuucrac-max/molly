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

    // Unos pocos destellos discretos, sin elementos estacionales grandes.
    const glyphs = ["", "", "", "", ""];
    const optimized = root.dataset.optimization === "true";
    const mobile = window.matchMedia("(max-width: 760px)").matches;
    const count = optimized ? 2 : (mobile ? 4 : 7);
    const host = document.createElement("div");
    host.id = "molly-season-particles";
    host.setAttribute("aria-hidden", "true");

    for (let i = 0; i < count; i++) {
      const item = document.createElement("span");
      item.className = "molly-season-particle molly-water-bubble";
      item.textContent = "";
      item.style.setProperty("--x", (Math.random() * 100) + "%");
      item.style.setProperty("--bubble-size", (optimized ? 3 + Math.random() * 2 : 4 + Math.random() * 4) + "px");
      item.style.setProperty("--duration", (optimized ? 42 + Math.random() * 18 : 28 + Math.random() * 22) + "s");
      item.style.setProperty("--delay", (-Math.random() * 30) + "s");
      item.style.setProperty("--drift", (-28 + Math.random() * 56) + "px");
      item.style.setProperty("--bubble-opacity", String(optimized ? .10 : .17));
      item.style.setProperty("--alpha", String(optimized ? .10 : .17));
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
