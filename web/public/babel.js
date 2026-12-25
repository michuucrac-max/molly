(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const stack = byId("tower-stack"), height = byId("tower-height"), visibleCount = byId("visible-count");
  const form = byId("babel-form"), messageInput = byId("block-message"), submitButton = byId("submit-block");
  const feedback = byId("form-feedback"), accountState = byId("account-state"), loginLink = byId("discord-login");
  const cooldownState = byId("cooldown-state"), charCount = byId("char-count");
  const state = { blocks: [], totalBlocks: 0, user: null, csrfToken: "", cooldownUntil: 0 };

  function formatNumber(value) { return Math.max(0, Number(value) || 0).toLocaleString("es-CO"); }
  function formatAgo(timestamp) {
    return new Intl.DateTimeFormat("es-CO", { day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit" })
      .format(new Date(Number(timestamp) || Date.now()));
  }
  function makeBlock(block, index, animate = false) {
    const article = document.createElement("article"), numberValue = Number(block.number) || index;
    article.className = "tower-block tone-" + (Math.abs(numberValue) % 5) + (animate ? " is-new" : "");
    article.style.setProperty("--inset", (Math.abs(numberValue) % 5) * 7 + "px");
    article.style.setProperty("--shift", (numberValue % 3 - 1) * 3 + "px");
    article.style.setProperty("--tilt", (numberValue % 2 ? .25 : -.25) + "deg");
    const top = document.createElement("div"); top.className = "block-top";
    const author = document.createElement("span"); author.textContent = String(block.username || "Usuario").slice(0,80);
    const number = document.createElement("span"); number.className = "block-number"; number.textContent = "#" + formatNumber(block.number);
    top.append(author, number);
    const content = document.createElement("p"); content.className = "block-message"; content.textContent = String(block.message || "").slice(0,180);
    const meta = document.createElement("div"); meta.className = "block-meta"; meta.textContent = formatAgo(block.createdAt);
    article.append(top, content, meta); return article;
  }
  function renderTower(animateNumber = 0) {
    stack.replaceChildren();
    if (!state.blocks.length) {
      const empty = document.createElement("div"); empty.className = "tower-empty";
      const symbol = document.createElement("span"); symbol.className = "empty-symbol"; symbol.textContent = "🧱";
      const title = document.createElement("strong"); title.textContent = "La primera piedra todavía espera.";
      const description = document.createElement("span"); description.textContent = "Sé quien coloque el primer bloque y deja el comienzo de una historia compartida.";
      empty.append(symbol,title,description); stack.append(empty);
    } else state.blocks.slice(0,80).forEach((block,index) => stack.append(makeBlock(block,index,Number(block.number)===Number(animateNumber))));
    height.textContent = formatNumber(state.totalBlocks);
    visibleCount.textContent = state.blocks.length + " de " + formatNumber(state.totalBlocks) + " bloques";
  }
  function setFeedback(message,kind="") { feedback.textContent=message||""; feedback.className="form-feedback"+(kind?" "+kind:""); }
  function renderCooldown() {
    if (form.hidden) return;
    const remaining=Math.max(0,state.cooldownUntil-Date.now());
    if (remaining>0) {
      const minutes=Math.floor(remaining/60000), seconds=Math.floor(remaining%60000/1000);
      const hours=Math.floor(minutes/60), restMinutes=minutes%60;
      cooldownState.textContent=hours>0?"Disponible en "+hours+" h "+restMinutes+" min":"Disponible en "+restMinutes+" min "+seconds+" s";
      submitButton.disabled=true;
    } else { cooldownState.textContent="Tu bloque está disponible"; submitButton.disabled=!messageInput.value.trim(); }
  }
  function applyAccount(account) {
    if (!account?.authenticated) {
      accountState.textContent="Inicia sesión con Discord para firmar tu bloque."; loginLink.hidden=false; form.hidden=true; return;
    }
    state.user=account.user; state.csrfToken=account.csrfToken||"";
    state.cooldownUntil=Date.now()+Math.max(0,Number(account.cooldownRemainingMs)||0);
    accountState.textContent="Conectado como "+String(account.user?.globalName||account.user?.username||"miembro")+".";
    loginLink.hidden=true; form.hidden=false; renderCooldown();
  }
  async function loadPage() {
    try {
      const responses=await Promise.all([fetch("/api/babel/status",{cache:"no-store"}),fetch("/api/babel/me",{cache:"no-store"})]);
      if(!responses[0].ok) throw new Error("No se pudo consultar la torre.");
      const tower=await responses[0].json(); state.blocks=Array.isArray(tower.latest)?tower.latest:[]; state.totalBlocks=Number(tower.totalBlocks)||0; renderTower();
      if(responses[1].ok) applyAccount(await responses[1].json()); else applyAccount({authenticated:false});
    } catch(error) { stack.textContent=error.message||"No se pudo cargar la Torre de Babel."; accountState.textContent="La cuenta de Discord estará disponible cuando el servicio se conecte."; }
  }
  function applyUpdate(payload) {
    const block=payload?.block; if(!block||!Number.isFinite(Number(block.number))) return;
    if(state.blocks.some(item=>Number(item.number)===Number(block.number))) return;
    state.blocks.unshift(block); state.blocks=state.blocks.slice(0,80);
    state.totalBlocks=Math.max(Number(payload.totalBlocks)||0,state.totalBlocks); renderTower(block.number);
  }
  function connectLiveUpdates() {
    if(!("EventSource" in window)) {
      window.setInterval(async()=>{try{const response=await fetch("/api/babel/status",{cache:"no-store"});if(!response.ok)return;const latest=await response.json();state.blocks=Array.isArray(latest.latest)?latest.latest:[];state.totalBlocks=Number(latest.totalBlocks)||0;renderTower();}catch{}},20000);
      return;
    }
    const source=new EventSource("/api/babel/events");
    source.onmessage=event=>{try{applyUpdate(JSON.parse(event.data));}catch{}};
  }
  messageInput.addEventListener("input",()=>{charCount.textContent=messageInput.value.length+" / 180";renderCooldown();});
  form.addEventListener("submit",async event=>{
    event.preventDefault(); const message=messageInput.value.trim();
    if(!message||!state.csrfToken) return; if(Date.now()<state.cooldownUntil) return renderCooldown();
    submitButton.disabled=true; submitButton.textContent="Colocando tu bloque…"; setFeedback("Tu mensaje está llegando a la torre.");
    try {
      const response=await fetch("/api/babel/blocks",{method:"POST",headers:{"Content-Type":"application/json","X-CSRF-Token":state.csrfToken},body:JSON.stringify({message})});
      const result=await response.json().catch(()=>({}));
      if(response.status===401){window.location.href="/auth/discord?next=babel";return;}
      if(response.status===429){state.cooldownUntil=Date.now()+Math.max(0,Number(result.remainingMs)||0);setFeedback(result.error||"Todavía debes esperar antes de aportar otro bloque.","error");renderCooldown();return;}
      if(!response.ok) throw new Error(result.error||"No se pudo colocar tu bloque.");
      applyUpdate({block:result.block,totalBlocks:result.totalBlocks}); messageInput.value=""; charCount.textContent="0 / 180";
      state.cooldownUntil=Date.now()+60*60*1000; setFeedback("Tu bloque #"+formatNumber(result.block.number)+" ya forma parte de la Torre de Babel.","success"); renderCooldown();
    } catch(error) { setFeedback(error.message||"No se pudo colocar el bloque.","error"); renderCooldown(); }
    finally { submitButton.innerHTML="Colocar mi bloque <span aria-hidden=\"true\">✦</span>"; renderCooldown(); }
  });
  window.setInterval(renderCooldown,1000); loadPage().then(connectLiveUpdates);
})();