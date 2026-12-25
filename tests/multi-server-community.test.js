import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync(new URL("../multiServerFeatures.js", import.meta.url), "utf8");

test("anonymous confessions have an independent per-server configuration and dashboard controls", () => {
  assert.match(source, /confessions: \{ enabled: false, channelId: null/);
  assert.match(source, /molly_tools_confessions_channel/);
  assert.match(source, /molly_tools_toggle:confessions/);
  assert.match(source, /molly_tools_confessions_design/);
  assert.match(source, /molly_tools_confessions_cooldown/);
  assert.match(source, /setName\("confess"\)/);
});

test("public confession embeds do not expose or persist the sender identity", () => {
  const start = source.indexOf("async function publishConfession");
  const end = source.indexOf("// 💡 SUGGESTIONS TO THE PROGRAMMERS", start);
  assert.ok(start >= 0 && end > start);
  const publisher = source.slice(start, end);
  assert.match(publisher, /const embed = makeEmbed/);
  assert.match(publisher, /allowedMentions: \{ parse: \[\] \}/);
  assert.doesNotMatch(publisher, /\.addFields\(\s*\{\s*name:\s*"Autor"|Propuesta por/);
  assert.doesNotMatch(publisher, /authorId|authorTag|user\.tag/);
});

test("suggestions are tracked privately with status updates restricted to maintainers", () => {
  assert.match(source, /SUGGESTION_STATUS_LABELS/);
  assert.match(source, /status: "received"/);
  assert.match(source, /settings\.records = settings\.records\.slice\(-500\)/);
  assert.match(source, /bixie_suggestion_status:/);
  assert.match(source, /PROGRAMMER_IDS\.includes\(interaction\.user\.id\)/);
  assert.match(source, /await author\?\.send\(/);
  assert.match(source, /categoryLabels/);
});
