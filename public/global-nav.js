(() => {
  "use strict";

  const styleId = "molly-global-nav-css";
  if (!document.getElementById(styleId)) {
    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = [
      "body{isolation:isolate}",
      "body:has(>header.molly-site-header){padding-top:0!important}",
      "body>header.molly-site-header+main{padding-top:24px}",
      "body::before{z-index:0!important;pointer-events:none!important}",
      "#molly-season-particles{z-index:1!important;pointer-events:none!important}",
      "body>header.molly-site-header{position:sticky!important;top:0!important;z-index:1000!important;width:100vw;margin-left:calc(50% - 50vw);isolation:isolate;background:rgba(23,15,34,.96)!important;backdrop-filter:blur(18px);border-bottom:1px solid #ffffff20;box-shadow:0 8px 28px #08040b35}",
      ".molly-global-nav{width:min(1220px,100%);min-height:72px;margin:auto;padding:9px 18px;display:flex;align-items:center;gap:18px;position:relative;z-index:1001}",
      ".molly-global-brand{flex:0 0 auto;font-weight:950;font-size:1.18rem;letter-spacing:-.04em;color:#ff9ed2;text-decoration:none;white-space:nowrap}",
      ".molly-global-links{display:flex;align-items:center;justify-content:center;gap:6px;margin-left:auto}",
      ".molly-global-links>a,.molly-nav-trigger{min-height:40px;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:0 12px;border:1px solid transparent;border-radius:12px;background:transparent;color:#fff5ff;text-decoration:none;font:inherit;font-size:.88rem;font-weight:750;white-space:nowrap;cursor:pointer;transition:background .18s,border-color .18s,transform .18s}",
      ".molly-global-links>a:hover,.molly-nav-trigger:hover{background:#ed9dcc20;border-color:#ff9ed255;transform:translateY(-1px)}",
      ".molly-global-links>a[aria-current=page],.molly-nav-group.is-active>.molly-nav-trigger{background:#ed9dcc1c;border-color:#ff9ed277;color:#ffd0e8}",
      ".molly-nav-group{position:relative}",
      ".molly-nav-trigger{appearance:none}",
      ".molly-nav-trigger .chevron{font-size:.75rem;opacity:.75;transition:transform .18s}",
      ".molly-nav-trigger[aria-expanded=true] .chevron{transform:rotate(180deg)}",
      ".molly-nav-menu{position:absolute;top:calc(100% + 9px);left:0;z-index:1003;min-width:220px;padding:7px;border:1px solid #ffffff30;border-radius:15px;background:#21152f;box-shadow:0 18px 50px #000b;backdrop-filter:blur(20px)}",
      ".molly-nav-menu[hidden],.molly-profile-menu[hidden],.molly-profile-menu [hidden]{display:none!important}",
      ".molly-nav-menu a{display:flex;align-items:center;gap:9px;width:100%;padding:10px 11px;border-radius:9px;color:#fff5ff;text-decoration:none;font-size:.88rem;font-weight:650}",
      ".molly-nav-menu a:hover{background:#ffffff15}",
      ".molly-profile{position:relative;z-index:1002;flex:0 0 auto;margin-left:4px}",
      ".molly-profile-trigger{display:flex;align-items:center;gap:8px;min-height:42px;padding:5px 10px;border:1px solid #ffffff25;border-radius:14px;background:#ffffff0b;color:#fff5ff;font:inherit;cursor:pointer}",
      ".molly-profile-trigger:hover{background:#ed9dcc25;border-color:#ff9ed277}",
      ".molly-profile-trigger img{width:29px;height:29px;border-radius:50%;object-fit:cover}",
      ".molly-profile>.account{position:relative;display:flex;align-items:center}",
      ".molly-profile>.account summary{display:flex;align-items:center;gap:8px;min-height:42px;padding:5px 10px;border:1px solid #ffffff25;border-radius:14px;background:#ffffff0b;color:#fff5ff;cursor:pointer;list-style:none}",
      ".molly-profile>.account summary::-webkit-details-marker{display:none}",
      ".molly-profile>.account summary img{width:29px;height:29px;border-radius:50%;object-fit:cover}",
      ".molly-profile>.account .profile-menu{position:absolute;right:0;top:calc(100% + 9px);z-index:1003;max-height:min(70vh,560px);overflow-y:auto;background:#21152f;border:1px solid #ffffff30;border-radius:15px;padding:8px;box-shadow:0 18px 50px #000b}",
      ".molly-profile-menu{position:absolute;right:0;top:calc(100% + 9px);z-index:1003;width:min(270px,calc(100vw - 24px));max-height:min(70vh,560px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#bd91cf #21152f;padding:8px;border:1px solid #ffffff30;border-radius:15px;background:#21152f;box-shadow:0 18px 50px #000b;backdrop-filter:blur(20px)}",
      ".molly-profile-menu a,.molly-profile-menu button{display:block;width:100%;padding:10px 11px;border:0;border-radius:9px;background:transparent;color:#fff5ff;text-align:left;text-decoration:none;font:inherit;font-size:.88rem;cursor:pointer}",
      ".molly-profile-menu a:hover,.molly-profile-menu button:hover{background:#ffffff15}",
      ".molly-profile-menu .menu-caption{padding:7px 11px 3px;color:#bdaacb;font-size:.68rem;font-weight:850;letter-spacing:.1em;text-transform:uppercase}",
      ".molly-profile-menu .menu-divider{height:1px;margin:6px 7px;background:#ffffff20}",
      ".molly-profile-menu::-webkit-scrollbar{width:7px}.molly-profile-menu::-webkit-scrollbar-thumb{background:#bd91cf88;border-radius:10px}.molly-profile-menu::-webkit-scrollbar-track{background:#21152f}",
      ".molly-global-nav a:focus-visible,.molly-global-nav button:focus-visible{outline:2px solid #ff9ed2;outline-offset:3px}",
      "@media(max-width:760px){.molly-global-nav{flex-wrap:wrap;justify-content:space-between;gap:7px;padding:8px 12px}.molly-global-brand{font-size:1.04rem}.molly-global-links{order:3;flex:1 0 100%;margin:0;justify-content:center;flex-wrap:wrap;gap:4px}.molly-global-links>a,.molly-nav-trigger{min-height:36px;padding:0 10px;font-size:.82rem}.molly-profile{margin-left:auto}}",
      "@media(max-width:420px){.molly-global-nav{padding:7px 9px}.molly-global-links{justify-content:flex-start}.molly-global-links>a,.molly-nav-trigger{padding:0 8px;font-size:.78rem}.molly-profile-trigger{padding:4px 7px}.molly-profile-trigger .name{display:none}}",
      "@media(prefers-reduced-motion:reduce){.molly-global-nav *{transition:none!important;transform:none!important}}"
      ".molly-site-header,body>header.molly-site-header{background:rgba(17,36,27,.94)!important;border-color:#d5e6d326!important;box-shadow:0 8px 28px #07140d40}",
      ".molly-nav-menu,.molly-profile-menu,.molly-profile>.account .profile-menu{background:#20352b!important;border-color:#d5e6d326!important;color:#f4f3ea}",
      ".molly-nav-menu a,.molly-profile-menu a,.molly-profile-menu button{color:#f1f3e9}",
      ".molly-global-links>a:hover,.molly-nav-trigger:hover,.molly-profile-trigger:hover{background:#b8d0b61b!important;border-color:#b8d0b666!important}",
      ".molly-global-links>a[aria-current=page],.molly-nav-group.is-active>.molly-nav-trigger{background:#b8d0b61b!important;border-color:#b8d0b666!important;color:#f0e7ef!important}",
      ".molly-global-brand{color:#e8b4d6!important}",
      ".molly-profile-trigger,.molly-profile>.account summary{background:#ffffff0a;border-color:#d5e6d326;color:#f4f3ea}",
      ".molly-nav-menu a:hover,.molly-profile-menu a:hover,.molly-profile-menu button:hover{background:#b8d0b61b!important}"
    ].join("");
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
  header.innerHTML = [
    '<nav class="molly-global-nav" aria-label="Navegación principal">',
      '<a class="molly-global-brand" href="/" aria-label="Molly, página principal">♡ Molly</a>',
      '<div class="molly-global-links">',
        '<a href="/social" data-section="social">Social</a>',
        '<div class="molly-nav-group" data-nav-group="explore">',
          '<button class="molly-nav-trigger" id="molly-explore-toggle" type="button" aria-expanded="false" aria-controls="molly-explore-menu">Explorar <span class="chevron" aria-hidden="true">⌄</span></button>',
          '<div class="molly-nav-menu" id="molly-explore-menu" hidden>',
            '<a href="/servers" data-section="servers">🌐 Molly Servers</a>',
            '<a href="/bots" data-section="bots">🤖 Molly Bots</a>',
            '<a href="/economy" data-section="economy">🏆 Economía global</a>',
          '</div>',
        '</div>',
        '<div class="molly-nav-group" data-nav-group="information">',
          '<button class="molly-nav-trigger" id="molly-information-toggle" type="button" aria-expanded="false" aria-controls="molly-information-menu">Información <span class="chevron" aria-hidden="true">⌄</span></button>',
          '<div class="molly-nav-menu" id="molly-information-menu" hidden>',
            '<a href="/help" data-section="help">❔ Ayuda y documentación</a>',
            '<a href="/terms" data-section="terms">📄 Términos de servicio</a>',
            '<a href="/privacy" data-section="privacy">🔒 Privacidad</a>',
          '</div>',
        '</div>',
        '<a href="/#novedades" id="molly-open-news">Novedades</a>',
      '</div>',
      '<div class="molly-profile">',
        '<button class="molly-profile-trigger" id="molly-profile-trigger" type="button" aria-expanded="false" aria-controls="molly-profile-menu">',
          '<img id="molly-profile-avatar" src="https://cdn.discordapp.com/embed/avatars/0.png" alt="">',
          '<span class="name" id="molly-profile-name">Perfil</span><span aria-hidden="true">⌄</span>',
        '</button>',
        '<div class="molly-profile-menu" id="molly-profile-menu" hidden>',
          '<div class="menu-caption">Mi espacio</div>',
          '<a href="/my-profile">♡ Mi perfil</a>',
          '<a href="/dashboard">⚙️ Mi dashboard</a>',
          '<a href="/preferences">🎨 Personalizar página</a>',
          '<div class="menu-divider"></div>',
          '<div class="menu-caption">Comunidad</div>',
          '<a href="/fanarts">🎨 Fanarts</a>',
          '<a href="/donate">💗 Donaciones</a>',
          '<a href="/#equipo">👥 Equipo</a>',
          '<div class="menu-divider"></div>',
          '<a href="/auth/discord" id="molly-profile-login">Iniciar sesión con Discord</a>',
          '<button type="button" id="molly-profile-logout" hidden>Cerrar sesión</button>',
        '</div>',
      '</div>',
    '</nav>'
  ].join("");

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
    : currentPath.startsWith("/help") ? "help"
    : currentPath.startsWith("/terms") ? "terms"
    : currentPath.startsWith("/privacy") ? "privacy" : "";
  const exploreActive = ["servers", "bots", "economy"].includes(activeSection);
  const informationActive = ["help", "terms", "privacy"].includes(activeSection);
  const activeLink = header.querySelector('.molly-global-links a[data-section="' + activeSection + '"]');
  if (activeLink) activeLink.setAttribute("aria-current", "page");
  if (exploreActive) header.querySelector('[data-nav-group="explore"]')?.classList.add("is-active");
  if (informationActive) header.querySelector('[data-nav-group="information"]')?.classList.add("is-active");
  if (activeSection === "home") header.querySelector(".molly-global-brand")?.setAttribute("aria-current", "page");

  const dropdowns = [
    { trigger: document.getElementById("molly-explore-toggle"), menu: document.getElementById("molly-explore-menu") },
    { trigger: document.getElementById("molly-information-toggle"), menu: document.getElementById("molly-information-menu") }
  ];
  const closeDropdowns = () => dropdowns.forEach(({ trigger, menu }) => {
    if (!trigger || !menu) return;
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
  });
  dropdowns.forEach(({ trigger, menu }) => {
    if (!trigger || !menu) return;
    trigger.addEventListener("click", () => {
      const open = menu.hidden;
      closeDropdowns();
      menu.hidden = !open;
      trigger.setAttribute("aria-expanded", String(open));
    });
    menu.querySelectorAll("a").forEach(link => link.addEventListener("click", closeDropdowns));
  });

  const trigger = document.getElementById("molly-profile-trigger");
  const menu = document.getElementById("molly-profile-menu");
  const closeMenu = () => {
    if (!menu || !trigger) return;
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
  };
  if (trigger && menu) {
    trigger.addEventListener("click", () => {
      const open = menu.hidden;
      menu.hidden = !open;
      trigger.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", event => {
      if (!event.target.closest(".molly-profile")) closeMenu();
      if (!event.target.closest(".molly-nav-group")) closeDropdowns();
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        closeMenu();
        closeDropdowns();
      }
    });
  } else {
    document.addEventListener("click", event => {
      if (!event.target.closest(".molly-nav-group")) closeDropdowns();
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") closeDropdowns();
    });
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