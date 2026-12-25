import { BIXIE_COLORS, buildBixieEmbed } from "./bixiePresentation.js";
// ─────────────────────────────────────────────────────────────
// MÓDULO · Herramientas generales y comandos de utilidad.
// ─────────────────────────────────────────────────────────────
import fs from "node:fs";
import path from "node:path";
import { randomBytes, createHash } from "node:crypto";
import { isIP } from "node:net";
import { lookup } from "node:dns/promises";
import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, ChannelSelectMenuBuilder, StringSelectMenuBuilder } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { collectDashboardFields } from "./dashboardInput.js";
import { toDiscordEmojiImageData } from "./emojiImageData.js";
import { getBixieSystemEmoji } from "./emojiLibrary.js";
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
  // Attempt both durable stores even when the primary database temporarily fails.
  // The caller still receives the database error, but the local recovery snapshot
  // is no longer skipped by an early rejection.
  let databaseError=null,localError=null;
  if(isDatabaseReady()){
    try{await setStoredJson("server-tools-config.json",data);}
    catch(error){databaseError=error;}
  }
  try{
    const t=FILE+".tmp";
    fs.writeFileSync(t,JSON.stringify(data,null,2));
    fs.renameSync(t,FILE);
  }catch(error){localError=error;}
  if(databaseError||localError){
    const error=new Error(
      databaseError
        ? "No se pudo guardar server-tools-config.json en PostgreSQL"+(localError? " ni en la copia local.": "; la copia local sí se actualizó.")
        : "No se pudo actualizar la copia local de server-tools-config.json."
    );
    error.code="BIXIE_SERVER_TOOLS_SAVE_FAILED";
    if(databaseError)error.cause=databaseError;
    if(localError)error.localCause=localError;
    throw error;
  }
}
function cfg(id){data.guilds||={};data.guilds[id]||={automod:{enabled:false,spam:true,links:false,invites:true,caps:false,mentions:true,timeoutMinutes:10,badWords:[]},counters:[],counting:null,automessages:{}};const c=data.guilds[id];c.automod||={enabled:false,spam:true,links:false,invites:true,caps:false,mentions:true,timeoutMinutes:10};c.counters||=[];c.automessages||={};return c;}
const admin=m=>Boolean(m?.permissions?.has?.(PermissionFlagsBits.Administrator)||m?.permissions?.has?.(PermissionFlagsBits.ManageGuild)||m?.permissions?.has?.(PermissionFlagsBits.ManageMessages)||m?.permissions?.has?.(PermissionFlagsBits.ModerateMembers));
const em=(t,d)=>buildBixieEmbed({title:"{emoji:tools} "+t,description:d,color:BIXIE_COLORS.brand,category:"tools",footer:"Bixie · Herramientas"});
export const MAX_EMOJI_TEMPLATE_ITEMS = 250;
export const MAX_EMOJI_TEMPLATE_MESSAGE_LENGTH = 2000;
const pendingChannelTemplates = new Map();
function channelTemplateKey(guildId, channelId, userId){return guildId+":"+channelId+":"+userId;}
export async function deleteEmojiTemplateMessages(messages=[]){
 const unique=new Map();
 for(const message of messages||[]){
  if(message?.delete){const id=String(message.id||unique.size);if(!unique.has(id))unique.set(id,message);}
 }
 const entries=[...unique.entries()];
 const settled=await Promise.allSettled(entries.map(([,message])=>message.delete()));
 const failed=[];
 let deleted=0;
 for(let index=0;index<settled.length;index++){
  const result=settled[index];
  if(result.status==="fulfilled")deleted++;
  else failed.push({id:entries[index][0],error:result.reason});
 }
 return {deleted,failed};
}
async function resetTemplateInput(session,extraMessages=[]){
 const submitted=[...(session?.inputMessages||[]),...(extraMessages||[])];
 session.inputMessages=[];
 session.inputChunks=[];
 const result=await deleteEmojiTemplateMessages(submitted);
 if(result.failed.length)console.warn("[BIXIE][EMOJI] No se pudieron borrar todos los mensajes de entrada:",result.failed.map(item=>({id:item.id,code:item.error?.code,message:item.error?.message})));
 return result;
}
function clearChannelTemplateSession(key, session, deleteMessages=false){
 if(pendingChannelTemplates.get(key)!==session)return;
 pendingChannelTemplates.delete(key);
 if(deleteMessages)for(const msg of [...(session.messages||[]),...(session.inputMessages||[])])msg.delete().catch(()=>{});
 session.inputMessages=[];session.inputChunks=[];
}
const pendingRoleTemplates = new Map();
function roleTemplateKey(guildId, channelId, userId){return channelTemplateKey(guildId,channelId,userId);}
function clearRoleTemplateSession(key, session, deleteMessages=false){
 if(pendingRoleTemplates.get(key)!==session)return;
 pendingRoleTemplates.delete(key);
 if(deleteMessages)for(const msg of [...(session.messages||[]),...(session.inputMessages||[])])msg.delete().catch(()=>{});
 session.inputMessages=[];session.inputChunks=[];
}
const pendingEmojiTemplates = new Map();
const pendingEmojiRemovals = new Map();
function emojiTemplateKey(guildId,channelId,userId){return channelTemplateKey(guildId,channelId,userId);}
async function clearEmojiTemplateSession(key,session,deleteMessages=false,extraMessages=[]){
 if(pendingEmojiTemplates.get(key)!==session)return {deleted:0,failed:[]};
 pendingEmojiTemplates.delete(key);
 const targets=[...(session.messages||[]),...(session.inputMessages||[]),...(extraMessages||[])];
 session.inputMessages=[];session.inputChunks=[];
 if(!deleteMessages)return {deleted:0,failed:[]};
 const result=await deleteEmojiTemplateMessages(targets);
 if(result.failed.length)console.warn("[BIXIE][EMOJI] No se pudieron borrar todos los mensajes de la sesión:",result.failed.map(item=>({id:item.id,code:item.error?.code,message:item.error?.message})));
 return result;
}
async function clearOtherTemplateSessions(key, keepMap){
 if(keepMap!==pendingChannelTemplates){const old=pendingChannelTemplates.get(key);if(old)clearChannelTemplateSession(key,old,true);}
 if(keepMap!==pendingRoleTemplates){const old=pendingRoleTemplates.get(key);if(old)clearRoleTemplateSession(key,old,true);}
 if(keepMap!==pendingEmojiTemplates){const old=pendingEmojiTemplates.get(key);if(old)await clearEmojiTemplateSession(key,old,true);}
}
function splitTemplateLines(lines,maxLength=1550){
 const chunks=[];let current=[],length=0;
 for(const line of lines){
  const next=String(line).length+1;
  if(current.length&&length+next>maxLength){chunks.push(current);current=[];length=0;}
  current.push(String(line));length+=next;
 }
 if(current.length)chunks.push(current);
 return chunks;
}
async function sendTextInChunks(channel,text,maxLength=1800){
 const chunks=[];let current="";
 for(const line of String(text||"").split("\n")){
  if(line.length>maxLength){
   if(current){chunks.push(current);current="";}
   for(let offset=0;offset<line.length;offset+=maxLength)chunks.push(line.slice(offset,offset+maxLength));
   continue;
  }
  const next=(current?"\n":"")+line;
  if(current&&current.length+next.length>maxLength){chunks.push(current);current=line;}
  else current+=next;
 }
 if(current)chunks.push(current);
 const sent=[];
 for(const chunk of chunks)sent.push(await channel.send(chunk).catch(()=>null));
 return sent.filter(Boolean);
}
function emojiActionMenu(guildId,userId){
 return [new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
  .setCustomId("molly_emoji_mode:"+guildId+":"+userId)
  .setPlaceholder("¿Qué quieres hacer con los emojis?")
  .addOptions(
   {label:"Agregar emojis",value:"add",description:"Prepara una plantilla para crear uno o varios emojis"},
   {label:"Editar emojis existentes",value:"edit",description:"Cambia nombres o reemplaza imágenes usando sus IDs"},
   {label:"Eliminar emojis",value:"delete",description:"Elimina por nombre o todos los emojis del servidor"}
  ))];
}
function emojiRemovalModal(guildId,userId){
 const selection=new TextInputBuilder()
  .setCustomId("selection")
  .setLabel("Nombres o TODOS (separados por comas)")
  .setPlaceholder("wave, fox o TODOS")
  .setStyle(TextInputStyle.Paragraph)
  .setRequired(true)
  .setMaxLength(1000);
 return new ModalBuilder()
  .setCustomId("bixie_emoji_delete_modal:"+guildId+":"+userId)
  .setTitle("Eliminar emojis")
  .addComponents(new ActionRowBuilder().addComponents(selection));
}async function publishEmojiEditTemplate(guild,channel,user){
 if(!guild||!channel?.isTextBased?.())throw new Error("Usa /emoji dentro de un canal de texto de un servidor.");
 await assertEmojiPermissions(guild,user,channel);
 const emojis=await guild.emojis.fetch().catch(()=>null);
 if(!emojis)throw new Error("No pude consultar los emojis de este servidor.");
 if(!emojis.size)throw new Error("Este servidor todavía no tiene emojis para editar. Elige Agregar emojis.");
 const ordered=[...emojis.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name),"es")||a.id.localeCompare(b.id));
 const key=emojiTemplateKey(guild.id,channel.id,user.id);
 const previous=pendingEmojiTemplates.get(key);
 if(previous)await clearEmojiTemplateSession(key,previous,true);
 await clearOtherTemplateSessions(key,pendingEmojiTemplates);
 const messages=[];
 const catalogLines=ordered.map(item=>"EXISTENTE|"+item.name+"|"+item.id+"|"+item.url);
 const chunks=splitTemplateLines(catalogLines,1550);
 for(let index=0;index<chunks.length;index++){
  const part=await channel.send("**Emojis actuales · "+(index+1)+"/"+chunks.length+"**\n```text\n"+chunks[index].join("\n")+"\n```");
  messages.push(part);
 }
 const sample=ordered[0];
 const body=[
  "# Una línea por emoji que quieras editar.",
  "# EMOJI|ID|NOMBRE_FINAL|URL_NUEVA",
  "# Usa - en URL_NUEVA para conservar la imagen; pega una URL CDN para reemplazarla.",
  "EMOJI|"+sample.id+"|"+sample.name+"|-"
 ].join("\n");
 const availability=getEmojiSlotAvailability(guild,emojis);
 const guide=await channel.send(
  "**Bixie · Editor de emojis**\n"+
  "Encontré **"+ordered.length+"** emojis. El catálogo está dividido en partes para que puedas copiarlo todo.\n"+
  "Puedes cambiar nombres y reemplazar imágenes de **hasta "+MAX_EMOJI_TEMPLATE_ITEMS+" emojis por lote**. Pega tus líneas en uno o varios mensajes normales, sin responder a esta publicación. Cuando termines, escribe **finalizar**; escribe **cancelar** para salir.\n"+
  "Inventario de Discord: "+formatEmojiSlotAvailability(availability)+". Cada categoría tiene su propio límite; al reemplazar sin cupo, Bixie libera un espacio del mismo tipo y conserva una copia para restaurarlo si falla el reemplazo.\n"+
  "```text\n"+body+"\n```"
 );
 messages.push(guide);
 const session={guildId:guild.id,channelId:channel.id,userId:user.id,messages,mode:"edit",inputMessages:[],inputChunks:[]};
 pendingEmojiTemplates.set(key,session);
 return {message:guide,count:ordered.length,availability};
}

const channelTemplateCommand = new SlashCommandBuilder()
 .setName("channel-template")
 .setDescription("Abre una edición por lotes sin caducidad para renombrar canales de una categoría.")
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
 .addStringOption(option=>option.setName("category_id").setDescription("ID de la categoría que quieres editar.").setRequired(true));
const roleTemplateCommand = new SlashCommandBuilder()
 .setName("role-template")
 .setDescription("Abre una edición por lotes sin caducidad para cambiar nombres de roles.")
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles);

const emojiCommand = new SlashCommandBuilder()
 .setName("emoji")
 .setDescription("Abre el gestor para agregar, editar o eliminar emojis del servidor.")
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuildExpressions)
 .addStringOption(o=>o.setName("value").setDescription("Nombre de un emoji existente o enlace CDN/proxy de Discord.").setMaxLength(1000).setRequired(false))
 .addStringOption(o=>o.setName("name").setDescription("Nombre que tendrá el emoji nuevo (2–32 caracteres).").setMaxLength(32).setRequired(false));

