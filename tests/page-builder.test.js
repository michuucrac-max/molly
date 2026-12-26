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
