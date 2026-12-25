import { BIXIE_COLORS, buildBixieFooterPayload } from "./bixiePresentation.js";
// ─────────────────────────────────────────────────────────────
// MÓDULO · Interacciones personales y catálogo de acciones.
// ─────────────────────────────────────────────────────────────
import fs from "node:fs";
const INTERACTION_LIBRARY_CHANNEL_ID = String(process.env.BIXIE_IMAGE_CHANNEL_ID || "1579210470450143403").trim();
import path from "node:path";
import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, AttachmentBuilder } from "discord.js";
import { spawn } from "node:child_process";
import os from "node:os";
import ffmpegPath from "ffmpeg-static";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { registerInteraction, getProfile } from "./logic.js";
import { pickNonRepeatingGif } from "./interactionGifPicker.js";
import { getBixieSystemEmoji } from "./emojiLibrary.js";

const FILE=path.resolve("./interaction-data.json");
const CATALOG=path.resolve("./interaction-links.json");
const DEFAULT={guilds:{},users:{},marriages:{}};
function read(file,fallback){try{return JSON.parse(fs.readFileSync(file,"utf8"));}catch{return structuredClone(fallback);}}
let data=isDatabaseReady()?(await getStoredJson("interaction-data.json",null)??read(FILE,DEFAULT)):read(FILE,DEFAULT);
data.guilds||={};data.users||={};data.marriages||={};
async function save(){const tmp=FILE+".tmp";fs.writeFileSync(tmp,JSON.stringify(data,null,2));fs.renameSync(tmp,FILE);if(isDatabaseReady())await setStoredJson("interaction-data.json",data);}
function userDisplayName(user){return String(user?.globalName||user?.username||"Usuario");}
async function fetchDisplayName(client,id){try{return userDisplayName(await client.users.fetch(String(id)));}catch{return "Usuario";}}
function profile(id){const p=getProfile(id);return {given:Object.values(p.interactions?.given||{}).reduce((a,b)=>a+Number(b||0),0),received:Object.values(p.interactions?.received||{}).reduce((a,b)=>a+Number(b||0),0),actions:p.interactions?.given||{},receivedActions:p.interactions?.received||{},gifs:p.gifs||{}};}
let catalog=read(CATALOG,{});
let lastSavedCatalogSnapshot = JSON.stringify(catalog);
let catalogSaveQueue = Promise.resolve();
catalog.actions ||= {};
const ACTION_DEFINITIONS = {
 hug:["Abrazo",["hug","hugs","abrazo","abrazos"]],
 kiss:["Beso",["kiss","kisses","beso","besos"]],
 pat:["Pat",["pat","pat pat","headpat","head pat","caricia","caricias"]],
 cuddle:["Acurrucarse",["cuddle","cuddles","acurrucarse","acurrucar"]],
 slap:["Bofetada de broma",["slap","slaps","bofetada","bofetada de broma"]],
 handhold:["Tomarse de la mano",["hand hold","hold hands","handhold","tomar mano","tomarse de la mano"]],
 bite:["Mordisquito",["bite","bites","morder","mordisquito"]],
 poke:["Toquecito",["poke","pokes","tocar","toque"]],
 hello:["Saludo",["hello","wave","waves","wabe","wave hand","saludo","saludar","welcome","bienvenida"]],
 dance:["Baile",["dance","dances","bailar"]],
 blush:["Sonrojo",["blush","sonrojarse","sonrojo"]],
 cry:["Llorar",["cry","cries","llorar","llanto"]],
 smile:["Sonrisa",["smile","smiles","sonreir","sonreír","sonrisa"]],
 bonk:["Golpecito de broma",["bonk","bonks","golpecito"]],
 cheer:["Animar",["cheer","cheers","animar","animo","ánimo"]],
 laugh:["Risa",["laugh","laughs","reir","reír","risa"]],
 wink:["Guiño",["wink","winks","guiñar","guiño"]],
 nom:["Compartir comida",["nom","compartir comida","compartir-comida"]],
 love:["Enviar cariño",["love","dar carino","dar cariño","dar-carino"]],
 comfort:["Consuelo",["comfort","comforts","consolar","consuelo"]],
 celebrate:["Celebración",["celebrate","celebrates","celebrar"]],
 thank:["Agradecimiento",["thank","thanks","agradecer","dar las gracias"]],
 highfive:["Chocar los cinco",["high five","high-five","highfive","chocar cinco","chocar-cinco"]],
 spin:["Giro",["spin","girar","dar una vuelta"]],
 carry:["Cargar",["carry","cargar","llevar en brazos"]],
 feed:["Dar comida",["feed","alimentar","dar comida"]],
 shrug:["Encogerse de hombros",["shrug","encogerse de hombros"]],
 facepalm:["Mano en la cara",["facepalm","palma frente","palma-frente"]],
 stare:["Mirada fija",["stare","mirar fijo","mirar-fijo"]],
 handshake:["Apretón de manos",["handshake","shake hands","dar mano","dar-mano"]],
 fistbump:["Choque de puños",["fist bump","fist-bump","fistbump","chocar puños","chocar-punos"]],
 nuzzle:["Rozar la nariz",["nuzzle","nuzzles","rozar nariz","rozar-nariz"]],
 pout:["Puchero",["pout","pouts","hacer puchero","hacer-puchero"]],
 nod:["Asentir",["nod","nods","asentir"]],
 clap:["Aplausos",["clap","claps","aplaudir","aplauso"]],
 happy:["Felicidad",["happy","alegrarse","alegria","alegría"]],
 confused:["Confusión",["confused","confundirse","confusion","confusión"]],
 scared:["Susto",["scared","asustarse","susto"]],
 sleep:["Dormir",["sleep","sleeps","dormir","siesta"]]
};

const WEDDING_GIF_CATEGORIES = {
 wedding_propose:["Propuesta de boda",["wedding_propose","wedding propose","propuesta de boda","proponer boda","propose wedding"]],
 wedding_accept:["Boda aceptada",["wedding_accept","wedding accept","boda aceptada","aceptar boda","accept wedding"]],
 wedding_decline:["Propuesta rechazada",["wedding_decline","wedding decline","propuesta rechazada","rechazar boda","decline wedding"]],
 wedding_status:["Estado de pareja",["wedding_status","wedding status","estado de pareja","pareja casada","marriage status"]]
};
const GIF_LIBRARY_DEFINITIONS = { ...ACTION_DEFINITIONS, ...WEDDING_GIF_CATEGORIES };

