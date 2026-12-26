import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizePageSlug,
  sanitizePageBuilderProject,
  buildBlockPage,
  buildPageDocument,
  renderPublishedPageWrapper,
  getPageBuilderPublicUrl
} from "../pageBuilderFeatures.js";
import { sanitizePageExtensions, buildPageExtensionRuntime } from "../pageBuilderExtensions.js";

test("page slugs are stable, readable and bounded", () => {
  assert.equal(normalizePageSlug("Mi Página Súper Genial!"), "mi-pagina-super-genial");
  assert.equal(normalizePageSlug("  --- "), "");
  assert.ok(normalizePageSlug("A".repeat(90)).length <= 48);
});

test("HTML and block projects normalize content, SEO metadata and size", () => {
  const html = sanitizePageBuilderProject({
    title: "Portfolio",
    slug: "mi-portfolio",
    description: "Mi sitio personal",
    faviconUrl: "https://example.com/favicon.png",
    mode: "html",
    html: "<main><h1>Hola</h1></main>",
    css: "h1 { color: red; }",
    js: "console.log('hola')"
  });
  assert.equal(html.title, "Portfolio");
  assert.equal(html.slug, "mi-portfolio");
  assert.equal(html.description, "Mi sitio personal");
  assert.equal(html.faviconUrl, "https://example.com/favicon.png");
  assert.equal(html.mode, "html");

  const blocks = sanitizePageBuilderProject({
    title: "Bloques",
    mode: "blocks",
    blocks: [
      { type: "hero", title: "Hola", buttonUrl: "javascript:alert(1)" },
      { type: "video", src: "https://cdn.example/video.mp4", poster: "javascript:alert(1)" },
      { type: "faq", items: [{ title: "¿Qué es?", text: "Una prueba." }] }
    ]
  });
  assert.equal(blocks.blocks.length, 3);
  assert.equal(blocks.blocks[0].buttonUrl, "");
  assert.equal(blocks.blocks[1].src, "https://cdn.example/video.mp4");
  assert.equal(blocks.blocks[1].poster, "");
  assert.throws(() => sanitizePageBuilderProject({ title: "", mode: "html" }), /nombre/);
  assert.throws(() => sanitizePageBuilderProject({ title: "Vacía", mode: "blocks", blocks: [] }), /bloque/);
});

test("visual blocks escape text and render the expanded site components safely", () => {
  const result = buildBlockPage([
    { type: "hero", title: "<script>alert(1)</script>", text: "Hola", buttonText: "Abrir", buttonUrl: "javascript:alert(1)" },
    { type: "image", src: "javascript:alert(1)", alt: "Imagen" },
    { type: "text", title: "", text: "Texto normal" },
    { type: "cards", title: "Mis tarjetas", items: [{ title: "<b>Dato</b>", text: "Contenido", url: "https://example.com" }] },
    { type: "video", src: "https://cdn.example/video.mp4", poster: "https://cdn.example/poster.jpg" },
    { type: "quote", text: "Una cita", author: "Autora" },
    { type: "list", title: "Pasos", items: [{ text: "Uno" }, { text: "Dos" }] },
    { type: "faq", title: "Dudas", items: [{ title: "Pregunta", text: "Respuesta" }] },
    { type: "notice", title: "Aviso", text: "Información" }
  ]);
  assert.ok(result.html.includes("&lt;script&gt;"));
  assert.ok(!result.html.includes("javascript:"));
  assert.ok(result.html.includes("<p>Texto normal</p>"));
  assert.ok(result.html.includes("https://example.com"));
  assert.ok(result.html.includes("<video"));
  assert.ok(result.html.includes("<blockquote"));
  assert.ok(result.html.includes("<ul"));
  assert.ok(result.html.includes("<details"));
  assert.ok(result.html.includes("builder-notice"));
});

