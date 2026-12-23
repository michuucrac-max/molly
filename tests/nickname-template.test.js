import test from "node:test";
import assert from "node:assert/strict";
import { inspectRoleNicknameTemplate, roleNicknameTemplateError } from "../roleNicknameTemplate.js";

test("role nickname templates accept normal Unicode emoji and placeholders", () => {
  assert.deepEqual(inspectRoleNicknameTemplate("✨ {user} · VIP"), {
    valid: true,
    value: "✨ {user} · VIP"
  });
});

test("role nickname templates reject complete custom emoji markup", () => {
  const result = inspectRoleNicknameTemplate("PamperBoy <:furry_yuju:158530054123456789>");
  assert.deepEqual(result, { valid: false, reason: "custom-emoji-markup" });
  assert.match(roleNicknameTemplateError(result.reason), /no representa emojis personalizados/i);
});

test("role nickname templates reject truncated custom emoji markup before it is cut further", () => {
  assert.deepEqual(
    inspectRoleNicknameTemplate("PamperBoy <:furry_yuju:158530054"),
    { valid: false, reason: "custom-emoji-markup" }
  );
});

test("role nickname templates detect Discord emoji CDN links", () => {
  assert.deepEqual(
    inspectRoleNicknameTemplate("VIP https://cdn.discordapp.com/emojis/158530054123456789.webp?size=96"),
    { valid: false, reason: "custom-emoji-link" }
  );
});

test("role nickname templates detect Discord proxy links after URL decoding", () => {
  const proxy = "https://images-ext-1.discordapp.net/external/hash/https%3A%2F%2Fcdn.discordapp.com%2Femojis%2F158530054123456789.webp";
  assert.deepEqual(inspectRoleNicknameTemplate("VIP " + proxy), {
    valid: false,
    reason: "custom-emoji-link"
  });
});

test("role nickname templates reject ordinary URLs because nickname text cannot render links as images", () => {
  assert.deepEqual(inspectRoleNicknameTemplate("VIP https://example.com/emoji.png"), {
    valid: false,
    reason: "link"
  });
});
