import fs from "node:fs";
import path from "node:path";
import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ChannelType, ActionRowBuilder, ChannelSelectMenuBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { getAutoModerationDashboardSettings, updateAutoModerationDashboardSettings } from "./automodFeatures.js";

const FILE = path.resolve("./moderation-data.json");
function loadLocal(){try{return JSON.parse(fs.readFileSync(FILE,"utf8"));}catch{return {guilds:{}};}}
let store = isDatabaseReady() ? (await getStoredJson("moderation-data.json",null) ?? loadLocal()) : loadLocal();
store.guilds ||= {};
let moderationDbLoaded = isDatabaseReady();
async function ensureModerationStore(){if(moderationDbLoaded||!isDatabaseReady())return;const stored=await getStoredJson("moderation-data.json",null);if(stored&&typeof stored==="object"&&!Array.isArray(stored))store=stored;store.guilds ||= {};moderationDbLoaded=true;}
async function save(){if(isDatabaseReady())await setStoredJson("moderation-data.json",store);const tmp=FILE+".tmp";fs.writeFileSync(tmp,JSON.stringify(store,null,2));fs.renameSync(tmp,FILE);}
function dataFor(id){store.guilds[id] ||= {cases:[],warnings:[],logChannelId:null,nextCase:1};const d=store.guilds[id];d.cases ||= [];d.warnings ||= [];d.nextCase ||= 1;return d;}
const cmd=new SlashCommandBuilder().setName("mod").setDescription("Centro de moderación: sanciones, advertencias, canales y registros.")
.addSubcommand(s=>s.setName("warn").setDescription("Registrar una advertencia.").addUserOption(o=>o.setName("usuario").setDescription("Miembro").setRequired(true)).addStringOption(o=>o.setName("motivo").setDescription("Motivo").setMaxLength(500).setRequired(true)))
.addSubcommand(s=>s.setName("warnings").setDescription("Consultar advertencias de un miembro.").addUserOption(o=>o.setName("usuario").setDescription("Miembro").setRequired(true)))
.addSubcommand(s=>s.setName("clear-warnings").setDescription("Limpiar advertencias de un miembro.").addUserOption(o=>o.setName("usuario").setDescription("Miembro").setRequired(true)).addStringOption(o=>o.setName("motivo").setDescription("Motivo administrativo").setMaxLength(300)))
.addSubcommand(s=>s.setName("timeout").setDescription("Aplicar una pausa temporal.").addUserOption(o=>o.setName("usuario").setDescription("Miembro").setRequired(true)).addIntegerOption(o=>o.setName("minutos").setDescription("Duración (1–40320)").setMinValue(1).setMaxValue(40320).setRequired(true)).addStringOption(o=>o.setName("motivo").setDescription("Motivo").setMaxLength(500)))
.addSubcommand(s=>s.setName("untimeout").setDescription("Retirar una pausa temporal.").addUserOption(o=>o.setName("usuario").setDescription("Miembro").setRequired(true)).addStringOption(o=>o.setName("motivo").setDescription("Motivo").setMaxLength(300)))
.addSubcommand(s=>s.setName("kick").setDescription("Expulsar a un miembro.").addUserOption(o=>o.setName("usuario").setDescription("Miembro").setRequired(true)).addStringOption(o=>o.setName("motivo").setDescription("Motivo").setMaxLength(500).setRequired(true)))
.addSubcommand(s=>s.setName("ban").setDescription("Banear una cuenta.").addUserOption(o=>o.setName("usuario").setDescription("Cuenta").setRequired(true)).addStringOption(o=>o.setName("motivo").setDescription("Motivo").setMaxLength(500).setRequired(true)).addIntegerOption(o=>o.setName("dias").setDescription("Días de mensajes a borrar (0–7)").setMinValue(0).setMaxValue(7)))
.addSubcommand(s=>s.setName("unban").setDescription("Retirar un baneo por ID.").addStringOption(o=>o.setName("usuario_id").setDescription("ID de Discord").setRequired(true)).addStringOption(o=>o.setName("motivo").setDescription("Motivo").setMaxLength(300)))
.addSubcommand(s=>s.setName("purge").setDescription("Eliminar mensajes recientes.").addIntegerOption(o=>o.setName("cantidad").setDescription("Cantidad (1–1000)").setMinValue(1).setMaxValue(1000).setRequired(true)).addUserOption(o=>o.setName("usuario").setDescription("Filtrar por autor")))
.addSubcommand(s=>s.setName("slowmode").setDescription("Configurar el modo lento de un canal.").addIntegerOption(o=>o.setName("segundos").setDescription("0–21600 segundos").setMinValue(0).setMaxValue(21600).setRequired(true)).addChannelOption(o=>o.setName("canal").setDescription("Canal; por defecto el actual").addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement)))
.addSubcommand(s=>s.setName("lock").setDescription("Bloquear el envío de mensajes en un canal.").addChannelOption(o=>o.setName("canal").setDescription("Canal; por defecto el actual").addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement)).addStringOption(o=>o.setName("motivo").setDescription("Motivo").setMaxLength(300)))
.addSubcommand(s=>s.setName("unlock").setDescription("Desbloquear el envío de mensajes en un canal.").addChannelOption(o=>o.setName("canal").setDescription("Canal; por defecto el actual").addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement)))
.addSubcommand(s=>s.setName("nick").setDescription("Cambiar el apodo de un miembro.").addUserOption(o=>o.setName("usuario").setDescription("Miembro").setRequired(true)).addStringOption(o=>o.setName("apodo").setDescription("Nuevo apodo (máximo 32 caracteres)").setMaxLength(32).setRequired(true)))
.addSubcommand(s=>s.setName("reset-nick").setDescription("Quitar el apodo personalizado.").addUserOption(o=>o.setName("usuario").setDescription("Miembro").setRequired(true)))
.addSubcommand(s=>s.setName("role-add").setDescription("Asignar un rol a un miembro.").addUserOption(o=>o.setName("usuario").setDescription("Miembro").setRequired(true)).addRoleOption(o=>o.setName("rol").setDescription("Rol").setRequired(true)))
.addSubcommand(s=>s.setName("role-remove").setDescription("Retirar un rol a un miembro.").addUserOption(o=>o.setName("usuario").setDescription("Miembro").setRequired(true)).addRoleOption(o=>o.setName("rol").setDescription("Rol").setRequired(true)))
.addSubcommand(s=>s.setName("modlog").setDescription("Elegir el canal de registros.").addChannelOption(o=>o.setName("canal").setDescription("Canal de texto").addChannelTypes(ChannelType.GuildText).setRequired(true)))
.addSubcommand(s=>s.setName("case").setDescription("Consultar un expediente de moderación.").addIntegerOption(o=>o.setName("numero").setDescription("Número del caso").setMinValue(1).setRequired(true)))
.addSubcommand(s=>s.setName("panel").setDescription("Abrir el panel interactivo de registros de moderación."));
export const moderationSlashCommands=[cmd.toJSON()];

