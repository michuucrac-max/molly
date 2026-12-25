import { EventEmitter } from "node:events";
import { attachDiscordRestDiagnostics } from "../discordRestDiagnostics.js";
import test from "node:test";
import fs from "node:fs";
import assert from "node:assert/strict";
import { toDiscordEmojiImageData } from "../emojiImageData.js";
import {
  normalizeDiscordEmojiUrl,
  detectEmojiFormat,
  cleanEmojiName,
  getEmojiSlotLimits,
  getEmojiSlotCounts,
  getEmojiSlotAvailability,
  formatEmojiSlotAvailability,
  isEmojiTransportFailure,
  planEmojiReplacementOrder,
  deleteEmojiTemplateMessages,
  renameGuildEmoji,
  parseEmojiEditTemplate,
  parseEmojiCreateTemplate,
  parseEmojiRemovalNames,
  resolveEmojiRemovalSelection,
  MAX_EMOJI_TEMPLATE_ITEMS,
  MAX_EMOJI_BYTES,
  prepareEmojiCreateEntries,
  orderEmojiCreateEntries,
  createEmojiWithInventory,
  createEmojiTemplateBatch,
  emojiContentHash,
  findAvailableEmojiName,
  formatEmojiOperationError,
  isEmojiTemplateFinalizeCommand,
  isEmojiTemplateCancelCommand,
  shouldCaptureServerToolsTemplateSession,
  isEmojiTemplateMessageWithinLimit,
  shouldAutoProcessEmojiTemplateMessage,
  MAX_EMOJI_TEMPLATE_MESSAGE_LENGTH,
  normalizeEmojiTemplateCommand
} from "../serverToolsFeatures.js";

const DIRECT = "https://cdn.discordapp.com/emojis/1499063655558287540.webp?size=60&animated=true";
const PROXY = "https://images-ext-1.discordapp.net/external/4FWFQutYRn6n-0eV26Dl71JpaHRjncguCCyRZz7Xnko/%3Fsize%3D60%26animated%3Dtrue/https/cdn.discordapp.com/emojis/1499063655558287540.webp?animated=true";
const PNG_BYTES = Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0x00]);
const GIF_BYTES = Buffer.from("GIF89a\x01\x00\x01\x00");


test("emoji upload data URIs preserve the real image MIME type instead of discord.js defaulting Buffers to JPEG", () => {
  assert.ok(toDiscordEmojiImageData(GIF_BYTES).startsWith("data:image/gif;base64,"));
  assert.ok(toDiscordEmojiImageData(PNG_BYTES).startsWith("data:image/png;base64,"));
  assert.ok(toDiscordEmojiImageData({bytes:Buffer.from([0xff,0xd8,0xff,0x00]),format:"jpg"}).startsWith("data:image/jpeg;base64,"));
  assert.throws(() => toDiscordEmojiImageData(Buffer.from("not an image")), /formato real/i);
  assert.throws(() => toDiscordEmojiImageData({bytes:GIF_BYTES,format:"png"}), /no coincide/i);
});

test("emoji deletion parses multiple names and Discord emoji mentions safely", () => {
  assert.deepEqual(parseEmojiRemovalNames("wave, fox paw <a:dance:1499063655558287540>"), ["wave","fox","paw","dance"]);
  assert.deepEqual(parseEmojiRemovalNames("FOX,fox;wave"), ["fox","wave"]);
  assert.throws(() => parseEmojiRemovalNames("x"), /entre 2 y 32 caracteres/i);
  assert.throws(() => parseEmojiRemovalNames(""), /uno o varios nombres/i);
  assert.throws(() => parseEmojiRemovalNames(Array.from({length:101},(_,i)=>"emoji_"+i).join(",")), /hasta 100 nombres/i);
});

