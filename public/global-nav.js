(() => {
  "use strict";
  const styleId = "molly-global-nav-css";
  if (!document.getElementById(styleId)) {
    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = `
      body{isolation:isolate}\n      body:has(>header.molly-site-header){padding-top:0!important}\n      body>header.molly-site-header+main{padding-top:24px}
      body::before{z-index:0!important;pointer-events:none!important}
      #molly-season-particles{z-index:1!important;pointer-events:none!important}
      body>header.molly-site-header{position:sticky!important;top:0!important;z-index:1000!important;width:100vw;margin-left:calc(50% - 50vw);isolation:isolate;background:rgba(17,36,27,.94)!important;backdrop-filter:blur(18px);border-bottom:1px solid #ffffff20;box-shadow:0 8px 28px #08040b35}
      .molly-global-nav{width:min(1180px,100%);min-height:68px;margin:auto;padding:8px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;position:relative;z-index:1001}
      .molly-global-brand{font-weight:950;font-size:1.12rem;letter-spacing:-.03em;color:#e8b4d6;text-decoration:none;white-space:nowrap}
      .molly-global-links{display:flex;align-items:center;gap:7px}
      .molly-global-links>a{width:42px;height:42px;display:grid;place-items:center;text-align:center;line-height:1;border:1px solid #ffffff20;border-radius:13px;background:#ffffff0b;color:#f4f3ea;text-decoration:none;font-size:1.08rem;transition:background .18s,border-color .18s,transform .18s}
      .molly-global-links>a:hover,.molly-profile-trigger:hover{background:#b8d0b61b;border-color:#e8b4d677;transform:translateY(-1px)}
      .molly-profile{position:relative;z-index:1002}
      .molly-profile-trigger{display:flex;align-items:center;gap:8px;min-height:42px;padding:5px 10px;border:1px solid #ffffff25;border-radius:14px;background:#ffffff0b;color:#f4f3ea;font:inherit;cursor:pointer}
      .molly-profile-trigger img{width:29px;height:29px;border-radius:50%;object-fit:cover}\n      .molly-profile>.account{position:relative;display:flex;align-items:center}\n      .molly-profile>.account summary{display:flex;align-items:center;gap:8px;min-height:42px;padding:5px 10px;border:1px solid #ffffff25;border-radius:14px;background:#ffffff0b;color:#f4f3ea;cursor:pointer}\n      .molly-profile>.account summary img{width:29px;height:29px;border-radius:50%;object-fit:cover}\n      .molly-profile>.account .profile-menu{position:absolute;right:0;top:calc(100% + 9px);z-index:1003;max-height:min(70vh,560px);overflow-y:auto;background:#20352b;border:1px solid #ffffff30;border-radius:15px;padding:8px;box-shadow:0 18px 50px #000b}
      .molly-profile-menu{position:absolute;right:0;top:calc(100% + 9px);z-index:1003;width:min(270px,calc(100vw - 24px));max-height:min(70vh,560px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#789b79 #20352b;padding:8px;border:1px solid #ffffff30;border-radius:15px;background:#20352b;box-shadow:0 18px 50px #000b;backdrop-filter:blur(20px)}
      .molly-profile-menu[hidden],.molly-profile-menu [hidden]{display:none!important}
      .molly-profile-menu a,.molly-profile-menu button{display:block;width:100%;padding:10px 11px;border:0;border-radius:9px;background:transparent;color:#f4f3ea;text-align:left;text-decoration:none;font:inherit;cursor:pointer}
      .molly-profile-menu a:hover,.molly-profile-menu button:hover{background:#ffffff15}
      .molly-profile-menu .menu-divider{height:1px;margin:5px 7px;background:#ffffff20}\n      .molly-legal-toggle{display:flex!important;align-items:center;justify-content:space-between;text-align:left!important}\n      .molly-legal-submenu{margin:2px 0 5px 10px;padding-left:7px;border-left:1px solid #ffffff25}\n      .molly-legal-submenu[hidden]{display:none!important}\n      .molly-profile-menu .molly-legal-submenu a{padding:8px 10px;font-size:.92rem}\n      .molly-profile-menu::-webkit-scrollbar{width:7px}.molly-profile-menu::-webkit-scrollbar-thumb{background:#789b7988;border-radius:10px}.molly-profile-menu::-webkit-scrollbar-track{background:#20352b}
      @media(max-width:560px){.molly-global-nav{min-height:62px;padding:7px 10px;gap:6px}.molly-global-brand{font-size:.98rem}.molly-global-links{gap:4px}.molly-global-links>a{width:36px;height:38px;font-size:.96rem}.molly-profile-trigger{padding:4px 7px}.molly-profile-trigger .name{display:none}}
      @media(max-width:370px){.molly-global-brand{font-size:.88rem}.molly-global-links>a{width:33px;height:36px}}
    `;
    document.head.append(style);
  }

  const oldHeader = document.querySelector("body>header");
  const dashboardAccount = document.getElementById("account");
  let header = oldHeader;
  if (!header) {
    header = document.createElement("header");
    document.body.insertBefore(header, document.body.firstChild);
  }
  header.classList.add("molly-site-header");
  header.innerHTML = `
    <nav class="molly-global-nav" aria-label="Navegación principal">
      <a class="molly-global-brand" href="/" aria-label="Molly, página principal">♡ Molly</a>
      <div class="molly-global-links">
        <a href="/" data-section="home" aria-label="Inicio" title="Inicio">🏠</a>
        <a href="/social" data-section="social" aria-label="Social" title="Social">👥</a>
        <a href="/servers" data-section="servers" aria-label="Molly Servers" title="Molly Servers">🌐</a>
        <a href="/bots" data-section="bots" aria-label="Molly Bots" title="Molly Bots">🤖</a>
        <a href="/economy" data-section="economy" aria-label="Economía" title="Economía">🏆</a>
        <a href="/help" data-section="help" aria-label="Documentación" title="Documentación">❔</a>
      </div>
      <div class="molly-profile">
        <button class="molly-profile-trigger" id="molly-profile-trigger" type="button" aria-expanded="false" aria-controls="molly-profile-menu">
          <img id="molly-profile-avatar" src="https://cdn.discordapp.com/embed/avatars/0.png" alt="">
          <span class="name" id="molly-profile-name">Perfil</span><span aria-hidden="true">⌄</span>
        </button>
        <div class="molly-profile-menu" id="molly-profile-menu" hidden>
          <a href="/my-profile">♡ Mi perfil</a>
          <a href="/dashboard">⚙️ Mi dashboard</a>
          <a href="/fanarts">🎨 Fanarts</a>
          <a href="/preferences">🎨 Personalizar página</a>
          <a href="/donate">💗 Donaciones</a>
          <a href="/#equipo">👥 Equipo</a>
          <div class="menu-divider"></div>
          <button class="molly-legal-toggle" id="molly-legal-toggle" type="button" aria-expanded="false">⚖️ Legal <span aria-hidden="true">⌄</span></button>
          <div class="molly-legal-submenu" id="molly-legal-submenu" hidden>
            <a href="/terms">📄 Términos de servicio</a>
            <a href="/privacy">🔒 Política de privacidad</a>
            <a href="/help">📚 Documentación</a>
          </div>
          <div class="menu-divider"></div>
          <a href="/auth/discord" id="molly-profile-login">Iniciar sesión con Discord</a>
          <button type="button" id="molly-profile-logout" hidden>Cerrar sesión</button>
        </div>
      </div>
    </nav>`;

  if (dashboardAccount) {
    const profile = header.querySelector(".molly-profile");
    const trigger = header.querySelector("#molly-profile-trigger");
    const menu = header.querySelector("#molly-profile-menu");
    trigger.remove();
    menu.remove();
    profile.append(dashboardAccount);
    if (oldHeader && oldHeader !== header) oldHeader.remove();
  }

  const currentPath = location.pathname.replace(/\/$/, "") || "/";
  const activeSection = currentPath === "/" ? "home"
    : currentPath.startsWith("/social") ? "social"
    : currentPath.startsWith("/servers") ? "servers"
    : currentPath.startsWith("/bots") ? "bots"
    : currentPath.startsWith("/economy") ? "economy"
    : currentPath.startsWith("/help") ? "help" : "";
  header.querySelectorAll(".molly-global-links a").forEach(link => {
    if (link.dataset.section === activeSection) link.remove();
  });

  const trigger = document.getElementById("molly-profile-trigger");
  const menu = document.getElementById("molly-profile-menu");
  const legalToggle = document.getElementById("molly-legal-toggle");
  const legalSubmenu = document.getElementById("molly-legal-submenu");
  if (legalToggle && legalSubmenu) legalToggle.addEventListener("click", () => {
    const open = legalSubmenu.hidden;
    legalSubmenu.hidden = !open;
    legalToggle.setAttribute("aria-expanded", String(open));
  });
  const closeMenu = () => {
    if (!menu || !trigger) return;
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    if (legalSubmenu) legalSubmenu.hidden = true;
    if (legalToggle) legalToggle.setAttribute("aria-expanded", "false");
  };
  if (trigger && menu) {
    trigger.addEventListener("click", () => {
      const open = menu.hidden;
      menu.hidden = !open;
      trigger.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", event => {
      if (!event.target.closest(".molly-profile")) closeMenu();
    });
    document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });
  }

  const refreshAccountProfile = async () => {
    try {
      const response = await fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" });
      const data = await response.json();
      if (!data.authenticated || !data.user) return;
      const avatarUrl = data.user.avatarUrl || "https://cdn.discordapp.com/embed/avatars/0.png";
      const displayName = data.user.globalName || data.user.username || "Mi cuenta";
      if (dashboardAccount) {
        const dashboardAvatar = document.getElementById("avatar");
        const dashboardName = document.getElementById("username");
        if (dashboardAvatar) dashboardAvatar.src = avatarUrl;
        if (dashboardName) dashboardName.textContent = displayName;
      } else {
        const navAvatar = document.getElementById("molly-profile-avatar");
        const navName = document.getElementById("molly-profile-name");
        if (navAvatar) navAvatar.src = avatarUrl;
        if (navName) navName.textContent = displayName;
        const login = document.getElementById("molly-profile-login");
        const logout = document.getElementById("molly-profile-logout");
        if (login) login.hidden = true;
        if (logout) {
          logout.hidden = false;
          if (!logout.dataset.bound) {
            logout.dataset.bound = "true";
            logout.addEventListener("click", async () => {
              logout.disabled = true;
              try {
                const result = await fetch("/api/auth/logout", {
                  method: "POST", credentials: "same-origin",
                  headers: { "Content-Type": "application/json", "x-csrf-token": data.csrfToken || "" },
                  body: "{}"
                });
                if (!result.ok) throw new Error("No se pudo cerrar la sesión.");
                location.reload();
              } catch (error) {
                logout.disabled = false;
                logout.textContent = error.message || "Error al cerrar sesión";
              }
            });
          }
        }
      }
    } catch {}
  };
  refreshAccountProfile();
  setInterval(() => {
    if (document.visibilityState === "visible") refreshAccountProfile();
  }, 60_000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshAccountProfile();
  });
})();