const requiredPerm={
 warn:PermissionFlagsBits.ModerateMembers,warnings:PermissionFlagsBits.ModerateMembers,"clear-warnings":PermissionFlagsBits.ModerateMembers,
 timeout:PermissionFlagsBits.ModerateMembers,untimeout:PermissionFlagsBits.ModerateMembers,kick:PermissionFlagsBits.KickMembers,
 ban:PermissionFlagsBits.BanMembers,unban:PermissionFlagsBits.BanMembers,purge:PermissionFlagsBits.ManageMessages,
 slowmode:PermissionFlagsBits.ManageChannels,lock:PermissionFlagsBits.ManageChannels,unlock:PermissionFlagsBits.ManageChannels,
 nick:PermissionFlagsBits.ManageNicknames,"reset-nick":PermissionFlagsBits.ManageNicknames,
 "role-add":PermissionFlagsBits.ManageRoles,"role-remove":PermissionFlagsBits.ManageRoles,
 modlog:PermissionFlagsBits.ManageGuild,panel:PermissionFlagsBits.ManageGuild,case:PermissionFlagsBits.ModerateMembers
};
const has=(interaction,p)=>Boolean(interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)||interaction.memberPermissions?.has(p));
function createCase(d,action,targetId,moderatorId,reason,extra={}){const entry={id:d.nextCase++,action,targetId:String(targetId),moderatorId:String(moderatorId),reason:String(reason||"Sin motivo indicado").slice(0,500),createdAt:new Date().toISOString(),...extra};d.cases.push(entry);if(d.cases.length>1000)d.cases.splice(0,d.cases.length-1000);return entry;}
async function log(guild,d,entry){if(!d.logChannelId)return;const ch=await guild.channels.fetch(d.logChannelId).catch(()=>null);if(!ch?.isTextBased?.()||!ch.send)return;const e=new EmbedBuilder().setColor(0xE8A8D8).setTitle("Registro de moderación · Caso #"+entry.id).addFields({name:"Acción",value:entry.action,inline:true},{name:"Usuario / recurso",value:String(entry.targetId),inline:true},{name:"Moderador",value:"<@"+entry.moderatorId+">",inline:true},{name:"Motivo",value:entry.reason}).setTimestamp(new Date(entry.createdAt));await ch.send({embeds:[e],allowedMentions:{parse:[]}}).catch(()=>{});}
async function record(guild,d,action,targetId,moderatorId,reason,extra={}){const entry=createCase(d,action,targetId,moderatorId,reason,extra);await save();await log(guild,d,entry);return entry;}
export async function getModerationDashboardSettings(guildId){
 await ensureModerationStore();const d=dataFor(String(guildId));
 return {logChannelId:d.logChannelId||"",nextCase:d.nextCase||1,cases:d.cases.slice(-30).reverse()};
}
export async function updateModerationLogChannel(guildId,channelId){
 await ensureModerationStore();const d=dataFor(String(guildId));d.logChannelId=channelId||null;await save();
 return {logChannelId:d.logChannelId||""};
}
export async function recordAutomaticModeration(guild, targetId, action, reason, actorId) {
 await ensureModerationStore();
 const d=dataFor(guild.id);
 const entry=await record(guild,d,action,targetId,actorId||guild.client.user.id,reason||"Acción automática de Molly");
 d.automodActionsTotal=Math.max(0,Number(d.automodActionsTotal)||0)+1;
 await save();
 return entry;
}



