import { BIXIE_COLORS, buildBixieFooterPayload } from "./bixiePresentation.js";
// ─────────────────────────────────────────────────────────────
// MÓDULO · Economía global, tienda, trabajos y viviendas.
// ─────────────────────────────────────────────────────────────
import fs from "node:fs";
import path from "node:path";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, StringSelectMenuBuilder, SlashCommandBuilder, PermissionFlagsBits, ChannelSelectMenuBuilder, ChannelType } from "discord.js";
import { getRaceModifiers, awardRaceEssence } from "./raceFeatures.js";
import { collectDashboardFields } from "./dashboardInput.js";
import { getGuildPrefix } from "./prefixConfig.js";
import { buildEmbedFromTemplate } from "./embedStorage.js";
import { resolveBixieEmojiText, getBixieSystemEmoji } from "./emojiLibrary.js";
import { resolveBixieImageAsset } from "./discordImageAssets.js";

const STATE_PATH=path.resolve("./economy-state.json");
const ITEMS_PATH=path.resolve("./economy-items.json");
const CONFIG_PATH=path.resolve("./economy-config.json");
const sessions=new Map();
const defaults={guilds:{},globalUsers:{},globalMigrationVersion:1};
const defaultConfig={market:{enabled:true,chancePerCheck:0.002,durationMs:300000},cooldowns:{work:2400000,mine:300000,fish:300000,gather:600000,archery:300000,crime:1800000},attempts:3,eventChance:0.18};
const defaultItems={
 rusty_pickaxe:{name:"Pico gastado",emoji:"⛏️",price:180,sell:45,rarity:"Común",description:"Necesario para minar."},
 willow_rod:{name:"Caña de sauce",emoji:"🎣",price:220,sell:55,rarity:"Común",description:"Necesaria para pescar."},
 canvas_bag:{name:"Bolsa de explorador",emoji:"🎒",price:140,sell:35,rarity:"Común",description:"Necesaria para recolectar."},
 astral_bow:{name:"Arco de luz rúnica",emoji:"🏹",price:380,sell:95,rarity:"Poco común",description:"Un arco mágico para desafíos de dianas."},
 gold_ore:{name:"Mineral de oro",emoji:"🟡",price:0,sell:240,rarity:"Raro",description:"Una veta dorada de las cavernas."},
 crystal_shard:{name:"Fragmento de cristal",emoji:"💎",price:0,sell:195,rarity:"Poco común",description:"Un cristal de vetas luminosas."},
 ancient_gem:{name:"Gema ancestral",emoji:"🔮",price:0,sell:680,rarity:"Épico",description:"Una gema antigua de las profundidades."},
 target_medal:{name:"Medalla de diana",emoji:"🎯",price:0,sell:130,rarity:"Poco común",description:"Una medalla de los desafíos rúnicos."},
 rune_fragment:{name:"Fragmento rúnico",emoji:"🔹",price:0,sell:290,rarity:"Raro",description:"Un fragmento de las dianas encantadas."},
 bow_upgrade_kit:{name:"Kit de mejora de arco",emoji:"🧰",price:820,sell:160,rarity:"Raro",description:"Materiales para mejorar el arco rúnico."},
 focus_charm:{name:"Amuleto de concentración",emoji:"✨",price:300,sell:65,rarity:"Poco común",description:"Potencia los desafíos de dianas durante un rato."},
 lucky_charm:{name:"Amuleto de la suerte",emoji:"🍀",price:650,sell:180,rarity:"Raro",description:"Un talismán curioso."},
 moonstone:{name:"Piedra lunar",emoji:"🌙",price:0,sell:420,rarity:"Raro",description:"Una piedra luminosa."},
 copper_ore:{name:"Mineral de cobre",emoji:"🟠",price:0,sell:65,rarity:"Común",description:"Mineral recién extraído."},
 silver_ore:{name:"Mineral de plata",emoji:"🥈",price:0,sell:155,rarity:"Poco común",description:"Una veta de plata."},
 river_fish:{name:"Pez de río",emoji:"🐟",price:0,sell:75,rarity:"Común",description:"Una captura fresca."},
 golden_koi:{name:"Koi dorado",emoji:"🐠",price:0,sell:360,rarity:"Épico",description:"Una captura extraordinaria."},
 forest_herb:{name:"Hierba luminosa",emoji:"🌿",price:0,sell:90,rarity:"Poco común",description:"Crece en rincones apartados."},
 iron_ingot:{name:"Lingote de hierro",emoji:"🔩",price:0,sell:125,rarity:"Poco común",description:"Un lingote trabajado."},
 sealed_letter:{name:"Carta sellada",emoji:"✉️",price:0,sell:210,rarity:"Raro",description:"Una carta misteriosa."},
 starlight_relic:{name:"Reliquia estelar",emoji:"✨",price:0,sell:900,rarity:"Legendario",description:"Recompensa única de Bixie."},
 cracked_crown:{name:"Corona agrietada",emoji:"👑",price:0,sell:1250,rarity:"Legendario",description:"Un hallazgo extraordinario."},
 mystery_crate:{name:"Caja del bazar",emoji:"📦",price:480,sell:120,rarity:"Especial",description:"Una caja de contenido inesperado."},
 river_trout:{name:"Trucha arcoíris",emoji:"🐟",price:0,sell:125,rarity:"Poco común",description:"Una trucha ágil de aguas claras."},
 silver_salmon:{name:"Salmón plateado",emoji:"🐠",price:0,sell:210,rarity:"Raro",description:"Un pez brillante de corriente fría."},
 crystal_carp:{name:"Carpa cristalina",emoji:"🐡",price:0,sell:275,rarity:"Épico",description:"Sus escamas parecen hechas de cristal."},
 moon_jelly:{name:"Medusa lunar",emoji:"🪼",price:0,sell:390,rarity:"Épico",description:"Flota bajo el resplandor de la luna."},
 star_whale:{name:"Ballena estelar",emoji:"🐋",price:0,sell:780,rarity:"Legendario",description:"Una presencia majestuosa de las aguas profundas."},
 rod_upgrade_kit:{name:"Kit de mejora de caña",emoji:"🧰",price:850,sell:170,rarity:"Raro",description:"Materiales para reforzar tu caña de pescar."},
 pickaxe_upgrade_kit:{name:"Kit de mejora de pico",emoji:"🔧",price:780,sell:150,rarity:"Raro",description:"Materiales para reforzar tu pico."},
 bag_upgrade_kit:{name:"Kit de mejora de bolsa",emoji:"🎒",price:650,sell:130,rarity:"Raro",description:"Materiales para ampliar tu bolsa de explorador."},
 lucky_bait:{name:"Cebo brillante",emoji:"✨",price:260,sell:55,rarity:"Poco común",description:"Atrae peces poco comunes durante un rato."},
 glow_bait:{name:"Cebo lunar",emoji:"🌙",price:420,sell:90,rarity:"Raro",description:"Un cebo que ilumina las aguas profundas."},
 supply_crate:{name:"Caja de suministros",emoji:"🎁",price:0,sell:90,rarity:"Especial",description:"Una caja que puede aparecer durante tus actividades."},
 sakura_hairpin:{name:"Horquilla de sakura",emoji:"🌸",price:980,sell:240,rarity:"Raro",category:"cosmetics",description:"Un accesorio floral de edición especial."},
 starry_background:{name:"Fondo de cielo estrellado",emoji:"🌌",price:2400,sell:600,rarity:"Épico",category:"cosmetics",description:"Un fondo nocturno para una colección distinguida."},
 festival_bento:{name:"Bento del festival",emoji:"🍱",price:360,sell:90,rarity:"Poco común",category:"consumables",description:"Aumenta un 20% las recompensas en Bolts durante 30 minutos."},
 lucky_tea:{name:"Té de la fortuna",emoji:"🍵",price:520,sell:130,rarity:"Raro",category:"consumables",description:"Mejora temporalmente la posibilidad de encontrar objetos benditos."},
 expedition_pass:{name:"Pase de expedición",emoji:"🎟️",price:760,sell:180,rarity:"Raro",category:"consumables",description:"Reduce cinco minutos los enfriamientos activos."},
 silk_thread:{name:"Hilo de seda",emoji:"🧵",price:110,sell:55,rarity:"Común",category:"materials",description:"Un hilo fino utilizado para confeccionar accesorios."},
 starlight_shard:{name:"Esquirla estelar",emoji:"🌠",price:0,sell:175,rarity:"Raro",category:"materials",description:"Un fragmento luminoso que conserva energía celeste."},
 moon_dust:{name:"Polvo lunar",emoji:"🌙",price:140,sell:70,rarity:"Poco común",category:"materials",description:"Polvo brillante recogido durante las expediciones nocturnas."},
 enchanted_wood:{name:"Madera encantada",emoji:"🪵",price:130,sell:65,rarity:"Poco común",category:"materials",description:"Madera ligera con una tenue esencia mágica."},
 moon_lantern:{name:"Lámpara de mesa",emoji:"🏮",price:0,sell:620,rarity:"Épico",category:"collectibles",description:"Una lámpara artesanal para decorar tu espacio."},
 fox_mask:{name:"Máscara decorativa",emoji:"🎭",price:0,sell:850,rarity:"Épico",category:"collectibles",description:"Una máscara decorativa para tu colección."},
 lunar_profile_frame:{name:"Marco minimalista",emoji:"🖼️",price:0,sell:1100,rarity:"Legendario",category:"cosmetics",description:"Un marco de perfil de edición especial."},
 small_sofa:{name:"Sofá de dos plazas",emoji:"🛋️",price:1250,sell:260,rarity:"Poco común",category:"housing",description:"Un sofá cómodo para recibir visitas en tu casa virtual."},
 moon_lamp:{name:"Lámpara de pie",emoji:"🏮",price:840,sell:170,rarity:"Poco común",category:"housing",description:"Una lámpara suave que ilumina una esquina de la habitación."},
 star_window:{name:"Ventana panorámica",emoji:"🪟",price:1850,sell:370,rarity:"Raro",category:"housing",description:"Una ventana decorativa con vista a un cielo nocturno."},
 lunar_rug:{name:"Alfombra geométrica",emoji:"🧶",price:980,sell:190,rarity:"Poco común",category:"housing",description:"Una alfombra tejida con pequeños patrones celestes."},
 oak_bookshelf:{name:"Estantería de roble",emoji:"📚",price:1150,sell:230,rarity:"Poco común",category:"housing",description:"Una estantería para dar vida a tu rincón de lectura."},
 tiny_tea_table:{name:"Mesa de té",emoji:"🍵",price:760,sell:150,rarity:"Común",category:"housing",description:"Una mesa pequeña para compartir una tarde tranquila."},
 glass_planter:{name:"Maceta de interior",emoji:"🪴",price:1420,sell:280,rarity:"Raro",category:"housing",description:"Un pequeño jardín interior de hojas luminosas."},
 aurora_canvas:{name:"Cuadro decorativo",emoji:"🖼️",price:1600,sell:320,rarity:"Raro",category:"housing",description:"Una obra de pared con colores de aurora."},
 avatar_fox_ears:{name:"Diadema sencilla",emoji:"🎀",price:1250,sell:250,rarity:"Poco común",category:"avatar",description:"Un accesorio para el avatar de tu casa virtual."},
 avatar_star_crown:{name:"Gorra",emoji:"🧢",price:2400,sell:480,rarity:"Épico",category:"avatar",description:"Una corona pequeña para tu avatar personal."},
 avatar_lunar_cape:{name:"Chaqueta",emoji:"🧥",price:1950,sell:390,rarity:"Raro",category:"avatar",description:"Una capa virtual con reflejos plateados."},
 small_key:{name:"Llave pequeña",emoji:"🔑",price:0,sell:55,rarity:"Común",category:"materials",description:"Llave sencilla para abrir cajas cerradas."},
 security_key:{name:"Llave reforzada",emoji:"🗝️",price:0,sell:145,rarity:"Poco común",category:"materials",description:"Llave resistente para abrir maletines de seguridad."},
 locked_toolbox:{name:"Caja de herramientas cerrada",emoji:"🧰",price:0,sell:180,rarity:"Especial",category:"crates",description:"Necesita una llave pequeña para abrirse."},
 locked_case:{name:"Maletín de seguridad",emoji:"💼",price:0,sell:350,rarity:"Especial",category:"crates",description:"Necesita una llave reforzada para abrirse."}
};
function readLocal(file,fallback){try{return {...fallback,...JSON.parse(fs.readFileSync(file,"utf8"))};}catch{return structuredClone(fallback);}}
async function loadDocument(key,file,fallback){
 let value=null;
 if(isDatabaseReady()) value=await getStoredJson(key,null);
 if(value===null) value=readLocal(file,fallback);
 return {...structuredClone(fallback),...(value&&typeof value==="object"?value:{})};
}
function writeLocal(file,value){
 const tmp=file+".tmp";
 fs.writeFileSync(tmp,JSON.stringify(value,null,2));
 fs.renameSync(tmp,file);
}
let state=await loadDocument("economy-state.json",STATE_PATH,defaults);
let config=await loadDocument("economy-config.json",CONFIG_PATH,defaultConfig);
let items=await loadDocument("economy-items.json",ITEMS_PATH,defaultItems);
state.guilds ||= {};
state.globalUsers ||= {};
function mergeLegacyWallet(target, source) {
 target.coins=Math.max(Number(target.coins)||0,Number(source.coins)||0);
 target.inventory ||= {};
 for(const [id,stacks] of Object.entries(source.inventory||{})){
  target.inventory[id] ||= [];
  for(const stack of stacks||[]){
   const condition=stack.condition||"normal";
   const existing=target.inventory[id].find(x=>(x.condition||"normal")===condition);
   if(existing) existing.amount=Math.max(Number(existing.amount)||0,Number(stack.amount)||0);
   else target.inventory[id].push({...stack,condition,amount:Number(stack.amount)||0});
  }
 }
 target.cooldowns ||= {};
 for(const [key,value] of Object.entries(source.cooldowns||{}))target.cooldowns[key]=Math.max(Number(target.cooldowns[key])||0,Number(value)||0);
 target.dailyAt=Math.max(Number(target.dailyAt)||0,Number(source.dailyAt)||0);
 target.stats ||= {};
 for(const [key,value] of Object.entries(source.stats||{}))target.stats[key]=Math.max(Number(target.stats[key])||0,Number(value)||0);
}
// Reconcile legacy per-guild wallets on every startup. The merge uses max values,
 // never sums balances or inventory, so old snapshots cannot duplicate rewards.
let legacyWalletsChanged=false;
for(const data of Object.values(state.guilds||{})){
 for(const [uid,wallet] of Object.entries(data.users||{})){
  if(!state.globalUsers[uid]){
   state.globalUsers[uid]={coins:350,inventory:{},cooldowns:{},dailyAt:0,stats:{}};
   legacyWalletsChanged=true;
  }
  const before=JSON.stringify(state.globalUsers[uid]);
  mergeLegacyWallet(state.globalUsers[uid],wallet);
  if(JSON.stringify(state.globalUsers[uid])!==before)legacyWalletsChanged=true;
 }
}
state.globalMigrationVersion=1;
config.market={...defaultConfig.market,...(config.market||{})};
config.cooldowns={...defaultConfig.cooldowns,...(config.cooldowns||{})};for(const key of ["mine","fish","archery"])if(config.cooldowns[key]===600000)config.cooldowns[key]=300000;for(const key of ["mine","fish","archery"])if(config.cooldowns[key]===600000)config.cooldowns[key]=300000;
async function persistDocument(key,file,value){
 if(isDatabaseReady()){
  try { await setStoredJson(key,value); }
  catch(error) { console.error("[BIXIE][ECONOMY] PostgreSQL no respondió; se conserva la copia local:",error.message); }
 }
 writeLocal(file,value);
}
async function save(){await persistDocument("economy-state.json",STATE_PATH,state);}
if(legacyWalletsChanged||!state.globalMigrationSavedAt){state.globalMigrationSavedAt=Date.now();await save();}
let economyCatalogueChanged=false;
for(const [id,definition] of Object.entries(defaultItems)){if(!items[id]){items[id]={...definition};economyCatalogueChanged=true;}}
if(economyCatalogueChanged)await persistDocument("economy-items.json",ITEMS_PATH,items);
const legacyItemLabels={moon_lantern:["Farol de luna","Lámpara de mesa"],fox_mask:["Máscara kitsune","Máscara decorativa"],lunar_profile_frame:["Marco de noche lunar","Marco minimalista"],small_sofa:["Sofá de nube","Sofá de dos plazas"],moon_lamp:["Lámpara lunar","Lámpara de pie"],star_window:["Ventana estelar","Ventana panorámica"],lunar_rug:["Alfombra de constelaciones","Alfombra geométrica"],glass_planter:["Jardín de cristal","Maceta de interior"],aurora_canvas:["Cuadro de aurora","Cuadro decorativo"],avatar_fox_ears:["Orejas de zorro","Diadema sencilla"],avatar_star_crown:["Corona de estrellas","Gorra"],avatar_lunar_cape:["Capa de luna","Chaqueta"]};
let itemLabelsChanged=false;
for(const [id,names] of Object.entries(legacyItemLabels)){if(items[id]?.name===names[0]){items[id].name=names[1];itemLabelsChanged=true;}}
if(itemLabelsChanged)await persistDocument("economy-items.json",ITEMS_PATH,items);
const DEFAULT_NUMERIC_ITEM_IDS=Object.fromEntries(Object.keys(defaultItems).map((id,index)=>[id,1001+index]));
let numericItemIdsChanged=false;
const usedNumericItemIds=new Set();
for(const id of Object.keys(defaultItems)){
 const numericId=DEFAULT_NUMERIC_ITEM_IDS[id];
 if(Number(items[id].numericId)!==numericId){items[id].numericId=numericId;numericItemIdsChanged=true;}
 usedNumericItemIds.add(numericId);
}
let nextCustomNumericId=1001+Object.keys(defaultItems).length;
for(const [id,item] of Object.entries(items)){
 if(Object.prototype.hasOwnProperty.call(DEFAULT_NUMERIC_ITEM_IDS,id))continue;
 let numericId=Number(item.numericId);
 if(!Number.isSafeInteger(numericId)||numericId<1||usedNumericItemIds.has(numericId)){
  while(usedNumericItemIds.has(nextCustomNumericId))nextCustomNumericId++;
  numericId=nextCustomNumericId++;item.numericId=numericId;numericItemIdsChanged=true;
 }
 usedNumericItemIds.add(numericId);
}
if(numericItemIdsChanged)await persistDocument("economy-items.json",ITEMS_PATH,items);
async function saveConfig(){await persistDocument("economy-config.json",CONFIG_PATH,config);}

export async function initializeEconomyStorage() {
 if (!isDatabaseReady()) return false;

 const [storedState, storedConfig, storedItems] = await Promise.all([
  getStoredJson("economy-state.json", null),
  getStoredJson("economy-config.json", null),
  getStoredJson("economy-items.json", null)
 ]);

 let stateChanged = false;
 let configChanged = false;
 let itemsChanged = false;

 if (storedState && typeof storedState === "object" && !Array.isArray(storedState)) {
  state = { ...structuredClone(defaults), ...storedState };
 } else {
  state = structuredClone(defaults);
  stateChanged = true;
 }
 if (storedConfig && typeof storedConfig === "object" && !Array.isArray(storedConfig)) {
  config = { ...structuredClone(defaultConfig), ...storedConfig };
 } else {
  config = structuredClone(defaultConfig);
  configChanged = true;
 }
 if (storedItems && typeof storedItems === "object" && !Array.isArray(storedItems)) {
  items = { ...structuredClone(defaultItems), ...storedItems };
 } else {
  items = structuredClone(defaultItems);
  itemsChanged = true;
 }

 state.guilds ||= {};
 state.globalUsers ||= {};
 for (const guildData of Object.values(state.guilds)) {
  for (const [userId, wallet] of Object.entries(guildData.users || {})) {
   if (!state.globalUsers[userId]) {
    state.globalUsers[userId] = { coins: 350, inventory: {}, cooldowns: {}, dailyAt: 0, stats: {} };
    stateChanged = true;
   }
   const before = JSON.stringify(state.globalUsers[userId]);
   mergeLegacyWallet(state.globalUsers[userId], wallet);
   if (JSON.stringify(state.globalUsers[userId]) !== before) stateChanged = true;
  }
 }
 if (state.globalMigrationVersion !== 1) {
  state.globalMigrationVersion = 1;
  stateChanged = true;
 }
 if (!state.globalMigrationSavedAt) {
  state.globalMigrationSavedAt = Date.now();
  stateChanged = true;
 }

 const previousMarket = JSON.stringify(config.market || {});
 config.market = { ...defaultConfig.market, ...(config.market || {}) };
 if (JSON.stringify(config.market) !== previousMarket) configChanged = true;
 const previousCooldowns = JSON.stringify(config.cooldowns || {});
 config.cooldowns = { ...defaultConfig.cooldowns, ...(config.cooldowns || {}) };
 for (const key of ["mine", "fish", "archery"]) {
  if (config.cooldowns[key] === 600000) {
   config.cooldowns[key] = 300000;
   configChanged = true;
  }
 }
 if (JSON.stringify(config.cooldowns) !== previousCooldowns) configChanged = true;

 for (const [id, definition] of Object.entries(defaultItems)) {
  if (!items[id]) {
   items[id] = { ...definition };
   itemsChanged = true;
  }
 }
 for (const [id, names] of Object.entries(legacyItemLabels)) {
  if (items[id]?.name === names[0]) {
   items[id].name = names[1];
   itemsChanged = true;
  }
 }
 const usedIds = new Set();
 let nextId = 1001 + Object.keys(defaultItems).length;
 for (const id of Object.keys(defaultItems)) {
  const numericId = DEFAULT_NUMERIC_ITEM_IDS[id];
  if (Number(items[id]?.numericId) !== numericId) {
   items[id].numericId = numericId;
   itemsChanged = true;
  }
  usedIds.add(numericId);
 }
 for (const [id, item] of Object.entries(items)) {
  if (Object.prototype.hasOwnProperty.call(DEFAULT_NUMERIC_ITEM_IDS, id)) continue;
  let numericId = Number(item.numericId);
  if (!Number.isSafeInteger(numericId) || numericId < 1 || usedIds.has(numericId)) {
   while (usedIds.has(nextId)) nextId++;
   numericId = nextId++;
   item.numericId = numericId;
   itemsChanged = true;
  }
  usedIds.add(numericId);
 }

 if (stateChanged) await save();
 if (configChanged) await saveConfig();
 if (itemsChanged) await persistDocument("economy-items.json", ITEMS_PATH, items);
 console.info("[BIXIE][ECONOMY] Documentos principales cargados desde Discord:", {
  users: Object.keys(state.globalUsers).length,
  guilds: Object.keys(state.guilds).length,
  items: Object.keys(items).length
 });
 return true;
}