test("emoji deletion is integrated into /emoji through a modal and confirmation control", async () => {
  const fs=await import("node:fs");
  const source=fs.readFileSync(new URL("../serverToolsFeatures.js",import.meta.url),"utf8");
  assert.match(source,/label:"Eliminar emojis",value:"delete"/);
  assert.match(source,/function emojiRemovalModal/);
  assert.match(source,/bixie_emoji_delete_modal:/);
  assert.match(source,/i\.showModal\(emojiRemovalModal/);
  assert.match(source,/bixie_emoji_delete:confirm:/);
  assert.match(source,/Confirmar eliminación/);
  assert.match(source,/i\.user\.id!==pending\.userId/);
  assert.match(source,/PermissionFlagsBits\.ManageGuildExpressions/);
  assert.doesNotMatch(source,/["']emoji-delete["']/);
});

test("emoji deletion selects by exact name, reports missing names and skips integration-managed emojis", () => {
  const inventory=new Map([
   ["1",{id:"1",name:"wave",managed:false}],
   ["2",{id:"2",name:"fox",managed:false}],
   ["3",{id:"3",name:"managed_role",managed:true}]
  ]);
  const selected=resolveEmojiRemovalSelection(inventory,["FOX","missing","managed_role"]);
  assert.deepEqual(selected.targets.map(item=>item.name),["fox"]);
  assert.deepEqual(selected.missing,["missing"]);
  assert.deepEqual(selected.managed,["managed_role"]);
  assert.equal(selected.total,3);
  const all=resolveEmojiRemovalSelection(inventory,[],true);
  assert.deepEqual(all.targets.map(item=>item.name),["wave","fox"]);
  assert.deepEqual(all.managed.map(item=>item.name),["managed_role"]);
});

test("Discord CDN emoji links are retained as canonical URLs", () => {
  assert.equal(normalizeDiscordEmojiUrl(DIRECT).href, DIRECT);
});

test("Discord images-ext proxy links are unwrapped to their original CDN URL", () => {
  assert.equal(normalizeDiscordEmojiUrl(PROXY).href, DIRECT);
});

test("emoji URL normalizer rejects arbitrary hosts and unsupported paths", () => {
  assert.throws(() => normalizeDiscordEmojiUrl("https://example.com/emojis/123.webp"), /solo se admiten/i);
  assert.throws(() => normalizeDiscordEmojiUrl("https://cdn.discordapp.com/attachments/123.webp"), /archivo directo/i);
});

test("emoji image signatures identify PNG, JPEG, GIF, WebP and AVIF", () => {
  assert.equal(detectEmojiFormat(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])), "png");
  assert.equal(detectEmojiFormat(Buffer.from([0xff,0xd8,0xff,0x00])), "jpg");
  assert.equal(detectEmojiFormat(Buffer.from("GIF89a")), "gif");
  assert.equal(detectEmojiFormat(Buffer.from("RIFF0000WEBP")), "webp");
  assert.equal(detectEmojiFormat(Buffer.from("0000ftypavif")), "avif");
  assert.equal(detectEmojiFormat(Buffer.from("not an image")), null);
});

test("emoji names are normalized and limited to Discord's 32-character field", () => {
  assert.equal(cleanEmojiName("Café Sunset"), "Cafe_Sunset");
  assert.equal(cleanEmojiName("!"), "bixie_emoji");
  assert.equal(cleanEmojiName("a".repeat(40)).length, 32);
  assert.equal(MAX_EMOJI_BYTES, 256 * 1024);
});

test("emoji slot limits are independent for normal and animated emojis", () => {
  assert.deepEqual(getEmojiSlotLimits({ premiumTier: 0, features: [] }), { static: 50, animated: 50, total: 100 });
  assert.deepEqual(getEmojiSlotLimits({ premiumTier: 1, features: [] }), { static: 100, animated: 100, total: 200 });
  assert.deepEqual(getEmojiSlotLimits({ premiumTier: 2, features: [] }), { static: 150, animated: 150, total: 300 });
  assert.deepEqual(getEmojiSlotLimits({ premiumTier: 3, features: [] }), { static: 250, animated: 250, total: 500 });
});

test("normal and animated emojis consume separate pools", () => {
  const guild = { premiumTier: 1, emojis: { cache: new Map([
    ["one", { animated: false }], ["two", { animated: false }], ["three", { animated: true }]
  ]) } };
  assert.deepEqual(getEmojiSlotCounts(guild), { static: 2, animated: 1, total: 3 });
  assert.deepEqual(getEmojiSlotAvailability(guild), {
    limits: { static: 100, animated: 100, total: 200 },
    counts: { static: 2, animated: 1, total: 3 },
    remaining: { static: 98, animated: 99, total: 197 }
  });
});

test("a server without boosts can use 50 normal and 50 animated emojis independently", () => {
  const cache = new Map();
  for (let index = 0; index < 50; index++) cache.set("s"+index,{animated:false});
  const normalFull={premiumTier:0,emojis:{cache}};
  assert.deepEqual(getEmojiSlotAvailability(normalFull).remaining,{static:0,animated:50,total:50});
  for (let index = 0; index < 50; index++) cache.set("a"+index,{animated:true});
  const bothFull={premiumTier:0,emojis:{cache}};
  assert.deepEqual(getEmojiSlotAvailability(bothFull).remaining,{static:0,animated:0,total:0});
});

test("emoji edit templates accept an ID, final name and optional replacement CDN URL", () => {
  assert.deepEqual(parseEmojiEditTemplate("EMOJI|1499063655558287540|nuevo_nombre|-"), [
    { id: "1499063655558287540", name: "nuevo_nombre", url: null }
  ]);
  assert.deepEqual(parseEmojiEditTemplate("EMOJI|1499063655558287540|nuevo_nombre|https://cdn.discordapp.com/emojis/1499063655558287540.png"), [
    { id: "1499063655558287540", name: "nuevo_nombre", url: "https://cdn.discordapp.com/emojis/1499063655558287540.png" }
  ]);
  assert.throws(() => parseEmojiEditTemplate("EMOJI|123|a| -"), /ID de emoji/i);
  assert.throws(() => parseEmojiEditTemplate("EMOJI|1499063655558287540|nombre"), /Formato incorrecto/i);
  assert.throws(() => parseEmojiEditTemplate("EMOJI|1499063655558287540|nombre|-\nEMOJI|1499063655558287540|otro|-"), /No repitas/i);
});


test("emoji creation templates accept multiple CDN image entries", () => {
  assert.deepEqual(parseEmojiCreateTemplate(
    "EMOJI|https://cdn.discordapp.com/emojis/1499063655558287540.png|one_emoji\nEMOJI|https://cdn.discordapp.com/emojis/1499063655558287541.gif|two_emoji"
  ), [
    { name: "one_emoji", url: "https://cdn.discordapp.com/emojis/1499063655558287540.png", attachmentIndex: null },
    { name: "two_emoji", url: "https://cdn.discordapp.com/emojis/1499063655558287541.gif", attachmentIndex: null }
  ]);
});

test("emoji creation templates map multiple uploaded images to names in order", () => {
  assert.deepEqual(parseEmojiCreateTemplate("EMOJI|first_name\nEMOJI|second_name", 2), [
    { name: "first_name", attachmentIndex: 0 },
    { name: "second_name", attachmentIndex: 1 }
  ]);
  assert.throws(() => parseEmojiCreateTemplate("EMOJI|first_name\nEMOJI|second_name", 1), /exactamente una imagen/i);
});

test("emoji edit templates allow batches above the former 25-item ceiling", () => {
  const lines = Array.from({ length: 30 }, (_, index) =>
    "EMOJI|" + String(1499063655558287540n + BigInt(index)) + "|emoji_" + index + "|-"
  ).join("\n");
  assert.equal(parseEmojiEditTemplate(lines).length, 30);
  assert.equal(MAX_EMOJI_TEMPLATE_ITEMS, 250);
});

test("emoji replacement can free a full normal slot for a normal replacement", () => {
  const oldEmoji = { id: "old", animated: false };
  const newFile = { animated: false, bytes: Buffer.from("new") };
  const plan = planEmojiReplacementOrder([{ emoji: oldEmoji, file: newFile }], { static: 0, animated: 50, total: 50 });
  assert.ok(plan);
  assert.equal(plan.ordered[0].deleteFirst, true);
  assert.deepEqual(plan.remaining, { static: 0, animated: 50, total: 50 });
});

test("a normal emoji cannot free an animated slot when switching animation type", () => {
  const oldEmoji = { id: "old", animated: false };
  const animatedFile = { animated: true, bytes: Buffer.from("gif") };
  assert.equal(planEmojiReplacementOrder([{ emoji: oldEmoji, file: animatedFile }], { static: 0, animated: 0, total: 0 }), null);
});

test("emoji replacement consumes only the destination category pool", () => {
  const items = [
    { id: "static-to-animated", emoji: { animated: false }, file: { animated: true } },
    { id: "animated-to-static", emoji: { animated: true }, file: { animated: false } }
  ];
  const plan = planEmojiReplacementOrder(items, { static: 1, animated: 1, total: 2 });
  assert.ok(plan);
  assert.deepEqual(plan.ordered.map(item => item.deleteFirst), [false, false]);
  assert.deepEqual(plan.remaining, { static: 0, animated: 0, total: 0 });
});


test("emoji template cleanup waits for all deletions, deduplicates messages and reports failures", async () => {
  const deleted = [];
  const first = { id: "message-1", delete: async () => { deleted.push("first"); } };
  const duplicate = { id: "message-1", delete: async () => { deleted.push("duplicate"); } };
  const blocked = { id: "message-2", delete: async () => { throw Object.assign(new Error("Missing Manage Messages"), { code: 50013 }); } };
  const result = await deleteEmojiTemplateMessages([first, duplicate, blocked]);
  assert.deepEqual(deleted, ["first"]);
  assert.equal(result.deleted, 1);
  assert.equal(result.failed.length, 1);
  assert.equal(result.failed[0].id, "message-2");
  assert.equal(result.failed[0].error.code, 50013);
});



test("emoji creation continues when inventory persistence fails before and after the Discord API call", async () => {
  const inventory = new Map();
  let createCalls = 0;
  let saveCalls = 0;
  const createdEmoji = {
    id: "1499063655558287001",
    name: "persist_test",
    animated: false,
    toString: () => "<:persist_test:1499063655558287001>"
  };
  const guild = {
    id: "1499063655558287002",
    premiumTier: 0,
    emojis: {
      cache: inventory,
      fetch: async () => inventory,
      create: async options => {
        createCalls++;
        assert.equal(options.name, "persist_test");
        assert.equal(options.attachment,toDiscordEmojiImageData(PNG_BYTES));
        inventory.set(createdEmoji.id, createdEmoji);
        return createdEmoji;
      }
    }
  };
  const result = await createEmojiWithInventory(
    guild,
    {
      name: "persist_test",
      url: "https://cdn.discordapp.com/emojis/1499063655558287003.png",
      bytes: PNG_BYTES,
      animated: false
    },
    "test",
    inventory,
    {
      save: async () => {
        saveCalls++;
        throw new Error("simulated storage outage");
      },
      log: { info() {}, error() {} }
    }
  );
  assert.equal(createCalls, 1, "Discord must still receive the create request");
  assert.equal(saveCalls, 1, "only the post-create inventory checkpoint is written");
  assert.equal(result.created, true);
  assert.equal(result.emoji.id, createdEmoji.id);
  assert.match(result.persistenceWarning, /simulated storage outage/i);
  assert.equal(inventory.has(createdEmoji.id), true);
});

test("emoji batch mode can defer inventory writes until its grouped checkpoint", async () => {
  const inventory = new Map();
  let createCalls = 0;
  let saveCalls = 0;
  const createdEmoji = {
    id: "1499063655558287011",
    name: "batch_fast",
    animated: false,
    toString: () => "<:batch_fast:1499063655558287011>"
  };
  const guild = {
    id: "1499063655558287012",
    premiumTier: 0,
    emojis: {
      cache: inventory,
      fetch: async () => inventory,
      create: async () => {
        createCalls++;
        inventory.set(createdEmoji.id, createdEmoji);
        return createdEmoji;
      }
    }
  };
  const result = await createEmojiWithInventory(
    guild,
    {
      name: "batch_fast",
      url: "https://cdn.discordapp.com/emojis/1499063655558287013.png",
      bytes: PNG_BYTES,
      animated: false
    },
    "test",
    inventory,
    { persist: false, save: async () => { saveCalls++; }, log: { info() {}, error() {} } }
  );
  assert.equal(createCalls, 1);
  assert.equal(saveCalls, 0, "the batch owner performs one grouped save after several create calls");
  assert.equal(result.created, true);
  assert.equal(inventory.has(createdEmoji.id), true);
});

test("emoji batch creation uses only direct Discord create requests and one in-memory inventory", async () => {
  const calls=[];
  const inventory=new Map();
  const guild={
    emojis:{
      async create(options){
        calls.push({name:options.name,reason:options.reason,attachment:options.attachment});
        const emoji={id:"direct-"+calls.length,name:options.name,animated:false,toString:()=>"<:"+options.name+":direct-"+calls.length+">",async delete(){throw new Error("No rollback expected");}};
        return emoji;
      }
    }
  };
  const created=await createEmojiTemplateBatch(guild,[
    {name:"normal_one",bytes:PNG_BYTES},
    {name:"normal_two",bytes:PNG_BYTES},
    {name:"animated_one",bytes:GIF_BYTES,animated:true}
  ],inventory,"test direct path");
  assert.deepEqual(calls.map(item=>item.name),["normal_one","normal_two","animated_one"]);
  assert.ok(calls[0].attachment.startsWith("data:image/png;base64,"));
  assert.ok(calls[1].attachment.startsWith("data:image/png;base64,"));
  assert.ok(calls[2].attachment.startsWith("data:image/gif;base64,"));
  assert.ok(calls.every(item=>item.reason==="test direct path"));
  assert.equal(created.length,3);
  assert.equal(inventory.size,3);
  assert.equal(inventory.has("direct-1"),true);
  assert.equal(inventory.has("direct-2"),true);
  assert.equal(inventory.has("direct-3"),true);
});

test("emoji direct creation reports aggregate timing metrics separately for normal and animated files", async () => {
  const inventory=new Map(),logs=[];
  const originalInfo=console.info;
  console.info=(message,details)=>logs.push({message,details});
  try{
    const created=await createEmojiTemplateBatch({
      emojis:{
        async create(options){
          const id="timed-"+options.name;
          const emoji={id,name:options.name,animated:options.name.startsWith("animated"),async delete(){}};
          return emoji;
        }
      }
    },[
      {name:"normal_one",bytes:PNG_BYTES,animated:false},
      {name:"animated_one",bytes:GIF_BYTES,animated:true},
      {name:"animated_two",bytes:GIF_BYTES,animated:true}
    ],inventory,"timing test");
    assert.equal(created.length,3);
  }finally{
    console.info=originalInfo;
  }
  const timing=logs.find(item=>String(item.message).includes("Tiempos de creación en Discord"));
  assert.ok(timing,"the direct creation path must emit one aggregate timing record");
  const metrics=JSON.parse(timing.details);
  assert.equal(metrics.outcome,"success");
  assert.equal(metrics.count,3);
  assert.equal(metrics.normal.count,1);
  assert.equal(metrics.animated.count,2);
});

test("emoji direct creation uses one request at a time and preserves input order", async () => {
  const inventory=new Map();
  let active=0,peak=0;
  const guild={
    emojis:{
      async create(options){
        active++;
        peak=Math.max(peak,active);
        try{
          await new Promise(resolve=>setTimeout(resolve,4));
          const emoji={id:"parallel-"+options.name,name:options.name,animated:true,async delete(){}};
          return emoji;
        }finally{active--;}
      }
    }
  };
  const entries=Array.from({length:6},(_,index)=>({name:"animated_"+index,bytes:GIF_BYTES,animated:true}));
  const created=await createEmojiTemplateBatch(guild,entries,inventory,"parallel test");
  assert.equal(peak,1,"emoji creation must not stack requests against Discord’s per-guild emoji route");
  assert.deepEqual(created.map(item=>item.name),entries.map(item=>item.name));
  assert.equal(inventory.size,entries.length);
});

test("emoji direct batch creation rolls back already-created emojis if Discord rejects a later item", async () => {
  const calls=[],deleted=[],inventory=new Map();
  const guild={
    emojis:{
      async create(options){
        calls.push(options.name);
        if(options.name==="second_emoji")await new Promise(resolve=>setTimeout(resolve,5));
        if(options.name==="third_emoji")throw Object.assign(new Error("Discord rejected third emoji"),{status:400,code:50035});
        const emoji={id:"rollback-"+options.name,name:options.name,async delete(){deleted.push(this.name);}};
        return emoji;
      }
    }
  };
  await assert.rejects(
    createEmojiTemplateBatch(guild,[
      {name:"first_emoji",bytes:PNG_BYTES},
      {name:"second_emoji",bytes:PNG_BYTES},
      {name:"third_emoji",bytes:PNG_BYTES}
    ],inventory,"rollback test"),
    error=>{
      assert.equal(error.createdBeforeFailure,2);
      assert.equal(error.rollbackFailures.length,0);
      return error.code===50035;
    }
  );
  assert.deepEqual(calls,["first_emoji","second_emoji","third_emoji"]);
  assert.deepEqual(deleted,["second_emoji","first_emoji"]);
  assert.equal(inventory.size,0);
});

test("emoji batches process all normal entries before animated entries while preserving order within each type", () => {
  const input = [
    { name: "animated_first", animated: true },
    { name: "normal_first", animated: false },
    { name: "animated_second", animated: true },
    { name: "normal_second", animated: false },
    { name: "normal_third", animated: false }
  ];
  const ordered = orderEmojiCreateEntries(input);
  assert.deepEqual(ordered.map(item => item.name), ["normal_first", "normal_second", "normal_third", "animated_first", "animated_second"]);
  assert.deepEqual(input.map(item => item.name), ["animated_first", "normal_first", "animated_second", "normal_second", "normal_third"], "the source list must not be mutated");
});

test("a full static emoji pool does not block animated entries in the same batch", async () => {
  const inventory = new Map();
  const blockedTypes = new Set(["static"]);
  let createCalls = 0;
  const guild = {
    id: "1499063655558287050",
    premiumTier: 0,
    emojis: {
      cache: inventory,
      create: async ({ name }) => {
        createCalls++;
        const emoji = { id: "1499063655558287051", name, animated: true, url: "https://cdn.discordapp.com/emojis/1499063655558287051.gif", toString: () => "<a:" + name + ":1499063655558287051>" };
        inventory.set(emoji.id, emoji);
        return emoji;
      }
    }
  };
  const staticItem = { name: "blocked_static", url: "https://cdn.discordapp.com/emojis/1499063655558287052.png", bytes: PNG_BYTES, animated: false };
  await assert.rejects(
    createEmojiWithInventory(guild, staticItem, "test", inventory, { persist: false, capacityBlockedTypes: blockedTypes }),
    error => error.code === "BIXIE_EMOJI_CAPACITY"
  );
  assert.equal(createCalls, 0, "the blocked type must not send another creation request");
  const animatedItem = { name: "still_animated", url: "https://cdn.discordapp.com/emojis/1499063655558287053.gif", bytes: GIF_BYTES, animated: true };
  const result = await createEmojiWithInventory(guild, animatedItem, "test", inventory, { persist: false, capacityBlockedTypes: blockedTypes, log: { info() {}, error() {} } });
  assert.equal(result.created, true);
  assert.equal(result.emoji.animated, true);
  assert.equal(createCalls, 1, "the unblocked animation type must continue creating emojis");
});

test("a timed-out Discord emoji creation is reconciled against the refreshed inventory", async () => {
  const inventory = new Map();
  const bytes = PNG_BYTES;
  const createdEmoji = {
    id: "1499063655558287021",
    name: "late_recovered",
    animated: false,
    url: "https://cdn.discordapp.com/emojis/1499063655558287021.png",
    toString: () => "<:late_recovered:1499063655558287021>"
  };
  let createCalls = 0;
  let fetchCalls = 0;
  const guild = {
    id: "1499063655558287022",
    premiumTier: 0,
    emojis: {
      cache: inventory,
      fetch: async () => {
        fetchCalls++;
        inventory.set(createdEmoji.id, createdEmoji);
        return inventory;
      },
      create: async () => {
        createCalls++;
        return new Promise(() => {});
      }
    }
  };
  const result = await createEmojiWithInventory(
    guild,
    {
      name: "late_recovered",
      url: createdEmoji.url,
      bytes,
      animated: false
    },
    "test",
    inventory,
    {
      persist: false,
      createTimeoutMs: 5,
      fetchUrl: async () => ({ bytes, animated: false, format: "png", url: createdEmoji.url }),
      log: { info() {}, warn() {}, error() {} }
    }
  );
  assert.equal(createCalls, 1, "the Discord create request must not be repeated during reconciliation");
  assert.equal(fetchCalls, 1, "the inventory must be refreshed after the request times out");
  assert.equal(result.created, false, "a resource confirmed in the refreshed inventory is reused");
  assert.equal(result.recoveredAfterTimeout, true);
  assert.equal(result.emoji.id, createdEmoji.id);
  assert.equal(inventory.has(createdEmoji.id), true);
});


test("an emoji create conflict reuses the matching emoji found in Discord", async () => {
  const inventory = new Map();
  const bytes = PNG_BYTES;
  const existingEmoji = {
    id: "1499063655558287031",
    name: "already_there",
    animated: false,
    url: "https://cdn.discordapp.com/emojis/1499063655558287031.png",
    toString: () => "<:already_there:1499063655558287031>"
  };
  let createCalls = 0;
  let fetchCalls = 0;
  const guild = {
    id: "1499063655558287032",
    premiumTier: 0,
    emojis: {
      cache: inventory,
      fetch: async () => {
        fetchCalls++;
        inventory.set(existingEmoji.id, existingEmoji);
        return inventory;
      },
      create: async () => {
        createCalls++;
        throw Object.assign(new Error("Emoji name already exists"), { code: 50035, status: 400 });
      }
    }
  };
  const result = await createEmojiWithInventory(
    guild,
    {
      name: "already_there",
      url: existingEmoji.url,
      bytes,
      animated: false
    },
    "test",
    inventory,
    {
      persist: false,
      fetchUrl: async () => ({ bytes, animated: false, format: "png", url: existingEmoji.url }),
      log: { info() {}, warn() {}, error() {} }
    }
  );
  assert.equal(createCalls, 1, "Bixie must not repeat the rejected create request");
  assert.equal(fetchCalls, 1, "Bixie must verify the current Discord inventory after a create conflict");
  assert.equal(result.created, false);
  assert.equal(result.emoji.id, existingEmoji.id);
});


test("emoji capacity checks use the freshly fetched inventory collection", () => {
  const cached = new Map();
  const fetched = new Map();
  for (let index = 0; index < 50; index++) fetched.set("normal-" + index, { animated: false });
  const guild = { premiumTier: 0, emojis: { cache: cached } };
  assert.deepEqual(getEmojiSlotAvailability(guild, fetched).remaining, {
    static: 0,
    animated: 50,
    total: 50
  });
});

test("Discord's normal and animated emoji slots are counted independently from the fresh inventory", () => {
  const staleCache = new Map(
    Array.from({ length: 50 }, (_, index) => ["stale-" + index, { animated: false }])
  );
  const liveInventory = new Map([
    ...Array.from({ length: 29 }, (_, index) => ["normal-" + index, { animated: false }]),
    ...Array.from({ length: 21 }, (_, index) => ["animated-" + index, { animated: true }])
  ]);
  const guild = {
    premiumTier: 0,
    emojis: { cache: staleCache }
  };
  const availability = getEmojiSlotAvailability(guild, liveInventory);
  assert.deepEqual(availability.counts, { static: 29, animated: 21, total: 50 });
  assert.deepEqual(availability.remaining, { static: 21, animated: 29, total: 50 });
  assert.match(formatEmojiSlotAvailability(availability), /Normales: \*\*29\/50\*\* usados \(21 libres\)/);
  assert.match(formatEmojiSlotAvailability(availability), /Animados: \*\*21\/50\*\* usados \(29 libres\)/);
  assert.match(formatEmojiSlotAvailability(availability), /Total: \*\*50\/100\*\* usados \(50 libres\)/);
});


test("emoji transport failures pause the rest of a batch while validation errors do not", () => {
  assert.equal(isEmojiTransportFailure(Object.assign(new Error("rate limited"), { status: 429 })), true);
  assert.equal(isEmojiTransportFailure(Object.assign(new Error("Discord unavailable"), { status: 503 })), true);
  assert.equal(isEmojiTransportFailure(Object.assign(new Error("fetch failed"), { code: "UND_ERR_CONNECT_TIMEOUT" })), true);
  assert.equal(isEmojiTransportFailure(Object.assign(new Error("Missing Permissions"), { code: 50013, status: 403 })), false);
  assert.equal(isEmojiTransportFailure(Object.assign(new Error("Invalid Form Body"), { code: 50035, status: 400 })), false);
});

test("emoji API failures include Discord error codes and HTTP status", () => {
  const detail = formatEmojiOperationError(Object.assign(new Error("Missing Permissions"), {
    code: 50013,
    status: 403
  }));
  assert.match(detail, /50013/);
  assert.match(detail, /403/);
});

test("emoji creation accepts about 20 CDN entries inside one Discord message", () => {
  const lines = Array.from({ length: 21 }, (_, index) => {
    const id = String(1499063655558287540n + BigInt(index));
    return "EMOJI|https://cdn.discordapp.com/emojis/" + id + ".png|normal_" + index;
  });
  const content = lines.join("\n");
  assert.ok(content.length <= MAX_EMOJI_TEMPLATE_MESSAGE_LENGTH);
  const entries = parseEmojiCreateTemplate(content);
  assert.equal(entries.length, 21);
  assert.equal(entries[0].name, "normal_0");
  assert.equal(entries[20].name, "normal_20");
});

test("emoji creation rejects content above Discord's single-message limit", () => {
  const message = { content: "x".repeat(MAX_EMOJI_TEMPLATE_MESSAGE_LENGTH + 1), attachments: { size: 0 } };
  assert.equal(isEmojiTemplateMessageWithinLimit(message), false);
  assert.throws(
    () => parseEmojiCreateTemplate(message.content),
    /único mensaje de Discord.*2000 caracteres/i
  );
  assert.equal(
    isEmojiTemplateMessageWithinLimit({ content: "x".repeat(MAX_EMOJI_TEMPLATE_MESSAGE_LENGTH) }),
    true
  );
});

test("emoji create sessions auto-process one data message and do not capture multiple messages", () => {
  const createSession = { mode: "add", processing: false };
  assert.equal(shouldAutoProcessEmojiTemplateMessage(createSession, { content: "EMOJI|https://cdn.discordapp.com/emojis/1.png|one", attachments: { size: 0 } }), true);
  assert.equal(shouldAutoProcessEmojiTemplateMessage(createSession, { content: "", attachments: { size: 2 } }), true);
  assert.equal(shouldAutoProcessEmojiTemplateMessage({ mode: "edit", processing: false }, { content: "EMOJI|x" }), false);
  assert.equal(shouldAutoProcessEmojiTemplateMessage({ mode: "add", processing: true }, { content: "EMOJI|x" }), false);
  assert.equal(shouldAutoProcessEmojiTemplateMessage(createSession, { content: " ", attachments: { size: 0 } }), false);
});

test("emoji batch preparation isolates bad links and keeps valid entries", async () => {
  const result = await prepareEmojiCreateEntries([
    { name: "valid_emoji", url: "https://cdn.discordapp.com/emojis/valid.png", attachmentIndex: null },
    { name: "broken_emoji", url: "https://cdn.discordapp.com/emojis/broken.png", attachmentIndex: null },
    { name: "another_valid", url: "https://cdn.discordapp.com/emojis/valid2.gif", attachmentIndex: null }
  ], [], {
    fetchUrl: async url => {
      if (url.endsWith("broken.png")) throw new Error("HTTP 404");
      return { bytes: Buffer.from(url.endsWith(".gif") ? "GIF89a" : "PNG"), format: url.endsWith(".gif") ? "gif" : "png", animated: url.endsWith(".gif"), url };
    }
  });
  assert.deepEqual(result.prepared.map(item => item.name), ["valid_emoji", "another_valid"]);
  assert.equal("contentHash" in result.prepared[0], false, "direct creation must not calculate the unused library hash");
  assert.equal(result.timings.normal.count, 1);
  assert.equal(result.timings.animated.count, 1);
  assert.deepEqual(result.failed, [{ name: "broken_emoji", error: "HTTP 404" }]);
});

test("emoji batch preparation limits downloads and reports progress", async () => {
  let active=0,maximum=0;const progress=[];
  const entries=Array.from({length:12},(_,index)=>({name:"emoji_"+index,url:"https://cdn.discordapp.com/emojis/"+index+".png",attachmentIndex:null}));
  const result=await prepareEmojiCreateEntries(entries,[],{
    concurrency:3,
    fetchUrl:async url=>{active++;maximum=Math.max(maximum,active);await new Promise(resolve=>setTimeout(resolve,2));active--;return {bytes:Buffer.from(url),format:"png",animated:false,url};},
    onProgress:value=>progress.push(value.completed)
  });
  assert.equal(result.prepared.length,12);assert.equal(result.failed.length,0);assert.equal(maximum,3);
  assert.deepEqual(progress,[1,2,3,4,5,6,7,8,9,10,11,12]);
  assert.equal(result.timings.normal.count,12);
  assert.equal(result.timings.animated.count,0);
  assert.ok(result.elapsedMs>=0);
});

test("emoji batch processing does not capture or block the user's other commands", () => {
  assert.equal(shouldCaptureServerToolsTemplateSession({ mode: "add", processing: false }), true);
  assert.equal(shouldCaptureServerToolsTemplateSession({ mode: "add" }), true);
  assert.equal(shouldCaptureServerToolsTemplateSession({ mode: "add", processing: true }), false);
  assert.equal(shouldCaptureServerToolsTemplateSession(null), false);
});

test("emoji template finalizer accepts several natural finish words and punctuation", () => {
  for (const value of ["finalizar", "¡Finalizar!", "terminar", "terminado", "ya terminé", "listo", "hecho", "enviar", "procesar lote", "done", "finish", "submit"]) {
    assert.equal(isEmojiTemplateFinalizeCommand(value), true, value);
  }
  for (const value of ["cancelar", "CANCEL", "salir", "stop", "abort"]) {
    assert.equal(isEmojiTemplateCancelCommand(value), true, value);
  }
  assert.equal(normalizeEmojiTemplateCommand("  ¡Ya terminé!  "), "ya termine");
  assert.equal(isEmojiTemplateFinalizeCommand("todavía estoy enviando"), false);
});

test("emoji renaming uses Discord's setName method and verifies the returned name", async () => {
  const calls = [];
  const emoji = {
    id: "1499063655558287540",
    name: "nombre_anterior",
    async setName(name, reason) {
      calls.push({ name, reason });
      return { id: this.id, name, toString: () => "<:nombre_nuevo:1499063655558287540>" };
    }
  };
  const result = await renameGuildEmoji(emoji, "nombre_nuevo");
  assert.equal(result.name, "nombre_nuevo");
  assert.deepEqual(calls, [{
    name: "nombre_nuevo",
    reason: "Renombrar emoji desde el gestor de Bixie"
  }]);
});

test("emoji renaming reports an API result that does not confirm the requested name", async () => {
  await assert.rejects(
    renameGuildEmoji({ setName: async () => ({ name: "nombre_anterior" }) }, "nombre_nuevo"),
    /Discord no confirmó el nuevo nombre/i
  );
});


test("Discord REST diagnostics report emoji HTTP responses and rate limits without logging raw payloads", () => {
  const rest = new EventEmitter();
  const logs = [];
  const logger = {
    info: (message, details) => logs.push({ level: "info", message, details }),
    warn: (message, details) => logs.push({ level: "warn", message, details })
  };
  let clock = 100;
  const detach = attachDiscordRestDiagnostics(rest, { logger, now: () => clock });

  rest.emit("response", { method: "POST", route: "/guilds/123/emojis" }, {
    status: 429,
    headers: { "retry-after": "0.5" },
    body: { secret: "must-not-be-logged" }
  });
  rest.emit("response", { method: "POST", route: "/guilds/123/emojis" }, {
    status: 429,
    headers: { "retry-after": "161" }
  });
  clock = 250;
  rest.emit("response", { method: "GET", route: "/guilds/123/channels" }, { status: 200 });
  rest.emit("rateLimited", {
    method: "POST",
    route: "/guilds/123/emojis",
    retryAfter: 1250,
    limit: 2,
    global: false,
    scope: "shared"
  });
  rest.emit("rateLimited", { global: true, retryAfter: 2000 });
  rest.emit("restDebug", [
    "[REST safe-hash:123] Encountered unexpected 429 rate limit",
    "  Global         : false",
    "  Method         : POST",
    "  URL            : https://discord.com/api/v10/guilds/123456789012345678/emojis?token=never-log-this",
    "  Bucket         : /guilds/:id/emojis",
    "  Major parameter: 123456789012345678",
    "  Hash           : safe-hash",
    "  Limit          : Infinity",
    "  Retry After    : 662ms",
    "  Sublimit       : 662ms",
    "  Scope          : shared"
  ].join("\n"));
  rest.emit("restDebug", "[REST safe-hash:123] Waiting 662ms for rate limit to pass");
  rest.emit("restDebug", "Rate limit queue retry request with hidden-token-value");

  assert.equal(logs.length, 7);
  assert.equal(logs[0].details.status, 429);
  assert.equal(logs[0].details.retryAfterMs, 500);
  assert.equal(logs[0].details.elapsedSinceDiagnosticsStartMs, 0);
  assert.equal(logs[1].details.status, 429);
  assert.equal(logs[1].details.retryAfterMs, 161000);
  assert.equal(logs[2].details.retryAfterMs, 1250);
  assert.equal(logs[3].details.global, true);
  assert.equal(logs[4].message, "[BIXIE][REST][429] Discord devolvió un límite inesperado; discord.js gestionará el reintento.");
  assert.deepEqual(logs[4].details, {
    global: false,
    method: "POST",
    route: "/guilds/:id/emojis",
    retryAfterMs: 662,
    sublimitTimeoutMs: 662,
    scope: "shared"
  });
  assert.equal(logs[5].message, "[BIXIE][REST][QUEUE] Solicitud esperando que se libere su límite de ruta.");
  assert.equal(logs[5].details.waitMs, 662);
  assert.equal(logs[6].details.category, "rate-limit");
  assert.equal(JSON.stringify(logs).includes("hidden-token-value"), false);
  assert.equal(JSON.stringify(logs).includes("must-not-be-logged"), false);
  assert.equal(JSON.stringify(logs).includes("never-log-this"), false);
  assert.equal(JSON.stringify(logs).includes("123456789012345678"), false);

  detach();
  const countAfterDetach = logs.length;
  rest.emit("response", { method: "POST", route: "/guilds/123/emojis" }, { status: 500 });
  assert.equal(logs.length, countAfterDetach, "detaching must remove every diagnostic listener");
});


test("emoji uploads use SHA-256 inventory keys and choose an available name when a name collides", () => {
  const inventory = new Map([
    ["1", { id: "1", name: "wave", animated: false }],
    ["2", { id: "2", name: "wave_2", animated: false }]
  ]);
  assert.equal(emojiContentHash(PNG_BYTES).length, 64);
  assert.equal(emojiContentHash(PNG_BYTES), emojiContentHash(Buffer.from(PNG_BYTES)));
  assert.equal(findAvailableEmojiName("wave", inventory), "wave_3");
  assert.equal(findAvailableEmojiName("fresh", inventory), "fresh");
  assert.equal(findAvailableEmojiName("wave", inventory, ["wave_3"]), "wave_4");
});

test("emoji template imports deduplicate by stored image hash and no longer abort on name collisions", async () => {
  const fs = await import("node:fs");
  const source = fs.readFileSync(new URL("../serverToolsFeatures.js", import.meta.url), "utf8");
  assert.match(source, /findExistingEmojiForContent\(existing,item,inventoryState\)/);
  assert.match(source, /alreadyPresent\.push/);
  assert.match(source, /saveEmojiInventoryRecord\(message\.guild\.id,item,emoji\)/);
  assert.match(source, /Omitidos por existir o repetirse/);
  assert.doesNotMatch(source, /Estos nombres ya existen en el servidor/);
});


test("an emoji that cannot be verified as an existing duplicate is never re-created under another name", () => {
  const source = fs.readFileSync(new URL("../serverToolsFeatures.js", import.meta.url), "utf8");
  assert.match(source, /BIXIE_EMOJI_VERIFY_FAILED/);
  assert.match(source, /No pude verificar un posible duplicado; no crearé otro emoji/);
});
