import fs from "node:fs";
import path from "node:path";
import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, AttachmentBuilder } from "discord.js";
import { spawn } from "node:child_process";
import os from "node:os";
import ffmpegPath from "ffmpeg-static";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { registerInteraction, getProfile } from "./logic.js";

const FILE=path.resolve("./interaction-data.json");
const CATALOG=path.resolve("./interaction-links.json");
const DEFAULT={guilds:{},users:{},marriages:{}};
function read(file,fallback){try{return JSON.parse(fs.readFileSync(file,"utf8"));}catch{return structuredClone(fallback);}}
let data=isDatabaseReady()?(await getStoredJson("interaction-data.json",null)??read(FILE,DEFAULT)):read(FILE,DEFAULT);
data.guilds||={};data.users||={};data.marriages||={};
async function save(){const tmp=FILE+".tmp";fs.writeFileSync(tmp,JSON.stringify(data,null,2));fs.renameSync(tmp,FILE);if(isDatabaseReady())await setStoredJson("interaction-data.json",data);}
function profile(id){const p=getProfile(id);return {given:Object.values(p.interactions?.given||{}).reduce((a,b)=>a+Number(b||0),0),received:Object.values(p.interactions?.received||{}).reduce((a,b)=>a+Number(b||0),0),actions:p.interactions?.given||{},receivedActions:p.interactions?.received||{},gifs:p.gifs||{}};}
let catalog=read(CATALOG,{});
catalog.actions ||= {};
const ACTION_DEFINITIONS = {
 hug:["Abrazo",["hug","hugs"]],
 kiss:["Beso",["kiss","kisses"]],
 pat:["Caricia",["pat pat","headpat","head pat","pat"]],
 cuddle:["Acurrucarse",["cuddle","cuddles"]],
 slap:["Bofetada de broma",["slap","slaps"]],
 handhold:["Tomarse de la mano",["hand hold","hold hands","handhold"]],
 bite:["Mordisquito de broma",["bite","bites"]],
 poke:["Tocar",["poke","pokes"]],
 wave:["Saludar",["wave","waves","wabe","wave hand"]],
 dance:["Bailar",["dance","dances"]],
 blush:["Sonrojarse",["blush"]],
 cry:["Llorar",["cry","cries"]],
 smile:["Sonreír",["smile","smiles"]],
 bonk:["Golpecito de broma",["bonk","bonks"]],
 cheer:["Animar",["cheer","cheers"]],
 laugh:["Reír",["laugh","laughs"]],
 wink:["Guiñar",["wink","winks"]],
 nom:["Compartir comida",["nom"]],
 love:["Enviar cariño",["love"]],
 boop:["Hacer boop",["boop"]],
 comfort:["Consolar",["comfort","comforts"]],
 celebrate:["Celebrar",["celebrate","celebrates"]],
 salute:["Saludar formalmente",["salute"]],
 welcome:["Dar la bienvenida",["welcome"]],
 thank:["Dar las gracias",["thank","thanks"]],
 highfive:["Chocar los cinco",["high five","high-five","highfive"]],
 spin:["Dar una vuelta",["spin"]],
 carry:["Llevar en brazos",["carry"]],
 feed:["Dar comida",["feed"]],
 shrug:["Encogerse de hombros",["shrug"]],
 facepalm:["Facepalm",["facepalm"]],
 stare:["Mirar fijamente",["stare"]],
 handshake:["Dar la mano",["handshake","shake hands"]],
 fistbump:["Chocar puños",["fist bump","fist-bump","fistbump"]],
 nuzzle:["Frotar la nariz",["nuzzle","nuzzles"]],
 pout:["Hacer puchero",["pout","pouts"]],
 nod:["Asentir",["nod","nods"]],
 clap:["Aplaudir",["clap","claps"]],
 happy:["Alegrarse",["happy"]],
 confused:["Confundirse",["confused"]],
 scared:["Asustarse",["scared"]],
 sleep:["Dormir",["sleep","sleeps"]]
};
const ACTION_VERBS = {
 hug:"abraza", kiss:"besa", pat:"acaricia", cuddle:"se acurruca junto a",
 slap:"da una bofetada de broma a", handhold:"toma de la mano a", bite:"da un mordisquito de broma a",
 poke:"toca a", wave:"saluda a", dance:"baila con", blush:"se sonroja por", cry:"llora junto a",
 smile:"sonríe a", bonk:"da un golpecito de broma a", cheer:"anima a", laugh:"ríe con", wink:"le guiña un ojo a",
 nom:"comparte comida con", love:"envía cariño a", boop:"hace boop a", comfort:"consuela a",
 celebrate:"celebra con", salute:"saluda formalmente a", welcome:"da la bienvenida a", thank:"le da las gracias a",
 highfive:"choca los cinco con", spin:"da una vuelta con", carry:"lleva en brazos a", feed:"da de comer a",
 shrug:"se encoge de hombros junto a", facepalm:"hace facepalm junto a", stare:"mira fijamente a",
 handshake:"le da la mano a", fistbump:"choca los puños con", nuzzle:"frota su nariz con", pout:"hace pucheros junto a",
 nod:"asiente a", clap:"aplaude a", happy:"se alegra con", confused:"se confunde junto a", scared:"se asusta junto a",
 sleep:"se queda dormido junto a"
};
for (const [key,[label]] of Object.entries(ACTION_DEFINITIONS)) {
 const entry=catalog.actions[key] ||= {label,links:[]};
 entry.label ||= label;
 entry.links=Array.isArray(entry.links)?entry.links:[];
}
if(catalog.actions.wavehand){
 const wave=catalog.actions.wave ||= {label:"Saludar",links:[]};
 wave.links=[...new Set([...(wave.links||[]),...(catalog.actions.wavehand.links||[])])];
 delete catalog.actions.wavehand;
}
// La lista de acciones debe salir de las definiciones, no del catálogo cargado al arrancar.
// El catálogo persistente se carga después de iniciar PostgreSQL; calcularla antes dejaba []
// cuando el archivo local estaba vacío y por eso nunca se reconocían los nombres al guardar GIF.
const actionNames=Object.keys(ACTION_DEFINITIONS);
export async function initializeInteractionLibrary(){
 if(!isDatabaseReady())return false;
 const stored=await getStoredJson("interaction-links.json",null).catch(()=>null);
 if(stored&&stored.actions&&typeof stored.actions==="object"){
  catalog=stored;
  catalog.actions ||= {};
  if(catalog.actions.wavehand){const wave=catalog.actions.wave||{label:"Saludar",links:[]};wave.links=[...new Set([...(wave.links||[]),...(catalog.actions.wavehand.links||[])])];catalog.actions.wave=wave;delete catalog.actions.wavehand;}
  for(const [key,[label]] of Object.entries(ACTION_DEFINITIONS)){
   const entry=catalog.actions[key] ||= {label,links:[]};
   entry.label ||= label;
   entry.links=Array.isArray(entry.links)?entry.links:[];
  }
  await saveCatalog();
  return true;
 }
 return false;
}
async function saveCatalog(){
 const tmp=CATALOG+".tmp";
 fs.writeFileSync(tmp,JSON.stringify(catalog,null,2));
 fs.renameSync(tmp,CATALOG);
 if(isDatabaseReady())await setStoredJson("interaction-links.json",catalog);
}
function isAnimationUrl(rawUrl){
 try{
  const url=new URL(String(rawUrl));
  if(url.protocol!=="https:")return false;
  // Discord/tenor/klipy can serve animated GIFs as MP4 or WebM, including
  // images-ext proxy URLs whose path contains the original media URL.
  return /\.(?:gif|gifv|mp4|webm)(?:$|[?#/])/i.test(url.href);
 }catch{return false;}
}
function getMessageGifUrls(message){
 const attachments=[...(message.attachments?.values?.()||[])];
 const attachmentGifs=attachments
  .filter(file=>{
   const type=String(file.contentType||"").toLowerCase();
   const name=String(file.name||"").toLowerCase();
   return type.startsWith("image/gif")||type.startsWith("video/")||/\.(?:gif|gifv|mp4|webm)$/i.test(name);
  })
  .map(file=>file.url);
 const embedMedia=(message.embeds||[]).flatMap(embed=>[
  embed.image?.url,embed.thumbnail?.url,embed.video?.url,embed.url
 ]);
 // Accept both plain links and Discord Markdown links such as [GIF](https://...mp4).
 const linkedMedia=(String(message.content||"").match(/https:\/\/[^\s<>\])]+/gi)||[]);
 return [...new Set([...attachmentGifs,...embedMedia,...linkedMedia].filter(isAnimationUrl))];
}
async function ingestInteractionLibraryMessage(message,{confirm=false}={}){
 if(!message||message.author?.bot||message.channelId!=="1579210470450143403")return {handled:false,added:0};
 const channelId=message.channelId;
 const actionFromText=String(message.content||"").trim()?findAction(message.content.trim()):null;
 const candidates=getMessageGifUrls(message);
 catalog.activeActionByChannel||={};
 if(actionFromText)catalog.activeActionByChannel[channelId]=actionFromText;
 if(!candidates.length){
  if(actionFromText){
   await saveCatalog();
   if(confirm)await message.reply("🎞️ Categoría seleccionada: **"+(catalog.actions[actionFromText]?.label||actionFromText)+"**. Envíame los GIF en los siguientes mensajes y los guardaré automáticamente.").catch(()=>{});
   return {handled:true,added:0};
  }
  if(confirm&&[...(message.attachments?.values?.()||[])].length){
   await message.reply("Solo puedo registrar GIF y animaciones MP4/WebM o enlaces directos a esos archivos.").catch(()=>{});
   return {handled:true,added:0};
  }
  return {handled:false,added:0};
 }
 const action=actionFromText||catalog.activeActionByChannel[channelId];
 if(!action){
  if(confirm)await message.reply("Primero escribe el nombre de una categoría, por ejemplo **hug**, **kiss** o **pat**. Después envía sus GIF.").catch(()=>{});
  return {handled:true,added:0};
 }
 const entry=catalog.actions[action]||{label:ACTION_DEFINITIONS[action]?.[0]||action,links:[]};
 entry.links=Array.isArray(entry.links)?entry.links:[];
 const known=new Set(entry.links.map(value=>{try{const u=new URL(String(value));return u.origin+u.pathname;}catch{return String(value).split("?")[0];}}));
 let added=0;
 for(const rawUrl of candidates){
  let parsed;
  try{parsed=new URL(rawUrl);}catch{continue;}
  if(parsed.protocol!=="https:")continue;
  const key=parsed.origin+parsed.pathname;
  if(known.has(key))continue;
  entry.links.push(parsed.toString());known.add(key);added++;
 }
 catalog.actions[action]=entry;
 if(added)await saveCatalog();
 if(confirm)await message.reply(added
  ? "✅ ¡Animación recibida y guardada en PostgreSQL. Añadí **"+added+"** archivo(s) a **"+(entry.label||action)+"**. Esta categoría tiene ahora **"+entry.links.length+"** elementos."
  : "ℹ️ Ese GIF ya estaba guardado en **"+(entry.label||action)+"**; no creé un duplicado.").catch(()=>{});
 return {handled:true,added};
}
export async function handleInteractionLibraryMessage(message){
 const result=await ingestInteractionLibraryMessage(message,{confirm:true});
 return result.handled;
}
export async function backfillInteractionLibrary(channel){
 if(!channel||channel.id!=="1579210470450143403"||!channel.messages?.fetch)throw new Error("Canal de biblioteca no disponible o sin permiso para leer historial.");
 const pages=[];
 let before;
 while(true){
  const batch=await channel.messages.fetch({limit:100,...(before?{before}:{})});
  if(!batch.size)break;
  const messages=[...batch.values()];
  pages.push(messages);
  const oldest=messages.reduce((a,b)=>BigInt(a.id)<BigInt(b.id)?a:b);
  before=oldest.id;
  if(batch.size<100)break;
 }
 let scanned=0,added=0;
 for(const page of pages.reverse()){
  page.sort((a,b)=>BigInt(a.id)<BigInt(b.id)?-1:BigInt(a.id)>BigInt(b.id)?1:0);
  for(const message of page){
   if(message.author?.bot)continue;
   const result=await ingestInteractionLibraryMessage(message,{confirm:false});
   if(result.handled)scanned++;
   added+=result.added;
  }
  await saveCatalog();
 }
 catalog.historyBackfill||={};
 catalog.historyBackfill["1579210470450143403"]={completedAt:Date.now(),scannedMessages:scanned,addedGifs:added};
 await saveCatalog();
 return {scanned,added};
}
const marriage=new SlashCommandBuilder().setName("wedding").setDescription("Sistema de bodas de Molly.")
 .addSubcommand(s=>s.setName("propose").setDescription("Enviar una propuesta de boda.").addUserOption(o=>o.setName("usuario").setDescription("Persona a quien proponer").setRequired(true)))
 .addSubcommand(s=>s.setName("accept").setDescription("Aceptar una propuesta pendiente."))
 .addSubcommand(s=>s.setName("decline").setDescription("Rechazar una propuesta pendiente."))
 .addSubcommand(s=>s.setName("status").setDescription("Consultar tu estado de boda."));
