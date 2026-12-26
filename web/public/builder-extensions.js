(() => {
  "use strict";
  const catalog = [
    { id:"motion-reveal", name:"Aparición suave", category:"Animaciones", description:"Hace que las secciones aparezcan suavemente al entrar en pantalla.", keywords:["animacion","animaciones","movimiento","transicion","transiciones","aparecer","entrada","scroll","suave","dinamico","dinamica"] },
    { id:"gradient-heading", name:"Títulos degradados", category:"Textos", description:"Aplica un degradado de color a los títulos para destacarlos.", keywords:["titulo","titulos","texto","textos","encabezado","tipografia","letras","degradado","color"] },
    { id:"faq-section", name:"Sección de preguntas", category:"Páginas", description:"Añade un bloque de preguntas frecuentes desplegables que puedes adaptar.", keywords:["preguntas","frecuentes","faq","ayuda","soporte","dudas","respuestas","informacion"] },
    { id:"media-optimizer", name:"Medios ligeros", category:"Almacenamiento", description:"Carga imágenes y vídeos de forma diferida y evita descargarlos antes de necesitarlos. No amplía la cuota de almacenamiento.", keywords:["almacenamiento","espacio","peso","imagenes","imagen","videos","video","carga","rapido","rapida","optimizar","recursos","ligero","ligera","rendimiento"] },
    { id:"emoji-divider", name:"Separador con emojis", category:"Emojis", description:"Coloca un separador decorativo con el emoji que elijas.", keywords:["emoji","emojis","separador","iconos","decoracion","decorar","simbolos"] },
    { id:"sticker-gallery", name:"Galería de stickers", category:"Stickers", description:"Añade una pequeña galería de stickers desde enlaces HTTPS.", keywords:["sticker","stickers","pegatinas","calcomanias","galeria"] },
    { id:"safe-external-links", name:"Enlaces externos seguros", category:"Seguridad", description:"Refuerza los enlaces que abren pestañas externas con atributos de aislamiento.", keywords:["seguridad","seguro","seguros","proteccion","privacidad","enlaces","externos","aislamiento"] },
    { id:"reading-progress", name:"Progreso de lectura", category:"Animaciones", description:"Muestra una línea discreta que indica cuánto se ha recorrido la página.", keywords:["lectura","progreso","barra","desplazamiento","scroll","indicador","animacion"] }
  ];
  const normalize = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const words = value => normalize(value).match(/[a-z0-9]+/g) || [];
  function scoreExtension(extension, source) {
    const normalized = normalize(source), tokens = new Set(words(source));
    let score = 0;
    for (const keyword of extension.keywords) {
      if (keyword.includes(" ") ? normalized.includes(keyword) : tokens.has(normalize(keyword))) score += 1;
    }
    return score;
  }
  function recommend({purpose="", goal="", project=""}={}) {
    const source = [purpose,goal,project].join(" ");
    const ranked = catalog.map(extension => ({ ...extension, score:scoreExtension(extension,source) }))
      .filter(extension => extension.score > 0)
      .sort((a,b) => b.score-a.score || catalog.findIndex(item=>item.id===a.id)-catalog.findIndex(item=>item.id===b.id))
      .slice(0,5);
    const defaults = ["motion-reveal","faq-section","safe-external-links"];
    return (ranked.length ? ranked : catalog.filter(item=>defaults.includes(item.id)).map(item=>({...item,score:0})))
      .map(item=>({...item,reason:item.score ? "Coincide con lo que describiste y con el contenido actual." : "Una mejora general que puedes añadir cuando la necesites."}));
  }
  function detect(text) {
    const ranked=catalog.map(extension=>({...extension,score:scoreExtension(extension,text)})).sort((a,b)=>b.score-a.score);
    return ranked[0]?.score>0?ranked[0]:null;
  }
  function position(text) {
    const value=normalize(text);
    if (/\b(al principio|al inicio|arriba del todo|al comienzo)\b/.test(value)) return "page-start";
    if (/\b(al final|abajo del todo|al terminar|al pie)\b/.test(value)) return "page-end";
    if (/\b(dentro|en el interior)\b/.test(value)) return "inside-end";
    if (/\b(antes|encima|arriba de)\b/.test(value)) return "before";
    return "after";
  }
  function needsSpecificTarget(text) {
    return /\b(en|sobre|encima de|debajo de|despues de|junto a|dentro de)\s+(el|la|los|las)?\s*(titulo|encabezado|texto|imagen|boton|tarjeta|seccion|banner|portada|parrafo)\b/.test(normalize(text));
  }
  function settingsFromText(id,text) {
    const result={}, source=String(text||"");
    const emojis=source.match(/\p{Extended_Pictographic}/gu)||[];
    if(emojis.length)result.emoji=emojis.slice(0,3).join(" ");
    if(id==="sticker-gallery"){
      result.stickers=(source.match(/https:\/\/[^\s<>"')]+/g)||[])
        .filter(url=>/\.(?:png|jpe?g|gif|webp|avif)(?:[?#].*)?$/i.test(url)).slice(0,8);
    }
    return result;
  }
  window.BixieExtensions = Object.freeze({catalog,recommend,detect,position,needsSpecificTarget,settingsFromText});
})();
