// ─────────────────────────────────────────────────────────────
// MÓDULO · Herramientas generales y comandos de utilidad.
// ─────────────────────────────────────────────────────────────
import fs from "node:fs";
import path from "node:path";
import { isIP } from "node:net";
import { lookup } from "node:dns/promises";
import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, ChannelSelectMenuBuilder, StringSelectMenuBuilder } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { collectDashboardFields } from "./dashboardInput.js";
const FILE=path.resolve("./server-tools-config.json");
function loadLocal(){try{return JSON.parse(fs.readFileSync(FILE,"utf8"));}catch{return {guilds:{}};}}
let data = isDatabaseReady() ? (await getStoredJson("server-tools-config.json", null) ?? loadLocal()) : loadLocal();
data.guilds ||= {};

export async function initializeServerToolsStorage() {
  if (!isDatabaseReady()) return false;
  const stored = await getStoredJson("server-tools-config.json", null);
  if (stored && typeof stored === "object" && !Array.isArray(stored)) {
    data = stored;
    data.guilds ||= {};
  } else {
    await save();
  }
  return true;
}

async function save(){
  // Persist to PostgreSQL first; keep an atomic local mirror for rollback/dev.
  if (isDatabaseReady()) await setStoredJson("server-tools-config.json", data);
  const t=FILE+".tmp";
  fs.writeFileSync(t,JSON.stringify(data,null,2));
  fs.renameSync(t,FILE);
}
function cfg(id){data.guilds||={};data.guilds[id]||={automod:{enabled:false,spam:true,links:false,invites:true,caps:false,mentions:true,timeoutMinutes:10,badWords:[]},counters:[],counting:null,automessages:{}};const c=data.guilds[id];c.automod||={enabled:false,spam:true,links:false,invites:true,caps:false,mentions:true,timeoutMinutes:10};c.counters||=[];c.automessages||={};return c;}
const admin=m=>Boolean(m?.permissions?.has?.(PermissionFlagsBits.Administrator)||m?.permissions?.has?.(PermissionFlagsBits.ManageGuild)||m?.permissions?.has?.(PermissionFlagsBits.ManageMessages)||m?.permissions?.has?.(PermissionFlagsBits.ModerateMembers));
const em=(t,d)=>new EmbedBuilder().setColor(0xE8A8D8).setTitle(t).setDescription(d).setFooter({text:"Bixie • Herramientas"});
const pendingChannelTemplates = new Map();
const CHANNEL_TEMPLATE_TTL = 10 * 60 * 1000;
function channelTemplateKey(guildId, channelId, userId){return guildId+":"+channelId+":"+userId;}
function clearChannelTemplateSession(key, session, deleteMessages=false){
 if(pendingChannelTemplates.get(key)!==session)return;
 pendingChannelTemplates.delete(key);
 clearTimeout(session.timer);
 if(deleteMessages)for(const msg of session.messages||[])msg.delete().catch(()=>{});
}
const pendingRoleTemplates = new Map();
const ROLE_TEMPLATE_TTL = 10 * 60 * 1000;
function roleTemplateKey(guildId, channelId, userId){return channelTemplateKey(guildId,channelId,userId);}
function clearRoleTemplateSession(key, session, deleteMessages=false){
 if(pendingRoleTemplates.get(key)!==session)return;
 pendingRoleTemplates.delete(key);
 clearTimeout(session.timer);
 if(deleteMessages)for(const msg of session.messages||[])msg.delete().catch(()=>{});
}
const pendingEmojiTemplates = new Map();
const EMOJI_TEMPLATE_TTL = 10 * 60 * 1000;
function emojiTemplateKey(guildId,channelId,userId){return channelTemplateKey(guildId,channelId,userId);}
function clearEmojiTemplateSession(key,session,deleteMessages=false){
 if(pendingEmojiTemplates.get(key)!==session)return;
 pendingEmojiTemplates.delete(key);
 clearTimeout(session.timer);
 if(deleteMessages)for(const msg of session.messages||[])msg.delete().catch(()=>{});
}

function emojiActionMenu(guildId,userId){
 return [new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
  .setCustomId("molly_emoji_mode:"+guildId+":"+userId)
  .setPlaceholder("¿Qué quieres hacer con los emojis?")
  .addOptions(
   {label:"Agregar emojis",value:"add",description:"Prepara una plantilla para crear uno o varios emojis"},
   {label:"Editar emojis existentes",value:"edit",description:"Cambia nombres o reemplaza imágenes usando sus IDs"}
  ))];
}
async function publishEmojiEditTemplate(guild,channel,user){
 if(!guild||!channel?.isTextBased?.())throw new Error("Usa /emoji dentro de un canal de texto de un servidor.");
 await assertEmojiPermissions(guild,user);
 const emojis=await guild.emojis.fetch().catch(()=>null);
 if(!emojis)throw new Error("No pude consultar los emojis de este servidor.");
 if(!emojis.size)throw new Error("Este servidor todavía no tiene emojis para editar. Elige Agregar emojis.");
 const ordered=[...emojis.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name),"es")||a.id.localeCompare(b.id));
 const key=emojiTemplateKey(guild.id,channel.id,user.id);
 const previous=pendingEmojiTemplates.get(key);
 if(previous)clearEmojiTemplateSession(key,previous,true);
 const messages=[];
 const catalogLines=ordered.map(item=>"EXISTENTE|"+item.name+"|"+item.id+"|"+item.url);
 let chunk=[],length=0;
 for(const line of catalogLines){
  const nextLength=line.length+1;
  if(chunk.length&&length+nextLength>1650){
   const part=await channel.send("**Emojis actuales · "+(messages.length+1)+"**\n\x60\x60\x60text\n"+chunk.join("\n")+"\n\x60\x60\x60");
   messages.push(part);chunk=[];length=0;
  }
  chunk.push(line);length+=nextLength;
 }
 if(chunk.length){
  const part=await channel.send("**Emojis actuales · "+(messages.length+1)+"**\n\x60\x60\x60text\n"+chunk.join("\n")+"\n\x60\x60\x60");
  messages.push(part);
 }
 const sample=ordered[0];
 const body=[
  "# Una línea por cada emoji que quieras editar.",
  "# EMOJI|ID|NOMBRE_FINAL|URL_NUEVA",
  "# Para cambiar solo el nombre, usa - en URL_NUEVA.",
  "# Para cambiar la imagen, pega una URL nueva del CDN de Discord.",
  "# Puedes cambiar el nombre y la imagen en la misma línea.",
  "EMOJI|"+sample.id+"|"+sample.name+"|-"
 ].join("\n");
 const availability=getEmojiSlotAvailability(guild);
 const instructions="**Bixie · Plantilla de edición de emojis**\n"+
  "Encontré **"+ordered.length+"** emojis. Arriba está el catálogo con nombre, ID y enlace actual. Copia únicamente los que quieras modificar y responde directamente a este mensaje.\n"+
  "Un lote admite hasta 25 emojis. Los cambios de nombre se aplican directamente. Si no queda cupo del mismo tipo, Bixie respalda y retira el emoji anterior antes de crear el reemplazo; si falla, intenta restaurarlo desde la copia.\n"+
  "Cupos libres ahora: **"+availability.remaining.static+"** estáticos y **"+availability.remaining.animated+"** animados. Si el emoji nuevo conserva el tipo (estático o animado), Bixie puede retirar primero el anterior para liberar su propio cupo. Si cambia de tipo, debe haber un cupo libre del tipo de destino. Si la creación falla tras retirar el original, Bixie intenta restaurarlo; Discord le asignará un ID nuevo. Tienes 10 minutos.\n\x60\x60\x60text\n"+body+"\n\x60\x60\x60";
 const template=await channel.send(instructions);
 messages.push(template);
 const session={guildId:guild.id,channelId:channel.id,userId:user.id,messages,templateMessageId:template.id,mode:"edit",createdAt:Date.now(),timer:null};
 session.timer=setTimeout(()=>clearEmojiTemplateSession(key,session,true),EMOJI_TEMPLATE_TTL);
 session.timer.unref?.();
 pendingEmojiTemplates.set(key,session);
 return {message:template,count:ordered.length,availability};
}

const channelTemplateCommand = new SlashCommandBuilder()
 .setName("channel-template")
 .setDescription("Publica una plantilla temporal para renombrar los canales de una categoría.")
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
 .addStringOption(option=>option.setName("category_id").setDescription("ID de la categoría que quieres editar.").setRequired(true));
const roleTemplateCommand = new SlashCommandBuilder()
 .setName("role-template")
 .setDescription("Publica una plantilla temporal para cambiar los nombres de los roles del servidor.")
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles);

const emojiCommand = new SlashCommandBuilder()
 .setName("emoji")
 .setDescription("Abre el gestor para agregar emojis o editar los que ya existen.")
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuildExpressions)
 .addStringOption(o=>o.setName("value").setDescription("Nombre de un emoji existente o enlace CDN/proxy de Discord.").setMaxLength(1000).setRequired(false))
 .addStringOption(o=>o.setName("name").setDescription("Nombre que tendrá el emoji nuevo (2–32 caracteres).").setMaxLength(32).setRequired(false));

const EMOJI_HELP_EMBED = () => em("Bixie · Gestor de emojis",
 "Elige **Agregar emojis** para preparar una lista de nuevos emojis o **Editar emojis existentes** para cambiar nombres o imágenes por ID. Los enlaces deben pertenecer al CDN/proxy de Discord; se aceptan PNG, JPEG, GIF, WebP y AVIF de menos de 256 KB. Si el servidor está lleno, Bixie respalda y elimina el anterior para crear un reemplazo del mismo tipo, y lo restaura desde la copia si la creación falla.");