const ACTION_VERBS = {
 hug:"abraza a", kiss:"le da un beso a", pat:"le da una caricia en la cabeza a", cuddle:"se acurruca con",
 slap:"le da una bofetada de broma a", handhold:"toma de la mano a", bite:"le da un mordisquito a",
 poke:"le da un toquecito a", hello:"saluda a", dance:"baila con", blush:"se sonroja cerca de",
 cry:"está llorando", smile:"le sonríe a", bonk:"le da un golpecito de broma a", cheer:"anima a",
 laugh:"se ríe con", wink:"le guiña un ojo a", nom:"comparte comida con", love:"le demuestra cariño a",
 comfort:"consuela a", celebrate:"celebra con", thank:"le agradece a", highfive:"choca los cinco con", spin:"gira con",
 carry:"lleva en brazos a", feed:"le da comida a", shrug:"se encoge de hombros junto a", facepalm:"hace un gesto de vergüenza ajena por",
 stare:"mira fijamente a", handshake:"le da la mano a", fistbump:"choca los puños con",
 nuzzle:"roza la nariz con", pout:"hace un puchero junto a", nod:"asiente a", clap:"aplaude con",
 happy:"está feliz", confused:"está confundido", scared:"está asustado", sleep:"se va a dormir"
};
for (const [key,[label]] of Object.entries(GIF_LIBRARY_DEFINITIONS)) {
 const entry=catalog.actions[key] ||= {label,links:[]};
 entry.label = label;
 entry.links=Array.isArray(entry.links)?entry.links:[];
}
{
 const hello=catalog.actions.hello ||= {label:"Saludo",links:[]};
 for(const legacy of ["wave","wavehand","salute","welcome"]){
  const old=catalog.actions[legacy];
  if(old&&Array.isArray(old.links))hello.links=[...new Set([...hello.links,...old.links])];
  delete catalog.actions[legacy];
 }
 const poke=catalog.actions.poke ||= {label:"Toquecito",links:[]};
 const oldBoop=catalog.actions.boop;
 if(oldBoop&&Array.isArray(oldBoop.links))poke.links=[...new Set([...poke.links,...oldBoop.links])];
 delete catalog.actions.boop;
  const proposal=catalog.actions.wedding_propose ||= {label:"Propuesta de boda",links:[]};
  const oldWedding=catalog.actions.wedding;
  if(oldWedding&&Array.isArray(oldWedding.links))proposal.links=[...new Set([...proposal.links,...oldWedding.links])];
  delete catalog.actions.wedding;
}
// La lista de acciones debe salir de las definiciones, no del catálogo cargado al arrancar.
// El catálogo persistente se carga después de iniciar PostgreSQL; calcularla antes dejaba []
// cuando el archivo local estaba vacío y por eso nunca se reconocían los nombres al guardar GIF.
const actionNames=Object.keys(GIF_LIBRARY_DEFINITIONS);
export async function initializeInteractionLibrary(){
 if (isDatabaseReady()) {
  const storedData = await getStoredJson("interaction-data.json", null).catch(() => null);
  if (storedData && typeof storedData === "object" && !Array.isArray(storedData)) {
   data = storedData;
   data.guilds ||= {};
   data.users ||= {};
   data.marriages ||= {};
  } else {
   await setStoredJson("interaction-data.json", data);
  }
 }
 const local=read(CATALOG,{});
 const stored=isDatabaseReady()?await getStoredJson("interaction-links.json",null).catch(()=>null):null;
 const remote=stored&&stored.actions&&typeof stored.actions==="object"?stored:{};
 catalog={
  ...local,
  ...remote,
  actions:{...(local.actions||{}),...(remote.actions||{})},
  activeActionByChannel:{...(local.activeActionByChannel||{}),...(remote.activeActionByChannel||{})}
 };
 catalog.actions||={};
 {
 const hello=catalog.actions.hello ||= {label:"Saludo",links:[]};
 for(const legacy of ["wave","wavehand","salute","welcome"]){
  const old=catalog.actions[legacy];
  if(old&&Array.isArray(old.links))hello.links=[...new Set([...hello.links,...old.links])];
  delete catalog.actions[legacy];
 }
 const poke=catalog.actions.poke ||= {label:"Toquecito",links:[]};
 const oldBoop=catalog.actions.boop;
 if(oldBoop&&Array.isArray(oldBoop.links))poke.links=[...new Set([...poke.links,...oldBoop.links])];
 delete catalog.actions.boop;
  const proposal=catalog.actions.wedding_propose ||= {label:"Propuesta de boda",links:[]};
  const oldWedding=catalog.actions.wedding;
  if(oldWedding&&Array.isArray(oldWedding.links))proposal.links=[...new Set([...proposal.links,...oldWedding.links])];
  delete catalog.actions.wedding;
}
 for(const [key,[label]] of Object.entries(GIF_LIBRARY_DEFINITIONS)){
  const entry=catalog.actions[key]||{};
  const localLinks=Array.isArray(local.actions?.[key]?.links)?local.actions[key].links:[];
  const remoteLinks=Array.isArray(remote.actions?.[key]?.links)?remote.actions[key].links:[];
  entry.label=label;
  entry.links=[...new Set([...localLinks,...remoteLinks,...(Array.isArray(entry.links)?entry.links:[])])];
  catalog.actions[key]=entry;
 }
 await saveCatalog();
 return true;
}
function saveCatalog(){
 const snapshot = JSON.stringify(catalog);
 const formatted = JSON.stringify(catalog,null,2);
 const task = catalogSaveQueue.then(async()=>{
  if(snapshot===lastSavedCatalogSnapshot)return false;
  const tmp=CATALOG+".tmp";
  fs.writeFileSync(tmp,formatted);
  fs.renameSync(tmp,CATALOG);
  if(isDatabaseReady())await setStoredJson("interaction-links.json",JSON.parse(snapshot));
  lastSavedCatalogSnapshot=snapshot;
  return true;
 });
 catalogSaveQueue=task.catch(()=>{});
 return task;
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
async function ingestInteractionLibraryMessage(message,{confirm=false,persist=true}={}){
 if(!message||message.author?.bot||!INTERACTION_LIBRARY_CHANNEL_ID||message.channelId!==INTERACTION_LIBRARY_CHANNEL_ID)return {handled:false,added:0,changed:false};
 const channelId=message.channelId;
 const actionFromText=String(message.content||"").trim()?findAction(message.content.trim()):null;
 const candidates=getMessageGifUrls(message);
 catalog.activeActionByChannel||={};
 let changed=false;
 if(actionFromText&&catalog.activeActionByChannel[channelId]!==actionFromText){
  catalog.activeActionByChannel[channelId]=actionFromText;
  changed=true;
 }
 if(!candidates.length){
  if(actionFromText){
   if(changed&&persist)await saveCatalog();
   if(confirm)await message.reply(getBixieSystemEmoji("media", "🎞️") + " Categoría seleccionada: **"+(catalog.actions[actionFromText]?.label||actionFromText)+"**. Envíame los GIF en los siguientes mensajes y los guardaré automáticamente.").catch(()=>{});
   return {handled:true,added:0,changed};
  }
  if(confirm&&[...(message.attachments?.values?.()||[])].length){
   await message.reply("Solo puedo registrar GIF y animaciones MP4/WebM o enlaces directos a esos archivos.").catch(()=>{});
   return {handled:true,added:0,changed:false};
  }
  return {handled:false,added:0,changed:false};
 }
 const action=actionFromText||catalog.activeActionByChannel[channelId];
 if(!action){
  if(confirm)await message.reply("Primero escribe el nombre de una categoría, por ejemplo **hug**, **kiss** o **pat**. Después envía sus GIF.").catch(()=>{});
  return {handled:true,added:0,changed};
 }
 const entry=catalog.actions[action]||{label:GIF_LIBRARY_DEFINITIONS[action]?.[0]||action,links:[]};
 entry.label=GIF_LIBRARY_DEFINITIONS[action]?.[0]||entry.label||action;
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
 if(added)changed=true;
 if(changed&&persist)await saveCatalog();
 if(confirm)await message.reply(added
  ? getBixieSystemEmoji("success", "✅") + " ¡Animación recibida y guardada en PostgreSQL. Añadí **"+added+"** archivo(s) a **"+(entry.label||action)+"**. Esta categoría tiene ahora **"+entry.links.length+"** elementos."
   : getBixieSystemEmoji("info", "ℹ️") + " Ese GIF ya estaba guardado en **"+(entry.label||action)+"**; no creé un duplicado.").catch(()=>{});
 return {handled:true,added,changed};
}
function buildInteractionCatalogPages(){
 const sections=[];
 for(const [key,[fallbackLabel]] of Object.entries(GIF_LIBRARY_DEFINITIONS)){
  const label=catalog.actions?.[key]?.label||fallbackLabel||key;
  const links=(catalog.actions?.[key]?.links||[]).filter(validUrl);
  if(!links.length){sections.push("**"+label+"** · 0 GIF\n_Sin animaciones registradas._");continue;}
  let chunk="",part=1;
  for(let index=0;index<links.length;index++){
   const link="["+(index+1)+"]("+links[index]+")";
   const next=(chunk?chunk+" · ":"")+link;
   if(next.length>850&&chunk){
    sections.push("**"+label+"** · "+links.length+" GIF"+(part>1?" · continuación "+part:"")+"\n"+chunk);
    part++;chunk=link;
   }else chunk=next;
  }
  if(chunk)sections.push("**"+label+"** · "+links.length+" GIF"+(part>1?" · continuación "+part:"")+"\n"+chunk);
 }
 const pages=[];let description="";
 for(const section of sections){
  const candidate=description?(description+"\n\n"+section):section;
  if(candidate.length>3700&&description){pages.push(description);description=section;}
  else description=candidate;
 }
 if(description)pages.push(description);
 return pages.length?pages:["No hay categorías de interacción registradas."];
}
function buildInteractionCatalogEmbed(page,pages){
 return new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("Biblioteca GIF · Interacciones")
  .setDescription(pages[page]||pages[0])
  .setFooter(buildBixieFooterPayload("Catálogo de GIF · Página "+(page+1)+" de "+pages.length+" · Enlaces a las animaciones guardadas", "media"));
}
function interactionCatalogRows(ownerId,page,total){
 return [new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("molly_interactions_catalog:prev:"+ownerId+":"+page).setLabel("Anterior").setStyle(ButtonStyle.Secondary).setDisabled(page<=0),
  new ButtonBuilder().setCustomId("molly_interactions_catalog:next:"+ownerId+":"+page).setLabel("Siguiente").setStyle(ButtonStyle.Primary).setDisabled(page>=total-1),
  new ButtonBuilder().setCustomId("molly_interactions_catalog:close:"+ownerId+":"+page).setLabel("Cerrar").setStyle(ButtonStyle.Secondary)
 )];
}
export async function handleInteractionCatalogText(message){
 if(!message||message.author?.bot||message.channelId!==INTERACTION_LIBRARY_CHANNEL_ID)return false;
 const query=String(message.content||"").trim().toLocaleLowerCase("es");
 if(!["interactions","view interactions","ver interacciones"].includes(query))return false;
 const pages=buildInteractionCatalogPages();
 await message.reply({embeds:[buildInteractionCatalogEmbed(0,pages)],components:interactionCatalogRows(message.author.id,0,pages.length),allowedMentions:{repliedUser:false}})
  .catch(error=>console.warn("[BIXIE][GIF] No se pudo mostrar el catálogo:",error.message));
 return true;
}
export async function handleInteractionLibraryMessage(message){
 const result=await ingestInteractionLibraryMessage(message,{confirm:true});
 if(result.handled)return true;
 if(message&&!message.author?.bot&&message.channelId===INTERACTION_LIBRARY_CHANNEL_ID){
  const content=String(message.content||"").trim();
  const hasAttachments=Boolean(message.attachments?.size);
  const response=!content&&!hasAttachments
   ?"No puedo leer el texto de este mensaje. Activa **Message Content Intent** en Discord Developer Portal → Bot → Privileged Gateway Intents y reinicia Bixie."
   :"No reconozco esa categoría. Escribe una categoría válida, por ejemplo **hug**, **kiss**, **pat** o **wave**. Después envía los GIF o animaciones MP4/WebM.";
  await message.reply(response).catch(error=>console.warn("[BIXIE][GIF] No se pudo enviar el diagnóstico:",error.message));
  return true;
 }
 return false;
}
export async function backfillInteractionLibrary(channel){
 if(!INTERACTION_LIBRARY_CHANNEL_ID||!channel||channel.id!==INTERACTION_LIBRARY_CHANNEL_ID||!channel.messages?.fetch)throw new Error("Configura BIXIE_IMAGE_CHANNEL_ID y comprueba que Bixie pueda leer el historial del canal de biblioteca.");

 const channelId=INTERACTION_LIBRARY_CHANNEL_ID;
 const previous=catalog.historyBackfill?.[channelId]||{};
 const pages=[];
 let latestMessageId=previous.lastMessageId?String(previous.lastMessageId):null;
 const compareIds=(a,b)=>BigInt(a.id)<BigInt(b.id)?-1:BigInt(a.id)>BigInt(b.id)?1:0;

 if(latestMessageId){
  // Incremental mode: only inspect messages created after the last completed scan.
  let after=latestMessageId;
  while(true){
   const batch=await channel.messages.fetch({limit:100,after});
   if(!batch.size)break;
   const messages=[...batch.values()].sort(compareIds);
   const newest=messages[messages.length-1];
   if(!newest||String(newest.id)===after)break;
   pages.push(messages);
   after=String(newest.id);
   latestMessageId=after;
   if(batch.size<100)break;
  }
 }else if(previous.scanVersion===2){
  // An empty channel was already scanned. Avoid repeating an empty full-history
  // traversal, but detect its first message if the channel was used later.
  const latest=await channel.messages.fetch({limit:1});
  if(!latest.size)return {scanned:0,added:0};
  // A message appeared after the empty baseline; perform one complete scan.
  let before;
  while(true){
   const batch=await channel.messages.fetch({limit:100,...(before?{before}:{})});
   if(!batch.size)break;
   const messages=[...batch.values()];
   pages.push(messages);
   for(const message of messages){
    if(!latestMessageId||BigInt(message.id)>BigInt(latestMessageId))latestMessageId=String(message.id);
   }
   const oldest=messages.reduce((a,b)=>BigInt(a.id)<BigInt(b.id)?a:b);
   before=oldest.id;
   if(batch.size<100)break;
  }
  pages.reverse();
 }else{
  // First run (or migration from the older metadata format): establish a cursor.
  let before;
  while(true){
   const batch=await channel.messages.fetch({limit:100,...(before?{before}:{})});
   if(!batch.size)break;
   const messages=[...batch.values()];
   pages.push(messages);
   for(const message of messages){
    if(!latestMessageId||BigInt(message.id)>BigInt(latestMessageId))latestMessageId=String(message.id);
   }
   const oldest=messages.reduce((a,b)=>BigInt(a.id)<BigInt(b.id)?a:b);
   before=oldest.id;
   if(batch.size<100)break;
  }
  pages.reverse();
 }

 let scanned=0,added=0,changed=false;
 for(const page of pages){
  page.sort(compareIds);
  for(const message of page){
   if(message.author?.bot)continue;
   const result=await ingestInteractionLibraryMessage(message,{confirm:false,persist:false});
   if(result.handled)scanned++;
   added+=result.added;
   changed=changed||Boolean(result.changed);
  }
 }

 const needsMetadataUpdate =
  previous.scanVersion!==2 ||
  latestMessageId!==String(previous.lastMessageId||"") ||
  scanned>0 || added>0;
 if(needsMetadataUpdate){
  catalog.historyBackfill||={};
  catalog.historyBackfill[channelId]={
   ...previous,
   completedAt:Date.now(),
   scannedMessages:scanned,
   addedGifs:added,
   lastMessageId:latestMessageId,
   scanVersion:2
  };
  changed=true;
 }
 // Persist the entire historical pass once, and do nothing on an unchanged restart.
 if(changed)await saveCatalog();
 return {scanned,added};
}
const marriage=new SlashCommandBuilder().setName("wedding").setDescription("💍 Administra las bodas de la comunidad.")
 .setIntegrationTypes(0, 1).setContexts(0, 1, 2)
 .addSubcommand(s=>s.setName("proponer").setDescription("💍 Envía una propuesta de boda.").addUserOption(o=>o.setName("usuario").setDescription("Persona a quien quieres proponerle matrimonio.").setRequired(true)))
 .addSubcommand(s=>s.setName("aceptar").setDescription("✅ Acepta una propuesta pendiente."))
 .addSubcommand(s=>s.setName("rechazar").setDescription("🚫 Rechaza una propuesta pendiente."))
 .addSubcommand(s=>s.setName("estado").setDescription("💞 Consulta tu estado de pareja."));
