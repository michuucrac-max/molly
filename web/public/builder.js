(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const state = {
    csrf: "", user: null, guilds: [], guildId: "", guildName: "",
    projects: [], projectId: "", mode: "html",
    blocks: [], selectedBlock: -1, slugEdited: false,
    previewTimer: null, previewSequence: 0
  };

  const starterHtml = `<main class="welcome">
  <span class="eyebrow">MI PRIMERA WEB</span>
  <h1>Una idea puede llegar muy lejos.</h1>
  <p>Esta es tu página. Cambia el texto, añade secciones y dale tu propio estilo.</p>
  <a class="button" href="https://example.com">Descubrir más</a>
</main>`;
  const starterCss = `body { margin: 0; font-family: system-ui, sans-serif; background: #100d18; color: #f5f1fb; }
.welcome { min-height: 80vh; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; padding: 8vw; }
.eyebrow { color: #d5a2f1; letter-spacing: .18em; font-weight: 800; }
h1 { max-width: 800px; font-size: clamp(2.6rem, 8vw, 6rem); line-height: .98; letter-spacing: -.06em; }
p { max-width: 600px; color: #c8bbd5; line-height: 1.7; }
.button { display: inline-flex; padding: 13px 20px; border-radius: 999px; background: #8555a9; color: white; text-decoration: none; font-weight: 800; }`;
  const starterJs = `document.querySelector("h1")?.addEventListener("click", () => {
  console.log("¡Tu primera interacción funciona!");
});`;

  async function api(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body) headers["Content-Type"] = "application/json";
    if (state.csrf) headers["x-csrf-token"] = state.csrf;
    const response = await fetch(url, { ...options, headers, credentials: "same-origin", cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || "No se pudo completar la operación.");
      error.status = response.status; error.data = data; throw error;
    }
    return data;
  }

  function status(message, error = false, target = "editor-status") {
    const node = $(target);
    if (node) { node.textContent = message || ""; node.classList.toggle("is-error", Boolean(error)); }
  }
  function showGate(kind) {
    $("login-gate").hidden = kind !== "login";
    $("server-gate").hidden = kind !== "server";
    $("studio").hidden = kind !== "studio";
  }

  async function initialize() {
    try {
      const me = await api("/api/auth/me");
      if (!me.authenticated) { showGate("login"); return; }
      state.user = me.user || null;
      state.csrf = me.csrfToken || "";
      const result = await api("/api/page-builder/guilds");
      state.guilds = Array.isArray(result.guilds) ? result.guilds : [];
      renderServerChoices();
      showGate("server");
      const requested = new URLSearchParams(location.search).get("server");
      const preferred = state.guilds.find(guild => guild.id === requested && guild.installed);
      const installed = state.guilds.filter(guild => guild.installed);
      if (preferred) await openGuild(preferred.id);
      else if (installed.length === 1) await openGuild(installed[0].id);
      else if (!installed.length) status("No hay servidores con Bixie instalada. Selecciona uno para agregarla.", false, "server-status");
    } catch (error) {
      showGate(error.status === 401 ? "login" : "server");
      status(error.message || "No se pudieron consultar tus servidores.", true, "server-status");
    }
  }

  function renderServerChoices() {
    const select = $("server-select");
    select.replaceChildren();
    for (const guild of state.guilds) {
      const option = document.createElement("option");
      option.value = guild.id;
      option.textContent = guild.name + (guild.installed ? "" : " · Bixie no está instalada");
      select.append(option);
    }
    if (!state.guilds.length) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "No hay servidores administrables";
      select.append(option);
    }
    updateServerChoice();
  }

  function updateServerChoice() {
    const selected = state.guilds.find(guild => guild.id === $("server-select").value);
    const add = $("add-bixie");
    $("connect-server").disabled = !selected?.installed;
    add.hidden = !selected || selected.installed || !selected.inviteUrl;
    if (selected && !selected.installed && selected.inviteUrl) {
      add.href = selected.inviteUrl;
      $("server-hint").textContent = "Agrega Bixie a este servidor y vuelve a autorizar Discord para seleccionarlo.";
    } else if (selected?.installed) {
      $("server-hint").textContent = "Bixie está instalada. Puedes abrir el creador en este servidor.";
    } else {
      $("server-hint").textContent = "Selecciona un servidor donde tengas permisos de administración.";
    }
  }

  async function openGuild(guildId) {
    const guild = state.guilds.find(item => item.id === guildId && item.installed);
    if (!guild) return;
    status("Comprobando permisos y almacenamiento en Discord…", false, "server-status");
    try {
      const result = await api("/api/page-builder/access?guildId=" + encodeURIComponent(guildId));
      state.csrf = result.csrfToken || state.csrf;
      state.guildId = guildId;
      state.guildName = result.access?.guildName || guild.name;
      $("active-server-name").textContent = state.guildName;
      $("studio-user").textContent = state.user?.globalName || state.user?.username || "Cuenta conectada";
      showGate("studio");
      await loadProjects();
      await updatePreview();
      history.replaceState(null, "", "/builder?server=" + encodeURIComponent(guildId));
    } catch (error) {
      showGate("server");
      status(error.message || "No se pudo abrir este servidor.", true, "server-status");
    }
  }

  function slugify(value) {
    return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
      .slice(0, 48).replace(/-+$/g, "");
  }
  function currentProject() {
    return {
      title: $("project-title").value.trim(), slug: $("project-slug").value.trim(),
      description: $("project-description").value.trim(),
      faviconUrl: $("project-favicon").value.trim(),
      mode: state.mode, html: $("code-html").value, css: $("code-css").value,
      js: $("code-js").value, blocks: state.blocks
    };
  }

  function setProject(project) {
    state.projectId = project?.id || "";
    state.mode = project?.mode === "blocks" ? "blocks" : "html";
    state.blocks = Array.isArray(project?.blocks) ? structuredClone(project.blocks) : [];
    state.selectedBlock = state.blocks.length ? 0 : -1;
    state.slugEdited = Boolean(project?.slug);
    $("project-title").value = project?.title || "Mi primera página";
    $("project-slug").value = project?.slug || slugify($("project-title").value);
    $("project-description").value = project?.description || "";
    $("project-favicon").value = project?.faviconUrl || "";
    $("code-html").value = project?.html || starterHtml;
    $("code-css").value = project?.css || starterCss;
    $("code-js").value = project?.js || starterJs;
    setMode(state.mode); renderBlocks(); showPublished(project); updateToolbar(); schedulePreview();
  }
  function updateToolbar() {
    const exists = Boolean(state.projectId);
    const selected = state.projects.find(project => project.id === state.projectId);
    $("project-delete").disabled = !exists;
    $("project-publish").disabled = !exists;
    $("project-unpublish").disabled = !exists || !selected?.published;
  }
  function showPublished(project) {
    const published = Boolean(project?.published && project?.slug && state.projectId);
    $("published-share").hidden = !published;
    if (published) {
      const url = location.origin + "/p/" + encodeURIComponent(project.guildId || state.guildId) + "/" +
        encodeURIComponent(project.ownerId) + "/" + encodeURIComponent(project.slug);
      $("published-url").textContent = url; $("published-url").dataset.url = url;
    } else {
      $("published-url").textContent = ""; $("published-url").dataset.url = "";
    }
    $("project-publish").textContent = published ? "Actualizar publicación" : "Publicar página";
  }
  async function loadProjects(preferredId = "") {
    const data = await api("/api/page-builder/projects?guildId=" + encodeURIComponent(state.guildId));
    state.projects = Array.isArray(data.projects) ? data.projects : [];
    const select = $("project-list"); select.replaceChildren();
    const fresh = document.createElement("option");
    fresh.value = ""; fresh.textContent = "Proyecto nuevo"; select.append(fresh);
    for (const project of state.projects) {
      const option = document.createElement("option");
      option.value = project.id; option.textContent = project.title + (project.published ? " · Publicada" : "");
      select.append(option);
    }
    const chosen = state.projects.find(project => project.id === preferredId) || state.projects[0];
    if (chosen) { select.value = chosen.id; setProject(chosen); }
    else { select.value = ""; setProject(null); }
  }
  function setMode(mode) {
    state.mode = mode === "blocks" ? "blocks" : "html";
    $("code-editor").hidden = state.mode !== "html";
    $("blocks-editor").hidden = state.mode !== "blocks";
    for (const button of document.querySelectorAll(".mode-option")) {
      const active = button.dataset.mode === state.mode;
      button.classList.toggle("active", active); button.setAttribute("aria-pressed", String(active));
    }
    schedulePreview();
  }

  const blockLabels = {
    hero: "Portada principal", heading: "Título", text: "Texto", image: "Imagen",
    video: "Vídeo", button: "Botón / enlace", cards: "Tarjetas", quote: "Cita",
    list: "Lista", faq: "Preguntas frecuentes", notice: "Aviso destacado",
    divider: "Separador", spacer: "Espacio", footer: "Pie de página"
  };
  function defaultBlock(type) {
    const id = crypto.randomUUID();
    const defaults = {
      hero: { id, type, eyebrow: "BIENVENIDO/A", title: "Tu página empieza aquí", text: "Cuenta lo que haces y deja que las personas descubran tu proyecto.", buttonText: "Conocer más", buttonUrl: "https://example.com" },
      heading: { id, type, title: "Una nueva sección", level: "h2" },
      text: { id, type, title: "Sobre el proyecto", text: "Escribe aquí la historia, la información y los detalles que quieras compartir." },
      image: { id, type, src: "", alt: "Imagen de presentación", caption: "" },
      video: { id, type, src: "", poster: "", caption: "" },
      quote: { id, type, text: "Una frase importante para destacar.", author: "Autor" },
      list: { id, type, title: "Puntos importantes", items: [{ text: "Primer punto" }, { text: "Segundo punto" }] },
      faq: { id, type, title: "Preguntas frecuentes", items: [{ title: "¿Cómo funciona?", text: "Escribe aquí la respuesta." }] },
      notice: { id, type, title: "Aviso importante", text: "Añade aquí información destacada." },
      button: { id, type, label: "Visitar enlace", url: "https://example.com" },
      cards: { id, type, title: "Descubre más", items: [{ title: "Primera tarjeta", text: "Una breve descripción.", url: "" }, { title: "Segunda tarjeta", text: "Otra idea para compartir.", url: "" }] },
      divider: { id, type }, spacer: { id, type }, footer: { id, type, text: "© 2026 · Mi página" }
    };
    return defaults[type] || defaults.text;
  }
  function blockSummary(block) { return block.title || block.text || block.label || block.caption || block.eyebrow || blockLabels[block.type] || "Bloque"; }

  function renderBlocks() {
    const host = $("block-list"); host.replaceChildren();
    state.blocks.forEach((block, index) => {
      const row = document.createElement("div"); row.className = "block-row" + (index === state.selectedBlock ? " selected" : "");
      const select = document.createElement("button"); select.type = "button"; select.className = "block-select";
      const name = document.createElement("strong"); name.textContent = (index + 1) + ". " + (blockLabels[block.type] || "Bloque");
      const summary = document.createElement("small"); summary.textContent = blockSummary(block);
      select.append(name, summary);
      select.addEventListener("click", () => { state.selectedBlock = index; renderBlocks(); renderBlockProperties(); });
      const actions = document.createElement("div"); actions.className = "block-actions";
      const up = document.createElement("button"); up.type = "button"; up.textContent = "↑"; up.title = "Mover arriba"; up.disabled = index === 0;
      up.addEventListener("click", () => moveBlock(index, -1));
      const down = document.createElement("button"); down.type = "button"; down.textContent = "↓"; down.title = "Mover abajo"; down.disabled = index === state.blocks.length - 1;
      down.addEventListener("click", () => moveBlock(index, 1));
      const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "×"; remove.title = "Eliminar bloque";
      remove.addEventListener("click", () => removeBlock(index));
      actions.append(up, down, remove); row.append(select, actions); host.append(row);
    });
    renderBlockProperties();
  }
  function moveBlock(index, delta) {
    const next = index + delta; if (next < 0 || next >= state.blocks.length) return;
    [state.blocks[index], state.blocks[next]] = [state.blocks[next], state.blocks[index]];
    state.selectedBlock = next; renderBlocks(); schedulePreview();
  }
  function removeBlock(index) {
    state.blocks.splice(index, 1);
    state.selectedBlock = state.blocks.length ? Math.min(index, state.blocks.length - 1) : -1;
    renderBlocks(); schedulePreview();
  }

  function propertyField(label, key, value, options = {}) {
    const wrapper = document.createElement("label");
    wrapper.className = "property-field" + (options.full ? " full" : "");
    wrapper.append(document.createTextNode(label));
    let input;
    if (options.select) {
      input = document.createElement("select");
      for (const [valueKey, valueLabel] of options.select) {
        const option = document.createElement("option"); option.value = valueKey; option.textContent = valueLabel; input.append(option);
      }
      input.value = value || options.select[0][0];
    } else if (options.multiline) {
      input = document.createElement("textarea"); input.value = value || "";
    } else {
      input = document.createElement("input"); input.type = options.url ? "url" : "text"; input.value = value || "";
      if (options.url) input.placeholder = "https://";
    }
    input.addEventListener("input", () => {
      const block = state.blocks[state.selectedBlock]; if (!block) return;
      if (key === "items") {
        try {
          const parsed = JSON.parse(input.value); if (!Array.isArray(parsed)) throw new Error("invalid");
          block.items = parsed.slice(0, 12).map(item => ({ title: String(item?.title || ""), text: String(item?.text || ""), url: String(item?.url || "") }));
          input.setCustomValidity("");
        } catch { input.setCustomValidity("Escribe una lista JSON válida de tarjetas."); return; }
      } else block[key] = input.value;
      renderBlocksListOnly(); schedulePreview();
    });
    wrapper.append(input); return wrapper;
  }
  function renderBlocksListOnly() {
    const row = $("block-list").children[state.selectedBlock];
    const summary = row?.querySelector("small");
    if (summary) summary.textContent = blockSummary(state.blocks[state.selectedBlock]);
  }
  function renderBlockProperties() {
    const host = $("block-properties"); host.replaceChildren();
    const block = state.blocks[state.selectedBlock];
    if (!block) {
      const empty = document.createElement("div"); empty.className = "empty-block-state";
      const strong = document.createElement("strong"); strong.textContent = "Tu lienzo está esperando.";
      const span = document.createElement("span"); span.textContent = "Añade un bloque para empezar a construir la página.";
      empty.append(strong, span); host.append(empty); return;
    }
    const title = document.createElement("h4"); title.textContent = "Editar · " + blockLabels[block.type]; host.append(title);
    const grid = document.createElement("div"); grid.className = "property-grid";
    const add = (...args) => grid.append(propertyField(...args));
    switch (block.type) {
      case "hero":
        add("Texto pequeño", "eyebrow", block.eyebrow); add("Título principal", "title", block.title);
        add("Descripción", "text", block.text, { multiline: true, full: true });
        add("Texto del botón", "buttonText", block.buttonText); add("Enlace del botón", "buttonUrl", block.buttonUrl, { url: true }); break;
      case "heading":
        add("Título", "title", block.title, { full: true });
        add("Nivel del título", "level", block.level, { select: [["h1","H1"],["h2","H2"],["h3","H3"],["h4","H4"],["h5","H5"],["h6","H6"]] }); break;
      case "text":
        add("Título de sección", "title", block.title); add("Contenido", "text", block.text, { multiline: true, full: true }); break;
      case "image":
        add("Enlace HTTPS de la imagen", "src", block.src, { url: true, full: true });
        add("Texto alternativo", "alt", block.alt, { full: true });
        add("Descripción bajo la imagen", "caption", block.caption, { full: true }); break;
      case "video":
        add("Enlace HTTPS del vídeo", "src", block.src, { url: true, full: true });
        add("Imagen de portada", "poster", block.poster, { url: true, full: true });
        add("Descripción", "caption", block.caption, { full: true }); break;
      case "quote":
        add("Cita", "text", block.text, { multiline: true, full: true });
        add("Autor", "author", block.author, { full: true }); break;
      case "list":
      case "faq":
        add("Título de sección", "title", block.title, { full: true });
        add(block.type === "faq" ? "Preguntas y respuestas (JSON)" : "Elementos de lista (JSON)", "items", JSON.stringify(block.items || [], null, 2), { multiline: true, full: true }); break;
      case "notice":
        add("Título", "title", block.title); add("Contenido", "text", block.text, { multiline: true, full: true }); break;
      case "button":
        add("Texto del botón", "label", block.label); add("Destino HTTPS", "url", block.url, { url: true }); break;
      case "cards":
        add("Título de la sección", "title", block.title, { full: true });
        add("Tarjetas (JSON)", "items", JSON.stringify(block.items || [], null, 2), { multiline: true, full: true }); break;
      case "footer": add("Texto del pie", "text", block.text, { full: true }); break;
      default: {
        const hint = document.createElement("p"); hint.className = "status-line";
        hint.textContent = "Este bloque no necesita configuración."; grid.append(hint);
      }
    }
    host.append(grid);
  }

  function schedulePreview() {
    clearTimeout(state.previewTimer);
    state.previewTimer = setTimeout(() => updatePreview().catch(error => status(error.message, true)), 450);
    status("Actualizando vista previa…");
  }
  async function updatePreview() {
    const sequence = ++state.previewSequence;
    if (!state.guildId) return;
    const result = await api("/api/page-builder/preview", {
      method: "POST", body: JSON.stringify({ guildId: state.guildId, project: currentProject() })
    });
    if (sequence !== state.previewSequence) return;
    $("page-preview").srcdoc = result.document || "<!doctype html><html lang='es'><body></body></html>";
    status("Vista previa actualizada. Guarda los cambios para conservarlos.");
  }

  async function saveProject() {
    if (!state.guildId) throw new Error("Selecciona un servidor primero.");
    const project = currentProject(); status("Guardando proyecto en Discord…");
    const url = state.projectId ? "/api/page-builder/projects/" + encodeURIComponent(state.projectId) : "/api/page-builder/projects";
    const result = await api(url, {
      method: state.projectId ? "PUT" : "POST",
      body: JSON.stringify({ guildId: state.guildId, project })
    });
    state.projectId = result.project.id;
    await loadProjects(state.projectId); status("Proyecto guardado correctamente.");
    return result.project;
  }
  async function publishProject() {
    try {
      const project = await saveProject();
      const result = await api("/api/page-builder/projects/" + encodeURIComponent(project.id) + "/publish", {
        method: "POST", body: JSON.stringify({ guildId: state.guildId })
      });
      await loadProjects(project.id);
      const url = result.url || "";
      $("published-url").textContent = url; $("published-url").dataset.url = url;
      $("published-share").hidden = false; status("Página publicada. Ya puedes compartir su enlace.");
    } catch (error) { status(error.message, true); }
  }

  const starterTemplates = {
    portfolio: {
      title: "Mi portafolio",
      html: "<main class=\"site\"><span class=\"eyebrow\">PORTAFOLIO PERSONAL</span><h1>Diseño ideas que se convierten en proyectos.</h1><p>Presenta quién eres, qué haces y qué te gustaría crear.</p><section><h2>Proyectos destacados</h2><div class=\"cards\"><article><h3>Proyecto uno</h3><p>Describe aquí un trabajo o una idea.</p></article><article><h3>Proyecto dos</h3><p>Presenta otra creación.</p></article></div></section></main>",
      css: "*{box-sizing:border-box}body{margin:0;background:linear-gradient(135deg,#111026,#172344 55%,#24143a);color:#f7f4ff;font:16px system-ui}.site{width:min(1050px,90%);margin:auto;padding:12vh 0}.eyebrow{color:#a6b9ff;letter-spacing:.16em;font-size:.75rem;font-weight:800}h1{max-width:850px;font-size:clamp(2.8rem,8vw,6rem);line-height:.98;letter-spacing:-.06em}p{color:#cbcce8;line-height:1.75;max-width:650px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}.cards article{padding:23px;border:1px solid #ffffff28;border-radius:15px;background:#292b5680}"
    },
    landing: {
      title: "Página de presentación",
      html: "<main class=\"landing\"><span class=\"eyebrow\">PRESENTACIÓN</span><h1>Haz que tu próximo proyecto empiece aquí.</h1><p>Explica tu idea con claridad y permite que las personas descubran lo que puedes ofrecer.</p><a class=\"button\" href=\"https://example.com\">Conocer más</a></main>",
      css: "*{box-sizing:border-box}body{margin:0;background:linear-gradient(135deg,#10132c,#1b3155 54%,#342052);color:#f8f7ff;font-family:system-ui}.landing{width:min(1000px,88%);margin:auto;min-height:85vh;display:flex;flex-direction:column;align-items:flex-start;justify-content:center}.eyebrow{font-size:.76rem;letter-spacing:.19em;font-weight:850;color:#b5bcff}h1{max-width:850px;font-size:clamp(3rem,9vw,6.5rem);line-height:.96;letter-spacing:-.065em}p{max-width:650px;color:#d1d4ef;line-height:1.8}.button{padding:14px 22px;border-radius:12px;background:linear-gradient(120deg,#536fc3,#8259b4);color:white;text-decoration:none;font-weight:800}"
    },
    business: {
      title: "Mi negocio",
      html: "<main class=\"business\"><span class=\"eyebrow\">BIENVENIDO</span><h1>Una buena experiencia empieza aquí.</h1><p>Presenta tu negocio, tus servicios y la manera de contactar contigo.</p><h2>Lo que ofrecemos</h2><div class=\"cards\"><article><h3>Servicio uno</h3><p>Explica brevemente este servicio.</p></article><article><h3>Servicio dos</h3><p>Explica otra opción para tus clientes.</p></article></div></main>",
      css: "*{box-sizing:border-box}body{margin:0;background:linear-gradient(135deg,#12112c,#172b50 55%,#2b1b46);color:#f8f6ff;font:16px system-ui}.business{width:min(1100px,90%);margin:auto;padding:12vh 0}.eyebrow{color:#b2baff;font-size:.75rem;letter-spacing:.18em;font-weight:850}h1{max-width:880px;font-size:clamp(2.8rem,8vw,6.1rem);line-height:.97;letter-spacing:-.06em}p{max-width:650px;color:#d1d1e8;line-height:1.75}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px}.cards article{padding:23px;border-radius:16px;border:1px solid #ffffff22;background:#28295185}"
    }
  };

  function applyTemplate() {
    const template = starterTemplates[$("starter-template").value] || starterTemplates.portfolio;
    if ((state.projectId || $("code-html").value !== starterHtml) &&
        !window.confirm("La plantilla reemplazará el contenido actual. ¿Continuar?")) return;
    $("project-title").value = template.title;
    $("project-slug").value = slugify(template.title);
    $("project-description").value = "Sitio creado con Bixie Studio.";
    $("project-favicon").value = "";
    $("code-html").value = template.html;
    $("code-css").value = template.css;
    $("code-js").value = "";
    state.blocks = [];
    state.selectedBlock = -1;
    state.slugEdited = false;
    setMode("html");
    renderBlocks();
    status("Plantilla aplicada. Guarda el proyecto para conservarla.");
    schedulePreview();
  }

  async function downloadHtml() {
    try {
      const result = await api("/api/page-builder/preview", {
        method: "POST",
        body: JSON.stringify({ guildId: state.guildId, project: currentProject() })
      });
      const blob = new Blob([result.document || ""], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = slugify($("project-title").value || "mi-sitio") + ".html";
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      status("Archivo HTML exportado.");
    } catch (error) { status(error.message, true); }
  }

  function bindEvents() {
    $("server-select").addEventListener("change", updateServerChoice);
    $("connect-server").addEventListener("click", () => openGuild($("server-select").value));
    $("change-server").addEventListener("click", () => showGate("server"));
    $("project-list").addEventListener("change", () => setProject(state.projects.find(item => item.id === $("project-list").value) || null));
    $("project-new").addEventListener("click", () => {
      $("project-list").value = ""; setProject(null);
      status("Proyecto nuevo. Recuerda guardarlo para conservarlo.");
    });
    $("project-title").addEventListener("input", () => {
      if (!state.slugEdited) $("project-slug").value = slugify($("project-title").value);
      status("Tienes cambios sin guardar."); schedulePreview();
    });
    $("project-slug").addEventListener("input", () => {
      state.slugEdited = true; $("project-slug").value = slugify($("project-slug").value);
      status("Tienes cambios sin guardar.");
    });
    for (const id of ["project-description", "project-favicon"]) {
      $(id).addEventListener("input", () => { status("Tienes cambios sin guardar."); schedulePreview(); });
    }
    for (const id of ["code-html", "code-css", "code-js"]) {
      $(id).addEventListener("input", () => { status("Tienes cambios sin guardar."); if (state.mode === "html") schedulePreview(); });
    }
    for (const button of document.querySelectorAll(".mode-option")) button.addEventListener("click", () => setMode(button.dataset.mode));
    $("block-add").addEventListener("click", () => {
      if (state.blocks.length >= 80) { status("Puedes añadir hasta 80 bloques por página.", true); return; }
      state.blocks.push(defaultBlock($("block-type").value)); state.selectedBlock = state.blocks.length - 1;
      renderBlocks(); schedulePreview();
    });
    $("preview-update").addEventListener("click", () => updatePreview().catch(error => status(error.message, true)));
    $("project-save").addEventListener("click", () => saveProject().catch(error => status(error.message, true)));
    $("project-publish").addEventListener("click", publishProject);
    $("project-unpublish").addEventListener("click", async () => {
      if (!state.projectId || !window.confirm("¿Retirar esta página de Internet? Tu proyecto se conservará como borrador.")) return;
      try {
        await api("/api/page-builder/projects/" + encodeURIComponent(state.projectId) + "/unpublish", {
          method: "POST", body: JSON.stringify({ guildId: state.guildId })
        });
        await loadProjects(state.projectId); status("La página dejó de estar publicada. El proyecto sigue guardado.");
      } catch (error) { status(error.message, true); }
    });
    $("project-delete").addEventListener("click", async () => {
      if (!state.projectId || !window.confirm("¿Eliminar este proyecto? Esta acción no se puede deshacer.")) return;
      try {
        await api("/api/page-builder/projects/" + encodeURIComponent(state.projectId), {
          method: "DELETE", body: JSON.stringify({ guildId: state.guildId })
        });
        await loadProjects(); status("Proyecto eliminado.");
      } catch (error) { status(error.message, true); }
    });
    $("apply-template").addEventListener("click", applyTemplate);
    $("download-html").addEventListener("click", downloadHtml);
    for (const button of document.querySelectorAll(".device-switch button")) {
      button.addEventListener("click", () => {
        for (const item of document.querySelectorAll(".device-switch button")) {
          const active = item === button;
          item.classList.toggle("active", active);
          item.setAttribute("aria-pressed", String(active));
        }
        $("preview-frame-wrap").dataset.device = button.dataset.device;
      });
    }
    $("copy-published-url").addEventListener("click", async () => {
      const url = $("published-url").dataset.url || $("published-url").textContent;
      try { await navigator.clipboard.writeText(url); $("copy-published-url").textContent = "Copiado"; }
      catch { status("No se pudo copiar automáticamente. Selecciona el enlace y cópialo manualmente.", true); }
    });
  }

  bindEvents();
  initialize();
})();