function guild(g){state.guilds[g]||={users:{},marketChannelId:null,market:null,lastMarketCheck:0};return state.guilds[g];}
function user(g,u){state.globalUsers ||= {};state.globalUsers[u]||={coins:350,inventory:{},cooldowns:{},dailyAt:0,stats:{jobs:0,mined:0,fished:0,gathered:0,crimes:0,sold:0,dailyClaims:0}};const x=state.globalUsers[u];x.userId=String(u);x.jobReapplyAt=Number(x.jobReapplyAt)||0;x.discordIdentity||=null;x.coins=Number.isFinite(Number(x.coins))?Number(x.coins):350;x.inventory||={};x.cooldowns||={};x.dailyAt=Number(x.dailyAt)||0;x.stats||={};x.stats.jobs??=0;x.stats.mined??=0;x.stats.fished??=0;x.stats.gathered??=0;x.stats.archery??=0;x.stats.crimes??=0;x.stats.sold??=0;x.stats.dailyClaims??=0;x.job??=null;if(x.job?.id){const legacyJobIds={observatory:"electrician",anomaly_mapper:"construction_worker",relic_restorer:"mechanic",storm_listener:"security_guard"};if(legacyJobIds[x.job.id])x.job.id=legacyJobIds[x.job.id];}x.jobExpired??=false;x.upgrades||={};x.upgrades.rodLevel??=0;x.upgrades.bowLevel??=0;x.boosts||={};x.bank=Math.max(0,Math.min(BANK_LIMIT,Number(x.bank)||0));x.bankHistory=Array.isArray(x.bankHistory)?x.bankHistory:[];x.missions||={};x.collections||={claimed:[]};x.collections.claimed||=[];x.stats.crafted??=0;x.stats.missionClaims??=0;x.house??=null;refreshMissionPeriods(x);return x;}
const fmt=n=>Number(n).toLocaleString("es-CO");

const BANK_LIMIT=1000000000;
const CRAFTING_RECIPES={
 moon_lantern:{output:"moon_lantern",materials:{copper_ore:2,iron_ingot:1,crystal_shard:1},cost:350},
 fox_mask:{output:"fox_mask",materials:{silk_thread:2,blue_flower:1,moonstone:1},cost:700},
 lunar_profile_frame:{output:"lunar_profile_frame",materials:{starlight_shard:3,ancient_gem:1,silver_ore:2},cost:1600},
 small_key:{output:"small_key",materials:{iron_ingot:1,copper_ore:2},cost:100},
 security_key:{output:"security_key",materials:{iron_ingot:3,silver_ore:1},cost:250}
};
const ITEM_CATEGORY_LABELS={all:"Todos",tools:"Herramientas",consumables:"Consumibles",cosmetics:"Personalización",materials:"Materiales",collectibles:"Coleccionables",crates:"Cajas",housing:"Vivienda",avatar:"Avatares"};
const ITEM_CATEGORY_MAP={
 tools:["rusty_pickaxe","willow_rod","canvas_bag","astral_bow","rod_upgrade_kit","pickaxe_upgrade_kit","bag_upgrade_kit","bow_upgrade_kit"],
 consumables:["lucky_bait","glow_bait","focus_charm","festival_bento","lucky_tea","expedition_pass"],
 cosmetics:["sakura_hairpin","starry_background","lunar_profile_frame"],
 materials:["copper_ore","silver_ore","gold_ore","crystal_shard","iron_ingot","forest_herb","silk_thread","starlight_shard","moon_dust","enchanted_wood","rune_fragment","small_key","security_key"],
 collectibles:["lucky_charm","ancient_gem","target_medal","moonstone","river_fish","river_trout","golden_koi","silver_salmon","crystal_carp","moon_jelly","star_whale","sealed_letter","starlight_relic","cracked_crown","blue_flower","honey_bread","parcel","moon_lantern","fox_mask"],
 crates:["mystery_crate","supply_crate","locked_toolbox","locked_case"],
 housing:["small_sofa","moon_lamp","star_window","lunar_rug","oak_bookshelf","tiny_tea_table","glass_planter","aurora_canvas"],
 avatar:["avatar_fox_ears","avatar_star_crown","avatar_lunar_cape"]
};
function normalizeItemQuery(value){
 return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
}
const ITEM_SEARCH_ALIASES={
 rusty_pickaxe:["pico","picota","pickaxe","pikaxe","pick axe","pico gastado","pico de minar","mining pickaxe"],
 willow_rod:["cana","caña","caña de pescar","rod","fishing rod","vara de pescar"],
 canvas_bag:["bolsa","mochila","bag","explorer bag"],
 astral_bow:["arco","bow","arco runico"],
 mystery_crate:["caja","caja del bazar","caja misteriosa","crate"],
 supply_crate:["caja de suministros","supply crate"],
 festival_bento:["bento","comida","bento del festival"],
 lucky_tea:["te","té","te de la fortuna"],
 expedition_pass:["pase","pase de expedicion"],
 small_key:["llave","llave pequeña","small key"],
 security_key:["llave reforzada","llave de seguridad","security key"],
 locked_toolbox:["caja cerrada","caja de herramientas cerrada","toolbox"],
 locked_case:["maletin","maletín","maletin de seguridad","maletín de seguridad"]
};
function resolveEconomyItemId(query){
 const raw=String(query??"").trim();
 if(!raw)return null;
 if(Object.prototype.hasOwnProperty.call(items,raw))return raw;
 if(/^\d+$/.test(raw)){const numericId=Number(raw);return Object.keys(items).find(id=>Number(items[id]?.numericId)===numericId)||null;}
 const normalized=normalizeItemQuery(raw);if(!normalized)return null;
 for(const [id,item] of Object.entries(items)){
  if(normalizeItemQuery(id)===normalized||normalizeItemQuery(item.name)===normalized)return id;
  if((ITEM_SEARCH_ALIASES[id]||[]).some(alias=>normalizeItemQuery(alias)===normalized))return id;
 }
 const partial=Object.keys(items).filter(id=>[id,items[id].name,...(ITEM_SEARCH_ALIASES[id]||[])].map(normalizeItemQuery).some(candidate=>candidate.length>=4&&(candidate.startsWith(normalized)||normalized.startsWith(candidate))));
 return partial.length===1?partial[0]:null;
}
function itemDisplayId(id){return String(items[id]?.numericId??id);}
function economyItemCategory(id){
 const item=items[id];
 if(item?.category&&ITEM_CATEGORY_LABELS[item.category])return item.category;
 for(const [category,ids] of Object.entries(ITEM_CATEGORY_MAP))if(ids.includes(id))return category;
 return item?.price>0?"tools":"materials";
}
function economyLocalDate(){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Bogota",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const v=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 return v.year+"-"+v.month+"-"+v.day;
}
function economyLocalWeek(){
 const [y,m,d]=economyLocalDate().split("-").map(Number);
 const date=new Date(Date.UTC(y,m-1,d));
 date.setUTCDate(date.getUTCDate()-((date.getUTCDay()+6)%7));
 return date.toISOString().slice(0,10);
}
function createMissionSet(period,weekly=false){
 const tasks=weekly?[
  {id:"activity",label:"Completa 10 actividades",target:10,progress:0},
  {id:"craft",label:"Fabrica 2 objetos",target:2,progress:0},
  {id:"sell",label:"Vende 4 objetos",target:4,progress:0},
  {id:"work",label:"Completa 3 turnos de trabajo",target:3,progress:0}
 ]:[
  {id:"activity",label:"Completa 2 actividades",target:2,progress:0},
  {id:"sell",label:"Vende 1 objeto",target:1,progress:0},
  {id:"work",label:"Completa 1 turno de trabajo",target:1,progress:0}
 ];
 return {period,claimed:false,tasks};
}
function refreshMissionPeriods(u){
 u.missions||={};
 const day=economyLocalDate(),week=economyLocalWeek();
 if(u.missions.daily?.period!==day)u.missions.daily=createMissionSet(day,false);
 if(u.missions.weekly?.period!==week)u.missions.weekly=createMissionSet(week,true);
}
function recordMissionProgress(u,type,amount=1){
 refreshMissionPeriods(u);
 for(const period of [u.missions.daily,u.missions.weekly]){
  const task=period.tasks.find(x=>x.id===type);
  if(task)task.progress=Math.min(task.target,(Number(task.progress)||0)+amount);
 }
}
function missionSetText(label,period){
 const rows=period.tasks.map(t=>(t.progress>=t.target?"✅":"▫️")+" "+t.label+" — **"+Math.min(t.progress,t.target)+"/"+t.target+"**").join("\n");
 const complete=period.tasks.every(t=>t.progress>=t.target);
 return "**"+label+"**\n"+rows+"\nRecompensa: **"+fmt(label==="Diarias"?420:2200)+" Bolts**"+(complete&&!period.claimed?" · Lista para reclamar":"");
}
function claimMissionReward(u,kind){
 refreshMissionPeriods(u);
 if(!["daily","weekly"].includes(kind))return "Selecciona una misión diaria o semanal.";
 const period=u.missions[kind];
 if(period.claimed)return "Ya reclamaste la recompensa de este periodo.";
 if(!period.tasks.every(t=>t.progress>=t.target))return "Todavía no completaste todos los objetivos.";
 period.claimed=true;
 const amount=kind==="daily"?420:2200,id=kind==="daily"?"moon_dust":"starlight_shard";
 u.coins+=amount;add(u,id);u.stats.missionClaims=(Number(u.stats.missionClaims)||0)+1;
 return "🎉 Recompensa "+(kind==="daily"?"diaria":"semanal")+" recibida: **"+fmt(amount)+" Bolts** y "+items[id].emoji+" **"+items[id].name+"**.";
}
function blackMarketPrice(id){
 const fixed={mystery_crate:850,moonstone:720,lucky_charm:900,starlight_relic:2500,cracked_crown:3600,moon_lantern:1650,fox_mask:2100,lunar_profile_frame:3200,starry_background:2900,sakura_hairpin:1350};
 return fixed[id]??Math.max(300,Math.round((Number(items[id]?.sell)||250)*1.65));
}
function economyRewardMultiplier(u){return Number(u?.boosts?.rewardUntil||0)>Date.now()?1.2:1;}
function useEconomyItem(u,id){
 id=resolveEconomyItemId(id)||id;
 const lockedContainers={
  locked_toolbox:{key:"small_key",pool:["iron_ingot","copper_ore","silver_ore","rod_upgrade_kit","pickaxe_upgrade_kit","bag_upgrade_kit"]},
  locked_case:{key:"security_key",pool:["silver_ore","gold_ore","ancient_gem","bow_upgrade_kit","lunar_profile_frame","starry_background"]}
 };
 if(lockedContainers[id]){
  const container=lockedContainers[id];
  if(normalCount(u,id)<1)return "No tienes ese contenedor en tu inventario.";
  if(normalCount(u,container.key)<1)return "Necesitas **"+items[container.key].name+"** para abrir "+items[id].name+". Puedes fabricar la llave con b;craft recipes.";
  take(u,id,"normal");take(u,container.key,"normal");
  const found=container.pool[Math.floor(Math.random()*container.pool.length)];
  return "Abriste "+items[id].emoji+" **"+items[id].name+"** usando "+items[container.key].emoji+" **"+items[container.key].name+"** y encontraste "+reward(u,found)+".";
 }
 if(["mystery_crate","supply_crate"].includes(id)){
  if(!take(u,id,"normal"))return "No tienes esa caja en tu inventario.";
  const pool=["lucky_charm","moonstone","silver_ore","golden_koi","forest_herb","iron_ingot","sealed_letter","starlight_relic","cracked_crown"];
  const found=Math.random()<.04?(Math.random()<.5?"small_key":"security_key"):pool[Math.floor(Math.random()*pool.length)];
  return "🎁 Abriste "+items[id].emoji+" **"+items[id].name+"** y encontraste "+reward(u,found)+".";
 }
 if(!["festival_bento","lucky_tea","expedition_pass"].includes(id)||!take(u,id,"normal"))return "No tienes ese objeto utilizable disponible en tu inventario.";
 u.boosts||={};
 if(id==="festival_bento"){u.boosts.rewardUntil=Math.max(Date.now(),Number(u.boosts.rewardUntil)||0)+30*60*1000;return "🍱 Bento activado: +20% de Bolts durante 30 minutos.";}
 if(id==="lucky_tea"){u.boosts.luckUntil=Math.max(Date.now(),Number(u.boosts.luckUntil)||0)+30*60*1000;return "🍵 Té de la fortuna activado: mejores posibilidades de hallar objetos benditos durante 30 minutos.";}
 for(const key of ["work","mine","fish","gather","archery","crime"])if(u.cooldowns[key])u.cooldowns[key]=Math.max(0,Number(u.cooldowns[key])-5*60*1000);
 return "🎟️ Pase de expedición utilizado: redujiste cinco minutos los enfriamientos activos.";
}
function collectionReport(u){
 const sets=[
  {id:"minerals",name:"Colección minera",items:["copper_ore","silver_ore","gold_ore","ancient_gem"],reward:650},
  {id:"waters",name:"Habitantes del agua",items:["river_fish","river_trout","silver_salmon","golden_koi"],reward:700},
  {id:"forest",name:"Jardín encantado",items:["forest_herb","blue_flower","moonstone"],reward:550}
 ];
 u.collections||={claimed:[]};u.collections.claimed||=[];
 const lines=[];let gained=0;
 for(const set of sets){
  const owned=set.items.filter(id=>count(u,id)>0).length,complete=owned===set.items.length;
  lines.push((complete?"🌟":"▫️")+" **"+set.name+"** — "+owned+"/"+set.items.length);
  if(complete&&!u.collections.claimed.includes(set.id)){u.collections.claimed.push(set.id);u.coins+=set.reward;gained+=set.reward;}
 }
 if(gained)lines.push("\n🏆 Nuevas colecciones: bonificación de **"+fmt(gained)+" Bolts**.");
 lines.push("\nCada conjunto se recompensa una sola vez y conserva tus objetos.");
 return lines.join("\n");
}