const SELF_ACTIONS = new Set(["cry","sleep","happy","confused"]);
const ACTION_COMMAND_EMOJIS={hug:"🤗",pat:"🫳",kiss:"💋",cry:"🥺",carry:"🫂",blush:"😊",wave:"👋",dance:"💃",smile:"😊",cheer:"🎉",laugh:"😄",wink:"😉",cuddle:"🫶",highfive:"🙌",handhold:"🤝",nuzzle:"🐾"};
const ACTION_COMMAND_DESCRIPTIONS = Object.fromEntries(Object.entries(ACTION_DEFINITIONS).map(([action, [label]]) => [
 action, (ACTION_COMMAND_EMOJIS[action]||"✨") + " " + label + " a otra persona."
]));
const actionSlashCommands = Object.entries(ACTION_DEFINITIONS).map(([action]) => {
 const builder = new SlashCommandBuilder()
  .setName(action)
  .setDescription(ACTION_COMMAND_DESCRIPTIONS[action] || "Envía una interacción a otra persona.")
  .setIntegrationTypes(0, 1).setContexts(0, 1, 2);
 if (!SELF_ACTIONS.has(action)) {
  builder.addUserOption(option => option.setName("usuario").setDescription("👤 Persona destinataria.").setRequired(true));
 }
 return builder.toJSON();
});
const interactionsCommand = new SlashCommandBuilder()
 .setName("interactions").setDescription("📊 Consulta las estadísticas de interacciones de una persona.")
 .setIntegrationTypes(0, 1).setContexts(0, 1, 2)
 .addUserOption(option=>option.setName("usuario").setDescription("👤 Persona cuyas estadísticas quieres consultar.").setRequired(false));
