import fs from "node:fs";
import assert from "node:assert/strict";

const packageData = JSON.parse(fs.readFileSync("package.json", "utf8"));
const index = fs.readFileSync("index.js", "utf8");
const prefixConfig = fs.readFileSync("prefixConfig.js", "utf8");
const statusConfig = JSON.parse(fs.readFileSync("status.json", "utf8"));
const economy = fs.readFileSync("economyFeatures.js", "utf8");
const races = fs.readFileSync("raceFeatures.js", "utf8");
const community = fs.readFileSync("communityFeatures.js", "utf8");
const birthday = fs.readFileSync("birthdayFeatures.js", "utf8");
const birthdayParser = fs.readFileSync("birthdayDateParser.js", "utf8");
const { parseBirthdayDate } = await import("../birthdayDateParser.js");
const interactions = fs.readFileSync("interactionFeatures.js", "utf8");
const portal = fs.readFileSync("web/portal.js", "utf8");
const dashboard = fs.readFileSync("web/public/dashboard.html", "utf8");
const dashboardInput = fs.readFileSync("dashboardInput.js", "utf8");
const verifyPage = fs.readFileSync("web/public/verify.html", "utf8");
const avatar = fs.readFileSync("avatarFeatures.js", "utf8");
const moderation = fs.readFileSync("moderationFeatures.js", "utf8");
const logic = fs.readFileSync("logic.js", "utf8");
const multiServer = fs.readFileSync("multiServerFeatures.js", "utf8");
const botProfile = fs.readFileSync("botProfileFeatures.js", "utf8");
const serverTools = fs.readFileSync("serverToolsFeatures.js", "utf8");
const emojiLibrarySource = fs.readFileSync("emojiLibrary.js", "utf8");
const emojiImageData = fs.readFileSync("emojiImageData.js", "utf8");
const nicknameTemplateSource = fs.readFileSync("roleNicknameTemplate.js", "utf8");
const tts = fs.readFileSync("ttsFeatures.js", "utf8");
const engagement = fs.readFileSync("engagementFeatures.js", "utf8");
const tickets = fs.readFileSync("ticketFeatures.js", "utf8");
const emojiLibrary = fs.readFileSync("emojiLibrary.js", "utf8");
const communityAutomation = fs.readFileSync("communityAutomationFeatures.js", "utf8");
const embedStorageSource = fs.readFileSync("embedStorage.js", "utf8");
const database = fs.readFileSync("database.js", "utf8");
const socialSection = fs.readFileSync("commands/sections/social.json", "utf8");
const socialFeatures = fs.readFileSync("socialFeatures.js", "utf8");
const helpPage = fs.readFileSync("web/public/help.html", "utf8");
const seasonal = fs.readFileSync("web/public/seasonal.js", "utf8");
const seasonalCss = fs.readFileSync("web/public/seasonal.css", "utf8");
const siteEffects = fs.readFileSync("web/public/site-effects.js", "utf8");
const homePage = fs.readFileSync("web/public/index.html", "utf8");
const pageBuilder = fs.readFileSync("pageBuilderFeatures.js", "utf8");


