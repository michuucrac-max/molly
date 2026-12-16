(() => {
  "use strict";

  // Keep the profile page's established visual treatment; style other public pages consistently.
  const preserveProfileTheme = location.pathname === "/my-profile" || location.pathname.startsWith("/profile/");
  if (!preserveProfileTheme) {
    if (!document.querySelector('link[data-molly-minimal-theme]')) {
      const theme = document.createElement("link");
      theme.rel = "stylesheet";
      theme.href = "/molly-minimal.css?v=0.43.80";
      theme.dataset.mollyMinimalTheme = "true";
      document.head.append(theme);
    }
    if (!document.getElementById("molly-cosmic-sky-script")) {
      const sky = document.createElement("script");
      sky.id = "molly-cosmic-sky-script";
      sky.src = "/cosmic-sky.js?v=0.43.80";
      sky.async = true;
      document.head.append(sky);
    }
  }

  const styleId = "molly-global-nav-css";
  if (!document.getElementById(styleId)) {
    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = [
      "body{isolation:isolate}",
      "body:has(>header.molly-site-header){padding-top:0!important}",
      "body>header.molly-site-header+main{padding-top:24px}",
      "body::before{z-index:-1!important;pointer-events:none!important}",
      "body>header.molly-site-header{position:static!important;top:auto!important;bottom:auto!important;transform:none!important;z-index:1000!important;width:100%;max-width:100%;margin-left:0;isolation:isolate;background:transparent!important;background-color:transparent!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important}",
      ".molly-global-nav{width:min(1220px,100%);min-height:72px;margin:auto;padding:9px 18px;display:flex;align-items:center;gap:18px;position:relative;z-index:1001}",
      ".molly-global-brand{flex:0 0 auto;font-weight:950;font-size:1.18rem;letter-spacing:-.04em;color:#ff9ed2;text-decoration:none;white-space:nowrap}",
      ".molly-global-links{display:flex;align-items:center;justify-content:center;gap:6px;margin-left:auto}",
      ".molly-global-links>a[hidden]{display:none!important}",
      ".molly-global-links>a,.molly-nav-trigger{min-height:40px;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:0 8px;border:0;border-radius:0;background:transparent;color:#f2f3fa;text-decoration:none;font:inherit;font-size:.88rem;font-weight:750;white-space:nowrap;cursor:pointer;transition:opacity .18s,text-decoration-color .18s}",
      ".molly-global-links>a:hover,.molly-nav-trigger:hover{background:transparent!important;border:0!important;box-shadow:none!important;transform:none!important;opacity:.76;text-decoration:underline}",
      ".molly-global-links>a[aria-current=page],.molly-nav-group.is-active>.molly-nav-trigger{background:transparent!important;border:0!important;color:#ffffff;text-decoration:underline}",
      ".molly-nav-group{position:relative}",
      ".molly-nav-trigger{appearance:none}",
      ".molly-nav-trigger .chevron{font-size:.75rem;opacity:.75;transition:transform .18s}",
      ".molly-nav-trigger[aria-expanded=true] .chevron{transform:rotate(180deg)}",
      ".molly-nav-menu{position:absolute;top:calc(100% + 9px);left:0;z-index:1003;min-width:220px;padding:12px;border:1px solid #ffffff24;border-radius:2px;background:#050505!important;box-shadow:none;backdrop-filter:none}",
      ".molly-nav-menu[hidden],.molly-profile-menu[hidden],.molly-profile-menu [hidden]{display:none!important}",
      ".molly-nav-menu a{display:flex;align-items:center;gap:9px;width:100%;padding:7px 2px;border:0;border-radius:0;background:transparent!important;color:#f2f3fa;text-decoration:none;font-size:.88rem;font-weight:650}",
      ".molly-nav-menu a:hover{background:transparent!important;border:0;box-shadow:none;text-decoration:underline;opacity:.78}",
      ".molly-profile{position:relative;z-index:1002;flex:0 0 auto;margin-left:4px}",
      ".molly-profile-trigger{display:flex;align-items:center;gap:8px;min-height:42px;padding:0 6px;border:0;border-radius:0;background:transparent!important;color:#f2f3fa;font:inherit;cursor:pointer}",
      ".molly-profile-trigger:hover{background:transparent!important;border:0;box-shadow:none;transform:none;opacity:.76;text-decoration:underline}",
      ".molly-profile-trigger img{width:29px;height:29px;border-radius:50%;object-fit:cover}",
      ".molly-profile>.account{position:relative;display:flex;align-items:center}",
      ".molly-profile>.account summary{display:flex;align-items:center;gap:8px;min-height:42px;padding:0 6px;border:0;border-radius:0;background:transparent!important;color:#f2f3fa;cursor:pointer;list-style:none}",
      ".molly-profile>.account summary::-webkit-details-marker{display:none}",
      ".molly-profile>.account summary img{width:29px;height:29px;border-radius:50%;object-fit:cover}",
      ".molly-profile>.account .profile-menu{position:absolute;right:0;top:calc(100% + 9px);z-index:1003;max-height:min(70vh,560px);overflow-y:auto;background:#050505!important;border:1px solid #ffffff24;border-radius:2px;padding:12px;box-shadow:none}",
      ".molly-profile-menu{position:absolute;right:0;top:calc(100% + 9px);z-index:1003;width:min(270px,calc(100vw - 24px));max-height:min(70vh,560px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#555 #050505;padding:12px;border:1px solid #ffffff24;border-radius:2px;background:#050505!important;box-shadow:none;backdrop-filter:none}",
      ".molly-profile-menu a,.molly-profile-menu button{display:block;width:100%;padding:7px 2px;border:0;border-radius:0;background:transparent!important;color:#f2f3fa;text-align:left;text-decoration:none;font:inherit;font-size:.88rem;cursor:pointer}",
      ".molly-profile-menu a:hover,.molly-profile-menu button:hover{background:transparent!important;border:0;box-shadow:none;transform:none;text-decoration:underline;opacity:.78}",
      ".molly-profile-menu .menu-caption{padding:7px 11px 3px;color:#bdaacb;font-size:.68rem;font-weight:850;letter-spacing:.1em;text-transform:uppercase}",
      ".molly-profile-menu .menu-divider{height:1px;margin:6px 0;background:#ffffff20}",
      ".molly-profile-menu::-webkit-scrollbar{width:7px}.molly-profile-menu::-webkit-scrollbar-thumb{background:#bd91cf88;border-radius:10px}.molly-profile-menu::-webkit-scrollbar-track{background:#21152f}",
      ".molly-global-nav a:focus-visible,.molly-global-nav button:focus-visible{outline:1px dotted #e8eaf5!important;outline-offset:4px;background:transparent!important;box-shadow:none!important}",
      "@media(max-width:760px){.molly-global-nav{flex-wrap:wrap;justify-content:space-between;gap:7px;padding:8px 12px}.molly-global-brand{font-size:1.04rem}.molly-global-links{order:3;flex:1 0 100%;margin:0;justify-content:center;flex-wrap:wrap;gap:4px}.molly-global-links>a,.molly-nav-trigger{min-height:36px;padding:0 10px;font-size:.82rem}.molly-profile{margin-left:auto}}",
      "@media(max-width:420px){.molly-global-nav{padding:7px 9px}.molly-global-links{justify-content:flex-start}.molly-global-links>a,.molly-nav-trigger{padding:0 8px;font-size:.78rem}.molly-profile-trigger{padding:4px 7px}.molly-profile-trigger .name{display:none}}",
      "@media(prefers-reduced-motion:reduce){.molly-global-nav *{transition:none!important;transform:none!important}}"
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
        '<a href="/" data-section="home">Inicio</a>',
        '<a href="/dashboard" data-section="dashboard">Dashboard</a>',
        '<a href="/servers" data-section="servers">Servidores</a>',
        '<a href="/help" data-section="help">Documentación</a>',
        '<a href="/privacy" data-section="privacy">Privacidad</a>',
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
    : currentPath.startsWith("/dashboard") ? "dashboard"
    : currentPath.startsWith("/servers") ? "servers"
    : currentPath.startsWith("/bots") ? "bots"
    : currentPath.startsWith("/help") ? "help"
    : currentPath.startsWith("/privacy") || currentPath.startsWith("/terms") ? "privacy" : "";
  const activeLink = header.querySelector('.molly-global-links a[data-section="' + activeSection + '"]');
  if (activeLink) {
    activeLink.hidden = true;
    activeLink.removeAttribute("aria-current");
  }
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

  const recordDiarySecretClick = (source, threshold) => {
    const unlockedKey = "molly_diary_" + source + "_unlocked";
    const countKey = "molly_diary_" + source + "_clicks";
    try {
      if (localStorage.getItem(unlockedKey) === "1") return false;
      const clicks = (Number(localStorage.getItem(countKey)) || 0) + 1;
      localStorage.setItem(countKey, String(clicks));
      if (clicks < threshold) return false;
      localStorage.setItem(unlockedKey, "1");
      window.dispatchEvent(new CustomEvent("molly:diary-unlock", { detail: { source } }));
      return true;
    } catch {
      return false;
    }
  };

  const privacyDiaryLink = header.querySelector('.molly-global-links a[href="/privacy"]');
  privacyDiaryLink?.addEventListener("click", event => {
    if (!recordDiarySecretClick("privacy", 12)) return;
    event.preventDefault();
    if (location.pathname !== "/") location.assign("/?molly-diary=privacy");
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
      const discovered = recordDiarySecretClick("profile", 5);
      if (discovered && location.pathname !== "/") location.assign("/?molly-diary=profile");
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

  document.documentElement.lang = "es";
})();