const conditionName=c=>c==="blessed"?" ✨ Bendito":c==="cursed"?" ☠️ Maldito":"";
const price=(n,c)=>Math.round(n*(c==="blessed"?1.35:c==="cursed"?0.65:1));
function count(u,id){return (u.inventory[id]||[]).reduce((a,s)=>a+s.amount,0);}
function merchantComment(id,condition){if(condition==="blessed")return "«¡Qué pieza tan bonita! Tiene un brillo especial. Me la quedo»";const lines={river_fish:"«¡Fresquito! Justo lo que buscaba para el puesto»",golden_koi:"«¡Un koi dorado! Esto no se ve todos los días»",copper_ore:"«Buen mineral. Puedo trabajar con esto»",silver_ore:"«La plata está bastante limpia. Trato hecho»",forest_herb:"«Estas hierbas son difíciles de encontrar. Me interesan»",iron_ingot:"«Un lingote bien trabajado. Acepto»",sealed_letter:"«No haré preguntas sobre esta carta... trato hecho»",honey_bread:"«Huele delicioso. Me llevo uno»",blue_flower:"«Qué color tan bonito. Va directo al escaparate»",parcel:"«El paquete llegó intacto. Buen trabajo»"};return lines[id]||"«No está mal. Creo que podemos llegar a un acuerdo»";}
function add(u,id,c="normal"){u.inventory[id]||=[];const s=u.inventory[id].find(x=>x.condition===c);if(s)s.amount++;else u.inventory[id].push({amount:1,condition:c});}
function take(u,id,c){const a=u.inventory[id]||[],s=a.find(x=>x.condition===c&&x.amount>0);if(!s)return false;s.amount--;u.inventory[id]=a.filter(x=>x.amount>0);if(!u.inventory[id].length)delete u.inventory[id];return true;}
function stacks(u){return Object.entries(u.inventory).flatMap(([id,a])=>a.map(s=>({id,...s})).filter(s=>s.amount>0));}
const HOUSE_CATALOG={
 cottage:{name:"Casa pequeña",emoji:"🏡",price:6500,description:"Una casa compacta con sala, cocina y un pequeño espacio exterior."},
 apartment:{name:"Apartamento",emoji:"🏢",price:14500,description:"Un apartamento urbano con sala de estar y ventanas amplias."},
 observatory:{name:"Ático",emoji:"🏙️",price:32000,description:"Un ático amplio con una distribución abierta y espacio adicional."}
};
function houseOwnedFurniture(u){return stacks(u).filter(s=>economyItemCategory(s.id)==="housing").map(s=>({id:s.id,name:items[s.id].name,emoji:items[s.id].emoji,amount:s.amount}));}
export function getVirtualHouse(userId){
 const u=state.globalUsers?.[String(userId)];if(!u?.house)return null;
 const h=u.house,definition=HOUSE_CATALOG[h.type]||HOUSE_CATALOG.cottage;
 return {ownerId:String(userId),type:h.type,name:String(({"Casa del claro":"Casa pequeña","Apartamento lunar":"Apartamento","Observatorio astral":"Ático"}[String(h.name||"")]||h.name||definition.name)).slice(0,50),emoji:definition.emoji,description:definition.description,createdAt:Number(h.createdAt)||0,visibility:h.visibility==="public"?"public":"private",visitors:[...new Set((h.visitors||[]).map(String))].slice(0,50),accent:/^#[0-9a-f]{6}$/i.test(h.accent||"")?h.accent:"#E8A8D8",wall:/^#[0-9a-f]{6}$/i.test(h.wall||"")?h.wall:"#33263D",floor:["wood","stone","night"].includes(h.floor)?h.floor:"wood",avatar:({fox:"person",owl:"dog",star:"plant"}[h.avatar]||(["person","dog","cat","plant"].includes(h.avatar)?h.avatar:"person")),avatarAccessories:(h.avatarAccessories||[]).filter(id=>economyItemCategory(id)==="avatar"&&count(u,id)>0),avatarAccessoryDisplay:(h.avatarAccessories||[]).filter(id=>economyItemCategory(id)==="avatar"&&count(u,id)>0).map(id=>items[id]?.emoji||"").filter(Boolean),avatarItems:stacks(u).filter(s=>economyItemCategory(s.id)==="avatar").map(s=>({id:s.id,name:items[s.id].name,emoji:items[s.id].emoji,amount:s.amount})),layout:(h.layout||[]).filter(x=>x&&Number.isInteger(x.slot)&&x.slot>=0&&x.slot<25&&economyItemCategory(x.id)==="housing").slice(0,25),furniture:houseOwnedFurniture(u),catalog:HOUSE_CATALOG};
}
export async function updateVirtualHouse(userId,changes={}){
 const u=user("dm",String(userId));if(!u.house)return null;const h=u.house;
 if(changes.name!==undefined)h.name=String(changes.name).replace(/[\u0000-\u001f]/g," ").trim().slice(0,50)||HOUSE_CATALOG[h.type]?.name||"Mi casa";
 if(changes.visibility!==undefined)h.visibility=changes.visibility==="public"?"public":"private";
 if(changes.accent!==undefined&&/^#[0-9a-f]{6}$/i.test(String(changes.accent)))h.accent=String(changes.accent).toUpperCase();
 if(changes.wall!==undefined&&/^#[0-9a-f]{6}$/i.test(String(changes.wall)))h.wall=String(changes.wall).toUpperCase();
 if(changes.floor!==undefined&&["wood","stone","night"].includes(changes.floor))h.floor=changes.floor;
 if(changes.avatar!==undefined&&["person","dog","cat","plant"].includes(changes.avatar))h.avatar=changes.avatar;
 if(Array.isArray(changes.layout)){
  const owned=Object.fromEntries(houseOwnedFurniture(u).map(x=>[x.id,x.amount])),used={},seen=new Set(),next=[];
  for(const raw of changes.layout.slice(0,25)){const id=String(raw?.id||""),slot=Number(raw?.slot);if(!Number.isInteger(slot)||slot<0||slot>=25||seen.has(slot)||!owned[id]||economyItemCategory(id)!=="housing")continue;used[id]=(used[id]||0)+1;if(used[id]>owned[id])continue;seen.add(slot);next.push({id,slot});}h.layout=next;
 }
 if(Array.isArray(changes.avatarAccessories))h.avatarAccessories=[...new Set(changes.avatarAccessories.filter(id=>economyItemCategory(String(id))==="avatar"&&count(u,String(id))>0))].slice(0,3);
 await save();return getVirtualHouse(userId);
}
function rollCondition(u){const lucky=Number(u?.boosts?.luckUntil||0)>Date.now();const r=Math.random();return r<(lucky ? 0.22 : 0.08)?"blessed":r<0.16?"cursed":"normal";}
let economyVisualAssets = { shop: null, work: null };

export async function initializeEconomyVisualAssets(client) {
 const [shop, work] = await Promise.all([
  resolveBixieImageAsset(client, "shopBanner").catch(error => {
   console.warn("[BIXIE][ECONOMY] No se pudo cargar el banner de la tienda:", error.message);
   return null;
  }),
  resolveBixieImageAsset(client, "workBanner").catch(error => {
   console.warn("[BIXIE][ECONOMY] No se pudo cargar el banner de trabajos:", error.message);
   return null;
  })
 ]);
 economyVisualAssets = { shop, work };
 return { shop: Boolean(shop), work: Boolean(work) };
}

function embed(title,description,extra={}){
 const brandHex = BIXIE_COLORS.brand.toString(16).padStart(6, "0").toUpperCase();
 const result = buildEmbedFromTemplate({
  title,
  description,
  color: brandHex,
  footer:"Bixie · Economía",
  timestamp:new Date().toISOString(),
  ...extra
 },resolveBixieEmojiText);
 const data = result.toJSON();
 const resolvedTitle = resolveBixieEmojiText(String(data.title || ""));
 if (resolvedTitle) {
  const startsWithEmoji = /^(?:<a?:[a-z0-9_]{2,32}:\d{17,20}>|\p{Extended_Pictographic})/u.test(resolvedTitle);
  result.setTitle(startsWithEmoji ? resolvedTitle : getBixieSystemEmoji("economy", "🪙") + " " + resolvedTitle);
 }
 result.setFooter(buildBixieFooterPayload(String(data.footer?.text || "Bixie · Economía"), "economy"));
 return result;
}

function workEmbed(title, description, extra = {}) {
 const result = embed(title, description, extra);
 if (economyVisualAssets.work) result.setImage(economyVisualAssets.work);
 return result;
}
function row(uid,action,opts){return new ActionRowBuilder().addComponents(opts.map(([v,label])=>new ButtonBuilder().setCustomId("econ:"+uid+":"+action+":"+v).setLabel(label).setStyle(ButtonStyle.Primary)));}
function inventoryText(u){const a=stacks(u);return a.length?a.map(s=>items[s.id].emoji+" **"+items[s.id].name+"** ×"+s.amount+conditionName(s.condition)+" · "+fmt(price(items[s.id].sell,s.condition))+" Bolts\nID: `"+itemDisplayId(s.id)+"`").join("\n").slice(0,3900):"Tu inventario está vacío.";}

function shopEmbedFor(category="all"){
 const selected=Object.prototype.hasOwnProperty.call(ITEM_CATEGORY_LABELS,category)?category:"all";
 const listed=Object.entries(items).filter(([id,item])=>Number(item.price)>0&&(selected==="all"||economyItemCategory(id)===selected));
 const categoryIcons={
  all:["shop","🛍️"],tools:["tools","🧰"],consumables:["consumables","🧪"],
  cosmetics:["cosmetics","🎀"],materials:["materials","🧵"],collectibles:["collectibles","🏆"],
  crates:["crates","🎁"],housing:["housing","🏡"],avatar:["avatar","👤"]
 };
 const [emojiKey,fallback]=categoryIcons[selected]||["shop","🛍️"];
 const categoryEmoji=selected==="all"?getBixieSystemEmoji("shop","🛍️"):getBixieSystemEmoji(emojiKey,fallback);
 const lines=listed.map(([id,item])=>item.emoji+" **"+item.name+"** — **"+fmt(item.price)+" Bolts** · "+item.rarity+"\nID: `"+itemDisplayId(id)+"` · "+String(item.description||"").slice(0,180));
 const intro=selected==="all"
  ?"¡Bienvenido a la tiendita! Aquí encontrarás cositas para tus aventuras, herramientas y personalización. Elige una categoría en el menú y luego selecciona lo que quieras comprar."
  :"¡Vamos con "+ITEM_CATEGORY_LABELS[selected].toLowerCase()+"! Revisa los artículos y sus precios; puedes elegir uno directamente en el menú de abajo.";
 let description=intro+"\n\n**Artículos disponibles:** "+listed.length+"\n\n"+(lines.join("\n\n")||"Por ahora no hay artículos en esta categoría. Prueba con otra sección.");
 if(listed.length>25)description+="\n\nLa lista es larga; el menú te muestra hasta 25 opciones de esta categoría.";
 const shopEmbed = embed(categoryEmoji+" Tiendita de Bixie · "+ITEM_CATEGORY_LABELS[selected],description.slice(0,3900),{footer:"Bixie · Compra con tus Bolts y disfruta tu colección"});
 if (economyVisualAssets.shop) shopEmbed.setImage(economyVisualAssets.shop);
 return {embed:shopEmbed,listed,category:selected};
}
function economyCloseRow(userId){
 return new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("econ:"+userId+":close:x").setLabel("Salir").setStyle(ButtonStyle.Secondary));
}
function shopComponentsFor(userId,category="all"){
 const listing=shopEmbedFor(category);
 const categories=Object.entries(ITEM_CATEGORY_LABELS).map(([value,label])=>({label,value,default:value===listing.category}));
 const rows=[new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("econ:"+userId+":shopcategory:select").setPlaceholder("Selecciona una categoría").addOptions(categories))];
 const options=listing.listed.slice(0,25).map(([id,item])=>({label:String(item.name).slice(0,100),value:id,description:("ID: "+itemDisplayId(id)+" · "+fmt(item.price)+" Bolts · "+item.rarity).slice(0,100)}));
 if(options.length)rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("econ:"+userId+":buy:select").setPlaceholder("Selecciona un artículo para comprar").addOptions(options)));
 rows.push(economyCloseRow(userId));
 return rows;
}
function sellComponentsFor(userId,u,filterId=null){
 const available=stacks(u).filter(stack=>items[stack.id]?.sell>0&&(!filterId||stack.id===filterId));
 const options=available.slice(0,25).map(stack=>({label:(items[stack.id].name+" ×"+stack.amount).slice(0,100),value:stack.id+":"+stack.condition,description:("ID: "+itemDisplayId(stack.id)+" · "+conditionName(stack.condition)+" · "+fmt(price(items[stack.id].sell,stack.condition))+" Bolts").slice(0,100)}));
 const rows=options.length?[new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("econ:"+userId+":sell:select").setPlaceholder("Selecciona el objeto que quieres vender").addOptions(options))]:[];
 rows.push(economyCloseRow(userId));return rows;
}
const JOB_CATEGORIES={
 home:{label:"Hogar y naturaleza",description:"Turnos entre mansiones, jardines caprichosos y tuberías temperamentales.",emoji:"🌿",jobs:["maid","gardener","plumber"]},
 crafts:{label:"Talleres y oficios",description:"Encargos extraños, herramientas con carácter y clientes indecisos.",emoji:"🛠️",jobs:["blacksmith","tailor","electrician","mechanic"]},
 service:{label:"Atención y cultura",description:"Cafeterías, bibliotecas y turnos que se pagan con Bolts y paciencia.",emoji:"☕",jobs:["baker","barista","librarian","nurse_assistant"]},
 logistics:{label:"Comercio y entregas",description:"Paquetes misteriosos, ramos delicados y rutas con sorpresas.",emoji:"📦",jobs:["courier","florist"]},
 public:{label:"Servicios y equipo",description:"Simulacros, proyectos y situaciones curiosas que se resuelven en equipo.",emoji:"🚒",jobs:["firefighter","security_guard","construction_worker"]}
};
const JOB_CATALOG={
 maid:{name:"Maid de la mansión",emoji:"🧹",category:"home",description:"Lidio con habitaciones imposibles, mascotas con opiniones y una mopa que ya pide vacaciones.",pay:140,risk:"Caótico"},
 gardener:{name:"Jardinero",emoji:"🌱",category:"home",description:"Persigo caracoles veloces, flores dramáticas y plantas que parecen cambiarse de sitio.",pay:150,risk:"Tranquilo"},
 plumber:{name:"Fontanero",emoji:"🔧",category:"home",description:"Cada grifo tiene una historia y ninguno entiende el concepto de esperar hasta mañana.",pay:205,risk:"Movido"},
 blacksmith:{name:"Herrero",emoji:"🔨",category:"crafts",description:"Fabrico encargos para caballeros indecisos, clientes diminutos y dragones impacientes.",pay:215,risk:"Caótico"},
 tailor:{name:"Sastre",emoji:"🧵",category:"crafts",description:"Coso prendas que cambian de talla, botones fugitivos y pedidos de último minuto.",pay:185,risk:"Tranquilo"},
 electrician:{name:"Electricista",emoji:"⚡",category:"crafts",description:"Los focos parpadean como si tuvieran una banda y tú solo querías cobrar el turno.",pay:255,risk:"Movido"},
 mechanic:{name:"Mecánico automotriz",emoji:"🚗",category:"crafts",description:"Escucho motores gruñones, bocinas teatrales y vehículos que no quieren volver a arrancar.",pay:235,risk:"Movido"},
 baker:{name:"Panadero",emoji:"🥐",category:"service",description:"La masa tiene más personalidad que algunos clientes y el horno siempre tiene prisa.",pay:165,risk:"Movido"},
 barista:{name:"Barista",emoji:"☕",category:"service",description:"Preparo bebidas con nombres larguísimos y sobrevivo a la hora punta con café.",pay:170,risk:"Caótico"},
 librarian:{name:"Bibliotecario",emoji:"📚",category:"service",description:"Ordeno libros rebeldes, busco títulos misteriosos y trato de no discutir con los estantes.",pay:155,risk:"Tranquilo"},
 nurse_assistant:{name:"Auxiliar de enfermería",emoji:"🩺",category:"service",description:"Acompaño al equipo, organizo material y evito que el carrito se escape por el pasillo.",pay:245,risk:"Movido"},
 courier:{name:"Repartidor",emoji:"📮",category:"logistics",description:"Persigo direcciones extrañas, paquetes misteriosos y mapas que parecen dibujados por gatos.",pay:195,risk:"Caótico"},
 florist:{name:"Florista",emoji:"💐",category:"logistics",description:"Armo ramos para clientes indecisos y flores que se creen protagonistas de una película.",pay:175,risk:"Tranquilo"},
 firefighter:{name:"Bombero de simulacros",emoji:"🚒",category:"public",description:"Participo en prácticas de equipo con alarmas inesperadas, señales confusas y mucho compañerismo.",pay:310,risk:"Movido"},
 security_guard:{name:"Guardia de seguridad",emoji:"🛡️",category:"public",description:"Vigilo puertas, reviso situaciones curiosas y hago compañía a máquinas expendedoras nocturnas.",pay:205,risk:"Tranquilo"},
 construction_worker:{name:"Ayudante de construcción",emoji:"👷",category:"public",description:"Armo proyectos enormes pieza por pieza mientras los planos intentan confundirme.",pay:265,risk:"Movido"},
 // IDs antiguos conservados para que los empleos ya guardados sigan funcionando.
 observatory:{name:"Auxiliar del observatorio",emoji:"🔭",category:"crafts",description:"Persigo constelaciones cambiantes y mapas celestes que nunca se quedan quietos.",pay:185,risk:"Tranquilo"},
 anomaly_mapper:{name:"Cartógrafo de anomalías",emoji:"🧭",category:"public",description:"Exploro mapas imposibles, portales caprichosos y señales que aparecen con confeti.",pay:285,risk:"Caótico"},
 relic_restorer:{name:"Restaurador de reliquias",emoji:"🪑",category:"crafts",description:"Restauro objetos antiguos que esconden notas, secretos y etiquetas misteriosas.",pay:225,risk:"Movido"},
 storm_listener:{name:"Oyente de tormentas",emoji:"📞",category:"public",description:"Escucho reportes meteorológicos extraños y traduzco el humor cambiante del cielo.",pay:315,risk:"Movido"}
};
const JOB_CATEGORY_ALIASES={hogar:"home",naturaleza:"home",oficios:"crafts",artesania:"crafts","artesanía":"crafts",servicios:"service",cultura:"service",comercio:"logistics",entregas:"logistics",logistica:"logistics","logística":"logistics",exploracion:"public","exploración":"public",astral:"public"};
function normalizeJobCategory(value){const key=String(value||"").trim().toLowerCase();return JOB_CATEGORY_ALIASES[key]||key;}
function workCategoryMenu(userId,category=null){
 const selected=normalizeJobCategory(category),categories=Object.entries(JOB_CATEGORIES);
 if(!JOB_CATEGORIES[selected]){
  const description=categories.map(([id,x])=>x.emoji+" **"+x.label+"** — "+x.description+" ("+x.jobs.length+" puestos)").join("\n");
  return {embeds:[workEmbed("🧰 Bolsa de empleo · Categorías","Elige una categoría para consultar sus puestos.\n\n"+description+"\n\nCada categoría muestra únicamente los trabajos que pertenecen a ella.")],
   components:[new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("econ:"+userId+":workcategory:select").setPlaceholder("Selecciona una categoría de trabajo").addOptions(categories.map(([id,x])=>({label:x.label,value:id,description:x.description.slice(0,100)})))),economyCloseRow(userId)]};
 }
 const group=JOB_CATEGORIES[selected];
 const jobOptions=group.jobs.map(id=>{const job=JOB_CATALOG[id];return {label:(job.emoji+" "+job.name).slice(0,100),value:id,description:(job.description+" · "+fmt(job.pay)+" Bolts · ambiente "+job.risk).slice(0,100)};});
 const list=group.jobs.map(id=>{const job=JOB_CATALOG[id];return job.emoji+" **"+job.name+"** — "+job.description+"\nPago por turno: **"+fmt(job.pay)+" Bolts** · Ambiente: **"+job.risk+"**";}).join("\n\n");
 return {embeds:[workEmbed(group.emoji+" "+group.label,list+"\n\nSelecciona un puesto para probarlo. Solo puedes mantener un empleo activo.")],
  components:[
   new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("econ:"+userId+":workapply:select").setPlaceholder("Selecciona un puesto para solicitarlo").addOptions(jobOptions)),
   new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("econ:"+userId+":workcategory:select").setPlaceholder("Cambiar de categoría").addOptions(categories.map(([id,x])=>({label:x.label,value:id,default:id===selected})))),
   economyCloseRow(userId)
  ]};
}
function applyForJob(u,id){
 const job=JOB_CATALOG[id];
 if(!job)return {ok:false,title:"Puesto no disponible",message:"Selecciona un trabajo de una de las categorías de la bolsa de empleo."};
 const now=Date.now();
 if(u.job&&now-Number(u.job.lastShiftAt||u.job.hiredAt||now)>=72*60*60*1000){u.job=null;u.jobExpired=true;}
 if(u.job)return {ok:false,title:"Ya tienes un empleo",message:"Actualmente trabajas como **"+(JOB_CATALOG[u.job.id]?.name||u.job.id)+"**. Renuncia antes de solicitar otro."};
 if(now<(Number(u.jobReapplyAt)||0))return {ok:false,title:"Periodo de espera",message:"Podrás solicitar otro empleo <t:"+Math.ceil(u.jobReapplyAt/1000)+":R>."};
 u.job={id,hiredAt:now,lastShiftAt:now,shifts:0,combo:0,tipsEarned:0};u.jobExpired=false;
 return {ok:true,title:"¡Conseguiste el puesto!",message:"Te toca trabajar como "+job.emoji+" **"+job.name+"**. No era tu sueño, pero son **"+fmt(job.pay)+" Bolts** por turno y eso ayuda.\nAmbiente del turno: **"+job.risk+"**. Tendrás tres situaciones rápidas desde tu lado del mostrador; una puede darte propina extra.\nUsa b;work shift o /work shift cuando quieras empezar."};
}

function cooldown(u,k){const base=k==="work"?2400000:(config.cooldowns[k]||600000),mods=getRaceModifiers(u.userId);const reduction=k==="work"?mods.cooldownReductionMs:(mods.cooldownReductionByActivity?.[k]||0);const ms=Math.max(60000,base-reduction);return Math.max(0,ms-(Date.now()-(u.cooldowns[k]||0)));}
function setCooldown(u,k){u.cooldowns[k]=Date.now();}
function start(g,uid,type,title,description,pool,challenge=null){const notes=ACTIVITY_OPENERS[type];if(notes?.length)description+="\n\n"+notes[Math.floor(Math.random()*notes.length)];const prepared=challenge?challenge.map(q=>{const choices=q.options.map((value,index)=>({value,correct:index===q.correct})).sort(()=>Math.random()-.5);return {...q,options:choices.map(x=>x.value),correct:choices.findIndex(x=>x.correct)};}):null;const s={guildId:g,userId:uid,type,title,description,pool,challenge:prepared,step:0,score:0,lives:Math.max(1,Math.min(5,Number(config.guilds?.[g]?.attempts??config.attempts)||3)),sequence:Array.from({length:3},()=>Math.random()<.5?"a":"b"),createdAt:Date.now()};sessions.set(g+":"+uid,s);return s;}
function sessionEmbed(s){
 const makeEmbed = s.type === "work" ? workEmbed : embed;
 if(s.mode==="word"){
  const blanks=Array.from(s.word||"").map((letter,index)=>index<(s.letterProgress||0)?letter:"＿").join(" ");
  return makeEmbed(s.title,s.description+"\n\n🔤 **Forma la palabra:** "+blanks+"\nPulsa las letras en el orden correcto.\n**Progreso:** "+(s.letterProgress||0)+"/"+s.word.length+" · **Intentos:** "+s.lives+(s.notice?"\n\n"+s.notice:""));
 }
 if(s.mode==="sequence"){
  const preview=s.phase==="memorize"?"\n\n👀 **Memoriza esta secuencia:**\n"+s.sequence.map(x=>x.label).join(" → ")+"\nPulsa «Ya la memoricé» cuando estés listo.":"\n\n🧠 **Repite la secuencia sin verla.**\n**Paso:** "+(s.step+1)+"/"+s.sequence.length+" · **Intentos:** "+s.lives+(s.notice?"\n"+s.notice:"");
  return makeEmbed(s.title,s.description+preview);
 }
 if(s.challenge){
  const q=s.challenge[s.step];
  return makeEmbed(s.title,s.description+"\n\n**"+q.question+"**\n"+q.options.map((v,k)=>String.fromCharCode(65+k)+") "+v).join("\n")+"\n\n**Pregunta "+(s.step+1)+"/"+s.challenge.length+"** · Aciertos: "+s.score+" · Intentos: "+s.lives);
 }
 return makeEmbed(s.title,s.description+"\n\n**Memorizá la secuencia:** "+s.sequence.map(x=>String(x).toUpperCase()).join(" → ")+"\n**Paso "+(s.step+1)+"/3** · Aciertos: "+s.score+" · Intentos: "+s.lives+"\nRepetí la secuencia con los botones.");
}
function challengeRows(uid,s){let controls;if(s.mode==="word")controls=row(uid,"letter",s.letterOptions.map((letter,index)=>[String(index),"🔤 "+letter]));else if(s.mode==="sequence"&&s.phase==="memorize")controls=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("econ:"+uid+":sequence:start").setLabel("👀 Ya la memoricé").setStyle(ButtonStyle.Success));else if(s.mode==="sequence")controls=row(uid,"sequence",s.sequenceOptions.map(option=>[option.value,option.label]));else{const q=s.challenge?.[s.step];controls=q?row(uid,"step",q.options.map((v,k)=>[String.fromCharCode(97+k),"🔹 "+v.slice(0,76)])):row(uid,"step",[["a","🔵 Azul"],["b","🟣 Violeta"]]);}return s.type==="work"?[controls,economyCloseRow(uid)]:[controls];}
const jobChallenges={
 maid:[
  {question:"El patrón pide limpiar una mesa que ya brilla. ¿Qué pienso?",options:["Otra vuelta… por los Bolts.","La mesa se limpia sola.","Declaro vacaciones a la mopa."],correct:0},
  {question:"El gato se sienta sobre la ropa doblada. ¿Qué hago?",options:["Le preparo otra manta.","Lo nombro supervisor.","Le cobro alquiler."],correct:0},
  {question:"Quiero una propina extra del patrón. ¿Qué hago?",options:["Me inclino tiernamente y agradezco.","Pongo cara de tragedia.","Persigo al patrón con la mopa."],correct:0,tip:true}
 ],
 gardener:[
  {question:"Una flor se niega a abrir justo hoy. ¿Qué hago?",options:["Le pongo música suave.","La regaño bajito.","Le cambio el nombre."],correct:0},
  {question:"Un caracol se llevó mi etiqueta. ¿Qué hago?",options:["Lo sigo y recupero la etiqueta.","Le doy las herramientas.","Me hago el que no vio nada."],correct:0},
  {question:"Quiero una propina del cliente. ¿Qué hago?",options:["Le explico cómo cuidar su planta.","Le vendo el caracol.","Le pido que me riegue a mí."],correct:0,tip:true}
 ],
 plumber:[
  {question:"El grifo gotea justo al ritmo de una canción. ¿Qué hago?",options:["Aviso y reviso el encargo.","Le pongo nombre artístico.","Me uno al concierto."],correct:0},
  {question:"El cliente dice que la tubería hace ruidos raros.",options:["Registro el aviso y consulto al equipo.","Le respondo con otro ruido.","Finjo que no escuché."],correct:0},
  {question:"Quiero que valoren mi turno con una propina.",options:["Dejo todo ordenado y explico el trabajo.","Me llevo la llave inglesa.","Pido aplausos obligatorios."],correct:0,tip:true}
 ],
 blacksmith:[
  {question:"Un gnomo pide una espada a su medida. ¿Qué hago?",options:["Adapto el encargo a su tamaño.","Le ofrezco una cuchara.","Le digo que crezca."],correct:0},
  {question:"El cliente cambia el diseño por tercera vez.",options:["Respiro y confirmo el nuevo pedido.","Cambio todo a escondidas.","Me escondo tras el yunque."],correct:0},
  {question:"Quiero una propina por mi pieza. ¿Qué hago?",options:["La entrego pulida y agradezco.","Le cuento mi drama con el carbón.","Le cobro por mirarla."],correct:0,tip:true}
 ],
 tailor:[
  {question:"El maniquí aparece con una bufanda nueva. ¿Qué hago?",options:["Reviso si forma parte del encargo.","Le pregunto dónde la compró.","Lo contrato como modelo."],correct:0},
  {question:"El cliente cambia el color al final.",options:["Confirmo el cambio antes de seguir.","Uso el color que me gusta.","Cierro el taller."],correct:0},
  {question:"Quiero una propina por el arreglo. ¿Qué hago?",options:["Muestro el detalle y agradezco.","Digo que la aguja fue difícil.","Me llevo los botones."],correct:0,tip:true}
 ],
 electrician:[
  {question:"Un foco parpadea al ritmo de la música. ¿Qué hago?",options:["Aviso y espero la revisión autorizada.","Organizo un baile.","Lo declaro artista."],correct:0},
  {question:"Me piden improvisar una tarea sin autorización.",options:["Pido que la revise el personal responsable.","Digo que sí a todo.","Hago como que no oí."],correct:0},
  {question:"Quiero una propina por mi atención. ¿Qué hago?",options:["Explico el resultado con amabilidad.","Prometo luces de colores gratis.","Me quedo con el interruptor."],correct:0,tip:true}
 ],
 mechanic:[
  {question:"Un coche toca la bocina cada vez que lo miras.",options:["Anoto el detalle y reviso el pedido.","Le devuelvo el saludo.","Le pongo una multa imaginaria."],correct:0},
  {question:"El cliente no recuerda qué ruido escuchó.",options:["Le pido que lo describa con calma.","Adivino por su cara.","Cambio una pieza al azar."],correct:0},
  {question:"Quiero una propina por mi turno. ¿Qué hago?",options:["Entrego todo ordenado y explico la revisión.","Le cuento un chiste larguísimo.","Le cobro por la bocina."],correct:0,tip:true}
 ],
 baker:[
  {question:"La masa quedó con forma de nube. ¿Qué hago?",options:["La convierto en el pan especial del día.","La acuso de escaparse.","La guardo en un cajón."],correct:0},
  {question:"Un pedido trae una nota con muchas estrellas.",options:["Confirmo el diseño antes de decorarlo.","Pongo estrellas por todas partes.","Ignoro la nota."],correct:0},
  {question:"Quiero una propina por el pedido. ¿Qué hago?",options:["Cuido la presentación y doy las gracias.","Me guardo la cereza.","Pido que puntúen mi peinado."],correct:0,tip:true}
 ],
 barista:[
  {question:"Alguien pide un café con espuma de estrella.",options:["Intento dibujar una estrella.","Le sirvo una nube sin avisar.","Le entrego una cuchara."],correct:0},
  {question:"La fila crece y alguien cambia su pedido.",options:["Respiro y confirmo la comanda.","Adivino lo que quería.","Me escondo tras la cafetera."],correct:0},
  {question:"Quiero una propina extra. ¿Qué hago?",options:["Hago una figura bonita y agradezco.","Le pongo espuma hasta la tapa.","Le cobro por sonreír."],correct:0,tip:true}
 ],
 librarian:[
  {question:"Un libro vuelve con una nota misteriosa.",options:["La entrego en el mostrador.","La uso de marcapáginas.","La escondo en otro libro."],correct:0},
  {question:"Alguien busca un libro que describe como azul y mágico.",options:["Busco pistas en el catálogo.","Le señalo cualquier estante.","Le digo que lo imagine."],correct:0},
  {question:"Quiero una propina por ayudar a un lector.",options:["Le recomiendo algo que encaje con sus gustos.","Le escondo el libro favorito.","Le cobro por cada página."],correct:0,tip:true}
 ],
 nurse_assistant:[
  {question:"El carrito de material chirría en cada curva.",options:["Aviso y lo organizo con el equipo.","Le pongo un cascabel.","Lo dejo en medio del pasillo."],correct:0},
  {question:"Una persona pide consejo médico.",options:["La acompaño y aviso al profesional.","Improviso una respuesta clínica.","Cambio de tema."],correct:0},
  {question:"Una familia agradece tu ayuda y ofrece dinero.",options:["Agradezco y sigo las normas del centro.","Acepto sin consultar.","Lo escondo en el carrito."],correct:0,tip:false}
 ],
 courier:[
  {question:"El GPS te manda a una fuente en medio del parque.",options:["Verifico la dirección del paquete.","Dejo el paquete a un pato.","Sigo al primer ciclista."],correct:0},
  {question:"Un perro amistoso quiere inspeccionar la caja.",options:["Confirmo la entrega con cuidado.","Le pido que firme.","Lo nombro repartidor."],correct:0},
  {question:"Quiero una propina por mi entrega. ¿Qué hago?",options:["Aviso al llegar y entrego con amabilidad.","Dejo el paquete en cualquier puerta.","Pido una propina por adelantado."],correct:0,tip:true}
 ],
 florist:[
  {question:"Una flor se cae justo al terminar el ramo.",options:["La acomodo y reviso el conjunto.","La nombro flor independiente.","La escondo bajo la cinta."],correct:0},
  {question:"El cliente cambia el color del ramo.",options:["Confirmo el nuevo diseño.","Me quedo con el ramo.","Elijo por sorteo."],correct:0},
  {question:"Quiero una propina por el ramo. ¿Qué hago?",options:["Añado una tarjeta cuidada y agradezco.","Le digo que las flores se ofenden.","Me llevo el jarrón."],correct:0,tip:true}
 ],
 firefighter:[
  {question:"En el simulacro, la alarma suena como una canción.",options:["Confirmo la señal con el equipo.","Empiezo a bailar.","La desconecto por molesta."],correct:0},
  {question:"El ejercicio cambia de plan a mitad del turno.",options:["Escucho la nueva indicación.","Sigo mi propio guion.","Me voy por café."],correct:0},
  {question:"El equipo recibe un agradecimiento.",options:["Lo comparto con todo el equipo.","Me atribuyo todo el mérito.","Pido dinero por cada aplauso."],correct:0,tip:false}
 ],
 security_guard:[
  {question:"Un maniquí aparece sentado en la entrada.",options:["Compruebo la situación antes de reportar.","Le pido su identificación.","Lo invito a la cafetería."],correct:0},
  {question:"La máquina expendedora hace un ruido sospechoso.",options:["Aviso y sigo la ronda.","La interrogo.","Le doy mi tarjeta."],correct:0},
  {question:"Alguien ofrece dinero para saltarse el registro.",options:["Rechazo la oferta y sigo las reglas.","Acepto y miro a otro lado.","Le pido que vuelva mañana."],correct:0,tip:false}
 ],
 construction_worker:[
  {question:"El plano parece un laberinto. ¿Qué haces?",options:["Pido revisar la leyenda con el equipo.","Giro el plano al azar.","Lo uso de mantel."],correct:0},
  {question:"Una pieza del proyecto parece de otro color.",options:["Confirmo el material antes de usarlo.","La pinto sin consultar.","La guardo en el bolsillo."],correct:0},
  {question:"Quiero una propina por mi ayuda. ¿Qué hago?",options:["Dejo el área ordenada y agradezco.","Pongo mi nombre en cada ladrillo.","Pido pago por mirar el plano."],correct:0,tip:true}
 ],
 observatory:[
  {question:"Dos estrellas parecen haberse cambiado de sitio.",options:["Compruebo el mapa celeste.","Les mando una queja.","Cambio el nombre de ambas."],correct:0},
  {question:"El telescopio muestra una nube con forma de conejo.",options:["Registro el hallazgo y lo comparto.","La declaro planeta.","Cierro el observatorio."],correct:0},
  {question:"Quiero reconocimiento por mi descubrimiento.",options:["Comparto el hallazgo y agradezco al equipo.","Me invento tres estrellas más.","Me quedo con el telescopio."],correct:0,tip:true}
 ],
 anomaly_mapper:[
  {question:"Un portal deja caer confeti sobre el mapa.",options:["Marco la zona y aviso al equipo.","Me pongo a bailar.","Dibujo una salida falsa."],correct:0},
  {question:"Las flechas del mapa cambian de dirección.",options:["Comparo las pistas antes de elegir.","Sigo la más brillante sin mirar.","Doy vuelta al mapa."],correct:0},
  {question:"Quiero una recompensa extra por el mapa.",options:["Entrego el informe claro y agradezco.","Oculto una ruta.","Le cobro al portal."],correct:0,tip:true}
 ],
 relic_restorer:[
  {question:"Una estatua antigua parece tener cosquillas.",options:["Documento el detalle y aviso al equipo.","Le hago cosquillas también.","La tapo con una sábana."],correct:0},
  {question:"Encuentras una etiqueta con una fecha imposible.",options:["La comparo con el catálogo.","La cambio por la fecha de hoy.","La tiro."],correct:0},
  {question:"Quiero una propina por mi restauración.",options:["Muestro el resultado y agradezco.","Le cuento que la brocha es famosa.","Me llevo la placa."],correct:0,tip:true}
 ],
 storm_listener:[
  {question:"El reporte anuncia lluvia de estrellas… y palomitas.",options:["Confirmo el dato antes de registrarlo.","Pido mantequilla.","Abro un paraguas de palomitas."],correct:0},
  {question:"Tres señales llegan al mismo tiempo.",options:["Las ordeno y aviso al equipo.","Elijo una al azar.","Apago el panel."],correct:0},
  {question:"Quiero reconocimiento por mi turno.",options:["Entrego el reporte claro y doy las gracias.","Añado truenos inventados.","Me quedo con el radar."],correct:0,tip:true}
 ]
};