export const MAX_EMOJI_BYTES = 256 * 1024;
export function getEmojiSlotLimits(guild){
 const tier=Math.max(0,Math.min(3,Number(guild?.premiumTier)||0));
 const limit=[50,100,150,250][tier];
 return {static:limit,animated:limit};
}
export function getEmojiSlotCounts(guild){
 const emojis=[...(guild?.emojis?.cache?.values?.()||[])];
 return {static:emojis.filter(item=>!item.animated).length,animated:emojis.filter(item=>Boolean(item.animated)).length,total:emojis.length};
}
export function getEmojiSlotAvailability(guild){
 const limits=getEmojiSlotLimits(guild),counts=getEmojiSlotCounts(guild);
 return {limits,counts,remaining:{static:Math.max(0,limits.static-counts.static),animated:Math.max(0,limits.animated-counts.animated)}};
}
function isAnimatedEmojiFile(format,bytes,url){
 if(format==="gif")return true;
 if(format!=="webp")return false;
 try{if(new URL(url).searchParams.get("animated")==="true")return true;}catch{}
 let offset=12;
 while(offset+8<=bytes.length){
  const chunk=bytes.toString("ascii",offset,offset+4),size=bytes.readUInt32LE(offset+4);
  if(chunk==="VP8X"&&offset+8<bytes.length)return Boolean(bytes[offset+8]&0x02);
  offset+=8+size+(size%2);
 }
 return false;
}
async function assertEmojiPermissions(guild,user){
 const actor=await guild.members.fetch(user.id).catch(()=>null);
 const bot=guild.members.me||await guild.members.fetchMe().catch(()=>null);
 if(!actor?.permissions.has(PermissionFlagsBits.ManageGuildExpressions))throw new Error("Necesitas el permiso Gestionar expresiones para crear emojis.");
 if(!bot?.permissions.has(PermissionFlagsBits.ManageGuildExpressions))throw new Error("Bixie necesita el permiso Gestionar expresiones para crear emojis.");
 return {actor,bot};
}
async function publishEmojiTemplate(guild,channel,user){
 if(!guild||!channel?.isTextBased?.())throw new Error("Usa /emoji dentro de un canal de texto de un servidor.");
 await assertEmojiPermissions(guild,user);
 await guild.emojis.fetch().catch(()=>{});
 const availability=getEmojiSlotAvailability(guild);
 if(!availability.remaining.static&&!availability.remaining.animated)throw new Error("El servidor no tiene cupos de emoji disponibles. Estáticos: 0/"+availability.limits.static+". Animados: 0/"+availability.limits.animated+".");
 const sample=[...guild.emojis.cache.values()][0]||null;
 const sampleUrl=sample?"https://cdn.discordapp.com/emojis/"+sample.id+".webp?size=96"+(sample.animated?"&animated=true":""):"PEGA_UN_ENLACE_CDN_DE_DISCORD";
 const existingNames=new Set([...guild.emojis.cache.values()].map(item=>String(item.name||"").toLowerCase()));
 let sampleName="emoji_ejemplo",suffix=2;
 while(existingNames.has(sampleName.toLowerCase()))sampleName="emoji_ejemplo_"+suffix++;
 const sampleVisual=sample?sample.toString()+" · "+sample.name:"✨ · "+sampleName;
 const body=["# Ejemplo visual: "+sampleVisual,"# Reemplaza el enlace y el nombre de ejemplo. Añade una línea por cada emoji que quieras crear.","EMOJI|"+sampleUrl+"|"+sampleName].join("\n");
 const key=emojiTemplateKey(guild.id,channel.id,user.id);
 const previous=pendingEmojiTemplates.get(key);
 if(previous)clearEmojiTemplateSession(key,previous,true);
 const info="**Cupos de emojis de este servidor**\n"+
  "Estáticos: **"+availability.counts.static+"/"+availability.limits.static+"** · Quedan **"+availability.remaining.static+"**\n"+
  "Animados: **"+availability.counts.animated+"/"+availability.limits.animated+"** · Quedan **"+availability.remaining.animated+"**\n\n"+
  "Responde directamente a este mensaje con la plantilla completa. Puedes añadir varias líneas; Bixie comprueba los cupos y valida cada URL antes de crear los emojis.";
 const template=await channel.send({content:"**Bixie · Plantilla de creación de emojis**\n"+info+"\n\x60\x60\x60text\n"+body+"\n\x60\x60\x60\n\n**Formato:** EMOJI|URL_CDN_DE_DISCORD|nombre · Nombre de 2 a 32 caracteres. Cada archivo debe pesar menos de 256 KB. Tienes 10 minutos."});
 const session={guildId:guild.id,channelId:channel.id,userId:user.id,messages:[template],templateMessageId:template.id,mode:"add",createdAt:Date.now(),timer:null};
 session.timer=setTimeout(()=>clearEmojiTemplateSession(key,session,true),EMOJI_TEMPLATE_TTL);
 session.timer.unref?.();
 pendingEmojiTemplates.set(key,session);
 return {message:template,availability};
}
export function normalizeDiscordEmojiUrl(raw) {
 const input=new URL(String(raw||""));
 if(input.protocol!=="https:"||input.username||input.password)throw new Error("Usa un enlace HTTPS válido del CDN de Discord.");
 if(input.hostname.toLowerCase()==="cdn.discordapp.com"){
  if(!/^\/emojis\/\d+\.(?:png|jpe?g|gif|webp|avif)$/i.test(input.pathname))throw new Error("El enlace debe apuntar a un archivo directo /emojis/ID.");
  return input;
 }
 if(!/^images-ext-\d+\.discordapp\.net$/i.test(input.hostname))throw new Error("Solo se admiten los CDN y proxies oficiales de Discord.");
 let decodedPath;try{decodedPath=decodeURIComponent(input.pathname);}catch{throw new Error("El proxy de Discord no tiene un formato válido.");}
 const marker="/https/cdn.discordapp.com/",index=decodedPath.indexOf(marker);
 if(index<0)throw new Error("No pude encontrar el enlace CDN dentro del proxy.");
 const embedded=decodedPath.slice(index+"/https/".length);
 const match=embedded.match(/^cdn\.discordapp\.com(\/emojis\/\d+\.(?:png|jpe?g|gif|webp|avif))$/i);
 if(!match)throw new Error("El proxy no contiene un emoji directo del CDN de Discord.");
 const normalized=new URL("https://cdn.discordapp.com"+match[1]);
 const query=decodedPath.slice(0,index).match(/\/\?([^/]+)$/)?.[1];
 if(query)for(const [key,value] of new URLSearchParams(query))normalized.searchParams.set(key,value);
 for(const [key,value] of input.searchParams)normalized.searchParams.set(key,value);
 return normalized;
}
export function detectEmojiFormat(bytes){
 const data=Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes||[]);
 if(data.length>=8&&data.subarray(0,8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])))return "png";
 if(data.length>=3&&data[0]===0xff&&data[1]===0xd8&&data[2]===0xff)return "jpg";
 if(data.length>=6&&["GIF87a","GIF89a"].includes(data.subarray(0,6).toString("ascii")))return "gif";
 if(data.length>=12&&data.subarray(0,4).toString("ascii")==="RIFF"&&data.subarray(8,12).toString("ascii")==="WEBP")return "webp";
 if(data.length>=12&&data.subarray(4,8).toString("ascii")==="ftyp"&&["avif","avis"].includes(data.subarray(8,12).toString("ascii")))return "avif";
 return null;
}

