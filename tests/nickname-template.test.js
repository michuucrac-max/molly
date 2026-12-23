import test from "node:test";
import assert from "node:assert/strict";
import { inspectRoleNicknameTemplate, roleNicknameTemplateError, resolveRoleNicknameBaseName } from "../roleNicknameTemplate.js";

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

test("the {user} base prefers a guild-specific display name to the global account name", () => {
  assert.deepEqual(resolveRoleNicknameBaseName({
    currentNickname: null,
    displayName: "Nombre del servidor",
    globalName: "Nombre global",
    username: "nombre_usuario"
  }), {
    baseNickname: null,
    baseName: "Nombre del servidor",
    baseNameType: "guild",
    manualChange: false
  });
});

test("a server nickname set before the rule is enabled becomes the initial {user} base", () => {
  assert.deepEqual(resolveRoleNicknameBaseName({
    currentNickname: "Apodo del servidor",
    displayName: "Apodo del servidor",
    globalName: "Nombre global",
    username: "nombre_usuario"
  }), {
    baseNickname: "Apodo del servidor",
    baseName: "Apodo del servidor",
    baseNameType: "guild",
    manualChange: false
  });
});

test("the {user} base starts with the current global name when no server nickname exists", () => {
  assert.deepEqual(resolveRoleNicknameBaseName({
    currentNickname: null,
    globalName: "PamperBoy",
    username: "pamperboy_01"
  }), {
    baseNickname: null,
    baseName: "PamperBoy",
    baseNameType: "user",
    manualChange: false
  });
});

test("the {user} base refreshes after a member changes their global display name", () => {
  assert.deepEqual(resolveRoleNicknameBaseName({
    currentNickname: "✨ PamperBoy",
    globalName: "Pamper Boy",
    username: "pamperboy_01",
    saved: {
      baseNickname: null,
      baseName: "PamperBoy",
      baseNameType: "user",
      lastAppliedNickname: "✨ PamperBoy"
    }
  }), {
    baseNickname: null,
    baseName: "Pamper Boy",
    baseNameType: "user",
    manualChange: false
  });
});

test("the {user} base refreshes legacy records that did not store a name source", () => {
  assert.deepEqual(resolveRoleNicknameBaseName({
    currentNickname: "VIP OldName",
    globalName: "NewName",
    username: "newname",
    saved: {
      baseNickname: null,
      baseName: "OldName",
      lastAppliedNickname: "VIP OldName"
    }
  }), {
    baseNickname: null,
    baseName: "NewName",
    baseNameType: "user",
    manualChange: false
  });
});

test("a manually edited server display name replaces the old base even when the nickname field still contains Bixie's formatted name", () => {
  assert.deepEqual(resolveRoleNicknameBaseName({
    currentNickname: "ellie VIP",
    displayName: "ellie el mas pro",
    globalName: "ellie",
    username: "ellie",
    preferDisplayName: true,
    saved: {
      baseNickname: null,
      baseName: "ellie",
      baseNameType: "user",
      lastAppliedNickname: "ellie VIP"
    }
  }), {
    baseNickname: null,
    baseName: "ellie el mas pro",
    baseNameType: "guild",
    manualChange: true
  });
});

test("a delayed Bixie nickname echo must not become the new base name", () => {
  assert.deepEqual(resolveRoleNicknameBaseName({
    currentNickname: "ellie VIP",
    displayName: "ellie VIP",
    globalName: "ellie",
    username: "ellie",
    preferDisplayName: true,
    saved: {
      baseNickname: null,
      baseName: "ellie",
      baseNameType: "user",
      lastAppliedNickname: "ellie VIP"
    }
  }), {
    baseNickname: null,
    baseName: "ellie",
    baseNameType: "user",
    manualChange: false
  });
});

test("a custom server nickname remains the {user} source when the account name changes", () => {
  assert.deepEqual(resolveRoleNicknameBaseName({
    currentNickname: "VIP Pamper",
    displayName: "VIP Pamper",
    globalName: "New Account Name",
    username: "new_account",
    saved: {
      baseNickname: "Pamper",
      baseName: "Pamper",
      baseNameType: "guild",
      lastAppliedNickname: "VIP Pamper"
    }
  }), {
    baseNickname: "Pamper",
    baseName: "Pamper",
    baseNameType: "guild",
    manualChange: false
  });
});

test("a member's manual server nickname change becomes the new {user} base", () => {
  assert.deepEqual(resolveRoleNicknameBaseName({
    currentNickname: "PamperNew",
    displayName: "PamperNew",
    globalName: "Account Name",
    username: "account_name",
    saved: {
      baseNickname: null,
      baseName: "PamperOld",
      baseNameType: "user",
      lastAppliedNickname: "✨ PamperOld"
    }
  }), {
    baseNickname: "PamperNew",
    baseName: "PamperNew",
    baseNameType: "guild",
    manualChange: true
  });
});
