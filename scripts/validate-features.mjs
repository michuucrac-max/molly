import fs from "node:fs";
import assert from "node:assert/strict";

const index = fs.readFileSync("index.js", "utf8");
const economy = fs.readFileSync("economyFeatures.js", "utf8");
const community = fs.readFileSync("communityFeatures.js", "utf8");
const avatar = fs.readFileSync("avatarFeatures.js", "utf8");

assert.ok(index.includes("payload instanceof EmbedBuilder"), "Prefix wrapper must normalize EmbedBuilder replies before adding controls.");
assert.ok(index.includes("label.startsWith(action)"), "Prefix wrapper must recognize an existing Cerrar/Salir action and avoid duplicate exit buttons.");
assert.ok(index.includes("split(/\\s+/).filter(Boolean)"), "TTS prefix arguments must split on actual whitespace.");
assert.ok(!index.includes("split(/\\\\s+/)"), "TTS parser must not use a regex that matches a literal backslash-s.");
assert.ok(index.includes("handleAvatarPrefix(message, commandName, args)"), "Avatar prefix handler must be routed.");
assert.ok(index.includes('["avatar", handleAvatarCommand]'), "Avatar slash handler must be routed.");
assert.ok(community.includes('import { avatarSlashCommands } from "./avatarFeatures.js";'), "Avatar slash definitions must be imported for registration.");
assert.ok(community.includes("...avatarSlashCommands"), "Avatar slash command must be part of the published catalogue.");
assert.ok(community.includes('"profile","avatar","social"'), "Avatar must be retained as a standalone command.");
assert.ok(avatar.includes('.setName("avatar")') && avatar.includes("displayAvatarURL"), "Avatar command must expose Discord profile imagery.");
assert.ok(avatar.includes('.setName("user")'), "Avatar slash command must accept an optional target user.");
assert.ok(avatar.includes('["avatar", "pfp"]'), "Prefix avatar command must support its documented name and alias.");
assert.ok(!economy.includes("opendoodles.s3-us-west-1.amazonaws.com"), "Economy embeds must not rely on the third-party illustration host.");
for (const file of ["autumn.webp","spring.webp","summer.webp","winter.webp","molly-space-background.webp","molly-banner.webp"]) {
  assert.ok(fs.existsSync("public/assets/" + file), "Missing self-hosted economy artwork: " + file);
}
assert.ok(economy.includes("WORK_WORDS_BY_JOB"), "Work word puzzles must use vocabulary for the active job.");
assert.ok(economy.includes("WORK_SEQUENCE_OPTIONS_BY_CATEGORY"), "Work sequence puzzles must have category fallbacks.");
const sequenceBank = economy.match(/const WORK_SEQUENCE_OPTIONS_BY_JOB=\{([\s\S]*?)\n\};/);
assert.ok(sequenceBank, "Per-job sequence bank must exist.");
const sequenceKeys = [...sequenceBank[1].matchAll(/^\s*([a-z][a-z0-9_]*):\[/gm)].map(match => match[1]);
const wordsBank = economy.match(/const WORK_WORDS_BY_JOB=\{([\s\S]*?)\n\};/);
assert.ok(wordsBank, "Per-job word bank must exist.");
const wordKeys = [...wordsBank[1].matchAll(/^\s*([a-z][a-z0-9_]*):\[/gm)].map(match => match[1]);
const catalogBank = economy.match(/const JOB_CATALOG=\{([\s\S]*?)\n\};/);
assert.ok(catalogBank, "Job catalogue must exist.");
const jobKeys = [...catalogBank[1].matchAll(/^\s*([a-z][a-z0-9_]*):\{/gm)].map(match => match[1]);
assert.deepEqual(new Set(sequenceKeys), new Set(jobKeys), "Every current and legacy profession must have its own sequence set.");
assert.deepEqual(new Set(wordKeys), new Set(jobKeys), "Every current and legacy profession must have its own word set.");
const wordEntries = [...wordsBank[1].matchAll(/^\\s*[a-z][a-z0-9_]*:\\[([^\\]]+)\\]/gm)];
const workWords = wordEntries.flatMap(match => match[1].split(",").map(value => value.trim().replace(/^["']|["']$/g, "")));
assert.ok(workWords.length > 0, "Every profession must have playable word puzzles.");
assert.ok(workWords.every(word => word.length > 0 && [...word].length <= 5), "Work words must fit Discord's five-button row limit.");
assert.ok(economy.includes("s.jobId=jobId"), "Work sessions must retain the job that created them.");
assert.ok(economy.includes("u.job.id!==s.jobId"), "Work sessions must be cancelled when the user's active job changes.");
const bank = economy.match(/const jobChallenges=\{([\s\S]*?)\n \};/);
assert.ok(bank, "Job challenge bank must exist.");
const keys = [...bank[1].matchAll(/^\s*([a-z][a-z0-9_]*):\[/gm)].map(match => match[1]);
assert.equal(keys.length, new Set(keys).size, "Job challenge bank must not contain duplicate object keys.");
console.log("Avatar, prefix exits, TTS parsing, self-hosted artwork and job-specific work checks passed.");
