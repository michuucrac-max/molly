(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const state = {
    csrf: "", access: null, projects: [], projectId: "", mode: "html",
    blocks: [], selectedBlock: -1, slugEdited: false,
    previewTimer: null, previewSequence: 0
  };

  const starterHtml = \`<main class="welcome">
  <span class="eyebrow">MI PRIMERA WEB</span>
  <h1>Una idea puede llegar muy lejos.</h1>
  <p>Esta es tu página. Cambia el texto, añade secciones y dale tu propio estilo.</p>
  <a class="button" href="https://example.com">Descubrir más</a>
</main>\`;
  const starterCss = \`body { margin: 0; font-family: system-ui, sans-serif; background: #100d18; color: #f5f1fb; }
.welcome { min-height: 80vh; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; padding: 8vw; }
.eyebrow { color: #d5a2f1; letter-spacing: .18em; font-weight: 800; }
h1 { max-width: 800px; font-size: clamp(2.6rem, 8vw, 6rem); line-height: .98; letter-spacing: -.06em; }
p { max-width: 600px; color: #c8bbd5; line-height: 1.7; }
.button { display: inline-flex; padding: 13px 20px; border-radius: 999px; background: #8555a9; color: white; text-decoration: none; font-weight: 800; }\`;
  const starterJs = \`document.querySelector("h1")?.addEventListener("click", () => {
  console.log("¡Tu primera interacción funciona!");
});\`;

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

  function status(message, error = false) {
    const node = $("editor-status");
    if (node) { node.textContent = message || ""; node.classList.toggle("is-error", Boolean(error)); }
  }
  function showGate(kind) {
    $("login-gate").hidden = kind !== "login";
    $("unlock-gate").hidden = kind !== "locked";
    $("studio").hidden = kind !== "studio";
  }
  function renderProgress(access) {
    const count = Math.max(0, Math.min(10, Number(access?.invitedCount) || 0));
    $("invite-count").textContent = count + " de 10";
    $("invite-progress-fill").style.width = (count * 10) + "%";
    $("invite-progress").setAttribute("aria-valuenow", String(count));
    const dots = $("invite-dots"); dots.replaceChildren();
    for (let i = 0; i < 10; i++) {
      const dot = document.createElement("span");
      if (i < count) dot.className = "filled";
      dots.append(dot);
    }
    $("gate-status").textContent = count
      ? "Ya tienes " + count + " invitaciones válidas registradas."
      : "Todavía no hay invitaciones válidas registradas en tu cuenta.";
  }

  async function initialize() {
    try {
      const result = await api("/api/page-builder/access");
      state.csrf = result.csrfToken || "";
      state.access = result.access;
      if (!state.access?.unlocked) { renderProgress(state.access || {}); showGate("locked"); return; }
      $("studio-user").textContent = "Acceso permanente activado";
      showGate("studio");
      await loadProjects();
      await updatePreview();
    } catch (error) {
      showGate("login");
      if (error.status !== 401) {
        $("login-gate").querySelector("p").textContent =
          error.message || "No se pudo consultar tu cuenta. Vuelve a conectar Discord.";
      }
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
      const url = location.origin + "/p/" + encodeURIComponent(project.ownerId) + "/" + encodeURIComponent(project.slug);
      $("published-url").textContent = url; $("published-url").dataset.url = url;
    } else {
      $("published-url").textContent = ""; $("published-url").dataset.url = "";
    }
    $("project-publish").textContent = published ? "Actualizar publicación" : "Publicar página";
  }
  async function loadProjects(preferredId = "") {
    const data = await api("/api/page-builder/projects");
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
    button: "Botón / enlace", cards: "Tarjetas", divider: "Separador", spacer: "Espacio", footer: "Pie de página"
  };
  function defaultBlock(type) {
    const id = crypto.randomUUID();
    const defaults = {
      hero: { id, type, eyebrow: "BIENVENIDO/A", title: "Tu página empieza aquí", text: "Cuenta lo que haces y deja que las personas descubran tu proyecto.", buttonText: "Conocer más", buttonUrl: "https://example.com" },
      heading: { id, type, title: "Una nueva sección", level: "h2" },
      text: { id, type, title: "Sobre el proyecto", text: "Escribe aquí la historia, la información y los detalles que quieras compartir." },
      image: { id, type, src: "https://placehold.co/1200x700/251a31/f5f1fb?text=Tu+imagen", alt: "Imagen de presentación", caption: "" },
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
          block.items = parsed.slice(0, 6).map(item => ({ title: String(item?.title || ""), text: String(item?.text || ""), url: String(item?.url || "") }));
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
    const result = await api("/api/page-builder/preview", { method: "POST", body: JSON.stringify({ project: currentProject() }) });
    if (sequence !== state.previewSequence) return;
    $("page-preview").srcdoc = result.document || "<!doctype html><html lang='es'><body></body></html>";
    status("Vista previa actualizada. Guarda los cambios para conservarlos.");
  }

  async function saveProject() {
    const project = currentProject(); status("Guardando proyecto…");
    const url = state.projectId ? "/api/page-builder/projects/" + encodeURIComponent(state.projectId) : "/api/page-builder/projects";
    const result = await api(url, { method: state.projectId ? "PUT" : "POST", body: JSON.stringify({ project }) });
    state.projectId = result.project.id;
    await loadProjects(state.projectId); status("Proyecto guardado correctamente.");
    return result.project;
  }
  async function publishProject() {
    try {
      const project = await saveProject();
      const result = await api("/api/page-builder/projects/" + encodeURIComponent(project.id) + "/publish", { method: "POST", body: JSON.stringify({}) });
      await loadProjects(project.id);
      const url = result.url || "";
      $("published-url").textContent = url; $("published-url").dataset.url = url;
      $("published-share").hidden = false; status("Página publicada. Ya puedes compartir su enlace.");
    } catch (error) { status(error.message, true); }
  }

  function bindEvents() {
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
        await api("/api/page-builder/projects/" + encodeURIComponent(state.projectId) + "/unpublish", { method: "POST", body: JSON.stringify({}) });
        await loadProjects(state.projectId); status("La página dejó de estar publicada. El proyecto sigue guardado.");
      } catch (error) { status(error.message, true); }
    });
    $("project-delete").addEventListener("click", async () => {
      if (!state.projectId || !window.confirm("¿Eliminar este proyecto? Esta acción no se puede deshacer.")) return;
      try {
        await api("/api/page-builder/projects/" + encodeURIComponent(state.projectId), { method: "DELETE" });
        await loadProjects(); status("Proyecto eliminado.");
      } catch (error) { status(error.message, true); }
    });
    $("copy-published-url").addEventListener("click", async () => {
      const url = $("published-url").dataset.url || $("published-url").textContent;
      try { await navigator.clipboard.writeText(url); $("copy-published-url").textContent = "Copiado"; }
      catch { status("No se pudo copiar automáticamente. Selecciona el enlace y cópialo manualmente.", true); }
    });
  }

  bindEvents();
  initialize();
})();
