import test from "node:test";
import assert from "node:assert/strict";
import {
  addUniquePageBuilderInvite,
  normalizePageSlug,
  sanitizePageBuilderProject,
  buildBlockPage,
  buildPageDocument,
  renderPublishedPageWrapper,
  getPageBuilderPublicUrl
} from "../pageBuilderFeatures.js";

test("page-builder invitation progress counts distinct non-bot invitees only once", () => {
  let progress = { invitedUserIds: [], unlockedAt: null };
  for (let i = 0; i < 9; i++) {
    const result = addUniquePageBuilderInvite(progress, String(123456789012345600n + BigInt(i)), 1000 + i);
    assert.equal(result.changed, true);
    progress = result.progress;
  }
  assert.equal(progress.invitedUserIds.length, 9);
  const tenth = addUniquePageBuilderInvite(progress, "123456789012345699", 2000);
  assert.equal(tenth.changed, true);
  assert.equal(tenth.progress.invitedUserIds.length, 10);
  assert.equal(tenth.progress.unlockedAt, 2000);
  const duplicate = addUniquePageBuilderInvite(tenth.progress, "123456789012345699", 3000);
  assert.equal(duplicate.changed, false);
  assert.equal(duplicate.progress.unlockedAt, 2000);
  assert.equal(addUniquePageBuilderInvite(progress, "not-a-user").changed, false);
});

test("page slug normalization creates stable, readable routes", () => {
  assert.equal(normalizePageSlug("Mi Página Súper Genial!"), "mi-pagina-super-genial");
  assert.equal(normalizePageSlug("  --- "), "");
  assert.ok(normalizePageSlug("A".repeat(90)).length <= 48);
});

test("HTML and block projects are normalized and bounded", () => {
  const html = sanitizePageBuilderProject({
    title: "Portfolio",
    slug: "mi-portfolio",
    mode: "html",
    html: "<main><h1>Hola</h1></main>",
    css: "h1 { color: red; }",
    js: "console.log('hola')"
  });
  assert.equal(html.title, "Portfolio");
  assert.equal(html.slug, "mi-portfolio");
  assert.equal(html.mode, "html");
  const blocks = sanitizePageBuilderProject({
    title: "Bloques",
    mode: "blocks",
    blocks: [{ type: "hero", title: "Hola", buttonUrl: "javascript:alert(1)" }]
  });
  assert.equal(blocks.blocks.length, 1);
  assert.equal(blocks.blocks[0].buttonUrl, "");
  assert.throws(() => sanitizePageBuilderProject({ title: "", mode: "html" }), /nombre/);
  assert.throws(() => sanitizePageBuilderProject({ title: "Vacía", mode: "blocks", blocks: [] }), /bloque/);
});

test("visual blocks escape text and reject active URL schemes", () => {
  const result = buildBlockPage([
    { type: "hero", title: "<script>alert(1)</script>", text: "Hola", buttonText: "Abrir", buttonUrl: "javascript:alert(1)" },
    { type: "image", src: "javascript:alert(1)", alt: "Imagen" },
    { type: "text", title: "", text: "Texto normal" },
    { type: "cards", title: "Mis tarjetas", items: [{ title: "<b>Dato</b>", text: "Contenido", url: "https://example.com" }] }
  ]);
  assert.ok(result.html.includes("&lt;script&gt;"));
  assert.ok(!result.html.includes("javascript:"));
  assert.ok(result.html.includes("<p>Texto normal</p>"));
  assert.ok(result.html.includes("https://example.com"));
});

test("published HTML is isolated and includes a restrictive document policy", () => {
  const document = buildPageDocument({
    mode: "html",
    html: "<main><h1>Hola</h1></main>",
    css: "h1{color:purple}",
    js: "document.body.dataset.ready = 'yes';"
  });
  assert.ok(document.includes("Content-Security-Policy"));
  assert.ok(document.includes("connect-src 'none'"));
  assert.ok(document.includes("<script>document.body.dataset.ready"));
  const wrapper = renderPublishedPageWrapper({ title: "Mi página", mode: "html", html: "<h1>Hola</h1>" });
  assert.ok(wrapper.includes('sandbox="allow-scripts allow-forms allow-popups"'));
  assert.ok(!wrapper.includes("allow-same-origin"));
  assert.ok(wrapper.includes("srcdoc="));
});

test("public page URLs use the owner's account and normalized slug", () => {
  assert.match(
    getPageBuilderPublicUrl("123456789012345678", "Mi Página"),
    /\/p\/123456789012345678\/mi-pagina$/
  );
});