function securityPanelEmbed(guild,d,view="actions",auto=null){
 if(view==="automod"){
  const s=auto||getAutoModerationDashboardSettings(guild.id);
  return new EmbedBuilder().setColor(0xE8A8D8).setTitle("Molly · Centro de seguridad y moderación")
   .setDescription("Protección automática: configura filtros y anti-raid desde el mismo centro que las acciones manuales. Los filtros solo actúan cuando AutoMod está activado.")
   .addFields(
    {name:"Estado general",value:s.enabled?"Activo":"Pausado",inline:true},
    {name:"Anti-raid",value:s.raidEnabled?"Activo":"Pausado",inline:true},
    {name:"Filtros",value:["Invitaciones: "+(s.invites?"ON":"OFF"),"Enlaces: "+(s.links?"ON":"OFF"),"Menciones: "+(s.mentions?"ON":"OFF"),"Mayúsculas: "+(s.caps?"ON":"OFF"),"Spam: "+(s.spam?"ON":"OFF")].join("\n")},
    {name:"Límites",value:"Menciones: "+s.maxMentions+" · Spam: "+s.spamMessages+" en "+s.windowSeconds+" s · Timeout: "+s.timeoutMinutes+" min"},
    {name:"Protección anti-raid",value:s.raidThreshold+" entradas / "+s.raidWindowSeconds+" s · cuentas < "+s.raidAccountAgeHours+" h · "+(s.raidAction==="timeout"?"Timeout "+s.raidTimeoutMinutes+" min":"Solo alerta")},
    {name:"Excepciones y listas",value:(s.exemptRoles.length+" roles · "+s.exemptChannels.length+" canales excluidos · "+s.blockedWords.length+" palabras bloqueadas · "+s.allowedDomains.length+" dominios permitidos")}
   ).setFooter({text:"Los cambios se guardan por servidor. Ajusta los límites desde el formulario."});
 }
 if(view==="logs"){
  return new EmbedBuilder().setColor(0xE8A8D8).setTitle("Molly · Centro de seguridad y moderación")
   .setDescription("Registros y expedientes del servidor **"+guild.name+"**.")
   .addFields({name:"Canal de registros",value:d.logChannelId?"<#"+d.logChannelId+">":"No configurado",inline:true},{name:"Expedientes guardados",value:String(d.cases.length),inline:true},{name:"Siguiente número",value:"#"+d.nextCase,inline:true})
   .setFooter({text:"Selecciona un canal de texto para guardar los próximos registros."});
 }
 const autoSettings=auto||getAutoModerationDashboardSettings(guild.id);
 return new EmbedBuilder().setColor(0xE8A8D8).setTitle("Molly · Centro de seguridad y moderación")
  .setDescription("Administra sanciones manuales, advertencias, roles y canales. La protección automática y los registros están disponibles en las otras vistas de este mismo centro.")
  .addFields({name:"Canal de registros",value:d.logChannelId?"<#"+d.logChannelId+">":"No configurado",inline:true},{name:"Expedientes guardados",value:String(d.cases.length),inline:true},{name:"AutoMod",value:autoSettings.enabled?"Activo":"Pausado",inline:true},{name:"Protección anti-raid",value:autoSettings.raidEnabled?"Activa":"Pausada",inline:true})
  .setFooter({text:"Solo miembros con permisos de administración pueden abrir este centro."});
}
function securityViewRow(guildId,userId,view){
 return new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("molly_security_view:"+guildId+":"+userId).setPlaceholder("Centro de seguridad y moderación")
  .addOptions([
   {label:"Acciones manuales",value:"actions",description:"Advertencias, sanciones, canales y roles",default:view==="actions"},
   {label:"Protección automática",value:"automod",description:"Filtros, spam, enlaces y anti-raid",default:view==="automod"},
   {label:"Registros y expedientes",value:"logs",description:"Canal de logs y casos",default:view==="logs"}
  ]));
}
function securityPanelRows(guildId,userId,view="actions",auto=null){
 const actionButton=(action,label,style=ButtonStyle.Secondary)=>new ButtonBuilder().setCustomId("molly_mod_action:"+action+":"+userId).setLabel(label).setStyle(style);
 const navigation=securityViewRow(guildId,userId,view);
 if(view==="automod"){
  const s=auto||getAutoModerationDashboardSettings(guildId);
  const make=(key,label,active)=>new ButtonBuilder().setCustomId("molly_security_automod:"+guildId+":"+userId+":"+key).setLabel(label+": "+(active?"ON":"OFF")).setStyle(active?ButtonStyle.Success:ButtonStyle.Secondary);
  return [navigation,
   new ActionRowBuilder().addComponents(make("enabled","AutoMod",s.enabled),make("invites","Invitaciones",s.invites),make("links","Enlaces",s.links),make("mentions","Menciones",s.mentions),make("caps","Mayúsculas",s.caps)),
   new ActionRowBuilder().addComponents(make("spam","Spam",s.spam),make("raidEnabled","Anti-raid",s.raidEnabled),new ButtonBuilder().setCustomId("molly_security_automod:"+guildId+":"+userId+":limits").setLabel("Ajustar límites").setStyle(ButtonStyle.Primary))
  ];
 }
 if(view==="logs"){
  return [navigation,
   new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("molly_modlog_select:"+guildId+":"+userId).setPlaceholder("Selecciona el canal de registros").setChannelTypes(ChannelType.GuildText).setMinValues(1).setMaxValues(1)),
   new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_modlog_refresh:"+guildId+":"+userId).setLabel("Actualizar expedientes").setStyle(ButtonStyle.Primary))
  ];
 }
 return [navigation,
  new ActionRowBuilder().addComponents(actionButton("warn","Advertir"),actionButton("timeout","Timeout"),actionButton("untimeout","Quitar timeout"),actionButton("kick","Expulsar",ButtonStyle.Danger),actionButton("ban","Banear",ButtonStyle.Danger)),
  new ActionRowBuilder().addComponents(actionButton("unban","Desbanear"),actionButton("warnings","Ver advertencias"),actionButton("clear-warnings","Limpiar advertencias"),actionButton("purge","Limpiar mensajes",ButtonStyle.Danger),actionButton("slowmode","Modo lento")),
  new ActionRowBuilder().addComponents(actionButton("lock","Bloquear canal"),actionButton("unlock","Desbloquear canal"),actionButton("nick","Cambiar apodo"),actionButton("reset-nick","Quitar apodo"),actionButton("role-add","Asignar rol")),
  new ActionRowBuilder().addComponents(actionButton("role-remove","Retirar rol"),actionButton("case","Consultar caso"))
 ];
}
function moderationActionModal(action,userId){
 const labels={warn:"Advertir",timeout:"Aplicar timeout",untimeout:"Quitar timeout",kick:"Expulsar",ban:"Banear",unban:"Desbanear",warnings:"Ver advertencias","clear-warnings":"Limpiar advertencias",purge:"Limpiar mensajes",slowmode:"Modo lento",lock:"Bloquear canal",unlock:"Desbloquear canal",nick:"Cambiar apodo","reset-nick":"Quitar apodo","role-add":"Asignar rol","role-remove":"Retirar rol",case:"Consultar expediente"};
 const modal=new ModalBuilder().setCustomId("molly_mod_submit:"+action+":"+userId).setTitle(("Moderación · "+labels[action]).slice(0,45));
 const resourceLabel=action==="purge"?"Cantidad de mensajes (1–100)":action==="unban"?"ID de la cuenta baneada":action==="case"?"Número de expediente":["lock","unlock","slowmode"].includes(action)?"ID del canal (vacío = canal actual)":"ID o mención del miembro";
 const target=new TextInputBuilder().setCustomId("target").setLabel(resourceLabel).setStyle(TextInputStyle.Short).setRequired(!["lock","unlock","slowmode"].includes(action)).setMaxLength(24);
 const rows=[new ActionRowBuilder().addComponents(target)];
 if(!["warnings","case"].includes(action)) rows.push(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("reason").setLabel("Motivo (opcional)").setStyle(TextInputStyle.Paragraph).setRequired(false).setMaxLength(500)));
 if(action==="timeout") rows.push(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("minutes").setLabel("Duración en minutos (1–40320)").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(5)));
 if(action==="ban") rows.push(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("days").setLabel("Días de mensajes a borrar (0–7)").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(1)));
 if(action==="slowmode") rows.push(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("seconds").setLabel("Segundos de modo lento (0–21600)").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(5)));
 if(action==="nick") rows.push(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("nickname").setLabel("Nuevo apodo (máximo 32)").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(32)));
 if(action==="role-add"||action==="role-remove") rows.push(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("role").setLabel("ID del rol").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(24)));
 return modal.addComponents(...rows);
}