const EMOJI_HELP_EMBED = () => em("Bixie · Gestor de emojis",
 "Elige **Agregar emojis** para preparar una lista de nuevos emojis, **Editar emojis existentes** para cambiar nombres o imágenes por ID, o **Eliminar emojis** para retirar varios por nombre o todos los eliminables del servidor. La eliminación solicita confirmación y omite los emojis administrados por integraciones. Los enlaces deben pertenecer al CDN/proxy de Discord; se aceptan PNG, JPEG, GIF, WebP y AVIF de menos de 256 KB. Si el servidor está lleno, Bixie respalda y elimina el anterior para crear un reemplazo del mismo tipo, y lo restaura desde la copia si la creación falla.");

export const MAX_EMOJI_BYTES = 256 * 1024;
export function getEmojiSlotLimits(guild){
 const tier=Math.max(0,Math.min(3,Number(guild?.premiumTier)||0));
 const limit=[50,100,150,250][tier];
 // Discord mantiene cupos independientes para emojis normales y animados.
 return {static:limit,animated:limit,total:limit*2};
}
export function getEmojiSlotCounts(guild,inventory=null){
 const source=inventory||guild?.emojis?.cache;
 const emojis=[...(source?.values?.()||[])];
 return {static:emojis.filter(item=>!item.animated).length,animated:emojis.filter(item=>Boolean(item.animated)).length,total:emojis.length};
}
export function getEmojiSlotAvailability(guild,inventory=null){
 const limits=getEmojiSlotLimits(guild),counts=getEmojiSlotCounts(guild,inventory);
 const remainingStatic=Math.max(0,limits.static-counts.static);
 const remainingAnimated=Math.max(0,limits.animated-counts.animated);
 return {limits,counts,remaining:{static:remainingStatic,animated:remainingAnimated,total:remainingStatic+remainingAnimated}};
}
export function formatEmojiSlotAvailability(availability){
 const limits=availability?.limits||{static:50,animated:50,total:100};
 const counts=availability?.counts||{static:0,animated:0,total:0};
 const remaining=availability?.remaining||{static:0,animated:0,total:0};
 return "Normales: **"+counts.static+"/"+limits.static+"** usados ("+remaining.static+" libres) · "+
  "Animados: **"+counts.animated+"/"+limits.animated+"** usados ("+remaining.animated+" libres) · "+
  "Total: **"+counts.total+"/"+limits.total+"** usados ("+remaining.total+" libres)";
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
async function assertEmojiPermissions(guild,user,channel=null){
 const actor=await guild.members.fetch(user.id).catch(()=>null);
 const bot=guild.members.me||await guild.members.fetchMe().catch(()=>null);
 if(!actor?.permissions.has(PermissionFlagsBits.ManageGuildExpressions))throw new Error("Necesitas el permiso Gestionar expresiones para crear o editar emojis.");
 if(!bot?.permissions.has(PermissionFlagsBits.ManageGuildExpressions))throw new Error("Bixie necesita el permiso Gestionar expresiones para crear o editar emojis.");
 if(channel&&!bot.permissionsIn(channel)?.has(PermissionFlagsBits.ManageMessages))throw new Error("Para limpiar automáticamente las plantillas y los mensajes enviados al terminar, Bixie también necesita el permiso **Gestionar mensajes** en este canal.");
 return {actor,bot};
}
async function publishEmojiTemplate(guild,channel,user){
 if(!guild||!channel?.isTextBased?.())throw new Error("Usa /emoji dentro de un canal de texto de un servidor.");
 await assertEmojiPermissions(guild,user,channel);
 const inventory=await guild.emojis.fetch().catch(()=>null);
 if(!inventory)throw new Error("No pude actualizar el inventario de emojis de Discord.");
 const availability=getEmojiSlotAvailability(guild,inventory);
 if(!availability.remaining.static&&!availability.remaining.animated)throw new Error("El servidor no tiene cupos disponibles. "+formatEmojiSlotAvailability(availability)+".");
 const sample=[...inventory.values()][0]||null;
 const sampleUrl=sample?"https://cdn.discordapp.com/emojis/"+sample.id+".webp?size=96"+(sample.animated?"&animated=true":""):"PEGA_UN_ENLACE_CDN_DE_DISCORD";
 const existingNames=new Set([...inventory.values()].map(item=>String(item.name||"").toLowerCase()));
 let sampleName="emoji_ejemplo",suffix=2;
 while(existingNames.has(sampleName.toLowerCase()))sampleName="emoji_ejemplo_"+suffix++;
 const sampleVisual=sample?sample.toString()+" · "+sample.name:getBixieSystemEmoji("tools", "✨")+" · "+sampleName;
 const body=["# Ejemplo visual: "+sampleVisual,"# URL: EMOJI|URL_CDN_DE_DISCORD|nombre","# Archivo adjunto: EMOJI|nombre (adjunta los archivos en el mismo orden)","EMOJI|"+sampleUrl+"|"+sampleName].join("\n");
 const key=emojiTemplateKey(guild.id,channel.id,user.id);
 const previous=pendingEmojiTemplates.get(key);
 if(previous)await clearEmojiTemplateSession(key,previous,true);
 await clearOtherTemplateSessions(key,pendingEmojiTemplates);
 const template=await channel.send(
  "**Bixie · Creador de emojis**\n"+
  "Inventario de Discord: "+formatEmojiSlotAvailability(availability)+". Los cupos de normales y animados son independientes.\n"+
  "Puedes crear varios emojis en una sola solicitud, con enlaces CDN o adjuntando imágenes. Para cada archivo adjunto escribe una línea **EMOJI|nombre** y adjunta los archivos en ese mismo mensaje y en el mismo orden. Para enlaces usa **EMOJI|URL_CDN|nombre**.\n"+
  "Envía todas las líneas en un único mensaje normal, sin responder a esta publicación. Bixie lo procesará automáticamente al recibirlo; no envíes varios mensajes ni escribas finalizar. Discord permite hasta 2000 caracteres por mensaje (normalmente caben unos 20-21 enlaces, según su longitud). Para cancelar, escribe **cancelar**. Cada emoji debe tener un nombre de 2 a 32 caracteres y pesar menos de 256 KB.\n"+
  "```text\n"+body+"\n```"
 );
 const session={guildId:guild.id,channelId:channel.id,userId:user.id,messages:[template],mode:"add",inputMessages:[],inputChunks:[]};
 pendingEmojiTemplates.set(key,session);
 return {message:template,availability};
}

export function parseEmojiRemovalNames(value) {
 const unique=[...new Set(String(value||"").split(/[\s,;|]+/).map(item=>item.trim()).filter(Boolean).map(item=>{
  const mention=item.match(/^<a?:([a-z0-9_]{2,32}):\d{17,20}>$/i);
  const name=mention?.[1]||item.replace(/^:|:$/g,"");
  if(!/^[a-z0-9_]{2,32}$/i.test(name))throw new Error("Cada nombre debe tener entre 2 y 32 caracteres y usar letras, números o guion bajo.");
  return name.toLowerCase();
 }))];
 if(!unique.length)throw new Error("Indica uno o varios nombres separados por comas, o usa la opción de eliminar todos.");
 if(unique.length>100)throw new Error("Puedes solicitar hasta 100 nombres por operación.");
 return unique;
}
export function resolveEmojiRemovalSelection(emojis,names=[],removeAll=false) {
 const inventory=[...(emojis?.values?.()||[])];
 if(removeAll)return {targets:inventory.filter(emoji=>!emoji.managed),missing:[],managed:inventory.filter(emoji=>emoji.managed),total:inventory.length};
 const byName=new Map(inventory.map(emoji=>[String(emoji.name||"").toLowerCase(),emoji]));
 const targets=[],missing=[],managed=[];
 for(const name of [...new Set((names||[]).map(item=>String(item||"").toLowerCase()))]){
  const emoji=byName.get(name);
  if(!emoji){missing.push(name);continue;}
  if(emoji.managed){managed.push(name);continue;}
  targets.push(emoji);
 }
 return {targets,missing,managed,total:inventory.length};
}
async function requestEmojiRemoval({guild,user,names,removeAll,reply,ephemeral=true}) {
 if(!guild)throw new Error("Usa este comando dentro de un servidor.");
 const actor=await guild.members.fetch(user.id).catch(()=>null);
 const bot=guild.members.me||await guild.members.fetchMe().catch(()=>null);
 if(!actor?.permissions.has(PermissionFlagsBits.ManageGuildExpressions))throw new Error("Necesitas el permiso **Gestionar expresiones** para eliminar emojis.");
 if(!bot?.permissions.has(PermissionFlagsBits.ManageGuildExpressions))throw new Error("Bixie necesita el permiso **Gestionar expresiones** para eliminar emojis.");
 const inventory=await guild.emojis.fetch().catch(()=>null);
 if(!inventory)throw new Error("No pude consultar los emojis actuales de este servidor.");
 const selection=resolveEmojiRemovalSelection(inventory,removeAll?[]:parseEmojiRemovalNames(names),removeAll);
 if(!selection.targets.length){
  const details=[];
  if(selection.missing.length)details.push("No encontrados: "+selection.missing.join(", "));
  if(selection.managed.length)details.push("Administrados por integraciones (no eliminables): "+selection.managed.join(", "));
  if(!details.length)details.push("No hay emojis propios del servidor que Bixie pueda eliminar.");
  const payload={content:details.join("\n")};
  await reply(ephemeral?{...payload,ephemeral:true}:payload);return true;
 }
 for(const [key,pending] of pendingEmojiRemovals)if(pending.expiresAt<=Date.now())pendingEmojiRemovals.delete(key);
 while(pendingEmojiRemovals.size>=100)pendingEmojiRemovals.delete(pendingEmojiRemovals.keys().next().value);
 const token=randomBytes(8).toString("hex");
 pendingEmojiRemovals.set(token,{guildId:guild.id,userId:user.id,emojiIds:selection.targets.map(e=>e.id),expiresAt:Date.now()+300000});
 const preview=selection.targets.slice(0,20).map(e=>e.name).join(", ");
 const extra=selection.targets.length>20?" y "+(selection.targets.length-20)+" más":"";
 const notes=[];
 if(selection.missing.length)notes.push("No encontrados: "+selection.missing.join(", "));
 if(selection.managed.length)notes.push("Omitidos por estar administrados por una integración: "+selection.managed.join(", "));
 const row=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("bixie_emoji_delete:confirm:"+token).setLabel("Confirmar eliminación").setStyle(ButtonStyle.Danger),
  new ButtonBuilder().setCustomId("bixie_emoji_delete:cancel:"+token).setLabel("Cancelar").setStyle(ButtonStyle.Secondary)
 );
 const content=(removeAll?"Vas a eliminar todos los emojis eliminables de este servidor.":"Confirma la eliminación de los emojis seleccionados.")+
  "\nCantidad: **"+selection.targets.length+"**"+(preview?"\n"+preview+extra:"")+
  (notes.length?"\n\n"+notes.join("\n"):"")+"\n\nEsta acción no se puede deshacer. La confirmación vence en 5 minutos.";
 const payload={content,components:[row]};
 await reply(ephemeral?{...payload,ephemeral:true}:payload);return true;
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
 const pending=[...(items||[])],ordered=[];
 let freeStatic=Math.max(0,Number(remaining?.static)||0);
 let freeAnimated=Math.max(0,Number(remaining?.animated)||0);
 for(const item of pending){
  const targetAnimated=Boolean(item?.file?.animated);
  const free=targetAnimated?freeAnimated:freeStatic;
  let deleteFirst=false;
  if(free>0){if(targetAnimated)freeAnimated--;else freeStatic--;}
  else if(Boolean(item?.emoji?.animated)===targetAnimated){deleteFirst=true;}
  else return null;
  ordered.push({...item,deleteFirst});
 }
 return {ordered,remaining:{static:freeStatic,animated:freeAnimated,total:freeStatic+freeAnimated}};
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
 if(!entries.length||entries.length>MAX_EMOJI_TEMPLATE_ITEMS)throw new Error("La plantilla debe contener entre 1 y "+MAX_EMOJI_TEMPLATE_ITEMS+" emojis para editar.");
 if(new Set(entries.map(item=>item.id)).size!==entries.length)throw new Error("No repitas el ID de un emoji en el mismo lote.");
 if(new Set(entries.map(item=>item.name.toLowerCase())).size!==entries.length)throw new Error("Los nombres finales no pueden repetirse dentro del lote.");
 return entries;
}