const miningZones={surface:{label:"Mina superficial",pool:["copper_ore","crystal_shard","silver_ore"]},cavern:{label:"Mina de plata",pool:["silver_ore","gold_ore","crystal_shard"]},core:{label:"Galería profunda",pool:["gold_ore","ancient_gem","moonstone","crystal_shard"]}};
const miningChallenges=[{question:"La galería se divide en vetas señaladas por minerales.",options:["Sigues la marca del mineral del mapa","Eliges una veta sin revisar","Abandonas la galería"],correct:0},{question:"Encuentras fragmentos de distintos colores.",options:["Clasificas cada mineral por su símbolo","Mezclas todos los fragmentos","Los dejas en el suelo"],correct:0},{question:"Una veta antigua revela un sello luminoso.",options:["Resuelves el patrón rúnico","Ignoras las runas","Reclamas al azar"],correct:0}];
const miningBossChallenges=[{question:"El gólem de cristal protege la cámara.",options:["Resuelves el patrón de runas","Eliges símbolos al azar","Abandonas la cámara"],correct:0},{question:"Tres cristales se iluminan en orden.",options:["Repites el orden del mural","Pulsas todos a la vez","Ignoras la secuencia"],correct:0},{question:"El sello del guardián comienza a brillar.",options:["Seleccionas el símbolo de la pista","Cambias todos los símbolos","Te marchas"],correct:0}];
const archeryChallenges=[{question:"Las dianas muestran tres colores. ¿Qué medalla corresponde al sello azul?",options:["La medalla azul","La medalla dorada","La medalla violeta"],correct:0},{question:"El tablero mágico enciende los anillos en una secuencia.",options:["Azul, plata, azul","Dorado, rojo, verde","Violeta, violeta, negro"],correct:0},{question:"La última diana cambia su símbolo.",options:["Eliges el anillo que coincide con la runa","Seleccionas cualquier anillo","Cierras el tablero"],correct:0}];
const archeryBossChallenges=[{question:"El guardián activa un tablero de luz.",options:["Resuelves la combinación de runas","Seleccionas símbolos al azar","Abandonas el desafío"],correct:0},{question:"Aparecen tres anillos encantados.",options:["Identificas el anillo que repite el patrón","Eliges uno sin pistas","Ignoras el tablero"],correct:0},{question:"La diana final muestra una constelación.",options:["Seleccionas la constelación indicada","Cambias todos los símbolos","Te retiras"],correct:0}];
const fishingZones={river:{label:"Río de los Sauces",pool:["river_fish","river_trout","silver_salmon","golden_koi"]},lake:{label:"Lago Espejo",pool:["river_trout","crystal_carp","golden_koi","moon_jelly"]},deep:{label:"Aguas profundas",pool:["silver_salmon","moon_jelly","star_whale","moonstone"]}};
const fishingChallenges=[
 {question:"La corriente se acelera. ¿Dónde colocas el anzuelo?",options:["Junto a las piedras tranquilas","En medio del remolino","Fuera del agua"],correct:0},
 {question:"Ves una sombra bajo el reflejo de la luna.",options:["Esperas a que se acerque y recoges con calma","Tiras de golpe","Cambias de zona inmediatamente"],correct:0},
 {question:"La caña vibra dos veces y luego queda quieta.",options:["Esperas la tercera señal","Recoges sin esperar","Sueltas la caña"],correct:0}
];
const bossChallenges=[
 {question:"El guardián de las aguas despierta. ¿Qué haces?",options:["Observas su ritmo y esperas la señal","Te precipitas sin mirar","Abandonas la expedición"],correct:0},
 {question:"Una corriente brillante bloquea el paso.",options:["Sigues las marcas luminosas","Ignoras todas las señales","Te quedas inmóvil"],correct:0},
 {question:"El guardián deja caer una perla antigua.",options:["La recoges cuando el agua se calma","La persigues a ciegas","La dejas caer al fondo"],correct:0}
];
const missionChallenges={
 crime:[{question:"El mapa antiguo muestra tres símbolos. ¿Cuál coincide con la marca del pergamino?",options:["La estrella azul","El círculo vacío","La hoja roja"],correct:0},{question:"Una puerta encantada responde a una secuencia de luces.",options:["Azul, dorado, azul","Rojo, rojo, negro","Verde, negro, rojo"],correct:0},{question:"El guardián ofrece un último acertijo.",options:["La respuesta está en las pistas anteriores","Elegir al azar","Ignorar el acertijo"],correct:0}],
 prank:[{question:"El festival está por comenzar. ¿Qué preparas primero?",options:["Una sorpresa de confeti y música","Una broma que asuste a todos","Cancelar la celebración"],correct:0},{question:"La banda está lista, pero falta la señal.",options:["Esperas el compás acordado","Interrumpes la canción","Te marchas"],correct:0},{question:"La sorpresa salió bien. ¿Cómo cierras el evento?",options:["Agradeces y repartes dulces","Dejas todo desordenado","Apagas las luces"],correct:0}],
 vault:[{question:"La bóveda muestra tres runas: sol, luna y estrella.",options:["Sigues el orden grabado en la pared","Pulsas todas a la vez","Eliges una al azar"],correct:0},{question:"El segundo acertijo habla de la luz que aparece de noche.",options:["La luna","El sol","La antorcha"],correct:0},{question:"La cerradura final pide la runa que guía a los viajeros.",options:["La estrella","La piedra","La nube"],correct:0}],
 museum:[{question:"La vitrina vacía conserva polvo con forma de espiral.",options:["Revisas las pistas de la exposición","Cierras el museo","Acusas al primer visitante"],correct:0},{question:"Una etiqueta menciona una fecha y una constelación.",options:["Buscas la sala de astronomía","Vas a la cafetería","Ignoras la etiqueta"],correct:0},{question:"Encuentras la pieza en una sala de restauración.",options:["Avisas al equipo del museo","Te la guardas","La cambias de sitio"],correct:0}]
};
const JOB_SHIFT_OPENERS = {
 maid:["La escoba está convencida de que hoy le toca ser supervisora. No le discutas: tiene más antigüedad que tú.","El cliente dejó una lista de tareas y un dibujo de un gato con casco. El dibujo parece tener prioridades propias."],
 gardener:["Una margarita ha sido elegida portavoz del jardín y exige que la rieguen primero.","El caracol del invernadero vuelve a llevarse las etiquetas. Ya tiene más expedientes que el encargado."],
 plumber:["El grifo del pasillo silba cada vez que pasas. Recursos Humanos insiste en que no es una señal.","Una tubería hace sonidos de trompeta y el cliente quiere saber si puede pedir canciones."],
 blacksmith:["El yunque amaneció con una nota que dice «hoy no». El carbón, por suerte, sí vino a trabajar.","Un gnomo pidió una pieza diminuta y trajo un plano de tamaño póster. El taller está intentando no reírse."],
 tailor:["El maniquí apareció con una bufanda distinta. Nadie lo vio moverse, pero todos sospechan de él.","Una clienta quiere un botón que combine con su estado de ánimo. El muestrario está preocupado."],
 electrician:["El interruptor de la sala hace un pequeño efecto dramático cada vez que lo encienden.","Una lámpara parpadea como si intentara comunicarse en código morse. El equipo solo entiende café."],
 mechanic:["El coche del día hace un ruido que suena sospechosamente a pato. El cliente asegura que antes no lo hacía.","La caja de herramientas está ordenada por colores… y alguien cambió el arcoíris de sitio."],
 baker:["La masa ha subido tanto que el panadero la trata como a una celebridad invitada.","El horno está de buen humor, pero solo acepta pedidos escritos con buena letra."],
 barista:["Un cliente pidió un café con espuma, canela y «un poquito de universo». La cafetera está pensándolo.","La fila avanza al ritmo de una cucharita golpeando una taza. Nadie sabe quién empezó."],
 librarian:["Un libro se ha cambiado de estante durante la noche y dejó una nota que dice «necesitaba otro ambiente».","En la biblioteca hay un lector que devuelve los libros con reseñas de cinco estrellas y dibujos de patitos."],
 nurse_assistant:["El carrito de material chirría como si quisiera participar en la conversación. El equipo ya le puso nombre.","Una caja de guantes apareció etiquetada como «para manos con prisa». Hoy toca organizarlo todo con calma."],
 courier:["El GPS propone entregar un paquete en «la esquina de siempre». Hay doce esquinas y ninguna se llama así.","Un pato parece seguir la ruta de reparto. No está contratado, pero conoce atajos."],
 florist:["Un ramo pidió salir en la foto del catálogo. La flor más alta está posando desde hace diez minutos.","Una clienta quiere flores que digan «gracias» sin parecer demasiado formales. El ramo está negociando."],
 firefighter:["La alarma del simulacro tiene un tono tan pegadizo que el equipo casi la tararea.","El ejercicio de hoy incluye una nube de humo de utilería con una personalidad bastante teatral."],
 security_guard:["El maniquí de la entrada ha cambiado de postura. Nadie admite haberlo movido.","La máquina expendedora lleva tres rondas haciendo ruidos misteriosos. Se sospecha que quiere un descanso."],
 construction_worker:["El plano parece un mapa del tesoro y alguien dibujó una X sobre la cafetería.","Un ladrillo tiene una etiqueta que dice «frágil: sueños de arquitecto». El equipo no sabe quién la puso."],
 observatory:["Una constelación parece un conejo sosteniendo una taza. El telescopio exige que la registren.","El mapa celeste tiene una estrella nueva llamada provisionalmente «Punto de luz que nadie pidió»."],
 anomaly_mapper:["El portal de hoy devuelve confeti y una nota que dice «vuelva mañana». El mapa no sabe qué hacer con eso.","Una brújula apunta a la cafetería. Puede ser una anomalía o una pista demasiado honesta."],
 relic_restorer:["La reliquia de hoy tiene una pegatina que dice «no tocar, ya me restauré sola».","Una estatua parece haberse girado dos grados. El equipo ha decidido no discutir con ella."],
 storm_listener:["El radar detectó una nube con forma de tostada. La meteorología insiste en que es una observación válida.","Las señales de hoy llegan con un ritmo casi musical. El panel necesita subtítulos."]
};
const ACTIVITY_OPENERS = {
 mine:["La veta parece esconder algo brillante y, con suerte, no una factura de mantenimiento.","El pico está listo. La montaña ha pedido que no le hagan cosquillas."],
 fish:["El agua está tranquila; algo bajo la superficie acaba de hacer una burbuja con mucha actitud.","La caña vibra y el pez parece estar evaluando tu currículum."],
 gather:["El bosque dejó pequeñas pistas entre las hojas. Una ardilla parece estar supervisando la expedición.","La cesta está vacía, pero el bosque tiene otros planes para ti."],
 archery:["La diana encantada se mueve un poquito, solo para comprobar si estás atento.","El tablero de tiro ha encendido sus runas. No le gusta que le silben."],
 crime:["La misión ficticia viene con acertijos, pistas y un plan que parece dibujado en una servilleta.","El misterio de hoy tiene más giros que un camino de montaña. Sigue las pistas del juego."],
 prank:["El festival necesita una sorpresa simpática y un equipo que sepa recoger el confeti después.","La organización del festival te ha dado una caja de serpentinas y demasiada confianza."],
 vault:["La bóveda presenta un acertijo nuevo. La cerradura asegura que esta vez sí es el último.","Tres runas brillan en la puerta. Una parece estar haciéndote ojitos."],
 museum:["El museo recibió una pista extraña y el personal ha empezado a mirar las vitrinas con sospecha.","Una etiqueta cambió de lugar. El museo solicita una investigación con mucha paciencia."]
};
const actionEvents={
 archery:["🏹 ¡La diana tiene opinión propia!","Las runas cambiaron de sitio y el tablero espera que descifres su patrón. Si aciertas, habrá medalla."],
 work:["🧰 ¡Tu turno acaba de desbloquear una escena extra!","Una tarea inesperada cayó sobre el escritorio. Resuelve tres situaciones rápidas y comprueba si cae una propina."],
 mine:["💎 ¡La montaña escondía un secreto!","Una veta peculiar dejó pistas entre los minerales. Observa los símbolos para reclamar el hallazgo."],
 fish:["🐟 ¡Algo está jugando con el anzuelo!","Una silueta curiosa se acerca a la superficie. Lee las señales y recoge con calma."],
 gather:["🌿 ¡El bosque dejó una nota!","Hay un recurso poco común entre las hojas. Sigue las pistas antes de que la ardilla se lo lleve."],
 crime:["🕵️ ¡Caso ficticio: el misterio de la caja vacía!","La aventura de acertijos cambió de rumbo. Ordena las pistas y resuelve la secuencia del juego."]
};
jobChallenges.observatory=[{question:"El mapa celeste muestra una constelación desplazada.",options:["Actualizas la carta y registras el cambio","Borras la observación","Cambias la fecha sin comprobar"],correct:0},{question:"Dos estrellas parecen tener el mismo brillo.",options:["Comparas las mediciones del registro","Anotas un dato al azar","Ignoras el instrumento"],correct:0},{question:"La última señal coincide con el catálogo antiguo.",options:["Guardas el hallazgo con su referencia","Reemplazas el catálogo entero","Cierras el observatorio"],correct:0}];
jobChallenges.anomaly_mapper=[{question:"El mapa de la expedición cambia sus símbolos.",options:["Sigues las pistas y reconstruyes el patrón","Eliges una ruta al azar","Ignoras las marcas"],correct:0},{question:"Una puerta astral muestra cuatro luces.",options:["Repites la combinación indicada en el diario","Pulsas todas a la vez","Te inventas una clave"],correct:0},{question:"La ruta segura queda marcada en el mapa.",options:["Registras las coordenadas ficticias y regresas","Borras el mapa","Dejas la misión incompleta"],correct:0}];
jobChallenges.relic_restorer=[{question:"Una reliquia tiene una etiqueta ilegible.",options:["La comparas con el inventario histórico","La renombras sin revisar","La guardas sin registrar"],correct:0},{question:"Dos piezas parecen pertenecer al mismo conjunto.",options:["Compruebas sus marcas antes de unirlas","Las pegas de inmediato","Las intercambias"],correct:0},{question:"La ficha de conservación está completa.",options:["Archivas el trabajo y actualizas el catálogo","Ocultas la ficha","La entregas vacía"],correct:0}];
jobChallenges.storm_listener=[{question:"Una aurora ficticia muestra tres pulsos de luz.",options:["Anotas el orden y comparas el patrón","Ignoras el fenómeno","Cambias el registro"],correct:0},{question:"El cielo presenta una señal irregular.",options:["Esperas otra lectura y confirmas el dato","Das la alerta sin comprobar","Cierras el panel"],correct:0},{question:"El mapa indica que el fenómeno terminó.",options:["Guardas el informe y cobras la misión","Borras el informe","Dejas el turno abierto"],correct:0}];
function startWorkSession(g,uid,u){
 const jobId=String(u.job?.id||""),job=JOB_CATALOG[jobId];
 if(!job)return null;
 const pools={maid:["sealed_letter","blue_flower","honey_bread"],blacksmith:["iron_ingot","silver_ore"],baker:["honey_bread","sealed_letter"],gardener:["blue_flower","forest_herb"],courier:["sealed_letter","parcel"],barista:["honey_bread","river_fish"],librarian:["sealed_letter","starlight_relic"],tailor:["parcel","blue_flower"],florist:["blue_flower","forest_herb"],plumber:["iron_ingot","copper_ore"],electrician:["iron_ingot","crystal_shard"],mechanic:["iron_ingot","silver_ore"],nurse_assistant:["sealed_letter","honey_bread"],firefighter:["iron_ingot","sealed_letter"],security_guard:["sealed_letter","parcel"],construction_worker:["iron_ingot","copper_ore"],observatory:["moonstone","starlight_shard","sealed_letter"],anomaly_mapper:["ancient_gem","moonstone","rune_fragment"],relic_restorer:["ancient_gem","starlight_relic","crystal_shard"],storm_listener:["starlight_shard","moonstone","star_whale"]};
 const openers = JOB_SHIFT_OPENERS[jobId] || [];
 const sceneOpener = openers.length
   ? openers[Math.floor(Math.random() * openers.length)]
   : "Hoy hay una pequeña sorpresa esperando al otro lado del mostrador.";
 const intro = "Otra jornada… no viniste por amor al uniforme, viniste por los Bolts. Resuelve tres situaciones cortas desde tu lado del trabajo. Elige A, B o C; una de ellas puede darte una propina extra.\n\n" + sceneOpener;
 const s=start(g,uid,"work","Tu turno · "+job.emoji+" "+job.name,intro,pools[jobId]||pools.maid,jobChallenges[jobId]||jobChallenges.maid);
 s.jobId=jobId;
 s.mode="quiz";
 s.tipEarned=false;
 return s;
}
function reward(u,id){const c=rollCondition(u);add(u,id,c);return items[id].emoji+" **"+items[id].name+conditionName(c)+"**";}
function normalCount(u,id){return (u.inventory[id]||[]).filter(s=>s.condition==="normal").reduce((n,s)=>n+(Number(s.amount)||0),0);}
function upgradeTool(u,target){
 const defs={rod:{key:"rodLevel",kit:"rod_upgrade_kit",material:"iron_ingot",amount:2,cost:500,name:"Caña"},pickaxe:{key:"pickaxeLevel",kit:"pickaxe_upgrade_kit",material:"copper_ore",amount:2,cost:500,name:"Pico"},bag:{key:"bagLevel",kit:"bag_upgrade_kit",material:"forest_herb",amount:2,cost:450,name:"Bolsa"},bow:{key:"bowLevel",kit:"bow_upgrade_kit",material:"rune_fragment",amount:2,cost:550,name:"Arco rúnico"}};
 const d=defs[target];if(!d)return "Herramienta no válida. Usa rod, pickaxe, bag o bow.";
 u.upgrades||={};u.upgrades[d.key]??=0;
 if(u.upgrades[d.key]>=3)return "✨ "+d.name+" ya alcanzó el nivel máximo.";
 if(normalCount(u,d.kit)<1||normalCount(u,d.material)<d.amount||u.coins<d.cost)return "Necesitas 1 "+items[d.kit].name+", "+d.amount+" "+items[d.material].name+" y "+fmt(d.cost)+" monedas.";
 take(u,d.kit,"normal");for(let i=0;i<d.amount;i++)take(u,d.material,"normal");u.coins-=d.cost;u.upgrades[d.key]++;
 return "✨ ¡"+d.name+" mejorado! Nivel **"+u.upgrades[d.key]+"/3**. Sus recompensas y hallazgos han mejorado.";
}
function chooseReward(session,u){
 const r=Math.random();
 if(session.type==="mine"){const level=Math.max(0,Math.min(3,Number(u?.upgrades?.pickaxeLevel)||0));if(r<.05+level*.055)return ["silver_ore","gold_ore","crystal_shard","ancient_gem"][Math.min(3,Math.floor(Math.random()*(1+level)))];}
  if(session.type==="archery"){const level=Math.max(0,Math.min(3,Number(u?.upgrades?.bowLevel)||0));const boosted=Number(u?.boosts?.archeryUntil||0)>Date.now();if(r<.05+level*.05+(boosted?0.12:0))return Math.random()<0.55?"rune_fragment":"target_medal";}
 if(session.type==="gather"&&r<.05+(Number(u?.upgrades?.bagLevel)||0)*.05)return Math.random()<.5?"forest_herb":"moonstone";
 if(session.type==="mine"&&r<.12)return "starlight_shard";
 if(session.type==="gather"&&r<.22)return ["silk_thread","enchanted_wood","moon_dust"][Math.floor(Math.random()*3)];
 if(Number(u?.boosts?.luckUntil||0)>Date.now()&&r<.30)return ["ancient_gem","starlight_relic","cracked_crown","moonstone"][Math.floor(Math.random()*4)];
 if(session.type==="fish"){
  const boosted=Number(u?.boosts?.fishUntil||0)>Date.now();
  const rod=Math.max(0,Math.min(3,Number(u?.upgrades?.rodLevel)||0));
  const rareChance=(.04+rod*.035+(boosted ? 0.16 : 0)+(session.boss ? 0.12 : 0))*(getRaceModifiers(u.userId).activityMultipliers?.fish||1);
  if(r<.006+rod*.003)return "star_whale";
  if(r<rareChance)return ["moon_jelly","crystal_carp","silver_salmon","golden_koi"][Math.floor(Math.random()*4)];
 }
 if(r<.01)return "cracked_crown";
 if(r<.035)return "starlight_relic";
 return session.pool[Math.floor(Math.random()*session.pool.length)];
}


