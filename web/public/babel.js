import { buildBabelMasonryCourses, getBabelMasonryUnitCount } from "./babelMasonry.js";
(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const stack = byId("tower-stack"), height = byId("tower-height"), visibleCount = byId("visible-count");
  const world = byId("babel-world");
  const form = byId("babel-form"), messageInput = byId("block-message"), submitButton = byId("submit-block");
  const letterShapeInput = byId("block-shape"), letterColorInput = byId("block-color");
  const letterPreview = byId("letter-preview");
  const feedback = byId("form-feedback"), accountState = byId("account-state"), loginLink = byId("discord-login");
  const cooldownState = byId("cooldown-state"), charCount = byId("char-count");
  const state = { blocks: [], totalBlocks: 0, user: null, csrfToken: "", cooldownUntil: 0 };
  let activeBlockTrigger = null;
  let letterCloseTimer = null;

  const letterOverlay = document.createElement("div");
  letterOverlay.className = "babel-letter-overlay";
  letterOverlay.hidden = true;
  letterOverlay.innerHTML = `
    <div class="babel-letter-stage" role="dialog" aria-modal="true" aria-labelledby="babel-letter-kicker" aria-describedby="babel-letter-message" tabindex="-1">
      <div class="babel-envelope" aria-hidden="true">
        <div class="babel-envelope-back"></div>
        <div class="babel-envelope-front"></div>
        <div class="babel-envelope-flap"></div>
      </div>
      <article class="babel-letter-paper">
        <div class="babel-letter-top">
          <span id="babel-letter-kicker">TORRE DE BABEL · MENSAJE</span>
          <button class="babel-letter-close" type="button" aria-label="Cerrar carta">×</button>
        </div>
        <div class="babel-letter-number"><span class="babel-letter-seal">✦</span><span id="babel-letter-number">BLOQUE #0</span></div>
        <div class="babel-letter-divider"></div>
        <p class="babel-letter-message" id="babel-letter-message"></p>
        <div class="babel-letter-signature">
          <span class="babel-letter-signature-label">Publicado por</span>
          <strong id="babel-letter-author"></strong>
        </div>
        <div class="babel-letter-date" id="babel-letter-date"></div>
        <div class="babel-letter-bottom-mark" aria-hidden="true">GUARDADO EN LA TORRE</div>
      </article>
    </div>`;
  document.body.append(letterOverlay);

  const letterStage = letterOverlay.querySelector(".babel-letter-stage");
  const letterCloseButton = letterOverlay.querySelector(".babel-letter-close");

  const letterEnvelope = letterOverlay.querySelector(".babel-envelope");
  const letterEnvelopeFlap = letterOverlay.querySelector(".babel-envelope-flap");
  const letterPaper = letterOverlay.querySelector(".babel-letter-paper");
  letterEnvelope.addEventListener("animationend", event => {
    if (event.target !== letterEnvelope || event.animationName !== "babel-envelope-arrive") return;
    if (!letterOverlay.classList.contains("is-open") || letterOverlay.classList.contains("is-closing")) return;
    letterOverlay.classList.add("is-flap-opening");
  });
  letterEnvelopeFlap.addEventListener("animationend", event => {
    if (event.target !== letterEnvelopeFlap || event.animationName !== "babel-envelope-flap") return;
    if (!letterOverlay.classList.contains("is-open") || letterOverlay.classList.contains("is-closing")) return;
    letterOverlay.classList.add("is-paper-visible");
  });

  function openBlockCard(block, trigger) {
    if (letterCloseTimer) window.clearTimeout(letterCloseTimer);
    letterCloseTimer = null;
    activeBlockTrigger = trigger || null;
    const blockNumber = Number(block.number) || 0;
    byId("babel-letter-number").textContent = "BLOQUE #" + formatNumber(block.number);
    byId("babel-letter-message").textContent = String(block.message || "").slice(0, 180);
    byId("babel-letter-author").textContent = String(block.username || "Usuario").slice(0, 80);
    byId("babel-letter-date").textContent = formatFullDate(block.createdAt);
    applyLetterAppearance(letterPaper, block.shape, block.color);
    letterOverlay.hidden = false;
    letterOverlay.classList.remove("is-closing", "is-open", "is-flap-opening", "is-paper-visible");
    void letterOverlay.offsetWidth;
    letterOverlay.classList.add("is-open");
    document.body.classList.add("babel-letter-open");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      letterOverlay.classList.add("is-flap-opening", "is-paper-visible");
    }
    letterStage.focus({ preventScroll: true });
  }

  function finishBlockCardClose() {
    if (!letterOverlay.classList.contains("is-closing")) return;
    if (letterCloseTimer) window.clearTimeout(letterCloseTimer);
    letterCloseTimer = null;
    letterOverlay.hidden = true;
    letterOverlay.classList.remove("is-closing", "is-open", "is-flap-opening", "is-paper-visible");
    document.body.classList.remove("babel-letter-open");
    if (activeBlockTrigger?.isConnected) activeBlockTrigger.focus({ preventScroll: true });
    activeBlockTrigger = null;
  }

  letterPaper.addEventListener("animationend", event => {
    if (event.target !== letterPaper || event.animationName !== "babel-letter-fold") return;
    finishBlockCardClose();
  });

  function closeBlockCard() {
    if (letterOverlay.hidden || letterOverlay.classList.contains("is-closing")) return;
    letterOverlay.classList.remove("is-open");
    letterOverlay.classList.add("is-closing");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishBlockCardClose();
      return;
    }
    letterCloseTimer = window.setTimeout(finishBlockCardClose, 620);
  }

  letterCloseButton.addEventListener("click", closeBlockCard);
  letterOverlay.addEventListener("click", event => {
    if (event.target === letterOverlay) closeBlockCard();
  });
  document.addEventListener("keydown", event => {
    if (letterOverlay.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeBlockCard();
    } else if (event.key === "Tab") {
      event.preventDefault();
      letterCloseButton.focus();
    }
  });


  const LETTER_SHAPES = new Set(["sheet", "heart", "circle", "puppy", "flower"]);
  const LETTER_SHAPE_LABELS = {
    sheet: "Hoja de papel",
    heart: "Corazón",
    circle: "Círculo",
    puppy: "Perrito",
    flower: "Flor"
  };

  function normalizeLetterShape(value) {
    const shape = String(value || "").trim().toLowerCase();
    return LETTER_SHAPES.has(shape) ? shape : "sheet";
  }

  function normalizeLetterColor(value) {
    const color = String(value || "").trim();
    return /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : "#ffffff";
  }

  function contrastingLetterInk(color) {
    const hex = normalizeLetterColor(color).slice(1);
    const channels = [0, 2, 4].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255);
    const linear = channels.map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
    const luminance = .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
    return luminance > .43 ? "#26352f" : "#fffdfa";
  }

  function applyLetterAppearance(element, shapeValue, colorValue) {
    const shape = normalizeLetterShape(shapeValue);
    const color = normalizeLetterColor(colorValue);
    element.dataset.shape = shape;
    element.style.setProperty("--letter-paper-color", color);
    element.style.setProperty("--letter-ink-color", contrastingLetterInk(color));
    return { shape, color };
  }

  function updateLetterPreview() {
    if (!letterShapeInput || !letterColorInput || !letterPreview) return;
    const appearance = applyLetterAppearance(letterPreview, letterShapeInput.value, letterColorInput.value);
    letterPreview.setAttribute("aria-label", appearance.shape === "sheet"
      ? "Hoja de papel de color " + appearance.color
      : LETTER_SHAPE_LABELS[appearance.shape] + " de color " + appearance.color);
  }

  letterShapeInput?.addEventListener("change", updateLetterPreview);
  letterColorInput?.addEventListener("input", updateLetterPreview);
  updateLetterPreview();

  function formatNumber(value) { return Math.max(0, Number(value) || 0).toLocaleString("es-CO"); }
  function formatAgo(timestamp) {
    return new Intl.DateTimeFormat("es-CO", { day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit" })
      .format(new Date(Number(timestamp) || Date.now()));
  }
  function formatFullDate(timestamp) {
    return new Intl.DateTimeFormat("es-CO", {
      dateStyle: "long",
      timeStyle: "short"
    }).format(new Date(Number(timestamp) || Date.now()));
  }

  function updateAtmosphere() {
    if (!world) return;
    const count = Math.max(0, Number(state.totalBlocks) || 0);
    const progress = Math.min(1, count / 180);
    const altitude = count < 24 ? "ground" : count < 72 ? "clouds" : count < 144 ? "upper-atmosphere" : "space";
    world.dataset.altitude = altitude;
    world.style.setProperty("--space-opacity", (0.04 + progress * 0.96).toFixed(3));
    world.style.setProperty("--cloud-opacity", (1 - progress).toFixed(3));
    world.style.setProperty("--background-lift", -Math.round(progress * 760) + "px");
  }

  function makeBlock(block, index, animate = false, layout = {}) {
    const article = document.createElement("article");
    const numberValue = Number(block.number) || index;
    const span = Math.max(1, Math.min(3, Number(layout.span) || 2));
    article.className = "tower-block tone-" + (Math.abs(numberValue) % 5) +
      (layout.kind === "closure" ? " is-closure" : "") + (animate ? " is-landing" : "");
    article.dataset.blockNumber = String(block.number);
    article.dataset.blockSpan = String(span);
    article.dataset.courseIndex = String(layout.courseIndex ?? "");
    article.style.gridColumn = "span " + span;
    if (animate) article.style.setProperty("--brick-delay", Math.max(0, Number(layout.delay) || 0) + "ms");
    article.tabIndex = 0;
    article.setAttribute("role", "button");
    article.setAttribute("aria-haspopup", "dialog");
    article.setAttribute("aria-label", "Abrir el mensaje del bloque " + formatNumber(block.number) + ", publicado por " + String(block.username || "Usuario"));
    article.title = "Abrir bloque #" + formatNumber(block.number);
    article.addEventListener("click", () => openBlockCard(block, article));
    article.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openBlockCard(block, article);
      }
    });
    const marker = document.createElement("span");
    marker.className = "block-index";
    marker.textContent = "#" + formatNumber(block.number);
    article.append(marker);
    return article;
  }

  function captureBlockPositions() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return new Map();
    const positions = new Map();
    for (const element of stack.querySelectorAll(".tower-block[data-block-number]")) {
      positions.set(element.dataset.blockNumber, element.getBoundingClientRect());
    }
    return positions;
  }

  function animateTowerShift(previousPositions, animateNumber) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = stack.querySelectorAll(".tower-block[data-block-number]");
    for (const card of cards) {
      const number = card.dataset.blockNumber;
      if (Number(number) === Number(animateNumber)) continue;
      const previous = previousPositions.get(number);
      if (!previous) continue;
      const current = card.getBoundingClientRect();
      const dx = previous.left - current.left;
      const dy = previous.top - current.top;
      if (Math.abs(dx) + Math.abs(dy) < 2) continue;
      card.animate(
        [
          { transform: "translate3d(" + dx + "px," + dy + "px,0)", filter: "brightness(1.12)" },
          { transform: "translate3d(0,0,0)", filter: "brightness(1)" }
        ],
        { duration: 720, easing: "cubic-bezier(.16,.84,.22,1)" }
      );
    }
  }

  function renderTower(animateNumber = 0, options = {}) {
    const previousPositions = animateNumber ? captureBlockPositions() : new Map();
    stack.replaceChildren();
    if (!state.blocks.length) {
      const empty = document.createElement("div");
      empty.className = "tower-empty";
      empty.style.gridColumn = "1 / -1";
      const symbol = document.createElement("span");
      symbol.className = "empty-symbol";
      symbol.textContent = "🧱";
      const title = document.createElement("strong");
      title.textContent = "Todavía no hay bloques.";
      const description = document.createElement("span");
      description.textContent = "Coloca el primero y comienza a levantar la torre desde tierra firme.";
      empty.append(symbol, title, description);
      stack.append(empty);
    } else {
      const oldestFirst = state.blocks.slice(0, 80).slice().reverse();
      const unitCount = getBabelMasonryUnitCount(window.innerWidth);
      const courses = buildBabelMasonryCourses(oldestFirst, unitCount);
      for (const course of courses.slice().reverse()) {
        const row = document.createElement("div");
        row.className = "tower-course";
        row.dataset.courseIndex = String(course.index);
        row.setAttribute("role", "group");
        row.setAttribute("aria-label", "Hilada " + (course.index + 1));
        for (const brick of course.bricks) {
          const isNewBlock = Number(brick.block.number) === Number(animateNumber);
          const delay = options.initialBuild ? Math.min(brick.index * 14, 1050) : 0;
          const tile = makeBlock(brick.block, brick.index, isNewBlock || Boolean(options.initialBuild), {
            span: brick.span,
            kind: brick.kind,
            courseIndex: course.index,
            delay
          });
          row.append(tile);
        }
        stack.append(row);
      }
    }
    height.textContent = formatNumber(state.totalBlocks);
    visibleCount.textContent = state.blocks.length + " de " + formatNumber(state.totalBlocks) + " bloques";
    updateAtmosphere();
    if (animateNumber) animateTowerShift(previousPositions, animateNumber);
  }

  let lastMasonryUnits = getBabelMasonryUnitCount(window.innerWidth);
  let masonryResizeFrame = 0;
  window.addEventListener("resize", () => {
    const nextUnits = getBabelMasonryUnitCount(window.innerWidth);
    if (nextUnits === lastMasonryUnits) return;
    lastMasonryUnits = nextUnits;
    if (masonryResizeFrame) window.cancelAnimationFrame(masonryResizeFrame);
    masonryResizeFrame = window.requestAnimationFrame(() => {
      masonryResizeFrame = 0;
      renderTower();
    });
  }, { passive: true });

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
      const tower=await responses[0].json(); state.blocks=Array.isArray(tower.latest)?tower.latest:[]; state.totalBlocks=Number(tower.totalBlocks)||0; renderTower(0, { initialBuild: true });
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
      const response=await fetch("/api/babel/blocks",{method:"POST",headers:{"Content-Type":"application/json","X-CSRF-Token":state.csrfToken},body:JSON.stringify({
        message,
        shape: letterShapeInput?.value || "sheet",
        color: normalizeLetterColor(letterColorInput?.value || "#ffffff")
      })});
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