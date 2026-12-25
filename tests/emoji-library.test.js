import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeEmojiLibraryName, normalizeEmojiLibraryVaultIds, normalizeEmojiSourceUrl,
  detectEmojiFormat, isAnimatedEmojiFile, buildGuildEmojiTag, replaceBixieEmojiTokens,
  getEmojiLibraryEmojiLimits, EMOJI_LIBRARY_DEFAULT_VAULT_IDS, EMOJI_LIBRARY_CATEGORIES,
  EMOJI_LIBRARY_BABYFUR_CURATED_SOURCES,
  BIXIE_SYSTEM_EMOJI_FALLBACKS, EMOJI_LIBRARY_TARGET_VAULTS, EMOJI_LIBRARY_TARGET_ITEMS,
  classifyEmojiCatalogItem, normalizeEmojiCatalogName, buildEmojiCatalogQueue, splitEmojiCatalogByAnimation,
  isBlockedEmojiCatalogItem, filterEmojiLibraryItems,
  getEmojiLibraryGuildCounts, getEmojiLibraryEmojiCounts, getVerifiedEmojiLibraryGuildCounts,
  getEmojiLibraryDeveloperIds, isEmojiLibraryDeveloper, getEmojiLibraryResetTargets,
  EMOJI_LIBRARY_OPERATION_PACING_MS, isEmojiLibraryGuildComplete, EMOJI_LIBRARY_PER_GUILD_TARGET,
  EMOJI_LIBRARY_AUTO_REFRESH_VERSION, EMOJI_LIBRARY_ORPHAN_CLEANUP_VERSION,
  EMOJI_CATALOG_AUTOMATION_ENABLED, getEmojiLibraryAutoRefreshAction, getCatalogEmojiRemovalTargets, isEmojiCatalogNameMatch,
  isBixieAuthoredAnimatedEmoji, isBixieAuthoredCatalogEmoji, getBixieSystemEmojiItem
} from "../emojiLibrary.js";

function png(){const b=Buffer.alloc(24);Buffer.from([137,80,78,71,13,10,26,10]).copy(b);b.writeUInt32BE(72,16);b.writeUInt32BE(72,20);return b;}
function gif(n=1){const parts=[Buffer.from("GIF89a"),Buffer.from([72,0,72,0,0,0,0])];for(let i=0;i<n;i++)parts.push(Buffer.from([0x2c,0,0,0,0,1,0,1,0,0,0x02,0x01,0,0]));parts.push(Buffer.from([0x3b]));return Buffer.concat(parts);}
function animatedWebp(){return Buffer.concat([Buffer.from("RIFF"),Buffer.from([22,0,0,0]),Buffer.from("WEBPVP8X"),Buffer.from([10,0,0,0,2,0,0,0,0,0,0,0,0,0])]);}