function auctionServer(guildId){
 const data=guild(guildId);data.auctions=Array.isArray(data.auctions)?data.auctions:[];
 const maxId=data.auctions.reduce((max,item)=>Math.max(max,Number(item.id)||0),0);
 data.nextAuctionId=Math.max(maxId+1,Number(data.nextAuctionId)||1);return data;
}
function settleExpiredAuctions(guildId,now=Date.now()){
 const data=auctionServer(guildId);let changed=false;
 for(const auction of data.auctions){
  if(auction.status!=="active"||Number(auction.endsAt)>now)continue;
  const seller=user(guildId,String(auction.sellerId)),quantity=Math.max(1,Math.min(20,Number(auction.quantity)||1));
  if(auction.highestBidderId&&Number(auction.highestBid)>0){
   const buyer=user(guildId,String(auction.highestBidderId));
   for(let n=0;n<quantity;n++)add(buyer,auction.itemId,auction.condition||"normal");
   seller.coins=Math.min(BANK_LIMIT,Number(seller.coins||0)+Number(auction.highestBid));auction.status="sold";
  }else{
   for(let n=0;n<quantity;n++)add(seller,auction.itemId,auction.condition||"normal");auction.status="expired";
  }
  auction.completedAt=now;changed=true;
 }return changed;
}
function runAuctionCommand(guildId,userId,request={}){
 const data=auctionServer(guildId);settleExpiredAuctions(guildId);
 const wallet=user(guildId,String(userId)),sub=String(request.sub||"list").toLowerCase();
 if(sub==="list"||sub==="lista"){
  const rows=data.auctions.filter(item=>item.status==="active").sort((a,b)=>Number(a.endsAt)-Number(b.endsAt)).slice(0,15);
  if(!rows.length)return "No hay subastas activas en este servidor. Puedes publicar un objeto con /auction create.";
  return rows.map(item=>{
   const current=Number(item.highestBid)>0?Number(item.highestBid):Number(item.startingPrice),minimum=Number(item.highestBid)>0?Number(item.highestBid)+1:Number(item.startingPrice);
   return "**#"+item.id+" · "+(Number(item.quantity)||1)+" × "+(items[item.itemId]?.name||item.itemId)+"**\nPuja actual: **"+fmt(current)+" Bolts** · Siguiente mínima: **"+fmt(minimum)+" Bolts**\nVendedor: <@"+item.sellerId+"> · Finaliza <t:"+Math.ceil(Number(item.endsAt)/1000)+":R>";
  }).join("\n\n");
 }
 if(sub==="create"||sub==="crear"){
  if(!guildId||guildId==="dm")return "Las subastas solo funcionan dentro de un servidor.";
  const itemId=resolveEconomyItemId(request.item),item=itemId?items[itemId]:null,quantity=Math.max(1,Math.min(20,Math.floor(Number(request.quantity)||1))),startingPrice=Math.floor(Number(request.startingPrice)),durationMinutes=Math.max(5,Math.min(1440,Math.floor(Number(request.durationMinutes)||60)));
  if(!itemId||!item)return "No reconozco ese objeto. Usa su ID numérico o consulta tu inventario.";
  if(itemId==="bolts"||item.category==="currency")return "Ese objeto no se puede subastar.";
  if(!Number.isSafeInteger(startingPrice)||startingPrice<1||startingPrice>1000000)return "El precio inicial debe estar entre 1 y 1.000.000 Bolts.";
  if(normalCount(wallet,itemId)<quantity)return "No tienes suficientes unidades normales de **"+item.name+"** para publicar la subasta.";
  for(let n=0;n<quantity;n++)take(wallet,itemId,"normal");
  const auction={id:data.nextAuctionId++,guildId:String(guildId),sellerId:String(userId),itemId,quantity,condition:"normal",startingPrice,highestBid:0,highestBidderId:null,createdAt:Date.now(),endsAt:Date.now()+durationMinutes*60000,status:"active"};
  data.auctions.push(auction);
  return "Subasta **#"+auction.id+"** creada: **"+quantity+" × "+item.name+"**.\nPrecio inicial: **"+fmt(startingPrice)+" Bolts** · Duración: **"+durationMinutes+" minutos**.\nLos objetos quedan reservados hasta el cierre.";
 }
 if(sub==="bid"||sub==="pujar"){
  const auction=data.auctions.find(item=>Number(item.id)===Number(request.auctionId)&&item.status==="active");
  if(!auction)return "No existe una subasta activa con ese número.";
  if(Number(auction.endsAt)<=Date.now()){settleExpiredAuctions(guildId);return "La subasta ya terminó. Consulta las subastas activas.";}
  if(String(auction.sellerId)===String(userId))return "No puedes pujar por un artículo que tú mismo publicaste.";
  const amount=Math.floor(Number(request.amount)),previousBid=Number(auction.highestBid)||0,minimum=previousBid>0?previousBid+1:Number(auction.startingPrice);
  if(!Number.isSafeInteger(amount)||amount<minimum||amount>1000000)return "La puja debe ser al menos **"+fmt(minimum)+" Bolts** y no superar 1.000.000.";
  const sameBidder=String(auction.highestBidderId||"")===String(userId),required=sameBidder?amount-previousBid:amount;
  if(wallet.coins<required)return "No tienes suficientes Bolts para realizar esa puja.";
  wallet.coins-=required;
  if(auction.highestBidderId&&!sameBidder){const oldWallet=user(guildId,String(auction.highestBidderId));oldWallet.coins=Math.min(BANK_LIMIT,Number(oldWallet.coins||0)+previousBid);}
  auction.highestBid=amount;auction.highestBidderId=String(userId);auction.updatedAt=Date.now();
  return "Puja registrada en la subasta **#"+auction.id+"** por **"+fmt(amount)+" Bolts**. Si otra persona supera tu oferta, el saldo reservado se te devolverá.";
 }
 if(sub==="cancel"||sub==="cancelar"){
  const auction=data.auctions.find(item=>Number(item.id)===Number(request.auctionId)&&item.status==="active");
  if(!auction)return "No existe una subasta activa con ese número.";
  if(String(auction.sellerId)!==String(userId))return "Solo quien publicó la subasta puede cancelarla.";
  if(auction.highestBidderId)return "No puedes cancelar una subasta que ya recibió pujas.";
  for(let n=0;n<Math.min(20,Number(auction.quantity)||1);n++)add(wallet,auction.itemId,auction.condition||"normal");
  auction.status="cancelled";auction.completedAt=Date.now();return "Subasta **#"+auction.id+"** cancelada. Los objetos volvieron a tu inventario.";
 }
 return "Usa /auction list, /auction create, /auction bid o /auction cancel.";
}
export const economySlashCommands=[
 new SlashCommandBuilder().setName("balance").setDescription("🪙 Consulta tu saldo global de Bolts."),
 new SlashCommandBuilder().setName("inventory").setDescription("🎒 Consulta los objetos de tu inventario global."),
 new SlashCommandBuilder().setName("wordgame").setDescription("🔤 Resuelve un desafío de palabras."),
 new SlashCommandBuilder().setName("mine").setDescription("⛏️ Explora una galería y consigue minerales.").addStringOption(o=>o.setName("area").setDescription("Elige una zona minera.").setRequired(false).addChoices({name:"Mina superficial",value:"surface"},{name:"Mina de plata",value:"cavern"},{name:"Galería profunda",value:"core"})),
 new SlashCommandBuilder().setName("archery").setDescription("🏹 Resuelve desafíos de dianas."),
 new SlashCommandBuilder().setName("fish").setDescription("🎣 Explora aguas y encuentra peces raros.").addStringOption(o=>o.setName("area").setDescription("Elige una zona de pesca.").setRequired(false).addChoices({name:"Río de los Sauces",value:"river"},{name:"Lago Espejo",value:"lake"},{name:"Aguas profundas",value:"deep"})),
 new SlashCommandBuilder().setName("gather").setDescription("🌿 Reúne recursos y hallazgos del bosque."),
 new SlashCommandBuilder().setName("shop").setDescription("🛍️ Explora objetos, muebles y accesorios.").addStringOption(o=>o.setName("category").setDescription("Filtra los artículos por categoría.").setRequired(false).addChoices({name:"Todos",value:"all"},{name:"Herramientas",value:"tools"},{name:"Consumibles",value:"consumables"},{name:"Personalización",value:"cosmetics"},{name:"Materiales",value:"materials"},{name:"Coleccionables",value:"collectibles"},{name:"Cajas",value:"crates"},{name:"Vivienda",value:"housing"},{name:"Avatares",value:"avatar"})),
 new SlashCommandBuilder().setName("buy").setDescription("🪙 Compra un artículo con Bolts.").addStringOption(o=>o.setName("item").setDescription("ID numérico o nombre del artículo.").setRequired(true)),
 new SlashCommandBuilder().setName("sell").setDescription("💰 Vende objetos de tu inventario."),
 new SlashCommandBuilder().setName("daily").setDescription("🎁 Reclama tu recompensa diaria."),
 new SlashCommandBuilder().setName("coin-leaderboard").setDescription("🏆 Consulta la clasificación económica."),
 new SlashCommandBuilder().setName("market").setDescription("🌙 Configura el canal del mercado nocturno.")
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand(s=>s.setName("channel").setDescription("Configura el canal de anuncios.").addChannelOption(o=>o.setName("channel").setDescription("Canal donde se publicarán los avisos.").setRequired(true))),
 new SlashCommandBuilder().setName("bank").setDescription("🏦 Consulta y administra tu banco global.")
  .addSubcommand(s=>s.setName("balance").setDescription("Consulta tu billetera y banco."))
  .addSubcommand(s=>s.setName("deposit").setDescription("Deposita Bolts.").addIntegerOption(o=>o.setName("amount").setDescription("Cantidad de Bolts que quieres depositar.").setMinValue(1).setMaxValue(BANK_LIMIT).setRequired(true)))
  .addSubcommand(s=>s.setName("withdraw").setDescription("Retira Bolts.").addIntegerOption(o=>o.setName("amount").setDescription("Cantidad de Bolts que quieres retirar.").setMinValue(1).setMaxValue(BANK_LIMIT).setRequired(true))),
 new SlashCommandBuilder().setName("craft").setDescription("🧵 Fabrica objetos especiales con materiales.")
  .addSubcommand(s=>s.setName("recipes").setDescription("Consulta las recetas disponibles."))
  .addSubcommand(s=>s.setName("make").setDescription("Fabrica el objeto elegido.").addStringOption(o=>o.setName("recipe").setDescription("Elige una receta.").setRequired(true).addChoices({name:"Lámpara de mesa",value:"moon_lantern"},{name:"Máscara decorativa",value:"fox_mask"},{name:"Marco minimalista",value:"lunar_profile_frame"},{name:"Llave pequeña",value:"small_key"},{name:"Llave reforzada",value:"security_key"}))),
 new SlashCommandBuilder().setName("missions").setDescription("📜 Consulta misiones diarias y semanales.")
  .addSubcommand(s=>s.setName("view").setDescription("Revisa el progreso de tus misiones."))
  .addSubcommand(s=>s.setName("claim").setDescription("🎁 Reclama una misión completada.").addStringOption(o=>o.setName("period").setDescription("Elige el periodo de la misión.").setRequired(true).addChoices({name:"Daily",value:"daily"},{name:"Weekly",value:"weekly"}))),
 new SlashCommandBuilder().setName("collection").setDescription("🏅 Consulta tus colecciones."),
 new SlashCommandBuilder().setName("use").setDescription("🎁 Usa consumibles u objetos y abre cajas.")
  .addStringOption(o=>o.setName("item").setDescription("Selecciona un objeto por su ID numérico.").setRequired(true).addChoices(
   ...["mystery_crate","supply_crate","locked_toolbox","locked_case","festival_bento","lucky_tea","expedition_pass"].map(id=>({name:("ID "+itemDisplayId(id)+" · "+items[id].name).slice(0,100),value:itemDisplayId(id)}))
  )),
 new SlashCommandBuilder().setName("upgrade").setDescription("🧰 Mejora tus herramientas.")
  .addSubcommand(s=>s.setName("rod").setDescription("Mejora tu caña de pescar."))
  .addSubcommand(s=>s.setName("pickaxe").setDescription("Mejora tu pico de minería."))
  .addSubcommand(s=>s.setName("bag").setDescription("Mejora tu bolsa de exploración."))
  .addSubcommand(s=>s.setName("bow").setDescription("Mejora tu arco rúnico.")),
 new SlashCommandBuilder().setName("boost").setDescription("✨ Activa una ventaja temporal.")
  .addSubcommand(s=>s.setName("luck").setDescription("Aumenta la posibilidad de objetos benditos."))
  .addSubcommand(s=>s.setName("fishing").setDescription("Atrae peces raros durante 30 minutos."))
  .addSubcommand(s=>s.setName("archery").setDescription("Mejora los desafíos de dianas durante 30 minutos.")),
 new SlashCommandBuilder().setName("work").setDescription("💼 Consulta y administra tu empleo.")
  .addSubcommand(s=>s.setName("list").setDescription("Explora los trabajos y sus condiciones."))
  .addSubcommand(s=>s.setName("apply").setDescription("Solicita el puesto elegido.").addStringOption(o=>o.setName("job").setDescription("Elige el empleo que quieres solicitar.").setRequired(true).addChoices({name:"Personal de limpieza",value:"maid"},{name:"Herrero",value:"blacksmith"},{name:"Panadero",value:"baker"},{name:"Jardinero",value:"gardener"},{name:"Mensajero",value:"courier"},{name:"Barista",value:"barista"},{name:"Bibliotecario",value:"librarian"},{name:"Sastre",value:"tailor"},{name:"Florista",value:"florist"},{name:"Fontanero",value:"plumber"},{name:"Electricista",value:"electrician"},{name:"Mecánico automotriz",value:"mechanic"},{name:"Auxiliar de enfermería",value:"nurse_assistant"},{name:"Bombero",value:"firefighter"},{name:"Guardia de seguridad",value:"security_guard"},{name:"Obrero de construcción",value:"construction_worker"})))
  .addSubcommand(s=>s.setName("shift").setDescription("🧩 Inicia un turno interactivo."))
  .addSubcommand(s=>s.setName("status").setDescription("Consulta tu empleo, pago y próximo turno."))
  .addSubcommand(s=>s.setName("resign").setDescription("Renuncia a tu empleo actual.")),
 new SlashCommandBuilder().setName("house").setDescription("🏡 Compra, visita y personaliza tu casa virtual.")
  .addSubcommand(s=>s.setName("view").setDescription("🔗 Obtén el enlace para ver tu casa."))
  .addSubcommand(s=>s.setName("catalog").setDescription("Consulta las viviendas disponibles."))
  .addSubcommand(s=>s.setName("buy").setDescription("Compra tu primera vivienda con Bolts.").addStringOption(o=>o.setName("type").setDescription("Elige tu vivienda.").setRequired(true).addChoices({name:"Casa pequeña · 6,500 Bolts",value:"cottage"},{name:"Apartamento · 14,500 Bolts",value:"apartment"},{name:"Ático · 32,000 Bolts",value:"observatory"})))
  .addSubcommand(s=>s.setName("invite").setDescription("💌 Invita a una amistad a visitar tu casa.").addUserOption(o=>o.setName("user").setDescription("Persona a la que quieres invitar.").setRequired(true)))
  .addSubcommand(s=>s.setName("privacy").setDescription("Configura quién puede visitar tu casa.").addStringOption(o=>o.setName("visibility").setDescription("Elige pública o solo por invitación.").setRequired(true).addChoices({name:"Pública",value:"public"},{name:"Solo con invitación",value:"private"}))),
 new SlashCommandBuilder().setName("auction").setDescription("Subasta objetos a otros miembros usando Bolts del juego.")
  .addSubcommand(s=>s.setName("list").setDescription("Consulta las subastas activas de este servidor."))
  .addSubcommand(s=>s.setName("create").setDescription("Publica objetos de tu inventario en una subasta.")
   .addStringOption(o=>o.setName("item").setDescription("ID numérico o nombre del objeto.").setRequired(true))
   .addIntegerOption(o=>o.setName("starting_price").setDescription("Precio inicial en Bolts.").setMinValue(1).setMaxValue(1000000).setRequired(true))
   .addIntegerOption(o=>o.setName("quantity").setDescription("Cantidad de objetos (1–20).").setMinValue(1).setMaxValue(20))
   .addIntegerOption(o=>o.setName("duration_minutes").setDescription("Duración en minutos (5–1.440).").setMinValue(5).setMaxValue(1440)))
  .addSubcommand(s=>s.setName("bid").setDescription("Realiza o mejora tu puja por una subasta.")
   .addIntegerOption(o=>o.setName("auction_id").setDescription("Número de la subasta.").setMinValue(1).setRequired(true))
   .addIntegerOption(o=>o.setName("amount").setDescription("Tu oferta total en Bolts.").setMinValue(1).setMaxValue(1000000).setRequired(true)))
  .addSubcommand(s=>s.setName("cancel").setDescription("Cancela una subasta tuya que todavía no tiene pujas.")
   .addIntegerOption(o=>o.setName("auction_id").setDescription("Número de la subasta.").setMinValue(1).setRequired(true))),
 ...["crime","prank","courier","vault","museum"].map(name=>new SlashCommandBuilder().setName(name).setDescription(({crime:"Emprende una actividad de aventura.",prank:"Prepara una actividad de entretenimiento.",courier:"Realiza un encargo.",vault:"Resuelve un desafío de lógica.",museum:"Consulta la actividad del museo."})[name]))
].map(x=>x.toJSON());

