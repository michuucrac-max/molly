import fs from "node:fs";
import path from "node:path";
import { SlashCommandBuilder, PermissionFlagsBits } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";

const KEY="molly-community-automation.json";
const FILE=path.resolve("./molly-community-automation.json");
function loadLocal(){try{const v=JSON.parse(fs.readFileSync(FILE,"utf8"));return v&&typeof v==="object"?v:{guilds:{}};}catch{return {guilds:{}};}}
let store=(isDatabaseReady()?await getStoredJson(KEY,null):null)||loadLocal();
store.guilds||={};

function guildData(id){
  store.guilds[id]||={autoMessages:[]};
  const d=store.guilds[id];
  d.autoMessages||=[];
  return d;
}
async function save(){if(isDatabaseReady())await setStoredJson(KEY,store);try{fs.writeFileSync(FILE,JSON.stringify(store,null,2));}catch{}}
export async function initializeCommunityAutomationStorage(){if(!isDatabaseReady())return;const saved=await getStoredJson(KEY,null);if(saved&&typeof saved==="object"&&saved.guilds){store=saved;store.guilds||={};}else await setStoredJson(KEY,store);}
function admin(i){return Boolean(i.memberPermissions?.has(PermissionFlagsBits.ManageGuild));}
function clean(value,max=1800){return String(value||"").trim().slice(0,max);}
function normalize(value){return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("es").trim();}

export const communityAutomationSlashCommands=[
 new SlashCommandBuilder().setName("automessage").setDescription("Configure automatic replies by channel.").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand(s=>s.setName("add").setDescription("Create a phrase-based reply.").addChannelOption(o=>o.setName("channel").setDescription("Channel where the phrase will be detected.").addChannelTypes(0).setRequired(true)).addStringOption(o=>o.setName("phrase").setDescription("Phrase or word for Bixie to detect.").setMaxLength(100).setRequired(true)).addStringOption(o=>o.setName("response").setDescription("Custom reply; supports {user}, {server} and {role}.").setMaxLength(1600).setRequired(true)).addRoleOption(o=>o.setName("role").setDescription("Role Bixie will mention.").setRequired(false)))
  .addSubcommand(s=>s.setName("edit").setDescription("Edit an existing automatic reply without deleting its rule.")
    .addChannelOption(o=>o.setName("channel").setDescription("Channel where the rule is configured.").addChannelTypes(0).setRequired(true))
    .addStringOption(o=>o.setName("phrase").setDescription("Current phrase that triggers the reply.").setMaxLength(100).setRequired(true))
    .addStringOption(o=>o.setName("response").setDescription("New reply; supports {user}, {server} and {role}.").setMaxLength(1600).setRequired(true))
    .addRoleOption(o=>o.setName("role").setDescription("Role Bixie will mention; omit to remove the current mention.")))
  .addSubcommand(s=>s.setName("remove").setDescription("Remove a reply.").addStringOption(o=>o.setName("phrase").setDescription("Configured phrase.").setMaxLength(100).setRequired(true)))
  .addSubcommand(s=>s.setName("list").setDescription("View configured replies."))
].map(x=>x.toJSON());

export async function handleCommunityAutomationSlash(i){
 if(!i.isChatInputCommand()||i.commandName!=="automessage")return false;
 if(!i.guild||!admin(i)){await i.reply({content:"Necesitas el permiso Administrar servidor para configurar esto.",ephemeral:true});return true;}
 const d=guildData(i.guild.id),sub=i.options.getSubcommand();
 if(sub==="add"){
  const ch=i.options.getChannel("channel",true),trigger=clean(i.options.getString("phrase",true),100),response=clean(i.options.getString("response",true),1600),role=i.options.getRole("role"),key=normalize(trigger);
  if(!key){await i.reply({content:"La frase no puede estar vacía.",ephemeral:true});return true;}
  const old=d.autoMessages.find(x=>x.channelId===ch.id&&normalize(x.trigger)===key);
  if(old){old.response=response;old.roleId=role?.id||null;}else d.autoMessages.push({id:Date.now().toString(36),channelId:ch.id,trigger,response,roleId:role?.id||null});
  await save();await i.reply({content:"✅ Respuesta configurada en "+ch+" para **"+trigger+"**"+(role?" · Rol: "+role:"")+".",ephemeral:true});
 }else if(sub==="edit"){
  const channel=i.options.getChannel("channel",true),trigger=normalize(i.options.getString("phrase",true));
  const existing=d.autoMessages.find(x=>x.channelId===channel.id&&normalize(x.trigger)===trigger);
  if(!existing){await i.reply({content:"No encontré esa regla en el canal seleccionado. Usa /automessage list para revisar las reglas guardadas.",ephemeral:true});return true;}
  const response=clean(i.options.getString("response",true),1600),role=i.options.getRole("role");
  if(!response){await i.reply({content:"La respuesta no puede quedar vacía.",ephemeral:true});return true;}
  existing.response=response;existing.roleId=role?.id||null;existing.updatedAt=Date.now();await save();
  await i.reply({content:"✅ Respuesta automática actualizada para **"+existing.trigger+"** en "+channel+".",ephemeral:true});
 }else if(sub==="remove"){
  const trigger=normalize(i.options.getString("phrase",true)),before=d.autoMessages.length;
  d.autoMessages=d.autoMessages.filter(x=>normalize(x.trigger)!==trigger);await save();
  await i.reply({content:before===d.autoMessages.length?"No encontré esa frase.":"🗑️ Respuesta eliminada.",ephemeral:true});
 }else{
  await i.reply({embeds:[{color:0xE8A8D8,title:"💬 Respuestas automáticas",description:d.autoMessages.map((x,n)=>(n+1)+". **"+x.trigger+"** · <#"+x.channelId+"> · "+(x.roleId?"<@&"+x.roleId+">":"Sin rol")).join("\n")||"No hay respuestas configuradas."}],ephemeral:true});
 }
 return true;
}
const cooldowns=new Map();
export async function handleCommunityAutomationMessage(message){
 if(!message.guild||message.author.bot)return false;
 const d=guildData(message.guild.id),content=normalize(message.content);
 if(!content)return false;
 const rule=d.autoMessages.find(x=>x.channelId===message.channelId&&content.includes(normalize(x.trigger)));
 if(!rule)return false;
 const key=message.guild.id+":"+message.author.id+":"+rule.id,last=cooldowns.get(key)||0;
 if(Date.now()-last<30000)return false;
 cooldowns.set(key,Date.now());
 const roleMention=rule.roleId?"<@&"+rule.roleId+">":"";
 const body=clean(rule.response.replace(/\{user\}/gi,"<@"+message.author.id+">").replace(/\{server\}/gi,message.guild.name).replace(/\{role\}/gi,roleMention),1900);
 await message.reply({content:body,allowedMentions:{parse:[],users:[],roles:rule.roleId?[rule.roleId]:[]}}).catch(error=>console.error("[BIXIE][AUTOMESSAGE]",error.message));
 return false;
}