export function planEmojiReplacementOrder(items, remaining){
 const pending=[...(items||[])],free={static:Math.max(0,Number(remaining?.static)||0),animated:Math.max(0,Number(remaining?.animated)||0)},ordered=[];
 while(pending.length){
  const index=pending.findIndex(item=>{
   const targetType=item.file?.animated?"animated":"static";
   const previousType=item.emoji?.animated?"animated":"static";
   return free[targetType]>0||targetType===previousType;
  });
  if(index<0)return null;
  const item=pending.splice(index,1)[0],targetType=item.file?.animated?"animated":"static",previousType=item.emoji?.animated?"animated":"static";
  const deleteFirst=free[targetType]<=0;
  if(!deleteFirst){
   free[targetType]--;
   free[previousType]++;
  }
  ordered.push({...item,deleteFirst});
 }
 return {ordered,remaining:free};
}
export function parseEmojiEditTemplate(content){
 const lines=String(content||"").split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&!line.startsWith("#")&&!/^\x60{3}/.test(line));
 const entries=[];
 for(const line of lines){
  const parts=line.split("|");
  if(parts.length!==4||parts[0].trim().toUpperCase()!=="EMOJI")throw new Error("Formato incorrecto. Usa EMOJI|ID|NOMBRE_FINAL|URL_NUEVA.");
  const id=parts[1].trim(),rawName=parts[2].trim(),url=parts[3].trim();
  if(!/^\d{17,20}$/.test(id))throw new Error("Cada línea necesita un ID de emoji de Discord válido.");
  if(rawName.length<2||rawName.length>32)throw new Error("Cada emoji necesita un nombre final de entre 2 y 32 caracteres.");
  const name=rawName.normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^a-z0-9_]/gi,"_").replace(/_+/g,"_").replace(/^_+|_+$/g,"");
  if(name.length<2||name.length>32)throw new Error("El nombre final debe conservar entre 2 y 32 caracteres válidos.");
  if(!url)throw new Error("Escribe una URL nueva o usa - para conservar la imagen actual.");
  entries.push({id,name,url:url==="-"?null:url});
 }
 if(!entries.length||entries.length>25)throw new Error("La plantilla debe contener entre 1 y 25 emojis para editar.");
 if(new Set(entries.map(item=>item.id)).size!==entries.length)throw new Error("No repitas el ID de un emoji en el mismo lote.");
 if(new Set(entries.map(item=>item.name.toLowerCase())).size!==entries.length)throw new Error("Los nombres finales no pueden repetirse dentro del lote.");
 return entries;
}
export function cleanEmojiName(value,fallback="bixie_emoji"){
 const cleaned=String(value||"").normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^a-z0-9_]/gi,"_").replace(/_+/g,"_").replace(/^_+|_+$/g,"").slice(0,32);
 if(cleaned.length>=2)return cleaned;
 const safe=String(fallback||"bixie_emoji").replace(/[^a-z0-9_]/gi,"_").replace(/_+/g,"_").slice(0,32);
 return safe.length>=2?safe:"bixie_emoji";
}
function privateEmojiAddress(address){
 const value=String(address||"").toLowerCase().split("%")[0],family=isIP(value);
 if(family===4){const [a,b,c]=value.split(".").map(Number);return a===0||a===10||a===127||a>=224||(a===100&&b>=64&&b<=127)||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&(b===168||(b===0&&c===0)))||(a===198&&(b===18||b===19||b===51))||(a===203&&b===0&&c===113);}
 if(family===6)return value==="::"||value==="::1"||value.startsWith("fc")||value.startsWith("fd")||/^fe[89ab]/.test(value)||value.startsWith("ff")||value.startsWith("::ffff:");
 return true;
}
async function safeDiscordEmojiUrl(url){
 try{if(url.protocol!=="https:"||url.hostname.toLowerCase()!=="cdn.discordapp.com"||url.username||url.password||isIP(url.hostname))return false;const addresses=await lookup(url.hostname,{all:true,verbatim:true});return addresses.length>0&&addresses.every(x=>!privateEmojiAddress(x.address));}catch{return false;}
}
async function fetchEmojiFile(raw){
 const url=normalizeDiscordEmojiUrl(raw);
 if(!(await safeDiscordEmojiUrl(url)))throw new Error("El CDN de Discord no resolvió a una dirección pública segura.");
 const response=await fetch(url.href,{redirect:"error",signal:AbortSignal.timeout(10000),headers:{"user-agent":"Bixie-Emoji-Importer/1.0"}});
 if(!response.ok)throw new Error("No pude descargar el emoji desde Discord (HTTP "+response.status+").");
 if(Number(response.headers.get("content-length")||0)>=MAX_EMOJI_BYTES)throw new Error("El emoji debe pesar menos de 256 KB.");
 if(!response.body)throw new Error("No pude leer el archivo del enlace.");
 const reader=response.body.getReader(),chunks=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>=MAX_EMOJI_BYTES){await reader.cancel().catch(()=>{});throw new Error("El emoji debe pesar menos de 256 KB.");}chunks.push(Buffer.from(value));}}finally{reader.releaseLock?.();}
 const bytes=Buffer.concat(chunks,total),format=detectEmojiFormat(bytes);
 if(!format)throw new Error("El archivo no es PNG, JPEG, GIF, WebP o AVIF válido.");
 return {bytes,format,animated:isAnimatedEmojiFile(format,bytes,url.href),url:url.href};
}
async function runEmojiCommand({guild,channel,user,value,name,reply,ephemeral=true}){
 if(!guild||!channel?.isTextBased?.())throw new Error("Usa este comando dentro de un canal de texto de un servidor.");
 const respond=payload=>{const {ephemeral:ignored,...rest}=payload||{};return reply(ephemeral?{...rest,ephemeral:true}:rest);};
 const raw=String(value||"").trim();
 if(!raw){await respond({embeds:[EMOJI_HELP_EMBED()]});return true;}
 if(/^https:\/\//i.test(raw)){
  const actor=await guild.members.fetch(user.id).catch(()=>null),bot=guild.members.me||await guild.members.fetchMe().catch(()=>null);
  if(!actor?.permissions.has(PermissionFlagsBits.ManageGuildExpressions)){await respond({content:"Necesitas el permiso **Gestionar expresiones** para crear emojis."});return true;}
  if(!bot?.permissions.has(PermissionFlagsBits.ManageGuildExpressions)){await respond({content:"Bixie necesita el permiso **Gestionar expresiones** para crear emojis."});return true;}
  await guild.emojis.fetch().catch(()=>{});
  const {bytes,format,animated}=await fetchEmojiFile(raw),canonical=normalizeDiscordEmojiUrl(raw);
  const availability=getEmojiSlotAvailability(guild);
  const remaining=animated?availability.remaining.animated:availability.remaining.static;
  if(remaining<=0)throw new Error("No quedan cupos para emojis "+(animated?"animados":"estáticos")+". Disponibles: "+availability.remaining.static+" estáticos y "+availability.remaining.animated+" animados.");
  const id=canonical.pathname.match(/\/(\d+)\.[^.]+$/)?.[1]||"",suggested="emoji_"+(id.slice(-8)||"bixie");
  const created=await guild.emojis.create({attachment:bytes,name:cleanEmojiName(name||suggested,suggested),reason:"Creación de emoji solicitada por "+user.username});
  await channel.send({content:created.toString()});
  await respond({content:"Emoji **"+created.name+"** creado y publicado en <#"+channel.id+"> ("+format.toUpperCase()+")."});
  return true;
 }
 const emojis=await guild.emojis.fetch().catch(()=>null);if(!emojis)throw new Error("No pude consultar los emojis de este servidor.");
 const mention=raw.match(/^<a?:([a-z0-9_]{2,32}):(\d{17,20})>$/i),nameValue=raw.replace(/^:|:$/g,"").trim();
 const emoji=emojis.find(item=>(mention&&item.id===mention[2])||item.id===nameValue||item.name.toLocaleLowerCase("es")===(mention?.[1]||nameValue).toLocaleLowerCase("es"));
 if(!emoji)throw new Error("No encontré ese emoji. Usa un enlace CDN de Discord para crearlo o ejecuta /emoji sin parámetros.");
 await channel.send({content:emoji.toString()});await respond({content:"Emoji **"+emoji.name+"** publicado en <#"+channel.id+">."});return true;
}

export const serverToolSlashCommands=[
 new SlashCommandBuilder().setName("counter").setDescription("Crea y administra canales que muestran datos actualizados del servidor.").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild).addSubcommand(s=>s.setName("create").setDescription("Crea un canal para mostrar un contador.").addStringOption(o=>o.setName("channel_type").setDescription("Tipo de canal que quieres crear.").setRequired(true).addChoices({name:"Text",value:"text"},{name:"Voice",value:"voice"},{name:"Forum (Community-enabled servers)",value:"forum"})).addStringOption(o=>o.setName("type").setDescription("Dato que mostrará el contador.").setRequired(true).addChoices({name:"Members",value:"members"},{name:"People",value:"humans"},{name:"Bots",value:"bots"},{name:"Banned members",value:"bans"},{name:"Members with a role",value:"role"})).addStringOption(o=>o.setName("label").setDescription("Texto que aparecerá antes del número; por ejemplo, miembros.").setMaxLength(70).setRequired(true)).addChannelOption(o=>o.setName("category").setDescription("Categoría donde se creará el canal (opcional).").addChannelTypes(ChannelType.GuildCategory).setRequired(false)).addRoleOption(o=>o.setName("role").setDescription("Rol cuyos miembros se contarán.").setRequired(false))).addSubcommand(s=>s.setName("label").setDescription("Cambia el texto de un contador existente.").addStringOption(o=>o.setName("channel_id").setDescription("ID del canal que contiene el contador.").setRequired(true)).addStringOption(o=>o.setName("label").setDescription("Nuevo texto que aparecerá junto al número.").setMaxLength(70).setRequired(true))).addSubcommand(s=>s.setName("edit").setDescription("Modifica el texto, el dato o el rol de un contador.").addStringOption(o=>o.setName("channel_id").setDescription("ID del canal que contiene el contador.").setRequired(true)).addStringOption(o=>o.setName("type").setDescription("Dato que contará el canal a partir de ahora.").addChoices({name:"Members",value:"members"},{name:"People",value:"humans"},{name:"Bots",value:"bots"},{name:"Banned members",value:"bans"},{name:"Members with a role",value:"role"})).addStringOption(o=>o.setName("label").setDescription("Texto que aparecerá antes del número.").setMaxLength(70)).addRoleOption(o=>o.setName("role").setDescription("Rol que se tendrá en cuenta para el recuento."))).addSubcommand(s=>s.setName("list").setDescription("Muestra los contadores configurados.")).addSubcommand(s=>s.setName("delete").setDescription("Elimina un contador y deja de actualizar su canal.").addStringOption(o=>o.setName("channel_id").setDescription("ID del canal del contador.").setRequired(true))),
 new SlashCommandBuilder().setName("counting").setDescription("Configura el canal donde se juega al conteo.").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild).addSubcommand(s=>s.setName("configure").setDescription("Elige el canal para el juego.").addChannelOption(o=>o.setName("channel").setDescription("Canal de texto donde se publicarán los números.").addChannelTypes(ChannelType.GuildText).setRequired(true)).addIntegerOption(o=>o.setName("start_number").setDescription("Número inicial de la secuencia (1–1.000.000).").setMinValue(1).setMaxValue(1000000).setRequired(false))).addSubcommand(s=>s.setName("status").setDescription("Consulta el canal de conteo y el siguiente número válido.")),
 new SlashCommandBuilder().setName("server-info").setDescription("Consulta información general, miembros y estadísticas del servidor."),
 channelTemplateCommand,
 roleTemplateCommand,
 emojiCommand
].map(x=>x.toJSON());
async function refresh(g){const c=cfg(g.id);for(const x of c.counters){const ch=await g.channels.fetch(x.channelId).catch(()=>null);if(!ch)continue;let n=g.memberCount;if(x.type==="humans"||x.type==="bots"){await g.members.fetch().catch(()=>{});n=g.members.cache.filter(m=>x.type==="bots"?m.user.bot:!m.user.bot).size;}else if(x.type==="role"){await g.members.fetch().catch(()=>{});n=g.members.cache.filter(m=>m.roles.cache.has(x.roleId)).size;}else if(x.type==="bans"){const b=await g.bans.fetch().catch(()=>null);if(b)n=b.size;}const name=(x.label.replace(/:$/,"")+":"+n).slice(0,100);if(ch.name!==name)await ch.setName(name,"Actualizar contador").catch(()=>{});}}
function calc(src){let s=String(src).replace(/×/g,"*").replace(/÷/g,"/").replace(/√\s*(\d+(?:\.\d+)?)/g,"sqrt($1)").replace(/\s+/g,"");if(!/^[0-9.+\-*/()^a-z]+$/.test(s))return null;let i=0;function expr(){let v=term();while(s[i]==="+"||s[i]==="-"){let o=s[i++],b=term();v=o==="+"?v+b:v-b;}return v;}function term(){let v=pow();while(s[i]==="*"||s[i]==="/"){let o=s[i++],b=pow();if(o==="/"&&b===0)throw 0;v=o==="*"?v*b:v/b;}return v;}function pow(){let v=atom();if(s[i]==="^"){i++;v=Math.pow(v,pow());}return v;}function atom(){if(s.slice(i,i+4)==="sqrt"){i+=4;if(s[i++]!=="(")throw 0;let v=expr();if(s[i++]!==")"||v<0)throw 0;return Math.sqrt(v);}if(s[i]==="-"){i++;return -atom();}if(s[i]==="+"){i++;return atom();}if(s[i]==="("){i++;let v=expr();if(s[i++]!==")")throw 0;return v;}let m=s.slice(i).match(/^\d+(?:\.\d+)?/);if(!m)throw 0;i+=m[0].length;return Number(m[0]);}try{let v=expr();return i===s.length&&Number.isFinite(v)?v:null;}catch{return null;}}

