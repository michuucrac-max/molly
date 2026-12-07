import fs from "node:fs";
import path from "node:path";
import { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
const KEY="molly-community-automation.json",FILE=path.resolve("./molly-community-automation.json"),fallback={guilds:{}};
function loadLocal(){try{const v=JSON.parse(fs.readFileSync(FILE,"utf8"));return v&&typeof v==="object"?v:{guilds:{}};}catch{return {guilds:{}};}}
let store=(isDatabaseReady()?await getStoredJson(KEY,null):null)||loadLocal();store.guilds||={};
const DEFAULT_ALLIANCE_TEMPLATE="╭────────────── ✦ ──────────────╮\n│       🤝 NUEVA ALIANZA       │\n╰────────────── ✦ ──────────────╯\n\n**{server}**\n{description}\n\n↗ [**Visitar servidor**]({invite})\n\n✦ Comunidad aliada de Molly";
const LEGACY_ALLIANCE_TEMPLATE="🤝 **¡Nueva alianza!**\n\n**{server}**\n{description}\nInvitación: {invite}\nContacto: {owner}";
function guildData(id){
 store.guilds[id]||={alliances:{intakeChannelId:null,outputChannelId:null,template:DEFAULT_ALLIANCE_TEMPLATE},autoMessages:[]};
 const d=store.guilds[id];d.alliances||={intakeChannelId:null,outputChannelId:null,template:DEFAULT_ALLIANCE_TEMPLATE};
 if(!d.alliances.template||d.alliances.template===LEGACY_ALLIANCE_TEMPLATE)d.alliances.template=DEFAULT_ALLIANCE_TEMPLATE;
 d.autoMessages||=[];return d;
}
async function save(){if(isDatabaseReady())await setStoredJson(KEY,store);try{fs.writeFileSync(FILE,JSON.stringify(store,null,2));}catch{}}
export async function initializeCommunityAutomationStorage(){if(!isDatabaseReady())return;const saved=await getStoredJson(KEY,null);if(saved&&typeof saved==="object"&&saved.guilds){store=saved;store.guilds||={};}else await setStoredJson(KEY,store);}
function admin(i){return Boolean(i.memberPermissions?.has(PermissionFlagsBits.ManageGuild));}
function clean(value,max=1800){return String(value||"").trim().slice(0,max);}
function normalize(value){return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("es").trim();}
function parseAllianceMessage(message){
 const parts=[message.content||"",...(message.embeds||[]).flatMap(e=>[e.title||"",e.description||"",...(e.fields||[]).flatMap(f=>[f.name||"",f.value||""])])].join("\n").replace(/\\/g,"");
 const fields={};
 for(const line of parts.split(/\r?\n/)){const m=line.match(/^\s*([^:：]{2,32})\s*[:：]\s*(.+?)\s*$/);if(!m)continue;const key=normalize(m[1]),value=m[2].trim();if(["servidor","server","nombre","nombre del servidor","comunidad"].includes(key))fields.server=value;else if(["invitacion","invite","enlace","link","discord"].includes(key))fields.invite=value;else if(["descripcion","description","info","sobre nosotros"].includes(key))fields.description=value;else if(["dueno","owner","responsable","contacto"].includes(key))fields.owner=value;else if(["id","server id","id del servidor"].includes(key))fields.serverId=value;}
 if(!fields.invite){const markdown=parts.match(/\]\s*\(\s*(https?:\/\/(?:discord\.gg|discord\.com\/invite|www\.discord\.com\/invite)\/[\w-]+)\s*\)/i);const direct=parts.match(/https?:\/\/(?:discord\.gg|discord\.com\/invite|www\.discord\.com\/invite)\/[\w-]+/i);fields.invite=markdown?.[1]||direct?.[0]||null;}
 if(!fields.server){
  const branded=[...parts.matchAll(/\*\*([^*\n]{2,90})\*\*/g)].map(m=>m[1].replace(/\\([*_~])/g,"$1").trim()).filter(x=>/[a-záéíóúñ]/i.test(x)&&!/^ent(rar|rar al servidor)$/i.test(x));
  fields.server=branded.find(x=>/(productions?|productora|community|comunidad|studio|studios|network|gaming|official|servidor)/i.test(x)&&x.length<=80);
  if(!fields.server){const welcome=parts.match(/bienvenid[oa]s?\s+a\s+([^\n.!]{2,80})/i);if(welcome)fields.server=welcome[1].replace(/[>*_#\[\]]/g,"").trim();}
  if(!fields.server){const spaced=parts.split(/\r?\n/).map(x=>x.trim()).find(x=>/^[A-ZÁÉÍÓÚÑ](?:\s+[A-ZÁÉÍÓÚÑ]){3,}$/.test(x));if(spaced)fields.server=spaced.replace(/\s+/g,"");}
 }
 try{const u=new URL(fields.invite||"");if(u.protocol!=="https:"||!(u.hostname==="discord.gg"||u.hostname==="discord.com"||u.hostname==="www.discord.com")||!(u.hostname==="discord.gg"||u.pathname.startsWith("/invite/")))return null;fields.invite=u.toString();}catch{return null;}
 if(!fields.server)return null;
 if(!fields.description){
  const lines=parts.split(/\r?\n/).map(line=>line.replace(/\]\((https?:\/\/[^)]+)\)/g,"").replace(/https?:\/\/\S+/g,"").replace(/^\s*>\s?/,"").replace(/^\s*#{1,6}\s?/,"").replace(/\\([*_~])/g,"$1").replace(/[*_~]/g,"").replace(/\s+/g," ").trim()).filter(line=>line&&/[\p{L}\p{N}]/u.test(line)&&!/^ent(rar|rar al servidor)$/i.test(line)&&!/^bienvenid[oa]s? a/i.test(line)&&!/^somos$/i.test(line)&&line.length>3);
  fields.description=clean(lines.join(" · ").slice(0,500)||"Una comunidad aliada de Molly.",500);
 }
 fields.owner=clean(fields.owner||message.author.username,80);
 return fields;
}
function applyAllianceTemplate(template,fields,guild){const values={server:fields.server,servername:fields.server,invite:fields.invite,description:fields.description,owner:fields.owner,serverid:fields.serverId||guild.id,membercount:String(guild.memberCount||0),guild:guild.name};return String(template||"").replace(/\{([a-z0-9_]+)\}/gi,(whole,key)=>values[key.toLowerCase()]??whole);}
export const communityAutomationSlashCommands=[
 new SlashCommandBuilder().setName("alliances").setDescription("Configura el sistema automático de alianzas").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand(s=>s.setName("intake").setDescription("Elegir dónde publican las plantillas de alianza").addChannelOption(o=>o.setName("canal").setDescription("Canal de recepción").addChannelTypes(ChannelType.GuildText).setRequired(true)))
  .addSubcommand(s=>s.setName("output").setDescription("Elegir dónde se anuncian las alianzas").addChannelOption(o=>o.setName("canal").setDescription("Canal de anuncios").addChannelTypes(ChannelType.GuildText).setRequired(true)))
  .addSubcommand(s=>s.setName("template").setDescription("Editar el mensaje final de alianza").addStringOption(o=>o.setName("mensaje").setDescription("Plantilla con {server}, {invite}, {description}, {owner}").setMaxLength(1800).setRequired(true)))
  .addSubcommand(s=>s.setName("status").setDescription("Ver la configuración de alianzas")),
 new SlashCommandBuilder().setName("automessage").setDescription("Configura respuestas automáticas por canal").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand(s=>s.setName("add").setDescription("Crear una respuesta por frase").addChannelOption(o=>o.setName("canal").setDescription("Canal donde detectar la frase").addChannelTypes(ChannelType.GuildText).setRequired(true)).addStringOption(o=>o.setName("frase").setDescription("Frase o palabra que Molly detectará").setMaxLength(100).setRequired(true)).addStringOption(o=>o.setName("respuesta").setDescription("Mensaje personalizado; admite {user}, {server}, {role}").setMaxLength(1600).setRequired(true)).addRoleOption(o=>o.setName("rol").setDescription("Rol que Molly mencionará").setRequired(false)))
  .addSubcommand(s=>s.setName("remove").setDescription("Eliminar una respuesta").addStringOption(o=>o.setName("frase").setDescription("Frase configurada").setMaxLength(100).setRequired(true)))
  .addSubcommand(s=>s.setName("list").setDescription("Ver respuestas configuradas"))
].map(x=>x.toJSON());
export async function handleCommunityAutomationSlash(i){
 if(!i.isChatInputCommand()||!["alliances","automessage"].includes(i.commandName))return false;
 if(!i.guild||!admin(i)){await i.reply({content:"Necesitas el permiso Administrar servidor para configurar esto.",ephemeral:true});return true;}
 const d=guildData(i.guild.id),sub=i.options.getSubcommand();
 if(i.commandName==="alliances"){
  if(sub==="intake"){const ch=i.options.getChannel("canal",true);d.alliances.intakeChannelId=ch.id;await save();await i.reply({content:"✅ Canal de recepción de plantillas: "+ch,ephemeral:true});}
  else if(sub==="output"){const ch=i.options.getChannel("canal",true);d.alliances.outputChannelId=ch.id;await save();await i.reply({content:"✅ Canal de anuncios de alianzas: "+ch,ephemeral:true});}
  else if(sub==="template"){d.alliances.template=i.options.getString("mensaje",true);await save();await i.reply({content:"✅ Plantilla actualizada. Placeholders disponibles: {server}, {invite}, {description}, {owner}, {serverId}, {memberCount}.",ephemeral:true});}
  else{await i.reply({embeds:[new EmbedBuilder().setColor(0xE8A8D8).setTitle("🤝 Configuración de alianzas").setDescription("Recepción: "+(d.alliances.intakeChannelId?"<#"+d.alliances.intakeChannelId+">":"Sin configurar")+"\nAnuncios: "+(d.alliances.outputChannelId?"<#"+d.alliances.outputChannelId+">":"Sin configurar"))],ephemeral:true});}
  return true;
 }
 if(sub==="add"){const ch=i.options.getChannel("canal",true),trigger=clean(i.options.getString("frase",true),100),response=clean(i.options.getString("respuesta",true),1600),role=i.options.getRole("rol"),key=normalize(trigger);if(!key){await i.reply({content:"La frase no puede estar vacía.",ephemeral:true});return true;}const old=d.autoMessages.find(x=>x.channelId===ch.id&&normalize(x.trigger)===key);if(old){old.response=response;old.roleId=role?.id||null;}else d.autoMessages.push({id:Date.now().toString(36),channelId:ch.id,trigger,response,roleId:role?.id||null});await save();await i.reply({content:"✅ Respuesta configurada en "+ch+" para **"+trigger+"**"+(role?" · Rol: "+role:"")+".",ephemeral:true});}
 else if(sub==="remove"){const trigger=normalize(i.options.getString("frase",true)),before=d.autoMessages.length;d.autoMessages=d.autoMessages.filter(x=>normalize(x.trigger)!==trigger);await save();await i.reply({content:before===d.autoMessages.length?"No encontré esa frase.":"🗑️ Respuesta eliminada.",ephemeral:true});}
 else{await i.reply({embeds:[new EmbedBuilder().setColor(0xE8A8D8).setTitle("💬 Respuestas automáticas").setDescription(d.autoMessages.map((x,n)=>(n+1)+". **"+x.trigger+"** · <#"+x.channelId+"> · "+(x.roleId?"<@&"+x.roleId+">":"Sin rol")).join("\n")||"No hay respuestas configuradas.")],ephemeral:true});}
 return true;
}
const cooldowns=new Map();
export async function handleCommunityAutomationMessage(message){
 if(!message.guild||message.author.bot)return false;const d=guildData(message.guild.id);
 if(d.alliances.intakeChannelId===message.channelId&&message.member?.permissions?.has(PermissionFlagsBits.ManageGuild)&&d.alliances.outputChannelId){
  const fields=parseAllianceMessage(message);if(fields){const out=await message.guild.channels.fetch(d.alliances.outputChannelId).catch(()=>null);if(out?.isTextBased()){await out.send({content:clean(applyAllianceTemplate(d.alliances.template,fields,message.guild),1900),allowedMentions:{parse:[]}});await message.react("🤝").catch(()=>{});}}
 }
 const text=normalize(message.content);if(!text)return false;const rule=d.autoMessages.find(x=>x.channelId===message.channelId&&text.includes(normalize(x.trigger)));if(!rule)return false;
 const key=message.guild.id+":"+message.author.id+":"+rule.id,last=cooldowns.get(key)||0;if(Date.now()-last<30000)return false;cooldowns.set(key,Date.now());
 const roleMention=rule.roleId?"<@&"+rule.roleId+">":"";
 const body=clean(rule.response.replace(/\{user\}/gi,"<@"+message.author.id+">").replace(/\{server\}/gi,message.guild.name).replace(/\{role\}/gi,roleMention),1900);
 await message.reply({content:body,allowedMentions:{parse:[],users:[],roles:rule.roleId?[rule.roleId]:[]}}).catch(error=>console.error("[MOLLY][AUTOMESSAGE]",error.message));return false;
}