// Solo se publican como comandos las acciones dirigidas a otra persona.
 // Las expresiones que se hacen por cuenta propia (llorar, sonreír, dormir, etc.)
 // permanecen como categorías internas de la biblioteca, pero no saturan Discord.
const SELF_ACTIONS = new Set(["cry","sleep","happy","confused"]);
const actionSlashCommand = new SlashCommandBuilder().setName("interact").setDescription("Enviar una interacción social")
.addSubcommandGroup(g=>g.setName("gestos").setDescription("Gestos y acciones")
  .addSubcommand(s=>{s.setName("hug").setDescription(SELF_ACTIONS.has("hug")?"hug (acción individual)":"hug a otra persona.");if(!SELF_ACTIONS.has("hug"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("kiss").setDescription(SELF_ACTIONS.has("kiss")?"kiss (acción individual)":"kiss a otra persona.");if(!SELF_ACTIONS.has("kiss"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("pat").setDescription(SELF_ACTIONS.has("pat")?"pat (acción individual)":"pat a otra persona.");if(!SELF_ACTIONS.has("pat"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("cuddle").setDescription(SELF_ACTIONS.has("cuddle")?"cuddle (acción individual)":"cuddle a otra persona.");if(!SELF_ACTIONS.has("cuddle"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("slap").setDescription(SELF_ACTIONS.has("slap")?"slap (acción individual)":"slap a otra persona.");if(!SELF_ACTIONS.has("slap"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("handhold").setDescription(SELF_ACTIONS.has("handhold")?"handhold (acción individual)":"handhold a otra persona.");if(!SELF_ACTIONS.has("handhold"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("bite").setDescription(SELF_ACTIONS.has("bite")?"bite (acción individual)":"bite a otra persona.");if(!SELF_ACTIONS.has("bite"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("poke").setDescription(SELF_ACTIONS.has("poke")?"poke (acción individual)":"poke a otra persona.");if(!SELF_ACTIONS.has("poke"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("wave").setDescription(SELF_ACTIONS.has("wave")?"wave (acción individual)":"wave a otra persona.");if(!SELF_ACTIONS.has("wave"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("dance").setDescription(SELF_ACTIONS.has("dance")?"dance (acción individual)":"dance a otra persona.");if(!SELF_ACTIONS.has("dance"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("blush").setDescription(SELF_ACTIONS.has("blush")?"blush (acción individual)":"blush a otra persona.");if(!SELF_ACTIONS.has("blush"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("cry").setDescription(SELF_ACTIONS.has("cry")?"cry (acción individual)":"cry a otra persona.");if(!SELF_ACTIONS.has("cry"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("smile").setDescription(SELF_ACTIONS.has("smile")?"smile (acción individual)":"smile a otra persona.");if(!SELF_ACTIONS.has("smile"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("bonk").setDescription(SELF_ACTIONS.has("bonk")?"bonk (acción individual)":"bonk a otra persona.");if(!SELF_ACTIONS.has("bonk"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("cheer").setDescription(SELF_ACTIONS.has("cheer")?"cheer (acción individual)":"cheer a otra persona.");if(!SELF_ACTIONS.has("cheer"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("laugh").setDescription(SELF_ACTIONS.has("laugh")?"laugh (acción individual)":"laugh a otra persona.");if(!SELF_ACTIONS.has("laugh"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("wink").setDescription(SELF_ACTIONS.has("wink")?"wink (acción individual)":"wink a otra persona.");if(!SELF_ACTIONS.has("wink"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("nom").setDescription(SELF_ACTIONS.has("nom")?"nom (acción individual)":"nom a otra persona.");if(!SELF_ACTIONS.has("nom"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("love").setDescription(SELF_ACTIONS.has("love")?"love (acción individual)":"love a otra persona.");if(!SELF_ACTIONS.has("love"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("boop").setDescription(SELF_ACTIONS.has("boop")?"boop (acción individual)":"boop a otra persona.");if(!SELF_ACTIONS.has("boop"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("comfort").setDescription(SELF_ACTIONS.has("comfort")?"comfort (acción individual)":"comfort a otra persona.");if(!SELF_ACTIONS.has("comfort"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
 )
.addSubcommandGroup(g=>g.setName("expresiones").setDescription("Expresiones y reacciones")
  .addSubcommand(s=>{s.setName("celebrate").setDescription(SELF_ACTIONS.has("celebrate")?"celebrate (acción individual)":"celebrate a otra persona.");if(!SELF_ACTIONS.has("celebrate"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("salute").setDescription(SELF_ACTIONS.has("salute")?"salute (acción individual)":"salute a otra persona.");if(!SELF_ACTIONS.has("salute"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("welcome").setDescription(SELF_ACTIONS.has("welcome")?"welcome (acción individual)":"welcome a otra persona.");if(!SELF_ACTIONS.has("welcome"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("thank").setDescription(SELF_ACTIONS.has("thank")?"thank (acción individual)":"thank a otra persona.");if(!SELF_ACTIONS.has("thank"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("highfive").setDescription(SELF_ACTIONS.has("highfive")?"highfive (acción individual)":"highfive a otra persona.");if(!SELF_ACTIONS.has("highfive"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("spin").setDescription(SELF_ACTIONS.has("spin")?"spin (acción individual)":"spin a otra persona.");if(!SELF_ACTIONS.has("spin"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("carry").setDescription(SELF_ACTIONS.has("carry")?"carry (acción individual)":"carry a otra persona.");if(!SELF_ACTIONS.has("carry"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("feed").setDescription(SELF_ACTIONS.has("feed")?"feed (acción individual)":"feed a otra persona.");if(!SELF_ACTIONS.has("feed"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("shrug").setDescription(SELF_ACTIONS.has("shrug")?"shrug (acción individual)":"shrug a otra persona.");if(!SELF_ACTIONS.has("shrug"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("facepalm").setDescription(SELF_ACTIONS.has("facepalm")?"facepalm (acción individual)":"facepalm a otra persona.");if(!SELF_ACTIONS.has("facepalm"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("stare").setDescription(SELF_ACTIONS.has("stare")?"stare (acción individual)":"stare a otra persona.");if(!SELF_ACTIONS.has("stare"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("handshake").setDescription(SELF_ACTIONS.has("handshake")?"handshake (acción individual)":"handshake a otra persona.");if(!SELF_ACTIONS.has("handshake"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("fistbump").setDescription(SELF_ACTIONS.has("fistbump")?"fistbump (acción individual)":"fistbump a otra persona.");if(!SELF_ACTIONS.has("fistbump"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("nuzzle").setDescription(SELF_ACTIONS.has("nuzzle")?"nuzzle (acción individual)":"nuzzle a otra persona.");if(!SELF_ACTIONS.has("nuzzle"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("pout").setDescription(SELF_ACTIONS.has("pout")?"pout (acción individual)":"pout a otra persona.");if(!SELF_ACTIONS.has("pout"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("nod").setDescription(SELF_ACTIONS.has("nod")?"nod (acción individual)":"nod a otra persona.");if(!SELF_ACTIONS.has("nod"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("clap").setDescription(SELF_ACTIONS.has("clap")?"clap (acción individual)":"clap a otra persona.");if(!SELF_ACTIONS.has("clap"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("happy").setDescription(SELF_ACTIONS.has("happy")?"happy (acción individual)":"happy a otra persona.");if(!SELF_ACTIONS.has("happy"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("confused").setDescription(SELF_ACTIONS.has("confused")?"confused (acción individual)":"confused a otra persona.");if(!SELF_ACTIONS.has("confused"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("scared").setDescription(SELF_ACTIONS.has("scared")?"scared (acción individual)":"scared a otra persona.");if(!SELF_ACTIONS.has("scared"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
  .addSubcommand(s=>{s.setName("sleep").setDescription(SELF_ACTIONS.has("sleep")?"sleep (acción individual)":"sleep a otra persona.");if(!SELF_ACTIONS.has("sleep"))s.addUserOption(o=>o.setName("usuario").setDescription("Persona destinataria").setRequired(true));return s;})
 );
export const interactionSlashCommands=[actionSlashCommand.toJSON(),marriage.toJSON()];
function pick(list){return list[Math.floor(Math.random()*list.length)];}
function validUrl(value){try{const u=new URL(value);return u.protocol==="https:";}catch{return false;}}
function mediaExtension(rawUrl){
 try{return new URL(rawUrl).pathname.split(".").pop().toLowerCase();}catch{return "";}
}
async function prepareInteractionMedia(url){
 const extension=mediaExtension(url);
 if(extension==="gif")return {image:url,files:[]};
 if(!["mp4","webm"].includes(extension))throw new Error("El enlace no termina en GIF, MP4 o WebM.");
 if(!ffmpegPath)throw new Error("FFmpeg no está disponible.");
 const response=await fetch(url,{redirect:"follow"});
 if(!response.ok)throw new Error("No se pudo descargar la animación (HTTP "+response.status+").");
 const input=Buffer.from(await response.arrayBuffer());
 if(!input.length||input.length>20*1024*1024)throw new Error("La animación está vacía o supera 20 MB.");
 const dir=await fs.promises.mkdtemp(path.join(os.tmpdir(),"molly-media-"));
 const inputPath=path.join(dir,"source.media"),outputPath=path.join(dir,"interaction.gif");
 try{
  await fs.promises.writeFile(inputPath,input);
  await new Promise((resolve,reject)=>{
   const args=["-y","-i",inputPath,"-t","4","-vf","fps=10,scale=420:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=96[p];[s1][p]paletteuse","-loop","0","-fs","7600000",outputPath];
   const child=spawn(ffmpegPath,args,{stdio:"ignore"});
   const timer=setTimeout(()=>child.kill("SIGKILL"),20000);
   child.once("error",error=>{clearTimeout(timer);reject(error);});
   child.once("close",code=>{clearTimeout(timer);code===0?resolve():reject(new Error("Falló la conversión a GIF."));});
  });
  const output=await fs.promises.readFile(outputPath);
  if(!output.length||output.length>7.8*1024*1024)throw new Error("El GIF convertido supera el límite.");
  return {image:"attachment://molly-interaction.gif",files:[new AttachmentBuilder(output,{name:"molly-interaction.gif"})]};
 }finally{await fs.promises.rm(dir,{recursive:true,force:true}).catch(()=>{});}
}
function interactionCountersEmbed(embed,senderName,targetName,action,sender,target){
 const rawLabel=String(catalog.actions?.[action]?.label||ACTION_DEFINITIONS[action]?.[0]||action).trim().toLocaleLowerCase();
 const pluralLabels={
  hug:"abrazos",kiss:"besos",pat:"caricias",cuddle:"acurrucadas",slap:"bofetadas de broma",
  handhold:"veces tomados de la mano",bite:"mordisquitos de broma",poke:"toques",wave:"saludos",
  dance:"bailes",blush:"sonrojos",cry:"llantos",smile:"sonrisas",bonk:"golpecitos de broma",
  cheer:"ánimos",laugh:"risas",wink:"guiños",nom:"comidas compartidas",love:"muestras de cariño",
  boop:"boops",comfort:"consuelos",celebrate:"celebraciones",salute:"saludos formales",
  welcome:"bienvenidas",thank:"agradecimientos",highfive:"choques de cinco",spin:"vueltas",
  carry:"veces llevando en brazos",feed:"veces dando comida",shrug:"encogimientos de hombros",
  facepalm:"facepalms",stare:"miradas",handshake:"apretones de manos",fistbump:"choques de puños",
  nuzzle:"roces de nariz",pout:"pucheros",nod:"asentimientos",clap:"aplausos",happy:"momentos de alegría",
  confused:"confusiones",scared:"sustos",sleep:"siestas"
 };
 const label=pluralLabels[action]||rawLabel+"s";
 const given=Number(sender.actions?.[action]||0);
 const received=Number(target.receivedActions?.[action]||0);
 const compact="-# "+senderName+" dio "+given+" "+label+"\n-# "+targetName+" recibió "+received+" "+label;
 const current=embed.data.description||"";
 return embed.setDescription(current+"\n"+compact);
}

const actionAliases=Object.fromEntries(Object.entries(ACTION_DEFINITIONS).map(([key,[,aliases]])=>[key,aliases]));
function findAction(raw){
 const value=String(raw||"").trim().toLowerCase().replace(/\s+/g," ");
 return actionNames.find(key=>key===value||String(catalog.actions[key]?.label||"").toLowerCase()===value||(actionAliases[key]||[]).includes(value))||null;
}

function buttons(action,senderId,targetId){return new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_interact:"+action+":"+senderId+":"+targetId).setLabel("Corresponder").setStyle(ButtonStyle.Primary));}
export async function handleInteractionFeatures(i){
 if(!i.isChatInputCommand())return false;
 const actionName=i.commandName==="interact"?i.options.getSubcommand():i.commandName==="welcome-member"?"welcome":i.commandName;
 const slashAction = ACTION_DEFINITIONS[actionName];
 if(slashAction){
  if(!i.guild){await i.reply({content:"Este comando solo funciona dentro de un servidor.",ephemeral:true});return true;}
  const action=actionName;
  const selfAction=SELF_ACTIONS.has(action);
  const target=selfAction?i.user:i.options.getUser("usuario",true);
  if(!selfAction&&(target.bot||target.id===i.user.id)){await i.reply({content:"Menciona a otra persona; no puedes enviarte una interacción a ti mismo ni a un bot.",ephemeral:true});return true;}
  const config=catalog.actions?.[action],urls=(config?.links||[]).filter(validUrl);
  if(!urls.length){await i.reply({content:"Esta interacción todavía no tiene GIF configurados.",ephemeral:true});return true;}
  // MP4/WebM conversion can take longer than Discord's initial response window.
  // Acknowledge immediately, then edit the deferred response with the finished embed.
  await i.deferReply();
  const media=await prepareInteractionMedia(pick(urls)).catch(error=>{console.error("[MOLLY][GIF] No se pudo preparar la animación:",error.message);return null;});
  if(!media){await i.editReply({content:"No pude preparar esta animación para mostrarla dentro del embed. Inténtalo con otro GIF."});return true;}
  registerInteraction(i.user.id,action,target.id,{countGif:true});
  const sender=profile(i.user.id),receiver=profile(target.id);
  const interactionEmbed=new EmbedBuilder().setColor(0xE8A8D8)
   .setDescription(selfAction
    ?"**"+i.user.username+"** "+(ACTION_VERBS[action]||"realiza esta acción.")+"."
    :"**"+i.user.username+"** "+(ACTION_VERBS[action]||"interactúa con")+" **"+target.username+"**.")
   .setFooter({text:"Molly · Interacciones de la comunidad"});
  interactionEmbed.setImage(media.image);
  interactionCountersEmbed(interactionEmbed,i.user.username,target.username,action,sender,receiver);
  await i.editReply({embeds:[interactionEmbed],files:media.files,
   components:selfAction?[]:[buttons(action,i.user.id,target.id)],allowedMentions:{parse:[]}});
  return true;;
 }
 if(i.commandName==="interactions"){
  const target=i.options.getUser("usuario")||i.user,p=getProfile(target.id);
  const given=Object.values(p.interactions?.given||{}).reduce((sum,count)=>sum+(Number(count)||0),0);
  const received=Object.values(p.interactions?.received||{}).reduce((sum,count)=>sum+(Number(count)||0),0);
  const summary=Object.entries(p.interactions?.given||{}).sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,10).map(([key,count])=>"• "+(catalog.actions[key]?.label||key)+": "+count).join(" · ");
  await i.reply({embeds:[new EmbedBuilder().setColor(0xE8A8D8).setTitle("Interacciones de "+target.username)
   .addFields({name:"📤 Enviadas",value:String(given),inline:true},{name:"📥 Recibidas",value:String(received),inline:true},{name:"🎞️ GIF enviados",value:String(p.gifs?.sent||0),inline:true},{name:"🎞️ GIF recibidos",value:String(p.gifs?.received||0),inline:true})
   .setDescription(summary||"Aún no hay interacciones registradas.")],ephemeral:true});
  return true;
 }
 if(i.commandName==="wedding"){
  const sub=i.options.getSubcommand(),me=i.user.id;
  if(sub==="propose"){
   const target=i.options.getUser("usuario",true);
   if(target.bot||target.id===me){await i.reply({content:"Elige a otra persona; no puedes proponerte matrimonio a ti mismo ni a un bot.",ephemeral:true});return true;}
   const existing=Object.values(data.marriages).find(x=>x.status==="married"&&(x.a===me||x.b===me||x.a===target.id||x.b===target.id));
   if(existing){await i.reply({content:"Una de las dos personas ya tiene una boda registrada.",ephemeral:true});return true;}
   const pending=Object.values(data.marriages).find(x=>x.status==="pending"&&(x.a===me||x.b===me||x.a===target.id||x.b===target.id));
   if(pending){await i.reply({content:"Ya existe una propuesta pendiente que involucra a una de las dos personas.",ephemeral:true});return true;}
   const id=Date.now().toString(36)+Math.random().toString(36).slice(2,7);data.marriages[id]={id,a:me,b:target.id,status:"pending",createdAt:Date.now(),guildId:i.guildId};await save();
   const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_wedding:accept:"+id).setLabel("Aceptar").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("molly_wedding:decline:"+id).setLabel("Rechazar").setStyle(ButtonStyle.Secondary));
   await i.reply({content:"💍 <@"+me+"> ha enviado una propuesta de boda a <@"+target.id+">. Solo esa persona puede responder.",components:[row],allowedMentions:{users:[target.id]}});return true;
  }
  if(sub==="accept"||sub==="decline"){
   const pending=Object.values(data.marriages).find(x=>x.status==="pending"&&x.b===me);
   if(!pending){await i.reply({content:"No tienes propuestas pendientes.",ephemeral:true});return true;}
   pending.status=sub==="accept"?"married":"declined";pending.respondedAt=Date.now();await save();
   await i.reply({content:sub==="accept"?"💍 ¡La boda ha sido confirmada! <@"+pending.a+"> y <@"+pending.b+"> ahora figuran como pareja.":"La propuesta ha sido rechazada.",allowedMentions:{parse:[]}});return true;
  }
  const married=Object.values(data.marriages).find(x=>x.status==="married"&&(x.a===me||x.b===me));
  await i.reply({content:married?"💍 Tu boda registrada es con <@"+(married.a===me?married.b:married.a)+">.":"No tienes una boda registrada.",ephemeral:true});return true;
 }

 return false;
}
export async function handleInteractionFeatureButton(i){
 if(!i.isButton())return false;
 if(i.customId.startsWith("molly_interact:")){
  const [,action,originalId,targetId]=i.customId.split(":");
  if(i.user.id!==targetId){await i.reply({content:"Este botón es para la persona que recibió la interacción.",ephemeral:true});return true;}
  const urls=(catalog.actions?.[action]?.links||[]).filter(validUrl);
  if(!urls.length){await i.reply({content:"No hay GIF disponibles para esta acción.",ephemeral:true});return true;}
  // Acknowledge before converting the media so Discord does not expire the button interaction.
  await i.deferReply();
  const media=await prepareInteractionMedia(pick(urls)).catch(error=>{console.error("[MOLLY][GIF] No se pudo preparar la respuesta:",error.message);return null;});
  if(!media){await i.editReply({content:"No pude preparar esta animación para mostrarla dentro del embed."});return true;}
  registerInteraction(i.user.id,action,originalId,{countGif:true});
  const sender=profile(i.user.id),target=profile(originalId);
  const replyEmbed=new EmbedBuilder().setColor(0xE8A8D8)
   .setDescription("**"+i.user.username+"** también "+(ACTION_VERBS[action]||"interactúa con")+" <@"+originalId+">.")
   .setFooter({text:"Molly · Interacciones de la comunidad"});
  replyEmbed.setImage(media.image);
  interactionCountersEmbed(replyEmbed,i.user.username,"<@"+originalId+">",action,sender,target);
  await i.editReply({embeds:[replyEmbed],files:media.files,allowedMentions:{parse:[]}});
  return true;;
 }
 if(i.customId.startsWith("molly_wedding:")){
  const [,action,id]=i.customId.split(":"),proposal=data.marriages[id];
  if(!proposal||proposal.status!=="pending"){await i.reply({content:"Esta propuesta ya no está disponible.",ephemeral:true});return true;}
  if(i.user.id!==proposal.b){await i.reply({content:"Solo la persona destinataria puede responder.",ephemeral:true});return true;}
  proposal.status=action==="accept"?"married":"declined";proposal.respondedAt=Date.now();await save();
  await i.update({content:action==="accept"?"💍 ¡Boda confirmada! <@"+proposal.a+"> y <@"+proposal.b+"> ahora figuran como pareja.":"La propuesta de boda fue rechazada.",components:[],allowedMentions:{parse:[]}});return true;
 }
 return false;
}