function toolsAdmin(i){return Boolean(i.memberPermissions?.has(PermissionFlagsBits.Administrator)||i.memberPermissions?.has(PermissionFlagsBits.ManageGuild));}
function countersDashboardEmbed(guild,c){
 const lines=c.counters.map((x,n)=>{const channel=guild.channels.cache.get(x.channelId);return (n+1)+". "+(channel?"<#"+channel.id+">":"Canal eliminado")+" · "+x.label+" · "+x.type;});
 return em("Contadores del servidor",lines.join("\n")||"Todavía no hay contadores configurados.").addFields({name:"Total",value:String(c.counters.length),inline:true},{name:"Actualización",value:"Automática cada 15 minutos y al cambiar miembros o roles",inline:true});
}
function countersDashboardRows(guildId,userId,c){
 const rows=[new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("molly_st_counter:create:"+guildId+":"+userId).setLabel("Crear contador").setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setCustomId("molly_st_counter:refresh:"+guildId+":"+userId).setLabel("Actualizar cifras").setStyle(ButtonStyle.Secondary)
 )];
 if(c.counters.length)rows.push(new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("molly_st_counter:unlink:"+guildId+":"+userId).setPlaceholder("Selecciona un contador para desvincularlo").setChannelTypes(ChannelType.GuildText,ChannelType.GuildVoice,ChannelType.GuildForum).setMinValues(1).setMaxValues(1)));
 rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_dashboard_return:tools:welcome").setLabel("Volver al dashboard").setStyle(ButtonStyle.Secondary)));
 return rows;
}
function countingDashboardEmbed(guild,c){
 return em("Juego de conteo",c.counting?"Canal: <#"+c.counting.channelId+">\nSiguiente número: **"+c.counting.next+"**\nÚltima persona: "+(c.counting.lastUserId?"<@"+c.counting.lastUserId+">":"Nadie todavía"):"El juego de conteo todavía no está configurado.");
}
function countingDashboardRows(guildId,userId){
 return [
  new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("molly_st_counting:channel:"+guildId+":"+userId).setPlaceholder("Selecciona el canal del juego").setChannelTypes(ChannelType.GuildText).setMinValues(1).setMaxValues(1)),
  new ActionRowBuilder().addComponents(
   new ButtonBuilder().setCustomId("molly_st_counting:start:"+guildId+":"+userId).setLabel("Cambiar número inicial").setStyle(ButtonStyle.Primary),
   new ButtonBuilder().setCustomId("molly_st_counting:disable:"+guildId+":"+userId).setLabel("Desactivar juego").setStyle(ButtonStyle.Danger)
  ),
  new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_dashboard_return:tools:welcome").setLabel("Volver al dashboard").setStyle(ButtonStyle.Secondary))
 ];
}
export async function openServerToolsDashboardPanel(interaction,mode="counters"){
 if(!interaction.guild){await interaction.reply({content:"Este panel solo funciona dentro de un servidor.",ephemeral:true});return true;}
 if(!toolsAdmin(interaction)){await interaction.reply({content:"Necesitas Gestionar servidor para administrar estas herramientas.",ephemeral:true});return true;}
 const c=cfg(interaction.guild.id);
 const counting=mode==="counting";
 await interaction.reply({embeds:[counting?countingDashboardEmbed(interaction.guild,c):countersDashboardEmbed(interaction.guild,c)],components:counting?countingDashboardRows(interaction.guild.id,interaction.user.id):countersDashboardRows(interaction.guild.id,interaction.user.id,c),ephemeral:true});
 return true;
}
export async function handleServerToolsDashboardInteraction(i){
 if(i.isStringSelectMenu()&&i.customId?.startsWith("molly_emoji_mode:")){
  const [,guildId,ownerId]=i.customId.split(":");
  if(!i.guild||i.guild.id!==guildId||i.user.id!==ownerId){await i.reply({content:"Este menú pertenece a otra persona o servidor.",ephemeral:true});return true;}
  const mode=String(i.values?.[0]||"");
  if(!["add","edit"].includes(mode)){await i.reply({content:"Selecciona Agregar emojis o Editar emojis existentes.",ephemeral:true});return true;}
  await i.deferUpdate();
  try{
   const result=mode==="add"
    ?await publishEmojiTemplate(i.guild,i.channel,i.user)
    :await publishEmojiEditTemplate(i.guild,i.channel,i.user);
   const message=mode==="add"
    ?"Plantilla de creación publicada en "+i.channel+". Cupos libres: **"+result.availability.remaining.static+"** estáticos y **"+result.availability.remaining.animated+"** animados."
    :"Catálogo y plantilla de edición publicados en "+i.channel+". Emojis encontrados: **"+result.count+"**.";
   await i.editReply({content:message,embeds:[],components:[]});
  }catch(error){await i.editReply({content:String(error?.message||"No pude preparar la plantilla de emojis."),embeds:[],components:[]}).catch(()=>{});}
  return true;
 }
 const ids=["molly_st_counter:","molly_st_counting:"];
 if(!ids.some(prefix=>i.customId?.startsWith(prefix)))return false;
 if(!i.guild||!toolsAdmin(i)){await i.reply({content:"Necesitas Gestionar servidor en el servidor correspondiente.",ephemeral:true});return true;}
 const parts=i.customId.split(":");
 const ownerId=parts[parts.length-1];
 if(i.user.id!==ownerId){await i.reply({content:"Este panel pertenece a otra persona.",ephemeral:true});return true;}
 const c=cfg(i.guild.id);
 try{
  if(i.isButton()&&i.customId.startsWith("molly_st_counter:")){
   const action=parts[1];
   if(action==="create"){
    const values=await collectDashboardFields(i,[
     {key:"label",label:"etiqueta",maxLength:70,prompt:"Escribe la etiqueta del canal contador (por ejemplo Miembros)."},
     {key:"type",label:"tipo de dato",maxLength:10,prompt:"Escribe el dato que contará: members, humans, bots, bans o role."},
     {key:"channelKind",label:"tipo de canal",maxLength:10,prompt:"Escribe el tipo de canal: text, voice o forum."},
     {key:"roleId",label:"ID del rol",maxLength:24,prompt:"Si elegiste role, escribe el ID del rol. Si no, escribe «limpiar»."},
     {key:"categoryId",label:"ID de categoría",maxLength:24,prompt:"Escribe el ID de la categoría (o «limpiar» para no usar una)."}
    ]);
    if(!values)return true;
    const label=values.label.replace(/:/g,"").trim(),type=values.type.trim().toLowerCase(),kind=values.channelKind.trim().toLowerCase(),roleId=values.roleId.trim(),categoryId=values.categoryId.trim();
    if(!label||!["members","humans","bots","bans","role"].includes(type)||!["text","voice","forum"].includes(kind)){await i.followUp({content:"Revisa la etiqueta, el tipo de dato y el tipo de canal.",ephemeral:true}).catch(()=>{});return true;}
    if(type==="role"&&!/^\d{17,20}$/.test(roleId)){await i.followUp({content:"Para contar un rol, introduce un ID de rol válido.",ephemeral:true}).catch(()=>{});return true;}
    const role=roleId?await i.guild.roles.fetch(roleId).catch(()=>null):null;
    if(type==="role"&&!role){await i.followUp({content:"No encontré ese rol en este servidor.",ephemeral:true}).catch(()=>{});return true;}
    const category=categoryId?await i.guild.channels.fetch(categoryId).catch(()=>null):null;
    if(categoryId&&category?.type!==ChannelType.GuildCategory){await i.followUp({content:"La categoría indicada no existe o no es válida.",ephemeral:true}).catch(()=>{});return true;}
    if(kind==="forum"&&!i.guild.features.includes("COMMUNITY")){await i.followUp({content:"Los canales de foro requieren que el servidor tenga activada la función Comunidad.",ephemeral:true}).catch(()=>{});return true;}
    const channelType=kind==="text"?ChannelType.GuildText:kind==="voice"?ChannelType.GuildVoice:ChannelType.GuildForum;
    const everyone=i.guild.roles.everyone;
    const permissionOverwrites=[{id:everyone.id,allow:[PermissionFlagsBits.ViewChannel],deny:[PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.SendMessages,PermissionFlagsBits.SendMessagesInThreads,PermissionFlagsBits.CreatePublicThreads,PermissionFlagsBits.CreatePrivateThreads,PermissionFlagsBits.Connect]}];
    const channel=await i.guild.channels.create({name:(label+":0").slice(0,100),type:channelType,parent:category?.id??null,reason:"Crear contador desde dashboard",permissionOverwrites});
    c.counters.push({channelId:channel.id,type,label,roleId:role?.id||null,channelKind:kind});await refresh(i.guild);
    await i.editReply({embeds:[countersDashboardEmbed(i.guild,c)],components:countersDashboardRows(i.guild.id,i.user.id,c)}).catch(()=>{});
    await i.followUp({content:"Contador creado en <#"+channel.id+">. Puedes desvincularlo desde el panel sin borrar el canal.",ephemeral:true}).catch(()=>{});return true;
   }
   if(action==="refresh")await refresh(i.guild);
   await i.update({embeds:[countersDashboardEmbed(i.guild,c)],components:countersDashboardRows(i.guild.id,i.user.id,c)});return true;
  }
  if(i.isChannelSelectMenu()&&i.customId.startsWith("molly_st_counter:unlink:")){
   const channelId=i.values[0],before=c.counters.length;c.counters=c.counters.filter(x=>x.channelId!==channelId);await save();
   await i.update({embeds:[countersDashboardEmbed(i.guild,c)],components:countersDashboardRows(i.guild.id,i.user.id,c)});
   if(before===c.counters.length)await i.followUp({content:"Ese canal no estaba registrado como contador.",ephemeral:true});
   else await i.followUp({content:"Contador desvinculado. El canal de Discord no se eliminó.",ephemeral:true});
   return true;
  }
  if(i.isChannelSelectMenu()&&i.customId.startsWith("molly_st_counting:channel:")){
   const channel=await i.guild.channels.fetch(i.values[0]).catch(()=>null);
   if(!channel||channel.type!==ChannelType.GuildText){await i.reply({content:"Selecciona un canal de texto.",ephemeral:true});return true;}
   c.counting={...(c.counting||{}),channelId:channel.id,next:Number(c.counting?.next)||1,lastUserId:c.counting?.lastUserId||null};await save();
   await i.update({embeds:[countingDashboardEmbed(i.guild,c)],components:countingDashboardRows(i.guild.id,i.user.id)});return true;
  }
  if(i.isButton()&&i.customId.startsWith("molly_st_counting:")){
   const action=parts[1];
   if(action==="start"){
    const values=await collectDashboardFields(i,[{key:"start",label:"número inicial",maxLength:7,prompt:"Escribe el número inicial del juego de conteo (1 a 1.000.000)."}]);
    if(!values)return true;
    const start=Number(values.start);
    if(!Number.isInteger(start)||start<1||start>1000000){await i.followUp({content:"El número inicial debe estar entre 1 y 1.000.000.",ephemeral:true}).catch(()=>{});return true;}
    if(!c.counting?.channelId){await i.followUp({content:"Primero selecciona el canal del juego de conteo en el panel.",ephemeral:true}).catch(()=>{});return true;}
    c.counting.next=start;c.counting.lastUserId=null;await save();
    await i.editReply({embeds:[countingDashboardEmbed(i.guild,c)],components:countingDashboardRows(i.guild.id,i.user.id)}).catch(()=>{});
    await i.followUp({content:"El juego de conteo quedó configurado. El siguiente número válido es "+start+".",ephemeral:true}).catch(()=>{});return true;
   }
   c.counting=null;await save();await i.update({embeds:[countingDashboardEmbed(i.guild,c)],components:countingDashboardRows(i.guild.id,i.user.id)});return true;
  }

 }catch(error){console.error("[BIXIE][DASHBOARD TOOLS]",error);if(!i.replied&&!i.deferred)await i.reply({content:"No se pudo guardar el cambio. Comprueba los permisos y vuelve a intentarlo.",ephemeral:true}).catch(()=>{});return true;}
 return true;
}