export async function handleEconomySlash(i){
 if(!i.isChatInputCommand())return false;
 const ephemeral=i.context!==1;
 const g=i.guildId||"dm";user(g,i.user.id);await recordGlobalEconomyIdentity(i.user);
 if(i.commandName==="auction"){
  if(!i.guildId){await i.reply({content:"Las subastas solo funcionan dentro de un servidor.",ephemeral:true});return true;}
  const sub=i.options.getSubcommand(),result=runAuctionCommand(i.guildId,i.user.id,{sub,item:i.options.getString("item"),quantity:i.options.getInteger("quantity")||1,startingPrice:i.options.getInteger("starting_price"),durationMinutes:i.options.getInteger("duration_minutes")||60,auctionId:i.options.getInteger("auction_id"),amount:i.options.getInteger("amount")});
  await save();await i.reply({embeds:[embed("Subastas del servidor",result)],ephemeral});return true;
 }
 if(i.commandName==="upgrade"||i.commandName==="boost"){
  const u=user(g,i.user.id);
  if(i.commandName==="upgrade"){
   const result=upgradeTool(u,i.options.getSubcommand());await save();await i.reply({embeds:[embed("🧰 Mejora de herramienta",result)]});
  }else{
   u.boosts||={};const sub=i.options.getSubcommand(),id=sub==="luck"?"lucky_bait":sub==="archery"?"focus_charm":"glow_bait";
   if(!take(u,id,"normal"))await i.reply({content:"Te falta **"+items[id].name+"**. Puedes conseguirlo en /tienda.",ephemeral});
   else{if(sub==="luck")u.boosts.luckUntil=Date.now()+30*60*1000;else if(sub==="archery")u.boosts.archeryUntil=Date.now()+30*60*1000;else u.boosts.fishUntil=Date.now()+30*60*1000;await save();await i.reply({embeds:[embed("✨ Potenciador activado","**"+items[id].name+"** estará activo durante 30 minutos.")]});}
  }
  return true;
 }
 if(i.commandName==="house"){
  const u=user(g,i.user.id),sub=i.options.getSubcommand(),rawBase=String(process.env.PUBLIC_BASE_URL||"https://bixie.go.altare.global"),base=rawBase.endsWith("/")?rawBase.slice(0,-1):rawBase;
  if(sub==="catalog"){
   const lines=Object.entries(HOUSE_CATALOG).map(([id,h])=>h.emoji+" **"+h.name+"** — **"+fmt(h.price)+" Bolts**\n"+h.description);
   await i.reply({embeds:[embed("🏡 Catálogo de viviendas",lines.join("\n\n"))],ephemeral});
  }else if(sub==="buy"){
   const type=i.options.getString("type"),home=HOUSE_CATALOG[type];
   if(u.house)await i.reply({content:"🏡 Ya tienes una vivienda. Puedes ampliarla y decorarla desde su enlace.",ephemeral});
   else if(!home)await i.reply({content:"🏡 Elige una vivienda del catálogo.",ephemeral});
   else if(u.coins<home.price)await i.reply({content:"🪙 Necesitas "+fmt(home.price-u.coins)+" Bolts más para comprarla.",ephemeral});
   else{
    u.coins-=home.price;
    u.house={type,name:home.name,createdAt:Date.now(),visibility:"private",visitors:[],layout:[],avatar:"person",avatarAccessories:[],accent:"#E8A8D8",wall:"#33263D",floor:"wood"};
    await save();
    await i.reply({embeds:[embed("🏡 ¡Tu casa ya es tuya!",home.emoji+" **"+home.name+"** está lista.\n\nDecórala con /shop en la categoría Vivienda y ábrela con /house view.")],ephemeral});
   }
  }else if(sub==="view"){
   const home=getVirtualHouse(i.user.id);
   await i.reply({embeds:[embed("🏡 Tu espacio",home?"**"+home.name+"**\n"+base+"/house/"+i.user.id+"\n\n"+(home.visibility==="public"?"🌐 Casa pública":"🔒 Solo personas invitadas"):"Aún no tienes una casa. Usa /house catalog para ver las viviendas disponibles.")],ephemeral});
  }else if(sub==="invite"){
   const target=i.options.getUser("user",true);
   if(!u.house)await i.reply({content:"🏡 Primero compra una vivienda con /house buy.",ephemeral});
   else if(target.bot||target.id===i.user.id)await i.reply({content:"👥 Elige a otra persona para invitar.",ephemeral});
   else{
    u.house.visitors=Array.isArray(u.house.visitors)?u.house.visitors:[];
    if(u.house.visitors.includes(target.id))await i.reply({content:"👥 Esa persona ya puede visitar tu casa.",ephemeral});
    else if(u.house.visitors.length>=50)await i.reply({content:"👥 Tu lista de invitados está llena.",ephemeral});
    else{
     u.house.visitors.push(target.id);await save();
     const houseUrl=base+"/house/"+i.user.id;await target.send({content:"💌 Te invitaron a visitar **"+(u.house.name||"una casa de Bixie")+"**. Puedes verla aquí: "+houseUrl}).catch(()=>null);
     await i.reply({embeds:[embed("💌 Invitación enviada","Invitaste a **"+(target.globalName||target.username)+"** a conocer tu casa.\n"+houseUrl)],ephemeral});
    }
   }
  }else if(sub==="privacy"){
   if(!u.house)await i.reply({content:"🏡 Primero compra una vivienda con /house buy.",ephemeral});
   else{u.house.visibility=i.options.getString("visibility")==="public"?"public":"private";await save();await i.reply({content:u.house.visibility==="public"?"🌐 Tu casa ahora es pública.":"🔒 Tu casa ahora requiere invitación.",ephemeral});}
  }
  return true;
 }
 if(i.commandName==="work"){
  const u=user(g,i.user.id),sub=i.options.getSubcommand(),now=Date.now();
  if(u.job&&now-Number(u.job.lastShiftAt||u.job.hiredAt||now)>=72*60*60*1000){u.job=null;u.jobExpired=true;}
  if(sub==="list")await i.reply({...workCategoryMenu(i.user.id),ephemeral});
  else if(sub==="apply"){const result=applyForJob(u,i.options.getString("job"));if(result.ok)await save();await i.reply({embeds:[embed(result.title,result.message)],ephemeral});}
  else if(sub==="status"){if(!u.job)await i.reply({content:"💼 No tienes un empleo activo. Usa /work list para explorar puestos.",ephemeral});else if(!JOB_CATALOG[u.job.id])await i.reply({content:"Tu puesto guardado ya no está disponible. Usa /work resign para liberarlo y /work list para elegir otro.",ephemeral});else{const job=JOB_CATALOG[u.job.id];const wait=cooldown(u,"work");await i.reply({embeds:[embed("💼 Tu empleo actual",job.emoji+" **"+job.name+"**\n"+job.description+"\n\n💰 Pago por turno: **"+fmt(job.pay)+" Bolts**\n🎭 Ambiente: **"+job.risk+"**\n📊 Turnos: **"+(Number(u.job.shifts)||0)+"** · Combo: **"+(Number(u.job.combo)||0)+"**\n💌 Propinas acumuladas: **"+fmt(Number(u.job.tipsEarned)||0)+" Bolts**\n"+(wait?"⏳ Próximo turno <t:"+Math.ceil((now+wait)/1000)+":R>.":"✅ Puedes iniciar tu turno ahora."))],ephemeral});}}
  else if(sub==="resign"){if(!u.job)await i.reply({content:"💼 No tienes un empleo activo.",ephemeral});else{const oldJob=JOB_CATALOG[u.job.id]?.name||u.job.id;u.job=null;u.jobExpired=false;u.jobReapplyAt=now+12*60*60*1000;await save();await i.reply({embeds:[embed("📨 Renuncia registrada","Has renunciado a **"+oldJob+"**. Podrás solicitar otro empleo <t:"+Math.ceil(u.jobReapplyAt/1000)+":R>.")]});}}
  else if(sub==="shift"){if(!u.job)await i.reply({content:u.jobExpired?"💼 Tu empleo anterior terminó por inactividad. Puedes solicitar otro con /work apply.":"💼 Todavía no tienes empleo. Consulta /work list y solicita uno con /work apply.",ephemeral});else if(!JOB_CATALOG[u.job.id])await i.reply({content:"Tu puesto guardado ya no está disponible. Usa /work resign para liberarlo y /work list para elegir otro.",ephemeral});else if(cooldown(u,"work"))await i.reply({content:"⏳ Tu próximo turno estará disponible <t:"+Math.ceil((now+cooldown(u,"work"))/1000)+":R>.",ephemeral});else{const ss=startWorkSession(g,i.user.id,u);if(!ss)await i.reply({content:"No pude iniciar el turno porque tu empleo ya no está disponible.",ephemeral});else await i.reply({embeds:[sessionEmbed(ss)],components:challengeRows(i.user.id,ss)});}}
  await save();return true;
 }
 if(["crime","prank","courier","vault","museum"].includes(i.commandName)){
  const uid=i.user.id,u=user(g,uid);
  if(cooldown(u,"crime"))await i.reply({content:"⏳ Podrás emprender otra misión <t:"+Math.ceil((Date.now()+cooldown(u,"crime"))/1000)+":R>.",ephemeral});
  else{const names={crime:"🗝️ Encargo secreto",prank:"🎭 La gran travesura",courier:"📦 El paquete perdido",vault:"🧩 Acertijo de la bóveda",museum:"🏛️ Misterio del museo"},descs={crime:"Una nueva oportunidad ha llegado. Sigue las pistas y descubre qué te espera.",prank:"El festival está por comenzar. Prepara una sorpresa y supera los desafíos.",courier:"Un paquete sellado debe llegar a su destino. Sigue las pistas del remitente.",vault:"La antigua bóveda guarda un enigma. Resuelve sus pistas para reclamar el premio.",museum:"Una pieza desapareció de la exposición. Investiga las pistas y descubre el misterio."};const boss=Math.random()<0.12;const s=start(g,uid,"crime",boss?"🐉 El guardián del umbral":names[i.commandName],boss?"Un guardián aparece y bloquea el camino. Supera sus pruebas para reclamar la recompensa.":descs[i.commandName],["sealed_letter","moonstone","starlight_relic"],boss?bossChallenges:(missionChallenges[i.commandName]||missionChallenges.crime));if(boss)s.boss=true;await i.reply({embeds:[sessionEmbed(s)],components:challengeRows(uid,s)});}
  return true;
 }
 const groupedRoots=new Set(["bank","craft","missions","market"]);
 const supportedRoots=new Set(["balance","inventory","wordgame","mine","archery","fish","gather","shop","buy","sell","daily","coin-leaderboard","market","bank","craft","missions","collection","use"]);
 if(!supportedRoots.has(i.commandName))return false;
 const group=groupedRoots.has(i.commandName)?i.commandName:null;
 const sub=i.options.getSubcommand(false)||i.commandName;
 const uid=i.user.id,u=user(g,uid);
 if(group==="bank"){
  if(sub==="balance")await i.reply({embeds:[embed("🏦 Banco de Bixie","**Billetera:** "+fmt(u.coins)+" Bolts\n**Banco:** "+fmt(u.bank)+" Bolts\n**Patrimonio:** "+fmt(u.coins+u.bank)+" Bolts.")],ephemeral});
  else{
   const amount=i.options.getInteger("amount");
   if(!Number.isSafeInteger(amount)||amount<1)await i.reply({content:"Indica una cantidad entera válida.",ephemeral});
   else if(sub==="deposit"){
    if(amount>u.coins||amount>BANK_LIMIT-u.bank)await i.reply({content:"La cantidad supera tu billetera o el límite del banco.",ephemeral});
    else{u.coins-=amount;u.bank+=amount;u.bankHistory.unshift({type:"deposit",amount,at:Date.now()});u.bankHistory=u.bankHistory.slice(0,20);await i.reply({embeds:[embed("🏦 Depósito realizado","Guardaste **"+fmt(amount)+" Bolts**. Tu banco tiene **"+fmt(u.bank)+" Bolts**.")],ephemeral});}
   }else if(amount>u.bank)await i.reply({content:"No tienes tantos Bolts en el banco.",ephemeral});
   else{u.bank-=amount;u.coins+=amount;u.bankHistory.unshift({type:"withdraw",amount,at:Date.now()});u.bankHistory=u.bankHistory.slice(0,20);await i.reply({embeds:[embed("🏦 Retiro realizado","Retiraste **"+fmt(amount)+" Bolts**. Tu billetera tiene **"+fmt(u.coins)+" Bolts**.")],ephemeral});}
  }
  await save();return true;
 }
 if(group==="craft"){
  if(sub==="recipes"){
   const lines=Object.values(CRAFTING_RECIPES).map(r=>"**"+items[r.output].emoji+" "+items[r.output].name+"**\n"+Object.entries(r.materials).map(([id,n])=>n+" × "+items[id].name).join(" · ")+" · "+fmt(r.cost)+" Bolts");
   await i.reply({embeds:[embed("🧵 Recetario de Bixie",lines.join("\n\n"))],components:[economyCloseRow(uid)],ephemeral});
  }else{
   const recipe=CRAFTING_RECIPES[i.options.getString("recipe")];
   const missing=recipe?Object.entries(recipe.materials).filter(([id,n])=>(u.inventory[id]||[]).filter(s=>(s.condition||"normal")==="normal").reduce((sum,s)=>sum+(Number(s.amount)||0),0)<n):[];
   if(!recipe)await i.reply({content:"Esa receta no existe.",ephemeral});
   else if(missing.length||u.coins<recipe.cost){
    const lacking=missing.map(([id,n])=>{const have=(u.inventory[id]||[]).filter(s=>(s.condition||"normal")==="normal").reduce((sum,s)=>sum+(Number(s.amount)||0),0);return (n-have)+" × "+items[id].name;}).join(", ");
    await i.reply({content:"Te faltan materiales"+(lacking?": "+lacking:"")+(u.coins<recipe.cost?". También necesitas "+fmt(recipe.cost-u.coins)+" Bolts.":""),ephemeral});
   }else{
    for(const [id,n] of Object.entries(recipe.materials))for(let k=0;k<n;k++)take(u,id,"normal");
    u.coins-=recipe.cost;add(u,recipe.output);u.stats.crafted=(Number(u.stats.crafted)||0)+1;recordMissionProgress(u,"craft",1);
    await i.reply({embeds:[embed("✨ Fabricación completada","Creaste "+items[recipe.output].emoji+" **"+items[recipe.output].name+"** por "+fmt(recipe.cost)+" Bolts.")]});
   }
  }
  await save();return true;
 }
 if(group==="missions"){
  refreshMissionPeriods(u);
  if(sub==="view")await i.reply({embeds:[embed("📜 Misiones económicas",missionSetText("Diarias",u.missions.daily)+"\n\n"+missionSetText("Semanales",u.missions.weekly))],components:[economyCloseRow(uid)],ephemeral});
  else await i.reply({embeds:[embed("🎁 Recompensa de misiones",claimMissionReward(u,i.options.getString("period")))],ephemeral});
  await save();return true;
 }
 const n=group==="market"?"market":({info:"economy",daily:"coin-daily",leaderboard:"coin-leaderboard"}[sub]||sub);
 if(n==="economy")await i.reply({embeds:[embed("📖 Economía de Bixie","**Comandos:** /saldo · /inventario · /trabajo listar · /trabajo solicitar · /trabajo turno · /minar · /pescar · /recolectar · /tienda · /comprar · /vender · /crime · /prank · /courier · /vault · /museum · /diario · /clasificacion-economia · /juego-palabras\n\n**Trabajos:** Maid, herrero, panadero, jardinero, mensajero, barista, bibliotecario, sastre y florista. Cada puesto tiene tareas propias; solo puedes tener uno activo.\n**Actividades:** minería por galerías, pesca por zonas, tiro con arco rúnico y recolección.\n**Herramientas:** pico, caña, bolsa y arco rúnico; todas admiten mejoras.\n**Eventos:** pueden aparecer sorpresas durante cada actividad. Configurá intentos y frecuencia desde el dashboard.\n**Condiciones:** objetos normales, benditos y malditos.")],components:[economyCloseRow(uid)],ephemeral});
 else if(n==="balance")await i.reply({embeds:[embed("🪙 Tu saldo","Billetera: **"+fmt(u.coins)+" Bolts** · Banco: **"+fmt(u.bank)+" Bolts** · Patrimonio: **"+fmt(u.coins+u.bank)+" Bolts**.")]});
 else if(n==="inventory")await i.reply({embeds:[embed("🎒 Tu bolsa",inventoryText(u))],components:[economyCloseRow(uid)]});
 else if(n==="wordgame"){const q=[{question:"¿Qué palabra se forma con L O M A?",options:["MALO","LOMA","AMOR"],correct:1},{question:"¿Cuál es un anagrama de ROMA?",options:["AMOR","MESA","LUNA"],correct:0}][Math.floor(Math.random()*2)];const ss=start(g,uid,"wordgame","🔤 Juego de palabras","Elegí la respuesta correcta.",[],[q]);await i.reply({embeds:[sessionEmbed(ss)],components:challengeRows(uid,ss)});}
 else if(n==="shop"){
  const listing=shopEmbedFor(i.options.getString("category")||"all");
  await i.reply({embeds:[listing.embed],components:shopComponentsFor(uid,listing.category),ephemeral});
 }
 else if(n==="buy"){const id=resolveEconomyItemId(i.options.getString("item")),it=id?items[id]:null;if(!it||!it.price||u.coins<it.price)await i.reply({content:"No puedes comprarlo o no tienes suficientes monedas.",ephemeral});else{u.coins-=it.price;add(u,id);await i.reply({embeds:[embed("🛍️ Compra realizada","Compraste **"+it.name+"** por "+fmt(it.price)+" monedas.")]});}}
 else if(n==="work"||n==="mine"||n==="fish"||n==="gather"||n==="archery"){
  const tool=n==="mine"?"rusty_pickaxe":n==="fish"?"willow_rod":n==="gather"?"canvas_bag":n==="archery"?"astral_bow":null;
  if(tool&&!count(u,tool))await i.reply({content:"Necesitas "+items[tool].emoji+" **"+items[tool].name+"**. Consíguelo en /tienda.",ephemeral});
  else if(cooldown(u,n))await i.reply({content:"⏳ Podrás volver <t:"+Math.ceil((Date.now()+cooldown(u,n))/1000)+":R>.",ephemeral});
  else{
   const zone=i.options.getString("area")||(n==="mine"?"surface":"river");
    const title=n==="mine"?"⛏️ "+(miningZones[zone]||miningZones.surface).label:n==="fish"?"🎣 "+(fishingZones[zone]||fishingZones.river).label:n==="archery"?"🏹 Campo de dianas":"🌿 Bosque de los susurros";
   const desc=n==="mine"?"Explora galerías, identifica vetas y reúne minerales de distinta rareza.":n==="fish"?"Elige el momento adecuado y descubre qué especies habitan esta zona.":n==="archery"?"Resuelve patrones de dianas y gana medallas y fragmentos encantados.":"Encuentra recursos en el bosque.";
   const pool=n==="mine"?(miningZones[zone]||miningZones.surface).pool:n==="fish"?(fishingZones[zone]||fishingZones.river).pool:n==="archery"?["target_medal","rune_fragment","moonstone"]:["forest_herb","sealed_letter","moonstone"];
   const raceMods=getRaceModifiers(uid);const event=actionEvents[n]&&Math.random()<Math.min(.75,(Number(config.guilds?.[g]?.eventChance??config.eventChance)||0.18)+(raceMods.eventChanceBonus||0));const boss=["fish","mine","archery"].includes(n)&&event;const ss=start(g,uid,n,boss?(n==="fish"?"🐋 Guardián de las profundidades":n==="mine"?"🪨 Gólem de cristal":"✨ Guardián de las dianas"):event?actionEvents[n][0]:title,boss?"Un guardián ancestral aparece. Supera sus pruebas para obtener una recompensa extraordinaria.":event?actionEvents[n][1]:desc,pool,boss?(n==="fish"?bossChallenges:n==="mine"?miningBossChallenges:archeryBossChallenges):(n==="fish"?fishingChallenges:n==="mine"?miningChallenges:n==="archery"?archeryChallenges:null));if(event)ss.event=true;if(boss)ss.boss=true;await i.reply({embeds:[sessionEmbed(ss)],components:challengeRows(uid,ss)});
  }
 }
 else if(n==="collection")await i.reply({embeds:[embed("🏅 Colecciones",collectionReport(u))],components:[economyCloseRow(uid)],ephemeral});
 else if(n==="use")await i.reply({embeds:[embed("🎒 Consumible",useEconomyItem(u,i.options.getString("item")))],ephemeral});
 else if(n==="sell"){
  const available=stacks(u).filter(stack=>items[stack.id]?.sell>0);
  if(!available.length)await i.reply({content:"No tienes objetos para vender.",ephemeral});
  else await i.reply({embeds:[embed("💰 Vendedor ambulante","Selecciona un objeto de tu inventario. El vendedor puede rechazar objetos malditos.")],components:sellComponentsFor(uid,u),ephemeral});
 }
 else if(n==="coin-daily"){const left=86400000-(Date.now()-u.dailyAt);if(left>0)await i.reply({content:"🎁 Ya reclamaste tu recompensa. Vuelve <t:"+Math.ceil((Date.now()+left)/1000)+":R>.",ephemeral});else{const coins=250+Math.floor(Math.random()*251);u.coins+=coins;u.dailyAt=Date.now();u.stats.dailyClaims++;let extra="";if(Math.random()<.04){extra="\n✨ "+reward(u,"starlight_relic");}await i.reply({embeds:[embed("🎁 Recompensa diaria","Recibiste **"+fmt(coins)+" Bolts**."+extra)]});}}
 else if(n==="coin-leaderboard"){const a=Object.entries(state.globalUsers||{}).sort((x,y)=>(Number(y[1].coins)||0)+(Number(y[1].bank)||0)-((Number(x[1].coins)||0)+(Number(x[1].bank)||0))).slice(0,10);await i.reply({embeds:[embed("🏆 Clasificación económica",a.map(([id,v],k)=>"**"+(k+1)+".** <@"+id+"> — "+fmt(v.coins)).join("\n")||"Aún no hay datos.")],components:[economyCloseRow(i.user.id)],ephemeral});}
 else if(n==="market"){if(group==="market"&&sub==="channel"){if(!i.guild)await i.reply({content:"Esta configuración requiere un servidor.",ephemeral});else if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))await i.reply({content:"Necesitas Administrar servidor.",ephemeral});else{const ch=i.options.getChannel("channel");guild(g).marketChannelId=ch.id;await i.reply({content:"✅ Canal del mercado configurado: "+ch,ephemeral});}}else{if(!i.guild){await i.reply({content:"El mercado nocturno se consulta desde un servidor.",ephemeral});return true;}const m=guild(g).market;if(!m||m.endsAt<Date.now())await i.reply({content:"🌙 El mercado temporal está cerrado. Puede aparecer durante la noche.",ephemeral});else{const opts=m.stock.map(id=>({label:items[id].name,value:id,description:fmt(blackMarketPrice(id))+" monedas"}));await i.reply({embeds:[embed("🌑 Mercado negro","El vendedor se irá <t:"+Math.ceil(m.endsAt/1000)+":R>.")],components:[new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("econ:"+uid+":blackmarket:select").setPlaceholder("Comprar un objeto raro").addOptions(opts)),economyCloseRow(uid)],ephemeral});}}}
 await save();return true;
}