const rollCommand = new SlashCommandBuilder()
 .setName("roll").setDescription("🎲 Lanza un dado con la cantidad de caras indicada.")
 .setIntegrationTypes(0, 1).setContexts(0, 1, 2)
 .addIntegerOption(option=>option.setName("caras").setDescription("Cantidad de caras, entre 2 y 1.000.").setMinValue(2).setMaxValue(1000).setRequired(false));
export const interactionSlashCommands=[...actionSlashCommands,interactionsCommand.toJSON(),marriage.toJSON(),rollCommand.toJSON()];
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
   const args=["-y","-i",inputPath,"-t","4","-filter_complex","[0:v]fps=10,scale=420:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=96[p];[s1][p]paletteuse[out]","-map","[out]","-an","-loop","0","-fs","7600000",outputPath];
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
function interactionCountersEmbed(embed,senderName,targetName,action,sender,target,selfAction=false){
 const labels={
  hug:"abrazos",kiss:"besos",pat:"caricias en la cabeza",cuddle:"momentos de acurrucarse",slap:"bofetadas de broma",
  handhold:"momentos tomados de la mano",bite:"mordisquitos",poke:"toquecitos",hello:"saludos",
  dance:"bailes",blush:"sonrojos",cry:"llantos",smile:"sonrisas",bonk:"golpecitos de broma",
  cheer:"ánimos",laugh:"risas",wink:"guiños",nom:"comidas compartidas",love:"muestras de cariño",
  comfort:"consuelos",celebrate:"celebraciones",thank:"agradecimientos",highfive:"choques de cinco",spin:"giros",
  carry:"veces que cargó a alguien",feed:"veces que dio comida",shrug:"encogimientos de hombros",
  facepalm:"gestos de vergüenza ajena",stare:"miradas fijas",handshake:"apretones de manos",
  fistbump:"choques de puños",nuzzle:"roces de nariz",pout:"pucheros",nod:"asentimientos",
  clap:"aplausos",happy:"momentos felices",confused:"momentos de confusión",scared:"momentos de susto",sleep:"momentos de sueño"
 };
 const given=Number(sender.actions?.[action]||0);
 if(selfAction){
  const countText=given===1?"vez":"veces";
  const summary={
   cry:senderName+" ha llorado "+given+" "+countText+".",
   sleep:senderName+" se ha dormido "+given+" "+countText+".",
   happy:senderName+" ha expresado felicidad "+given+" "+countText+".",
   confused:senderName+" ha mostrado confusión "+given+" "+countText+"."
  }[action]||senderName+" ha realizado esta acción "+given+" "+countText+".";
  return embed.setDescription((embed.data.description||"")+"\n\n-# "+summary);
 }
 const label=labels[action]||String(ACTION_DEFINITIONS[action]?.[0]||action).toLowerCase();
 const received=Number(target.receivedActions?.[action]||0);
 const compact="-# "+senderName+" ha enviado "+given+" "+label+"\n-# "+targetName+" ha recibido "+received+" "+label;
 return embed.setDescription((embed.data.description||"")+"\n"+compact);
}
function interactionCloseRow(ownerId){
 return new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("molly_interactions_close:"+ownerId).setLabel("Cerrar").setStyle(ButtonStyle.Secondary)
 );
}
const actionAliases=Object.fromEntries(Object.entries(GIF_LIBRARY_DEFINITIONS).map(([key,[,aliases]])=>[key,[...aliases]]));
const SPANISH_ACTION_COMMANDS = {
 hug:"abrazar",kiss:"besar",pat:"acariciar",cuddle:"acurrucar",slap:"bofetada",handhold:"tomar-mano",
 bite:"morder",poke:"tocar",hello:"saludar",dance:"bailar",blush:"sonrojarse",cry:"llorar",
 smile:"sonreir",bonk:"golpecito",cheer:"animar",laugh:"reir",wink:"guiñar",nom:"compartir-comida",
 love:"dar-carino",comfort:"consolar",celebrate:"celebrar",thank:"agradecer",highfive:"chocar-cinco",spin:"girar",carry:"cargar",
 feed:"alimentar",shrug:"encogerse-hombros",facepalm:"palma-frente",stare:"mirar-fijo",
 handshake:"dar-mano",fistbump:"chocar-punos",nuzzle:"rozar-nariz",pout:"hacer-puchero",
 nod:"asentir",clap:"aplaudir",happy:"alegrarse",confused:"confundirse",scared:"asustarse",sleep:"dormir"
};
for(const [action,alias] of Object.entries(SPANISH_ACTION_COMMANDS))actionAliases[action].push(alias);
const LEGACY_SPANISH_ACTION_LABELS={hug:"Abrazo",kiss:"Beso",pat:"Caricia",cuddle:"Acurrucarse",slap:"Bofetada de broma",handhold:"Tomarse de la mano",bite:"Mordisquito de broma",poke:"Tocar",hello:"Saludar",dance:"Bailar",blush:"Sonrojarse",cry:"Llorar",smile:"Sonreír",bonk:"Golpecito de broma",cheer:"Animar",laugh:"Reír",wink:"Guiñar",nom:"Compartir comida",love:"Enviar cariño",comfort:"Consolar",celebrate:"Celebrar",thank:"Dar las gracias",highfive:"Chocar los cinco",spin:"Dar una vuelta",carry:"Llevar en brazos",feed:"Dar comida",shrug:"Encogerse de hombros",facepalm:"Facepalm",stare:"Mirar fijamente",handshake:"Dar la mano",fistbump:"Chocar puños",nuzzle:"Frotar la nariz",pout:"Hacer puchero",nod:"Asentir",clap:"Aplaudir",happy:"Alegrarse",confused:"Confundirse",scared:"Asustarse",sleep:"Dormir"};;
for(const [action,label] of Object.entries(LEGACY_SPANISH_ACTION_LABELS))actionAliases[action].push(label);


