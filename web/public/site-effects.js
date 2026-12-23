(function(){
  const root=document.documentElement;
  function initializeSiteEffects(){
    root.dataset.atmosphere="minimal";
    root.dataset.animation="seasonal";
    root.dataset.buttonAnimation="glow";
    root.dataset.background="solid";
    root.dataset.particles="subtle";
    root.dataset.rgb="false";
    root.dataset.optimization="false";
    root.dataset.theme="dark";
    root.dataset.layout="default";
    root.dataset.visualStyle="default";
    root.style.colorScheme="dark";
    organizePageInformation();
    installGlobalUiSystem();
    installEntranceAnimations();
    initMollyCompanion();
    initButtonSounds();
  }
  function organizePageInformation(){
    const staticSelector="main .notice,main .callout,main .warning,main .success,main .info-card,main .hint";
    for(const block of document.querySelectorAll(staticSelector)){
      if(block.closest("form,[hidden]")||block.matches("[role=status],[aria-live]")||/(?:^|[-_])(message|status)(?:$|[-_])/i.test(block.id||"")||/^cargando\b/i.test((block.textContent||"").trim()))continue;
      block.classList.add("molly-info-card");
    }
    const blocks=[...document.querySelectorAll("[data-molly-info-position]")];
    for(const block of blocks){
      if(block.dataset.mollyInfoReady==="true")continue;
      const main=block.closest("main")||document;
      let anchor=null;
      if(block.dataset.mollyInfoPosition==="after-hero")anchor=block.closest(".hero,.head,.page-head");
      if(block.dataset.mollyInfoPosition==="after-topbar")anchor=main.querySelector(".top");
      if(block.dataset.mollyInfoPosition==="after-intro"){
        const scope=block.parentElement;
        anchor=scope?.querySelector?.(":scope > .intro")||main.querySelector(".intro");
      }
      if(anchor&&anchor!==block&&anchor.parentElement)anchor.insertAdjacentElement("afterend",block);
      block.classList.add("molly-page-info");
      block.dataset.mollyInfoReady="true";
    }
  }
    const mains=[...document.querySelectorAll("main")];
    for(const main of mains){
      const leading=[...main.children].find(child=>child.matches(".hero,.head,.page-head,.intro"));
      const movable=[...main.children].filter(child=>child.classList.contains("molly-info-card")&&!child.dataset.mollyInfoPosition&&!child.matches("[role=status],[aria-live]"));
      if(movable.length){
        let stack=main.querySelector(":scope > .molly-page-info-stack");
        if(!stack){stack=document.createElement("div");stack.className="molly-page-info-stack";if(leading?.parentElement===main)leading.insertAdjacentElement("afterend",stack);else main.insertBefore(stack,main.firstElementChild);}
        movable.forEach(block=>stack.append(block));
      }
    }
  function installEntranceAnimations(){
    if(root.dataset.mollyEntranceInstalled==="true")return;
    root.dataset.mollyEntranceInstalled="true";
    const selector="main>.panel,main>.card,main>.section,main>section,main .settings-group,main .profile-editor,main .post,main .feature,main .tile,main .category-card,main .stat-card,main .server-card,main .info-card,main .molly-page-info,main .callout,main .warning,main .notice";
    const nodes=[...document.querySelectorAll(selector)].filter(el=>!el.closest("[hidden]")&&!el.matches("[role=status],[aria-live]"));
    if(root.dataset.animation==="none"||root.dataset.optimization==="true"||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    if(!("IntersectionObserver"in window)){nodes.forEach(el=>el.classList.add("molly-enter-visible"));return;}
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){
        entry.target.classList.add("molly-enter-visible");
        observer.unobserve(entry.target);
      }
    },{threshold:.08,rootMargin:"0px 0px -36px 0px"});
    nodes.forEach((el,index)=>{
      el.classList.add("molly-enter");
      el.style.setProperty("--molly-enter-delay",Math.min(index%6,5)*55+"ms");
      observer.observe(el);
    });
  }
  function installGlobalUiSystem(){
    if(document.getElementById("molly-global-ui-system"))return;
    const style=document.createElement("style");
    style.id="molly-global-ui-system";
    style.textContent=`
      :root{--molly-motion-fast:180ms;--molly-motion-medium:360ms;--molly-motion-slow:520ms}
      .notice,.callout,.warning,.success,.login-note,.message,.info-card,.hint{
        position:relative;max-width:100%;padding:13px 16px;border:1px solid var(--line,#ffffff20);
        border-left:3px solid var(--accent,#ff9ed2);border-radius:14px;
        background:var(--panel2,#2b1b3b);color:var(--muted,#c7b4d2);
        line-height:1.65;overflow-wrap:anywhere
      }
      .notice strong,.callout strong,.warning strong,.success strong,.info-card strong,.hint strong{color:var(--ink,var(--text,#fff5ff))}
      .notice a,.callout a,.info-card a,.hint a{color:var(--accent,#ff9ed2)}
      .molly-page-info,.molly-info-card{display:block;max-width:100%;margin-block:14px;padding:14px 17px;border-left-width:4px;box-shadow:0 8px 26px #00000016}
      .molly-page-info{width:min(100%,1120px);margin:14px auto 22px!important}
      .molly-enter{opacity:0;transform:translateY(14px) scale(.995);transition:opacity .5s ease var(--molly-enter-delay,0ms),transform .56s cubic-bezier(.2,.75,.25,1) var(--molly-enter-delay,0ms);will-change:opacity,transform}
      .molly-enter.molly-enter-visible{opacity:1;transform:translateY(0) scale(1)}
      .settings-group,.profile-editor,.post,.feature,.tile,.category-card,.stat-card,.server-card,.info-card{
        transition:transform var(--molly-motion-fast) ease,border-color var(--molly-motion-fast) ease,background var(--molly-motion-fast) ease,box-shadow var(--molly-motion-fast) ease
      }
      .feature:hover,.tile:hover,.category-card:hover,.server-card:hover,.info-card:hover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--accent,#ff9ed2) 55%,transparent)}
      main>.notice,main>.callout,main>.warning,main>.success,main>.info-card{margin-block:14px}
      .molly-page-info-stack{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;width:min(100%,1120px);margin:16px auto 24px}
      .molly-page-info-stack>*{margin:0!important;max-width:100%}
      html:not([data-optimization="true"])[data-button-animation="glow"] button:not(:disabled):hover,html:not([data-optimization="true"])[data-button-animation="glow"] .btn:not(:disabled):hover{box-shadow:0 0 0 3px color-mix(in srgb,var(--accent,#ff9ed2) 16%,transparent),0 9px 26px color-mix(in srgb,var(--accent,#ff9ed2) 20%,transparent)}
      @keyframes molly-button-pulse{50%{transform:scale(1.025)}}
      @keyframes molly-button-bounce{0%,100%{transform:translateY(0)}45%{transform:translateY(-3px)}}
      html:not([data-optimization="true"])[data-button-animation="pulse"] button:not(:disabled):hover,html:not([data-optimization="true"])[data-button-animation="pulse"] .btn:not(:disabled):hover{animation:molly-button-pulse .42s ease}
      html:not([data-optimization="true"])[data-button-animation="bounce"] button:not(:disabled):hover,html:not([data-optimization="true"])[data-button-animation="bounce"] .btn:not(:disabled):hover{animation:molly-button-bounce .42s ease}
      html[data-button-animation="none"] button,html[data-button-animation="none"] .btn{transition:none!important;animation:none!important}
      @media(max-width:760px){.layout>aside.panel,.layout>aside.side{order:2}.layout>.content,.layout>section,.layout>main{order:1}}
      :root{--molly-page-gap:clamp(16px,2vw,24px);--molly-surface-radius:20px}
      main{min-width:0}main>*{min-width:0}
      main :is(.panel,.card,.section,.feature,.tile,.category-card,.stat-card,.server-card,.info-card){min-width:0;overflow-wrap:anywhere}
      main :is(h1,h2,h3){text-wrap:balance}
      main :is(.hero,.head,.page-head,.intro){margin-block-end:18px}
      main :is(img,video,svg){max-width:100%}
      main :is(.panel,.card,.section,.feature,.tile,.category-card,.stat-card,.server-card){border-radius:var(--molly-surface-radius)}
      main>section+section,main>.panel+.panel,main>.card+.card,main>.section+.section{margin-block-start:var(--molly-page-gap)}
      .molly-page-info-stack{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;width:min(100%,1120px);margin:16px auto 24px}
      .molly-page-info-stack>*{margin:0!important;max-width:100%}
      @media(max-width:760px){main :is(.panel,.card,.section){max-width:100%}main :is(.hero,.head,.page-head){margin-block-end:14px}}
      @media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation:none!important;transition:none!important}.molly-enter{opacity:1!important;transform:none!important}}
    `;
    document.head.append(style);
  }
  function initMollyCompanion(){
    if(location.pathname!=="/")return;
    const image=document.querySelector(".bot-art");if(!image)return;const fallbackSrc=image.currentSrc||image.src;
    const stage=document.createElement("div");stage.className="molly-sprite-stage";
    stage.innerHTML='<div class="molly-sprite idle" role="img" aria-label="Bixie, tu gatita favorita"></div><div class="molly-3d-bubble" aria-live="polite"></div>';
    image.replaceWith(stage);
    const idleProbe=new Image();idleProbe.onload=()=>{};idleProbe.onerror=()=>{spriteFallback();};idleProbe.src="/assets/molly/idle-breathing.webp";
    function spriteFallback(){if(stage.querySelector(".molly-sprite-fallback"))return;const fallback=document.createElement("img");fallback.className="molly-sprite-fallback idle";fallback.src=fallbackSrc;fallback.alt="Bixie, tu gatita favorita";fallback.style.cssText="width:246px;height:384px;max-width:100%;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 14px 20px #12081935);transform-origin:50% 90%";stage.querySelector(".molly-sprite").hidden=true;stage.append(fallback);style.textContent+=".molly-sprite-fallback{animation:molly-fallback-breathe 3.2s ease-in-out infinite}@keyframes molly-fallback-breathe{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-5px) scale(1.015)}}.molly-sprite-fallback.reaction{animation:molly-fallback-reaction .55s ease-in-out 2}@keyframes molly-fallback-reaction{0%,100%{transform:scale(1)}50%{transform:translateY(-12px) scale(1.06)}}";}
    const style=document.createElement("style");
    style.textContent=`.molly-sprite-stage{position:relative;width:min(340px,82vw);height:430px;z-index:2;display:grid;place-items:end center;overflow:visible;touch-action:pan-y}.molly-sprite{display:block;width:min(246px,72vw);height:auto;aspect-ratio:9/14;max-width:100%;max-height:none;flex:none;background-repeat:no-repeat;background-position:0 0;background-size:700% 100%;image-rendering:auto;filter:drop-shadow(0 14px 20px #12081935);transform-origin:50% 88%;will-change:transform}.molly-sprite.idle{background-image:url('/assets/molly/idle-breathing.webp');background-size:700% 100%;background-position:0 0;animation:molly-idle-frames 1.55s steps(7,end) infinite,molly-idle-breathe 3.6s ease-in-out infinite}.molly-sprite.reaction{background-image:url('/assets/molly/reactions.webp');background-size:700% 100%;animation:molly-sprite-frames .95s steps(7,end) 1,molly-idle-breathe 3.6s ease-in-out infinite}.molly-sprite.dancing{background-image:url('/assets/molly/idle-breathing.webp');background-size:700% 100%;animation:molly-idle-frames 1.15s steps(7,end) infinite,molly-dance-bob .72s ease-in-out infinite}.molly-sprite-fallback{object-fit:contain;object-position:center bottom}.molly-sprite-fallback.idle{animation:molly-fallback-breathe 3.6s ease-in-out infinite}.@keyframes molly-sprite-frames{from{background-position:0 0}to{background-position:100% 0}}@keyframes molly-idle-frames{from{background-position:0 0}to{background-position:100% 0}}@keyframes molly-idle-breathe{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-3px) scale(1.012)}}@keyframes molly-dance-bob{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-6px) rotate(1deg)}}.molly-3d-bubble{position:absolute;top:3%;right:0;max-width:205px;padding:11px 15px;border:1px solid #ffb6d9;border-radius:17px 17px 17px 5px;background:linear-gradient(135deg,#fff9fc,#ffe4f1);color:#8d456a;font:800 13px/1.4 system-ui;box-shadow:0 12px 30px #08031145;opacity:0;transform:translateY(7px);transition:.25s;pointer-events:none}.molly-3d-bubble.show{opacity:1;transform:translateY(0)}@media(max-width:700px){.molly-sprite-stage{height:360px;width:min(300px,90vw)}.molly-sprite{width:min(210px,68vw);height:auto;aspect-ratio:9/14;max-height:none}.molly-3d-bubble{font-size:12px;max-width:165px}}@media(prefers-reduced-motion:reduce){.molly-sprite,.molly-sprite-fallback{animation:none!important}.molly-3d-bubble{transition:none}}`;
    document.head.append(style);
    const sprite=stage.querySelector(".molly-sprite"),bubble=stage.querySelector(".molly-3d-bubble");
    let timer,reactionTimer,channel=null;
    try{channel=new BroadcastChannel("molly-music-state");}catch{}
    const greet=message=>{bubble.textContent=message;bubble.classList.add("show");clearTimeout(timer);timer=setTimeout(()=>bubble.classList.remove("show"),3600);};
    const react=()=>{sprite.className="molly-sprite reaction";const fallback=stage.querySelector(".molly-sprite-fallback");if(fallback)fallback.className="molly-sprite-fallback reaction";clearTimeout(reactionTimer);reactionTimer=setTimeout(()=>{sprite.className="molly-sprite idle";if(fallback)fallback.className="molly-sprite-fallback idle";},1050);};
    setTimeout(()=>greet(["¡Miau! Soy Bixie, tu gatita favorita. ♡","¡Holaaa! Qué alegría verte por aquí.","¿Qué hacemos hoy? Estoy lista para ayudarte."][Math.floor(Math.random()*3)]),800);
    stage.addEventListener("click",()=>{greet(["¡Miau! ¿Necesitas una patita? ♡","Aquí está tu gatita favorita.","¡Vamos a poner tu comunidad en orden! ✨"][Math.floor(Math.random()*3)]);react();});
    if(channel)channel.addEventListener("message",e=>{if(e.data?.type==="playing"){sprite.className=e.data.playing?"molly-sprite dancing":"molly-sprite idle";const fallback=stage.querySelector(".molly-sprite-fallback");if(fallback)fallback.className=e.data.playing?"molly-sprite-fallback dancing":"molly-sprite-fallback idle";}if(e.data?.type==="track")greet("♫ "+(e.data.title||"¡Qué bonita canción!"));});
  }
  function initButtonSounds(){
    const AudioContext=window.AudioContext||window.webkitAudioContext;
    let audio=null,volume=.022;
    function play(name="click"){
      if(!AudioContext||volume<=0)return;
      try{
        if(!audio)audio=new AudioContext();
        if(audio.state==="suspended")audio.resume().catch(()=>{});
        const patterns={
          click:[[740,.055,.8],[554.37,.07,.55]],
          open:[[523.25,.08,.8],[659.25,.1,.65]],
          close:[[659.25,.075,.7],[440,.09,.55]],
          success:[[523.25,.08,.75],[659.25,.09,.75],[783.99,.13,.65]],
          error:[[220,.12,.7],[164.81,.15,.5]]
        };
        (patterns[name]||patterns.click).forEach(([frequency,duration,level],index)=>{
          const oscillator=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime+index*.035;
          oscillator.type="sine";oscillator.frequency.setValueAtTime(frequency,now);
          gain.gain.setValueAtTime(.0001,now);
          gain.gain.exponentialRampToValueAtTime(Math.max(.0001,volume*level),now+.008);
          gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
          oscillator.connect(gain);gain.connect(audio.destination);
          oscillator.start(now);oscillator.stop(now+duration+.015);
        });
      }catch{}
    }
    window.MollySounds={play,setVolume(value){volume=Math.max(0,Math.min(.06,Number(value)||0));},getVolume(){return volume;}};
    document.addEventListener("click",event=>{
      const target=event.target instanceof Element?event.target.closest("button,a,[role=button],summary"):null;
      if(!target||target.disabled||target.getAttribute("aria-disabled")==="true"||target.closest("[data-no-sound]"))return;
      const explicit=target.dataset.sound;
      const sound=explicit&&["open","close","success","error"].includes(explicit)?explicit:"click";
      play(sound);
    },true);
  }

  async function showRelease(){
    try{
      let release=null;
      try{const response=await fetch("/api/public-release?build=0.38.8",{cache:"no-store"});if(response.ok)release=await response.json();}catch{}
      if(!release?.version)release={version:"0.38.8",title:"Molly se ha actualizado",description:"• Se actualizó el banner de la página principal.\n• Se ajustó el recorte de la imagen principal para que no ocupe tanto espacio.\n• Se reforzó la ventana de novedades para esta versión."};
      const key="molly_release_seen_"+release.version;
      if(localStorage.getItem(key)==="1")return;
      const style=document.createElement("style");
      style.id="molly-release-styles";
      style.textContent=`
        #molly-release-backdrop{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:22px;background:rgba(8,5,15,.76);backdrop-filter:blur(10px);animation:molly-release-fade .22s ease both}
        #molly-release-card{width:min(520px,100%);padding:clamp(24px,5vw,36px);border:1px solid #ff9ed277;border-radius:26px;background:linear-gradient(145deg,#2a1b3b,#160f23);color:#fff5ff;box-shadow:0 28px 100px #0009;text-align:left;animation:molly-release-rise .28s cubic-bezier(.2,.8,.2,1) both}
        #molly-release-card .eyebrow{color:#ffacd9;font-size:.76rem;font-weight:900;letter-spacing:.13em}
        #molly-release-card h2{margin:12px 0 8px;font-size:clamp(1.6rem,5vw,2.1rem);line-height:1.15;letter-spacing:-.04em}
        #molly-release-card .version{display:inline-flex;margin:4px 0 12px;padding:6px 10px;border:1px solid #c69aff55;border-radius:999px;background:#b99aff18;color:#d7c2ff;font-size:.8rem;font-weight:800}
        #molly-release-description{margin:8px 0 22px;color:#d8c9e2;line-height:1.75;white-space:pre-line}
        #molly-release-close{width:100%;min-height:46px;border:0;border-radius:13px;background:linear-gradient(110deg,#d96db4,#9473ec);color:white;font:inherit;font-weight:850;cursor:pointer}
        #molly-release-close:hover{filter:brightness(1.08);transform:translateY(-1px)}
        @keyframes molly-release-fade{from{opacity:0}to{opacity:1}}@keyframes molly-release-rise{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
        @media(prefers-reduced-motion:reduce){#molly-release-backdrop,#molly-release-card{animation:none}}
      `;
      document.head.append(style);
      const backdrop=document.createElement("div");backdrop.id="molly-release-backdrop";backdrop.setAttribute("role","dialog");backdrop.setAttribute("aria-modal","true");backdrop.setAttribute("aria-labelledby","molly-release-title");
      const card=document.createElement("section");card.id="molly-release-card";
      const eyebrow=document.createElement("div");eyebrow.className="eyebrow";eyebrow.textContent="♡ MOLLY SE ACTUALIZÓ";
      const title=document.createElement("h2");title.id="molly-release-title";title.textContent=release.title||"Novedades de Molly";
      const version=document.createElement("div");version.className="version";version.textContent="Versión "+release.version;
      const description=document.createElement("p");description.id="molly-release-description";description.textContent=release.description||"Hay mejoras nuevas disponibles.";
      const close=document.createElement("button");close.id="molly-release-close";close.type="button";close.textContent="¡Entendido!";
      close.addEventListener("click",()=>{try{localStorage.setItem("molly_release_seen_version",release.version);localStorage.setItem(key,"1");}catch{}backdrop.remove();style.remove();});
      backdrop.addEventListener("click",event=>{if(event.target===backdrop)close.click();});
      const onEscape=event=>{if(event.key==="Escape"&&document.getElementById("molly-release-backdrop"))close.click();};
      document.addEventListener("keydown",onEscape,{once:false});
      close.addEventListener("click",()=>document.removeEventListener("keydown",onEscape),{once:true});
      card.append(eyebrow,title,version,description,close);backdrop.append(card);document.body.append(backdrop);
    }catch{}
  }

  // Easter egg route progress is tracked globally, including pages other than the home page.
  (function(){
    const key="molly_web_secret_route_v3";
    const defaults={stage:0,info:0,nachi:0,ellie:0,serversAt:0,homeRequested:false};
    const read=()=>{try{return {...defaults,...JSON.parse(localStorage.getItem(key)||"{}")};}catch{return {...defaults};}};
    const save=s=>{try{localStorage.setItem(key,JSON.stringify(s));}catch{}};
    const path=location.pathname.replace(/\/$/,"")||"/";
    let state=read();
    const isHome=el=>Boolean(el?.closest?.(".molly-global-brand,.molly-global-links a[href=\"/\"]"));
    if(path==="/servers"&&state.stage===1){state.stage=2;state.serversAt=Date.now();state.homeRequested=false;save(state);}
    if(path==="/"&&state.stage===2&&state.homeRequested){
      const remaining=Math.max(0,5000-(Date.now()-(state.serversAt||0)));
      const complete=()=>{const current=read();if(current.stage===2&&current.homeRequested&&Date.now()-(current.serversAt||0)>=5000){current.stage=3;current.info=0;save(current);}};
      if(remaining===0)complete();else setTimeout(complete,remaining);
    }
    document.addEventListener("click",event=>{
      const target=event.target.closest(".molly-global-brand,.molly-global-links a[href=\"/\"]");
      if(!target)return;
      const current=read();
      if(path==="/servers"&&current.stage===2){current.homeRequested=true;save(current);}
      else if(path==="/"&&current.stage===2&&current.homeRequested){
        const remaining=Math.max(0,5000-(Date.now()-(current.serversAt||0)));
        if(remaining===0){current.stage=3;current.info=0;save(current);}
      }
    },true);
    if(path==="/info"&&state.stage===3){
      const order=["embeds","economia","novedades"];
      let last="";
      const scan=()=>{
        const current=read(),id=order[Number(current.info||0)],el=id&&document.getElementById(id);
        if(!el)return;
        const rect=el.getBoundingClientRect();
        if(rect.top<innerHeight*.78&&rect.bottom>innerHeight*.18&&last!==id){
          last=id;current.info=Number(current.info||0)+1;
          if(current.info>=order.length)current.stage=4;
          save(current);
        }
      };
      addEventListener("scroll",scan,{passive:true});addEventListener("resize",scan);scan();
    }
  })();

    initializeSiteEffects();
  // Release popup is handled by the isolated release-popup.js module.
})();