test("published HTML includes SEO metadata, a restrictive policy and an isolated frame", () => {
  const document = buildPageDocument({
    title: "Mi sitio",
    description: "Descripción para buscadores",
    faviconUrl: "https://example.com/icon.png",
    mode: "html",
    html: "<main><h1>Hola</h1></main>",
    css: "h1{color:purple}",
    js: "document.body.dataset.ready = 'yes';"
  });
  assert.ok(document.includes("<title>Mi sitio</title>"));
  assert.ok(document.includes("Descripción para buscadores"));
  assert.ok(document.includes("https://example.com/icon.png"));
  assert.ok(document.includes("Content-Security-Policy"));
  assert.ok(document.includes("connect-src 'none'"));
  assert.ok(document.includes("<script>document.body.dataset.ready"));
  const wrapper = renderPublishedPageWrapper({ title: "Mi página", mode: "html", html: "<h1>Hola</h1>" });
  assert.ok(wrapper.includes('sandbox="allow-scripts allow-forms allow-popups"'));
  assert.ok(!wrapper.includes("allow-same-origin"));
  assert.ok(wrapper.includes("srcdoc="));
});

test("public page links are scoped to server, owner and normalized slug", () => {
  assert.match(
    getPageBuilderPublicUrl("123456789012345678", "123456789012345679", "Mi Página"),
    /\/p\/123456789012345678\/123456789012345679\/mi-pagina$/
  );
});


test("multi-page sites sanitize categories, themes and connected page records", () => {
  const project = sanitizePageBuilderProject({
    title: "Sitio multipágina",
    slug: "sitio",
    mode: "blocks",
    blocks: [{ type: "hero", title: "Inicio" }],
    categories: [{ id: "docs", name: "Documentación" }, { id: "community", name: "Comunidad" }],
    pages: [
      { id: "manual", title: "Manual", slug: "manual", categoryId: "docs", mode: "blocks", blocks: [{ type: "text", title: "Ayuda", text: "Contenido" }] },
      { id: "about", title: "Acerca de", slug: "acerca-de", categoryId: "community", mode: "html", html: "<main>Hola</main>" }
    ],
    theme: {
      backgroundType: "image",
      backgroundImage: "javascript:alert(1)",
      overlayOpacity: 120,
      backgroundColor: "#123456",
      accentColor: "#abcdef",
      fontFamily: "Comic Sans MS"
    }
  });
  assert.equal(project.pages.length, 2);
  assert.equal(project.pages[0].categoryId, "docs");
  assert.equal(project.pages[1].slug, "acerca-de");
  assert.equal(project.theme.backgroundType, "image");
  assert.equal(project.theme.backgroundImage, "");
  assert.equal(project.theme.overlayOpacity, 90);
  assert.equal(project.theme.backgroundColor, "#123456");
  assert.equal(project.theme.accentColor, "#abcdef");
  assert.equal(project.theme.fontFamily, "Inter, ui-sans-serif, system-ui, sans-serif");
});

test("published multipage sites link to the home page and all categorized pages", () => {
  const project = {
    title: "Mi sitio",
    slug: "mi-sitio",
    guildId: "123456789012345678",
    ownerId: "123456789012345679",
    homePageTitle: "Inicio",
    mode: "blocks",
    blocks: [{ type: "pageLink", pageId: "manual", label: "Leer el manual" }],
    categories: [{ id: "docs", name: "Documentación" }],
    pages: [{
      id: "manual",
      title: "Manual",
      slug: "manual",
      categoryId: "docs",
      mode: "blocks",
      blocks: [{ type: "hero", title: "Guía de uso", text: "Contenido del manual." }]
    }],
    theme: { backgroundType: "solid", backgroundColor: "#10152b", textColor: "#ffffff" }
  };
  const home = buildPageDocument(project, "home");
  assert.ok(home.includes("bixie-site-nav"));
  assert.ok(home.includes("Documentación"));
  assert.ok(home.includes("Inicio"));
  assert.ok(home.includes("/p/123456789012345678/123456789012345679/mi-sitio/manual"));
  assert.ok(home.includes("Leer el manual"));

  const subpage = buildPageDocument(project, "manual");
  assert.ok(subpage.includes("<title>Manual</title>"));
  assert.ok(subpage.includes("Guía de uso"));
  assert.ok(subpage.includes('class="bixie-site-home"'));
  assert.ok(subpage.includes('href="https://bixie.go.altare.global/p/123456789012345678/123456789012345679/mi-sitio"'));
  const wrapper = renderPublishedPageWrapper({ ...project, activePageId: "manual" });
  assert.ok(wrapper.includes("Guía de uso"));
  assert.ok(wrapper.includes('sandbox="allow-scripts allow-forms allow-popups"'));
});


