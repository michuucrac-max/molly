import test from "node:test";
import assert from "node:assert/strict";
import { ChannelType, PermissionFlagsBits } from "discord.js";
import {
  formatTemporaryVoiceChannelName,
  isManagedTemporaryVoiceChannel,
  isTemporaryVoicePanelChannel,
  normalizeTemporaryRoomLimit,
  roomPrivacyComponents,
  roomMemberSelectorComponents,
  temporaryRoomPermissions,
  temporaryVoiceSlashCommands
} from "../temporaryVoiceFeatures.js";

test("temporary voice panel is published by administrators for all members to use", () => {
  const command = temporaryVoiceSlashCommands[0];
  assert.equal(command.name, "voice-rooms");
  assert.equal(command.default_member_permissions, String(PermissionFlagsBits.ManageGuild));
  assert.ok(command.description.includes("canal de voz"));
  const channelOption = command.options.find(option => option.name === "channel");
  assert.equal(channelOption.required, true);
  assert.deepEqual(channelOption.channel_types, [ChannelType.GuildVoice]);
});

test("the public panel destination must be a voice channel", () => {
  assert.equal(isTemporaryVoicePanelChannel({ type: ChannelType.GuildVoice }), true);
  assert.equal(isTemporaryVoicePanelChannel({ type: ChannelType.GuildText }), false);
  assert.equal(isTemporaryVoicePanelChannel({ type: ChannelType.GuildAnnouncement }), false);
  assert.equal(isTemporaryVoicePanelChannel({ type: ChannelType.GuildStageVoice }), false);
  assert.equal(isTemporaryVoicePanelChannel(null), false);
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

test("public temporary rooms remain visible and connectable to the whole server", () => {
  const guildId = "123456789012345678";
  const botId = "123456789012345679";
  const overwrites = temporaryRoomPermissions(guildId, botId);
  assert.deepEqual(overwrites[0], {
    id: guildId,
    allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak]
  });
  assert.deepEqual(overwrites[1], {
    id: botId,
    allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak]
  });
});

test("private temporary rooms deny the server by default and allow only the owner, selected members, and Bixie", () => {
  const guildId = "123456789012345678";
  const botId = "123456789012345679";
  const ownerId = "123456789012345680";
  const invitedId = "123456789012345681";
  const overwrites = temporaryRoomPermissions(guildId, botId, {
    visibility: "private",
    ownerId,
    allowedUserIds: [invitedId, invitedId, ownerId, guildId, botId]
  });
  const voicePermissions = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak];
  assert.deepEqual(overwrites[0], {
    id: guildId,
    deny: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect]
  });
  assert.deepEqual(overwrites.slice(1), [
    { id: ownerId, allow: voicePermissions },
    { id: invitedId, allow: voicePermissions },
    { id: botId, allow: voicePermissions }
  ]);
});

test("private room permission helper caps selected members at 25", () => {
  const ids = Array.from({length: 30}, (_, index) => String(123456789012345700n + BigInt(index)));
  const overwrites = temporaryRoomPermissions("123456789012345678", "123456789012345679", {
    visibility: "private",
    ownerId: "123456789012345680",
    allowedUserIds: ids
  });
  assert.equal(overwrites.length, 28);
});
test("only registered voice channel IDs are treated as temporary rooms", () => {
  const known = ["123456789012345678"];
  assert.equal(isManagedTemporaryVoiceChannel({ id: "123456789012345678", type: ChannelType.GuildVoice }, known), true);
  assert.equal(isManagedTemporaryVoiceChannel({ id: "123456789012345679", type: ChannelType.GuildVoice }, known), false);
  assert.equal(isManagedTemporaryVoiceChannel({ id: "123456789012345678", type: ChannelType.GuildText }, known), false);
});


test("the member-facing room dashboard offers public/private visibility and specific member selection", () => {
  const token = "123456789012345678";
  const privacy = roomPrivacyComponents(token)[0].components[0].toJSON();
  assert.equal(privacy.custom_id, "bixie_tempvoice:privacy:" + token);
  assert.deepEqual(
    privacy.options.map(option => option.value),
    ["public", "private"]
  );
  assert.equal(privacy.min_values, 1);
  assert.equal(privacy.max_values, 1);

  const invitedMembers = roomMemberSelectorComponents(token)[0].components[0].toJSON();
  assert.equal(invitedMembers.custom_id, "bixie_tempvoice:members:" + token);
  assert.equal(invitedMembers.min_values, 1);
  assert.equal(invitedMembers.max_values, 25);
});