export async function handleEconomyPrefix(message,command,args=[]){
 const aliases=["balance","bal","inventory","inv","bag","wordgame","word","work","house","home","casa","upgrade","boost","mine","minar","fish","pescar","archery","tiroarco","gather","recolectar","shop","tienda","buy","comprar","sell","vender","crime","crimen","prank","courier","vault","museum","econ-daily","coin-daily","economy","economia","market","mercado","economy-top","topmoney","coin-leaderboard","bank","banco","craft","fabricar","missions","misiones","collection","coleccion","use","usar","auction","subasta","subastas"];
 if(!aliases.includes(command))return false;
 const rawReply=message.reply.bind(message);
 const send=payload=>{
  let outgoing=typeof payload==="string"
   ? {embeds:[embed("🪙 Bixie • Economía",payload.slice(0,3900))]}
   : payload&&typeof payload==="object"&&typeof payload.content==="string"&&!payload.embeds
    ? (()=>{const {content,...rest}=payload;return {...rest,embeds:[embed("🪙 Bixie • Economía",String(content).slice(0,3900))]};})()
    : payload;
  const closeableCommands=new Set(["economy","economia","craft","fabricar","missions","misiones","collection","coleccion","inventory","inv","bag","shop","tienda","sell","vender","market","mercado","economy-top","topmoney","coin-leaderboard","work"]);
  if(closeableCommands.has(command)&&outgoing&&typeof outgoing==="object"){
   const components=[...(outgoing.components||[])];
   const hasClose=components.some(row=>(row.components||[]).some(component=>
    component.customId==="econ:"+uid+":close:x"||component.data?.custom_id==="econ:"+uid+":close:x"));
   if(!hasClose)components.push(economyCloseRow(uid));
   outgoing={...outgoing,components};
  }
  return rawReply(outgoing);
 };
  const activePrefix=message.guild?.id?getGuildPrefix(message.guild.id):"b;";
 const g=message.guild?.id||"dm",uid=message.author.id,u=user(g,uid);u.discordIdentity={username:String(message.author.username||""),globalName:String(message.author.globalName||message.author.username||""),avatarUrl:message.author.displayAvatarURL({size:128,extension:"png"})};
 if(["auction","subasta","subastas"].includes(command)){
  if(!message.guild?.id){await send("Las subastas solo funcionan dentro de un servidor.");return true;}
  const sub=(args[0]||"list").toLowerCase(),result=runAuctionCommand(g,uid,{sub,item:args[1],quantity:args[2]||1,startingPrice:args[3],durationMinutes:args[4]||60,auctionId:args[1],amount:args[2]});
  await save();await send({embeds:[embed("Subastas del servidor",result)]});return true;
 }
 if(["economy","economia"].includes(command))await send([
  "📖 **Economía de Bixie**",
  "**Saldo e inventario:** "+activePrefix+"saldo · "+activePrefix+"inventario.",
  "**Banco global:** "+activePrefix+"banco saldo · "+activePrefix+"banco depositar CANTIDAD · "+activePrefix+"banco retirar CANTIDAD.",
  "**Empleos:** "+activePrefix+"trabajo listar · "+activePrefix+"trabajo solicitar PUESTO · "+activePrefix+"trabajo turno · "+activePrefix+"trabajo renunciar.",
  "**Actividades:** "+activePrefix+"minar · "+activePrefix+"pescar · "+activePrefix+"tiro-arco · "+activePrefix+"recolectar.",
  "**Tienda:** "+activePrefix+"tienda · "+activePrefix+"buy ID o nombre · "+activePrefix+"sell ID o nombre · "+activePrefix+"use ID.",
  "**Herramientas y ventajas:** "+activePrefix+"mejorar · "+activePrefix+"potenciadores.",
  "**Fabricación y misiones:** "+activePrefix+"fabricar recetas · "+activePrefix+"fabricar crear ID · "+activePrefix+"misiones · "+activePrefix+"misiones reclamar diaria/semanal.",
  "**Colecciones y aventuras:** "+activePrefix+"coleccion · "+activePrefix+"mision · "+activePrefix+"travesura · "+activePrefix+"encargo · "+activePrefix+"boveda · "+activePrefix+"museo."
 ].join("\n"))
 else if(["balance","bal"].includes(command))await send({embeds:[embed("🪙 Tu saldo","Billetera: **"+fmt(u.coins)+" Bolts** · Banco: **"+fmt(u.bank)+" Bolts** · Patrimonio: **"+fmt(u.coins+u.bank)+" Bolts**.")]});
 else if(["bank","banco"].includes(command)){
  const sub=(args[0]||"saldo").toLowerCase(),amount=Math.floor(Number(args[1]));
  if(["balance","saldo"].includes(sub))await send({embeds:[embed("🏦 Banco de Bixie","Billetera: **"+fmt(u.coins)+" Bolts**\nBanco: **"+fmt(u.bank)+" Bolts**\nPatrimonio: **"+fmt(u.coins+u.bank)+" Bolts**.")]});
  else if(["deposit","depositar"].includes(sub)){
   if(!Number.isSafeInteger(amount)||amount<1||amount>u.coins||amount>BANK_LIMIT-u.bank)await send("Indica una cantidad válida que no supere tu billetera ni el límite del banco.");
   else{u.coins-=amount;u.bank+=amount;u.bankHistory.unshift({type:"deposit",amount,at:Date.now()});u.bankHistory=u.bankHistory.slice(0,20);await send("🏦 Guardaste **"+fmt(amount)+" Bolts**.");}
  }else if(["withdraw","retirar"].includes(sub)){
   if(!Number.isSafeInteger(amount)||amount<1||amount>u.bank)await send("Indica una cantidad válida que no supere tu saldo bancario.");
   else{u.bank-=amount;u.coins+=amount;u.bankHistory.unshift({type:"withdraw",amount,at:Date.now()});u.bankHistory=u.bankHistory.slice(0,20);await send("🏦 Retiraste **"+fmt(amount)+" Bolts**.");}
  }else await send("Usa b;banco saldo, b;banco depositar CANTIDAD o b;banco retirar CANTIDAD.");
 }
 else if(["craft","fabricar"].includes(command)){
  const sub=(args[0]||"").toLowerCase(),recipe=CRAFTING_RECIPES[args[1]];
  if(["list","recipes","recetas","listar"].includes(sub))await send("🧵 **Recetas**\n"+Object.entries(CRAFTING_RECIPES).map(([id,r])=>items[r.output].name+" — "+Object.entries(r.materials).map(([m,n])=>n+" × "+items[m].name).join(", ")+" + "+fmt(r.cost)+" Bolts").join("\n"));
  else if(["make","crear","fabricar"].includes(sub)){
   if(!recipe)await send("Indica una receta válida. Usa b;fabricar recetas.");
   else{
    const missing=Object.entries(recipe.materials).filter(([id,n])=>(u.inventory[id]||[]).filter(s=>(s.condition||"normal")==="normal").reduce((sum,s)=>sum+(Number(s.amount)||0),0)<n);
    if(missing.length||u.coins<recipe.cost)await send("Te faltan materiales normales o Bolts para fabricar "+items[recipe.output].name+".");
    else{for(const [id,n] of Object.entries(recipe.materials))for(let k=0;k<n;k++)take(u,id,"normal");u.coins-=recipe.cost;add(u,recipe.output);u.stats.crafted=(Number(u.stats.crafted)||0)+1;recordMissionProgress(u,"craft",1);await send("✨ Fabricaste **"+items[recipe.output].name+"**.");}
   }
  }else await send("Usa b;fabricar recetas o b;fabricar crear ID_RECETA.");
 }
 else if(["missions","misiones"].includes(command)){
  refreshMissionPeriods(u);
  if(["claim","reclamar"].includes((args[0]||"view").toLowerCase())){const period=(args[1]||"daily").toLowerCase();await send(claimMissionReward(u,["weekly","semanal","semanales"].includes(period)?"weekly":"daily"));}
  else await send({embeds:[embed("📜 Misiones económicas",missionSetText("Diarias",u.missions.daily)+"\n\n"+missionSetText("Semanales",u.missions.weekly))]});
 }
 else if(["collection","coleccion"].includes(command))await send({embeds:[embed("🏅 Colecciones",collectionReport(u))]});
 else if(["use","usar"].includes(command))await send({embeds:[embed("🎒 Consumible",useEconomyItem(u,args.join(" ").toLowerCase()))]});
 else if(["inventory","inv","bag"].includes(command))await send({embeds:[embed("🎒 Tu bolsa",inventoryText(u))],components:[economyCloseRow(uid)]});
 else if(command==="upgrade"){await send(upgradeTool(u,(args[0]||"").toLowerCase()));}
  else if(command==="boost"){const target=(args[0]||"").toLowerCase();u.boosts||={};const id=target==="luck"?"lucky_bait":target==="fishing"?"glow_bait":target==="archery"?"focus_charm":null;if(!id)await send("Usa b;potenciadores suerte, b;potenciadores pesca o b;potenciadores tiro-arco.");else if(!take(u,id,"normal"))await send("Te falta "+items[id].name+". Puedes conseguirlo en b;tienda.");else{if(target==="luck")u.boosts.luckUntil=Date.now()+30*60*1000;else if(target==="archery")u.boosts.archeryUntil=Date.now()+30*60*1000;else u.boosts.fishUntil=Date.now()+30*60*1000;await send("✨ **"+items[id].name+"** activado durante 30 minutos.");}}
  else if(command==="work"){
   const sub=(args[0]||"").toLowerCase(),id=(args[1]||"").toLowerCase(),now=Date.now();
   if(u.job&&now-Number(u.job.lastShiftAt||u.job.hiredAt||now)>=72*60*60*1000){u.job=null;u.jobExpired=true;}
   if(["","status","estado"].includes(sub)){
    if(!u.job)await send({embeds:[embed("💼 Estado laboral",u.jobExpired?"Tu empleo anterior terminó por inactividad. Usa "+activePrefix+"work list para buscar otro.":"Todavía no tienes empleo. Usa "+activePrefix+"work list para explorar la bolsa de trabajo.")],components:[economyCloseRow(uid)]});
    else if(!JOB_CATALOG[u.job.id])await send({embeds:[embed("💼 Puesto no disponible","El empleo guardado ya no existe en el catálogo actual. Usa "+activePrefix+"work resign para liberarlo y "+activePrefix+"work list para elegir uno nuevo.")],components:[economyCloseRow(uid)]});
    else{const job=JOB_CATALOG[u.job.id],wait=cooldown(u,"work");await send({embeds:[embed("💼 Tu empleo actual",job.emoji+" **"+job.name+"**\n"+job.description+"\n\n💰 Pago por turno: **"+fmt(job.pay)+" Bolts**\n🎭 Ambiente: **"+job.risk+"**\n📊 Turnos: **"+(Number(u.job.shifts)||0)+"** · Combo: **"+(Number(u.job.combo)||0)+"**\n💌 Propinas acumuladas: **"+fmt(Number(u.job.tipsEarned)||0)+" Bolts**\n"+(wait?"⏳ Próximo turno en "+Math.ceil(wait/60000)+" min.":"✅ Puedes iniciar tu turno con "+activePrefix+"work shift."))],components:[economyCloseRow(uid)]});}
   }else if(["list","listar"].includes(sub)){const view=workCategoryMenu(uid,args[1]);await send(view);}
   else if(["apply","solicitar"].includes(sub)){const result=applyForJob(u,id);if(result.ok)await save();await send({embeds:[embed(result.title,result.message)],components:[economyCloseRow(uid)]});}
   else if(["resign","renunciar"].includes(sub)){if(!u.job)await send("💼 No tienes un empleo activo.");else{const old=JOB_CATALOG[u.job.id]?.name||u.job.id;u.job=null;u.jobExpired=false;u.jobReapplyAt=now+12*60*60*1000;await send("📨 Renunciaste a **"+old+"**. Podrás elegir otro empleo <t:"+Math.ceil(u.jobReapplyAt/1000)+":R>.");}}
   else if(["shift","turno"].includes(sub)){if(!u.job)await send(u.jobExpired?"💼 Tu empleo anterior terminó por inactividad. Puedes solicitar otro con "+activePrefix+"work apply PUESTO.":"💼 No tienes empleo. Usa "+activePrefix+"work list para revisar los puestos.");else if(!JOB_CATALOG[u.job.id])await send("Tu puesto guardado ya no está disponible. Usa "+activePrefix+"work resign y solicita uno nuevo.");else if(cooldown(u,"work"))await send("⏳ Tu próximo turno estará disponible <t:"+Math.ceil((now+cooldown(u,"work"))/1000)+":R>.");else{const ss=startWorkSession(g,uid,u);if(!ss)await send("No pude iniciar el turno porque tu empleo ya no está disponible.");else await send({embeds:[sessionEmbed(ss)],components:challengeRows(uid,ss)});}}
   else await send("🧰 Usa "+activePrefix+"work para ver tu empleo; "+activePrefix+"work list para explorar puestos; "+activePrefix+"work apply PUESTO para solicitar uno; "+activePrefix+"work shift para trabajar; "+activePrefix+"work resign para renunciar.");
  }
  else if(["house","home","casa"].includes(command)){
   const sub=(args[0]||"view").toLowerCase(),baseRaw=String(process.env.PUBLIC_BASE_URL||"https://bixie.go.altare.global"),base=baseRaw.endsWith("/")?baseRaw.slice(0,-1):baseRaw;
   if(["catalog","catalogo","catálogo"].includes(sub))await send({embeds:[embed("🏡 Catálogo de viviendas",Object.entries(HOUSE_CATALOG).map(([key,h])=>h.emoji+" **"+h.name+"** — **"+fmt(h.price)+" Bolts**\n"+h.description+"\nID: "+key).join("\n\n"))]});
   else if(["buy","comprar"].includes(sub)){const type=(args[1]||"").toLowerCase(),home=HOUSE_CATALOG[type];if(u.house)await send("🏡 Ya tienes una vivienda. Usa "+activePrefix+"house view para abrirla.");else if(!home)await send("🏡 Elige un tipo: cottage, apartment u observatory. Revisa "+activePrefix+"house catalog.");else if(u.coins<home.price)await send("🪙 Necesitas "+fmt(home.price-u.coins)+" Bolts más para comprarla.");else{u.coins-=home.price;u.house={type,name:home.name,createdAt:Date.now(),visibility:"private",visitors:[],layout:[],avatar:"person",avatarAccessories:[],accent:"#E8A8D8",wall:"#33263D",floor:"wood"};await save();await send({embeds:[embed("🏡 ¡Tu casa ya es tuya!",home.emoji+" **"+home.name+"**\nDecórala comprando muebles en "+activePrefix+"shop housing y abre "+base+"/house/"+uid)]});}}
   else if(["invite","invitar"].includes(sub)){const target=String(args[1]||"").replace(/[<@!>]/g,"");if(!u.house)await send("🏡 Primero compra una casa con "+activePrefix+"house buy TIPO.");else if(!/^\d{17,20}$/.test(target)||target===uid)await send("👥 Menciona a una persona válida: "+activePrefix+"house invite @usuario.");else{u.house.visitors=Array.isArray(u.house.visitors)?u.house.visitors:[];if(u.house.visitors.includes(target))await send("👥 Esa persona ya puede visitar tu casa.");else if(u.house.visitors.length>=50)await send("👥 Tu lista de invitados está llena.");else{u.house.visitors.push(target);await save();const houseUrl=base+"/house/"+uid;await message.client.users.fetch(target).then(friend=>friend.send({content:"💌 Te invitaron a visitar una vivienda de Bixie: "+houseUrl})).catch(()=>false);await send({embeds:[embed("💌 Invitación enviada","Invitaste a <@"+target+"> a visitar tu casa.\n"+houseUrl)]});}}}
   else if(["public","publica","pública","privada","private"].includes(sub)){if(!u.house)await send("🏡 Primero compra una vivienda.");else{u.house.visibility=["public","publica","pública"].includes(sub)?"public":"private";await save();await send(u.house.visibility==="public"?"🌐 Tu casa ahora es pública.":"🔒 Tu casa ahora requiere invitación.");}}
   else{const home=getVirtualHouse(uid);await send({embeds:[embed("🏡 Tu espacio virtual",home?"**"+home.name+"**\n"+base+"/house/"+uid+"\n"+(home.visibility==="public"?"🌐 Pública":"🔒 Por invitación")+"\n\nComandos: "+activePrefix+"house invite @usuario · "+activePrefix+"house public/private":"Todavía no tienes casa. Usa "+activePrefix+"house catalog y "+activePrefix+"house buy TIPO.")]});}
  }
 else if(["wordgame","word"].includes(command)){const q={question:"¿Cuál es un anagrama de ROMA?",options:["AMOR","MESA","LUNA"],correct:0};const ss=start(g,uid,"wordgame","🔤 Juego de palabras","Elegí la respuesta correcta. Tenés "+(config.guilds?.[g]?.attempts||3)+" intentos.",[],[q]);await send({embeds:[sessionEmbed(ss)],components:challengeRows(uid,ss)});}
 else if(["shop","tienda"].includes(command)){const categoryMap={todos:"all",herramientas:"tools",consumibles:"consumables",personalizacion:"cosmetics",personalización:"cosmetics",materiales:"materials",coleccionables:"collectibles",cajas:"crates"};const requested=(args[0]||"all").toLowerCase(),category=categoryMap[requested]||requested;const listing=shopEmbedFor(category);await send({embeds:[listing.embed],components:shopComponentsFor(uid,listing.category)});}
 else if(["buy","comprar"].includes(command)){const id=resolveEconomyItemId(args.join(" ")),it=id?items[id]:null;if(!id){const listing=shopEmbedFor("all");await send({embeds:[listing.embed],components:shopComponentsFor(uid,"all")});}else if(!it||!it.price)await send("Indica un ID válido. Usa b;tienda para elegir por categoría.");else if(u.coins<it.price)await send("No tienes suficientes Bolts para comprar **"+it.name+"**.");else{u.coins-=it.price;add(u,id);await send({embeds:[embed("🛍️ Compra realizada","Compraste "+it.emoji+" **"+it.name+"** por **"+fmt(it.price)+" Bolts**. Tu saldo actual es **"+fmt(u.coins)+" Bolts**.")]});}}
 else if(["sell","vender"].includes(command)){const query=args.join(" "),id=query?resolveEconomyItemId(query):null,available=stacks(u).filter(stack=>items[stack.id]?.sell>0&&(!query||stack.id===id));if(!available.length)await send(query&&!id?"No reconocí ese objeto. Usa su ID numérico o su nombre.":id?"No tienes ese objeto disponible para vender.":"Tu inventario no contiene objetos que el vendedor pueda comprar.");else await send({embeds:[embed("💰 Vendedor ambulante",id?"Selecciona la condición del objeto que quieres vender.":"Selecciona un objeto de tu inventario. El vendedor puede rechazar objetos malditos.")],components:sellComponentsFor(uid,u,id)});}
 else if(["daily","econ-daily","coin-daily"].includes(command)){const left=86400000-(Date.now()-u.dailyAt);if(left>0)await send("🎁 Ya reclamaste tu recompensa diaria.");else{const coins=250+Math.floor(Math.random()*251);u.coins+=coins;u.dailyAt=Date.now();u.stats.dailyClaims++;await send("🎁 Recibiste **"+fmt(coins)+" Bolts**.");}}
 else if(["market","mercado"].includes(command)){const m=guild(g).market;if(!m||m.endsAt<Date.now())await send("🌙 El mercado temporal está cerrado.");else{const opts=m.stock.map(id=>({label:items[id].name,value:id,description:fmt(blackMarketPrice(id))+" Bolts"}));await send({embeds:[embed("🌑 Mercado negro","El vendedor se marchará <t:"+Math.ceil(m.endsAt/1000)+":R>. Elige un objeto.")],components:[new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("econ:"+uid+":blackmarket:select").setPlaceholder("Comprar un objeto especial").addOptions(opts))]});}}
 else if(["economy-top","topmoney","coin-leaderboard"].includes(command)){const a=Object.entries(state.globalUsers||{}).sort((x,y)=>(Number(y[1].coins)||0)+(Number(y[1].bank)||0)-((Number(x[1].coins)||0)+(Number(x[1].bank)||0))).slice(0,10);await send({content:a.map(([id,v],k)=>(k+1)+". <@"+id+"> — "+fmt((Number(v.coins)||0)+(Number(v.bank)||0))+" Bolts").join("\n")||"Aún no hay datos.",components:[economyCloseRow(uid)]});}
 else {
  const type=["minar"].includes(command)?"mine":["pescar"].includes(command)?"fish":["tiroarco"].includes(command)?"archery":["recolectar"].includes(command)?"gather":["crime","crimen","prank","courier","vault","museum"].includes(command)?"crime":command;
  const tool=type==="mine"?"rusty_pickaxe":type==="fish"?"willow_rod":type==="gather"?"canvas_bag":type==="archery"?"astral_bow":null;
  if(tool&&!count(u,tool))await send("Necesitas "+items[tool].emoji+" "+items[tool].name+". Consíguelo en b;tienda.");
  else if(cooldown(u,type))await send("⏳ Esta actividad todavía está en descanso.");
  else{
   const crime=command==="crimen"?"crime":command,names={crime:"🗝️ Encargo secreto",prank:"🎭 La gran travesura",courier:"📦 El paquete perdido",vault:"🧩 Acertijo de la bóveda",museum:"🏛️ Misterio del museo"};
    const zone=args[0]||(type==="mine"?"surface":"river");const title=type==="mine"?"⛏️ "+(miningZones[zone]||miningZones.surface).label:type==="fish"?"🎣 "+(fishingZones[zone]||fishingZones.river).label:type==="archery"?"🏹 Campo de dianas":type==="gather"?"🌿 Bosque de los susurros":names[crime]||names.crime;
   const job=args[0]||"maid",jobNames={maid:"Maid",blacksmith:"Herrero",baker:"Panadero",gardener:"Jardinero",courier:"Mensajero"},jobPools={maid:["sealed_letter","blue_flower","honey_bread"],blacksmith:["iron_ingot","silver_ore"],baker:["honey_bread","sealed_letter"],gardener:["blue_flower","forest_herb"],courier:["sealed_letter","parcel"]};
 const pool=type==="mine"?(miningZones[zone]||miningZones.surface).pool:type==="fish"?(fishingZones[zone]||fishingZones.river).pool:type==="archery"?["target_medal","rune_fragment","moonstone"]:type==="gather"?["forest_herb","sealed_letter","moonstone"]:["sealed_letter","moonstone","starlight_relic"];
const raceMods=getRaceModifiers(uid);const event=actionEvents[type]&&Math.random()<Math.min(.75,(Number(config.guilds?.[g]?.eventChance??config.eventChance)||0.18)+(raceMods.eventChanceBonus||0));
 const boss=(type==="crime"&&Math.random()<0.12)||(["fish","mine","archery"].includes(type)&&event);const ss=start(g,uid,type,boss?(type==="fish"?"🐋 Guardián de las profundidades":type==="mine"?"🪨 Gólem de cristal":type==="archery"?"✨ Guardián de las dianas":"🐉 El guardián del umbral"):event?actionEvents[type][0]:title,boss?"Un guardián aparece y bloquea el camino. Supera sus pruebas para reclamar la recompensa.":event?actionEvents[type][1]:"Completá la actividad y conseguí recompensas.",pool,boss?(type==="fish"?bossChallenges:type==="mine"?miningBossChallenges:archeryBossChallenges):(type==="crime"?(missionChallenges[crime]||missionChallenges.crime):type==="fish"?fishingChallenges:type==="mine"?miningChallenges:type==="archery"?archeryChallenges:null));
 if(event)ss.event=true;if(boss)ss.boss=true;
await send({embeds:[sessionEmbed(ss)],components:challengeRows(uid,ss)});
  }
 }
 await save();return true;
}

