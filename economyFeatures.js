import fs from "node:fs";
import path from "node:path";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, StringSelectMenuBuilder, SlashCommandBuilder, PermissionFlagsBits, ChannelSelectMenuBuilder, ChannelType } from "discord.js";
import { getRaceModifiers } from "./raceFeatures.js";
import { collectDashboardFields } from "./dashboardInput.js";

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
 astral_bow:{name:"Arco de luz rúnica",emoji:"🏹",price:380,sell:95,rarity:"Poco común",description:"Un arco mágico para desafíos de dianas rúnicas."},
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
 starlight_relic:{name:"Reliquia estelar",emoji:"✨",price:0,sell:900,rarity:"Legendario",description:"Recompensa única de Molly."},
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
 moon_lantern:{name:"Farol de luna",emoji:"🏮",price:0,sell:620,rarity:"Épico",category:"collectibles",description:"Un farol artesanal que guarda el brillo de la luna."},
 fox_mask:{name:"Máscara kitsune",emoji:"🦊",price:0,sell:850,rarity:"Épico",category:"collectibles",description:"Una máscara tradicional inspirada en los espíritus zorro."},
 lunar_profile_frame:{name:"Marco de noche lunar",emoji:"🌙",price:0,sell:1100,rarity:"Legendario",category:"cosmetics",description:"Un marco de perfil de edición legendaria."}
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
  catch(error) { console.error("[MOLLY][ECONOMY] PostgreSQL no respondió; se conserva la copia local:",error.message); }
 }
 writeLocal(file,value);
}
async function save(){await persistDocument("economy-state.json",STATE_PATH,state);}
if(legacyWalletsChanged||!state.globalMigrationSavedAt){state.globalMigrationSavedAt=Date.now();await save();}
let economyCatalogueChanged=false;
for(const [id,definition] of Object.entries(defaultItems)){if(!items[id]){items[id]={...definition};economyCatalogueChanged=true;}}
if(economyCatalogueChanged)await persistDocument("economy-items.json",ITEMS_PATH,items);
async function saveConfig(){await persistDocument("economy-config.json",CONFIG_PATH,config);}
function guild(g){state.guilds[g]||={users:{},marketChannelId:null,market:null,lastMarketCheck:0};return state.guilds[g];}
function user(g,u){state.globalUsers ||= {};state.globalUsers[u]||={coins:350,inventory:{},cooldowns:{},dailyAt:0,stats:{jobs:0,mined:0,fished:0,gathered:0,crimes:0,sold:0,dailyClaims:0}};const x=state.globalUsers[u];x.userId=String(u);x.jobReapplyAt=Number(x.jobReapplyAt)||0;x.discordIdentity||=null;x.coins=Number.isFinite(Number(x.coins))?Number(x.coins):350;x.inventory||={};x.cooldowns||={};x.dailyAt=Number(x.dailyAt)||0;x.stats||={};x.stats.jobs??=0;x.stats.mined??=0;x.stats.fished??=0;x.stats.gathered??=0;x.stats.archery??=0;x.stats.crimes??=0;x.stats.sold??=0;x.stats.dailyClaims??=0;x.job??=null;x.jobExpired??=false;x.upgrades||={};x.upgrades.rodLevel??=0;x.upgrades.bowLevel??=0;x.boosts||={};x.bank=Math.max(0,Math.min(BANK_LIMIT,Number(x.bank)||0));x.bankHistory=Array.isArray(x.bankHistory)?x.bankHistory:[];x.missions||={};x.collections||={claimed:[]};x.collections.claimed||=[];x.stats.crafted??=0;x.stats.missionClaims??=0;refreshMissionPeriods(x);return x;}
const fmt=n=>Number(n).toLocaleString("es-CO");