export function parseEmojiCreateTemplate(content, attachmentCount=0) {
 const source=String(content||"");
 if(Array.from(source).length>MAX_EMOJI_TEMPLATE_MESSAGE_LENGTH)throw new Error("La plantilla debe caber en un único mensaje de Discord (máximo 2000 caracteres). Reduce la cantidad de emojis y vuelve a enviarla.");
 const lines=source.split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&!line.startsWith("#")&&!/^\x60{3}/.test(line));
 const entries=[];let attachmentIndex=0;
 for(const line of lines){
  const parts=line.split("|").map(part=>part.trim());
  if(parts[0]?.toUpperCase()!=="EMOJI"||![2,3].includes(parts.length))throw new Error("Usa EMOJI|URL_CDN|nombre o EMOJI|nombre si adjuntas una imagen.");
  const usesAttachment=parts.length===2;
  const rawName=usesAttachment?parts[1]:parts[2];
  if(!rawName||rawName.length<2||rawName.length>32)throw new Error("Cada emoji necesita un nombre de entre 2 y 32 caracteres.");
  const name=rawName.normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^a-z0-9_]/gi,"_").replace(/_+/g,"_").replace(/^_+|_+$/g,"");
  if(name.length<2||name.length>32)throw new Error("El nombre del emoji debe conservar entre 2 y 32 caracteres válidos después de normalizarlo.");
  if(usesAttachment)entries.push({name,attachmentIndex:attachmentIndex++});
  else{
   const url=parts[1];
   if(!url)throw new Error("Cada emoji necesita una URL CDN o una imagen adjunta.");
   entries.push({name,url,attachmentIndex:null});
  }
 }
 if(!entries.length||entries.length>MAX_EMOJI_TEMPLATE_ITEMS)throw new Error("La plantilla debe contener entre 1 y "+MAX_EMOJI_TEMPLATE_ITEMS+" emojis.");
 if(entries.filter(item=>item.attachmentIndex!==null).length!==Number(attachmentCount||0))throw new Error("Adjunta exactamente una imagen por cada línea EMOJI|nombre; el orden de los archivos debe coincidir con las líneas.");
 if(new Set(entries.map(item=>item.name.toLowerCase())).size!==entries.length)throw new Error("Los nombres no pueden repetirse dentro del mismo lote.");
 return entries;
}

export function cleanEmojiName(value,fallback="bixie_emoji"){
 const cleaned=String(value||"").normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^a-z0-9_]/gi,"_").replace(/_+/g,"_").replace(/^_+|_+$/g,"").slice(0,32);
 if(cleaned.length>=2)return cleaned;
 const safe=String(fallback||"bixie_emoji").replace(/[^a-z0-9_]/gi,"_").replace(/_+/g,"_").slice(0,32);
 return safe.length>=2?safe:"bixie_emoji";
}
export async function renameGuildEmoji(emoji,name,reason="Renombrar emoji desde el gestor de Bixie"){
 if(!emoji||typeof emoji.setName!=="function")throw new TypeError("El emoji no permite actualizar su nombre.");
 const updated=await emoji.setName(String(name),reason);
 if(!updated||String(updated.name)!==String(name))throw new Error("Discord no confirmó el nuevo nombre del emoji.");
 return updated;
}
function privateEmojiAddress(address){
 const value=String(address||"").toLowerCase().split("%")[0],family=isIP(value);
 if(family===4){const [a,b,c]=value.split(".").map(Number);return a===0||a===10||a===127||a>=224||(a===100&&b>=64&&b<=127)||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&(b===168||(b===0&&c===0)))||(a===198&&(b===18||b===19||b===51))||(a===203&&b===0&&c===113);}
 if(family===6)return value==="::"||value==="::1"||value.startsWith("fc")||value.startsWith("fd")||/^fe[89ab]/.test(value)||value.startsWith("ff")||value.startsWith("::ffff:");
 return true;
}
const emojiCdnDnsCache=new Map();
const EMOJI_CDN_DNS_CACHE_TTL_MS=60_000;
async function safeDiscordEmojiUrl(url){
 const host=String(url?.hostname||"").toLowerCase();
 if(url?.protocol!=="https:"||host!=="cdn.discordapp.com"||url.username||url.password||isIP(host))return false;
 let cached=emojiCdnDnsCache.get(host);
 if(!cached||cached.expiresAt<=Date.now()){
  const entry={expiresAt:Date.now()+EMOJI_CDN_DNS_CACHE_TTL_MS,promise:null};
  entry.promise=lookup(host,{all:true,verbatim:true});
  emojiCdnDnsCache.set(host,entry);
  cached=entry;
 }
 try{
  const addresses=await cached.promise;
  const safe=addresses.length>0&&addresses.every(item=>!privateEmojiAddress(item.address));
  if(!safe&&emojiCdnDnsCache.get(host)===cached)emojiCdnDnsCache.delete(host);
  return safe;
 }catch{
  if(emojiCdnDnsCache.get(host)===cached)emojiCdnDnsCache.delete(host);
  return false;
 }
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
async function fetchUploadedEmojiFile(attachment){
 const url=new URL(String(attachment?.url||""));
 if(url.protocol!=="https:"||url.hostname.toLowerCase()!=="cdn.discordapp.com"||!url.pathname.startsWith("/attachments/")||url.username||url.password){
  throw new Error("Los archivos adjuntos deben proceder del CDN HTTPS oficial de Discord.");
 }
 if(Number(attachment.size||0)>=MAX_EMOJI_BYTES)throw new Error("Cada emoji debe pesar menos de 256 KB.");
 const response=await fetch(url.href,{redirect:"error",signal:AbortSignal.timeout(10000),headers:{"user-agent":"Bixie-Emoji-Importer/1.0"}});
 if(!response.ok)throw new Error("No pude descargar el archivo adjunto de Discord (HTTP "+response.status+").");
 if(Number(response.headers.get("content-length")||0)>=MAX_EMOJI_BYTES)throw new Error("Cada emoji debe pesar menos de 256 KB.");
 if(!response.body)throw new Error("No pude leer uno de los archivos adjuntos.");
 const reader=response.body.getReader(),chunks=[];let total=0;
 try{
  while(true){
   const {done,value}=await reader.read();if(done)break;
   total+=value.byteLength;
   if(total>=MAX_EMOJI_BYTES){await reader.cancel().catch(()=>{});throw new Error("Cada emoji debe pesar menos de 256 KB.");}
   chunks.push(Buffer.from(value));
  }
 }finally{reader.releaseLock?.();}
 const bytes=Buffer.concat(chunks,total),format=detectEmojiFormat(bytes);
 if(!format)throw new Error("Uno de los archivos adjuntos no es PNG, JPEG, GIF, WebP o AVIF válido.");
 return {bytes,format,animated:isAnimatedEmojiFile(format,bytes,url.href),url:url.href};
}

// Valida cada recurso de forma independiente: un recurso inválido no cancela
// toda la importación ni bloquea la creación de los demás emojis válidos.
export function orderEmojiCreateEntries(entries=[]){
 return [...(entries||[])].sort((left,right)=>Number(Boolean(left?.animated))-Number(Boolean(right?.animated)));
}

export async function prepareEmojiCreateEntries(entries,attachments=[],dependencies={}){
 const list=[...(entries||[])],fetchUrl=dependencies.fetchUrl||fetchEmojiFile,fetchAttachment=dependencies.fetchAttachment||fetchUploadedEmojiFile;
 const results=new Array(list.length);let nextIndex=0,completed=0;
 const batchStartedAt=Date.now();
 const concurrency=Math.max(1,Math.min(8,Math.floor(Number(dependencies.concurrency)||4)));
 const worker=async()=>{
  while(true){
   const index=nextIndex++;if(index>=list.length)return;
   const entry=list[index],startedAt=Date.now();
   try{
    const file=entry.attachmentIndex===null?await fetchUrl(entry.url):await fetchAttachment(attachments[entry.attachmentIndex]);
    results[index]={ok:true,item:{...file,name:entry.name},durationMs:Date.now()-startedAt};
   }catch(error){
    results[index]={ok:false,error:{name:entry?.name||"emoji",error:String(error?.message||error).slice(0,300)}};
   }
   completed++;
   if(typeof dependencies.onProgress==="function"){try{await dependencies.onProgress({completed,total:list.length,prepared:results.filter(item=>item?.ok).length,failed:results.filter(item=>item&&!item.ok).length});}catch{}}
  }
 };
 await Promise.all(Array.from({length:Math.min(concurrency,list.length)},()=>worker()));
 const summarize=animated=>{
  const durations=results.filter(item=>item?.ok&&Boolean(item.item?.animated)===animated).map(item=>item.durationMs);
  const totalMs=durations.reduce((sum,value)=>sum+value,0);
  return {count:durations.length,totalMs,averageMs:durations.length?Math.round(totalMs/durations.length):0,maxMs:durations.length?Math.max(...durations):0};
 };
 return {
  prepared:results.filter(item=>item?.ok).map(item=>item.item),
  failed:results.filter(item=>item&&!item.ok).map(item=>item.error),
  elapsedMs:Date.now()-batchStartedAt,
  timings:{normal:summarize(false),animated:summarize(true)}
 };
}

function emojiInventoryForGuild(guildId){
 const guildConfig=cfg(guildId);
 if(!guildConfig.emojiInventory||typeof guildConfig.emojiInventory!=="object"||Array.isArray(guildConfig.emojiInventory)){
  guildConfig.emojiInventory={version:1,records:{},pending:{},lastBatch:null};
 }
 const state=guildConfig.emojiInventory;
 state.version=1;
 if(!state.records||typeof state.records!=="object"||Array.isArray(state.records))state.records={};
 if(!state.pending||typeof state.pending!=="object"||Array.isArray(state.pending))state.pending={};
 return state;
}
export function emojiContentHash(bytes){
 return createHash("sha256").update(Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes||[])).digest("hex");
}
export function findAvailableEmojiName(rawName, inventory = null, reservedNames = []) {
 const base = cleanEmojiName(rawName || "emoji", "emoji");
 const used = new Set([
  ...[...(inventory?.values?.() || [])].map(item => String(item.name || "").toLowerCase()),
  ...[...(reservedNames || [])].map(item => String(item || "").toLowerCase())
 ]);
 if (!used.has(base.toLowerCase())) return base;
 for (let index = 2; index <= 9999; index++) {
  const suffix = "_" + index;
  const candidate = base.slice(0, 32 - suffix.length) + suffix;
  if (!used.has(candidate.toLowerCase())) return candidate;
 }
 throw new Error("No encontré un nombre disponible para este emoji.");
}
function emojiInventoryTag(emoji){
 return (emoji.animated?"<a:":"<:")+emoji.name+":"+emoji.id+">";
}
function saveEmojiInventoryRecord(guildId,item,emoji){
 const state=emojiInventoryForGuild(guildId),hash=String(item.contentHash||"");
 if(!/^[a-f0-9]{64}$/i.test(hash))throw new Error("No pude guardar el emoji: falta una huella de imagen válida.");
 state.records[hash]={
  contentHash:hash,emojiId:String(emoji.id),name:String(emoji.name),
  animated:Boolean(emoji.animated),emojiTag:emojiInventoryTag(emoji),
  imageUrl:item.url||state.records[hash]?.imageUrl||null,
  source:"bixie-emoji-manager",status:"active",
  createdAt:Number(state.records[hash]?.createdAt)||Date.now(),
  verifiedAt:Date.now()
 };
 delete state.pending[hash];
 return state.records[hash];
}
export function formatEmojiOperationError(error){
 const message=String(error?.message||error||"Error desconocido");
 const code=error?.rawError?.code??error?.discordCode??error?.code;
 const status=error?.status??error?.httpStatus;
 const details=[];
 if(code!==undefined&&code!==null)details.push("código "+code);
 if(status!==undefined&&status!==null)details.push("HTTP "+status);
 return details.length?message+" ("+details.join(", ")+")":message;
}
function isEmojiCapacityError(error){
 return Number(error?.rawError?.code??error?.discordCode??error?.code)===30008||/maximum number of emojis|emoji.*limit|expression.*limit|slot.*limit|capacity.*emoji/i.test(String(error?.message||""));
}
async function findExistingEmojiForContent(inventory,item,state,dependencies={}){
 const hash=String(item.contentHash||"");
 const saved=state.records[hash];
 if(saved?.emojiId){
  const found=inventory.get(String(saved.emojiId));
  if(found)return found;
  saved.status="missing";
  saved.missingAt=Date.now();
 }
 const possibleNames=[state.pending[hash]?.name,item.name].filter(Boolean).map(value=>String(value).toLowerCase());
 const candidate=[...inventory.values()].find(emoji=>possibleNames.includes(String(emoji.name||"").toLowerCase()));
 if(!candidate)return null;
 if(Boolean(candidate.animated)!==Boolean(item.animated)){
  const error=new Error("Ya existe un emoji con ese nombre, pero su tipo de animación no coincide.");
  error.code="BIXIE_EMOJI_NAME_CONFLICT";throw error;
 }
 let actual;
 try{
  const fetchUrl=dependencies.fetchUrl||fetchEmojiFile;
  actual=await fetchUrl(candidate.url);
 }
 catch(error){
  const wrapped=new Error("No pude verificar si el emoji con el nombre **"+candidate.name+"** es un duplicado; por seguridad no crearé otro. Detalle: "+(error.message||"error"));
  wrapped.code="BIXIE_EMOJI_VERIFY_FAILED";throw wrapped;
 }
 if(emojiContentHash(actual.bytes)!==hash){
  const error=new Error("El nombre **"+candidate.name+"** ya pertenece a otra imagen. Cambia el nombre antes de continuar.");
  error.code="BIXIE_EMOJI_NAME_CONFLICT";throw error;
 }
 return candidate;
}
async function waitForEmojiCreation(request,timeoutMs){
 let timer;
 const timeout=new Promise((resolve,reject)=>{
  timer=setTimeout(()=>{
   const error=new Error("Discord no confirmó la creación del emoji en "+timeoutMs+" ms. Bixie comprobará el inventario antes de volver a intentarlo.");
   error.code="BIXIE_EMOJI_CREATE_TIMEOUT";
   reject(error);
  },timeoutMs);
 });
 try{return await Promise.race([request,timeout]);}
 finally{clearTimeout(timer);}
}
export function isEmojiTransportFailure(error){
 const code=String(error?.rawError?.code??error?.discordCode??error?.code??"");
 const status=Number(error?.status??error?.httpStatus??error?.rawError?.status??0);
 const detail=[error?.name,error?.message,code].filter(Boolean).join(" ").toLowerCase();
 return status===429||status>=500||
  ["bixie_emoji_create_timeout","aborterror","timeouterror","timed out","timeout","aborted","econn","eai_again","enotfound","und_err","fetch failed","socket hang up","network error"].some(token=>detail.includes(token));
}
export async function createEmojiWithInventory(guild,item,reason,inventory=null,dependencies={}){
 const current=inventory||await guild.emojis.fetch();
 const state=emojiInventoryForGuild(guild.id);
 const hash=String(item.contentHash||emojiContentHash(item.bytes));
 item.contentHash=hash;
 const persist=typeof dependencies.save==="function"?dependencies.save:save;
 const logger=dependencies.log||console;
 const persistenceWarnings=[];
 const persistBestEffort=async phase=>{
  if(dependencies.persist===false)return true;
  try{await persist();return true;}
  catch(error){
   const detail=formatEmojiOperationError(error);
   persistenceWarnings.push(phase+": "+detail);
   try{logger.error?.("[BIXIE][EMOJI] "+phase+"; se continuará sin bloquear la operación de Discord.",{guildId:guild.id,name:item.name,error});}catch{}
   return false;
  }
 };
 const persistenceWarning=()=>persistenceWarnings.length?persistenceWarnings.join(" · "):null;
 const duplicate=await findExistingEmojiForContent(current,item,state,dependencies);
 if(duplicate){
  saveEmojiInventoryRecord(guild.id,item,duplicate);
  await persistBestEffort("No se pudo guardar el ID del emoji ya existente");
  return {emoji:duplicate,created:false,persistenceWarning:persistenceWarning()};
 }
 const emojiType=item.animated?"animated":"static";
 if(dependencies.capacityBlockedTypes?.has?.(emojiType)){
  const error=new Error("Discord ya indicó que no hay más cupos disponibles para emojis "+(item.animated?"animados":"normales")+". Bixie continuará con el otro tipo de emoji.");
  error.code="BIXIE_EMOJI_CAPACITY";
  throw error;
 }
 const availability=getEmojiSlotAvailability(guild,current);
 if((item.animated?availability.remaining.animated:availability.remaining.static)<=0){
  state.pending[hash]={
   contentHash:hash,name:item.name,animated:Boolean(item.animated),
   imageUrl:item.url||null,status:"waiting-for-slot",
   requestedAt:state.pending[hash]?.requestedAt||Date.now()
  };
  await persistBestEffort("No se pudo guardar el emoji pendiente por falta de cupo");
  const category=item.animated?"animados":"normales";
  const limit=item.animated?availability.limits.animated:availability.limits.static;
  const error=new Error("El servidor alcanzó su límite de **"+limit+"** emojis "+category+". Bixie guardó el progreso; cuando haya un cupo de ese tipo, continuará el lote.");
  error.code="BIXIE_EMOJI_CAPACITY";throw error;
 }
 state.pending[hash]={
  contentHash:hash,name:item.name,animated:Boolean(item.animated),
  imageUrl:item.url||null,status:"creating",
  requestedAt:state.pending[hash]?.requestedAt||Date.now(),
  lastAttemptAt:Date.now()
 };
 // Batch imports persist their entire pending queue before creating the first item.
 // Avoid another storage round-trip here; confirmed IDs are flushed in groups.
 let emoji;
 try{
  try{logger.info?.("[BIXIE][EMOJI] Solicitando creación a Discord.",{guildId:guild.id,name:item.name,animated:Boolean(item.animated),bytes:item.bytes?.length||0});}catch{}
  const creationStartedAt=Date.now();
  const createRequest=Promise.resolve().then(()=>guild.emojis.create({
   attachment:toDiscordEmojiImageData(item.bytes),name:item.name,reason:reason||"Creación de emoji desde el gestor de Bixie"
  }));
  // Let discord.js manage REST timeouts, retries and per-guild emoji rate limits.
  // A shorter local Promise.race can abandon a POST waiting in its rate-limit queue.
  if(dependencies.createTimeoutMs!==undefined&&dependencies.createTimeoutMs!==null&&Number.isFinite(Number(dependencies.createTimeoutMs))){
   const createTimeoutMs=Math.max(1,Math.min(120000,Number(dependencies.createTimeoutMs)));
   emoji=await waitForEmojiCreation(createRequest,createTimeoutMs);
  }else{
   emoji=await createRequest;
  }
  try{logger.info?.("[BIXIE][EMOJI] Discord confirmó la creación.",{guildId:guild.id,name:item.name,emojiId:emoji.id,animated:Boolean(emoji.animated),elapsedMs:Date.now()-creationStartedAt});}catch{}
 }catch(error){
  if(!isEmojiCapacityError(error)){
   try{logger.error?.("[BIXIE][EMOJI] La creación no se confirmó; verificando el inventario de Discord antes de marcar el emoji como pendiente.",{guildId:guild.id,name:item.name,timeout:error?.code==="BIXIE_EMOJI_CREATE_TIMEOUT",code:error?.rawError?.code??error?.code,status:error?.status??error?.httpStatus,message:error?.message});}catch{}
   const refreshed=await guild.emojis.fetch().catch(fetchError=>{
    try{logger.warn?.("[BIXIE][EMOJI] No pude refrescar el inventario después del intento de creación.",{guildId:guild.id,name:item.name,code:fetchError?.code,status:fetchError?.status,message:fetchError?.message});}catch{}
    return null;
   });
   if(refreshed){
    try{
     const recovered=await findExistingEmojiForContent(refreshed,item,state,dependencies);
     if(recovered){
      saveEmojiInventoryRecord(guild.id,item,recovered);
      current.set?.(recovered.id,recovered);
      guild.emojis.cache?.set?.(recovered.id,recovered);
      await persistBestEffort("No se pudo guardar el ID del emoji recuperado tras el tiempo de espera");
      try{logger.info?.("[BIXIE][EMOJI] Emoji recuperado del inventario tras una respuesta tardía de Discord.",{guildId:guild.id,name:item.name,emojiId:recovered.id});}catch{}
      return {emoji:recovered,created:false,recoveredAfterTimeout:true,persistenceWarning:persistenceWarning()};
     }
    }catch(reconcileError){
     error.reconciliationError=String(reconcileError?.message||reconcileError).slice(0,300);
    }
   }
  }
  const pending=state.pending[hash]||{contentHash:hash,name:item.name,animated:Boolean(item.animated),imageUrl:item.url||null};
  pending.status=isEmojiCapacityError(error)?"waiting-for-slot":error?.code==="BIXIE_EMOJI_CREATE_TIMEOUT"?"unconfirmed":"queued";
  pending.lastAttemptAt=Date.now();
  pending.lastError=(formatEmojiOperationError(error)+(error.reconciliationError?" · Revisión del inventario: "+error.reconciliationError:"")).slice(0,500);
  state.pending[hash]=pending;
  try{logger.error?.("[BIXIE][EMOJI] Discord rechazó o no confirmó la creación.",{guildId:guild.id,name:item.name,animated:Boolean(item.animated),bytes:item.bytes?.length||0,code:error?.rawError?.code??error?.code,status:error?.status??error?.httpStatus,message:error?.message,reconciliationError:error.reconciliationError});}catch{}
  await persistBestEffort("No se pudo guardar el error ni reencolar el emoji");
  if(isEmojiCapacityError(error)){
   error.discordCode=error?.rawError?.code??error?.code;
   error.code="BIXIE_EMOJI_CAPACITY";
  }
  throw error;
 }
 // Once Discord returns an emoji, report success even if persisting its ID
 // fails. The pending record remains in memory and name+image reconciliation
 // can recover the created emoji on the next inventory check.
 saveEmojiInventoryRecord(guild.id,item,emoji);
 current.set?.(emoji.id,emoji);
 guild.emojis.cache?.set?.(emoji.id,emoji);
 await persistBestEffort("No se pudo guardar el ID y la huella del emoji creado");
 return {emoji,created:true,persistenceWarning:persistenceWarning()};
}