function economyDashboardCategoryRow(){return new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("molly_dash_category").setPlaceholder("1 · Cambiar sección del dashboard").addOptions([{label:"General",value:"general"},{label:"XP y rangos",value:"xp"},{label:"Comunidad",value:"community"},{label:"Seguridad y moderación",value:"security"},{label:"Herramientas",value:"tools"},{label:"Tickets",value:"tickets"},{label:"Economía",value:"economy",default:true},{label:"Comandos Slash · 1",value:"commands"},{label:"Comandos Slash · 2",value:"commands2"}]));}
function economyDashboardReturnRow(){return new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_dashboard_return:economy:welcome").setLabel("Volver al dashboard").setStyle(ButtonStyle.Secondary));}
export async function handleEconomyDashboardInteraction(i){
 if(!i.customId?.startsWith("econ_dash_"))return false;
 if(!i.guild||!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)){
  await i.reply({content:"Necesitas Gestionar servidor para configurar la economía.",ephemeral:true});return true;
 }
 const d=guild(i.guild.id);
 if(i.isStringSelectMenu()&&i.customId==="econ_dash_target"){
  const target=i.values[0];
  const embed= new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle(getBixieSystemEmoji("economy", "🪙")+" Bixie · Economía de tu servidor")
   .setDescription("Aquí puedes decidir si el mercado nocturno aparece en tu servidor y dónde se anuncian sus artículos.\n\n**Mercado:** "+(config.market?.enabled?"Activado":"Desactivado")+"\n**Canal de anuncios:** "+(d.marketChannelId?"<#"+d.marketChannelId+">":"Sin configurar")+"\n**Horario:** puede aparecer entre las 20:00 y las 05:00 (hora de Colombia).").setFooter({text:"Bixie · Ajustes del mercado"});
  const rows=[economyDashboardCategoryRow()];
  rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("econ_dash_game_settings").setLabel("Configurar intentos y eventos").setStyle(ButtonStyle.Primary)));
  if(target==="market_channel")rows.push(new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("econ_dash_channel").setPlaceholder("Selecciona el canal de anuncios").setChannelTypes(ChannelType.GuildText)));
  rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("econ_dash_toggle_market").setLabel(config.market?.enabled?"Desactivar mercado":"Activar mercado").setStyle(config.market?.enabled?ButtonStyle.Danger:ButtonStyle.Success)));
  rows.push(economyDashboardReturnRow());
  await i.update({embeds:[embed],components:rows});return true;
 }
 if(i.isChannelSelectMenu()&&i.customId==="econ_dash_channel"){
  const ch=await i.guild.channels.fetch(i.values[0]).catch(()=>null);
  if(!ch?.isTextBased()||ch.type!==ChannelType.GuildText){await i.reply({content:"Selecciona un canal de texto válido.",ephemeral:true});return true;}
  d.marketChannelId=ch.id;await save();
  await i.update({embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle(getBixieSystemEmoji("economy", "🪙")+" Bixie · Economía de tu servidor").setDescription("Canal del mercado nocturno: "+ch+"\nMercado: "+(config.market?.enabled?"Activado":"Desactivado"))],components:[economyDashboardCategoryRow(),new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("econ_dash_toggle_market").setLabel(config.market?.enabled?"Desactivar mercado":"Activar mercado").setStyle(config.market?.enabled?ButtonStyle.Danger:ButtonStyle.Success)),economyDashboardReturnRow()]});return true;
 }
 if(i.isButton()&&i.customId==="econ_dash_game_settings"){
  const current=config.guilds?.[i.guild.id]||{attempts:3,eventChance:0.18};
  const values=await collectDashboardFields(i,[
   {key:"attempts",label:"intentos",maxLength:1,prompt:"Escribe los intentos por actividad (1 a 5). Actual: "+(current.attempts||3)},
   {key:"eventChance",label:"probabilidad",maxLength:2,prompt:"Escribe la probabilidad de eventos aleatorios en porcentaje (5 a 50). Actual: "+Math.round((current.eventChance??0.18)*100)}
  ]);
  if(!values)return true;
  const attempts=Number(values.attempts),chance=Number(values.eventChance);
  if(!Number.isInteger(attempts)||attempts<1||attempts>5||!Number.isFinite(chance)||chance<5||chance>50){await i.followUp({content:"Usa entre 1 y 5 intentos y una probabilidad de eventos entre 5 y 50.",ephemeral:true}).catch(()=>{});return true;}
  config.guilds||={};config.guilds[i.guild.id]={attempts,eventChance:chance/100};await saveConfig();
  await i.followUp({content:"Guardado: "+attempts+" intentos y "+chance+"% de eventos aleatorios.",ephemeral:true}).catch(()=>{});return true;
 }
 if(i.isButton()&&i.customId==="econ_dash_toggle_market"){
  config.market ||= {...defaultConfig.market};config.market.enabled=!config.market.enabled;await saveConfig();
  await i.update({embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle(getBixieSystemEmoji("economy", "🪙")+" Bixie · Economía de tu servidor").setDescription("Mercado nocturno: **"+(config.market.enabled?"Activado":"Desactivado")+"**\nCanal: "+(d.marketChannelId?"<#"+d.marketChannelId+">":"Sin configurar"))],components:[economyDashboardCategoryRow(),new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("econ_dash_toggle_market").setLabel(config.market.enabled?"Desactivar mercado":"Activar mercado").setStyle(config.market.enabled?ButtonStyle.Danger:ButtonStyle.Success)),economyDashboardReturnRow()]});return true;
 }
 return false;
}

export async function handleEconomyComponent(i){
 if(!i.customId?.startsWith("econ:"))return false;
 const ephemeral=i.context!==1;
 const [,uid,action,value]=i.customId.split(":");
 if(i.user.id!==uid){await i.reply({content:"Este menú pertenece a otra persona.",ephemeral});return true;}
 const g=i.guildId||"dm",u=user(g,uid),serverState=i.guild?guild(g):null;
 if(i.isStringSelectMenu()){
  const val=i.values[0];
  if(action==="shopcategory"){
   const listing=shopEmbedFor(val);
   await i.update({embeds:[listing.embed],components:shopComponentsFor(uid,listing.category)});
   return true;
  }
  if(action==="workcategory"){
   const view=workCategoryMenu(uid,val);
   await i.update({embeds:view.embeds,components:view.components});
   return true;
  }
  if(action==="workapply"){
   const result=applyForJob(u,val);
   if(result.ok)await save();
   await i.update({embeds:[embed(result.title,result.message)],components:[economyCloseRow(uid)]});
   return true;
  }
  if(action==="buy"){const it=items[val];if(!it||!it.price||u.coins<it.price){await i.reply({content:"No puedes comprarlo o te faltan monedas.",ephemeral});return true;}u.coins-=it.price;add(u,val);await i.update({embeds:[embed("🛍️ Compra realizada","Compraste **"+it.name+"**.")],components:[]});}
  else if(action==="sell"){const [id,c]=val.split(":");if(c==="cursed"&&Math.random()<.45){await i.update({embeds:[embed("🧤 Oferta rechazada","«No, gracias. Esa pieza trae mala suerte».")],components:[]});return true;}if(!take(u,id,c)){await i.reply({content:"Ese objeto ya no está disponible.",ephemeral});return true;}const v=price(items[id].sell,c);u.coins+=v;u.stats.sold++;recordMissionProgress(u,"sell",1);await i.update({embeds:[embed("🤝 Trato cerrado",merchantComment(id,c)+"\nCompra "+items[id].name+conditionName(c)+" por **"+fmt(v)+" monedas**.")] ,components:[]});}
  else if(action==="blackmarket"){const m=serverState?.market,it=items[val],v=blackMarketPrice(val);if(!m||m.endsAt<Date.now()||!m.stock.includes(val)){await i.reply({content:"El vendedor ya se marchó o agotó ese objeto.",ephemeral});return true;}if(u.coins<v){await i.reply({content:"No tienes suficientes monedas.",ephemeral});return true;}u.coins-=v;add(u,val);m.stock=m.stock.filter(x=>x!==val);await i.update({embeds:[embed("🌑 Compra especial","Conseguiste **"+it.name+"** por "+fmt(v)+" monedas.")] ,components:[]});}
  await save();return true;
 }
 if(i.isButton()&&(action==="close"||action==="bagexit")){if(action==="close"){const sessionKey=(i.guildId||"dm")+":"+uid;if(sessions.get(sessionKey)?.type==="work")sessions.delete(sessionKey);}await i.deferUpdate();await i.message.delete().catch(()=>i.editReply({content:action==="bagexit"?"🎒 Bolsa cerrada.":"Menú cerrado.",embeds:[],components:[]}).catch(()=>{}));return true;}
 if(i.isButton()&&(action==="step"||action==="letter"||action==="sequence")){
  const sessionKey=(i.guildId||"dm")+":"+uid,s=sessions.get(sessionKey);
  if(!s||Date.now()-s.createdAt>180000){sessions.delete(sessionKey);await i.reply({content:"⏱️ La actividad expiró. Inicia otra cuando quieras.",ephemeral});return true;}
  if(s.type==="work"&&(!u.job||u.job.id!==s.jobId||!JOB_CATALOG[s.jobId])){sessions.delete(sessionKey);await i.update({embeds:[embed("Turno cancelado","El empleo asociado a esta actividad ya no coincide con tu puesto actual. Inicia un turno nuevo desde /work o b;work shift.")],components:[]});return true;}
  if(action==="letter"){
   const index=Number(value),letter=s.letterOptions?.[index];
   if(typeof letter!=="string"){await i.reply({content:"🔤 Esa letra ya no está disponible.",ephemeral});return true;}
   if(letter===s.word[s.letterProgress]){s.letterProgress++;s.score++;s.notice="✅ Buena elección. Sigue formando la palabra.";}
   else{s.lives--;s.notice="↩️ Esa letra no continúa la palabra. Inténtalo otra vez.";}
   if(s.lives<=0){sessions.delete(sessionKey);if(u.job)u.job.combo=0;setCooldown(u,"work");await save();await i.update({embeds:[embed("🔤 Turno incompleto","Se agotaron los intentos. No perdiste Bolts; podrás volver a intentarlo después del descanso.")],components:[]});return true;}
   if(s.letterProgress<s.word.length){await i.update({embeds:[sessionEmbed(s)],components:challengeRows(uid,s)});return true;}
   sessions.delete(sessionKey);s.score=3;
  }else if(action==="sequence"){
   if(value==="start"){s.phase="input";s.step=0;s.score=0;s.notice="";await i.update({embeds:[sessionEmbed(s)],components:challengeRows(uid,s)});return true;}
   if(s.phase!=="input"){await i.reply({content:"👀 Primero memoriza la secuencia.",ephemeral});return true;}
   const expected=s.sequence?.[s.step]?.value;
   if(value!==expected){s.lives--;s.step=0;s.score=0;s.notice="↩️ La secuencia no coincide. Empieza de nuevo; te quedan "+s.lives+" intentos.";}
   else{s.step++;s.score++;s.notice="";}
   if(s.lives<=0){sessions.delete(sessionKey);if(u.job)u.job.combo=0;setCooldown(u,"work");await save();await i.update({embeds:[embed("🧠 Secuencia incompleta","Se agotaron los intentos. No perdiste Bolts; podrás volver a intentarlo después del descanso.")],components:[]});return true;}
   if(s.step<s.sequence.length){await i.update({embeds:[sessionEmbed(s)],components:challengeRows(uid,s)});return true;}
   sessions.delete(sessionKey);s.score=3;
  }else if(s.challenge){
   const q=s.challenge[s.step];if(value===String.fromCharCode(97+q.correct)){s.score++;if(q.tip===true)s.tipEarned=true;}else s.lives--;s.step++;
   if(s.lives<=0){sessions.delete(sessionKey);if(s.type==="work"&&u.job)u.job.combo=0;if(s.type!=="wordgame"){setCooldown(u,s.type);await save();}await i.update({embeds:[embed("💤 Se terminaron los intentos","No llegaste a completar el desafío. ¡Puedes volver a probar!")],components:[]});return true;}
   if(s.step<s.challenge.length){await i.update({embeds:[sessionEmbed(s)],components:challengeRows(uid,s)});return true;}
   sessions.delete(sessionKey);
   if(s.score<(s.type==="wordgame"?1:2)){if(s.type==="work"&&u.job)u.job.combo=0;if(s.type!=="wordgame"){setCooldown(u,s.type);await save();}await i.update({embeds:[embed("🔤 Casi","No conseguiste la respuesta correcta. ¡A la próxima!")],components:[]});return true;}
   if(s.type==="wordgame"){await i.update({embeds:[embed("🎉 ¡Correcto!","¡Bien ahí! Resolviste el juego de palabras.")],components:[]});return true;}
  }else{
   if(value===s.sequence[s.step])s.score++;else s.lives--;s.step++;
   if(s.lives<=0){sessions.delete(sessionKey);if(s.type==="work"&&u.job)u.job.combo=0;setCooldown(u,s.type);await save();await i.update({embeds:[embed("🌧️ Evento fallido","El evento terminó y no conseguiste la recompensa. ¡La próxima sale!")],components:[]});return true;}
   if(s.step<3){await i.update({embeds:[sessionEmbed(s)],components:challengeRows(uid,s)});return true;}
   sessions.delete(sessionKey);
   if(s.score<2){if(s.type==="work"&&u.job)u.job.combo=0;setCooldown(u,s.type);await save();await i.update({embeds:[embed("🌧️ Actividad terminada","Esta vez no conseguiste un objeto. Puedes intentarlo cuando termine el descanso.")],components:[]});return true;}
  }
  const id=chooseReward(s,u);let desc="Conseguiste "+reward(u,id)+".";if(s.type!=="wordgame")recordMissionProgress(u,s.type==="work"?"work":"activity",1);let essenceFound=0;if(["work","mine","fish","gather","archery","crime"].includes(s.type)&&Math.random()<0.08){essenceFound=1+Math.floor(Math.random()*3);await awardRaceEssence(u.userId,essenceFound);desc+="\n✨ ¡Hallazgo poco común! Encontraste **"+essenceFound+" de esencia** durante la actividad.";}const raceMods=getRaceModifiers(u.userId),activityMultiplier=raceMods.activityMultipliers?.[s.type]||1,eventMultiplier=s.event?(raceMods.eventRewardMultiplier||1):1;if(s.boss){const bossCoins=Math.round(300*eventMultiplier*activityMultiplier*economyRewardMultiplier(u));u.coins+=bossCoins;desc+="\n🏆 Derrotaste al minijefe y recibiste **"+fmt(bossCoins)+" Bolts extra**.";}if(Math.random()<0.10){const box=Math.random()<0.5?"supply_crate":"mystery_crate";add(u,box);desc+="\n📦 Además encontraste una caja: **"+items[box].name+"**. Usá b;usar mystery_crate para abrirla.";}if(s.type==="work"){if(u.job&&u.job.id===s.jobId){const job=JOB_CATALOG[s.jobId],fixedPay=Number(job?.pay)||120;u.job.combo=s.score===3?(Number(u.job.combo)||0)+1:0;const comboBonus=Math.min(25,u.job.combo*5),raceBonus=getRaceModifiers(u.userId).payMultiplier,regularPay=Math.round(fixedPay*(1+comboBonus/100)*raceBonus*economyRewardMultiplier(u)),tipPay=s.tipEarned?Math.round(fixedPay*0.18):0,pay=regularPay+tipPay;u.coins+=pay;u.stats.jobs++;u.job.lastShiftAt=Date.now();u.job.shifts=(Number(u.job.shifts)||0)+1;u.jobExpired=false;u.job.tipsEarned=(Number(u.job.tipsEarned)||0)+tipPay;desc+="\n💼 Pago del turno: **"+fmt(regularPay)+" Bolts** · combo: **"+u.job.combo+"** (+"+comboBonus+"%)."+(tipPay?"\n💌 ¡Conseguiste una propina de **"+fmt(tipPay)+" Bolts**!":"\n💌 Esta vez no cayó propina; quizá la próxima.")+"\n🪙 Total recibido: **"+fmt(pay)+" Bolts**.";}setCooldown(u,"work");}if(["mine","fish","gather","archery","crime"].includes(s.type)){const basePay={mine:45,fish:52,gather:35,archery:45,crime:70}[s.type],activityPay=Math.round(basePay*activityMultiplier*eventMultiplier*economyRewardMultiplier(u));u.coins+=activityPay;desc+="\n🪙 Recompensa de actividad: **"+fmt(activityPay)+" Bolts** (incluye tu bonificación racial).";}if(s.type==="mine"){u.stats.mined++;setCooldown(u,"mine");}if(s.type==="fish"){u.stats.fished++;setCooldown(u,"fish");}if(s.type==="gather"){u.stats.gathered++;setCooldown(u,"gather");}if(s.type==="archery"){u.stats.archery=(Number(u.stats.archery)||0)+1;setCooldown(u,"archery");}if(s.type==="crime"){u.stats.crimes++;setCooldown(u,"crime");}
  await save();await i.update({embeds:[embed("🎉 Actividad completada",desc)],components:[]});return true;
 }
 return true;
}

export function getGlobalEconomyProfile(userId) {
 const u=state.globalUsers?.[String(userId)];
 if(!u)return null;
 return {coins:Number(u.coins)||0,bank:Number(u.bank)||0,totalCoins:(Number(u.coins)||0)+(Number(u.bank)||0),items:stacks(u).reduce((sum,item)=>sum+item.amount,0),jobs:Number(u.stats?.jobs)||0,mined:Number(u.stats?.mined)||0,fished:Number(u.stats?.fished)||0,gathered:Number(u.stats?.gathered)||0,adventures:Number(u.stats?.crimes)||0,archery:Number(u.stats?.archery)||0,job:u.job?{id:u.job.id,name:JOB_CATALOG[u.job.id]?.name||u.job.id,emoji:JOB_CATALOG[u.job.id]?.emoji||"💼",risk:JOB_CATALOG[u.job.id]?.risk||"Tranquilo",pay:Number(JOB_CATALOG[u.job.id]?.pay)||0,tipsEarned:Number(u.job.tipsEarned)||0,shifts:Number(u.job.shifts)||0,combo:Number(u.job.combo)||0,lastShiftAt:Number(u.job.lastShiftAt)||0}:null,dailyClaims:Number(u.stats?.dailyClaims)||0,sold:Number(u.stats?.sold)||0};
}
export function getGlobalEconomyRank(userId) {
 const wallets=Object.values(state.globalUsers||{});
 const target=state.globalUsers?.[String(userId)];
 if(!target)return null;
 const total=wallet=>(Number(wallet?.coins)||0)+(Number(wallet?.bank)||0);
 const targetTotal=total(target);
 return {rank:1+wallets.filter(wallet=>total(wallet)>targetTotal).length,total:wallets.length};
}
export function getGlobalEconomyLeaderboard(limit=10) {
 return Object.entries(state.globalUsers||{}).map(([userId,wallet])=>({userId,coins:(Number(wallet.coins)||0)+(Number(wallet.bank)||0),availableCoins:Number(wallet.coins)||0,bank:Number(wallet.bank)||0,name:wallet.discordIdentity?.globalName||wallet.discordIdentity?.username||"",username:wallet.discordIdentity?.username||"",avatarUrl:wallet.discordIdentity?.avatarUrl||""})).sort((a,b)=>b.coins-a.coins).slice(0,Math.max(1,Math.min(50,Number(limit)||10)));
}
export async function recordGlobalEconomyIdentity(discordUser) {
 if(!discordUser?.id)return false;
 const wallet=state.globalUsers?.[String(discordUser.id)];
 if(!wallet)return false;
 let avatarUrl="";try{avatarUrl=discordUser.displayAvatarURL({size:128,extension:"png"});}catch{}
 const identity={username:String(discordUser.username||""),globalName:String(discordUser.globalName||discordUser.username||""),avatarUrl};
 if(JSON.stringify(wallet.discordIdentity||{})===JSON.stringify(identity))return false;
 wallet.discordIdentity=identity;await save();return true;
}
export function getEconomyProfileSummary(guildId, userId) {
 const u=user(guildId,userId);
 return {
  coins:u.coins,
  bank:u.bank,
  totalCoins:u.coins+u.bank,
  items:stacks(u).reduce((sum,item)=>sum+item.amount,0),
  jobs:Number(u.stats.jobs)||0,
  mined:Number(u.stats.mined)||0,
  fished:Number(u.stats.fished)||0,
  gathered:Number(u.stats.gathered)||0,
   archery:Number(u.stats.archery)||0,
   job:u.job?{id:u.job.id,shifts:Number(u.job.shifts)||0,lastShiftAt:Number(u.job.lastShiftAt)||0}:null,
  adventures:Number(u.stats.crimes)||0,
  dailyClaims:Number(u.stats.dailyClaims)||0,
  sold:Number(u.stats.sold)||0
 };
}

export function stopEconomyEvents(){if(globalThis.__mollyEconomyTimer){clearInterval(globalThis.__mollyEconomyTimer);globalThis.__mollyEconomyTimer=null;}}

export function startEconomyEvents(client){
 if(globalThis.__mollyEconomyTimer)clearInterval(globalThis.__mollyEconomyTimer);
 globalThis.__mollyEconomyTimer=setInterval(async()=>{
  const hour=Number(new Intl.DateTimeFormat("en-US",{timeZone:"America/Bogota",hour:"2-digit",hourCycle:"h23"}).format(new Date()));
  let expired=false;
  for(const wallet of Object.values(state.globalUsers||{})){if(wallet.job&&Date.now()-Number(wallet.job.lastShiftAt||wallet.job.hiredAt||Date.now())>=72*60*60*1000){wallet.job=null;wallet.jobExpired=true;expired=true;}}
  if(expired)await save();
  let auctionsSettled=false;
  for(const server of client.guilds.cache.values())if(settleExpiredAuctions(server.id))auctionsSettled=true;
  if(auctionsSettled)await save();
  if(hour<20&&hour>=5)return;
  for(const g of client.guilds.cache.values()){
   const d=guild(g.id);if(d.market&&d.market.endsAt<=Date.now()){d.market=null;await save();}
   if(!config.market?.enabled||!d.marketChannelId||d.market||Date.now()-d.lastMarketCheck<600000)continue;
   d.lastMarketCheck=Date.now();if(Math.random()>(config.market?.chancePerCheck??.002))continue;
   const ch=await g.channels.fetch(d.marketChannelId).catch(()=>null);if(!ch?.isTextBased())continue;
   const stock=["mystery_crate","moonstone","lucky_charm","starlight_relic","cracked_crown","moon_lantern","fox_mask","lunar_profile_frame","starry_background","sakura_hairpin"].sort(()=>Math.random()-.5).slice(0,4);
   d.market={endsAt:Date.now()+300000,stock};await save();
   await ch.send({embeds:[embed("🌑 ¡Apareció el mercado temporal!","Un vendedor misterioso llegó. Tienes **5 minutos** antes de que desaparezca. Usa /mercado ver.")] }).catch(()=>{});
   setTimeout(async()=>{const current=guild(g.id);if(current.market&&current.market.endsAt<=Date.now()){current.market=null;await save();}},300000);
  }
 },60000);
}