const BANK_LIMIT=1000000000;
const CRAFTING_RECIPES={
 moon_lantern:{output:"moon_lantern",materials:{moon_dust:2,enchanted_wood:1,crystal_shard:2},cost:350},
 fox_mask:{output:"fox_mask",materials:{silk_thread:2,blue_flower:1,moonstone:1},cost:700},
 lunar_profile_frame:{output:"lunar_profile_frame",materials:{starlight_shard:3,ancient_gem:1,silver_ore:2},cost:1600}
};
const ITEM_CATEGORY_LABELS={all:"Todos",tools:"Herramientas",consumables:"Consumibles",cosmetics:"Personalización",materials:"Materiales",collectibles:"Coleccionables",crates:"Cajas"};
const ITEM_CATEGORY_MAP={
 tools:["rusty_pickaxe","willow_rod","canvas_bag","astral_bow","rod_upgrade_kit","pickaxe_upgrade_kit","bag_upgrade_kit","bow_upgrade_kit"],
 consumables:["lucky_bait","glow_bait","focus_charm","festival_bento","lucky_tea","expedition_pass"],
 cosmetics:["sakura_hairpin","starry_background","lunar_profile_frame"],
 materials:["copper_ore","silver_ore","gold_ore","crystal_shard","iron_ingot","forest_herb","silk_thread","starlight_shard","moon_dust","enchanted_wood","rune_fragment"],
 collectibles:["lucky_charm","ancient_gem","target_medal","moonstone","river_fish","river_trout","golden_koi","silver_salmon","crystal_carp","moon_jelly","star_whale","sealed_letter","starlight_relic","cracked_crown","blue_flower","honey_bread","parcel","moon_lantern","fox_mask"],
 crates:["mystery_crate","supply_crate"]
};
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
 if(!["festival_bento","lucky_tea","expedition_pass"].includes(id)||!take(u,id,"normal"))return "No tienes ese consumible disponible en tu inventario.";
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
function rollCondition(u){const lucky=Number(u?.boosts?.luckUntil||0)>Date.now();const r=Math.random();return r<(lucky ? 0.22 : 0.08)?"blessed":r<0.16?"cursed":"normal";}
function embed(title,description){return new EmbedBuilder().setColor(0xE8A8D8).setTitle(title).setDescription(description).setFooter({text:"Molly • Economía"}).setTimestamp();}
function row(uid,action,opts){return new ActionRowBuilder().addComponents(opts.map(([v,label])=>new ButtonBuilder().setCustomId("econ:"+uid+":"+action+":"+v).setLabel(label).setStyle(ButtonStyle.Primary)));}
function inventoryText(u){const a=stacks(u);return a.length?a.map(s=>items[s.id].emoji+" **"+items[s.id].name+"** ×"+s.amount+conditionName(s.condition)+" · "+fmt(price(items[s.id].sell,s.condition))+" monedas").join("\n").slice(0,3900):"Tu inventario está vacío.";}

function shopEmbedFor(category="all"){
 const selected=Object.prototype.hasOwnProperty.call(ITEM_CATEGORY_LABELS,category)?category:"all";
 const listed=Object.entries(items).filter(([id,item])=>Number(item.price)>0&&(selected==="all"||economyItemCategory(id)===selected));
 const lines=listed.map(([id,item])=>item.emoji+" **"+item.name+"** — **"+fmt(item.price)+" Bolts** · "+item.rarity+"\n"+String(item.description||"").slice(0,180));
 let description=lines.join("\n\n")||"No hay artículos disponibles en esta categoría.";
 if(listed.length>25)description+="\n\nSelecciona una categoría para ver artículos adicionales en el menú.";
 return {embed:embed("🏪 Tienda de Molly · "+ITEM_CATEGORY_LABELS[selected],description.slice(0,3900)),listed,category:selected};
}
function shopComponentsFor(userId,category="all"){
 const listing=shopEmbedFor(category);
 const categories=Object.entries(ITEM_CATEGORY_LABELS).map(([value,label])=>({label,value,default:value===listing.category}));
 const rows=[new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
  .setCustomId("econ:"+userId+":shopcategory:select")
  .setPlaceholder("Selecciona una categoría")
  .addOptions(categories))];
 const options=listing.listed.slice(0,25).map(([id,item])=>({label:String(item.name).slice(0,100),value:id,description:(fmt(item.price)+" Bolts · "+item.rarity).slice(0,100)}));
 if(options.length)rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
  .setCustomId("econ:"+userId+":buy:select")
  .setPlaceholder("Selecciona un artículo para comprar")
  .addOptions(options)));
 return rows;
}
function sellComponentsFor(userId,u,filterId=null){
 const available=stacks(u).filter(stack=>items[stack.id]?.sell>0&&(!filterId||stack.id===filterId));
 const options=available.slice(0,25).map(stack=>({label:(items[stack.id].name+" ×"+stack.amount).slice(0,100),value:stack.id+":"+stack.condition,description:(conditionName(stack.condition)+" · "+fmt(price(items[stack.id].sell,stack.condition))+" Bolts").slice(0,100)}));
 return options.length?[new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
  .setCustomId("econ:"+userId+":sell:select")
  .setPlaceholder("Selecciona el objeto que quieres vender")
  .addOptions(options))]:[];
}function sellComponentsFor(userId,u,filterId=null){
 const available=stacks(u).filter(stack=>items[stack.id]?.sell>0&&(!filterId||stack.id===filterId));
 const options=available.slice(0,25).map(stack=>({label:(items[stack.id].name+" ×"+stack.amount).slice(0,100),value:stack.id+":"+stack.condition,description:(conditionName(stack.condition)+" · "+fmt(price(items[stack.id].sell,stack.condition))+" Bolts").slice(0,100)}));
 return options.length?[new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
  .setCustomId("econ:"+userId+":sell:select")
  .setPlaceholder("Selecciona el objeto que quieres vender")
  .addOptions(options))]:[];
}