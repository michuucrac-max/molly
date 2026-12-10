(() => {
  "use strict";

  // Hidden route: unlocks personalization only; there is no embedded game.
  const riddleKey = "molly_web_secret_route_v4";
  const defaults = { stage: 0, serversAt: 0, infoStep: 0, nachi: 0, ellie: 0, unlocked: false };
  const readRiddle = () => { try { return { ...defaults, ...JSON.parse(localStorage.getItem(riddleKey) || "{}") }; } catch { return { ...defaults }; } };
  const saveRiddle = value => { try { localStorage.setItem(riddleKey, JSON.stringify(value)); } catch {} };
  const riddle = readRiddle();
  const path = location.pathname.replace(/\/$/, "") || "/";
  const homeLink = event => event.target.closest('a[href="/"], .molly-global-brand');
  const notifyFound = () => {
    let note = document.getElementById("molly-secret-found");
    if (!note) {
      note = document.createElement("div");
      note.id = "molly-secret-found";
      note.setAttribute("role", "status");
      note.setAttribute("aria-live", "polite");
      note.textContent = "¡Has encontrado algo! Dirígete hacia abajo.";
      Object.assign(note.style, { position:"fixed", left:"50%", bottom:"22px", transform:"translateX(-50%)", zIndex:"10020", width:"min(92vw,520px)", padding:"15px 20px", border:"1px solid #ff9ed288", borderRadius:"16px", background:"linear-gradient(110deg,#351b43f5,#21152ff5)", color:"#fff5ff", fontWeight:"850", textAlign:"center", boxShadow:"0 12px 38px #0009" });
      document.body.append(note);
    }
    note.hidden = false;
    clearTimeout(note._hideTimer);
    note._hideTimer = setTimeout(() => { note.hidden = true; }, 4200);
    const rewardSection = document.getElementById("molly-secret-customization");
    if (rewardSection) rewardSection.hidden = false;
  };
  const claimReward = async () => {
    try {
      localStorage.setItem("molly_secret_reward_pending", "1");
      const me = await fetch("/api/auth/me", { credentials:"same-origin", cache:"no-store" }).then(response => response.json());
      if (!me.authenticated || !me.csrfToken) return;
      const result = await fetch("/api/preferences/claim-secret-reward", {
        method:"POST", credentials:"same-origin",
        headers:{ "Content-Type":"application/json", "x-csrf-token":me.csrfToken },
        body:JSON.stringify({ source:"riddle" })
      });
      if (!result.ok) return;
      localStorage.removeItem("molly_secret_reward_pending");
    } catch {}
  };
  const unlockCustomization = () => {
    const current = readRiddle();
    if (current.unlocked) { notifyFound(); return; }
    current.unlocked = true;
    current.stage = 5;
    saveRiddle(current);
    notifyFound();
    claimReward();
  };
  if (riddle.unlocked || riddle.stage >= 5) {
    const rewardSection = document.getElementById("molly-secret-customization");
    if (rewardSection) rewardSection.hidden = false;
  } else if (path === "/" && riddle.stage === 0) {
    let reachedBottom = false;
    addEventListener("scroll", () => {
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 35) reachedBottom = true;
    }, { passive:true });
    document.addEventListener("click", event => {
      if (!reachedBottom || !event.target.closest('a[href="#inicio"]')) return;
      const current = readRiddle();
      if (current.stage === 0) { current.stage = 1; saveRiddle(current); }
    }, true);
  } else if (path === "/servers" && riddle.stage === 1) {
    if (!riddle.serversAt) { riddle.serversAt = Date.now(); saveRiddle(riddle); }
    document.addEventListener("click", event => {
      if (!homeLink(event)) return;
      const current = readRiddle();
      if (current.stage !== 1 || !current.serversAt) return;
      if (Date.now() - current.serversAt >= 5000) {
        current.stage = 2;
        current.infoStep = 0;
        saveRiddle(current);
      }
    }, true);
  } else if (path === "/info" && riddle.stage === 2) {
    const order = ["embeds", "economia", "novedades"];
    const visit = () => {
      const section = location.hash.replace(/^#/, "").toLowerCase();
      const current = readRiddle();
      if (current.stage !== 2 || !order[current.infoStep]) return;
      if (section === order[current.infoStep]) {
        current.infoStep += 1;
        if (current.infoStep >= order.length) current.stage = 3;
        saveRiddle(current);
      }
    };
    visit();
    addEventListener("hashchange", visit);
    document.addEventListener("click", event => {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      setTimeout(visit, 0);
    }, true);
    document.addEventListener("click", event => {
      if (!homeLink(event)) return;
      const current = readRiddle();
      if (current.stage === 3) { current.stage = 4; saveRiddle(current); }
    }, true);
  } else if (path === "/" && riddle.stage === 4) {
    const bindDevelopers = () => {
      const team = document.getElementById("developers");
      if (!team) return;
      [...team.querySelectorAll(".dev")].forEach((card, index) => {
        if (card.dataset.secretBound) return;
        const name = card.querySelector(".dev-name")?.textContent?.toLowerCase() || "";
        const who = name.includes("nachi") ? "nachi" : name.includes("ellie") ? "ellie" : index === 0 ? "nachi" : index === 1 ? "ellie" : "";
        if (!who) return;
        card.dataset.secretBound = "1";
        card.style.cursor = "pointer";
        card.addEventListener("click", () => {
          const current = readRiddle();
          if (current.stage !== 4) return;
          current[who] = Math.min((current[who] || 0) + 1, who === "nachi" ? 6 : 7);
          saveRiddle(current);
          if (current.nachi >= 6 && current.ellie >= 7) unlockCustomization();
        });
      });
    };
    const team = document.getElementById("developers");
    if (team) {
      new MutationObserver(bindDevelopers).observe(team, { childList:true, subtree:true });
      bindDevelopers();
    }
  }

})();
