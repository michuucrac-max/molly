(() => {
  "use strict";
  const styleId = "molly-global-nav-css";
  if (!document.getElementById(styleId)) {
    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = `
      body{isolation:isolate}
      body::before{z-index:0!important;pointer-events:none!important}
      #molly-season-particles{z-index:1!important;pointer-events:none!important}
      body>header.molly-site-header{position:sticky!important;top:0!important;z-index:1000!important;width:100vw;margin-left:calc(50% - 50vw);isolation:isolate;background:rgba(23,15,34,.94)!important;backdrop-filter:blur(18px);border-bottom:1px solid #ffffff20;box-shadow:0 8px 28px #08040b35}
      .molly-global-nav{width:min(1180px,100%);min-height:68px;margin:auto;padding:8px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;position:relative;z-index:1001}
      .molly-global-brand{font-weight:950;font-size:1.12rem;letter-spacing:-.03em;color:#ff9ed2;text-decoration:none;white-space:nowrap}
      .molly-global-links{display:flex;align-items:center;gap:7px}
      .molly-global-links>a{width:42px;height:42px;display:grid;place-items:center;border:1px solid #ffffff20;border-radius:13px;background:#ffffff0b;color:#fff5ff;text-decoration:none;font-size:1.08rem;transition:background .18s,border-color .18s,transform .18s}
      .molly-global-links>a:hover,.molly-profile-trigger:hover{background:#ed9dcc25;border-color:#ff9ed277;transform:translateY(-1px)}
      .molly-profile{position:relative;z-index:1002}
      .molly-profile-trigger{display:flex;align-items:center;gap:8px;min-height:42px;padding:5px 10px;border:1px solid #ffffff25;border-radius:14px;background:#ffffff0b;color:#fff5ff;font:inherit;cursor:pointer}
      .molly-profile-trigger img{width:29px;height:29px;border-radius:50%;object-fit:cover}
      .molly-profile-menu{position:absolute;right:0;top:calc(100% + 9px);z-index:1003;width:min(250px,calc(100vw - 24px));padding:8px;border:1px solid #ffffff30;border-radius:15px;background:#21152f;box-shadow:0 18px 50px #000b;backdrop-filter:blur(20px)}
      .molly-profile-menu[hidden],.molly-profile-menu [hidden]{display:none!important}
      .molly-profile-menu a,.molly-profile-menu button{display:block;width:100%;padding:10px 11px;border:0;border-radius:9px;background:transparent;color:#fff5ff;text-align:left;text-decoration:none;font:inherit;cursor:pointer}
      .molly-profile-menu a:hover,.molly-profile-menu button:hover{background:#ffffff15}
      .molly-profile-menu .menu-divider{height:1px;margin:5px 7px;background:#ffffff20}
      @media(max-width:560px){.molly-global-nav{min-height:62px;padding:7px 10px;gap:6px}.molly-global-brand{font-size:.98rem}.molly-global-links{gap:4px}.molly-global-links>a{width:36px;height:38px;font-size:.96rem}.molly-profile-trigger{padding:4px 7px}.molly-profile-trigger .name{display:none}}
      @media(max-width:370px){.molly-global-brand{font-size:.88rem}.molly-global-links>a{width:33px;height:36px}}
    `;
    document.head.append(style);
  }

  let header = document.querySelector("body>header");
  if (!header) {
    header = document.createElement("header");
    document.body.insertBefore(header, document.body.firstChild);
  }
  header.classList.add("molly-site-header");
  header.innerHTML = `
    <nav class="molly-global-nav" aria-label="Navegación principal">
      <a class="molly-global-brand" href="/" aria-label="Molly, página principal">♡ Molly</a>
      <div class="molly-global-links">
        <a href="/" aria-label="Inicio" title="Inicio">🏠</a>
        <a href="/social" aria-label="Social" title="Social">👥</a>
        <a href="/servers" aria-label="Servidores" title="Servidores">🌐</a>
        <a href="/economy" aria-label="Economía" title="Economía">🏆</a>
        <a href="/help" aria-label="Documentación" title="Documentación">❔</a>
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
          <a href="/auth/discord" id="molly-profile-login">Iniciar sesión con Discord</a>
          <button type="button" id="molly-profile-logout" hidden>Cerrar sesión</button>
        </div>
      </div>
    </nav>`;

  const trigger = document.getElementById("molly-profile-trigger");
  const menu = document.getElementById("molly-profile-menu");
  const closeMenu = () => { menu.hidden = true; trigger.setAttribute("aria-expanded", "false"); };
  trigger.addEventListener("click", () => {
    const open = menu.hidden;
    menu.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", event => {
    if (!event.target.closest(".molly-profile")) closeMenu();
  });
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });

  fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" })
    .then(response => response.json())
    .then(data => {
      if (!data.authenticated || !data.user) return;
      document.getElementById("molly-profile-name").textContent =
        data.user.globalName || data.user.username || "Mi cuenta";
      document.getElementById("molly-profile-avatar").src = data.user.avatar
        ? "https://cdn.discordapp.com/avatars/" + data.user.id + "/" + data.user.avatar + ".png?size=64"
        : "https://cdn.discordapp.com/embed/avatars/0.png";
      document.getElementById("molly-profile-login").hidden = true;
      const logout = document.getElementById("molly-profile-logout");
      logout.hidden = false;
      logout.addEventListener("click", async () => {
        logout.disabled = true;
        try {
          const response = await fetch("/api/auth/logout", {
            method: "POST", credentials: "same-origin",
            headers: { "Content-Type": "application/json", "x-csrf-token": data.csrfToken || "" },
            body: "{}"
          });
          if (!response.ok) throw new Error("No se pudo cerrar la sesión.");
          location.reload();
        } catch (error) {
          logout.disabled = false;
          logout.textContent = error.message || "Error al cerrar sesión";
        }
      });
    })
    .catch(() => {});
})();