export async function openModerationPanel(interaction){
 if(!interaction.guild){await interaction.reply({content:"Este panel solo funciona dentro de un servidor.",ephemeral:true});return true;}
 if(!has(interaction,PermissionFlagsBits.ManageGuild)){await interaction.reply({content:"Necesitas Gestionar servidor para abrir el panel de moderación.",ephemeral:true});return true;}
 await ensureModerationStore();const d=dataFor(interaction.guild.id);
 const auto=getAutoModerationDashboardSettings(interaction.guild.id);await interaction.reply({embeds:[securityPanelEmbed(interaction.guild,d,"actions",auto)],components:securityPanelRows(interaction.guild.id,interaction.user.id,"actions",auto),ephemeral:true});return true;
}
export async function handleModerationPrefix(message){
 if(!message.guild)return false;
 if(!message.member?.permissions?.has(PermissionFlagsBits.ManageGuild)&&!message.member?.permissions?.has(PermissionFlagsBits.Administrator)){await message.reply("Necesitas Gestionar servidor para abrir el panel de moderación.");return true;}
 await ensureModerationStore();const d=dataFor(message.guild.id);
 const auto=getAutoModerationDashboardSettings(message.guild.id);await message.reply({embeds:[securityPanelEmbed(message.guild,d,"actions",auto)],components:securityPanelRows(message.guild.id,message.author.id,"actions",auto)});
 return true;
}
export async function handleModerationComponent(i){
 if(i.isStringSelectMenu()&&i.customId.startsWith("molly_security_view:")){
  const [,guildId,ownerId]=i.customId.split(":");
  if(i.guildId!==guildId||i.user.id!==ownerId){await i.reply({content:"Este centro pertenece a otra persona o servidor.",ephemeral:true});return true;}
  if(!has(i,PermissionFlagsBits.ManageGuild)){await i.reply({content:"Necesitas Gestionar servidor.",ephemeral:true});return true;}
  const view=["actions","automod","logs"].includes(i.values[0])?i.values[0]:"actions";
  await ensureModerationStore();const d=dataFor(guildId),auto=getAutoModerationDashboardSettings(guildId);
  await i.update({embeds:[securityPanelEmbed(i.guild,d,view,auto)],components:securityPanelRows(guildId,ownerId,view,auto)});return true;
 }
 if(i.isButton()&&i.customId.startsWith("molly_security_automod:")){
  const [,guildId,ownerId,key]=i.customId.split(":");
  if(i.guildId!==guildId||i.user.id!==ownerId){await i.reply({content:"Este centro pertenece a otra persona o servidor.",ephemeral:true});return true;}
  if(!has(i,PermissionFlagsBits.ManageGuild)){await i.reply({content:"Necesitas Gestionar servidor para cambiar estos ajustes.",ephemeral:true});return true;}
  const auto=getAutoModerationDashboardSettings(guildId);
  if(key==="limits"){
   const modal=new ModalBuilder().setCustomId("molly_security_automod_modal:"+guildId+":"+ownerId).setTitle("Límites de protección automática");
   const fields=[["mentions","Máximo de menciones (1–20)",auto.maxMentions],["spam","Mensajes para detectar spam (3–15)",auto.spamMessages],["window","Ventana de spam (3–30 s)",auto.windowSeconds],["timeout","Timeout en minutos (1–60)",auto.timeoutMinutes],["raid","Entradas para detectar raid (3–30)",auto.raidThreshold]];
   modal.addComponents(...fields.map(([id,label,value])=>new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId(id).setLabel(label).setStyle(TextInputStyle.Short).setValue(String(value)).setRequired(true).setMaxLength(3))));
   await i.showModal(modal);return true;
  }
  if(!["enabled","invites","links","mentions","caps","spam","raidEnabled"].includes(key)){await i.reply({content:"Control no reconocido.",ephemeral:true});return true;}
  await updateAutoModerationDashboardSettings(guildId,{[key]:!auto[key]});
  await ensureModerationStore();const d=dataFor(guildId),updated=getAutoModerationDashboardSettings(guildId);
  await i.update({embeds:[securityPanelEmbed(i.guild,d,"automod",updated)],components:securityPanelRows(guildId,ownerId,"automod",updated)});return true;
 }
 if(i.isModalSubmit()&&i.customId.startsWith("molly_security_automod_modal:")){
  const [,guildId,ownerId]=i.customId.split(":");
  if(i.guildId!==guildId||i.user.id!==ownerId){await i.reply({content:"Este formulario pertenece a otra persona o servidor.",ephemeral:true});return true;}
  if(!has(i,PermissionFlagsBits.ManageGuild)){await i.reply({content:"Necesitas Gestionar servidor.",ephemeral:true});return true;}
  const ranges={mentions:[1,20,"maxMentions"],spam:[3,15,"spamMessages"],window:[3,30,"windowSeconds"],timeout:[1,60,"timeoutMinutes"],raid:[3,30,"raidThreshold"]},patch={};
  for(const [field,[min,max,key]] of Object.entries(ranges)){const value=Number(i.fields.getTextInputValue(field));if(!Number.isInteger(value)||value<min||value>max){await i.reply({content:"El valor de "+field+" debe estar entre "+min+" y "+max+".",ephemeral:true});return true;}patch[key]=value;}
  await updateAutoModerationDashboardSettings(guildId,patch);
  await i.reply({content:"Límites de protección automática guardados en el centro de seguridad y moderación.",ephemeral:true});return true;
 }

 if(i.isButton()&&i.customId.startsWith("molly_mod_action:")){
  const [,action,ownerId]=i.customId.split(":");
  if(i.user.id!==ownerId){await i.reply({content:"Este panel pertenece a otra persona.",ephemeral:true});return true;}
  const permission=requiredPerm[action];
  if(!permission||!has(i,permission)){await i.reply({content:"No tienes el permiso de Discord necesario para esta acción.",ephemeral:true});return true;}
  await i.showModal(moderationActionModal(action,ownerId));return true;
 }
 if(i.isModalSubmit()&&i.customId.startsWith("molly_mod_submit:")){
  const [,action,ownerId]=i.customId.split(":");
  if(i.user.id!==ownerId||!i.guild){await i.reply({content:"Este formulario ya no te pertenece o no está en un servidor.",ephemeral:true});return true;}
  const permission=requiredPerm[action];
  if(!permission||!has(i,permission)){await i.reply({content:"No tienes el permiso necesario para esta acción.",ephemeral:true});return true;}
  await ensureModerationStore();const d=dataFor(i.guild.id);
  const raw=i.fields.getTextInputValue("target").trim();
  let reason="Acción desde el dashboard";try{reason=i.fields.getTextInputValue("reason")||reason;}catch{}
  const reply=async content=>{if(i.deferred||i.replied)await i.editReply({content});else await i.reply({content,ephemeral:true});};
  try{
   if(action==="case"){
    const number=Number(raw),entry=d.cases.find(x=>x.id===number);
    await reply(entry?"Caso #"+entry.id+"\nAcción: "+entry.action+"\nUsuario/recurso: "+entry.targetId+"\nModerador: <@"+entry.moderatorId+">\nMotivo: "+entry.reason+"\nFecha: <t:"+Math.floor(new Date(entry.createdAt).getTime()/1000)+":F>":"No existe el caso indicado.");
    return true;
   }
   if(action==="purge"){
    const amount=Number(raw);if(!Number.isInteger(amount)||amount<1||amount>100){await reply("Indica una cantidad entre 1 y 100.");return true;}
    await i.deferReply({ephemeral:true});const fetched=await i.channel.messages.fetch({limit:amount});const deleted=await i.channel.bulkDelete(fetched,true);
    const entry=await record(i.guild,d,"Limpieza de mensajes",i.channel.id,i.user.id,"Mensajes eliminados: "+deleted.size,{count:deleted.size});
    await i.editReply({content:"Se eliminaron "+deleted.size+" mensajes recientes · Caso #"+entry.id+"."});return true;
   }
   if(action==="warnings"||action==="clear-warnings"){
    const id=raw.replace(/[<@!>]/g,"");if(!/^\d{17,20}$/.test(id)){await reply("Escribe un ID de Discord válido o menciona al miembro.");return true;}
    if(action==="warnings"){const list=d.warnings.filter(x=>x.userId===id).slice(-15);await reply(list.length?"Advertencias de <@"+id+">:\n"+list.map(x=>"• Caso #"+x.caseId+" · "+x.reason).join("\n"):"Este miembro no tiene advertencias registradas.");return true;}
    const before=d.warnings.length;d.warnings=d.warnings.filter(x=>x.userId!==id);const entry=createCase(d,"Limpiar advertencias",id,i.user.id,reason,{removed:before-d.warnings.length});await save();await log(i.guild,d,entry);await reply("Se limpiaron "+entry.removed+" advertencias · Caso #"+entry.id+".");return true;
   }
   if(action==="unban"){
    const id=raw.replace(/[<@!>]/g,"");if(!/^\d{17,20}$/.test(id)){await reply("Escribe un ID de Discord válido.");return true;}
    await i.guild.members.unban(id,reason);const entry=await record(i.guild,d,"Retirar baneo",id,i.user.id,reason);await reply("Baneo retirado · Caso #"+entry.id+".");return true;
   }
   if(["lock","unlock","slowmode"].includes(action)){
    const channelId=raw.replace(/[<#>]/g,"")||i.channelId,channel=await i.guild.channels.fetch(channelId).catch(()=>null);
    if(!channel||!channel.isTextBased()){await reply("No encontré un canal de texto válido.");return true;}
    if(action==="slowmode"){
     const seconds=Number(i.fields.getTextInputValue("seconds"));if(!Number.isInteger(seconds)||seconds<0||seconds>21600){await reply("El modo lento debe estar entre 0 y 21600 segundos.");return true;}
     await channel.setRateLimitPerUser(seconds,"Moderación por "+i.user.tag);
    }else await channel.permissionOverwrites.edit(i.guild.roles.everyone,{SendMessages:action==="unlock"?null:false},{reason:reason});
    const entry=await record(i.guild,d,action==="slowmode"?"Modo lento · "+i.fields.getTextInputValue("seconds")+" s":action==="lock"?"Bloquear canal":"Desbloquear canal",channel.id,i.user.id,reason);
    await reply((action==="slowmode"?"Modo lento actualizado":action==="lock"?"Canal bloqueado":"Canal desbloqueado")+" en <#"+channel.id+"> · Caso #"+entry.id+".");return true;
   }
   const id=raw.replace(/[<@!>]/g,"");if(!/^\d{17,20}$/.test(id)){await reply("Escribe un ID de Discord válido o menciona al miembro.");return true;}
   if(action==="role-add"||action==="role-remove"){
    const target=await i.guild.members.fetch(id).catch(()=>null),roleId=i.fields.getTextInputValue("role").trim(),role=await i.guild.roles.fetch(roleId).catch(()=>null);
    const actor=await i.guild.members.fetch(i.user.id).catch(()=>null),bot=await i.guild.members.fetchMe().catch(()=>null);
    if(!target||!role||role.managed||role.id===i.guild.id||!actor||!bot||bot.roles.highest.comparePositionTo(role)<=0||actor.id!==i.guild.ownerId&&actor.roles.highest.comparePositionTo(role)<=0||target.id===i.guild.ownerId||actor.id!==i.guild.ownerId&&actor.roles.highest.comparePositionTo(target.roles.highest)<=0||bot.roles.highest.comparePositionTo(target.roles.highest)<=0){await reply("No puedo modificar ese rol o miembro por permisos o jerarquía.");return true;}
    await target.roles[action==="role-add"?"add":"remove"](role,reason);const entry=await record(i.guild,d,action==="role-add"?"Asignar rol":"Retirar rol",id,i.user.id,role.name,{roleId:role.id});await reply("Rol actualizado · Caso #"+entry.id+".");return true;
   }
   const target=await i.guild.members.fetch(id).catch(()=>null),actor=await i.guild.members.fetch(i.user.id).catch(()=>null),bot=await i.guild.members.fetchMe().catch(()=>null);
   if(!target){await reply("No encontré al miembro en este servidor.");return true;}
   if(!actor||target.id===actor.id||target.id===i.guild.ownerId||actor.id!==i.guild.ownerId&&actor.roles.highest.comparePositionTo(target.roles.highest)<=0||!bot||bot.roles.highest.comparePositionTo(target.roles.highest)<=0){await reply("No se puede actuar sobre ese miembro por permisos o jerarquía de roles.");return true;}
   if(action==="warn"){
    const entry=createCase(d,"Advertencia",id,i.user.id,reason);d.warnings.push({caseId:entry.id,userId:id,reason:entry.reason,createdAt:entry.createdAt});await save();await log(i.guild,d,entry);await target.send("Has recibido una advertencia en "+i.guild.name+". Motivo: "+reason).catch(()=>{});await reply("Advertencia registrada · Caso #"+entry.id+".");
   }else if(action==="timeout"||action==="untimeout"){
    const minutes=action==="timeout"?Number(i.fields.getTextInputValue("minutes")):0;if(action==="timeout"&&(!Number.isInteger(minutes)||minutes<1||minutes>40320)){await reply("La duración debe estar entre 1 y 40320 minutos.");return true;}
    await target.timeout(action==="timeout"?minutes*60000:null,reason);const entry=await record(i.guild,d,action==="timeout"?"Timeout · "+minutes+" min":"Retirar timeout",id,i.user.id,reason);await reply("Acción completada · Caso #"+entry.id+".");
   }else if(action==="kick"){
    await target.kick(reason);const entry=await record(i.guild,d,"Expulsión",id,i.user.id,reason);await reply("Miembro expulsado · Caso #"+entry.id+".");
   }else if(action==="ban"){
    const days=Number(i.fields.getTextInputValue("days")||0);if(!Number.isInteger(days)||days<0||days>7){await reply("Los días deben estar entre 0 y 7.");return true;}
    await i.guild.members.ban(id,{reason,deleteMessageSeconds:days*86400});const entry=await record(i.guild,d,"Baneo",id,i.user.id,reason,{deleteMessageDays:days});await reply("Cuenta baneada · Caso #"+entry.id+".");
   }else if(action==="nick"||action==="reset-nick"){
    const nickname=action==="reset-nick"?null:i.fields.getTextInputValue("nickname");await target.setNickname(nickname,reason);const entry=await record(i.guild,d,action==="reset-nick"?"Quitar apodo":"Cambiar apodo",id,i.user.id,nickname||"Apodo retirado");await reply("Apodo actualizado · Caso #"+entry.id+".");
   }
   return true;
  }catch(error){console.error("[MOLLY][MODAL]",error);if(!i.replied&&!i.deferred)await i.reply({content:"No se pudo completar la acción. Revisa permisos, jerarquía y los datos.",ephemeral:true}).catch(()=>{});return true;}
 }
 if(!(i.isChannelSelectMenu()&&i.customId.startsWith("molly_modlog_select:"))&&!(i.isButton()&&i.customId.startsWith("molly_modlog_refresh:")))return false;
 const [,guildId,ownerId]=i.customId.split(":");
 if(i.guildId!==guildId||i.user.id!==ownerId){await i.reply({content:"Este panel pertenece a otra persona o servidor.",ephemeral:true});return true;}
 if(!has(i,PermissionFlagsBits.ManageGuild)){await i.reply({content:"Necesitas Gestionar servidor.",ephemeral:true});return true;}
 await ensureModerationStore();const d=dataFor(guildId);
 if(i.isChannelSelectMenu()){
  const channel=await i.guild.channels.fetch(i.values[0]).catch(()=>null);
  if(!channel||channel.type!==ChannelType.GuildText){await i.reply({content:"Selecciona un canal de texto de este servidor.",ephemeral:true});return true;}
  d.logChannelId=channel.id;await save();
 }
 const auto=getAutoModerationDashboardSettings(guildId);await i.update({embeds:[securityPanelEmbed(i.guild,d,"logs",auto)],components:securityPanelRows(guildId,ownerId,"logs",auto)});return true;
}

export async function handleModerationSlash(i){
 if(!i.isChatInputCommand()||i.commandName!=="mod")return false;
 if(!i.guild){await i.reply({content:"Este comando solo funciona dentro de un servidor.",ephemeral:true});return true;}
 await ensureModerationStore();
 const sub=i.options.getSubcommand(),permission=requiredPerm[sub];
 if(!permission||!has(i,permission)){await i.reply({content:"No tienes el permiso de Discord necesario para esta acción.",ephemeral:true});return true;}
 const d=dataFor(i.guild.id);
 if(sub==="panel"){const auto=getAutoModerationDashboardSettings(i.guild.id);await i.reply({embeds:[securityPanelEmbed(i.guild,d,"actions",auto)],components:securityPanelRows(i.guild.id,i.user.id,"actions",auto),ephemeral:true});return true;}
 const user=i.options.getUser("usuario"),reason=i.options.getString("motivo")||"Sin motivo indicado";
 const reply=async content=>{if(i.deferred||i.replied)await i.editReply({content});else await i.reply({content,ephemeral:true});};
 const target=user?await i.guild.members.fetch(user.id).catch(()=>null):null;
 const bot=await i.guild.members.fetchMe().catch(()=>null),actor=await i.guild.members.fetch(i.user.id).catch(()=>null);
 try{
  if(["warn","timeout","untimeout","kick","ban","nick","reset-nick","role-add","role-remove"].includes(sub)){
   if(!target){await reply("No encontré al miembro en este servidor.");return true;}
   if(!actor){await reply("No pude comprobar tu rol dentro del servidor.");return true;}
   if(target.id===actor.id||target.id===i.guild.ownerId){await reply("No puedes aplicar esta acción a ese miembro.");return true;}
   if(actor.id!==i.guild.ownerId&&actor.roles.highest.comparePositionTo(target.roles.highest)<=0){await reply("Tu rol debe estar por encima del rol del miembro.");return true;}
   if(!bot||bot.roles.highest.comparePositionTo(target.roles.highest)<=0){await reply("El rol de Molly debe estar por encima del rol del miembro.");return true;}
  }
  if(sub==="warn"){
   const entry=createCase(d,"Advertencia",user.id,i.user.id,reason);d.warnings.push({caseId:entry.id,userId:user.id,reason:entry.reason,createdAt:entry.createdAt});await save();await log(i.guild,d,entry);
   await user.send("Has recibido una advertencia en "+i.guild.name+". Motivo: "+reason).catch(()=>{});await reply("Advertencia registrada para <@"+user.id+"> · Caso #"+entry.id+".");
  }else if(sub==="warnings"){
   const rows=d.warnings.filter(x=>x.userId===user.id).slice(-15);await reply(rows.length?"Advertencias de <@"+user.id+">:\n"+rows.map(x=>"• Caso #"+x.caseId+" · "+x.reason+" · <t:"+Math.floor(new Date(x.createdAt).getTime()/1000)+":R>").join("\n"):"Este miembro no tiene advertencias registradas.");
  }else if(sub==="clear-warnings"){
   const before=d.warnings.length;d.warnings=d.warnings.filter(x=>x.userId!==user.id);const entry=createCase(d,"Limpiar advertencias",user.id,i.user.id,i.options.getString("motivo")||"Limpieza administrativa",{removed:before-d.warnings.length});await save();await log(i.guild,d,entry);await reply("Se limpiaron "+entry.removed+" advertencias · Caso #"+entry.id+".");
  }else if(sub==="timeout"){
   const mins=i.options.getInteger("minutos",true);await target.timeout(mins*60000,reason);const e=await record(i.guild,d,"Timeout · "+mins+" min",user.id,i.user.id,reason);await reply("Timeout aplicado durante "+mins+" minutos · Caso #"+e.id+".");
  }else if(sub==="untimeout"){
   await target.timeout(null,reason);const e=await record(i.guild,d,"Retirar timeout",user.id,i.user.id,reason);await reply("Timeout retirado · Caso #"+e.id+".");
  }else if(sub==="kick"){
   await target.kick(reason);const e=await record(i.guild,d,"Expulsión",user.id,i.user.id,reason);await reply("Miembro expulsado · Caso #"+e.id+".");
  }else if(sub==="ban"){
   const days=i.options.getInteger("dias")??0;await i.guild.members.ban(user.id,{reason,deleteMessageSeconds:days*86400});const e=await record(i.guild,d,"Baneo",user.id,i.user.id,reason,{deleteMessageDays:days});await reply("Cuenta baneada · Caso #"+e.id+".");
  }else if(sub==="unban"){
   const id=i.options.getString("usuario_id",true).trim();if(!/^\d{17,20}$/.test(id)){await reply("El ID de Discord no parece válido.");return true;}await i.guild.members.unban(id,reason);const e=await record(i.guild,d,"Retirar baneo",id,i.user.id,reason);await reply("Baneo retirado · Caso #"+e.id+".");
  }else if(sub==="purge"){
   await i.deferReply({ephemeral:true});const amount=i.options.getInteger("cantidad",true),only=i.options.getUser("usuario");const selected=[];let before=null,scanned=0;while(selected.length<amount&&scanned<1000){const page=await i.channel.messages.fetch({limit:Math.min(100,1000-scanned),...(before?{before}:{})});if(!page.size)break;scanned+=page.size;before=page.last().id;for(const msg of page.values())if(!only||msg.author.id===only.id)selected.push(msg);if(page.size<100)break;}let deletedCount=0;for(let offset=0;offset<Math.min(selected.length,amount);offset+=100){const batch=selected.slice(offset,Math.min(offset+100,amount));const result=await i.channel.bulkDelete(batch,true);deletedCount+=result.size;}const e=await record(i.guild,d,"Limpieza de mensajes",i.channel.id,i.user.id,"Mensajes eliminados: "+deletedCount,{count:deletedCount});await reply("Se eliminaron "+deletedCount+" mensajes recientes · Caso #"+e.id+".");
  }else if(sub==="slowmode"){
   const secs=i.options.getInteger("segundos",true),ch=i.options.getChannel("canal")||i.channel;await ch.setRateLimitPerUser(secs,"Moderación por "+i.user.tag);const e=await record(i.guild,d,"Modo lento · "+secs+" s",ch.id,i.user.id,"Canal #"+ch.name);await reply("Modo lento actualizado en <#"+ch.id+"> · Caso #"+e.id+".");
  }else if(sub==="lock"||sub==="unlock"){
   const ch=i.options.getChannel("canal")||i.channel;await ch.permissionOverwrites.edit(i.guild.roles.everyone,{SendMessages:sub==="unlock"?null:false},{reason:i.options.getString("motivo")||"Moderación por "+i.user.tag});const e=await record(i.guild,d,sub==="lock"?"Bloquear canal":"Desbloquear canal",ch.id,i.user.id,reason);await reply((sub==="lock"?"Canal bloqueado":"Canal desbloqueado")+" · Caso #"+e.id+".");
  }else if(sub==="nick"||sub==="reset-nick"){
   const nick=sub==="reset-nick"?null:i.options.getString("apodo",true);await target.setNickname(nick,"Moderación por "+i.user.tag);const e=await record(i.guild,d,sub==="nick"?"Cambiar apodo":"Quitar apodo",user.id,i.user.id,nick||"Apodo retirado");await reply("Apodo actualizado · Caso #"+e.id+".");
  }else if(sub==="role-add"||sub==="role-remove"){
   const role=i.options.getRole("rol",true);if(role.managed||role.id===i.guild.id||bot.roles.highest.comparePositionTo(role)<=0||(actor.id!==i.guild.ownerId&&actor.roles.highest.comparePositionTo(role)<=0)){await reply("No puedo modificar ese rol por su jerarquía o porque es administrado.");return true;}
   await target.roles[sub==="role-add"?"add":"remove"](role,"Moderación por "+i.user.tag);const e=await record(i.guild,d,sub==="role-add"?"Asignar rol":"Retirar rol",user.id,i.user.id,role.name,{roleId:role.id});await reply("Rol actualizado · Caso #"+e.id+".");
  }else if(sub==="modlog"){d.logChannelId=i.options.getChannel("canal",true).id;await save();await reply("Canal de registros configurado: <#"+d.logChannelId+">.");}
  else if(sub==="case"){const n=i.options.getInteger("numero",true),e=d.cases.find(x=>x.id===n);await reply(e?"Caso #"+e.id+"\nAcción: "+e.action+"\nUsuario/recurso: "+e.targetId+"\nModerador: <@"+e.moderatorId+">\nMotivo: "+e.reason+"\nFecha: <t:"+Math.floor(new Date(e.createdAt).getTime()/1000)+":F>":"No existe el caso #"+n+".");}
 }catch(error){console.error("[MOLLY][MODERATION]",error);await reply("No se pudo completar la acción. Comprueba permisos, jerarquía de roles y que el miembro siga en el servidor.");}
 return true;
}