assert.ok(community.includes('import { BIXIE_IMAGE_ASSETS, resolveBixieImageAsset } from "./discordImageAssets.js";') && community.includes('resolveBixieImageAsset(message.client,"bumpThanks")') && community.includes('resolveBixieImageAsset(client,"bumpReminder")') && community.includes('resolveBixieImageAsset(guild.client,"honeypot")'), "Bump and Honeypot embeds must refresh signed Discord attachment URLs from the resource channel.");
assert.ok(serverTools.includes("export async function createEmojiTemplateBatch") && serverTools.includes("await guild.emojis.create({") && serverTools.includes("await emoji.delete(\"Revertir lote de emojis incompleto\")") && serverTools.includes("createEmojiTemplateBatch("), "Emoji creation must use the direct Discord create path and roll back only a partially-created batch.");
assert.ok(serverTools.includes("MAX_CONCURRENT_EMOJI_CREATIONS = 1") && serverTools.includes("Discord todavía no confirma la creación") && serverTools.includes("Discord confirmó la creación"), "Emoji batch uploads must serialize guild emoji POST requests and log each pending/confirmed request because Discord applies special per-guild emoji rate limits.");
assert.ok(serverTools.includes("toDiscordEmojiImageData") && emojiLibrarySource.includes("toDiscordEmojiImageData(asset.bytes)") && emojiImageData.includes('gif: "image/gif"') && emojiImageData.includes("data:\" + mime + \";base64,\""), "Every emoji creation path must pass a data URI with the original GIF/image MIME type.");
assert.doesNotMatch(serverTools, /attachment:\s*(?:item|file|backup|asset)\.bytes/, "Emoji creation must not pass raw Buffers to discord.js because it labels them as JPEG by default.");
assert.doesNotMatch(emojiLibrarySource, /attachment:\s*asset\.bytes/, "Emoji library creation and migration must preserve the source MIME type.");
assert.ok(serverTools.includes("emojiCdnDnsCache") && serverTools.includes("Tiempos de preparación") && serverTools.includes("Tiempos de creación en Discord"), "Emoji preparation must reuse the validated Discord CDN DNS lookup and report aggregate preparation and API timings by animation type.");
assert.ok(index.includes("payload instanceof EmbedBuilder"), "Prefix wrapper must normalize EmbedBuilder replies before adding controls.");
assert.ok(index.includes("label.startsWith(action)"), "Prefix wrapper must recognize an existing Cerrar/Salir action and avoid duplicate exit buttons.");
assert.ok(index.includes("split(/\\s+/).filter(Boolean)"), "TTS prefix arguments must split on actual whitespace.");
assert.ok(!index.includes("split(/\\\\s+/)"), "TTS parser must not use a regex that matches a literal backslash-s.");
assert.ok(index.includes('const literal = raw.match(/^(?:bixie|bix)(?:\\s+|$)/i);'), "The literal Bixie prefix must require a command boundary and be recognized.");
assert.ok(index.includes('const prefixAlias = ["b;", "b!"].find(alias => raw.startsWith(alias));'), "Both b; and b! must be recognized as command prefixes.");
assert.ok(index.includes('const configured = message.guild ? getGuildPrefix(message.guild.id) : "b;"'), "DM text commands must default to b;.");
assert.ok(prefixConfig.includes('const DEFAULT_PREFIX = "b;"') && prefixConfig.includes("entry.prefix = DEFAULT_PREFIX"), "The default prefix must be b; and saved m; prefixes must be migrated.");
assert.ok(prefixConfig.includes('requested.toLowerCase() === "m;"'), "The removed m; prefix must not be available as a custom setting.");
assert.ok(!index.includes('raw.match(/^(?:bixie|bix|molly)'), "The previous literal command alias must be removed.");
assert.ok(index.indexOf("const literal = raw.match") < index.indexOf("const configured = message.guild ? getGuildPrefix"), "The literal Bixie prefix must take priority over short custom prefixes.");
assert.ok(index.includes("const messagePrefixInput = resolveBixiePrefix(message)") && index.includes("messagePrefixInput?.prefix"), "TTS message reading must ignore every supported command prefix.");
assert.ok(index.includes("const ttsPrefixInput = resolveBixiePrefix(message)"), "TTS prefix settings must accept the Bixie alias and direct mentions.");
assert.ok(index.includes("const economyPrefixInput = resolveBixiePrefix(message)") && index.includes("handleRacePrefix(message, economyCommand, economyArgs)") && index.includes("handleEconomyPrefix(message, economyCommand, economyArgs)"), "Race and economy prefix handlers must accept every resolver-supported prefix.");
assert.ok(!index.includes("message.content.startsWith(getGuildPrefix(message.guild.id))"), "Command routing and engagement tracking must not be limited to the custom server prefix.");
assert.ok(index.includes("handleAvatarPrefix(message, commandName, args)"), "Avatar prefix handler must be routed.");
assert.ok(index.includes('["avatar", handleAvatarCommand]'), "Avatar slash handler must be routed.");
assert.ok(community.includes('import { avatarSlashCommands } from "./avatarFeatures.js";'), "Avatar slash definitions must be imported for registration.");
assert.ok(community.includes("...avatarSlashCommands"), "Avatar slash command must be part of the published catalogue.");
assert.ok(community.includes('import { botProfileSlashCommands } from "./botProfileFeatures.js";') && community.includes("...botProfileSlashCommands"), "Per-server Bixie profile must be included in the published Slash catalog.");
assert.ok(/name:\s*"botprofile"/.test(botProfile) && /name:\s*"panel"/.test(botProfile) && /name:\s*"edit"/.test(botProfile) && /name:\s*"reset"/.test(botProfile), "The per-server bot profile command must expose panel, edit and reset in its JSON slash-command schema.");
assert.ok(botProfile.includes("guild.members.editMe(options)") && botProfile.includes("options.nick") && botProfile.includes('for (const key of ["avatar", "banner"])') && botProfile.includes("options[key]") && botProfile.includes("options.bio"), "The editor must use Discord per-guild member profile fields, not global user edits.");
assert.ok(botProfile.includes("molly_dash_open_bot_profile") && botProfile.includes("molly_botprofile:save:"), "Discord dashboard buttons and the profile modal must route to the feature handler.");
assert.ok(index.includes("handleBotProfileSlash") && index.includes("handleBotProfileInteraction"), "Both Slash commands and Discord dashboard interactions must reach the bot-profile handler.");
assert.ok(socialSection.includes('"profile"') && socialSection.includes('"avatar"') && socialSection.includes('"social"'), "Profile, avatar and social must remain independent commands in their section JSON.");
assert.ok(!socialSection.includes('"molly-customize"') && !socialFeatures.includes('.setName("molly-customize")') && socialFeatures.includes('.setName("bixie-customize")'), "The old Molly customization command must be replaced with the Bixie name.");
assert.ok(community.includes("...socialSlashCommands") && socialSection.includes('"bixie-customize"') && !socialSection.includes('"molly-customize"'), "Social slash commands must be registered with the Bixie customization name.");
assert.ok(community.includes('from "./commands/registry.js"'), "Dashboard routing must use the JSON command registry.");
assert.ok(avatar.includes('.setName("avatar")') && avatar.includes("displayAvatarURL"), "Avatar command must expose Discord profile imagery.");
assert.ok(avatar.includes('.setName("user")'), "Avatar slash command must accept an optional target user.");
assert.ok(avatar.includes('["avatar", "pfp"]'), "Prefix avatar command must support its documented name and alias.");
assert.ok(!logic.includes("ModalBuilder") && !logic.includes("TextInputBuilder") && !logic.includes("molly_embed_modal:"), "Embed editor must not use modal text fields.");
assert.ok(community.includes('new StringSelectMenuBuilder()') && community.includes('setCustomId("molly_dash_event_embed_field:" + prefix)'), "Community event embeds must expose a dropdown to choose one field.");
assert.ok(community.includes('validPrefixes = ["welcome", "welcomeDm", "goodbye", "goodbyeDm", "boost"]'), "The partial event embed editor must support public/private welcome, public/private goodbye and boost.");
const communityMessageHandlerStart = community.indexOf("export async function handleCommunityMessage(message) {");
const communityMessageHandlerEnd = community.indexOf("\\nexport async function handleBumpMessage", communityMessageHandlerStart);
const communityMessageHandler = community.slice(communityMessageHandlerStart, communityMessageHandlerEnd);
assert.ok(communityMessageHandler.includes("if (!message.guild) return;") && communityMessageHandler.includes("const isBotMessage = Boolean(message.author?.bot);"), "Community messages from bots must reach the autoreaction handler.");
assert.ok(communityMessageHandler.includes("if (!isBotMessage) {") && communityMessageHandler.includes("handleSecurityMessage(message)") && communityMessageHandler.includes("processActivityRoleRules(message)"), "Security and activity systems must remain restricted to human messages while autoreactions support bots.");
assert.ok(communityMessageHandler.includes("const rules = config.autoReactions?.[message.guild.id] || [];") && communityMessageHandler.includes("const mediaRules = config.autoReactionSettings?.[message.guild.id] || [];"), "Both keyword and media autoreactions must process bot messages.");
assert.match(communityMessageHandler, /if\s*\(!isBotMessage\)\s*\{\s*const guildState = getGuildState\(message\.guild\.id\);/, "Bot messages must not count as human chat activity.");

assert.ok(community.includes('const storageKey = prefix + "Embed" + fieldKey[0].toUpperCase() + fieldKey.slice(1);') && community.includes('settings[storageKey] = fieldKey === "color"'), "Editing an event embed must write only the selected field and preserve the rest.");
assert.ok(community.includes('interaction.customId.startsWith("molly_dash_event_embed_field:")') && community.includes("editDashboardEventEmbedField(interaction, prefix, fieldKey)"), "The event embed dropdown must route its selected field to the partial editor.");
assert.ok(community.includes('setLabel("Editar embed")') && community.includes('setLabel("Editar mensaje")'), "Event dashboards must keep message editing separate from embed field editing.");

assert.ok(logic.includes("function embedBuilderRows(userId, selectedField = \"title\", draft = {})"), "Embed editor must expose its template catalog and field controls.");
const embedRowsStart = logic.indexOf("function embedBuilderRows(");
const embedRowsEnd = logic.indexOf("function embedDeleteConfirmationRows(", embedRowsStart);
const embedRows = logic.slice(embedRowsStart, embedRowsEnd);
assert.ok(embedRows.includes('setCustomId("molly_embed_catalog:" + userId)') && embedRows.includes('"__new__"') && embedRows.includes("Crear o cargar una plantilla guardada"), "Embed editor must catalog explicitly saved templates and offer a new draft.");
assert.ok(embedRows.includes('"action:save_template"') && embedRows.includes('"action:load_template"') && embedRows.includes('"action:delete_selected"'), "Template save/load/delete actions must be available in the field selector.");
assert.ok(embedRows.includes("Publicar embed") && !embedRows.includes("Publicar cambios"), "The editor must not offer edits to already published messages.");
assert.ok(logic.includes('customId.startsWith("molly_embed_catalog:")') && logic.includes("getSavedEmbed(interaction.guildId, selected)"), "The top selector must load a saved template by template ID.");
assert.ok(logic.includes("const saved = saveEmbedTemplate(") && logic.includes("draft.templateId = String(saved.id)"), "Only the explicit Save Template action must persist a draft.");
assert.ok(logic.includes("removeSavedEmbed(draft.guildId || interaction.guildId, draft.templateId)"), "Deleting a selected template must remove only its saved template record.");
assert.ok(logic.includes('draft.mode !== "delete_template"') && logic.includes("Esto no elimina ningún mensaje que ya se haya publicado"), "Template deletion must never delete a published Discord message.");
const embedPublishStart = logic.indexOf('if (action === "publish") {');
const embedPublishEnd = logic.indexOf('    return false;\n\n}', embedPublishStart);
const embedPublish = logic.slice(embedPublishStart, embedPublishEnd);
assert.ok(embedPublish.includes("await targetChannel.send(payload)"), "Publishing must send the embed directly to the selected channel.");
assert.ok(!embedPublish.includes("saveEmbedTemplate") && !embedPublish.includes("savePublishedEmbed") && !embedPublish.includes("setStoredJson"), "Publishing must not store an additional copy of the embed.");
assert.ok(embedPublish.includes("No se guardó en la biblioteca") && embedPublish.includes("no podrás editar este mensaje desde Bixie"), "The publish confirmation must make the non-persistent and non-editable behavior clear.");
assert.ok(!logic.includes("getPublishedEmbeds") && !logic.includes("getPublishedEmbed(") && !logic.includes("savePublishedEmbed(") && !logic.includes("removePublishedEmbed("), "The Discord editor must not maintain a catalog of published messages.");
assert.ok(!logic.includes("backfillPublishedEmbedHistory") && !logic.includes("Routes.guildMessagesSearch") && !logic.includes("startPublishedEmbedsHistoryMigration"), "Automatic historical publication indexing must be removed.");
assert.ok(embedStorageSource.includes("export function getSavedEmbed(") && embedStorageSource.includes("export function saveEmbedTemplate(") && embedStorageSource.includes("export function removeSavedEmbed("), "The embed library must expose only explicit template CRUD.");
assert.ok(embedStorageSource.includes("delete data.published") && embedStorageSource.includes('delete data.migrations.publishedEmbedHistory') && embedStorageSource.includes("normalized.cleaned"), "Initialization must purge old published-message indexes and snapshots while retaining saved templates.");
assert.ok(!embedStorageSource.includes("getPublishedEmbeds") && !embedStorageSource.includes("savePublishedEmbedsBatch"), "Published Discord messages must not remain in the persistent embed library.");
assert.ok(index.includes("await initializeEmbedStorage()") && !index.includes("startPublishedEmbedsHistoryMigration"), "Startup must clean the embed library without starting historical message imports.");
assert.ok(logic.includes('["url", "Enlace del título", "URL HTTPS opcional"]') && embedStorageSource.includes("if (draft.url) embed.setURL(String(draft.url)") && logic.includes("draft.url = url.toString()"), "The embed editor must preserve and allow changing the embed title URL in an unsaved draft through the shared template renderer.");
assert.ok(logic.includes("embedDeleteConfirmationRows(ownerId)") && logic.includes("Confirmar eliminación de plantilla"), "Deleting a saved template must require confirmation.");
assert.ok(!logic.includes("findManagedEmbedMessage") && !logic.includes("Escribe el ID del mensaje que contiene el embed"), "The editor must not ask users to find managed messages by ID.");
assert.ok(logic.includes("Biblioteca de plantillas:") && logic.includes("Guardar plantilla") && logic.includes("Publicar embed"), "The Discord editor must distinguish saving a template from publishing a message.");
assert.ok(helpPage.includes("Guardar plantilla") && helpPage.includes("Publicar no guarda") && helpPage.includes("no podrá editarse desde Bixie"), "Public help must describe explicit template saving and non-editable publications.");
assert.ok(helpPage.includes("CAPTCHA") && helpPage.includes("{mention}") && helpPage.includes("mensajes de respuesta incorrecta"), "Public help must document configurable CAPTCHA messages and placeholders.");
assert.ok(index.includes("initializeBirthdayStorage") && index.includes("startBirthdayEvents") && index.includes("stopBirthdayEvents"), "Birthday storage and daily announcements must initialize and stop with the bot lifecycle.");
assert.ok(community.includes("...birthdaySlashCommands") && community.includes('import { birthdaySlashCommands } from "./birthdayFeatures.js";'), "Birthday Slash commands must be registered with the community catalog.");
assert.ok(birthday.includes('.setName("birthday")') && birthday.includes('.setName("set")') && birthday.includes('.setName("panel")') && birthday.includes('.setName("date")') && !birthday.includes('.setName("configure")'), "Birthday must expose personal free-text registration and an interactive admin panel.");
assert.ok(index.includes("handleBirthdayInteraction") && birthday.includes("export async function handleBirthdayInteraction"), "Birthday panel controls and modals must be routed through the main interaction handler.");
assert.ok(birthdayParser.includes("export function parseBirthdayDate") && birthdayParser.includes("SPANISH_MONTHS") && birthdayParser.includes("SPANISH_NUMBERS") && birthdayParser.includes("validParsedBirthday"), "Birthday date parser must recognize Spanish written and numeric date components.");
const birthdayDateCases = [
  ["25/12/2008", { day: 25, month: 12, year: 2008 }],
  ["2008/12/25", { day: 25, month: 12, year: 2008 }],
  ["25 de diciembre de 2008", { day: 25, month: 12, year: 2008 }],
  ["veinticinco de diciembre de dos mil ocho", { day: 25, month: 12, year: 2008 }],
  ["veinticinco doce dos mil ocho", { day: 25, month: 12, year: 2008 }],
  ["dos mil ocho doce veinticinco", { day: 25, month: 12, year: 2008 }],
  ["1 de enero de veinte veintiseis", { day: 1, month: 1, year: 2026 }],
  ["1 de enero de veinte veinti seis", { day: 1, month: 1, year: 2026 }],
  ["1 de enero de diecinueve noventa y ocho", { day: 1, month: 1, year: 1998 }],
  ["1 de enero de dos mil veinti seis", { day: 1, month: 1, year: 2026 }],
  ["1 de enero de dos mil veinticuatro", { day: 1, month: 1, year: 2024 }]
];
for (const [input, expected] of birthdayDateCases) assert.deepEqual(parseBirthdayDate(input), expected, "Birthday date parser must understand: " + input);
assert.equal(parseBirthdayDate("31 de febrero de 2000"), null, "Birthday date parser must reject impossible calendar dates.");
assert.ok(birthday.includes("ageFor(record, date.year)") && birthday.includes("age_line") && birthday.includes("Hoy cumple ") && !birthday.includes("shareAge"), "Birthday age must be calculated and available automatically, without an age opt-in.");
assert.ok(birthday.includes("shareBirthYear") && birthday.includes("birth_date") && birthday.includes("birth_year"), "Birth-year placeholders must remain behind an explicit user preference.");
assert.ok(birthday.includes("DEFAULT_TEMPLATE") && birthday.includes("America/Bogota") && birthday.includes("validTimezone") && birthday.includes("checkBirthdays"), "Birthday must provide a default embed, IANA timezone support and a scheduled publisher.");
assert.ok(!birthday.includes('data.users[userId].year') || birthday.includes("shareBirthYear === true"), "Birth year must not be placed into public placeholders without permission.");
assert.ok(birthday.includes("{age} años") && birthday.includes("year: Number(now.year) - 18"), "The default birthday embed and test preview must demonstrate the calculated age.");
assert.ok(interactions.includes("WEDDING_GIF_CATEGORIES") && interactions.includes("wedding_propose") && interactions.includes("wedding_accept") && interactions.includes("wedding_decline") && interactions.includes("wedding_status"), "Each wedding stage must have its own private GIF library category.");
assert.ok(interactions.includes("buildWeddingEventEmbed") && interactions.includes("weddingEventPayload") && interactions.includes("respondToWeddingProposal"), "Wedding proposals, acceptances, rejections and status must render event-specific embeds.");
assert.ok(interactions.includes("buildInteractionCatalogPages") && interactions.includes('"interactions","view interactions","ver interacciones"'), "Typing interactions in the private GIF channel must show every category and its saved GIF links.");
assert.ok(interactions.includes("molly_interactions_catalog:") && interactions.includes("interactionCatalogRows"), "The private GIF catalogue must support pagination and owner-only controls.");
assert.ok(interactions.includes('"-filter_complex"') && interactions.includes('"-map","[out]"') && !interactions.includes('"-vf","fps=10,scale=420:-1:flags=lanczos,split'), "MP4/WebM interaction GIF conversion must use an FFmpeg complex filter graph.");
assert.ok(community.includes('setCustomId("molly_dash_rankup_action")') && community.includes('value:"general_embed"') && community.includes('value:"level_embed"') && community.includes('value:"fallback_text"') && community.includes('createDashboardSavedEmbed(interaction,"rankup")') && community.includes('molly_dash_rankup_level_embed') && community.includes('rankupLevel_'), "Rankup dashboard dropdown must support fallback text, a general embed and unique per-level templates.");
assert.ok(community.includes('buildManualCommunityEmbed(eventSettings, specificPrefix') && community.includes('buildManualCommunityEmbed(eventSettings, "rankup"'), "Rank-up announcements must prioritize the matching level template, then the general template.");
assert.ok(community.includes('settings[prefix + "EmbedAuthorIcon"]') && community.includes('settings[prefix + "EmbedThumbnail"]') && community.includes('settings[prefix + "EmbedImage"]'), "Event embed editors must support author icon, thumbnail and image.");
assert.ok(interactions.includes('pat:["Pat"') && !interactions.includes('pat:["Caricia en la cabeza"'), "The interaction label must be Pat rather than the longer head-pat label.");
assert.ok(economy.includes("const JOB_SHIFT_OPENERS") && economy.includes("const ACTIVITY_OPENERS") && economy.includes("La diana tiene opinión propia"), "Jobs and activities must include varied playful narration.");
assert.ok(economy.includes("mods=getRaceModifiers(u.userId)") && economy.includes("payMultiplier"), "Job and activity improvements must preserve existing race-based payout modifiers.");
assert.ok(community.includes("DEFAULT_VERIFICATION_PANEL_DESCRIPTIONS") && community.includes("DEFAULT_VERIFICATION_MESSAGES"), "CAPTCHA must retain the current panel design and messages as defaults.");
assert.ok(community.includes("export function formatVerificationMessage") && community.includes("buildVerificationPanelEmbed(settings)"), "CAPTCHA must format customized messages and render the configured panel embed.");
for (const key of ["verificationWrongMessage","verificationAttemptsExhaustedMessage","verificationExpiredMessage","verificationSuccessMessage","verificationSystemErrorMessage"]) {
  assert.ok(community.includes(key), "CAPTCHA must support message template " + key);
}
assert.ok(community.includes('molly_dash_captcha_message_field:') && community.includes("verificationPanelDescription") && community.includes("molly_dash_captcha_verifier:"), "The existing Discord Security dashboard must expose profile-aware, field-by-field CAPTCHA embed and message editing.");
assert.ok(community.includes("verification_rewards") && community.includes("verification_join") && community.includes("verification_required"), "The Discord CAPTCHA editor must support selectable multiple-role assignments.");
assert.ok(community.includes("molly_dash_honeypot_field") && community.includes("molly_dash_honeypot_default") && community.includes("DEFAULT_HONEYPOT_BANNER_URL"), "Honeypot must provide a field editor and restore its default banner template.");
assert.ok(community.includes("molly_dash_alliance_edit_field") && community.includes("molly_dash_alliance_default") && community.includes("allianceEmbedEditorRows"), "Alliance embeds must be editable one field at a time with a default-template restore.");
assert.ok(tickets.includes("molly_ticket_dash_embed_field:") && tickets.includes("molly_ticket_dash_embed_default:") && tickets.includes("ticketCustomEmbedEditorRows"), "Ticket embeds must use a one-field editor and support restoring the default template.");
assert.ok(dashboard.includes('id="honeypot-use-default"') && dashboard.includes("HONEYPOT_DEFAULT_BANNER_URL") && dashboard.includes('id="honeypot-refresh"'), "The Honeypot web editor must restore its template banner and create or update its single embed.");
assert.ok(!dashboard.includes("Administración rápida de verificadores"), "CAPTCHA profile management must stay inside the existing Security → Verification panel.");

assert.ok(portal.includes("formatVerificationMessage") && portal.includes('app.put("/api/dashboard/:guildId/verification"'), "The web API must save and use CAPTCHA text templates.");
assert.ok(portal.includes('app.post("/api/dashboard/:guildId/embeds/publish"') && portal.includes("saved: false") && portal.includes("editable: false"), "The web API must publish current drafts without storing a template or editable message record.");
assert.ok(dashboard.includes('id="send-embed"') && dashboard.includes("Publicar sin guardar") && dashboard.includes('/embeds/publish'), "The web dashboard must publish the current draft without requiring a saved template.");
assert.ok(dashboard.includes('id="captcha-panel-title"') && dashboard.includes('id="captcha-panel-description"') && dashboard.includes('id="captcha-panel-color"'), "The web CAPTCHA dashboard must expose panel title, description and color.");
for (const id of ["captcha-wrong-message","captcha-exhausted-message","captcha-expired-message","captcha-success-message","captcha-system-error-message"]) assert.ok(dashboard.includes('id="' + id + '"'), "The CAPTCHA dashboard must expose " + id);
assert.ok(dashboard.includes("verificationAttemptsExhaustedMessage") && dashboard.includes("verificationSystemErrorMessage"), "The web CAPTCHA form must save the complete customizable message set.");
assert.ok(community.includes("export async function createWebVerificationProfile") && community.includes("export async function duplicateWebVerificationProfile") && community.includes("export async function deleteWebVerificationProfile"), "Verification profiles must be independently created, duplicated and deleted.");
assert.ok(community.includes("export async function createWebVerificationPanel") && community.includes("export async function deleteWebVerificationPanel") && community.includes('publishWebVerificationPanel(guild,verifierId="default",panelId="main")'), "Each CAPTCHA verifier must support multiple independently editable and published embeds.");
assert.ok(community.includes("molly_dash_captcha_panel_create:") && community.includes("molly_dash_captcha_panel_delete:") && community.includes("molly_dash_captcha_panel:"), "The Discord Security dashboard must expose CAPTCHA embed selection, creation and deletion.");
assert.ok(portal.includes("/verifiers/:verifierId/panels") && portal.includes("createWebVerificationPanel") && portal.includes("deleteWebVerificationPanel"), "The web API must create and delete additional CAPTCHA embeds within a verifier.");
assert.ok(dashboard.includes('id="captcha-panel-picker"') && dashboard.includes('id="captcha-panel-create"') && dashboard.includes('id="captcha-panel-delete"') && dashboard.includes("panelId:captchaPanelId"), "The web CAPTCHA editor must edit, create and remove multiple embeds per verifier.");
assert.ok(community.includes("for(const panel of profile.panels)") && community.includes("publishWebVerificationPanel(guild, profile.verifierId, panel.id)"), "Publishing all active CAPTCHA verifiers must include every saved embed.");
assert.ok(dashboardInput.includes("const longInput = Number(maxLength) > 1900") && dashboardInput.includes("finalizar") && dashboardInput.includes("parts.join"), "The Discord dashboard must collect fields longer than a single Discord message in multiple parts.");
assert.ok(community.includes("root.verifiers") && community.includes("panelMessageId") && community.includes("previous.edit(payload)"), "Each verification profile must retain its own published panel and update it without replacing another profile.");
assert.ok(portal.includes("/verifiers/:verifierId/duplicate") && portal.includes("duplicateWebVerificationProfile"), "The dashboard API must expose independent verification profile duplication.");
assert.ok(dashboard.includes('id="captcha-verifier-duplicate"') && dashboard.includes("/duplicate"), "The verification dashboard must expose a duplicate action.");
assert.ok(community.includes("removeOnVerifyRoleIds") && portal.includes("body.removeOnVerifyRoleIds") && dashboard.includes('id="captcha-remove-roles"'), "A verification profile must support multiple roles to remove after completion.");

assert.ok(verifyPage.includes("result.message") && verifyPage.includes("say(error.message)"), "The public verification page must show configured success and failure messages returned by the API.");
assert.ok(logic.includes("export async function handleEmbedModalSubmit()"), "Legacy modal dispatch must remain harmless while the editor uses chat input.");
assert.ok(logic.includes("const value = await collectDashboardText("), "Editing embed fields must collect normal Discord channel messages so user/channel mentions autocomplete.");
assert.ok(logic.includes('if (command === "embed") {\n        return await openEmbedBuilderFromDashboard(interaction);\n    }'), "The /embed Slash handler must open the editor directly.");
assert.ok(logic.includes("Biblioteca de plantillas:") && logic.includes('customId.startsWith("molly_embed_catalog:")') && logic.includes('selected === "action:delete_selected"'), "The private embed dashboard must use the saved-template catalog for save and delete actions.");
assert.ok(logic.includes('collectDashboardText(interaction, "Escribe el nombre de la plantilla que quieres guardar."'), "Saving a template must use the prior chat-based flow.");
assert.ok(logic.includes('collectDashboardText(interaction, "Escribe el texto del botón."'), "Adding an embed link button must use the prior chat-based flow.");
assert.ok(logic.includes('"authorUrl"') && logic.includes('"footerIcon"'), "Embed editor must expose author and footer links/icons.");
const embedButtonController = logic.slice(logic.indexOf('if (interaction.isButton() && interaction.customId.startsWith("molly_embed:"))'));
const embedButtonControllerEnd = embedButtonController.indexOf("\n    }\n\n    return false;");
assert.ok(embedButtonControllerEnd > 0, "Embed button controller boundary must be detectable.");
assert.ok(embedButtonController.slice(0, embedButtonControllerEnd).includes("collectDashboardText"), "Embed editor must retain its chat-based text collection path.");
assert.ok(index.includes('["embed-modal", handleEmbedModalSubmit]'), "Legacy modal handler must remain safely routed.");
assert.ok(!index.includes("dashboardEntryCommands"), "Grouped dashboard commands must not be intercepted before their feature handlers.");
assert.ok(community.includes("DASHBOARD_ROUTED_COMMANDS"), "Grouped configuration commands must keep the dashboard route registry.");
assert.ok(community.includes("coreStandaloneCommandNames"), "Frequently used commands must remain individually available.");
assert.ok(community.includes('const retiredCommands = new Set([') && community.includes('coreStandaloneCommandNames.has(name) && !retiredCommands.has(name)'), "The canonical retired-command filter must block legacy roots even when another module still defines them.");
assert.ok(community.includes("const removedDuplicateCommands = [") && community.includes('"economy-dashboard"') && community.includes('"counter"') && community.includes('"security-config"'), "Guild sync must explicitly reject old dashboard shortcut names.");
for (const shortcut of ["setwelcome","setbye","setboost","apply","alliances","automation","security-config","verification","tag-role","interactionrole","automod","counter","counting","autoreact","prefix","economy-dashboard","configure","set"]) {
  assert.ok(community.includes('"'+shortcut+'"'), "The retired-command registry must include /" + shortcut + ".");
}
assert.ok(community.includes('"dashboard", "security", "experience", "tickets", "server", "tools", "economy"'), "Dashboard entry routing must use category names.");
assert.ok(community.includes('community: ["panel"]') && community.includes('roles: ["panel"]'), "Community and Roles category commands must open their unified category panels.");
assert.ok(community.includes('security: ["security", "security_center"]') && community.includes('experience: ["xp", "rankup"]') && community.includes('tickets: ["tickets", "panel"]'), "Security, Experience and Tickets category commands must resolve to their own dashboards.");
assert.ok(community.includes("async function syncSlashCommandScope"), "Every Discord command scope must be reconciled against the canonical catalogue.");
assert.ok(community.includes('await rest.delete(route + "/" + command.id)'), "The sync must explicitly delete stale Discord command registrations before publishing.");
assert.ok(community.includes('syncSlashCommandScope(rest, globalRoute, globalCommands, "el registro global")'), "The global Discord command registry must be cleaned and verified.");
assert.ok(community.includes('syncSlashCommandScope(rest, guildRoute, guildCommands, "el servidor " + guildId)'), "Every connected server command registry must be cleaned and verified.");
assert.ok(community.includes("const guildSyncFailures = []") && community.includes("se continuará con los demás"), "A server returning Missing Access must not interrupt cleanup for other connected servers.");
assert.ok(community.includes("const unexpected = [...publishedNames].filter(name => !expectedNames.has(name))"), "Command sync must verify that no obsolete names remain after publication.");
assert.ok(community.includes('publishedEmbedCommand.options') && community.includes('=== "embed"'), "Discord guild command sync must reject any stale /embed schema with options.");
assert.ok(community.includes('security: ["security", "security_center"]'), "The /security entry must open the security dashboard.");
assert.ok(community.includes('community: ["panel"]') && community.includes('DASHBOARD_ENTRY_SUBCOMMANDS'), "The community panel remains the canonical community configuration entry.");
assert.ok(!community.includes('setName("panel").setDescription("Abre el panel visual de Chat Revival y recordatorios de bump.")'), "Automation must not expose two subcommands that open the same revival panel.");
assert.ok(!community.includes('setName("panel").setDescription("Abre el panel visual de configuración de invitaciones.")'), "Invites must not expose a duplicate configuration panel subcommand.");
assert.ok(!community.includes('setName("panel").setDescription("Abre el panel visual para elegir canal, mensajes de entrada y salida, y activar el seguimiento.")'), "Invites must not expose the same editor under configure and panel.");
assert.ok(!moderation.includes('setName("panel").setDescription("Abre el panel interactivo de herramientas de moderación.")'), "Mod must not duplicate the /security main panel.");
assert.ok(!serverTools.includes('setName("panel").setDescription("Open the interactive counter dashboard.")') && !serverTools.includes('setName("panel").setDescription("Open the interactive counting dashboard.")'), "Counter and counting must use the main tools dashboard instead of duplicate panels.");
assert.ok(serverTools.includes('const emojiCommand = new SlashCommandBuilder()') && serverTools.includes('.setName("emoji")') && serverTools.includes("guild.emojis.create") && serverTools.includes("guild.emojis.fetch()"), "The emoji command must create and publish server emojis.");
assert.ok(serverTools.includes("normalizeDiscordEmojiUrl") && serverTools.includes("images-ext-") && serverTools.includes("MAX_EMOJI_BYTES") && serverTools.includes("privateEmojiAddress") && serverTools.includes("handleServerToolsPrefix(message, commandName, args = [])"), "Emoji import must unwrap Discord proxy links, cap file size, reject private destinations and support prefix commands.");
assert.ok(serverTools.includes('if(i.isChatInputCommand()&&i.commandName==="emoji")') && serverTools.includes("EMOJI_HELP_EMBED"), "The slash emoji command must show instructions when called without a value.");
assert.ok(serverTools.includes("publishEmojiTemplate") && serverTools.includes("publishEmojiEditTemplate") && serverTools.includes("parseEmojiEditTemplate") && serverTools.includes("handleEmojiTemplateReply") && serverTools.includes("EMOJI|") && serverTools.includes("getEmojiSlotAvailability") && serverTools.includes("molly_emoji_mode:"), "The emoji manager must offer separate add and edit flows with IDs, names and optional image replacement.");
assert.ok(serverTools.includes("planEmojiReplacementOrder") && serverTools.includes("deleteFirst") && serverTools.includes("await emoji.delete(\"Liberar un cupo") && serverTools.includes("await fetchEmojiFile(emoji.url)") && serverTools.includes("Restaurar emoji original tras fallar el reemplazo"), "A full emoji pool must allow same-type replacement by backing up and deleting first, then restoring if creation fails.");
assert.ok(serverTools.includes("item.animated?availability.remaining.animated:availability.remaining.static") && serverTools.includes("BIXIE_EMOJI_CAPACITY") && serverTools.includes("waiting-for-slot") && serverTools.includes("getEmojiSlotAvailability"), "Bulk emoji creation must enforce independent normal/animated pools and persist the remaining items for safe resumption.");
assert.ok(community.includes('setCustomId("molly_dash_captcha_verifier:" + verifierId + ":" + target)') && community.includes('value:"__create__"') && community.includes('value:"__duplicate__"') && community.includes('value:"__delete__"') && community.includes("createWebVerificationProfile(interaction.guild.id,name)"), "The Discord CAPTCHA dashboard must create, duplicate, select and delete independent verifier profiles.");
assert.ok(community.includes("findExistingVerificationPanelMessage") && community.includes("previous.edit(payload)") && community.includes("publishAllWebVerificationPanels"), "Publishing CAPTCHA panels must locate and edit existing posts before creating another.");
assert.ok(community.includes("captchaManagementActionRow") && community.includes("molly_dash_captcha_actions:") && community.includes("molly_dash_rankup_action") && community.includes("molly_dash_server_action"), "Security, rank and server dashboards must group actions into dropdown menus.");
assert.ok(community.includes("molly_dashboard_tools_action") && community.includes("molly_dash_nickname_action") && index.includes("molly_dashboard_tools_action") && botProfile.includes("molly_dash_server_action"), "Tools and nickname dashboards must route their dropdown actions to the correct editors.");
assert.ok(moderation.includes('setCustomId("molly_mod_action_menu:"+userId)') && moderation.includes("molly_security_automod_options:") && moderation.includes("molly_security_automod_waves:") && moderation.includes("molly_mod_action_menu:"), "The moderation centre must group manual actions and AutoMod settings into dropdowns while keeping the legacy handlers.");
assert.ok(tickets.includes('setCustomId("molly_ticket_dash_action")') && tickets.includes("design_panel") && tickets.includes("design_ticket") && tickets.includes('setCustomId("molly_ticket_dash_embed_action:"+target+":"+mode)') && tickets.includes('embedEditorContext?.endsWith(":dashboard")') && tickets.includes('embedEditorContext?.endsWith(":direct")'), "The ticket dashboard and embed editor must group actions into menus and preserve dashboard navigation context.");
assert.ok(embedStorageSource.includes("getDiscordEmbedTextLength") && embedStorageSource.includes("> 6000") && logic.includes("description: 4096") && logic.includes("footer: 2048"), "Embed editors must support Discord expanded field limits and enforce the combined 6000-character budget.");
assert.ok(serverTools.includes("fetchUploadedEmojiFile") && serverTools.includes("attachmentIndex") && serverTools.includes("Emojis resultantes") && serverTools.includes("Emojis creados"), "Bulk emoji editor and creator must accept multiple uploaded files and display the resulting custom emoji tags.");
assert.ok(serverTools.includes("export async function deleteEmojiTemplateMessages") && serverTools.includes("Promise.allSettled(entries.map(([,message])=>message.delete()))") && serverTools.includes("await clearEmojiTemplateSession(key,session,true,[message])"), "Emoji creation and editing must await deletion of prompts, submitted blocks and finalizer messages.");
assert.ok(serverTools.includes("bot.permissionsIn(channel)?.has(PermissionFlagsBits.ManageMessages)") && serverTools.includes("Bixie también necesita el permiso **Gestionar mensajes**"), "The emoji editor must check the channel permission required to delete user-submitted messages and explain it before publishing templates.");
assert.ok(serverTools.includes("export async function renameGuildEmoji") && serverTools.includes("emoji.setName(String(name),reason)") && serverTools.includes("renameGuildEmoji(emoji,entry.name)"), "Emoji renames must use Discord's name setter and verify the returned name.");
assert.ok(serverTools.includes("export function hasActiveServerToolsTemplateSession") && index.includes("hasActiveServerToolsTemplateSession(message)") && index.indexOf("hasActiveServerToolsTemplateSession(message)") < index.indexOf("handleAutoModerationMessage(message)"), "Active editor messages must be routed to their session before AutoMod and other message handlers.");

assert.ok(serverTools.includes("isEmojiTemplateFinalizeCommand(command)") && serverTools.includes("isEmojiTemplateCancelCommand(command)") && serverTools.includes("shouldAutoProcessEmojiTemplateMessage") && serverTools.includes("MAX_EMOJI_TEMPLATE_MESSAGE_LENGTH = 2000") && serverTools.includes("único mensaje normal") && !serverTools.includes("TEMPLATE_TTL") && !serverTools.includes("10 minutos"), "Emoji creation must process one Discord message immediately within its 2,000-character limit; other template editors keep flexible finalize/cancel handling and no expiry.");
assert.ok(serverTools.includes("splitTemplateLines") && serverTools.includes("Nombres de canales · parte") && serverTools.includes("Nombres de roles · parte"), "Channel and role templates must be split into multiple parts instead of failing when the catalogue exceeds one message.");
const roleTemplateCommandStart = serverTools.indexOf("const roleTemplateCommand = new SlashCommandBuilder()");
const roleTemplateCommandEnd = serverTools.indexOf("const emojiCommand = new SlashCommandBuilder()", roleTemplateCommandStart);
const roleTemplateCommandSource = serverTools.slice(roleTemplateCommandStart, roleTemplateCommandEnd);
assert.ok(roleTemplateCommandStart >= 0 && roleTemplateCommandEnd > roleTemplateCommandStart && roleTemplateCommandSource.includes('.setName("role-template")') && roleTemplateCommandSource.includes("setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)"), "The role-name template command must be directly executable with Manage Roles permission.");
assert.ok(!roleTemplateCommandSource.includes("addStringOption") && !roleTemplateCommandSource.includes("addRoleOption"), "The role-name template command must not request a category ID, role ID, or other options.");
assert.ok(serverTools.includes('"ROLE|"+(index+1)+"|"+role.name') && serverTools.includes("Envía todos los bloques en mensajes normales") && serverTools.includes("escribe **finalizar** al terminar"), "The role-name template must show editable names in chunks and accept direct multi-message input without a reply.");
assert.ok(serverTools.includes("pendingRoleTemplates") && serverTools.includes("currentEditable") && serverTools.includes('change.role.setName(change.newName,"Aplicar plantilla temporal de Bixie")'), "Role template replies must be matched to the original role snapshot and safely apply only renamed roles.");
assert.ok(serverTools.includes("PermissionFlagsBits.ManageRoles") && serverTools.includes("role.managed") && serverTools.includes("comparePositionTo(role)"), "Role-name editing must enforce permissions, managed-role exclusions, and hierarchy checks.");
assert.ok(community.includes("applyDiscordNicknameFont") && community.includes("molly_dash_nickname_font") && community.includes("roleNicknameFormats"), "Role settings must support per-role Unicode nickname font styles.");
assert.ok(community.includes('["Comic / manuscrita (aprox.)","comic"]') && community.includes("comic: {") && community.includes("bold_fraktur"), "Role nickname formats must include Comic approximation and additional Unicode letter styles.");
assert.ok(tts.includes("buildTtsAudioBuffer") && tts.includes("file_modal") && tts.includes('new AttachmentBuilder(result.audio'), "TTS must create an ephemeral audio attachment from an in-memory buffer.");
assert.ok(community.includes("baseName") && community.includes("fitDiscordNickname(styled, 32)") && community.includes('template || "{user}"') && community.includes("canBotManageNicknameTarget") && community.includes("targetMember.id === targetMember.guild.ownerId") && community.includes("botHighest.comparePositionTo(targetHighest) > 0"), "Role nickname templates must preserve the original display name and enforce Discord's actual nickname hierarchy, including owner/equal/higher-role blocks.");
assert.ok(!dashboardInput.includes("time:") && !dashboardInput.includes("idle:") && !dashboardInput.includes("max: 11") && !dashboardInput.includes('errors: ["time"]'), "All Discord text editors must wait without a time, inactivity, or fixed message-count cap.");
assert.ok(community.includes("font,updatedAt:Date.now()") || community.includes("font, updatedAt: Date.now()"), "Role nickname font selections must be persisted per role.");
assert.ok(community.includes("skippedOwner") && community.includes("skippedUnsupportedEmoji") && community.includes("roleNicknameSyncNotice"), "Role nickname synchronization must report owner, hierarchy and unsupported custom-emoji skips separately.");
assert.ok(community.includes("inspectRoleNicknameTemplate(template)") && community.includes("roleNicknameTemplateError(templateCheck.reason)"), "Role nickname formats must be validated before saving or applying.");
assert.ok(nicknameTemplateSource.includes("CUSTOM_EMOJI_MARKUP") && nicknameTemplateSource.includes("CUSTOM_EMOJI_CDN") && nicknameTemplateSource.includes("Discord no representa emojis personalizados"), "Role nickname templates must reject custom emoji markup and Discord CDN links with a clear explanation.");
assert.ok(nicknameTemplateSource.includes("resolveRoleNicknameBaseName") && nicknameTemplateSource.includes("separateGuildDisplayName") && nicknameTemplateSource.includes('baseNameType === "guild"') && nicknameTemplateSource.includes("accountName"), "The {user} placeholder must prefer the current guild nickname/display name over the global account name.");
assert.ok(community.includes("handleRoleNicknameUserUpdate") && community.includes("userOverride: newUser") && index.includes("Events.UserUpdate"), "Global Discord username/display-name changes must refresh role nickname templates automatically.");
assert.ok(community.includes("nicknameChanged") && community.includes("displayNameChanged") && community.includes("pendingRoleNicknameWrites"), "Guild nickname/display-name changes must refresh {user} without treating Bixie-applied writes as manual edits.");
assert.ok(community.includes("expectedNickname") && community.includes("beginPendingRoleNicknameWrite(nicknameWriteKey, nickname)") && community.includes("preferDisplayName: guildDisplayNameChanged") && community.includes("accountNameChanged"), "Role nickname formatting must preserve the expected bot-write echo and refresh on guild-scoped display-name edits.");
assert.ok(index.includes("Error actualizando herramientas del servidor") && index.includes("Error actualizando roles y formato de apodo"), "Role nickname updates must not be skipped when server-tool refresh fails.");

assert.ok(!moderation.includes('.setName("automod")') && !moderation.includes('setName("automod").setDescription'), "AutoMod must be opened through /security, not a standalone duplicate root.");
assert.ok(!multiServer.includes('.setName("configure")'), "The former /configure category shortcut must not be registered.");
assert.ok(multiServer.includes('.setName("panel").setDescription("Abre la categoría Roles del dashboard.")'), "The Roles category keeps its /roles panel entry.");
const dashboardGroupsStart = community.indexOf("  const groups = {", community.indexOf("function dashboardRowsBase"));
const dashboardGroupsEnd = community.indexOf('\n  };\n  if (["commands","commands2","commands3"].includes(category)', dashboardGroupsStart);
assert.ok(dashboardGroupsStart >= 0 && dashboardGroupsEnd > dashboardGroupsStart, "Dashboard command groups must be detectable.");
const dashboardGroups = community.slice(dashboardGroupsStart, dashboardGroupsEnd);
for (const shortcut of ["apply","alliances","security-config","verification","tag-role","interactionrole","automod","counter","counting","automation","economy-dashboard","prefix","set"]) {
  assert.ok(!dashboardGroups.includes('["'+shortcut+'",'), "Dashboard command menus must not show retired /" + shortcut + ".");
}
assert.ok(dashboardGroups.includes('["autoreact","Autorreacciones"]') && !dashboardGroups.includes('["autoreact","/autoreact"]'), "Autoreactions remains an internal tools panel, not a registered Slash command.");
for (const category of ["community","security","roles","experience","tickets","server","tools","economy"]) {
  assert.ok(dashboardGroups.includes('["'+category+'",'), "Dashboard command menus must show /" + category + " as a category entry.");
}
assert.ok(index.includes("isDashboardEntryCommand(interaction)"), "Dashboard panel shortcuts must be routed before feature action handlers.");
assert.ok(!index.includes("!isDashboardEntryCommand(interaction) && interaction.commandName !== \"embed\""), "Per-server command toggles must also apply to standalone panel commands.");
assert.ok(community.includes("function findSlashOptionOrderIssues(commands)"), "Slash schemas must be validated before any Discord sync request.");
assert.ok(community.includes("missingStandaloneDefinitions"), "The startup sync must reject standalone entries without a Slash definition.");
assert.ok(community.includes("fitDashboardRows(dashboardRowsBase"), "All dashboard screens must pass through the Discord five-row limit normalizer.");
assert.ok(community.includes("const components=row?.components||[]"), "Dashboard row merging must safely handle the first row.");
assert.ok(community.includes('["commands","commands2","commands3"].includes(category)'), "The dashboard must expose three editable command catalog pages.");
assert.ok(community.includes('["commands","commands2","commands3","tools"].includes(category)'), "All command catalog pages must display usage counts.");
assert.ok(!community.includes('.setThumbnail("https://bixie.go.altare.global/assets/molly-avatar.webp")'), "Main dashboard must not add a decorative thumbnail.");
assert.ok(!moderation.includes('.setTitle("🛡️ Bixie · Centro de seguridad y moderación").setThumbnail('), "Security panels must not add decorative thumbnails.");
assert.ok(!multiServer.includes('.setThumbnail("https://bixie.go.altare.global/assets/molly-avatar.webp")'), "Multi-server panels must not add decorative thumbnails.");
assert.ok(!serverTools.includes('.setThumbnail("https://bixie.go.altare.global/assets/molly-space-background.webp")'), "Server tools panels must not use a background as a thumbnail.");
assert.ok(!engagement.includes('.setThumbnail("https://bixie.go.altare.global/assets/molly-companion.webp")'), "Community management panels must not add decorative thumbnails.");
assert.ok(!logic.includes('.setThumbnail("https://bixie.go.altare.global/assets/molly-banner.webp")'), "Interactive help must not add a banner thumbnail.");
assert.ok(!tickets.includes("setThumbnail(") && !tickets.includes("setImage("), "Ticket panels must not render thumbnails or banners.");
assert.ok(!tickets.includes('key:"image",label:"imagen"') && !tickets.includes("values.image"), "Ticket embed editor must not offer image configuration.");
const reportStart = moderation.indexOf("const reportCommand");
const reportEnd = moderation.indexOf("export const moderationSlashCommands", reportStart);
const reportDefinition = moderation.slice(reportStart, reportEnd);
assert.ok(reportDefinition.indexOf('.addStringOption(o=>o.setName("reason")') < reportDefinition.indexOf('.addUserOption(o=>o.setName("user")'), "Required /report reason option must precede optional user.");

assert.ok(index.includes('interaction.commandName === "embed"') && index.includes("openEmbedBuilderFromDashboard(interaction)"), "The /embed command must have a direct canonical dispatch.");

for (const category of ['"community"','"security"','"roles"','"xp"','"tickets"','"server"','"tools"','"economy"']) {
  assert.ok(community.includes(category), "Discord dashboard category must remain registered: " + category);
}
assert.ok(socialSection.includes('"avatar"') && fs.readFileSync("commands/sections/security.json", "utf8").includes('"report"'), "New standalone avatar and report commands must be retained in their section JSON files.");

assert.ok(!economy.includes("ECONOMY_ASSET_BASE") && !economy.includes("ECONOMY_ART") && !economy.includes("economyArtFor"), "Economy must not use the obsolete assets artwork section.");
assert.ok(!economy.includes('"/assets/') && !economy.includes("public/assets/"), "Economy embeds must not reference the legacy assets folder.");
assert.ok(!economy.includes(".setThumbnail(art.") && !economy.includes(".setImage(art."), "Economy embeds must remain independent of legacy artwork files.");
assert.ok(!economy.includes("WORK_WORDS_BY_JOB") && !economy.includes("WORK_SEQUENCE_OPTIONS_BY_JOB"), "Work shifts must no longer use long word or memory-sequence puzzles.");
assert.ok(economy.includes('s.mode="quiz"') && economy.includes("Otra jornada… no viniste por amor al uniforme"), "Every work shift must use short A/B/C scenes from the employee's perspective.");
assert.ok(economy.includes("if(q.tip===true)s.tipEarned=true") && economy.includes("tipPay=s.tipEarned?Math.round(fixedPay*0.18):0"), "Correct tip-plan choices must grant an extra 18% of the fixed shift pay.");
assert.ok(economy.includes("tipsEarned") && economy.includes("¡Conseguiste una propina"), "The employee profile must accumulate and display earned tips.");
const bank = economy.match(/const jobChallenges=\{([\s\S]*?)\n\};/);
assert.ok(bank, "Job challenge bank must exist.");
const entries = [...bank[1].matchAll(/^ ([a-z][a-z0-9_]*):\[\n([\s\S]*?)^ \],?$/gm)];
const keys = entries.map(match => match[1]);
assert.equal(keys.length, 20, "The challenge bank must cover all current and legacy job IDs.");
assert.equal(keys.length, new Set(keys).size, "Job challenge bank must not contain duplicate object keys.");
for (const [, jobId, body] of entries) {
  const questions = [...body.matchAll(/\{question:"([^"]+)",options:\[([^\]]+)\],correct:(\d+)(?:,tip:(?:true|false))?\}/g)];
  assert.equal(questions.length, 3, jobId + " must have exactly three short shift questions.");
  for (const [, question, options, correct] of questions) {
    assert.ok(question.length <= 100, jobId + " question must stay short.");
    assert.equal(options.split('","').length, 3, jobId + " questions must offer exactly A, B and C.");
    assert.ok(Number(correct) >= 0 && Number(correct) < 3, jobId + " must have a valid correct option.");
  }
}
assert.ok(entries.filter(([, , body]) => body.includes("tip:true")).length >= 15, "Most service and trade jobs must include a distinct extra-tip plan.");
assert.ok(economy.includes('Math.random()<0.08') && economy.includes('1+Math.floor(Math.random()*3)') && economy.includes('awardRaceEssence(u.userId,essenceFound)'), "Successful jobs and activities must have a low 8% chance to grant 1–3 race essence.");
assert.ok(races.includes("export async function awardRaceEssence(userId,amount)") && races.includes("p.essence+=value"), "Economy rewards must safely add essence to the existing race profile.");
assert.ok(economy.includes("if([\"work\",\"mine\",\"fish\",\"gather\",\"archery\",\"crime\"].includes(s.type)"), "Essence drops must be limited to completed work and eligible activities.");
assert.ok(economy.includes("s.jobId=jobId"), "Work sessions must retain the job that created them.");
assert.ok(economy.includes("u.job.id!==s.jobId"), "Work sessions must be cancelled when the user's active job changes.");
assert.equal(statusConfig.version, 13, "The new status catalogue version must replace older persisted rotations.");
assert.equal(statusConfig.interval, 15000, "Presence rotation must run every 15 seconds.");
assert.equal(statusConfig.statuses.length, 1, "The file catalogue must contain only the /help custom bubble; streaming is added from BIXIE_STREAM_URL at runtime.");
assert.equal(statusConfig.statuses[0].type, "Custom", "The only configured status must be the custom /help bubble.");
assert.equal(statusConfig.statuses[0].text, "/help", "The custom bubble must direct users to /help.");
assert.ok(index.includes("activityType === ActivityType.Custom") && index.includes("type: ActivityType.Custom") && index.includes("state: text"), "Custom presence must send its visible text through the Discord state property.");
assert.ok(index.includes('Number(stored.version) >= 13'), "The DB loader must migrate old stored presence catalogues.");
assert.ok(index.includes("BIXIE_STREAM_URL") && index.includes('type: "Streaming"'), "The sole additional presence must be the configured streaming activity.");
assert.ok(index.includes("Math.min(3, statuses.length)"), "The streaming activity must be appended after the sole custom status.");

const verificationPage = fs.readFileSync("web/public/verify.html", "utf8");
assert.ok(community.includes("function makeVerificationCode(guildId)") && community.includes("activeCodes.has(code)"), "Active private CAPTCHA codes must be unique within each guild.");
assert.ok(community.includes("function sendTemporaryVerificationNotice") && community.includes("notice.delete().catch"), "Temporary CAPTCHA notices must be deleted automatically.");
const verificationSourceStart = community.indexOf("async function handleVerificationMessage(message)");
const verificationSourceEnd = community.indexOf("export async function handleVerificationInteraction(", verificationSourceStart);
const verificationSource = community.slice(verificationSourceStart, verificationSourceEnd);
assert.ok(verificationSourceStart >= 0 && verificationSourceEnd > verificationSourceStart, "CAPTCHA verification source range must be detectable.");
assert.ok(!verificationSource.includes("role.name") && !verificationSource.includes("Ya tienes el rol **"), "CAPTCHA success messages must not name or mention the granted role.");
assert.ok(verificationPage.includes("¡Verificación completada! Ya tienes acceso al servidor.") && !verificationPage.includes("result.roleName"), "Web verification must not reveal the granted role name.");
assert.ok(community.includes("await message.delete().catch(() => {});") && !community.includes('if (challenge.challengeStyle === "code" && !/^\\\\d{6}$/.test(submitted)) return;'), "All submitted answers must be removed before being evaluated, including malformed input.");

assert.ok(community.includes('const DEFAULT_INVITE_MESSAGE = "{member} entró al servidor gracias a la invitación de {inviter}. {inviter} ha invitado a {inviteCount} personas en total."'), "The legacy invite template must remain recognizable so existing default settings can be upgraded safely.");
assert.ok(community.includes("async function syncGuildInviteSnapshot") && community.includes("inviteTrackingInitialized") && community.includes("inviteCounts"), "Invite tracking must seed historical active-link uses and persist per-inviter totals.");
assert.ok(community.includes("maxUses: Math.max(0, Number(invite?.maxUses) || 0)") && community.includes("previousUses < Number(record.maxUses)") && community.includes("expiresAt: Date.now() + 15_000"), "Consumed one-use invites must retain enough metadata for short-lived attribution without double-counting.");
assert.ok(community.includes('client.on("inviteCreate"') && community.includes('client.on("inviteDelete"') && community.includes("guild.invites.fetch({ cache: false })"), "Invite tracking must maintain invite snapshots and detect use increments.");
assert.ok(community.includes("async function sendInviteJoinNotice") && community.includes("const allowedMentions = { parse: [], users: [member.id, attribution.inviterId] }") && community.includes("await channel.send({ embeds: [inviteEmbed], allowedMentions })") && community.includes("await channel.send({ content, allowedMentions })"), "Default invite notifications must use the branded embed, custom text must remain plain text, and mentions must stay limited to the joining member and inviter.");
assert.ok(community.includes('title: "Invitación utilizada"') && community.includes("Se registró una nueva entrada en **") && !community.includes("Démosle la bienvenida a <@"), "The default invitation notice must report invite usage rather than act as a welcome message.");
assert.ok(engagement.includes('.setName("invites")') && engagement.includes('.setName("status")') && !engagement.includes('.setName("panel")') && !engagement.includes('.setName("configure")'), "Invite statistics must remain direct while duplicate config subcommands are removed.");
assert.ok(community.includes('"invites":["') || community.includes('"invites",'), "The canonical community dashboard must retain invitation settings.");
assert.ok(community.includes('setCustomId("molly_dash_toggle:invites")') && community.includes("settings.invitesEnabled"), "Invite tracking must be explicitly enabled from its dashboard panel.");
assert.ok(community.includes("syncGuildInviteSnapshot(interaction.guild, { forJoin: false })"), "Enabling invite notifications must initialize historical counters before the first attributed join.");
assert.ok(logic.includes("{inviter}") && logic.includes("{inviteUrl}") && logic.includes("{inviteCount}") && logic.includes("Invitaciones"), "Both prefix and Slash placeholder help must document invite variables.");
assert.ok(helpPage.includes("Seguimiento de invitaciones") && helpPage.includes("{inviterInviteCount}"), "Public documentation must explain invite tracking and its placeholders.");

assert.ok(seasonal.includes('const kinds = ["whale", "school", "deep-ray", "dolphins", "turtle"]') && seasonal.includes("window.setTimeout(addRandomOceanEvent") && seasonal.includes("random(28_000, optimized ? 62_000 : 48_000)") && seasonalCss.includes(".molly-ocean-event") && seasonalCss.includes(".molly-ocean-event-dolphins") && seasonalCss.includes(".molly-ocean-event-turtle") && seasonalCss.includes("@keyframes bixie-ocean-event-drift"), "Random ocean events must preserve whale, fish school and deep-ray appearances while adding dolphins and sea turtles.");
assert.ok(seasonal.includes('item.classList.add("molly-underwater-fish")') && seasonalCss.includes('.molly-underwater-creature[data-direction="right"] svg{\n  transform:scaleX(-1)!important;') && seasonalCss.includes('.molly-underwater-creature[data-direction="left"] svg{\n  transform:scaleX(1)!important;') && seasonal.includes('leftToRight ? "1" : "-1"'), "Fish and events must face the direction in which they swim.");
const oceanSceneStart = seasonalCss.lastIndexOf("/* Bixie · mar abierto por franjas de profundidad");
const oceanSceneCss = seasonalCss.slice(oceanSceneStart);
assert.ok(oceanSceneStart >= 0 && oceanSceneCss.includes("position:absolute!important") && oceanSceneCss.includes("background-attachment:scroll,scroll,scroll,scroll!important") && oceanSceneCss.includes("body::before,body::after") && oceanSceneCss.includes("display:none!important") && !oceanSceneCss.includes("position:fixed") && !seasonalCss.includes("molly-observatory-background.svg") && oceanSceneCss.includes("#123a50 18%") && oceanSceneCss.includes("#010711 100%") && oceanSceneCss.includes("background-blend-mode:screen,screen,screen,normal") && oceanSceneCss.includes("z-index:0!important") && oceanSceneCss.includes("z-index:1!important"), "The ocean-only background must use document-bound depth bands and fauna layers; no observatory image or viewport-fixed scenery is allowed.");
assert.ok(seasonal.includes('kind === "fish" ? random(12, 30)') && seasonal.includes('kind === "surface-fish" ? random(5, 12)') && seasonal.includes('kind === "glow-fish" ? random(76, 92)') && seasonal.includes('kind === "ray" ? random(72, 90)') && seasonal.includes('addCreature("glow-fish"') && seasonal.includes("eventDepth") && seasonal.includes("event.dataset.depth") && seasonalCss.includes('.molly-underwater-fish[data-depth="abyss"]') && seasonalCss.includes('.molly-underwater-fish[data-depth="upper-water"]'), "Common fish must stay near the surface while bioluminescent fish remain in the abyss.");
assert.ok(!seasonal.includes("addMarineFlora") && !seasonal.includes("floraCounts") && !seasonalCss.includes(".molly-marine-flora") && !seasonalCss.includes("bixie-flora-"), "The public website must not generate or style marine plants.");
assert.ok(!/pointermove|mousemove|clientX|clientY/.test(seasonal) && !/pointermove|mousemove/.test(siteEffects), "The ocean background must not follow pointer movement.");
assert.ok(!siteEffects.includes("initMollyCompanion") && !siteEffects.includes("/assets/molly/idle-breathing.webp") && homePage.includes('<img class="bot-art bixie-main-portrait"') && seasonalCss.includes(".bixie-main-portrait") && seasonalCss.includes("@keyframes bixie-portrait-breathe") && seasonalCss.includes("translate3d(0,-3px,0)"), "The homepage must animate Bixie's own portrait subtly without loading Molly's sprite.");
assert.ok(seasonal.includes("emojiSegmenter") && seasonal.includes("bixie-theme-icon") && seasonal.includes("bixie-action-label") && seasonalCss.includes(".bixie-action-button") && !seasonalCss.includes(".molly-icon-action"), "Page emoji must become transparent themed SVG icons without hiding action labels.");
assert.ok(!/(?:font-size|letter-spacing)\s*:[^;}]*\b(?:reb|eb)\b/i.test(helpPage), "The help page must not contain malformed rem/em typography units.");
const publicHtmlPages = fs.readdirSync("web/public").filter(name => name.endsWith(".html"));
assert.ok(publicHtmlPages.length > 0 && publicHtmlPages.every(name => {
  const html = fs.readFileSync("web/public/" + name, "utf8");
  return html.includes("/seasonal.css?v=" + packageData.version) && html.includes("/seasonal.js?v=" + packageData.version);
}), "Every public HTML page must use the current shared styles and seasonal scripts rather than stale cached assets.");


assert.ok(community.includes("export async function createWebVerificationPanel") && community.includes("export async function deleteWebVerificationPanel") && community.includes('publishWebVerificationPanel(guild,verifierId="default",panelId="main")'), "Each CAPTCHA verifier must support multiple editable and publishable embeds.");
assert.ok(community.includes("molly_dash_captcha_panel_create:") && community.includes("molly_dash_captcha_panel_delete:") && community.includes("molly_dash_captcha_panel:"), "The Discord Security dashboard must select, create and delete CAPTCHA embeds.");
assert.ok(portal.includes("/verifiers/:verifierId/panels") && portal.includes("createWebVerificationPanel") && portal.includes("deleteWebVerificationPanel"), "The web API must create and delete CAPTCHA embeds within a verifier.");
assert.ok(dashboard.includes('id="captcha-panel-picker"') && dashboard.includes('id="captcha-panel-create"') && dashboard.includes('id="captcha-panel-delete"') && dashboard.includes("panelId:captchaPanelId"), "The web CAPTCHA editor must manage multiple embeds per verifier.");
assert.ok(community.includes("for(const panel of profile.panels)") && community.includes("publishWebVerificationPanel(guild, profile.verifierId, panel.id)"), "Publishing all active verifiers must include every configured CAPTCHA embed.");
assert.ok(dashboardInput.includes("const longInput = Number(maxLength) > 1900") && dashboardInput.includes("finalizar") && dashboardInput.includes("parts.join"), "Discord must collect embed text longer than a single message in multiple parts.");
assert.ok(community.includes("synchronizeRoleNicknameMembers") && community.includes("guild.members.fetch()") && community.includes("skippedHierarchy") && community.includes("applyRoleNicknameFormat(null, member, { force: true })"), "Role nickname rules must synchronize existing members, including manageable administrators, and report hierarchy-blocked members.");
assert.ok(community.includes("font,updatedAt:Date.now()"), "Role nickname font selections must be persisted per role.");
assert.ok(serverTools.includes('if(i.isChatInputCommand()&&i.commandName==="emoji")') && serverTools.includes("EMOJI_HELP_EMBED"), "The slash emoji command must show instructions when called without a value.");
assert.ok(embedStorageSource.includes("getDiscordEmbedTextLength") && embedStorageSource.includes("> 6000") && logic.includes("description: 4096") && logic.includes("footer: 2048"), "Embed editors must support the full Discord field limits and enforce the combined 6000-character budget.");
assert.ok(emojiLibrary.includes("fetchEmojiSource") && emojiLibrary.includes("guild.emojis.create") && emojiLibrary.includes("vaultGuildId: guild.id") && emojiLibrary.includes("seedDefaultEmojiLibrary") && !emojiLibrary.includes("client.application.emojis.create") && !emojiLibrary.includes("guild.stickers.create"), "Image URLs must bootstrap private server emojis, then persist guild and emoji IDs without creating app emojis or stickers.");
assert.ok(emojiLibrary.includes("EMOJI_LIBRARY_TARGET_ITEMS = 1000") && emojiLibrary.includes("EMOJI_LIBRARY_SOURCE_API") && emojiLibrary.includes("classifyEmojiCatalogItem") && emojiLibrary.includes("buildEmojiCatalogQueue") && emojiLibrary.includes("LEGACY_UNICODE_EMOJI_NAMES") && emojiLibrary.includes("CreateGuildExpressions"), "The private emoji bootstrap must import a diverse 1,000-item custom catalogue, filter NSFW entries and remove the previous Unicode seed.");
assert.ok(!emojiLibrary.includes('.setName("emojis")') && !emojiLibrary.includes('.setName("emoji-library")') && !emojiLibrary.includes('emojiLibrarySlashCommands') && !emojiLibrary.includes('handleEmojiLibrarySlash'), "The retired public and slash administration emoji-library commands must not be registered or routed.");
assert.ok(emojiLibrary.includes('handleEmojiLibraryPrefix') && emojiLibrary.includes('isEmojiLibraryDeveloper(message?.author?.id)') && emojiLibrary.includes('!== "start"'), "Only the new developer-only b;emoji start prefix entry point may control catalogue distribution.");
assert.ok(emojiLibrary.includes("getCatalogEmojiRemovalTargets") && emojiLibrary.includes("return getEmojiLibraryResetTargets(items)") && emojiLibrary.includes("purgeCatalogImportedEmojiLibrary") && emojiLibrary.includes("isBixieAuthoredCatalogEmoji"), "Startup must remove all tracked legacy imported emojis and verifiable untracked catalog emojis.");
assert.ok(serverTools.includes('label:"Eliminar emojis",value:"delete"') && serverTools.includes("bixie_emoji_delete_modal:") && !serverTools.includes('setName("emoji-delete")'), "The active /emoji manager must provide the integrated delete action instead of a standalone delete command.");
assert.ok(!index.includes("purgeCatalogImportedEmojiLibrary") && !index.includes("reconcileServerEmojiInventory") && !index.includes("initializeEmojiLibraryAutomatically(client)"), "Startup must not run legacy emoji cleanup, inventory recovery or the automatic emoji importer.");
assert.ok(logic.includes("buildEmbedFromTemplate") && economy.includes("buildEmbedFromTemplate") && logic.includes('getBixieSystemEmoji("help"') && economy.includes('getBixieSystemEmoji("shop"') && !logic.includes("getBixieSystemEmojiUrl") && !economy.includes("getBixieSystemEmojiUrl"), "Help and shop banners must use actual guild emoji tags through the shared user embed-template renderer.");
assert.ok(community.includes("resolveBixieEmojiText(rendered)") && community.includes("resolveBixieEmojiText(String(panel?.title") && community.includes("resolveBixieEmojiText(String(settings.trapEmbedTitle"), "Verification messages, CAPTCHA panels and Honeypot templates must resolve shared emoji tokens.");

assert.ok(community.includes("Bixie · Tu panel del servidor") && community.includes("sectionEmojiKeys") && !community.includes("Extended_Pictographic"), "Discord dashboard embeds must keep their friendly section emojis instead of stripping them.");
assert.ok(economy.includes("Tiendita de Bixie") && economy.includes("Artículos disponibles") && economy.includes("Compra con tus Bolts"), "The Discord shop must use its friendly category-aware embed presentation.");
assert.ok(tickets.includes("Tickets del servidor") && tickets.includes("Vamos a dejar los tickets a punto"), "The Discord ticket dashboard must present its settings in friendly Spanish.");
assert.ok(logic.includes("resolveBixieEmojiText(fill(config.author))") && logic.includes("resolveBixieEmojiText(fill(config.footer))") && logic.includes("Emojis compartidos"), "AFK embed fields and both placeholder guides must support and document shared emoji tokens.");
assert.ok(tickets.includes("resolveBixieEmojiText(applyTicketPlaceholders") && engagement.includes("resolveBixieEmojiText(fill(cfg.joinMessage") && engagement.includes("resolveBixieEmojiText(fill(cfg.leaveMessage"), "Ticket templates and invitation join/leave messages must resolve shared emoji tokens.");
assert.ok(communityAutomation.includes("resolveBixieEmojiText(rule.response"), "Automatic message responses must resolve shared emoji tokens.");


const babelTower = fs.readFileSync("babelTowerFeatures.js", "utf8");
const scheduledRoles = fs.readFileSync("scheduledRoleFeatures.js", "utf8");
assert.ok(!economy.includes('setName("house")') &&
  !economy.includes('i.commandName==="house"') &&
  !economy.includes("HOUSE_CATALOG") &&
  !economy.includes("getVirtualHouse") &&
  !economy.includes("updateVirtualHouse") &&
  !economy.includes("/house"),
  "The virtual housing commands and active economy implementation must be removed.");
assert.ok(economy.includes("RETIRED_HOUSING_ITEM_IDS") &&
  economy.includes("RETIRED_HOUSING_ITEM_IDS.has(id)") &&
  economy.includes("RETIRED_HOUSING_ITEM_IDS.has(val)"),
  "Old housing objects must remain in stored inventories but must not be sold from the shop or repurchased.");
assert.ok(!portal.includes("/api/houses/") && !portal.includes('"/house/:userId"') &&
  !portal.includes("getVirtualHouse") && !fs.existsSync("web/public/house.html"),
  "The old public house page and its API endpoints must be removed.");
assert.ok(babelTower.includes('const STORAGE_KEY = "babel-tower.json"') &&
  babelTower.includes("GLOBAL_COOLDOWN_MS = 60 * 60 * 1000") &&
  babelTower.includes("addBabelTowerBlock") &&
  babelTower.includes("subscribeBabelTowerUpdates") &&
  babelTower.includes("normalizeBabelBlockMessage") &&
  babelTower.includes("handleBabelTowerInteraction") &&
  !babelTower.includes("setDefaultMemberPermissions"),
  "The public Babel Tower must persist global blocks, share the hourly cooldown and remain available to every server member.");
const babelPage = fs.readFileSync("web/public/babel.html", "utf8");
const babelCss = fs.readFileSync("web/public/babel.css", "utf8");
const babelJs = fs.readFileSync("web/public/babel.js", "utf8");
assert.ok(portal.includes('app.get("/babel"') &&
  portal.includes('app.get("/api/babel/status"') &&
  portal.includes('app.get("/api/babel/events"') &&
  portal.includes('app.post("/api/babel/blocks"') &&
  portal.includes('requestedNext==="babel"?"/babel"') &&
  portal.includes('"/babel","/builder"].includes(savedNext)'),
  "The Babel web page must be public, use Discord OAuth and expose live status, events and protected block submission.");
assert.ok(babelPage.includes('id="tower-stack"') &&
  babelPage.includes('id="tower-height"') &&
  babelPage.includes('href="/auth/discord?next=babel"') &&
  babelCss.includes("@keyframes babel-block-land") &&
  babelCss.includes(".babel-world .tower-stack{") &&
  babelCss.includes("grid-template-columns:repeat(12,minmax(0,1fr))") &&
  babelCss.includes("grid-template-columns:repeat(10,minmax(0,1fr))") &&
  babelCss.includes("babel-masonry-place") &&
  babelJs.includes("buildBabelMasonryCourses") && babelJs.includes('row.className = "tower-course"') &&
  babelJs.includes('new EventSource("/api/babel/events")') &&
  babelJs.includes('"/api/babel/blocks"'),
  "The Babel page must render an animated tower, show its global height, and support signed-in web contributions with live updates.");
assert.ok(babelPage.includes('id="babel-world"') &&
  babelPage.includes('<aside class="contribute-panel" id="aportar"') &&
  !babelPage.includes("global-nav.js") &&
  babelPage.includes('data-animation="seasonal"') && babelPage.includes('data-particles="subtle"') &&
  !babelPage.includes("BIXIE") &&
  babelJs.includes('world.style.setProperty("--background-lift"') &&
  babelJs.includes("row.append(tile)") &&
  babelJs.includes("animateTowerShift") &&
  fs.existsSync("web/public/babelMasonry.js") &&
  fs.readFileSync("web/public/babelMasonry.js", "utf8").includes("buildBabelMasonryCourses"),
  "The Babel page must use its own ground-to-space atmosphere, running-bond masonry courses and a side contribution panel without the Bixie global navigation.");
assert.ok(babelJs.includes('article.setAttribute("role", "button")') &&
  babelJs.includes('article.addEventListener("click", () => openBlockCard(block, article))') &&
  babelJs.includes('article.addEventListener("keydown"') &&
  babelJs.includes('aria-modal="true"') &&
  babelJs.includes('id="babel-letter-author"') &&
  babelJs.includes('id="babel-letter-message"') &&
  babelCss.includes("@keyframes babel-letter-open") &&
  babelCss.includes(".babel-letter-overlay.is-open"),
  "Every Babel block must open an animated accessible letter showing its author and full message.");
assert.ok(scheduledRoles.includes('const STORAGE_KEY = "scheduled-roles.json"') &&
  scheduledRoles.includes("parseScheduledRoleDate") &&
  scheduledRoles.includes("isScheduledRoleDue") &&
  scheduledRoles.includes("initializeScheduledRoleStorage") &&
  scheduledRoles.includes("America/Bogota") &&
  scheduledRoles.includes("handleScheduledRoleSlash"),
  "Scheduled role assignments must support validated dates, automatic execution and Colombia's local timezone.");
assert.ok(index.includes("initializeBabelTowerStorage(readyClient)") &&
  index.includes("initializeScheduledRoleStorage(readyClient)") &&
  index.includes("handleBabelTowerSlash") &&
  index.includes("handleScheduledRoleSlash") &&
  index.includes("stopScheduledRoleEvents"),
  "Both new systems must be initialized, routed and stopped during graceful shutdown.");
assert.ok(helpPage.includes("Torre de Babel") &&
  helpPage.includes("/role-schedule add") &&
  helpPage.includes("DD-MM") &&
  helpPage.includes("YYYY-MM-DD"),
  "Public help must explain the Babel web page and scheduled role dates.");

assert.ok(babelCss.includes(".babel-world .tower-block{") &&
  babelCss.includes("min-width:48px") &&
  babelCss.includes(".babel-world .tower-block:before") &&
  babelCss.includes("display:none!important") &&
  babelJs.includes('class="babel-envelope-flap"') && babelCss.includes("@keyframes babel-envelope-flap") &&
  babelJs.includes("class=\"babel-envelope\"") &&
  babelCss.includes("@keyframes babel-letter-unfold"),
  "The Babel page must keep compact flat blocks, restore the animated letter envelope and remove decorative block streaks.");
assert.ok(babelTower.includes("sortBabelTowerBlocks(state.blocks, true, safeLimit)") &&
  babelTower.includes("sortBabelTowerBlocks(normalizedBlocks)"),
  "Legacy tower blocks must be normalized chronologically before being displayed.");
assert.ok(babelTower.includes("rebaseBabelNumberingState(state)") &&
  babelTower.includes("numberingVersion: BABEL_NUMBERING_VERSION") &&
  babelTower.includes("const totalBlocks = Math.max(highestBlock, Math.max(0, source.totalBlocks - 1))") &&
  babelTower.includes("const nextNumber = Math.max(highestBlock + 1, Math.max(1, source.nextNumber - 1))") &&
  babelJs.includes('marker.className = "block-index"') &&
  !babelJs.includes('content.className = "block-message"') &&
  babelJs.includes('letterOverlay.classList.add("is-flap-opening")') &&
  babelJs.includes('letterOverlay.classList.add("is-paper-visible")') &&
  babelCss.includes("@keyframes babel-envelope-arrive") &&
  babelCss.includes("@keyframes babel-envelope-flap") &&
  babelCss.includes("@keyframes babel-letter-unfold") &&
  babelJs.includes("function finishBlockCardClose()") &&
  babelJs.includes('event.animationName !== "babel-letter-fold"') &&
  babelCss.includes(".babel-letter-overlay.is-paper-visible .babel-envelope") &&
  babelCss.includes("@keyframes babel-envelope-disappear") &&
  babelCss.includes("@keyframes babel-letter-fold") &&
  babelPage.includes('property="og:image" content="https://thumb.wikimedia.org/wikipedia/commons/thumb/5/50/Pieter_Bruegel_the_Elder_-_The_Tower_of_Babel_%28Vienna%29_-_Google_Art_Project.jpg/960px-Pieter_Bruegel_the_Elder_-_The_Tower_of_Babel_%28Vienna%29_-_Google_Art_Project.jpg"') &&
  babelPage.includes('name="twitter:card" content="summary_large_image"') &&
  babelJs.includes("block.shape") && babelJs.includes("block.color") &&
  babelJs.includes("letterShapeInput?.value") &&
  babelJs.includes("letterColorInput?.value") &&
  babelPage.includes('id="block-shape"') && babelPage.includes('id="block-color"') &&
  babelTower.includes('setName("shape")') && babelTower.includes('setName("color")') &&
  portal.includes("shape: req.body?.shape") && portal.includes("color: req.body?.color") &&
  babelCss.includes(".letter-preview[data-shape=\"heart\"]") &&
  babelCss.includes("--letter-paper-color") &&
  fs.readFileSync("web/public/site-effects.js", "utf8").includes("bixie-dialog-arrive") &&
  fs.readFileSync("web/public/site-effects.js", "utf8").includes("new MutationObserver") &&
  babelPage.includes('site-effects.js?v=' + packageData.version),
  "Babel must migrate the sequence exactly once, give every legacy entry a white paper default, and let authors choose each new letter shape and color.");


const _bixie0470ChannelWizardCheck = fs.readFileSync("channelCreatorFeatures.js", "utf8");
const _bixie0470TicketWorkflowCheck = fs.readFileSync("ticketFeatures.js", "utf8");
const _bixie0470EmbedFooterCheck = fs.readFileSync("embedStorage.js", "utf8");
const _bixie0470LoadingFeedbackCheck = fs.readFileSync("bixiePresentation.js", "utf8");
assert.ok(
  community.includes('value:"create_channel"') &&
  index.includes('interaction.values?.[0] === "create_channel"') &&
  index.includes('["channel-creator", handleChannelCreatorInteraction]') &&
  _bixie0470ChannelWizardCheck.includes('setCustomId("bixie_channel_creator:visibility:"') &&
  _bixie0470ChannelWizardCheck.includes("channelCreatorPermissions") &&
  _bixie0470ChannelWizardCheck.includes("PermissionFlagsBits.ViewChannel") &&
  _bixie0470ChannelWizardCheck.includes('setPlaceholder("4 · Roles autorizados') &&
  _bixie0470ChannelWizardCheck.includes('setPlaceholder("5 · Miembros autorizados'),
  "The server dashboard must launch a complete public/private channel wizard with category, role and member permissions."
);
assert.ok(
  multiServer.includes('setName("confess")') &&
  multiServer.includes("async function publishConfession") &&
  multiServer.includes("molly_tools_confessions_channel") &&
  multiServer.includes("SUGGESTION_STATUS_LABELS") &&
  multiServer.includes("bixie_suggestion_status:") &&
  multiServer.includes("PROGRAMMER_IDS.includes(interaction.user.id)"),
  "Anonymous confessions and the professional, private suggestion tracking system must be routed and configurable."
);
assert.ok(
  _bixie0470TicketWorkflowCheck.includes("molly_ticket_add_member_select:") &&
  _bixie0470TicketWorkflowCheck.includes("molly_ticket_close_reason:") &&
  _bixie0470TicketWorkflowCheck.includes("record.closureReason") &&
  _bixie0470TicketWorkflowCheck.includes("record.participantIds") &&
  _bixie0470TicketWorkflowCheck.includes('setCustomId("molly_ticket_add_member:"+channelId)') &&
  index.includes("interaction.isUserSelectMenu()"),
  "Tickets must support authorized participants, a closure reason and access revocation/restoration."
);
assert.ok(
  serverTools.includes("findAvailableEmojiName") &&
  serverTools.includes("findExistingEmojiForContent(existing,item,inventoryState)") &&
  serverTools.includes("BIXIE_EMOJI_VERIFY_FAILED") &&
  serverTools.includes("Omitidos por existir o repetirse") &&
  emojiLibrarySource.includes("isEmojiCatalogNameMatch(emoji.name, candidate)") &&
  emojiLibrarySource.includes("hashes.has(contentHash)"),
  "Emoji creation must avoid known duplicate assets, reconcile existing catalog names and preserve the ten-server hash inventory."
);
assert.ok(
  _bixie0470LoadingFeedbackCheck.includes("clearObsoleteLoadingEmbed(payload)") &&
  _bixie0470EmbedFooterCheck.includes("resolvedFooter.match(/<(a?):[a-z0-9_]{2,32}:(\\d{17,20})>/i)") &&
  _bixie0470EmbedFooterCheck.includes("cdn.discordapp.com/emojis/"),
  "Final text replies must remove obsolete loading cards and custom footer emojis must become Discord footer icons."
);

assert.ok(
  community.includes('import { recordPageBuilderInvite } from "./pageBuilderFeatures.js";') &&
  community.includes("inviteAttribution.inviterBot === false") &&
  community.includes("recordPageBuilderInvite(member, inviteAttribution.inviterId, inviteAttribution.inviterBot)"),
  "El seguimiento de invitaciones del servidor oficial debe acreditar cuentas invitadas al creador web."
);
assert.ok(
  pageBuilder.includes("inviterBot !== false") &&
  pageBuilder.includes("member?.user?.bot") &&
  pageBuilder.includes("inviter === inviteeId") &&
  pageBuilder.includes("REQUIRED_INVITES = 10"),
  "El desbloqueo debe validar diez cuentas distintas y excluir bots y auto-invitaciones."
);
console.log("Feature regressions and custom Discord presence checks passed.");