test("system emoji resolver prefers uploaded Bixie emojis by name and semantic title",()=>{
 const items={
  verified_flower:{name:"verified_flower",category:"security",emojiTag:"<:verified_flower:1590000000000000001>",sourceTitle:"Verified Flower"},
  unverified_cross:{name:"unverified_cross",category:"security",emojiTag:"<:unverified_cross:1590000000000000002>",sourceTitle:"Unverified Cross"},
  coin_pouch:{name:"coin_pouch",category:"jobs",emojiTag:"<:coin_pouch:1590000000000000003>"},
  memes:{name:"memes",category:"memes",emojiTag:"<:memes:1590000000000000004>"}
 };
 assert.equal(getBixieSystemEmojiItem("verification",items),items.verified_flower);
 assert.equal(getBixieSystemEmojiItem("success",items),items.verified_flower);
 assert.equal(getBixieSystemEmojiItem("not_verified",items),items.unverified_cross);
 assert.equal(getBixieSystemEmojiItem("economy",items),items.coin_pouch);
});
test("system emoji resolver falls back to a matching uploaded category and keeps aliases",()=>{
 const items={
  jobs_first:{name:"maid_work",category:"jobs",emojiTag:"<:maid_work:1590000000000000010>"},
  security_first:{name:"shield_custom",category:"security",emojiTag:"<:shield_custom:1590000000000000011>"}
 };
 assert.equal(getBixieSystemEmojiItem("shop",items),items.jobs_first);
 assert.equal(getBixieSystemEmojiItem("help",items),items.security_first);
 assert.equal(getBixieSystemEmojiItem("unknown",items),null);
});
test("untracked catalog emojis are deleted only when the catalog name and creator both match",()=>{
 const botId="987654321098765432";
 assert.equal(isBixieAuthoredCatalogEmoji({id:"1",author:{id:botId}},botId,new Set(),true),true);
 assert.equal(isBixieAuthoredCatalogEmoji({id:"2",author:{id:"other"}},botId,new Set(),true),false);
 assert.equal(isBixieAuthoredCatalogEmoji({id:"3",author:{id:botId}},botId,new Set(["3"]),true),false);
 assert.equal(isBixieAuthoredCatalogEmoji({id:"4",author:{id:botId}},botId,new Set(),false),false);
});
test("only untracked animated emojis created by Bixie qualify as orphan GIFs",()=>{
 const botId="1590000000000000999";
 assert.equal(isBixieAuthoredAnimatedEmoji({id:"1",animated:true,author:{id:botId}},botId,new Set(),true),true);
 assert.equal(isBixieAuthoredAnimatedEmoji({id:"2",animated:false,author:{id:botId}},botId),false);
 assert.equal(isBixieAuthoredAnimatedEmoji({id:"3",animated:true,author:{id:"other"}},botId),false);
 assert.equal(isBixieAuthoredAnimatedEmoji({id:"4",animated:true,author:{id:botId}},botId,new Set(["4"]),true),false);
 assert.equal(isBixieAuthoredAnimatedEmoji({id:"5",animated:true,author:null},botId,new Set(),true),false);
});
test("orphan GIF cleanup matches deterministic catalogue names but not unrelated emojis",()=>{
 const candidate={title:"Cute Kitty",sourceId:"123456789012"};
 assert.equal(isEmojiCatalogNameMatch("cute_kitty",candidate),true);
 assert.equal(isEmojiCatalogNameMatch("cute_kitty_789012",candidate),true);
 assert.equal(isEmojiCatalogNameMatch("cute_kitty_789012_2",candidate),true);
 assert.equal(isEmojiCatalogNameMatch("unrelated_kitty",candidate),false);
 assert.equal(isEmojiCatalogNameMatch("cute_kitty_123456",candidate),false);
});
test("animated and static source assets use independent catalog queues",()=>{
 const input=[
  ...Array.from({length:250},(_,i)=>({id:String(i+1),title:"static_"+i,image:"https://cdn3.emoji.gg/emojis/"+i+".png"})),
  {id:"9001",title:"animated_one",image:"https://cdn3.emoji.gg/emojis/first.gif"},
  {id:"9002",title:"animated_two",image:"https://cdn3.emoji.gg/emojis/second.gif?size=96"},
  {id:"9003",title:"static_webp",image:"https://cdn3.emoji.gg/emojis/other.webp"},
  {id:"9004",title:"animated_webp",image:"https://cdn3.emoji.gg/emojis/animated.webp",animated:true}
 ];
 const queues=splitEmojiCatalogByAnimation(input);
 assert.equal(queues.static.length,251);
 assert.equal(queues.animated.length,3);
 assert.deepEqual(queues.animated.map(item=>item.id),["9001","9002","9004"]);
 assert.equal(queues.static[0].id,"1");
});
test("catalog import selects candidates from the matching animation queue",async()=>{
 const fs=await import("node:fs");
 const source=fs.readFileSync(new URL("../emojiLibrary.js",import.meta.url),"utf8");
 const seed=source.slice(source.indexOf("async function runEmojiCatalogSeed"),source.indexOf("export async function seedDefaultEmojiLibrary"));
 assert.match(seed,/const catalogByType = splitEmojiCatalogByAnimation\(catalog\)/);
 assert.match(seed,/const candidates = catalogByType\[type\]/);
 assert.doesNotMatch(seed,/let cursor = 0;[\s\S]{0,1500}const candidate = catalog\[cursor\+\+\]/);
 assert.match(seed,/Exploración de recursos/);
});
test("emoji names normalize to Discord's 2–32 character name format",()=>{
 assert.equal(normalizeEmojiLibraryName(" Café Dance! "),"cafe_dance");
 assert.equal(normalizeEmojiLibraryName("Soft__Smile"),"soft_smile");
 assert.throws(()=>normalizeEmojiLibraryName("x"),/2 y 32 caracteres/i);
 assert.throws(()=>normalizeEmojiLibraryName("a".repeat(33)),/2 y 32 caracteres/i);
});
test("the ten-server vault list includes Core5, deduplicates IDs and never exceeds ten",()=>{
 const extra="1590000000000000001";
 assert.equal(EMOJI_LIBRARY_DEFAULT_VAULT_IDS.length,EMOJI_LIBRARY_TARGET_VAULTS);
 assert.ok(EMOJI_LIBRARY_DEFAULT_VAULT_IDS.includes("1585378518903034068"));
 const ids=normalizeEmojiLibraryVaultIds([extra,extra,"invalid","123",...EMOJI_LIBRARY_DEFAULT_VAULT_IDS]);
 assert.equal(ids.length,EMOJI_LIBRARY_TARGET_VAULTS);assert.equal(new Set(ids).size,ids.length);
 assert.ok(EMOJI_LIBRARY_DEFAULT_VAULT_IDS.every(id=>ids.includes(id)));assert.ok(!ids.includes(extra));
});
test("source URLs must be HTTPS and are used only to create private server emojis",()=>{
 assert.equal(normalizeEmojiSourceUrl("https://cdn.example.com/smile.png").href,"https://cdn.example.com/smile.png");
 assert.throws(()=>normalizeEmojiSourceUrl("http://cdn.example.com/smile.png"),/HTTPS/i);
 assert.throws(()=>normalizeEmojiSourceUrl("https://user:pass@cdn.example.com/smile.png"),/HTTPS/i);
});
test("image format detection accepts PNG, JPEG, GIF and WebP signatures",()=>{
 assert.equal(detectEmojiFormat(png()),"png");assert.equal(detectEmojiFormat(Buffer.from([0xff,0xd8,0xff,0])),"jpg");
 assert.equal(detectEmojiFormat(gif()),"gif");assert.equal(detectEmojiFormat(Buffer.from("RIFF0000WEBPVP8 ")),"webp");
 assert.equal(detectEmojiFormat(Buffer.from([0,0,0,12,0x66,0x74,0x79,0x70,0x61,0x76,0x69,0x66])),null);
 assert.equal(detectEmojiFormat(Buffer.from("not-image")),null);
});
test("GIF files are never downgraded to static and animated WebP is detected from its feature flag",()=>{
 assert.equal(isAnimatedEmojiFile("gif",gif(1)),true);
 assert.equal(isAnimatedEmojiFile("gif",gif(2)),true);
 assert.equal(isAnimatedEmojiFile("png",png()),false);
 assert.equal(isAnimatedEmojiFile("webp",Buffer.from("RIFF0000WEBPVP8 ")),false);
 assert.equal(isAnimatedEmojiFile("webp",animatedWebp()),true);
});
test("guild emoji mentions use the stored guild emoji ID",()=>{
 const id="1590000000000000001";
 assert.equal(buildGuildEmojiTag("happy_face",id),"<:happy_face:1590000000000000001>");
 assert.equal(buildGuildEmojiTag("happy_face",id,true),"<a:happy_face:1590000000000000001>");
 assert.equal(buildGuildEmojiTag("happy_face","123"),"");
});
test("shared emoji tokens resolve to previously created guild emojis",()=>{
 const items={wave:{emojiTag:"<:wave:1590000000000000001>"}};
 assert.equal(replaceBixieEmojiTokens("Hola {emoji:WAVE} · {emoji:missing}",items),"Hola <:wave:1590000000000000001> · {emoji:missing}");
 assert.equal(replaceBixieEmojiTokens(null,items),"");
});
test("default emoji tokens resolve to semantic matches and keep Unicode fallbacks when needed",()=>{
 const items={
  verified_flower:{name:"verified_flower",category:"security",emojiTag:"<:verified_flower:1590000000000000020>",sourceTitle:"Verified Flower"},
  coin_pouch:{name:"coin_pouch",category:"jobs",emojiTag:"<:coin_pouch:1590000000000000021>"},
  memes:{name:"memes",category:"memes",emojiTag:"<:memes:1590000000000000022>"}
 };
 assert.equal(replaceBixieEmojiTokens("{emoji:verification} {emoji:economy} {emoji:loading} {emoji:missing}",items),
  "<:verified_flower:1590000000000000020> <:coin_pouch:1590000000000000021> <:memes:1590000000000000022> {emoji:missing}");
 assert.equal(replaceBixieEmojiTokens("{emoji:loading}",{}),"⏳");
});
test("emoji capacity is checked separately for static and animated resources",()=>{
 assert.deepEqual([0,1,2,3].map(getEmojiLibraryEmojiLimits),[
  {static:50,animated:50},{static:100,animated:100},{static:150,animated:150},{static:250,animated:250}
 ]);
});
test("the private catalogue has exactly the seven requested categories and one thousand slots",async()=>{
 assert.equal(EMOJI_LIBRARY_TARGET_ITEMS,1000);
 assert.deepEqual(EMOJI_LIBRARY_CATEGORIES.map(item=>item.value),["security","babyfur","jobs","character","memes","anime","gaming"]);
 assert.deepEqual(EMOJI_LIBRARY_PER_GUILD_TARGET,{static:50,animated:50});
 const source=(await import("node:fs")).readFileSync(new URL("../emojiLibrary.js",import.meta.url),"utf8");
 assert.match(source,/EMOJI_LIBRARY_CHARACTER_SOURCE = "https:\/\/cdn\.discordapp\.com\/emojis\/1585361690264998018\.webp/);
 assert.doesNotMatch(source,/TWEMOJI_BASE|EMOJI_LIBRARY_BOOTSTRAP_ITEMS/);
});
test("new v2 catalogue items remain eligible for the next catalogue replacement",async()=>{
 const fs=await import("node:fs");
 const source=fs.readFileSync(new URL("../emojiLibrary.js",import.meta.url),"utf8");
 assert.match(source,/source === "emoji\.gg" \|\| source === "bixie-curated" \|\| source === "bixie-emoji-v2"/);
});
test("Babyfur includes verified safe baby-animal sources in both image types",()=>{
 assert.equal(EMOJI_LIBRARY_BABYFUR_CURATED_SOURCES.length,7);
 const statics=EMOJI_LIBRARY_BABYFUR_CURATED_SOURCES.filter(item=>item.animated===false);
 const animated=EMOJI_LIBRARY_BABYFUR_CURATED_SOURCES.filter(item=>item.animated===true);
 assert.equal(statics.length,5);
 assert.equal(animated.length,2);
 for(const item of EMOJI_LIBRARY_BABYFUR_CURATED_SOURCES){
  assert.equal(item.category,"babyfur");
  assert.ok(item.image.startsWith("https://cdn3.emoji.gg/emojis/"));
  assert.equal(item.license,"Basic License");
  assert.ok(item.page.startsWith("https://emoji.gg/emoji/"));
 }
});

test("catalogue classification maps safe resources into the seven requested categories",()=>{
 assert.equal(classifyEmojiCatalogItem({title:"CuteKitty",category:15}),"memes");
 assert.equal(classifyEmojiCatalogItem({title:"Fox_Wag",category:17}),"memes");
 assert.equal(classifyEmojiCatalogItem({title:"Babyfur_Paw",category:17}),"babyfur");
 assert.equal(classifyEmojiCatalogItem({title:"Pikachu",category:10}),"gaming");
 assert.equal(classifyEmojiCatalogItem({title:"Cute_Eevee",category:4}),"gaming");
 assert.equal(classifyEmojiCatalogItem({title:"VerifiedShield",category:16}),"security");
 assert.equal(classifyEmojiCatalogItem({title:"Not_Verified_Cross",category:16}),"security");
 assert.equal(classifyEmojiCatalogItem({title:"Mod_Ban",category:14}),"security");
 assert.equal(classifyEmojiCatalogItem({title:"LockShield",category:16}),"security");
 assert.equal(classifyEmojiCatalogItem({title:"Honey_Pot",category:12}),"security");
 assert.equal(classifyEmojiCatalogItem({title:"CuteAnimeSakura",category:4}),"anime");
 assert.equal(classifyEmojiCatalogItem({title:"PixelFox",category:21}),"gaming");
 assert.equal(classifyEmojiCatalogItem({title:"Maid_Work",category:15}),"jobs");
 assert.equal(classifyEmojiCatalogItem({title:"Blacksmith",category:17}),"jobs");
 assert.equal(classifyEmojiCatalogItem({title:"AdultArt",category:9}),null);
 assert.equal(classifyEmojiCatalogItem({title:"NudeCat",category:15}),null);
 assert.equal(classifyEmojiCatalogItem({title:"tittyskittle",category:12}),null);
 assert.equal(classifyEmojiCatalogItem({title:"SwordEmoji",category:12}),null);
 assert.equal(classifyEmojiCatalogItem({title:"PunchEmoji",category:12}),null);
 assert.equal(classifyEmojiCatalogItem({title:"Violent_Sword",category:12}),null);
 assert.equal(isBlockedEmojiCatalogItem({name:"soft_babyfur_paw"}),false);
 assert.equal(isBlockedEmojiCatalogItem({name:"violent_sword"}),true);
 assert.equal(isBlockedEmojiCatalogItem({name:"adult_nude_emoji"}),true);
 const samples = [
  {category:"furry",animated:false},{category:"furry",animated:true},{category:"pokemon",animated:true}
 ];
 assert.equal(filterEmojiLibraryItems(samples,null,"animated").length,2);
 assert.equal(filterEmojiLibraryItems(samples,"furry","static").length,1);
});
test("every reserve server targets exactly fifty static and fifty animated emojis",()=>{
 assert.deepEqual(EMOJI_LIBRARY_PER_GUILD_TARGET,{static:50,animated:50});
 const idA="1590000000000000001",idB="1590000000000000002";
 const items=[
  ...Array.from({length:50},(_,i)=>({vaultGuildId:idA,name:"static_"+i,animated:false})),
  ...Array.from({length:50},(_,i)=>({vaultGuildId:idA,name:"animated_"+i,animated:true})),
  {vaultGuildId:idB,name:"other_static",animated:false}
 ];
 assert.deepEqual(getEmojiLibraryGuildCounts(items,idA),{static:50,animated:50,total:100});
 assert.deepEqual(getEmojiLibraryGuildCounts(items,idB),{static:1,animated:0,total:1});
 assert.equal(isEmojiLibraryGuildComplete(items,idA),true);
 assert.equal(isEmojiLibraryGuildComplete(items,idB),false);
});
test("manual emoji distribution runs ten independent server queues and verifies each server",async()=>{
 const fs=await import("node:fs"),source=fs.readFileSync(new URL("../emojiLibrary.js",import.meta.url),"utf8");
 const seed=source.slice(source.indexOf("async function runManualEmojiCatalogDistribution"),source.indexOf("export function startEmojiCatalogDistribution"));
 assert.match(seed,/Promise\.allSettled\(vaultPool\.map\(\(entry, index\) => processVault\(entry, index\)\)\)/);
 assert.match(seed,/awaitEmojiCreationWithoutBlockingOtherGuilds\(creation, guild, name\)/);
 assert.match(seed,/coreMatches = vaultPool\.filter/);
 assert.match(seed,/purgeCoreEmojiInventory\(client, coreGuild\)/);
 assert.match(seed,/EMOJI_LIBRARY_CHARACTER_SOURCE/);
 assert.match(seed,/EMOJI_LIBRARY_BABYFUR_CURATED_SOURCES/);
 assert.match(seed,/babyfurStaticCount < 1 \|\| babyfurAnimatedCount < 1/);
 assert.match(seed,/babyfurResults/);
 assert.match(seed,/No se borró ningún emoji/);
 assert.match(source,/EMOJI_LIBRARY_SLOW_REQUEST_THRESHOLD_MS = 12000/);
 assert.match(source,/Never abandon or retry an unresolved create request/);
 const index=fs.readFileSync(new URL("../index.js",import.meta.url),"utf8");
 assert.match(index,/handleEmojiLibraryPrefix\(client, message, commandName, args\)/);
 const handler=source.slice(source.indexOf("export async function handleEmojiLibraryPrefix"),source.indexOf("export async function seedDefaultEmojiLibrary"));
 assert.match(handler,/isEmojiLibraryDeveloper\(message\?\.author\?\.id\)/);
 assert.match(handler,/String\(words\[0\] \|\| ""\)\.toLowerCase\(\) !== "start"/);
});
test("catalogue names and source assets are deduplicated across styles",()=>{
 const used=new Set();
 const first=normalizeEmojiCatalogName("cute kitty","123456",used);
 const second=normalizeEmojiCatalogName("cute kitty","654321",used);
 assert.notEqual(first,second);
 const queue=buildEmojiCatalogQueue([
  {id:1,title:"cat_heart",image:"https://cdn3.emoji.gg/emojis/a.png",category:15,faves:2},
  {id:2,title:"security_shield",image:"https://cdn3.emoji.gg/emojis/b.png",category:16,faves:1},
  {id:3,title:"adult",image:"https://cdn3.emoji.gg/emojis/c.png",category:9},
  {id:1,title:"duplicate",image:"https://cdn3.emoji.gg/emojis/d.png",category:15}
 ]);
 assert.equal(queue.length,2);
 assert.deepEqual(queue.map(item=>item.category).sort(),["memes","security"]);
});
test("emoji gallery code creates guild emojis and uses the user's saved embed-template engine",async()=>{
 const fs=await import("node:fs"),source=fs.readFileSync(new URL("../emojiLibrary.js",import.meta.url),"utf8");
 assert.match(source,/guild\.emojis\.create/);assert.match(source,/toDiscordEmojiImageData\(asset\.bytes\)/);assert.match(source,/vaultGuildId:\s*guild\.id/);
 assert.match(source,/saveEmbedTemplate\(guild\.id,\s*templateName,\s*initialDraft\)/);
 assert.match(source,/buildEmbedFromTemplate\(draft,\s*resolveBixieEmojiText\)/);
 assert.doesNotMatch(source,/client\.application\.emojis\.create/);assert.doesNotMatch(source,/guild\.stickers\.create/);
});

test("live Discord inventory takes precedence over a stale emoji cache",()=>{
 const guild={premiumTier:0,emojis:{cache:new Map([["old",{id:"old",animated:false}]])}};
 const fresh=new Map([
  ["one",{id:"one",animated:false}],
  ["two",{id:"two",animated:true}],
  ["three",{id:"three",animated:true}]
 ]);
 assert.deepEqual(getEmojiLibraryEmojiCounts(guild,fresh),{static:1,animated:2,total:3});
});
test("verified library counts use Discord IDs and the real animated flag",()=>{
 const guildId="1590000000000000001";
 const otherGuild="1590000000000000002";
 const items=[
  {vaultGuildId:guildId,emojiId:"static-one",animated:false},
  {vaultGuildId:guildId,emojiId:"animated-one",animated:false},
  {vaultGuildId:guildId,emojiId:"missing",animated:true},
  {vaultGuildId:otherGuild,emojiId:"other",animated:true}
 ];
 const discord=new Map([
  ["static-one",{id:"static-one",animated:false}],
  ["animated-one",{id:"animated-one",animated:true}],
  ["other",{id:"other",animated:true}]
 ]);
 assert.deepEqual(getVerifiedEmojiLibraryGuildCounts(items,guildId,discord),{static:1,animated:1,total:2});
});

test("verified programmers from developers.json can manage the emoji library",()=>{
 const developers=getEmojiLibraryDeveloperIds();
 assert.ok(developers.includes("1427297946151551148"));
 assert.ok(developers.includes("1508212371439751261"));
 assert.equal(isEmojiLibraryDeveloper("1427297946151551148"),true);
 assert.equal(isEmojiLibraryDeveloper("1508212371439751261"),true);
 assert.equal(isEmojiLibraryDeveloper("000000000000000000"),false);
});
test("emoji library reset targets only records tracked in configured vaults",()=>{
 const vaultA="1590000000000000001",vaultB="1590000000000000002";
 const emojiA="1590000000000000101",emojiB="1590000000000000102";
 const targets=getEmojiLibraryResetTargets({
  first:{name:"first",vaultGuildId:vaultA,emojiId:emojiA},
  duplicate:{name:"duplicate",vaultGuildId:vaultA,emojiId:emojiA},
  other:{name:"other",vaultGuildId:vaultB,emojiId:emojiB},
  invalid:{name:"invalid",vaultGuildId:"123",emojiId:"456"}
 });
 assert.equal(targets.length,2);
 assert.deepEqual(targets.find(item=>item.emojiId===emojiA),{vaultGuildId:vaultA,emojiId:emojiA,names:["first","duplicate"]});
 assert.deepEqual(targets.find(item=>item.emojiId===emojiB),{vaultGuildId:vaultB,emojiId:emojiB,names:["other"]});
});
test("catalog purge targets every emoji record from the legacy library regardless of source",()=>{
 const vault="1590000000000000001";
 const shared="1590000000000000101", catalog="1590000000000000102", manual="1590000000000000103";
 const targets=getCatalogEmojiRemovalTargets({
  imported:{name:"imported",source:"emoji.gg",vaultGuildId:vault,emojiId:catalog},
  sharedCatalog:{name:"shared_catalog",source:"emoji.gg",vaultGuildId:vault,emojiId:shared},
  manualShared:{name:"manual_shared",source:"manual",vaultGuildId:vault,emojiId:shared},
  manual:{name:"manual",source:"manual",vaultGuildId:vault,emojiId:manual},
  invalid:{name:"invalid",source:"emoji.gg",vaultGuildId:"123",emojiId:"456"}
 });
 assert.deepEqual(targets,[
  {vaultGuildId:vault,emojiId:catalog,names:["imported"]},
  {vaultGuildId:vault,emojiId:shared,names:["shared_catalog","manual_shared"]},
  {vaultGuildId:vault,emojiId:manual,names:["manual"]}
 ]);
 assert.equal(EMOJI_CATALOG_AUTOMATION_ENABLED,false);
});

test("legacy emoji library task commands are no longer exposed",async()=>{
 const fs=await import("node:fs"),source=fs.readFileSync(new URL("../emojiLibrary.js",import.meta.url),"utf8");
 assert.equal(EMOJI_LIBRARY_OPERATION_PACING_MS,100);
 assert.match(source,/export async function stopEmojiLibraryTask/);
 assert.match(source,/BIXIE_EMOJI_PAUSE/);
 assert.match(source,/reset-paused/);
 assert.doesNotMatch(source,/emojiLibrarySlashCommands|handleEmojiLibrarySlash/);
 assert.match(source,/handleEmojiLibraryPrefix/);
 assert.doesNotMatch(source,/setName\("(?:stop|resume|reset|status|sync|add|list|remove)"\)/);
 assert.doesNotMatch(source,/setName\("emoji-library"\)|setName\("emojis"\)/);
 assert.doesNotMatch(source,/waitForEmojiSeed\((?:250|350|850)\)/);
});

test("automatic animated-emoji cleanup verifies the creator and re-fetches Discord inventory",async()=>{
 const fs=await import("node:fs");
 const source=fs.readFileSync(new URL("../emojiLibrary.js",import.meta.url),"utf8");
 assert.match(source,/removeOrphanedManagedAnimatedEmojis/);
 assert.match(source,/emoji\.fetchAuthor\(\)/);
 const orphanCleanup=source.slice(source.indexOf("async function removeOrphanedManagedAnimatedEmojis"),source.indexOf("async function removeUnsafeCatalogItems"));
 assert.match(orphanCleanup,/isBixieAuthoredCatalogEmoji\(\{ id: emoji\.id, animated: emoji\.animated, author \}, client\.user\.id, trackedIds, catalogNameMatch\)/);
 assert.doesNotMatch(orphanCleanup,/emoji\.animated !== true/);
 assert.match(source,/isEmojiCatalogNameMatch\(emoji\.name, candidate\)/);
 assert.match(source,/const verifiedInventory = await guild\.emojis\.fetch\(\)/);
 assert.match(source,/orphanedAnimatedCleanupVersion = CLEANUP_VERSION/);
 assert.match(source,/fetchEmojiCommunityCatalog\(\)/);
 assert.match(source,/orphanCleanupNeeded/);
 assert.match(source,/removeOrphanedManagedAnimatedEmojis\(client, uniqueCandidates\)/);
 assert.doesNotMatch(source,/expectedHash === actualHash/);
});
test("catalogue preflight requires enough resources and all reserve servers before deleting old emojis",async()=>{
 const fs=await import("node:fs");
 const source=fs.readFileSync(new URL("../emojiLibrary.js",import.meta.url),"utf8");
 const seed=source.slice(source.indexOf("async function runEmojiCatalogSeed"),source.indexOf("export async function seedDefaultEmojiLibrary"));
 assert.ok(seed.indexOf("state.catalogCheckedAt = Date.now()") < seed.indexOf("refreshImportedCommunityCatalog(client)"));
 assert.ok(seed.indexOf("loadEmojiVaultPool(client)") < seed.indexOf("refreshImportedCommunityCatalog(client)"));
 assert.match(seed,/library\.vaultGuildIds\.length < EMOJI_LIBRARY_TARGET_VAULTS/);
 assert.match(seed,/sourceStatic < requiredPerType \|\| sourceAnimated < requiredPerType/);
 assert.match(seed,/const needed = Math\.max\(0, EMOJI_LIBRARY_PER_GUILD_TARGET\[type\] - managed\[type\]\)/);
 assert.match(seed,/Catálogo recibido y filtrado/);
});
test("a completed library must rerun when orphan animated GIF cleanup has not been verified",async()=>{
 const fs=await import("node:fs");
 const source=fs.readFileSync(new URL("../emojiLibrary.js",import.meta.url),"utf8");
 const seed=source.slice(source.indexOf("export async function seedDefaultEmojiLibrary"),source.indexOf("async function resetManagedEmojiLibrary"));
 assert.equal(EMOJI_LIBRARY_ORPHAN_CLEANUP_VERSION,3);
 assert.match(seed,/orphanCleanupVerified/);
 assert.match(seed,/library\.importState\.orphanedAnimatedCleanupCompleted === true/);
 assert.match(seed,/!force && orphanCleanupVerified/);
});
test("automatic emoji catalog automation is permanently disabled",()=>{
 assert.equal(EMOJI_LIBRARY_AUTO_REFRESH_VERSION,3);
 assert.equal(EMOJI_CATALOG_AUTOMATION_ENABLED,false);
 assert.equal(getEmojiLibraryAutoRefreshAction({}),"disabled");
 assert.equal(getEmojiLibraryAutoRefreshAction({autoRefreshVersion:3,importState:{status:"reset-paused"}}),"disabled");
 assert.equal(getEmojiLibraryAutoRefreshAction({autoRefreshVersion:3,importState:{status:"running"}}),"disabled");
 assert.equal(getEmojiLibraryAutoRefreshAction({autoRefreshVersion:3,importState:{status:"completed",completed:true}}),"disabled");
});

test("Discord startup removes catalog imports and no longer exposes catalog controls",async()=>{
 const fs=await import("node:fs");
 const index=fs.readFileSync(new URL("../index.js",import.meta.url),"utf8");
 const community=fs.readFileSync(new URL("../communityFeatures.js",import.meta.url),"utf8");
 const manualCreator=fs.readFileSync(new URL("../serverToolsFeatures.js",import.meta.url),"utf8");
 const toolsSection=JSON.parse(fs.readFileSync(new URL("../commands/sections/tools.json",import.meta.url),"utf8"));
 assert.doesNotMatch(index,/purgeCatalogImportedEmojiLibrary/);
 assert.doesNotMatch(index,/reconcileServerEmojiInventory/);
 assert.doesNotMatch(index,/inventario de emojis creados/);
 assert.doesNotMatch(index,/initializeEmojiLibraryAutomatically/);
 assert.match(index,/handleEmojiLibraryPrefix/);
 assert.doesNotMatch(index,/handleEmojiLibrarySlash/);
 assert.doesNotMatch(community,/emojiLibrarySlashCommands/);
 assert.ok(!toolsSection.commands.standalone.includes("emoji-library"));
 assert.ok(!toolsSection.commands.standalone.includes("emojis"));
 assert.match(manualCreator,/setName\("emoji"\)/);
 assert.match(manualCreator,/Plantilla de creación publicada/);
});

test("emoji DNS verification is bounded, cancellable, and visible in import status",async()=>{
 const fs=await import("node:fs");
 const source=fs.readFileSync(new URL("../emojiLibrary.js",import.meta.url),"utf8");
 assert.match(source,/import \{ Resolver \} from "node:dns\/promises"/);
 assert.match(source,/EMOJI_LIBRARY_DNS_TIMEOUT_MS = 7000/);
 assert.match(source,/Promise\.allSettled\(\[/);
 assert.match(source,/resolver\.cancel\(\)/);
 assert.match(source,/BIXIE_EMOJI_DNS_TIMEOUT/);
 assert.match(source,/error\?\.code === "BIXIE_EMOJI_PAUSE" \|\| error\?\.code === "BIXIE_EMOJI_DNS_TIMEOUT"/);
 assert.match(source,/progress\.stage \? " · Etapa: "/);
});

test("catalog import exposes Discord creation stages and records its first confirmed emoji",async()=>{
 const fs=await import("node:fs");
 const source=fs.readFileSync(new URL("../emojiLibrary.js",import.meta.url),"utf8");
 const create=source.slice(source.indexOf("async function createLibraryResource"),source.indexOf("async function removeResource"));
 const seed=source.slice(source.indexOf("async function runEmojiCatalogSeed"),source.indexOf("export async function seedDefaultEmojiLibrary"));
 assert.match(create,/options\.onStage\("Enviando solicitud de creación a Discord"\)/);
 assert.match(create,/options\.onStage\("Discord confirmó la creación"\)/);
 assert.match(seed,/onStage: updateCatalogStage/);
 assert.match(seed,/confirmedTotal === 1 \|\| confirmedTotal % 10 === 0/);
 assert.match(seed,/Emoji guardado y verificado en Discord/);
});


test("emoji vault seeding reconciles deterministic catalog names and duplicate suffixes before creating", async () => {
  const fs = await import("node:fs");
  const source = fs.readFileSync(new URL("../emojiLibrary.js", import.meta.url), "utf8");
  const seed = source.slice(source.indexOf("async function runEmojiCatalogSeed"), source.indexOf("export async function seedDefaultEmojiLibrary"));
  assert.match(seed, /isEmojiCatalogNameMatch\(emoji\.name, candidate\)/);
  assert.match(seed, /Boolean\(emoji\.animated\) === Boolean\(asset\.animated\)/);
  assert.match(seed, /existingEmoji: orphan/);
  assert.match(seed, /hashes\.has\(contentHash\)/);
});