export async function reconcileServerEmojiInventory(client){
 const result={guilds:0,verified:0,missing:0,recovered:0,failed:[]};
 for(const [guildId,guildConfig] of Object.entries(data.guilds||{})){
  if(!guildConfig?.emojiInventory)continue;
  const state=emojiInventoryForGuild(guildId);
  const guild=client.guilds.cache.get(guildId)||await client.guilds.fetch(guildId).catch(()=>null);
  if(!guild){result.failed.push(guildId+": Bixie no tiene acceso al servidor.");continue;}
  const inventory=await guild.emojis.fetch().catch(error=>{
   result.failed.push(guild.name+": no se pudo verificar el inventario: "+(error.message||error));return null;
  });
  if(!inventory)continue;
  result.guilds++;
  let changed=false;
  for(const record of Object.values(state.records)){
   const emoji=inventory.get(String(record?.emojiId||""));
   if(!emoji){
    if(record.status!=="missing"){record.status="missing";record.missingAt=Date.now();changed=true;result.missing++;}
    continue;
   }
   const next={name:emoji.name,animated:Boolean(emoji.animated),emojiTag:emojiInventoryTag(emoji),status:"active"};
   if(record.name!==next.name||Boolean(record.animated)!==next.animated||record.emojiTag!==next.emojiTag||record.status!=="active"){
    Object.assign(record,next);changed=true;
   }
   result.verified++;
  }
  for(const [hash,pending] of Object.entries(state.pending)){
   if(!pending?.name)continue;
   const candidate=inventory.find(item=>String(item.name||"").toLowerCase()===String(pending.name).toLowerCase());
   if(!candidate){
    if(pending.status==="creating"){pending.status="queued";pending.interruptedAt=Date.now();changed=true;}
    continue;
   }
   if(Boolean(candidate.animated)!==Boolean(pending.animated)){
    pending.status="conflict";pending.lastVerificationError="El nombre existe con un tipo de animación distinto.";changed=true;continue;
   }
   try{
    const asset=await fetchEmojiFile(candidate.url);
    if(emojiContentHash(asset.bytes)!==String(pending.contentHash||hash)){
     pending.status="conflict";pending.lastVerificationError="La imagen del emoji encontrado no coincide con la huella guardada.";changed=true;continue;
    }
    saveEmojiInventoryRecord(guildId,{contentHash:hash},candidate);
    result.recovered++;changed=true;
   }catch(error){
    pending.lastVerificationError=String(error?.message||error).slice(0,300);changed=true;
   }
  }
  // Reanudar automáticamente los recursos que quedaron en cola. El ID o la
  // huella se comprueban antes de crear, así un reinicio no duplica el emoji.
  for(const [hash,pending] of Object.entries({...state.pending})){
   if(!state.pending[hash]||pending?.status==="conflict"||pending?.status==="paused"||!pending?.imageUrl)continue;
   const slots=getEmojiSlotAvailability(guild,inventory).remaining;
   if((pending.animated?slots.animated:slots.static)<=0)continue;
   try{
    const sourceUrl=new URL(String(pending.imageUrl));
    const asset=sourceUrl.pathname.startsWith("/attachments/")
     ?await fetchUploadedEmojiFile({url:sourceUrl.href,size:0})
     :await fetchEmojiFile(sourceUrl.href);
    if(emojiContentHash(asset.bytes)!==String(pending.contentHash||hash)){
     pending.status="conflict";
     pending.lastVerificationError="El archivo de origen ya no coincide con la huella guardada.";
     changed=true;continue;
    }
    const resumed=await createEmojiWithInventory(guild,{
     ...asset,name:String(pending.name),contentHash:String(pending.contentHash||hash)
    },"Reanudar lote pendiente de Bixie",inventory);
    if(resumed.created)result.resumed=(result.resumed||0)+1;
    else result.recovered++;
    changed=true;
   }catch(error){
    if(error?.code==="BIXIE_EMOJI_CAPACITY")break;
    pending.status="queued";
    pending.lastError=String(error?.message||error).slice(0,300);
    changed=true;
   }
  }
  if(changed)await save();
 }
 console.info("[BIXIE][EMOJI] Inventario conciliado al iniciar:",JSON.stringify(result));
 return result;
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
  const existing=await guild.emojis.fetch().catch(()=>null);
  if(!existing)throw new Error("No pude consultar los emojis de este servidor.");
  const {bytes,format,animated}=await fetchEmojiFile(raw),canonical=normalizeDiscordEmojiUrl(raw);
  const id=canonical.pathname.match(/\/(\d+)\.[^.]+$/)?.[1]||"",suggested="emoji_"+(id.slice(-8)||"bixie");
  let emojiName=cleanEmojiName(name||suggested,suggested);
  const contentHash=emojiContentHash(bytes),inventoryState=emojiInventoryForGuild(guild.id);
  let duplicate=null;
  try {
   duplicate=await findExistingEmojiForContent(existing,{bytes,name:emojiName,animated,contentHash,url:canonical.href},inventoryState);
  } catch(error) {
   if(error?.code!=="BIXIE_EMOJI_NAME_CONFLICT")throw error;
   emojiName=findAvailableEmojiName(emojiName,existing);
  }
  if(duplicate){
   saveEmojiInventoryRecord(guild.id,{bytes,name:emojiName,animated,contentHash,url:canonical.href},duplicate);
   try{await save();}catch(error){console.warn("[BIXIE][EMOJI] No se pudo guardar la huella de un emoji preexistente:",formatEmojiOperationError(error));}
   await channel.send({content:duplicate.toString()});
   await respond({content:"Ese emoji ya estaba en el servidor; Bixie lo detectó y no creó un duplicado. Lo publiqué como **"+duplicate.name+"**."});
   return true;
  }
  const availability=getEmojiSlotAvailability(guild,existing);
  const remaining=animated?availability.remaining.animated:availability.remaining.static;
  if(remaining<=0)throw new Error("No quedan cupos para emojis "+(animated?"animados":"estáticos")+". Disponibles: "+availability.remaining.static+" estáticos y "+availability.remaining.animated+" animados.");
  const result=await createEmojiWithInventory(guild,{bytes,format,animated,contentHash,url:canonical.href,name:emojiName},
   "Creación de emoji solicitada por "+user.username,existing);
  const emoji=result.emoji;
  await channel.send({content:emoji.toString()});
  await respond({content:result.created
   ? "Emoji **"+emoji.name+"** creado y publicado en <#"+channel.id+"> ("+format.toUpperCase()+")."
   : "Ese emoji ya existía; Bixie lo detectó y no lo volvió a crear. Publicado en <#"+channel.id+"> ("+format.toUpperCase()+")."});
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

 if(i.isModalSubmit()&&i.customId?.startsWith("bixie_emoji_delete_modal:")){
  const [,guildId,ownerId]=i.customId.split(":");
  if(!i.guild||i.guild.id!==guildId||i.user.id!==ownerId){
   await i.reply({content:"Este formulario pertenece a otra persona o servidor.",ephemeral:true}).catch(()=>{});return true;
  }
  const selection=String(i.fields.getTextInputValue("selection")||"").trim();
  const removeAll=/^(?:todos?|all)$/i.test(selection);
  try{
   if(!selection)throw new Error("Escribe uno o varios nombres o TODOS para eliminar los emojis del servidor.");
   return await requestEmojiRemoval({guild:i.guild,user:i.user,names:selection,removeAll,ephemeral:true,reply:payload=>i.reply(payload)});
  }catch(error){
   await i.reply({content:String(error?.message||"No pude preparar la eliminación de emojis."),ephemeral:true}).catch(()=>{});
   return true;
  }
 }


 if(i.isButton()&&i.customId?.startsWith("bixie_emoji_delete:")){
  const [,action,token]=i.customId.split(":");
  const pending=pendingEmojiRemovals.get(token);
  if(!pending||pending.expiresAt<=Date.now()){
   pendingEmojiRemovals.delete(token);
   await i.update({content:"Esta confirmación venció. Ejecuta el comando otra vez para consultar los emojis actuales.",components:[]}).catch(()=>{});return true;
  }
  if(!i.guild||i.guild.id!==pending.guildId||i.user.id!==pending.userId){
   await i.reply({content:"Solo quien inició esta operación puede confirmarla en el servidor correspondiente.",ephemeral:true}).catch(()=>{});return true;
  }
  if(action==="cancel"){pendingEmojiRemovals.delete(token);await i.update({content:"Eliminación cancelada. No se modificó ningún emoji.",components:[]});return true;}
  if(action!=="confirm")return false;
  await i.deferUpdate();
  const actor=await i.guild.members.fetch(i.user.id).catch(()=>null);
  const bot=i.guild.members.me||await i.guild.members.fetchMe().catch(()=>null);
  if(!actor?.permissions.has(PermissionFlagsBits.ManageGuildExpressions)||!bot?.permissions.has(PermissionFlagsBits.ManageGuildExpressions)){
   pendingEmojiRemovals.delete(token);await i.message.edit({content:"No se realizó la eliminación. Tú y Bixie necesitáis conservar el permiso Gestionar expresiones.",components:[]}).catch(()=>{});return true;
  }
  pendingEmojiRemovals.delete(token);
  let removed=0,missing=0,managed=0;const failed=[];
  try{
   const inventory=await i.guild.emojis.fetch();
   for(const emojiId of pending.emojiIds){
    const emoji=inventory.get(emojiId);
    if(!emoji){missing++;continue;}
    if(emoji.managed){managed++;continue;}
    try{await i.guild.emojis.delete(emojiId,"Eliminación solicitada y confirmada por "+i.user.username+" mediante Bixie");removed++;}
    catch(error){if(Number(error?.code)===10014||Number(error?.status)===404)missing++;else failed.push((emoji.name||emojiId)+": "+(error?.message||"Discord rechazó la eliminación"));}
   }
   const report=["Operación de emojis finalizada.","Eliminados: **"+removed+"**","Ya no existían: **"+missing+"**","Omitidos por integración: **"+managed+"**","Con errores: **"+failed.length+"**"];
   if(failed.length)report.push(failed.slice(0,12).join("\n"));
   await i.message.edit({content:report.join("\n"),components:[]});
  }catch(error){await i.message.edit({content:"No pude terminar la eliminación: "+(error?.message||"error al consultar Discord")+". Ejecuta el comando nuevamente para revisar el inventario.",components:[]}).catch(()=>{});}
  return true;
 }
 if(i.isStringSelectMenu()&&i.customId?.startsWith("molly_emoji_mode:")){
  const [,guildId,ownerId]=i.customId.split(":");
  if(!i.guild||i.guild.id!==guildId||i.user.id!==ownerId){await i.reply({content:"Este menú pertenece a otra persona o servidor.",ephemeral:true});return true;}
  const mode=String(i.values?.[0]||"");
  if(!["add","edit","delete"].includes(mode)){await i.reply({content:"Selecciona Agregar, Editar o Eliminar emojis.",ephemeral:true});return true;}
  if(mode==="delete"){
   await i.showModal(emojiRemovalModal(i.guild.id,i.user.id));
   return true;
  }
  await i.deferUpdate();
  try{
   const result=mode==="add"
    ?await publishEmojiTemplate(i.guild,i.channel,i.user)
    :await publishEmojiEditTemplate(i.guild,i.channel,i.user);
   const message=mode==="add"
    ?"Plantilla de creación publicada en "+i.channel+". Inventario: "+formatEmojiSlotAvailability(result.availability)+"."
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
 const embed=em("Información del servidor · "+guild.name,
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
  const key=channelTemplateKey(i.guild.id,i.channelId,i.user.id);
  const previous=pendingChannelTemplates.get(key);
  if(previous)clearChannelTemplateSession(key,previous,true);
  await clearOtherTemplateSessions(key,pendingChannelTemplates);
  const messages=[],chunks=splitTemplateLines(rows,1500);
  const fence=String.fromCharCode(96).repeat(3);
  for(let index=0;index<chunks.length;index++){
   messages.push(await i.channel.send({
    content:"**Bixie · Nombres de canales · parte "+(index+1)+"/"+chunks.length+"**\n"+fence+"text\n"+chunks[index].join("\n")+"\n"+fence
   }));
  }
  messages.push(await i.channel.send(
   "**Editor de canales preparado.** Copia y modifica las líneas de todas las partes, y envíalas en uno o varios mensajes normales en este canal. No respondas a la plantilla.\n"+
   "Conserva las etiquetas y los IDs; cambia solo los nombres. Cuando termines, escribe **finalizar**. Escribe **cancelar** para salir. No hay caducidad."
  ));
  const session={guildId:i.guild.id,channelId:i.channelId,userId:i.user.id,categoryId:category.id,categoryName:category.name,
   channels:channels.map(channel=>({id:channel.id,name:channel.name,type:channel.type})),messages,inputMessages:[],inputChunks:[]};
  pendingChannelTemplates.set(key,session);
  await i.editReply({content:"Plantilla publicada en varias partes si fue necesario. Envía todos los bloques en mensajes normales y escribe **finalizar** cuando termines; no necesitas responder a ningún mensaje."});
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
  const rows=roles.map((role,index)=>"ROLE|"+(index+1)+"|"+role.name);
  const key=roleTemplateKey(i.guild.id,i.channelId,i.user.id);
  const previous=pendingRoleTemplates.get(key);
  if(previous)clearRoleTemplateSession(key,previous,true);
  await clearOtherTemplateSessions(key,pendingRoleTemplates);
  const messages=[],chunks=splitTemplateLines(rows,1500);
  const fence=String.fromCharCode(96).repeat(3);
  for(let index=0;index<chunks.length;index++){
   messages.push(await i.channel.send({
    content:"**Bixie · Nombres de roles · parte "+(index+1)+"/"+chunks.length+"**\n"+fence+"text\n"+chunks[index].join("\n")+"\n"+fence
   }));
  }
  messages.push(await i.channel.send(
   "**Editor de roles preparado.** Copia y modifica las líneas de todas las partes, y envíalas en uno o varios mensajes normales en este canal. No respondas a la plantilla.\n"+
   "Conserva las etiquetas ROLE y sus números; cambia solo los nombres. Los roles administrados o fuera de tu jerarquía y de la de Bixie se omiten.\n"+
   "Cuando termines, escribe **finalizar**. Escribe **cancelar** para salir. No hay caducidad."
  ));
  const session={guildId:i.guild.id,channelId:i.channelId,userId:i.user.id,
   roles:roles.map((role,index)=>({index:index+1,id:role.id,name:role.name})),
   messages,inputMessages:[],inputChunks:[]};
  pendingRoleTemplates.set(key,session);
  await i.editReply({content:"Plantilla de roles publicada en una o varias partes. Envía todos los bloques en mensajes normales y escribe **finalizar** al terminar; no necesitas responder a ningún mensaje."});
 }catch(error){
  await i.editReply({content:"No pude publicar la plantilla: "+String(error.message||"error desconocido").slice(0,1400)}).catch(()=>{});
 }
 return true;
}
if(n==="counter"){const sub=i.options.getSubcommand();if(sub==="create"){const channelKind=i.options.getString("channel_type"),type=i.options.getString("type"),label=i.options.getString("label").replace(/:/g,"").trim(),role=i.options.getRole("role"),category=i.options.getChannel("category");if(!label){await i.reply({content:"Escribe una etiqueta válida para el contador.",ephemeral:true});return true;}if(type==="role"&&!role){await i.reply({content:"Elegí el rol que querés contar.",ephemeral:true});return true;}if(channelKind==="forum"&&!i.guild.features.includes("COMMUNITY")){await i.reply({content:"Los canales de foro solo están disponibles en servidores que tienen activada la función Comunidad.",ephemeral:true});return true;}const channelType=channelKind==="text"?ChannelType.GuildText:channelKind==="voice"?ChannelType.GuildVoice:ChannelType.GuildForum;const everyone=i.guild.roles.everyone;const permissionOverwrites=[{id:everyone.id,allow:[PermissionFlagsBits.ViewChannel],deny:[PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.SendMessages,PermissionFlagsBits.SendMessagesInThreads,PermissionFlagsBits.CreatePublicThreads,PermissionFlagsBits.CreatePrivateThreads,PermissionFlagsBits.Connect]}];let ch;try{ch=await i.guild.channels.create({name:(label+":0").slice(0,100),type:channelType,parent:category?.id??null,reason:"Crear canal contador de Bixie",permissionOverwrites});}catch(error){await i.reply({content:"No pude crear el canal. Comprueba que Bixie tenga Administrar canales y que su rol esté por encima de los permisos necesarios.",ephemeral:true});return true;}c.counters.push({channelId:ch.id,type,label,roleId:role?.id||null,channelKind});await refresh(i.guild);await i.reply({content:"Canal contador creado: <#"+ch.id+">. Los miembros podrán verlo en la lista de canales, pero no leer su historial, enviar mensajes, conectarse ni crear publicaciones. Bixie actualizará la cifra automáticamente.",ephemeral:true});}else if(sub==="list")await i.reply({embeds:[em("🔢 Contadores",c.counters.map(x=>"<#"+x.channelId+"> · "+x.label+":{count} · "+x.type).join("\n")||"No hay contadores.")],ephemeral:true});else if(sub==="label"){const id=i.options.getString("channel_id"),label=i.options.getString("label").replace(/:/g,"").trim(),item=c.counters.find(x=>x.channelId===id);if(!item){await i.reply({content:"No encontré ese contador.",ephemeral:true});return true;}item.label=label;await refresh(i.guild);await i.reply({content:"Etiqueta actualizada. El formato conserva el número: "+label+":N.",ephemeral:true});}else if(sub==="edit"){const id=i.options.getString("channel_id"),item=c.counters.find(x=>x.channelId===id);if(!item){await i.reply({content:"No encontré ese contador.",ephemeral:true});return true;}const type=i.options.getString("type"),label=i.options.getString("label"),role=i.options.getRole("role");if(type===null&&label===null&&!role){await i.reply({content:"Indica al menos un dato para cambiar: tipo, etiqueta o rol.",ephemeral:true});return true;}const nextLabel=label===null?null:label.replace(/:/g,"").trim();if(nextLabel!==null&&!nextLabel){await i.reply({content:"La etiqueta no puede estar vacía.",ephemeral:true});return true;}const nextType=type??(role?"role":item.type);const nextRoleId=role?.id||(nextType==="role"?item.roleId:null);if(nextType==="role"&&!nextRoleId){await i.reply({content:"Selecciona el rol que quieres contar cuando cambies el contador a ese tipo.",ephemeral:true});return true;}item.type=nextType;if(nextLabel!==null)item.label=nextLabel;item.roleId=nextType==="role"?nextRoleId:null;await refresh(i.guild);await i.reply({content:"Contador actualizado. Bixie aplicó los nuevos criterios y actualizó el canal.",ephemeral:true});}else{const id=i.options.getString("channel_id");c.counters=c.counters.filter(x=>x.channelId!==id);await save();await i.reply({content:"Contador eliminado.",ephemeral:true});}}
else if(n==="counting"){if(i.options.getSubcommand()==="configure"){c.counting={channelId:i.options.getChannel("channel").id,next:i.options.getInteger("start_number")||1,lastUserId:null};await save();await i.reply({content:"Conteo configurado. El próximo resultado debe ser "+c.counting.next+". Acepta sumas, restas, multiplicaciones, divisiones, potencias y raíces.",ephemeral:true});}else await i.reply({embeds:[em("🔢 Conteo","Canal: "+(c.counting?"<#"+c.counting.channelId+">":"Sin configurar")+"\nSiguiente: "+(c.counting?.next||1))],ephemeral:true});}
else if(n==="automessage"){if(i.options.getSubcommand()==="desactivar"){delete c.automessages.welcome;await save();await i.reply({content:"Bienvenida automática desactivada.",ephemeral:true});}else{const ch=i.options.getChannel("channel"),image=i.options.getString("image");if(image){try{const url=new URL(image);if(url.protocol!=="https:")throw new Error();}catch{await i.reply({content:"La imagen del embed debe tener una URL HTTPS válida.",ephemeral:true});return true;}}c.automessages.welcome={channelId:ch.id,message:i.options.getString("message")||"¡Bienvenido/a, {user}! Ya somos {members}.",title:i.options.getString("title"),description:i.options.getString("description"),color:(i.options.getString("color")||"E8A8D8").replace(/^#/,""),image};await save();await i.reply({content:"Bienvenida guardada. Placeholders: {user}, {username}, {server}, {members}. Puede incluir título, descripción, color e imagen en el embed.",ephemeral:true});}}
else{await i.guild.members.fetch().catch(()=>{});const g=i.guild,h=g.members.cache.filter(m=>!m.user.bot).size;await i.reply({embeds:[em("📊 Estado del servidor · "+g.name,"Miembros: "+g.memberCount+"\nPersonas: "+h+" · Bots: "+(g.memberCount-h)+"\nCanales: "+g.channels.cache.size+" · Roles: "+g.roles.cache.size+"\nBoosts: "+g.premiumSubscriptionCount+" · Nivel: "+g.premiumTier+"\nCreado: <t:"+Math.floor(g.createdTimestamp/1000)+":D>")],ephemeral:true});}return true;}

async function handleEmojiEditTemplateReply(message,key,session,content){
 const fail=async text=>{
  const cleanup=await resetTemplateInput(session,[message]);
  const warning=cleanup.failed.length?"\nNo pude borrar todos los mensajes. Comprueba que Bixie conserve Gestionar mensajes en este canal.":"";
  await message.channel.send(text+warning).catch(()=>{});
 };
 let entries;
 try{entries=parseEmojiEditTemplate(content);}
 catch(error){await fail(error.message||"No pude leer la plantilla. No se modificó ningún emoji.");return true;}
 const permissions=await assertEmojiPermissions(message.guild,message.author,message.channel).catch(error=>({error}));
 if(permissions.error){await fail(permissions.error.message);return true;}
 const existing=await message.guild.emojis.fetch().catch(()=>null);
 if(!existing){await fail("No pude actualizar la lista de emojis del servidor. La sesión sigue abierta; vuelve a enviar el lote.");return true;}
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
 const availability=getEmojiSlotAvailability(message.guild,existing);
 const pending=prepared.filter(item=>item.file);
 const capacityPlan=planEmojiReplacementOrder(pending,availability.remaining);
 if(!capacityPlan){await fail("No hay cupos del tipo de imagen nuevo. Bixie puede liberar el cupo del emoji anterior cuando ambos son del mismo tipo; si cambias entre estático y animado necesitas un cupo libre del tipo de destino. Disponibles: "+availability.remaining.static+" estáticos y "+availability.remaining.animated+" animados.");return true;}
 const ordered=capacityPlan.ordered;
 const renameOnly=prepared.filter(item=>!item.file);
 const results=[];
 for(const item of [...renameOnly,...ordered]){
  const {emoji,entry,file}=item;
  if(!file){
   if(emoji.name===entry.name){results.push({ok:true,detail:emoji.name+" (sin cambios)",visual:emoji.toString()});continue;}
   try{
    const oldName=emoji.name;
    const renamed=await renameGuildEmoji(emoji,entry.name);
    results.push({ok:true,detail:oldName+" → "+renamed.name,visual:renamed.toString()});
   }catch(error){results.push({ok:false,detail:emoji.name+": "+(error.message||"Discord rechazó el cambio de nombre"),visual:emoji.toString()});}
   continue;
  }
  const originalName=emoji.name;
  if(item.deleteFirst){
   let backup;
   try{
    backup=await fetchEmojiFile(emoji.url);
    if(Boolean(backup.animated)!==Boolean(emoji.animated))throw new Error("La copia del emoji original no conserva su tipo estático/animado.");
   }catch(error){
    results.push({ok:false,detail:originalName+": no pude respaldar la imagen original ("+(error.message||"error")+"). No se retiró el emoji.",visual:emoji.toString()});
    continue;
   }
   try{await emoji.delete("Liberar un cupo para reemplazar el emoji desde Bixie");}
   catch(error){
    results.push({ok:false,detail:originalName+": Discord no permitió retirar el emoji anterior ("+(error.message||"error")+"). No se hizo el reemplazo.",visual:emoji.toString()});
    continue;
   }
   try{
    const replacement=await message.guild.emojis.create({attachment:toDiscordEmojiImageData(file.bytes),name:entry.name,reason:"Reemplazar emoji sin cupo disponible · "+message.author.username});
    results.push({ok:true,detail:originalName+" → "+replacement.name+" (reemplazo creado tras liberar el cupo)",visual:replacement.toString()});
   }catch(error){
    try{
     const restored=await message.guild.emojis.create({attachment:toDiscordEmojiImageData(backup.bytes),name:originalName,reason:"Restaurar emoji original tras fallar el reemplazo de Bixie"});
     results.push({ok:false,detail:originalName+": falló la imagen nueva; el original se restauró con un ID nuevo ("+restored.id+"). Error: "+(error.message||"Discord rechazó la nueva imagen"),visual:restored.toString()});
    }catch(restoreError){
     results.push({ok:false,detail:originalName+": falló la creación nueva y también la restauración automática. Discord rechazó restaurarla: "+(restoreError.message||"error desconocido")});
    }
   }
   continue;
  }
  const occupiedNames=new Set([...message.guild.emojis.cache.values()].filter(item=>item.id!==emoji.id).map(item=>item.name.toLowerCase()));
  let tempName=cleanEmojiName("bixie_old_"+emoji.id.slice(-8),"bixie_old"),tempSuffix=2;
  while(occupiedNames.has(tempName.toLowerCase()))tempName=cleanEmojiName("bixie_old_"+emoji.id.slice(-6)+"_"+tempSuffix++,"bixie_old");
  try{await emoji.edit({name:tempName,reason:"Preparar reemplazo de imagen desde Bixie"});}
  catch(error){results.push({ok:false,detail:originalName+": no pude reservar el nombre ("+(error.message||"error de Discord")+")",visual:emoji.toString()});continue;}
  let replacement=null;
  try{
   replacement=await message.guild.emojis.create({attachment:toDiscordEmojiImageData(file.bytes),name:entry.name,reason:"Reemplazar imagen de emoji desde Bixie · "+message.author.username});
  }catch(error){
   const restored=await emoji.edit({name:originalName,reason:"Restaurar emoji tras fallar su reemplazo"}).catch(()=>emoji);
   results.push({ok:false,detail:originalName+": no se pudo crear la nueva imagen ("+(error.message||"error de Discord")+"). El emoji original se conservó.",visual:restored.toString()});
   continue;
  }
  try{
   await emoji.delete("Reemplazo de imagen completado desde Bixie");
   results.push({ok:true,detail:originalName+" → "+replacement.name+" (imagen reemplazada)",visual:replacement.toString()});
  }catch(error){
   await replacement.delete("Revertir reemplazo porque no se pudo retirar el emoji anterior").catch(()=>{});
   const restored=await emoji.edit({name:originalName,reason:"Restaurar nombre original tras fallar la retirada del emoji anterior"}).catch(()=>emoji);
   results.push({ok:false,detail:originalName+": la imagen nueva se revirtió porque Discord no permitió retirar el emoji anterior.",visual:restored.toString()});
  }
 }
 const success=results.filter(item=>item.ok).length,failed=results.length-success;
 const afterInventory=await message.guild.emojis.fetch().catch(()=>message.guild.emojis.cache);
 const after=getEmojiSlotAvailability(message.guild,afterInventory);
 const details="**Edición de emojis finalizada.**\nCorrectos: **"+success+"** · Con errores: **"+failed+"**\n"+
  results.map(item=>(item.ok?getBixieSystemEmoji("success", "✅")+" ":getBixieSystemEmoji("warning", "⚠️")+" ")+item.detail).join("\n")+
  "\n\nInventario final: "+formatEmojiSlotAvailability(after)+".";
 const cleanup=await clearEmojiTemplateSession(key,session,true,[message]);
 await sendTextInChunks(message.channel,details+(cleanup.failed.length?"\n\n"+getBixieSystemEmoji("warning", "⚠️")+" No pude borrar todos los mensajes de esta sesión. Comprueba que Bixie conserve Gestionar mensajes en el canal.":""));
 const visuals=results.map(item=>item.visual).filter(Boolean);
 let visualChunk="";
 for(const visual of visuals){
  const next=(visualChunk?" ":"")+visual;
  if(visualChunk&&visualChunk.length+next.length>1700){
   await message.channel.send("**Emojis resultantes:**\n"+visualChunk).catch(()=>{});
   visualChunk=visual;
  }else visualChunk+=next;
 }
 if(visualChunk)await message.channel.send("**Emojis resultantes:**\n"+visualChunk).catch(()=>{});
 if(persistenceWarnings.length)await sendTextInChunks(message.channel,"**Avisos de persistencia del inventario**\n"+persistenceWarnings.map(item=>"• "+item.name+": "+item.error).join("\n"));
 return true;
}

// Discord aplica límites especiales por servidor a las rutas de creación de emojis.
// Mantener una sola solicitud activa evita apilar varios POST mientras la ruta está limitada.
export const MAX_CONCURRENT_EMOJI_CREATIONS = 1;

export async function createEmojiTemplateBatch(guild,entries=[],inventory=null,reason="Creación mediante lote de emojis de Bixie",dependencies={}){
 if(!guild?.emojis?.create)throw new TypeError("No se puede crear emojis en este servidor.");
 const list=[...(entries||[])],created=[],results=new Array(list.length);
 const configuredConcurrency=Math.floor(Number(dependencies.concurrency)||MAX_CONCURRENT_EMOJI_CREATIONS);
 const concurrency=Math.max(1,Math.min(MAX_CONCURRENT_EMOJI_CREATIONS,configuredConcurrency));
 const logger=dependencies.log||console;
 const createStartedAt=Date.now(),durations={normal:[],animated:[]};
 let nextIndex=0,firstError=null,active=0,peakInFlight=0;
 const reportTimings=outcome=>{
  const summarize=values=>{
   const totalMs=values.reduce((sum,value)=>sum+value,0);
   return {count:values.length,totalMs,averageMs:values.length?Math.round(totalMs/values.length):0,maxMs:values.length?Math.max(...values):0};
  };
  logger.info?.("[BIXIE][EMOJI] Tiempos de creación en Discord:",JSON.stringify({
   outcome,
   count:list.length,
   concurrency,
   peakInFlight,
   elapsedMs:Date.now()-createStartedAt,
   normal:summarize(durations.normal),
   animated:summarize(durations.animated)
  }));
 };
 try{
  const worker=async()=>{
   while(!firstError){
    const index=nextIndex++;
    if(index>=list.length)return;
    const item=list[index],type=item?.animated?"animated":"normal",itemStartedAt=Date.now();
    active++;
    peakInFlight=Math.max(peakInFlight,active);
    const context={guildId:guild.id,index:index+1,total:list.length,name:item.name,animated:Boolean(item.animated),bytes:item.bytes?.length||0};
    logger.info?.("[BIXIE][EMOJI] Solicitud enviada a discord.js:",JSON.stringify(context));
    const heartbeatMs=Math.max(5000,Math.floor(Number(dependencies.progressIntervalMs)||15000));
    const heartbeat=setInterval(()=>{
     try{logger.warn?.("[BIXIE][EMOJI] Discord todavía no confirma la creación:",JSON.stringify({...context,elapsedMs:Date.now()-itemStartedAt}));}catch{}
    },heartbeatMs);
    heartbeat.unref?.();
    try{
     const emoji=await guild.emojis.create({
      attachment:toDiscordEmojiImageData(item.bytes),
      name:item.name,
      reason:reason||"Creación de emoji desde Bixie"
     });
     results[index]=emoji;
     inventory?.set?.(emoji.id,emoji);
     logger.info?.("[BIXIE][EMOJI] Discord confirmó la creación:",JSON.stringify({...context,emojiId:emoji.id,elapsedMs:Date.now()-itemStartedAt}));
    }catch(error){
     logger.error?.("[BIXIE][EMOJI] Discord no confirmó la creación:",JSON.stringify({...context,elapsedMs:Date.now()-itemStartedAt,error:formatEmojiOperationError(error),code:error?.rawError?.code??error?.code,status:error?.status??error?.httpStatus}));
     if(!firstError)firstError=error;
    }finally{
     clearInterval(heartbeat);
     active--;
     durations[type].push(Date.now()-itemStartedAt);
    }
   }
  };
  await Promise.all(Array.from({length:Math.min(concurrency,list.length)},()=>worker()));
  created.push(...results.filter(Boolean));
  if(firstError)throw firstError;
  reportTimings("success");
  return created;
 }catch(error){
  reportTimings("failed");
  const rollbackFailures=[];
  for(const emoji of [...created].reverse()){
   try{
    await emoji.delete("Revertir lote de emojis incompleto");
    inventory?.delete?.(emoji.id);
   }catch(rollbackError){
    rollbackFailures.push({
     id:String(emoji.id||""),
     name:String(emoji.name||""),
     error:formatEmojiOperationError(rollbackError)
    });
   }
  }
  error.createdBeforeFailure=created.length;
  error.rollbackFailures=rollbackFailures;
  throw error;
 }
}
async function handleEmojiTemplateReply(message,key,session,content){
 if(session.mode==="edit")return handleEmojiEditTemplateReply(message,key,session,content);
 const fail=async text=>{
  const cleanup=await resetTemplateInput(session,[message]);
  const warning=cleanup.failed.length?"\nNo pude borrar todos los mensajes. Comprueba que Bixie conserve Gestionar mensajes en este canal.":"";
  await message.channel.send(text+warning).catch(()=>{});
 };
 let entries;
 const attachments=(session.inputMessages||[]).flatMap(item=>[...(item.attachments?.values?.()||[])]);
 try{entries=parseEmojiCreateTemplate(content,attachments.length);}
 catch(error){await fail(error.message||"No pude leer la plantilla. No se creó ningún emoji.");return true;}
 const actor=await message.guild.members.fetch(message.author.id).catch(()=>null);
 const bot=message.guild.members.me||await message.guild.members.fetchMe().catch(()=>null);
 if(!actor?.permissions.has(PermissionFlagsBits.ManageGuildExpressions)||!bot?.permissions.has(PermissionFlagsBits.ManageGuildExpressions)){
  await fail("Necesitas Gestionar expresiones y Bixie también debe tener ese permiso.");return true;
 }
 const existing=await message.guild.emojis.fetch().catch(()=>null);
 if(!existing){await fail("No pude consultar los emojis del servidor. Vuelve a intentarlo cuando esté disponible.");return true;}
 const preparation=await prepareEmojiCreateEntries(entries,attachments,{concurrency:8});
 console.info("[BIXIE][EMOJI] Tiempos de preparación:",JSON.stringify({elapsedMs:preparation.elapsedMs,entries:entries.length,prepared:preparation.prepared.length,failed:preparation.failed.length,normal:preparation.timings.normal,animated:preparation.timings.animated}));
 if(preparation.failed.length){
  console.warn("[BIXIE][EMOJI] Lote detenido durante la preparación:",JSON.stringify({failed:preparation.failed}));
  const details=preparation.failed.map(item=>"• "+item.name+": "+item.error).join("\n");
  await fail("No se creó ningún emoji porque uno o varios archivos no pudieron validarse.\n"+details);return true;
 }
 const rawPrepared=orderEmojiCreateEntries(preparation.prepared);
 const inventoryState=emojiInventoryForGuild(message.guild.id);
 const usedNames=new Set([...existing.values()].map(item=>String(item.name||"").toLowerCase()));
 const seenHashes=new Set(),prepared=[],alreadyPresent=[];
 for(const item of rawPrepared){
  item.contentHash=emojiContentHash(item.bytes);
  if(seenHashes.has(item.contentHash)){
   alreadyPresent.push({item,emoji:null,reason:"repetido en el mismo lote"});
   continue;
  }
  seenHashes.add(item.contentHash);
  let duplicate=null;
  try{duplicate=await findExistingEmojiForContent(existing,item,inventoryState);}
  catch(error){
   if(error?.code==="BIXIE_EMOJI_VERIFY_FAILED"){
    await fail(error.message || "No pude verificar un posible duplicado; no crearé otro emoji.");
    return true;
   }
   if(error?.code!=="BIXIE_EMOJI_NAME_CONFLICT")throw error;
   item.name=findAvailableEmojiName(item.name,existing,usedNames);
  }
  if(duplicate){
   alreadyPresent.push({item,emoji:duplicate,reason:"ya estaba en el servidor"});
   usedNames.add(String(duplicate.name||"").toLowerCase());
   continue;
  }
  if(usedNames.has(String(item.name).toLowerCase())) item.name=findAvailableEmojiName(item.name,existing,usedNames);
  usedNames.add(String(item.name).toLowerCase());
  prepared.push(item);
 }
 const availability=getEmojiSlotAvailability(message.guild,existing);
 const requiredStatic=prepared.filter(item=>!item.animated).length;
 const requiredAnimated=prepared.filter(item=>item.animated).length;
 const capacityCheck={
  guildId:message.guild.id,
  guildName:message.guild.name,
  premiumTier:Number(message.guild.premiumTier)||0,
  required:{static:requiredStatic,animated:requiredAnimated,total:prepared.length},
  used:availability.counts,
  limits:availability.limits,
  remaining:availability.remaining
 };
 console.info("[BIXIE][EMOJI] Prevalidación de cupos:",JSON.stringify(capacityCheck));
 if(requiredStatic>availability.remaining.static||requiredAnimated>availability.remaining.animated){
  console.warn("[BIXIE][EMOJI] Lote detenido antes de crear: cupos insuficientes.",JSON.stringify(capacityCheck));
  await fail("No hay cupos suficientes para todo el lote. Quedan "+availability.remaining.static+" estáticos y "+availability.remaining.animated+" animados; se necesitan "+requiredStatic+" estáticos y "+requiredAnimated+" animados. No se creó ninguno.");return true;
 }
 let created=[];
 if(!prepared.length){
  for(const duplicate of alreadyPresent) if(duplicate.emoji) saveEmojiInventoryRecord(message.guild.id,duplicate.item,duplicate.emoji);
  try{await save();}catch(error){console.warn("[BIXIE][EMOJI] No se pudo guardar la conciliación de emojis ya existentes:",formatEmojiOperationError(error));}
  const after=getEmojiSlotAvailability(message.guild,existing);
  const cleanup=await clearEmojiTemplateSession(key,session,true,[message]);
  await message.channel.send("**Importación revisada.** Todos los emojis recibidos ya existían o estaban repetidos; no se creó ningún duplicado.\nOmitidos: **"+alreadyPresent.length+"**.\nCupos restantes: **"+after.remaining.static+"** estáticos y **"+after.remaining.animated+"** animados."+
   (cleanup.failed.length?"\nNo pude borrar todos los mensajes de la sesión. Comprueba el permiso Gestionar mensajes.":"")).catch(()=>{});
  return true;
 }
 console.info("[BIXIE][EMOJI] Inicio de creación en Discord:",JSON.stringify({guildId:message.guild.id,count:prepared.length,skipped:alreadyPresent.length,normal:requiredStatic,animated:requiredAnimated,concurrency:MAX_CONCURRENT_EMOJI_CREATIONS}));
 try{
  created=await createEmojiTemplateBatch(
   message.guild,
   prepared,
   existing,
   "Creación mediante lote de emojis de Bixie · "+message.author.username
  );
 }catch(error){
  console.error("[BIXIE][EMOJI] Falló la creación del lote en Discord:",JSON.stringify({guildId:message.guild.id,error:formatEmojiOperationError(error),createdBeforeFailure:error.createdBeforeFailure,rollbackFailures:error.rollbackFailures}));
  const rollback=error.rollbackFailures?.length
   ?"\nNo se pudieron revertir estos emojis ya creados: "+error.rollbackFailures.map(item=>item.name+" ("+item.id+")").join(", ")+"."
   :"\nLos emojis creados durante este intento fueron revertidos.";
  await fail("Discord no permitió completar el lote: "+formatEmojiOperationError(error)+rollback);return true;
 }
 for(const duplicate of alreadyPresent) if(duplicate.emoji) saveEmojiInventoryRecord(message.guild.id,duplicate.item,duplicate.emoji);
 for(let index=0;index<created.length;index++){
  const item=prepared[index],emoji=created[index];
  if(item&&emoji)saveEmojiInventoryRecord(message.guild.id,item,emoji);
 }
 try{await save();}catch(error){console.warn("[BIXIE][EMOJI] Discord confirmó los emojis, pero no se pudo guardar su inventario local:",formatEmojiOperationError(error));}
 const after=getEmojiSlotAvailability(message.guild,existing);
 const visuals=created.map(emoji=>emoji.toString());
 const cleanup=await clearEmojiTemplateSession(key,session,true,[message]);
 await message.channel.send("**Lote aplicado.** Emojis creados: **"+created.length+"** · Omitidos por existir o repetirse: **"+alreadyPresent.length+"**.\nCupos restantes: **"+after.remaining.static+"** estáticos y **"+after.remaining.animated+"** animados."+(cleanup.failed.length?"\n"+getBixieSystemEmoji("warning", "⚠️")+" No pude borrar todos los mensajes de la sesión. Comprueba que Bixie conserve Gestionar mensajes en este canal.":"")).catch(()=>{});
 let visualChunk="";
 for(const visual of visuals){
  const next=(visualChunk?" ":"")+visual;
  if(visualChunk&&visualChunk.length+next.length>1700){
   await message.channel.send("**Emojis creados:**\n"+visualChunk).catch(()=>{});
   visualChunk=visual;
  }else visualChunk+=next;
 }
 if(visualChunk)await message.channel.send("**Emojis creados:**\n"+visualChunk).catch(()=>{});
 return true;
}

const EMOJI_TEMPLATE_FINALIZE_COMMANDS=new Set([
 "finalizar","finalizado","finalizada","final","terminar","terminado","terminada",
 "termine","ya termine","ya esta","listo","lista","hecho","hecha","enviar",
 "enviado","procesar","procesar lote","crear","crear emojis","importar",
 "importar emojis","done","finish","finished","complete","submit"
]);
const EMOJI_TEMPLATE_CANCEL_COMMANDS=new Set([
 "cancelar","cancel","anular","salir","detener","stop","abort"
]);
export function normalizeEmojiTemplateCommand(value){
 return String(value||"").normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().trim()
  .replace(/^[\s.!¡¿?/#:_-]+|[\s.!¡¿?/#:_-]+$/g,"").replace(/\s+/g," ");
}
export function isEmojiTemplateFinalizeCommand(value){
 return EMOJI_TEMPLATE_FINALIZE_COMMANDS.has(normalizeEmojiTemplateCommand(value));
}
export function isEmojiTemplateCancelCommand(value){
 return EMOJI_TEMPLATE_CANCEL_COMMANDS.has(normalizeEmojiTemplateCommand(value));
}

export function shouldCaptureServerToolsTemplateSession(session){
 return Boolean(session&&!session.processing);
}
export function isEmojiTemplateMessageWithinLimit(message){
 return Array.from(String(message?.content||"")).length<=MAX_EMOJI_TEMPLATE_MESSAGE_LENGTH;
}
export function shouldAutoProcessEmojiTemplateMessage(session,message){
 return Boolean(session?.mode==="add"&&!session.processing&&(
  String(message?.content||"").trim()||Number(message?.attachments?.size||0)>0
 ));
}
export function hasActiveServerToolsTemplateSession(message){
 if(!message?.guild||message.author?.bot||!message.channelId||!message.author?.id)return false;
 const key=channelTemplateKey(message.guild.id,message.channelId,message.author.id);
 return shouldCaptureServerToolsTemplateSession(pendingEmojiTemplates.get(key))
  ||shouldCaptureServerToolsTemplateSession(pendingChannelTemplates.get(key))
  ||shouldCaptureServerToolsTemplateSession(pendingRoleTemplates.get(key));
}
export async function handleServerToolsMessage(message, skipTemplateCapture=false) {
  if (!message.guild || message.author.bot) return false;
  if(!skipTemplateCapture){
   const key=channelTemplateKey(message.guild.id,message.channel.id,message.author.id);
   const emojiSession=pendingEmojiTemplates.get(key);
   const channelSession=pendingChannelTemplates.get(key);
   const roleSession=pendingRoleTemplates.get(key);
   const session=emojiSession||channelSession||roleSession;
   // While a batch is being processed, do not consume the owner's other
   // messages as template input. Prefix commands and normal features must
   // continue through the regular message router.
   if(shouldCaptureServerToolsTemplateSession(session)){
    const command=String(message.content||"").trim().toLocaleLowerCase("es");
    const clear=emojiSession
     ?(extra=[])=>clearEmojiTemplateSession(key,session,true,extra)
     :channelSession
      ?()=>clearChannelTemplateSession(key,session,true)
      :()=>clearRoleTemplateSession(key,session,true);
    if(isEmojiTemplateCancelCommand(command)){
     const cleanup=emojiSession?await clear([message]):(clear(),{failed:[]});
     await message.channel.send("Edición cancelada. No se aplicó ningún cambio."+(cleanup.failed.length?" No pude borrar todos los mensajes; comprueba el permiso Gestionar mensajes de Bixie.":"")).catch(()=>{});
     return true;
    }
    if(isEmojiTemplateFinalizeCommand(command)){
      if(!(session.inputMessages||[]).length){
       await message.delete().catch(()=>{});
       const prompt=emojiSession&&session.mode==="add"
        ?"No hace falta escribir finalizar. Envía todos los emojis en un único mensaje y Bixie lo procesará automáticamente al recibirlo. Escribe **cancelar** para salir."
        :"Todavía no recibí datos. Envía uno o varios bloques y después escribe **finalizar**, **terminar**, **listo** o **enviar**.";
       await message.channel.send(prompt).catch(()=>{});
       return true;
      }
      let submittedContent=(session.inputChunks||[]).join("\n");
      if(emojiSession&&session.mode==="add"&&!submittedContent.trim()){
       const attachments=(session.inputMessages||[]).flatMap(item=>[...(item.attachments?.values?.()||[])]);
       const usedNames=new Set();
       submittedContent=attachments.map((file,index)=>{
        const stem=path.parse(String(file.name||("emoji_"+(index+1)))).name;
        const base=cleanEmojiName(stem,"emoji_"+(index+1));
        let name=base,suffix=2;
        while(usedNames.has(name.toLowerCase()))name=cleanEmojiName(base+"_"+suffix++,"emoji_"+(index+1));
        usedNames.add(name.toLowerCase());
        return "EMOJI|"+name;
       }).join("\n");
      }
      if(emojiSession){
       session.processing=true;
       try{return await handleEmojiTemplateReply(message,key,session,submittedContent);}
       finally{
        if(pendingEmojiTemplates.get(key)===session)session.processing=false;
       }
      }
      const replay=Object.create(message);
      Object.defineProperty(replay,"content",{value:submittedContent});
      Object.defineProperty(replay,"reference",{value:{messageId:session.messages?.[0]?.id}});
      return handleServerToolsMessage(replay,true);
     }
     if(emojiSession&&shouldAutoProcessEmojiTemplateMessage(session,message)){
      if(!isEmojiTemplateMessageWithinLimit(message)){
       await message.channel.send("La plantilla debe caber en un único mensaje de Discord (máximo 2000 caracteres). Reduce la cantidad de emojis y vuelve a enviarla.").catch(()=>{});
       return true;
      }
      const content=String(message.content||"");
      const attachments=[...(message.attachments?.values?.()||[])];
      session.inputMessages=[message];
      session.inputChunks=content.trim()?[content]:[];
      let submittedContent=content;
      if(!submittedContent.trim()&&attachments.length){
       const usedNames=new Set();
       submittedContent=attachments.map((file,index)=>{
        const stem=path.parse(String(file.name||("emoji_"+(index+1)))).name;
        const base=cleanEmojiName(stem,"emoji_"+(index+1));
        let name=base,suffix=2;
        while(usedNames.has(name.toLowerCase()))name=cleanEmojiName(base+"_"+suffix++,"emoji_"+(index+1));
        usedNames.add(name.toLowerCase());
        return "EMOJI|"+name;
       }).join("\n");
      }
      session.processing=true;
      try{return await handleEmojiTemplateReply(message,key,session,submittedContent);}
      finally{
       if(pendingEmojiTemplates.get(key)===session)session.processing=false;
      }
     }
     if(!String(message.content||"").trim()&&!(message.attachments?.size)){
      const prompt=emojiSession&&session.mode==="add"
       ?"Envía todas las líneas en un único mensaje normal. Bixie lo procesará automáticamente al recibirlo. Escribe **cancelar** para salir."
       :"Envía el contenido de la plantilla o adjunta las imágenes. Escribe **finalizar** al terminar y **cancelar** para salir.";
      await message.channel.send(prompt).catch(()=>{});
      return true;
     }
     session.inputMessages||=[];
     session.inputChunks||=[];
     session.inputMessages.push(message);
     if(String(message.content||"").trim())session.inputChunks.push(String(message.content));
     await message.react(getBixieSystemEmoji("media", "📥")).catch(()=>{});
     return true;
   }
  }
  if (message.reference?.messageId) {
    const key=channelTemplateKey(message.guild.id,message.channel.id,message.author.id);
    const session=pendingChannelTemplates.get(key);
    if(session&&session.messages.some(item=>item.id===message.reference.messageId)){
      const fail=async text=>{
  const cleanup=await resetTemplateInput(session,[message]);
  const warning=cleanup.failed.length?"\nNo pude borrar todos los mensajes. Comprueba que Bixie conserve Gestionar mensajes en este canal.":"";
  await message.channel.send(text+warning).catch(()=>{});
 };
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
      const fail=async text=>{await resetTemplateInput(roleSession);await message.channel.send(text).catch(()=>{});};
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
    await message.react(getBixieSystemEmoji("success", "✅")).catch(() => {});
    await save();
  } else {
    await message.react(getBixieSystemEmoji("not_verified", "❌")).catch(() => {});
    await message.reply("Ese no era el número correcto. Sigue siendo " + expected + ".").catch(() => {});
  }
  return false;
}
export async function handleServerToolsMemberAdd(member){refresh(member.guild).catch(()=>{});let communityWelcome=false;try{const community=(isDatabaseReady()?await getStoredJson("community-config.json",null):null)??loadLocal();communityWelcome=Boolean(community.guildEvents?.[member.guild.id]?.welcomeChannelId || ["private","both"].includes(community.guildEvents?.[member.guild.id]?.welcomeMode));}catch{}if(communityWelcome)return;const w=cfg(member.guild.id).automessages.welcome;if(!w)return;const ch=await member.guild.channels.fetch(w.channelId).catch(()=>null);if(!ch?.isTextBased())return;const rep=s=>String(s||"").replaceAll("{user}","<@"+member.id+">").replaceAll("{username}",member.user.username).replaceAll("{server}",member.guild.name).replaceAll("{members}",String(member.guild.memberCount));const payload={content:rep(w.message),allowedMentions:{users:[member.id]}};if(w.title||w.description||w.image){const e=new EmbedBuilder().setColor(/^[0-9a-f]{6}$/i.test(w.color)?parseInt(w.color,16):BIXIE_COLORS.brand);if(w.title)e.setTitle(rep(w.title));e.setDescription(rep(w.description||w.message));if(w.image)e.setImage(w.image);payload.embeds=[e];}await ch.send(payload).catch(()=>{});}
export async function handleServerToolsMemberRemove(member){await refresh(member.guild).catch(()=>{});}
export async function handleServerToolsBanChange(guild){await refresh(guild).catch(()=>{});}
export async function handleServerToolsMemberUpdate(oldMember,newMember){await refresh(newMember.guild).catch(()=>{});}
export function stopServerTools(){if(globalThis.__mollyCounters){clearInterval(globalThis.__mollyCounters);globalThis.__mollyCounters=null;}}
export function startServerTools(client){stopServerTools();globalThis.__mollyCounters=setInterval(async()=>{for(const g of client.guilds.cache.values())await refresh(g).catch(()=>{});},900000);for(const g of client.guilds.cache.values())refresh(g).catch(()=>{});}
