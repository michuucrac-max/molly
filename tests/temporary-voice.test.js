import test from "node:test";
import assert from "node:assert/strict";
import { ChannelType, PermissionFlagsBits } from "discord.js";
import {
  formatTemporaryVoiceChannelName,
  isManagedTemporaryVoiceChannel,
  normalizeTemporaryRoomLimit,
  temporaryVoiceSlashCommands
} from "../temporaryVoiceFeatures.js";

test("temporary voice panel is published by administrators for all members to use", () => {
  const command = temporaryVoiceSlashCommands[0];
  assert.equal(command.name, "voice-rooms");
  assert.equal(command.default_member_permissions, String(PermissionFlagsBits.ManageGuild));
  assert.ok(command.description.includes("cualquier miembro"));
});

test("member-provided temporary voice room names are sanitized", () => {
  assert.equal(formatTemporaryVoiceChannelName("Sala de juegos"), "Sala de juegos");
  assert.equal(formatTemporaryVoiceChannelName("Grupo: Ana/amigos"), "Grupo: Ana amigos");
  assert.equal(formatTemporaryVoiceChannelName("  Sala   privada  "), "Sala privada");
  assert.equal(formatTemporaryVoiceChannelName("@everyone"), "everyone");
  assert.equal(formatTemporaryVoiceChannelName("   "), "");
});

test("member-provided room names respect Discord's channel name limit", () => {
  const value = formatTemporaryVoiceChannelName("A".repeat(120));
  assert.equal(value.length, 100);
  assert.match(value, /^A+$/);
});

test("member count limit accepts zero through 99 and rejects invalid values", () => {
  assert.equal(normalizeTemporaryRoomLimit("0"), 0);
  assert.equal(normalizeTemporaryRoomLimit("1"), 1);
  assert.equal(normalizeTemporaryRoomLimit("99"), 99);
  assert.equal(normalizeTemporaryRoomLimit("-1"), null);
  assert.equal(normalizeTemporaryRoomLimit("100"), null);
  assert.equal(normalizeTemporaryRoomLimit("2.5"), null);
  assert.equal(normalizeTemporaryRoomLimit("abc"), null);
  assert.equal(normalizeTemporaryRoomLimit("   "), null);
});

test("only registered voice channel IDs are treated as temporary rooms", () => {
  const known = ["123456789012345678"];
  assert.equal(isManagedTemporaryVoiceChannel({ id: "123456789012345678", type: ChannelType.GuildVoice }, known), true);
  assert.equal(isManagedTemporaryVoiceChannel({ id: "123456789012345679", type: ChannelType.GuildVoice }, known), false);
  assert.equal(isManagedTemporaryVoiceChannel({ id: "123456789012345678", type: ChannelType.GuildText }, known), false);
});
