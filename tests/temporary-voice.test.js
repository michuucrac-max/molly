import test from "node:test";
import assert from "node:assert/strict";
import { ChannelType } from "discord.js";
import { formatTemporaryVoiceChannelName, isManagedTemporaryVoiceChannel } from "../temporaryVoiceFeatures.js";

test("temporary voice room names replace the member placeholder and sanitize channel characters", () => {
  assert.equal(formatTemporaryVoiceChannelName("Sala de {user}", "Molly User"), "Sala de Molly User");
  assert.equal(formatTemporaryVoiceChannelName("Grupo: {user}/privado", "Ana"), "Grupo Ana privado");
  assert.equal(formatTemporaryVoiceChannelName("{user}", "  Usuario   de   prueba  "), "Usuario de prueba");
});

test("temporary voice room names are bounded to Discord channel name length", () => {
  const value = formatTemporaryVoiceChannelName("Sala de {user}", "A".repeat(120));
  assert.ok(value.length <= 100);
  assert.match(value, /^Sala de A/);
});

test("only registered voice channel IDs are treated as temporary rooms", () => {
  const known = ["123456789012345678"];
  assert.equal(isManagedTemporaryVoiceChannel({ id: "123456789012345678", type: ChannelType.GuildVoice }, known), true);
  assert.equal(isManagedTemporaryVoiceChannel({ id: "123456789012345679", type: ChannelType.GuildVoice }, known), false);
  assert.equal(isManagedTemporaryVoiceChannel({ id: "123456789012345678", type: ChannelType.GuildText }, known), false);
});