export async function handleServerToolsPrefix(message, commandName, args = []) {
 if(String(commandName||"").toLowerCase()==="emoji"){
  try{
   const input=Array.isArray(args)?args.join(" "):String(args||"");
   const match=input.match(/\s+--name=(.+)$/i);
   const value=match?input.slice(0,match.index).trim():input.trim();
   const name=match?.[1]?.trim()||"";
   if(!value){
    await message.reply({embeds:[EMOJI_HELP_EMBED()],components:emojiActionMenu(message.guild.id,message.author.id)}).catch(()=>{});
    return true;
   }
   return await runEmojiCommand({guild:message.guild,channel:message.channel,user:message.author,value,name,ephemeral:false,reply:payload=>message.reply(payload)});
  }catch(error){
   await message.reply(String(error?.message||"No pude abrir el creador de emojis.")).catch(()=>{});
   return true;
  }
 }
 if(!["server-info","info-servidor"].includes(String(commandName||"").toLowerCase()))return false;
 if(!message.guild){
  await message.reply("Usa este comando dentro de un servidor.");
  return true;
 }
 const guild=message.guild;
 await guild.members.fetch().catch(()=>{});
 const humans=guild.members.cache.filter(member=>!member.user.bot).size;
 const bots=Math.max(0,guild.memberCount-humans);
 const embed=em("📊 Server information · "+guild.name,
  "Members: "+guild.memberCount+
  "\nPeople: "+humans+" · Bots: "+bots+
  "\nChannels: "+guild.channels.cache.size+
  "\nRoles: "+guild.roles.cache.size+
  "\nBoosts: "+(guild.premiumSubscriptionCount||0)+" · Level: "+guild.premiumTier+
  "\nCreated: <t:"+Math.floor(guild.createdTimestamp/1000)+":D>");
 await message.reply({embeds:[embed]});
 return true;
}
export async function handleServerToolsSlash(i){
 if(i.isChatInputCommand()&&i.commandName==="emoji"){
  const value=i.options.getString("value")||"",name=i.options.getString("name")||"";
  try{
   if(!value){
    await i.reply({embeds:[EMOJI_HELP_EMBED()],components:emojiActionMenu(i.guild.id,i.user.id),ephemeral:true});
    return true;
   }
   return await runEmojiCommand({guild:i.guild,channel:i.channel,user:i.user,value,name,ephemeral:true,reply:payload=>i.reply(payload)});
  }catch(error){
   const message=String(error?.message||"No pude procesar ese emoji.");
   if(i.deferred||i.replied)await i.editReply({content:message}).catch(()=>{});
   else await i.reply({content:message,ephemeral:true}).catch(()=>{});
   return true;
  }
 }
 if(i.isChatInputCommand()&&i.commandName==="configure"){
  const section=i.options.getSubcommand(false);
  if(section==="counters"||section==="counting")return openServerToolsDashboardPanel(i,section);
 }
 if(!i.isChatInputCommand()||!["counter","counting","server-info","serverstatus","channel-template","role-template","emoji"].includes(i.commandName))return false;if(!i.guild){await i.reply({content:"Usá este comando dentro de un servidor.",ephemeral:true});return true;}const c=cfg(i.guild.id),n=i.commandName;if(!["server-info","serverstatus","channel-template","role-template"].includes(n)&&!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)&&!i.memberPermissions?.has(PermissionFlagsBits.Administrator)){await i.reply({content:"Necesitás Administrar servidor.",ephemeral:true});return true;}