function normalizeActionToken(raw){
 return String(raw||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
}
function findAction(raw){
 const value=normalizeActionToken(raw);
 if(!value)return null;
 return actionNames.find(key=>[key,catalog.actions[key]?.label,...(actionAliases[key]||[])].some(alias=>normalizeActionToken(alias)===value))||null;
}

// Recupera los GIF desde el historial si una actualización dejó vacía la categoría.
async function getActionGifUrls(client,action){
 let urls=(catalog.actions?.[action]?.links||[]).filter(validUrl);
 if(urls.length)return urls;
 try{
  const channel=await client.channels.fetch(INTERACTION_LIBRARY_CHANNEL_ID);
  if(channel)await backfillInteractionLibrary(channel);
 }catch(error){
  console.warn("[BIXIE][GIF] No se pudo recuperar el historial de la biblioteca:",error.message);
 }
 return (catalog.actions?.[action]?.links||[]).filter(validUrl);
}

function weddingGifCategory(event){
 return "wedding_"+event;
}
async function getWeddingMedia(client,event){
 const category=weddingGifCategory(event);
 let urls=await getActionGifUrls(client,category);
 if(!urls.length&&event==="propose")urls=(catalog.actions?.wedding?.links||[]).filter(validUrl);
 if(!urls.length)return {image:null,files:[],sourceUrl:null};
 const sourceUrl=pickNonRepeatingGif(category,urls);
 const media=await prepareInteractionMedia(sourceUrl).catch(error=>{
  console.warn("[BIXIE][WEDDING] No se pudo preparar el GIF de "+category+":",error.message);
  return null;
 });
 if(media)return {...media,sourceUrl};
 return {image:/\.gif(?:$|[?#])/i.test(sourceUrl)?sourceUrl:null,files:[],sourceUrl};
}
function buildWeddingEventEmbed(event,proposal,names,media={}){
 const first=names?.first||"Usuario";
 const second=names?.second||"Usuario";
 const embed=new EmbedBuilder().setColor(BIXIE_COLORS.brand);
 if(event==="propose"){
  embed.setTitle(getBixieSystemEmoji("hearts", "💍") + " Declaración de matrimonio")
   .setDescription("**"+first+"** le ha declarado su amor a **"+second+"** y le ha propuesto matrimonio.\n\n**"+second+"**, ¿aceptas la propuesta?")
   .addFields({name:"Quien propone",value:"<@"+proposal.a+">",inline:true},{name:"Persona destinataria",value:"<@"+proposal.b+">",inline:true});
 }else if(event==="accept"){
  embed.setTitle(getBixieSystemEmoji("hearts", "💞") + " ¡La propuesta fue aceptada!")
   .setDescription("**"+first+"** y **"+second+"** han aceptado unirse en matrimonio. Bixie ya registra su unión como pareja.")
   .addFields({name:"Pareja",value:"<@"+proposal.a+"> ♡ <@"+proposal.b+">",inline:false});
 }else if(event==="decline"){
  embed.setTitle("Propuesta de matrimonio rechazada")
   .setDescription("**"+second+"** ha decidido rechazar la propuesta de **"+first+"**. No se ha registrado una boda.")
   .addFields({name:"Propuesta",value:"<@"+proposal.a+"> → <@"+proposal.b+">",inline:false});
 }else{
  const status=proposal?.status||"single";
  embed.setTitle(getBixieSystemEmoji("hearts", "💍") + " Estado de pareja")
   .setDescription(status==="married"
    ? "**"+first+"** y **"+second+"** figuran como pareja en Bixie."
    : status==="pending"
     ? "**"+first+"** ha enviado una propuesta a **"+second+"** que todavía está pendiente."
     : "**"+first+"** no tiene una boda registrada en Bixie.");
  if(status==="married")embed.addFields({name:"Pareja registrada",value:"<@"+proposal.a+"> ♡ <@"+proposal.b+">",inline:false});
 }
 if(media.image)embed.setImage(media.image);
 if(media.sourceUrl&&!media.image)embed.addFields({name:"Animación",value:"[Abrir GIF o vídeo]("+media.sourceUrl+")",inline:false});
 embed.setFooter(buildBixieFooterPayload("Bixie · Bodas", "hearts"));
 if(proposal?.createdAt)embed.setTimestamp(new Date(proposal.respondedAt||proposal.createdAt));
 return embed;
}
async function weddingEventPayload(client,event,proposal,names){
 const media=await getWeddingMedia(client,event);
 const embed=buildWeddingEventEmbed(event,proposal,names,media);
 return {
  embeds:[embed],
  files:media.files||[],
  allowedMentions:{parse:[],users:[proposal?.a,proposal?.b].filter(Boolean)}
 };
}
function weddingProposalButtons(id){
 return new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("molly_wedding:accept:"+id).setLabel("Aceptar").setEmoji(getBixieSystemEmoji("hearts", "💍")).setStyle(ButtonStyle.Success),
  new ButtonBuilder().setCustomId("molly_wedding:decline:"+id).setLabel("Rechazar").setEmoji(getBixieSystemEmoji("not_verified", "🚫")).setStyle(ButtonStyle.Secondary)
 );
}
async function updateWeddingAnnouncement(client,proposal,event){
 const payload=await weddingEventPayload(client,event,proposal,{
  first:await fetchDisplayName(client,proposal.a),
  second:await fetchDisplayName(client,proposal.b)
 });
 if(proposal.channelId&&proposal.messageId){
  const channel=await client.channels.fetch(proposal.channelId).catch(()=>null);
  const message=channel?.messages?.fetch?await channel.messages.fetch(proposal.messageId).catch(()=>null):null;
  if(message){
   const edited=await message.edit({...payload,components:[],attachments:[]}).catch(error=>{console.warn("[BIXIE][WEDDING] No se pudo actualizar el anuncio:",error.message);return null;});
   return Boolean(edited);
  }
 }
 return false;
}
async function respondToWeddingProposal(client,proposal,status){
 proposal.status=status;
 proposal.respondedAt=Date.now();
 await save();
 const event=status==="married"?"accept":"decline";
 return updateWeddingAnnouncement(client,proposal,event);
}
async function findWeddingForUser(userId,statuses=["married","pending"]){
 return Object.values(data.marriages).find(item=>
  statuses.includes(item.status)&&(item.a===userId||item.b===userId)
 )||null;
}

function buildInteractionStatsEmbed(target){
 const p=getProfile(target.id),given=p.interactions?.given||{},received=p.interactions?.received||{};
 const totalGiven=Object.values(given).reduce((sum,n)=>sum+(Number(n)||0),0);
 const totalReceived=Object.values(received).reduce((sum,n)=>sum+(Number(n)||0),0);
 const keys=[...new Set([...Object.keys(ACTION_DEFINITIONS),...Object.keys(given),...Object.keys(received)])];
 const rows=keys.map(key=>({key,label:ACTION_DEFINITIONS[key]?.[0]||key,uses:Number(given[key]||0),receivedUses:Number(received[key]||0),gifCount:(catalog.actions?.[key]?.links||[]).filter(validUrl).length}))
  .filter(row=>row.uses||row.receivedUses||row.gifCount)
  .sort((a,b)=>(b.uses+b.receivedUses)-(a.uses+a.receivedUses)||b.gifCount-a.gifCount);
 const description=rows.length?rows.map(row=>"**"+row.label+"** — "+row.uses+" enviadas · "+row.receivedUses+" recibidas · "+row.gifCount+" GIF disponibles").join("\n").slice(0,3900):"Todavía no se han registrado interacciones ni GIF.";
 return new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("Interacciones · "+userDisplayName(target))
  .addFields({name:"Enviadas",value:String(totalGiven),inline:true},{name:"Recibidas",value:String(totalReceived),inline:true},{name:"GIF enviados",value:String(p.gifs?.sent||0),inline:true},{name:"GIF recibidos",value:String(p.gifs?.received||0),inline:true},{name:"Catálogo de acciones",value:description})
  .setThumbnail("https://bixie.go.altare.global/assets/molly-avatar.webp")
  .setFooter(buildBixieFooterPayload("Bixie · Estadísticas de interacciones", "social"));
}
export async function handleInteractionViewPrefix(message,args=[]){
 const mentioned=message.mentions?.users?.first?.();
 const id=mentioned?.id||String(args[1]||"").replace(/[<@!>]/g,"");
 let target=message.author;
 if(id){try{target=await message.client.users.fetch(id);}catch{await message.reply("No encontré a esa persona. Usa una mención o un ID válido.");return true;}}
 await message.reply({embeds:[buildInteractionStatsEmbed(target)],components:[interactionCloseRow(message.author.id)]});
 return true;
}

export async function handleInteractionPrefix(message, commandName, args = []) {
 if (["roll","dado"].includes(String(commandName || "").toLowerCase())) {
  const sides = Number(args[0] || 6);
  if (!Number.isInteger(sides) || sides < 2 || sides > 1000) {
   await message.reply("Usa **b;dado** o **b;dado 20**. El dado debe tener entre 2 y 1.000 caras.");
   return true;
  }
  const result = Math.floor(Math.random() * sides) + 1;
  await message.reply({embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setDescription(getBixieSystemEmoji("gaming", "🎲") + " **"+userDisplayName(message.author)+"** lanzó un dado de **"+sides+"** caras y obtuvo **"+result+"**.")]});
  return true;
 }
 const action = findAction(commandName);
 if (action) {
  const selfAction = SELF_ACTIONS.has(action);
  let target = null;
  let targetMessage = null;
  if (!selfAction) {
   const mentioned=message.mentions?.users?.first?.();
   if(message.reference?.messageId){
    targetMessage = await message.channel.messages.fetch(message.reference.messageId).catch(()=>null);
    if(!targetMessage || targetMessage.author?.bot || targetMessage.author?.id === message.author.id){
     await message.reply("Responde al mensaje de otra persona para enviarle esta interacción.").catch(()=>{});
     return true;
    }
    target=targetMessage.author;
   }else if(mentioned&&!mentioned.bot&&mentioned.id!==message.author.id){
    target=mentioned;
   }else{
    await message.reply("Responde al mensaje de la persona con quien quieres interactuar o menciónala antes de usar el comando.").catch(()=>{});
    return true;
   }
  } else {
   target = message.author;
  }
  const urls = await getActionGifUrls(message.client,action);
  if (!urls.length) {
   await message.reply("Esta acción todavía no tiene una animación disponible en la biblioteca de GIF. Bixie revisó el historial; puedes añadir un GIF a esta categoría del canal de la biblioteca.").catch(()=>{});
   return true;
  }
  const selectedUrl = pickNonRepeatingGif(action, urls);
  const media = await prepareInteractionMedia(selectedUrl).catch(error=>{
   console.warn("[BIXIE][GIF] No se pudo convertir la animación; se publicará el enlace original:",error.message);
   return null;
  });
  const directGif = /\.gif(?:$|[?#])/i.test(selectedUrl);
  const mediaForPost = media || { image: directGif ? selectedUrl : null, files: [] };
  registerInteraction(message.author.id,action,target.id,{countGif:true});
  const sender=profile(message.author.id),receiver=profile(target.id);
  const embed=new EmbedBuilder().setColor(BIXIE_COLORS.brand)
   .setDescription(selfAction
    ? "**"+userDisplayName(message.author)+"** "+(ACTION_VERBS[action]||"realiza esta acción")+"."
    : "**"+userDisplayName(message.author)+"** "+(ACTION_VERBS[action]||"interactúa con")+" **"+userDisplayName(target)+"**.")
   .setFooter(buildBixieFooterPayload("Bixie · Interacciones sociales", "social"));
  if(mediaForPost.image)embed.setImage(mediaForPost.image);
  interactionCountersEmbed(embed,userDisplayName(message.author),userDisplayName(target),action,sender,receiver,selfAction);
  const payload={...(mediaForPost.image?{}:{content:selectedUrl}),embeds:[embed],files:mediaForPost.files,allowedMentions:{parse:[]},...(selfAction?{}:{components:[buttons(action,message.author.id,target.id)]})};
  await (targetMessage || message).reply(payload).catch(async error=>{
   console.error("[BIXIE][PREFIX] No se pudo publicar la interacción:",error.message);
   await message.reply("No pude publicar la interacción en ese mensaje.").catch(()=>{});
  });
  return true;
 }
 if(["wedding","boda"].includes(String(commandName||"").toLowerCase())){
   const sub=String(args[0]||"status").toLowerCase(),me=message.author.id;
   if(["propose","proponer"].includes(sub)){
    let target=message.mentions?.users?.first?.()||null;
    if(!target&&message.reference?.messageId){
     const replied=await message.channel.messages.fetch(message.reference.messageId).catch(()=>null);
     target=replied?.author||null;
    }
    if(!target||target.bot||target.id===me){await message.reply("Responde al mensaje de otra persona o menciónala para enviarle una propuesta.").catch(()=>{});return true;}
    const existing=Object.values(data.marriages).find(x=>x.status==="married"&&(x.a===me||x.b===me||x.a===target.id||x.b===target.id));
    if(existing){await message.reply("Una de las dos personas ya tiene una boda registrada.");return true;}
    const pending=Object.values(data.marriages).find(x=>x.status==="pending"&&(x.a===me||x.b===me||x.a===target.id||x.b===target.id));
    if(pending){await message.reply("Ya existe una propuesta pendiente que involucra a una de las dos personas.");return true;}
    const id=Date.now().toString(36)+Math.random().toString(36).slice(2,7);
    const proposal={id,a:me,b:target.id,status:"pending",createdAt:Date.now(),guildId:message.guildId||null,channelId:message.channelId||null};
    data.marriages[id]=proposal;await save();
    const payload=await weddingEventPayload(message.client,"propose",proposal,{first:userDisplayName(message.author),second:userDisplayName(target)});
    const sent=await message.reply({...payload,components:[weddingProposalButtons(id)]});
    proposal.messageId=sent?.id||null;await save();
    return true;
   }
   if(["accept","decline","aceptar","rechazar"].includes(sub)){
    const pending=Object.values(data.marriages).find(x=>x.status==="pending"&&x.b===me);
    if(!pending){await message.reply("No tienes propuestas pendientes.");return true;}
    const status=["accept","aceptar"].includes(sub)?"married":"declined";
    const updated=await respondToWeddingProposal(message.client,pending,status);
    if(!updated){
     const payload=await weddingEventPayload(message.client,status==="married"?"accept":"decline",pending,{
      first:await fetchDisplayName(message.client,pending.a),second:await fetchDisplayName(message.client,pending.b)
     });
     await message.reply(payload);
    }else{
     await message.reply(status==="married"?"Tu aceptación quedó registrada en el anuncio de la propuesta.":"Tu respuesta quedó registrada en el anuncio de la propuesta.");
    }
    return true;
   }
   const married=Object.values(data.marriages).find(x=>x.status==="married"&&(x.a===me||x.b===me));
   const pending=Object.values(data.marriages).find(x=>x.status==="pending"&&(x.a===me||x.b===me));
   let record,names;
   if(married){
    const partner=married.a===me?married.b:married.a;
    record=married;names={first:userDisplayName(message.author),second:await fetchDisplayName(message.client,partner)};
   }else if(pending){
    record=pending;names={first:await fetchDisplayName(message.client,pending.a),second:await fetchDisplayName(message.client,pending.b)};
   }else{
    record={a:me,b:me,status:"single",createdAt:Date.now()};names={first:userDisplayName(message.author),second:"Nadie"};
   }
   await message.reply(await weddingEventPayload(message.client,"status",record,names));
   return true;
  }
 if (["interactions","interaction","interacciones"].includes(String(commandName||"").toLowerCase())) {
  const mentioned=message.mentions?.users?.first?.();
  const id=mentioned?.id||String(args[0]||"").replace(/[<@!>]/g,"");
  let target=message.author;
  if(id){try{target=await message.client.users.fetch(id);}catch{await message.reply("No encontré a esa persona. Usa una mención o un ID válido.");return true;}}
  await message.reply({embeds:[buildInteractionStatsEmbed(target)]});
  return true;
 }
 return false;
}
function buttons(action,senderId,targetId){const icons={hug:"🤗",pat:"🫳",kiss:"💋",cry:"🥺",carry:"🫂",blush:"😊",wave:"👋",dance:"💃"};const actionLabel=ACTION_DEFINITIONS[action]?.[0]||"Responder";const controls=[new ButtonBuilder().setCustomId("molly_interact:"+action+":"+senderId+":"+targetId).setLabel(action==="kiss"?"💞 Corresponder":(icons[action]||"✨")+" "+String(actionLabel).slice(0,75)).setStyle(ButtonStyle.Primary)];if(action==="kiss")controls.push(new ButtonBuilder().setCustomId("molly_interact_decline:"+senderId+":"+targetId).setLabel("🚫 No corresponder").setStyle(ButtonStyle.Secondary));return new ActionRowBuilder().addComponents(controls);}
export async function handleInteractionFeatures(i){
 if(!i.isChatInputCommand())return false;
 const actionName=i.commandName;
 const slashAction = ACTION_DEFINITIONS[actionName];
 if(slashAction){
  const action=actionName;
  const selfAction=SELF_ACTIONS.has(action);
  const target=selfAction?i.user:i.options.getUser("usuario",true);
  if(!selfAction&&(target.bot||target.id===i.user.id)){await i.reply({content:"Menciona a otra persona; no puedes enviarte una interacción a ti mismo ni a un bot.",ephemeral: i.context !== 1});return true;}
  const config=catalog.actions?.[action],urls=(config?.links||[]).filter(validUrl);
  if(!urls.length){await i.reply({content:getBixieSystemEmoji("media", "🎞️")+" Esta acción todavía no tiene una animación disponible en la biblioteca de GIF.",ephemeral: i.context !== 1});return true;}
  // MP4/WebM conversion can take longer than Discord's initial response window.
  // Acknowledge immediately, then edit the deferred response with the finished embed.
  await i.deferReply();
  const media=await prepareInteractionMedia(pickNonRepeatingGif(action, urls)).catch(error=>{console.error("[BIXIE][GIF] No se pudo preparar la animación:",error.message);return null;});
  if(!media){await i.editReply({content:"No pude preparar esta animación para mostrarla en el observatorio. Inténtalo con otro GIF."});return true;}
  registerInteraction(i.user.id,action,target.id,{countGif:true});
  const sender=profile(i.user.id),receiver=profile(target.id);
  const interactionEmbed=new EmbedBuilder().setColor(BIXIE_COLORS.brand)
   .setDescription(selfAction
    ?"**"+userDisplayName(i.user)+"** "+(ACTION_VERBS[action]||"realiza esta acción.")+"."
    :"**"+userDisplayName(i.user)+"** "+(ACTION_VERBS[action]||"interactúa con")+" **"+userDisplayName(target)+"**.")
   .setFooter(buildBixieFooterPayload("Bixie · Interacciones sociales", "social"));
  interactionEmbed.setImage(media.image);
  interactionCountersEmbed(interactionEmbed,userDisplayName(i.user),userDisplayName(target),action,sender,receiver,selfAction);
  await i.editReply({embeds:[interactionEmbed],files:media.files,
   components:selfAction?[]:[buttons(action,i.user.id,target.id)],allowedMentions:{parse:[]}});
  return true;;
 }
 if(i.commandName==="roll"){
  const sides=i.options.getInteger("caras")||6;
  const result=Math.floor(Math.random()*sides)+1;
  await i.reply({embeds:[new EmbedBuilder().setColor(BIXIE_COLORS.brand).setDescription(getBixieSystemEmoji("gaming", "🎲") + " **"+userDisplayName(i.user)+"** sacó **"+result+"** en un dado de **"+sides+"** caras.")]});
  return true;
 }
 if(i.commandName==="interactions"){
  const target=i.options.getUser("usuario")||i.user;
  await i.reply({embeds:[buildInteractionStatsEmbed(target)],components:[interactionCloseRow(i.user.id)],ephemeral:i.context!==1});
  return true;
 }
 if(i.commandName==="wedding"){
   const sub=i.options.getSubcommand(),me=i.user.id;
   if(sub==="propose"){
    const target=i.options.getUser("user",true);
    if(target.bot||target.id===me){await i.reply({content:"Elige a otra persona; no puedes proponerte matrimonio a ti mismo ni a un bot.",ephemeral:i.context!==1});return true;}
    const existing=Object.values(data.marriages).find(x=>x.status==="married"&&(x.a===me||x.b===me||x.a===target.id||x.b===target.id));
    if(existing){await i.reply({content:"Una de las dos personas ya tiene una boda registrada.",ephemeral:i.context!==1});return true;}
    const pending=Object.values(data.marriages).find(x=>x.status==="pending"&&(x.a===me||x.b===me||x.a===target.id||x.b===target.id));
    if(pending){await i.reply({content:"Ya existe una propuesta pendiente que involucra a una de las dos personas.",ephemeral:i.context!==1});return true;}
    const id=Date.now().toString(36)+Math.random().toString(36).slice(2,7);
    const proposal={id,a:me,b:target.id,status:"pending",createdAt:Date.now(),guildId:i.guildId||null,channelId:i.channelId||null};
    data.marriages[id]=proposal;await save();
    await i.deferReply();
    const payload=await weddingEventPayload(i.client,"propose",proposal,{first:userDisplayName(i.user),second:userDisplayName(target)});
    const sent=await i.editReply({...payload,components:[weddingProposalButtons(id)]});
    proposal.messageId=sent?.id||null;await save();
    return true;
   }
   if(sub==="accept"||sub==="decline"){
    const pending=Object.values(data.marriages).find(x=>x.status==="pending"&&x.b===me);
    if(!pending){await i.reply({content:"No tienes propuestas pendientes.",ephemeral:i.context!==1});return true;}
    await i.deferReply({ephemeral:true});
    const status=sub==="accept"?"married":"declined";
    const updated=await respondToWeddingProposal(i.client,pending,status);
    if(updated){
     await i.editReply({content:status==="married"?"Has aceptado la propuesta. El anuncio se actualizó con la celebración.":"Has rechazado la propuesta. El anuncio se actualizó con el resultado."});
    }else{
     const payload=await weddingEventPayload(i.client,status==="married"?"accept":"decline",pending,{
      first:await fetchDisplayName(i.client,pending.a),second:await fetchDisplayName(i.client,pending.b)
     });
     await i.editReply(payload);
    }
    return true;
   }
   const married=Object.values(data.marriages).find(x=>x.status==="married"&&(x.a===me||x.b===me));
   const pending=Object.values(data.marriages).find(x=>x.status==="pending"&&(x.a===me||x.b===me));
   let record,names;
   if(married){
    const partner=married.a===me?married.b:married.a;
    record=married;names={first:userDisplayName(i.user),second:await fetchDisplayName(i.client,partner)};
   }else if(pending){
    record=pending;names={first:await fetchDisplayName(i.client,pending.a),second:await fetchDisplayName(i.client,pending.b)};
   }else{
    record={a:me,b:me,status:"single",createdAt:Date.now()};names={first:userDisplayName(i.user),second:"Nadie"};
   }
   await i.deferReply({ephemeral:i.context!==1});
   await i.editReply(await weddingEventPayload(i.client,"status",record,names));
   return true;
  }

 return false;
}
export async function handleInteractionFeatureButton(i){
 if(!i.isButton())return false;
 if(i.customId.startsWith("molly_interactions_catalog:")){
  const [,action,ownerId,pageText]=i.customId.split(":");
  if(i.user.id!==ownerId){await i.reply({content:"Solo quien pidió el catálogo puede navegarlo o cerrarlo.",ephemeral:true});return true;}
  if(action==="close"){
   await i.deferUpdate();
   await i.message.delete().catch(()=>i.editReply({content:"Catálogo cerrado.",embeds:[],components:[]}).catch(()=>{}));
   return true;
  }
  const pages=buildInteractionCatalogPages();
  const current=Math.max(0,Math.min(pages.length-1,Number(pageText)||0));
  const next=action==="next"?Math.min(pages.length-1,current+1):Math.max(0,current-1);
  await i.update({embeds:[buildInteractionCatalogEmbed(next,pages)],components:interactionCatalogRows(ownerId,next,pages.length)});
  return true;
 }
 if(i.customId.startsWith("molly_interactions_close:")){
  const ownerId=i.customId.split(":")[1];
  if(i.user.id!==ownerId){await i.reply({content:"Solo quien abrió esta lista puede cerrarla.",ephemeral:true});return true;}
  await i.deferUpdate();
  await i.message.delete().catch(()=>i.editReply({content:"Lista cerrada.",embeds:[],components:[]}).catch(()=>{}));
  return true;
 }
 if(i.customId.startsWith("molly_interact_decline:")){
  const [,senderId,targetId]=i.customId.split(":");
  if(i.user.id!==targetId){await i.reply({content:getBixieSystemEmoji("not_verified", "🚫")+" Este botón solo puede usarlo la persona que recibió el beso.",ephemeral:i.context!==1});return true;}
  await i.update({content:"🚫 **"+userDisplayName(i.user)+"** decidió no corresponder el beso de **"+await fetchDisplayName(i.client,senderId)+"**.",embeds:[],components:[],allowedMentions:{parse:[]}});return true;
 }
 if(i.customId.startsWith("molly_interact:")){
  const [,action,originalId,targetId]=i.customId.split(":");
  if(i.user.id!==targetId){await i.reply({content:getBixieSystemEmoji("general", "✨")+" Este botón es para la persona que recibió la interacción.",ephemeral: i.context !== 1});return true;}
  const urls=await getActionGifUrls(i.client,action);
  if(!urls.length){await i.reply({content:"No hay GIF disponibles para esta acción. Bixie revisó el historial de la biblioteca.",ephemeral: i.context !== 1});return true;}
  // Acknowledge before converting the media so Discord does not expire the button interaction.
  await i.deferReply();
  const media=await prepareInteractionMedia(pickNonRepeatingGif(action, urls)).catch(error=>{console.error("[BIXIE][GIF] No se pudo preparar la respuesta:",error.message);return null;});
  if(!media){await i.editReply({content:"No pude preparar esta animación para mostrarla dentro del embed."});return true;}
  registerInteraction(i.user.id,action,originalId,{countGif:true});
  const sender=profile(i.user.id),target=profile(originalId);
  const replyEmbed=new EmbedBuilder().setColor(BIXIE_COLORS.brand)
   .setDescription("**"+userDisplayName(i.user)+"** también "+(ACTION_VERBS[action]||"interactúa con")+" **"+await fetchDisplayName(i.client,originalId)+"**.")
   .setFooter(buildBixieFooterPayload("Bixie · Interacciones de la comunidad", "community"));
  replyEmbed.setImage(media.image);
  interactionCountersEmbed(replyEmbed,userDisplayName(i.user),await fetchDisplayName(i.client,originalId),action,sender,target);
  await i.editReply({embeds:[replyEmbed],files:media.files,allowedMentions:{parse:[]}});
  return true;;
 }
 if(i.customId.startsWith("molly_wedding:")){
   const [,action,id]=i.customId.split(":"),proposal=data.marriages[id];
   if(!proposal||proposal.status!=="pending"){await i.reply({content:"Esta propuesta ya no está disponible.",ephemeral:i.context!==1});return true;}
   if(i.user.id!==proposal.b){await i.reply({content:"Solo la persona destinataria puede responder.",ephemeral:i.context!==1});return true;}
   await i.deferUpdate();
   const status=action==="accept"?"married":"declined";
   const updated=await respondToWeddingProposal(i.client,proposal,status);
   if(!updated){
    const payload=await weddingEventPayload(i.client,status==="married"?"accept":"decline",proposal,{
     first:await fetchDisplayName(i.client,proposal.a),second:await fetchDisplayName(i.client,proposal.b)
    });
    await i.message.edit({...payload,components:[],attachments:[]}).catch(error=>console.warn("[BIXIE][WEDDING] No se pudo publicar la respuesta:",error.message));
   }
   return true;
  }
 return false;
}