test("visual canvas previews expose selectable blocks and keep internal routes inside the editor", () => {
  const project = {
    title: "Sitio de prueba",
    slug: "sitio-de-prueba",
    guildId: "123456789012345678",
    ownerId: "123456789012345679",
    homePageTitle: "Inicio",
    mode: "blocks",
    blocks: [
      { type: "hero", title: "Portada", buttonText: "Abrir contacto", buttonUrl: "https://example.com" },
      { type: "pageLink", label: "Ver manual", pageId: "manual" }
    ],
    categories: [{ id: "docs", name: "Documentación" }],
    pages: [{
      id: "manual", title: "Manual", slug: "manual", categoryId: "docs",
      mode: "blocks", blocks: [{ type: "text", title: "Ayuda", text: "Contenido." }]
    }]
  };
  const preview = buildPageDocument(project, "home", { preview: true });
  assert.ok(preview.includes('<base href="https://bixie.go.altare.global/p/123456789012345678/123456789012345679/sitio-de-prueba/">'));
  assert.ok(preview.includes('data-bixie-block="0"'));
  assert.ok(preview.includes('data-bixie-block="1"'));
  assert.ok(preview.includes("bixie-canvas-select"));
  assert.ok(preview.includes("bixie-preview-navigate"));
  assert.ok(preview.includes("bixie-preview-external"));

  const published = buildPageDocument(project, "home");
  assert.ok(published.includes("bixie-site-nav"));
  assert.ok(!published.includes("bixie-preview-navigate"));
});


test("manual page extensions are allowlisted, sanitized and rendered without arbitrary scripts", () => {
  const extensions = sanitizePageExtensions([
    { id:"faq-section", selector:"body > main > section:nth-of-type(2)", position:"after", settings:{title:"Ayuda",text:"Respuesta"} },
    { id:"sticker-gallery", position:"page-end", settings:{stickers:["https://cdn.example/sticker.webp","javascript:alert(1)"]} },
    { id:"unknown-plugin", position:"page-end", settings:{html:"<script>alert(1)</script>"} },
    { id:"motion-reveal", selector:"body > main > section;body", position:"after" }
  ]);
  assert.equal(extensions.length, 2);
  assert.equal(extensions[0].selector, "body > main > section:nth-of-type(2)");
  assert.equal(extensions[0].settings.title, "Ayuda");
  assert.deepEqual(extensions[1].settings.stickers, ["https://cdn.example/sticker.webp"]);
  const runtime = buildPageExtensionRuntime(extensions);
  assert.ok(runtime.css.includes("bixie-ext-faq"));
  assert.ok(runtime.script.includes("bixie-ext-stickers"));
  assert.ok(!runtime.script.includes("alert(1)"));
});

test("page extensions persist on home and subpages and render in published documents", () => {
  const project = sanitizePageBuilderProject({
    title:"Web con extensiones",slug:"web-extensiones",mode:"blocks",
    blocks:[{type:"hero",title:"Inicio"}],
    extensions:[{id:"gradient-heading",position:"page-end"}],
    pages:[{id:"faq",title:"Preguntas",slug:"preguntas",mode:"html",html:"<main><h1>Ayuda</h1></main>",
      extensions:[{id:"faq-section",selector:"body > main > h1",position:"after",settings:{title:"Dudas"}}]}]
  });
  assert.equal(project.extensions[0].id,"gradient-heading");
  assert.equal(project.pages[0].extensions[0].id,"faq-section");
  const home=buildPageDocument({...project,guildId:"123456789012345678",ownerId:"123456789012345679"},"home");
  const subpage=buildPageDocument({...project,guildId:"123456789012345678",ownerId:"123456789012345679"},"faq");
  assert.ok(home.includes("bixie-ext-gradient-heading"));
  assert.ok(subpage.includes("bixie-ext-faq"));
});
