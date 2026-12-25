import test from "node:test";
import assert from "node:assert/strict";
import { PermissionFlagsBits } from "discord.js";
import { normalizeChannelCreatorName, channelCreatorPermissions } from "../channelCreatorFeatures.js";

test("channel creator normalizes names and enforces the Discord length limit", () => {
  assert.equal(normalizeChannelCreatorName(" Sala Privada ", "text"), "sala-privada");
  assert.equal(normalizeChannelCreatorName("Sala de voz", "voice"), "Sala-de-voz");
  assert.equal(normalizeChannelCreatorName("@everyone / anuncios", "text"), "anuncios");
  assert.equal(normalizeChannelCreatorName("!!!", "text"), "");
  assert.ok(normalizeChannelCreatorName("x".repeat(200), "text").length <= 95);
});

test("public channels allow everyone to see and use them", () => {
  const overwrites = channelCreatorPermissions("12345678901234567", "22345678901234567", {
    type: "text", visibility: "public", ownerId: "32345678901234567"
  });
  const everyone = overwrites.find(item => item.id === "12345678901234567");
  assert.ok(everyone.allow.includes(PermissionFlagsBits.ViewChannel));
  assert.ok(everyone.allow.includes(PermissionFlagsBits.SendMessages));
  assert.equal(everyone.deny, undefined);
});

test("private channels deny everyone and grant access only to chosen members and roles", () => {
  const overwrites = channelCreatorPermissions("12345678901234567", "22345678901234567", {
    type: "text", visibility: "private", ownerId: "32345678901234568",
    allowedRoleIds: ["42345678901234567"], allowedUserIds: ["52345678901234567"]
  });
  const everyone = overwrites.find(item => item.id === "12345678901234567");
  assert.ok(everyone.deny.includes(PermissionFlagsBits.ViewChannel));
  assert.equal(everyone.allow, undefined);
  assert.ok(overwrites.some(item => item.id === "32345678901234568" && item.allow.includes(PermissionFlagsBits.ViewChannel)));
  assert.ok(overwrites.some(item => item.id === "42345678901234567" && item.allow.includes(PermissionFlagsBits.SendMessages)));
  assert.ok(overwrites.some(item => item.id === "52345678901234567" && item.allow.includes(PermissionFlagsBits.SendMessages)));
});
