(()=>{
"use strict";
const VERSION="0.40.63";
function releaseKey(data){return "molly_release_seen_"+String(data?.version||VERSION);}
let latestData={version:VERSION,title:"Interacciones Slash y bump separado",description:"Usa /hug, /kiss, /cuddle y más acciones directas. Las estadísticas se sincronizan con los perfiles web y de Discord. Los bumps de DISBOARD actualizan el recordatorio del servidor, pero no el contador de Molly Servers. /bump solo registra servidores verificados en el directorio. El dashboard de Discord tiene una vista general renovada y Molly escucha la configuración de AutoMod nativo."};
function show(data,force=false){
 if(document.getElementById("molly-release-backdrop"))return;
 const key=releaseKey(data);let seen=false;try{seen=localStorage.getItem(key)==="1";}catch{}
 if(seen&&!force)return;
 const backdrop=document.createElement("div");backdrop.id="molly-release-backdrop";
 backdrop.setAttribute("role","dialog");backdrop.setAttribute("aria-modal","true");
 backdrop.style.cssText="position:fixed;inset:0;z-index:2147483647;display:flex;align-items:flex-start;justify-content:center;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;box-sizing:border-box;padding:16px;background:#08040bdc;backdrop-filter:blur(9px)";
 const card=document.createElement("section");card.style.cssText="width:min(520px,100%);max-height:calc(100dvh - 32px);min-height:0;display:block;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:#d98fc4 #ffffff18;box-sizing:border-box;flex:0 0 auto;margin:auto;padding:clamp(18px,4vw,28px);border:1px solid var(--line,#ffffff30);border-radius:var(--molly-radius,24px);background:var(--panel,#21152f);color:var(--text,#fff5ff);box-shadow:0 28px 100px #0009;font:inherit";
 const eyebrow=document.createElement("div");eyebrow.textContent="♡ MOLLY SE ACTUALIZÓ";eyebrow.style.cssText="color:var(--accent,#ff9ed2);font-size:.76rem;font-weight:900;letter-spacing:.13em";
 const title=document.createElement("h2");title.textContent=data.title||"Novedades de Molly";title.style.cssText="margin:12px 0 8px;font-size:1.8rem;line-height:1.25;overflow-wrap:anywhere";
 const version=document.createElement("div");version.textContent="Versión "+data.version;version.style.cssText="display:inline-block;margin:4px 0 12px;padding:6px 10px;border:1px solid var(--line,#ffffff30);border-radius:999px;color:var(--accent2,#b99aff);font-size:.8rem;font-weight:800";
 const description=document.createElement("div");description.style.cssText="display:block;width:100%;height:auto;max-height:none;min-height:0;margin:8px 0 18px;padding:0 2px 8px 0;color:var(--muted,#d3c3dd);line-height:1.7;overflow:visible;overflow-wrap:anywhere;white-space:normal";
 const pinned=document.createElement("aside");pinned.setAttribute("role","note");pinned.style.cssText="margin:0 0 14px;padding:13px 14px;border:1px solid var(--line,#ffffff30);border-left:4px solid var(--accent,#ff9ed2);border-radius:var(--molly-radius,14px);background:var(--panel2,#2b1b3b);color:var(--text,#ffe3f3);line-height:1.55";
 const pinnedTitle=document.createElement("strong");pinnedTitle.textContent="📌 Mitty ahora es Molly";pinnedTitle.style.cssText="display:block;margin-bottom:5px;color:#ffb9dc;font-size:1rem";
 const pinnedText=document.createElement("span");pinnedText.textContent="Mitty evolucionó y adoptó el nombre Molly para representar la identidad actual del proyecto. Este aviso es permanente y seguirá formando parte de las novedades en futuras actualizaciones.";
 pinned.append(pinnedTitle,pinnedText);
 const releaseMessage=document.createElement("div");releaseMessage.textContent=data.description||"Hay mejoras nuevas disponibles.";releaseMessage.style.cssText="padding:0 0 8px;white-space:pre-line";
 description.append(pinned,releaseMessage);
 const docsLink=document.createElement("a");docsLink.href="/help#cambios-040";docsLink.textContent="Ver cambios y ejemplos en la documentación";docsLink.style.cssText="display:block;width:fit-content;max-width:100%;margin:4px 0 16px;color:var(--accent,#ff9ed2);font-weight:800;text-decoration:none;overflow-wrap:anywhere";
 const close=document.createElement("button");close.type="button";close.textContent="¡Entendido!";close.style.cssText="display:block;width:100%;min-height:46px;margin-top:8px;border:0;border-radius:13px;background:linear-gradient(110deg,var(--accent,#d96db4),var(--accent2,#9473ec));color:white;font:inherit;font-weight:850;cursor:pointer";
 close.addEventListener("click",()=>{try{localStorage.setItem(key,"1");}catch{}backdrop.remove();});
 backdrop.addEventListener("click",e=>{if(e.target===backdrop)close.click();});
 card.append(eyebrow,title,version,description,docsLink,close);backdrop.append(card);document.body.append(backdrop);
}
window.MollyReleaseNews={open:()=>show(latestData,true)};
async function init(){
 let data={version:VERSION,title:"Novedades recuperadas y mejoras de comunidad",description:`• Se corrigió la ventana de novedades y su acceso desde la web.
• Los roles temporales de verificación se asignan al entrar y el plazo comienza desde ese momento.
• Al completar el CAPTCHA se puede retirar un rol adicional configurado por el servidor.
• La navegación superior incorpora accesos a Privacidad y Términos.
• Los sorteos utilizan un único comando y la guía oficial se publica automáticamente en embeds.`};
 try{
  const response=await fetch("/api/public-release",{cache:"no-store"});
  if(response.ok){
   const remote=await response.json();
   if(remote&&remote.version)data={...data,...remote};
  }
 }catch{}
 latestData=data;
 show(data);
}
document.addEventListener("click",event=>{const trigger=event.target instanceof Element?event.target.closest("#molly-open-news"):null;if(trigger){event.preventDefault();window.MollyReleaseNews.open();}});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(init,350),{once:true});else setTimeout(init,350);
})();