if(n==="channel-template"){
 const botMember=i.guild.members.me;
 if(!i.memberPermissions?.has(PermissionFlagsBits.ManageChannels)||!botMember?.permissions?.has(PermissionFlagsBits.ManageChannels)){
  await i.reply({content:"Tanto tú como Bixie necesitáis el permiso **Administrar canales**.",ephemeral:true});return true;
 }
 await i.deferReply({ephemeral:true});
 try{
  const categoryId=i.options.getString("category_id",true).trim();
  if(!/^\d{17,20}$/.test(categoryId))throw new Error("El ID de categoría no tiene un formato válido.");
  const category=await i.guild.channels.fetch(categoryId).catch(()=>null);
  if(!category||category.type!==ChannelType.GuildCategory)throw new Error("No encontré una categoría con ese ID en este servidor.");
  await i.guild.channels.fetch();
  const channels=[...i.guild.channels.cache.values()].filter(channel=>channel.parentId===category.id)
   .sort((a,b)=>a.rawPosition-b.rawPosition||a.id.localeCompare(b.id));
  const rows=["CATEGORY|"+category.id+"|"+category.name,...channels.map(channel=>"CHANNEL|"+channel.id+"|"+channel.name)];
  const body=rows.join("\n");
  if(body.length>1750)throw new Error("La plantilla supera el límite de un mensaje de Discord. Divide los canales en categorías más pequeñas para editarlos.");
  const key=channelTemplateKey(i.guild.id,i.channelId,i.user.id);
  const previous=pendingChannelTemplates.get(key);
  if(previous)clearChannelTemplateSession(key,previous,true);
  const fence=String.fromCharCode(96).repeat(3);
  const prompt=await i.channel.send({
   content:"**Bixie · Plantilla de nombres**\nCategoría: **"+category.name+"**\n\nCopia estas líneas, cambia únicamente el texto después del segundo | y responde a este mensaje con la plantilla completa. No cambies los IDs ni las etiquetas CATEGORY/CHANNEL.\n\n"+fence+"text\n"+body+"\n"+fence+"\n\nTienes 10 minutos. Al aplicar los cambios, Bixie eliminará esta plantilla y tu respuesta."
  });
  const session={guildId:i.guild.id,channelId:i.channelId,userId:i.user.id,categoryId:category.id,categoryName:category.name,
   channels:channels.map(channel=>({id:channel.id,name:channel.name,type:channel.type})),messages:[prompt],createdAt:Date.now(),timer:null};
  session.timer=setTimeout(()=>clearChannelTemplateSession(key,session,true),CHANNEL_TEMPLATE_TTL);
  pendingChannelTemplates.set(key,session);
  await i.editReply({content:"Plantilla publicada en este canal. Responde directamente a ese mensaje con los nombres nuevos; no necesitas adjuntar archivos."});
 }catch(error){
  await i.editReply({content:"No pude publicar la plantilla: "+String(error.message||"error desconocido").slice(0,1400)}).catch(()=>{});
 }
 return true;
}
if(n==="role-template"){
 const botMember=await i.guild.members.fetchMe().catch(()=>null);
 if(!i.memberPermissions?.has(PermissionFlagsBits.ManageRoles)||!botMember?.permissions?.has(PermissionFlagsBits.ManageRoles)){
  await i.reply({content:"Tanto tú como Bixie necesitáis el permiso **Administrar roles**.",ephemeral:true});return true;
 }
 await i.deferReply({ephemeral:true});
 try{
  await i.guild.roles.fetch();
  const actor=await i.guild.members.fetch(i.user.id).catch(()=>null);
  const bot=await i.guild.members.fetchMe().catch(()=>null);
  if(!actor||!bot||!actor.permissions.has(PermissionFlagsBits.ManageRoles)||!bot.permissions.has(PermissionFlagsBits.ManageRoles))throw new Error("No pude comprobar los permisos de Administrar roles.");
  const allRoles=[...i.guild.roles.cache.values()]
   .filter(role=>role.id!==i.guild.id&&!role.managed)
   .sort((a,b)=>b.position-a.position||a.id.localeCompare(b.id));
  const roles=allRoles.filter(role=>
   (actor.id===i.guild.ownerId||actor.roles.highest.comparePositionTo(role)>0)&&
   bot.roles.highest.comparePositionTo(role)>0
  );
  if(!roles.length)throw new Error("No hay roles editables por debajo de tu rol más alto y del rol de Bixie.");
  const body=roles.map((role,index)=>"ROLE|"+(index+1)+"|"+role.name).join("\n");
  if(body.length>1350)throw new Error("La plantilla supera el límite de un mensaje de Discord. Este servidor tiene demasiados roles editables para mostrarlos en una sola plantilla.");
  const key=roleTemplateKey(i.guild.id,i.channelId,i.user.id);
  const previous=pendingRoleTemplates.get(key);
  if(previous)clearRoleTemplateSession(key,previous,true);
  const fence=String.fromCharCode(96).repeat(3);
  const prompt=await i.channel.send({
   content:"**Bixie · Plantilla de nombres de roles**\nServidor: **"+i.guild.name+"**\n\nCopia estas líneas, cambia únicamente el nombre después del segundo | y responde a este mensaje con la plantilla completa. Los números son referencias internas de esta plantilla, no IDs de Discord. No cambies las etiquetas ROLE ni los números. Los roles administrados y los que están por encima de tu jerarquía o la de Bixie se omiten.\n\n"+fence+"text\n"+body+"\n"+fence+"\n\nTienes 10 minutos. Al aplicar los cambios, Bixie eliminará esta plantilla y tu respuesta."
  });
  const session={guildId:i.guild.id,channelId:i.channelId,userId:i.user.id,
   roles:roles.map((role,index)=>({index:index+1,id:role.id,name:role.name})),
   messages:[prompt],createdAt:Date.now(),timer:null};
  session.timer=setTimeout(()=>clearRoleTemplateSession(key,session,true),ROLE_TEMPLATE_TTL);
  pendingRoleTemplates.set(key,session);
  await i.editReply({content:"Plantilla publicada en este canal. Responde directamente a ese mensaje con la plantilla completa; no necesitas IDs ni seleccionar roles uno por uno."});
 }catch(error){
  await i.editReply({content:"No pude publicar la plantilla: "+String(error.message||"error desconocido").slice(0,1400)}).catch(()=>{});
 }
 return true;
}
if(n==="counter"){const sub=i.options.getSubcommand();if(sub==="create"){const channelKind=i.options.getString("channel_type"),type=i.options.getString("type"),label=i.options.getString("label").replace(/:/g,"").trim(),role=i.options.getRole("role"),category=i.options.getChannel("category");if(!label){await i.reply({content:"Escribe una etiqueta válida para el contador.",ephemeral:true});return true;}if(type==="role"&&!role){await i.reply({content:"Elegí el rol que querés contar.",ephemeral:true});return true;}if(channelKind==="forum"&&!i.guild.features.includes("COMMUNITY")){await i.reply({content:"Los canales de foro solo están disponibles en servidores que tienen activada la función Comunidad.",ephemeral:true});return true;}const channelType=channelKind==="text"?ChannelType.GuildText:channelKind==="voice"?ChannelType.GuildVoice:ChannelType.GuildForum;const everyone=i.guild.roles.everyone;const permissionOverwrites=[{id:everyone.id,allow:[PermissionFlagsBits.ViewChannel],deny:[PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.SendMessages,PermissionFlagsBits.SendMessagesInThreads,PermissionFlagsBits.CreatePublicThreads,PermissionFlagsBits.CreatePrivateThreads,PermissionFlagsBits.Connect]}];let ch;try{ch=await i.guild.channels.create({name:(label+":0").slice(0,100),type:channelType,parent:category?.id??null,reason:"Crear canal contador de Bixie",permissionOverwrites});}catch(error){await i.reply({content:"No pude crear el canal. Comprueba que Bixie tenga Administrar canales y que su rol esté por encima de los permisos necesarios.",ephemeral:true});return true;}c.counters.push({channelId:ch.id,type,label,roleId:role?.id||null,channelKind});await refresh(i.guild);await i.reply({content:"Canal contador creado: <#"+ch.id+">. Los miembros podrán verlo en la lista de canales, pero no leer su historial, enviar mensajes, conectarse ni crear publicaciones. Bixie actualizará la cifra automáticamente.",ephemeral:true});}else if(sub==="list")await i.reply({embeds:[em("🔢 Contadores",c.counters.map(x=>"<#"+x.channelId+"> · "+x.label+":{count} · "+x.type).join("\n")||"No hay contadores.")],ephemeral:true});else if(sub==="label"){const id=i.options.getString("channel_id"),label=i.options.getString("label").replace(/:/g,"").trim(),item=c.counters.find(x=>x.channelId===id);if(!item){await i.reply({content:"No encontré ese contador.",ephemeral:true});return true;}item.label=label;await refresh(i.guild);await i.reply({content:"Etiqueta actualizada. El formato conserva el número: "+label+":N.",ephemeral:true});}else if(sub==="edit"){const id=i.options.getString("channel_id"),item=c.counters.find(x=>x.channelId===id);if(!item){await i.reply({content:"No encontré ese contador.",ephemeral:true});return true;}const type=i.options.getString("type"),label=i.options.getString("label"),role=i.options.getRole("role");if(type===null&&label===null&&!role){await i.reply({content:"Indica al menos un dato para cambiar: tipo, etiqueta o rol.",ephemeral:true});return true;}const nextLabel=label===null?null:label.replace(/:/g,"").trim();if(nextLabel!==null&&!nextLabel){await i.reply({content:"La etiqueta no puede estar vacía.",ephemeral:true});return true;}const nextType=type??(role?"role":item.type);const nextRoleId=role?.id||(nextType==="role"?item.roleId:null);if(nextType==="role"&&!nextRoleId){await i.reply({content:"Selecciona el rol que quieres contar cuando cambies el contador a ese tipo.",ephemeral:true});return true;}item.type=nextType;if(nextLabel!==null)item.label=nextLabel;item.roleId=nextType==="role"?nextRoleId:null;await refresh(i.guild);await i.reply({content:"Contador actualizado. Bixie aplicó los nuevos criterios y actualizó el canal.",ephemeral:true});}else{const id=i.options.getString("channel_id");c.counters=c.counters.filter(x=>x.channelId!==id);await save();await i.reply({content:"Contador eliminado.",ephemeral:true});}}
else if(n==="counting"){if(i.options.getSubcommand()==="configure"){c.counting={channelId:i.options.getChannel("channel").id,next:i.options.getInteger("start_number")||1,lastUserId:null};await save();await i.reply({content:"Conteo configurado. El próximo resultado debe ser "+c.counting.next+". Acepta sumas, restas, multiplicaciones, divisiones, potencias y raíces.",ephemeral:true});}else await i.reply({embeds:[em("🔢 Conteo","Canal: "+(c.counting?"<#"+c.counting.channelId+">":"Sin configurar")+"\nSiguiente: "+(c.counting?.next||1))],ephemeral:true});}
else if(n==="automessage"){if(i.options.getSubcommand()==="desactivar"){delete c.automessages.welcome;await save();await i.reply({content:"Bienvenida automática desactivada.",ephemeral:true});}else{const ch=i.options.getChannel("channel"),image=i.options.getString("image");if(image){try{const url=new URL(image);if(url.protocol!=="https:")throw new Error();}catch{await i.reply({content:"La imagen del embed debe tener una URL HTTPS válida.",ephemeral:true});return true;}}c.automessages.welcome={channelId:ch.id,message:i.options.getString("message")||"¡Bienvenido/a, {user}! Ya somos {members}.",title:i.options.getString("title"),description:i.options.getString("description"),color:(i.options.getString("color")||"E8A8D8").replace(/^#/,""),image};await save();await i.reply({content:"Bienvenida guardada. Placeholders: {user}, {username}, {server}, {members}. Puede incluir título, descripción, color e imagen en el embed.",ephemeral:true});}}
else{await i.guild.members.fetch().catch(()=>{});const g=i.guild,h=g.members.cache.filter(m=>!m.user.bot).size;await i.reply({embeds:[em("📊 Estado del servidor · "+g.name,"Miembros: "+g.memberCount+"\nPersonas: "+h+" · Bots: "+(g.memberCount-h)+"\nCanales: "+g.channels.cache.size+" · Roles: "+g.roles.cache.size+"\nBoosts: "+g.premiumSubscriptionCount+" · Nivel: "+g.premiumTier+"\nCreado: <t:"+Math.floor(g.createdTimestamp/1000)+":D>")],ephemeral:true});}return true;}

async function handleEmojiEditTemplateReply(message,key,session){
 const fail=async text=>{const notice=await message.reply(text).catch(()=>null);if(notice)setTimeout(()=>notice.delete().catch(()=>{}),12000).unref?.();};
 if(Date.now()-session.createdAt>EMOJI_TEMPLATE_TTL){clearEmojiTemplateSession(key,session,true);await fail("La plantilla de edición expiró. Ejecuta /emoji y vuelve a elegir Editar emojis existentes.");return true;}
 let entries;
 try{entries=parseEmojiEditTemplate(message.content);}
 catch(error){await fail(error.message||"No pude leer la plantilla. No se modificó ningún emoji.");return true;}
 const permissions=await assertEmojiPermissions(message.guild,message.author).catch(error=>({error}));
 if(permissions.error){await fail(permissions.error.message);return true;}
 const existing=await message.guild.emojis.fetch().catch(()=>null);
 if(!existing){await fail("No pude actualizar la lista de emojis del servidor. La plantilla sigue disponible.");return true;}
 const byId=new Map(entries.map(item=>[item.id,item]));
 const targets=entries.map(item=>({entry:item,emoji:existing.get(item.id)}));
 if(targets.some(item=>!item.emoji)){await fail("Uno de los IDs ya no pertenece a un emoji de este servidor. Genera una plantilla nueva y vuelve a intentarlo.");return true;}
 if(targets.some(item=>item.emoji.managed)){await fail("No se pueden editar emojis administrados por una integración. Retira esos elementos de la plantilla e inténtalo de nuevo.");return true;}
 const currentNameOwners=new Map([...existing.values()].map(item=>[item.name.toLowerCase(),item.id]));
 if(entries.some(item=>currentNameOwners.has(item.name.toLowerCase())&&currentNameOwners.get(item.name.toLowerCase())!==item.id)){await fail("Uno de los nombres finales ya pertenece a otro emoji del servidor. Elige nombres que estén libres; no se aplicó ningún cambio.");return true;}
 const prepared=[];
 try{
  for(const item of targets){
   if(!item.entry.url){prepared.push({...item,file:null});continue;}
   const file=await fetchEmojiFile(item.entry.url);
   prepared.push({...item,file});
  }
 }catch(error){await fail(error.message||"No se pudo validar una de las imágenes. No se modificó ningún emoji.");return true;}
 // Si el tipo no tiene cupos libres pero coincide con el emoji anterior,
 // el plan marca deleteFirst y permite liberar el espacio antes de crear.
 const availability=getEmojiSlotAvailability(message.guild);
 const pending=prepared.filter(item=>item.file);
 const capacityPlan=planEmojiReplacementOrder(pending,availability.remaining);
 if(!capacityPlan){await fail("No hay cupos del tipo de imagen nuevo. Bixie puede liberar el cupo del emoji anterior cuando ambos son del mismo tipo; si cambias de estático a animado o viceversa, necesitas un cupo libre del tipo de destino. Disponibles: "+availability.remaining.static+" estáticos y "+availability.remaining.animated+" animados.");return true;}
 const ordered=capacityPlan.ordered;
 const renameOnly=prepared.filter(item=>!item.file);
 const results=[];
 for(const item of [...renameOnly,...ordered]){
  const {emoji,entry,file}=item;
  if(!file){
   if(emoji.name===entry.name){results.push({ok:true,detail:emoji.name+" (sin cambios)"});continue;}
   try{await emoji.edit({name:entry.name,reason:"Renombrar emoji desde el gestor de Bixie"});results.push({ok:true,detail:emoji.name+" → "+entry.name});}
   catch(error){results.push({ok:false,detail:emoji.name+": "+(error.message||"Discord rechazó el cambio de nombre")});}
   continue;
  }
  const originalName=emoji.name;
  if(item.deleteFirst){
   let backup;
   try{
    backup=await fetchEmojiFile(emoji.url);
    if(Boolean(backup.animated)!==Boolean(emoji.animated))throw new Error("La copia del emoji original no conserva su tipo estático/animado.");
   }catch(error){
    results.push({ok:false,detail:originalName+": no pude respaldar la imagen original ("+(error.message||"error")+"). No se retiró el emoji."});
    continue;
   }
   try{await emoji.delete("Liberar un cupo para reemplazar el emoji desde Bixie");}
   catch(error){
    results.push({ok:false,detail:originalName+": Discord no permitió retirar el emoji anterior ("+(error.message||"error")+"). No se hizo el reemplazo."});
    continue;
   }
   try{
    const replacement=await message.guild.emojis.create({attachment:file.bytes,name:entry.name,reason:"Reemplazar emoji sin cupo disponible · "+message.author.username});
    results.push({ok:true,detail:originalName+" → "+replacement.name+" (reemplazo creado tras liberar el cupo)"});
   }catch(error){
    try{
     const restored=await message.guild.emojis.create({attachment:backup.bytes,name:originalName,reason:"Restaurar emoji original tras fallar el reemplazo de Bixie"});
     results.push({ok:false,detail:originalName+": falló la imagen nueva; el original se restauró con un ID nuevo ("+restored.id+"). Error: "+(error.message||"Discord rechazó la nueva imagen")});
    }catch(restoreError){
     results.push({ok:false,detail:originalName+": falló la creación nueva y también la restauración automática. La copia original se conservó en memoria durante esta operación, pero Discord rechazó restaurarla: "+(restoreError.message||"error desconocido")});
    }
   }
   continue;
  }
  const occupiedNames=new Set([...message.guild.emojis.cache.values()].filter(item=>item.id!==emoji.id).map(item=>item.name.toLowerCase()));
  let tempName=cleanEmojiName("bixie_old_"+emoji.id.slice(-8),"bixie_old"),tempSuffix=2;
  while(occupiedNames.has(tempName.toLowerCase()))tempName=cleanEmojiName("bixie_old_"+emoji.id.slice(-6)+"_"+tempSuffix++,"bixie_old");
  try{await emoji.edit({name:tempName,reason:"Preparar reemplazo de imagen desde Bixie"});}
  catch(error){results.push({ok:false,detail:originalName+": no pude reservar el nombre ("+(error.message||"error de Discord")+")"});continue;}
  let replacement=null;
  try{
   replacement=await message.guild.emojis.create({attachment:file.bytes,name:entry.name,reason:"Reemplazar imagen de emoji desde Bixie · "+message.author.username});
  }catch(error){
   await emoji.edit({name:originalName,reason:"Restaurar emoji tras fallar su reemplazo"}).catch(()=>{});
   results.push({ok:false,detail:originalName+": no se pudo crear la nueva imagen ("+(error.message||"error de Discord")+"). El emoji original se conservó."});
   continue;
  }
  try{
   await emoji.delete("Reemplazo de imagen completado desde Bixie");
   results.push({ok:true,detail:originalName+" → "+replacement.name+" (imagen reemplazada)"});
  }catch(error){
   await replacement.delete("Revertir reemplazo porque no se pudo retirar el emoji anterior").catch(()=>{});
   await emoji.edit({name:originalName,reason:"Restaurar nombre original tras fallar la retirada del emoji anterior"}).catch(()=>{});
   results.push({ok:false,detail:originalName+": la imagen nueva se revirtió porque Discord no permitió retirar el emoji anterior."});
  }
 }
 clearEmojiTemplateSession(key,session,true);
 await message.delete().catch(()=>{});
 const success=results.filter(item=>item.ok).length,failed=results.length-success;
 const detail=results.map(item=>(item.ok?"✅ ":"⚠️ ")+item.detail).join("\n").slice(0,1700);
 const after=getEmojiSlotAvailability(message.guild);
 await message.channel.send("**Edición de emojis finalizada.**\nCorrectos: **"+success+"** · Con errores: **"+failed+"**\n"+detail+"\n\nCupos restantes: **"+after.remaining.static+"** estáticos y **"+after.remaining.animated+"** animados.").catch(()=>{});
 return true;
}
async function handleEmojiTemplateReply(message){
 const key=emojiTemplateKey(message.guild.id,message.channel.id,message.author.id);
 const session=pendingEmojiTemplates.get(key);
 if(!session||session.templateMessageId!==message.reference?.messageId)return false;
 if(session.mode==="edit")return handleEmojiEditTemplateReply(message,key,session);
 const fail=async text=>{const notice=await message.reply(text).catch(()=>null);if(notice)setTimeout(()=>notice.delete().catch(()=>{}),12000).unref?.();};
 if(Date.now()-session.createdAt>EMOJI_TEMPLATE_TTL){clearEmojiTemplateSession(key,session,true);await fail('La plantilla de emojis expiró. Ejecuta /emoji de nuevo para generar otra.');return true;}
 const lines=String(message.content||'').trim().split(String.fromCharCode(10)).map(line=>line.trim()).filter(line=>line&&!line.startsWith('#')&&line.slice(0,3)!==String.fromCharCode(96).repeat(3));
 const entries=[];
 for(const line of lines){
  const first=line.indexOf('|'),last=line.lastIndexOf('|');
  if(first<5||last<=first+1){await fail('Formato incorrecto. Usa una línea por emoji: EMOJI|URL_CDN_DE_DISCORD|nombre. No se creó ninguno.');return true;}
  if(line.slice(0,first).toUpperCase()!=='EMOJI'){await fail('Cada línea debe comenzar con EMOJI|. No se creó ninguno.');return true;}
  const rawName=line.slice(last+1).trim();
  if(rawName.length<2||rawName.length>32){await fail('Cada emoji necesita un nombre de entre 2 y 32 caracteres.');return true;}
  const normalizedName=rawName.normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^a-z0-9_]/gi,"_").replace(/_+/g,"_").replace(/^_+|_+$/g,"");
  if(normalizedName.length<2||normalizedName.length>32){await fail('El nombre del emoji debe conservar al menos 2 caracteres válidos después de normalizarlo.');return true;}
  entries.push({url:line.slice(first+1,last).trim(),name:normalizedName});
 }
 if(!entries.length||entries.length>25){await fail('La plantilla debe incluir entre 1 y 25 líneas EMOJI válidas.');return true;}
 if(new Set(entries.map(item=>item.name.toLowerCase())).size!==entries.length){await fail('Los nombres se repiten después de normalizarlos. Usa un nombre distinto para cada emoji.');return true;}
 const actor=await message.guild.members.fetch(message.author.id).catch(()=>null);
 const bot=message.guild.members.me||await message.guild.members.fetchMe().catch(()=>null);
 if(!actor?.permissions.has(PermissionFlagsBits.ManageGuildExpressions)||!bot?.permissions.has(PermissionFlagsBits.ManageGuildExpressions)){await fail('Necesitas Gestionar expresiones y Bixie también debe tener ese permiso. La plantilla sigue disponible.');return true;}
 const existing=await message.guild.emojis.fetch().catch(()=>null);
 if(!existing){await fail('No pude consultar los emojis del servidor. La plantilla sigue disponible.');return true;}
 const existingNames=new Set([...existing.values()].map(item=>item.name.toLowerCase()));
 if(entries.some(item=>existingNames.has(item.name.toLowerCase()))){await fail('Uno de esos nombres ya existe en el servidor. Cambia el nombre en la plantilla y vuelve a responder.');return true;}
 const prepared=[];
 try{for(const entry of entries){const file=await fetchEmojiFile(entry.url);prepared.push({...file,name:entry.name});}}
 catch(error){await fail(error.message||'No se pudo validar uno de los enlaces. La plantilla sigue disponible.');return true;}
 const availability=getEmojiSlotAvailability(message.guild);
 const requiredStatic=prepared.filter(item=>!item.animated).length;
 const requiredAnimated=prepared.filter(item=>item.animated).length;
 if(requiredStatic>availability.remaining.static||requiredAnimated>availability.remaining.animated){await fail('No hay cupos suficientes para toda la plantilla. Quedan '+availability.remaining.static+' estáticos y '+availability.remaining.animated+' animados; la plantilla necesita '+requiredStatic+' estáticos y '+requiredAnimated+' animados. No se creó ninguno.');return true;}
 const created=[];
 try{for(const item of prepared){const emoji=await message.guild.emojis.create({attachment:item.bytes,name:item.name,reason:'Creación mediante plantilla de emojis de Bixie · '+message.author.username});created.push(emoji);}}
 catch(error){for(const emoji of created.reverse())await emoji.delete('Revertir plantilla de emojis incompleta').catch(()=>{});await fail('Discord no permitió completar la plantilla. Se revirtieron los emojis creados en este intento. Comprueba permisos, cupos y tamaños.');return true;}
 clearEmojiTemplateSession(key,session,true);
 await message.delete().catch(()=>{});
 const after=getEmojiSlotAvailability(message.guild);
 const summary=created.map(emoji=>emoji.toString()).join(' ');
 await message.channel.send('**Plantilla aplicada.** Emojis creados: **'+created.length+'**.\n'+summary+'\n\nCupos restantes: **'+after.remaining.static+'** estáticos y **'+after.remaining.animated+'** animados.').catch(()=>{});
 return true;
}
export async function handleServerToolsMessage(message) {
  if (!message.guild || message.author.bot) return false;
  if(message.reference?.messageId&&await handleEmojiTemplateReply(message))return true;
  if (message.reference?.messageId) {
    const key=channelTemplateKey(message.guild.id,message.channel.id,message.author.id);
    const session=pendingChannelTemplates.get(key);
    if(session&&session.messages.some(item=>item.id===message.reference.messageId)){
      const fail=async text=>{const notice=await message.reply(text).catch(()=>null);if(notice)setTimeout(()=>notice.delete().catch(()=>{}),12000);};
      if(Date.now()-session.createdAt>CHANNEL_TEMPLATE_TTL){
        clearChannelTemplateSession(key,session,true);
        await fail("La plantilla expiró. Ejecuta /channel-template de nuevo para generar otra.");
        return true;
      }
      const lines=String(message.content||"").trim().split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&!/^```/.test(line));
      const parsed=new Map();
      let categoryName=null,invalid=false;
      for(const line of lines){
        const match=line.match(/^(CATEGORY|CHANNEL)\|([0-9]{17,20})\|(.+)$/);
        if(!match){invalid=true;break;}
        const [,kind,id,rawName]=match;
        const name=rawName.trim();
        if(!name||name.length>100||/[\u0000-\u001f\u007f]/.test(name)){invalid=true;break;}
        if(kind==="CATEGORY"){
          if(id!==session.categoryId||categoryName!==null){invalid=true;break;}
          categoryName=name;
        }else{
          if(parsed.has(id)){invalid=true;break;}
          parsed.set(id,name);
        }
      }
      const expectedIds=new Set(session.channels.map(channel=>channel.id));
      if(invalid||categoryName===null||parsed.size!==expectedIds.size||[...expectedIds].some(id=>!parsed.has(id))){
        await fail("La plantilla no coincide con la original. Conserva todas las líneas, etiquetas e IDs y cambia solamente los nombres. No se aplicó ningún cambio.");
        return true;
      }
      const botMember=message.guild.members.me;
      if(!message.member?.permissions?.has(PermissionFlagsBits.ManageChannels)||!botMember?.permissions?.has(PermissionFlagsBits.ManageChannels)){
        await fail("Necesitas el permiso Administrar canales y Bixie también debe tenerlo. La plantilla sigue disponible.");
        return true;
      }
      const category=await message.guild.channels.fetch(session.categoryId).catch(()=>null);
      if(!category||category.type!==ChannelType.GuildCategory){
        await fail("La categoría ya no existe. No se aplicó ningún cambio.");
        clearChannelTemplateSession(key,session,true);
        return true;
      }
      await message.guild.channels.fetch();
      const current=[...message.guild.channels.cache.values()].filter(channel=>channel.parentId===category.id);
      const currentById=new Map(current.map(channel=>[channel.id,channel]));
      if(currentById.size!==session.channels.length||session.channels.some(saved=>{
        const channel=currentById.get(saved.id);
        return !channel||channel.type!==saved.type;
      })){
        await fail("Los canales de la categoría cambiaron desde que se creó la plantilla. No se aplicó ningún cambio; genera una nueva.");
        clearChannelTemplateSession(key,session,true);
        return true;
      }
      const changes=session.channels.map(saved=>({channel:currentById.get(saved.id),oldName:currentById.get(saved.id).name,newName:parsed.get(saved.id)}))
        .filter(item=>item.oldName!==item.newName);
      const categoryOldName=category.name;
      const categoryChanged=categoryOldName!==categoryName;
      const applied=[];
      try{
        for(const change of changes){
          await change.channel.setName(change.newName,"Aplicar plantilla temporal de Bixie");
          applied.push(change);
        }
        if(categoryChanged)await category.setName(categoryName,"Aplicar plantilla temporal de Bixie");
      }catch(error){
        for(const change of applied.reverse())await change.channel.setName(change.oldName,"Revertir plantilla incompleta de Bixie").catch(()=>{});
        throw error;
      }
      clearChannelTemplateSession(key,session,true);
      await message.delete().catch(()=>{});
      await message.channel.send("Plantilla aplicada a **"+categoryName+"**. Canales renombrados: **"+changes.length+"**. "+(categoryChanged?"La categoría también fue renombrada. ":"")+"Los IDs, permisos, posiciones y ubicaciones se conservaron.").catch(()=>{});
      return true;
    }
    const roleKey=roleTemplateKey(message.guild.id,message.channel.id,message.author.id);
    const roleSession=pendingRoleTemplates.get(roleKey);
    if(roleSession&&roleSession.messages.some(item=>item.id===message.reference.messageId)){
      const fail=async text=>{const notice=await message.reply(text).catch(()=>null);if(notice)setTimeout(()=>notice.delete().catch(()=>{}),12000);};
      if(Date.now()-roleSession.createdAt>ROLE_TEMPLATE_TTL){
        clearRoleTemplateSession(roleKey,roleSession,true);
        await fail("La plantilla expiró. Ejecuta /role-template de nuevo para generar otra.");
        return true;
      }
      const lines=String(message.content||"").trim().split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&!/^\x60{3}/.test(line));
      const parsed=new Map();
      let invalid=false;
      for(const line of lines){
        const match=line.match(/^ROLE\|(\d{1,3})\|(.*)$/);
        if(!match){invalid=true;break;}
        const index=Number(match[1]),name=match[2].trim();
        if(!Number.isInteger(index)||index<1||index>roleSession.roles.length||parsed.has(index)||!name||name.length>100||/[\u0000-\u001f\u007f]/.test(name)){
          invalid=true;break;
        }
        parsed.set(index,name);
      }
      const expectedIndexes=new Set(roleSession.roles.map(role=>role.index));
      if(invalid||parsed.size!==expectedIndexes.size||[...expectedIndexes].some(index=>!parsed.has(index))){
        await fail("La plantilla no coincide con la original. Conserva todas las líneas, las etiquetas ROLE y los números; cambia solamente los nombres. No se aplicó ningún cambio.");
        return true;
      }
      const actor=await message.guild.members.fetch(message.author.id).catch(()=>null);
      const bot=await message.guild.members.fetchMe().catch(()=>null);
      const refreshedRoles=await message.guild.roles.fetch().catch(()=>null);
      if(!refreshedRoles){await fail("No pude actualizar la lista de roles del servidor. No se aplicó ningún cambio; vuelve a intentarlo.");return true;}
      if(!actor?.permissions?.has(PermissionFlagsBits.ManageRoles)||!bot?.permissions?.has(PermissionFlagsBits.ManageRoles)){
        await fail("Necesitas el permiso Administrar roles y Bixie también debe tenerlo. La plantilla sigue disponible.");
        return true;
      }
      const changes=[];
      for(const saved of roleSession.roles){
        const role=message.guild.roles.cache.get(saved.id);
        if(!role||role.managed||role.name!==saved.name){
          await fail("Los roles cambiaron desde que se creó la plantilla. No se aplicó ningún cambio; ejecuta /role-template para generar una nueva.");
          clearRoleTemplateSession(roleKey,roleSession,true);
          return true;
        }
        if((actor.id!==message.guild.ownerId&&actor.roles.highest.comparePositionTo(role)<=0)||bot.roles.highest.comparePositionTo(role)<=0){
          await fail("La jerarquía de roles cambió y ya no permite modificar todos los roles de esta plantilla. No se aplicó ningún cambio.");
          clearRoleTemplateSession(roleKey,roleSession,true);
          return true;
        }
        const newName=parsed.get(saved.index);
        if(role.name!==newName)changes.push({role,oldName:role.name,newName});
      }
      const currentEditable=[...message.guild.roles.cache.values()]
       .filter(role=>role.id!==message.guild.id&&!role.managed)
       .filter(role=>(actor.id===message.guild.ownerId||actor.roles.highest.comparePositionTo(role)>0)&&bot.roles.highest.comparePositionTo(role)>0)
       .sort((a,b)=>b.position-a.position||a.id.localeCompare(b.id));
      if(currentEditable.length!==roleSession.roles.length||currentEditable.some((role,index)=>role.id!==roleSession.roles[index].id)){
        await fail("La lista de roles editables cambió desde que se creó la plantilla. No se aplicó ningún cambio; genera otra con /role-template.");
        clearRoleTemplateSession(roleKey,roleSession,true);
        return true;
      }
      const applied=[];
      try{
        for(const change of changes){
          await change.role.setName(change.newName,"Aplicar plantilla temporal de Bixie");
          applied.push(change);
        }
      }catch(error){
        for(const change of applied.reverse())await change.role.setName(change.oldName,"Revertir plantilla incompleta de Bixie").catch(()=>{});
        throw error;
      }
      clearRoleTemplateSession(roleKey,roleSession,true);
      await message.delete().catch(()=>{});
      await message.channel.send("Plantilla aplicada. Roles renombrados: **"+changes.length+"**. Los permisos, miembros asignados, IDs y posiciones se conservaron.").catch(()=>{});
      return true;
    }
  }
  const settings = cfg(message.guild.id);
  if (settings.counting?.channelId !== message.channel.id) return false;
  const value = calc(message.content);
  const expected = Number(settings.counting.next) || 1;
  if (value !== null && Math.abs(value - expected) < 1e-9 && settings.counting.lastUserId !== message.author.id) {
    settings.counting.next++;
    settings.counting.lastUserId = message.author.id;
    await message.react("✅").catch(() => {});
    await save();
  } else {
    await message.react("❌").catch(() => {});
    await message.reply("Ese no era el número correcto. Sigue siendo " + expected + ".").catch(() => {});
  }
  return false;
}
export async function handleServerToolsMemberAdd(member){refresh(member.guild).catch(()=>{});let communityWelcome=false;try{const community=(isDatabaseReady()?await getStoredJson("community-config.json",null):null)??loadLocal();communityWelcome=Boolean(community.guildEvents?.[member.guild.id]?.welcomeChannelId || ["private","both"].includes(community.guildEvents?.[member.guild.id]?.welcomeMode));}catch{}if(communityWelcome)return;const w=cfg(member.guild.id).automessages.welcome;if(!w)return;const ch=await member.guild.channels.fetch(w.channelId).catch(()=>null);if(!ch?.isTextBased())return;const rep=s=>String(s||"").replaceAll("{user}","<@"+member.id+">").replaceAll("{username}",member.user.username).replaceAll("{server}",member.guild.name).replaceAll("{members}",String(member.guild.memberCount));const payload={content:rep(w.message),allowedMentions:{users:[member.id]}};if(w.title||w.description||w.image){const e=new EmbedBuilder().setColor(/^[0-9a-f]{6}$/i.test(w.color)?parseInt(w.color,16):0xE8A8D8);if(w.title)e.setTitle(rep(w.title));e.setDescription(rep(w.description||w.message));if(w.image)e.setImage(w.image);payload.embeds=[e];}await ch.send(payload).catch(()=>{});}
export async function handleServerToolsMemberRemove(member){await refresh(member.guild).catch(()=>{});}
export async function handleServerToolsBanChange(guild){await refresh(guild).catch(()=>{});}
export async function handleServerToolsMemberUpdate(oldMember,newMember){await refresh(newMember.guild).catch(()=>{});}
export function stopServerTools(){if(globalThis.__mollyCounters){clearInterval(globalThis.__mollyCounters);globalThis.__mollyCounters=null;}}
export function startServerTools(client){stopServerTools();globalThis.__mollyCounters=setInterval(async()=>{for(const g of client.guilds.cache.values())await refresh(g).catch(()=>{});},900000);for(const g of client.guilds.cache.values())refresh(g).catch(()=>{});}
