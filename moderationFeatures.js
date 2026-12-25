import { getBixieSystemEmoji } from "./emojiLibrary.js";
import { BIXIE_COLORS, buildBixieFooterPayload } from "./bixiePresentation.js";
// ─────────────────────────────────────────────────────────────
// MÓDULO · Moderación, sanciones, reportes y registros.
// ─────────────────────────────────────────────────────────────
import fs from "node:fs";
import path from "node:path";
import { SlashCommandBuilder, PermissionFlagsBits, MessageFlags, EmbedBuilder, ChannelType, ActionRowBuilder, ChannelSelectMenuBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { getAutoModerationDashboardSettings, updateAutoModerationDashboardSettings } from "./automodFeatures.js";
import { collectDashboardFields } from "./dashboardInput.js";

const FILE = path.resolve("./moderation-data.json");
function loadLocal(){try{return JSON.parse(fs.readFileSync(FILE,"utf8"));}catch{return {guilds:{}};}}
let store = isDatabaseReady() ? (await getStoredJson("moderation-data.json",null) ?? loadLocal()) : loadLocal();
store.guilds ||= {};
let moderationDbLoaded = isDatabaseReady();
async function ensureModerationStore(){if(moderationDbLoaded||!isDatabaseReady())return;const stored=await getStoredJson("moderation-data.json",null);if(stored&&typeof stored==="object"&&!Array.isArray(stored))store=stored;store.guilds ||= {};moderationDbLoaded=true;}
export async function initializeModerationStorage() { await ensureModerationStore(); return moderationDbLoaded; }
async function save(){if(isDatabaseReady())await setStoredJson("moderation-data.json",store);const tmp=FILE+".tmp";fs.writeFileSync(tmp,JSON.stringify(store,null,2));fs.renameSync(tmp,FILE);}
function dataFor(id){store.guilds[id] ||= {cases:[],warnings:[],logChannelId:null,nextCase:1};const d=store.guilds[id];d.cases ||= [];d.warnings ||= [];d.warnings=d.warnings.filter(item=>!item.expiresAt||Number(item.expiresAt)>Date.now());d.nextCase ||= 1;return d;}
const cmd=new SlashCommandBuilder().setName("mod")
.setDescription("Abre las herramientas de moderación, protección y registros del servidor.")
.setDefaultMemberPermissions(
  PermissionFlagsBits.ManageGuild |
  PermissionFlagsBits.ModerateMembers |
  PermissionFlagsBits.KickMembers |
  PermissionFlagsBits.BanMembers |
  PermissionFlagsBits.ManageMessages |
  PermissionFlagsBits.ManageChannels |
  PermissionFlagsBits.ManageNicknames |
  PermissionFlagsBits.ManageRoles
)
.addSubcommand(s=>s.setName("warn").setDescription("Registra una advertencia para un miembro y guarda el motivo.").addUserOption(o=>o.setName("user").setDescription("Miembro al que se aplica la acción.").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Motivo de la acción.").setMaxLength(500).setRequired(true)))
.addSubcommand(s=>s.setName("warnings").setDescription("Consulta las advertencias activas de un miembro.").addUserOption(o=>o.setName("user").setDescription("Miembro al que se aplica la acción.").setRequired(true)))
.addSubcommand(s=>s.setName("clear-warnings").setDescription("Elimina las advertencias registradas de un miembro.").addUserOption(o=>o.setName("user").setDescription("Miembro al que se aplica la acción.").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Motivo administrativo de la limpieza.").setMaxLength(300)))
.addSubcommand(s=>s.setName("timeout").setDescription("Aplica una restricción temporal a un miembro.").addUserOption(o=>o.setName("user").setDescription("Miembro al que se aplica la acción.").setRequired(true)).addIntegerOption(o=>o.setName("minutes").setDescription("Duración en minutos (1–40.320).").setMinValue(1).setMaxValue(40320).setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Motivo de la acción.").setMaxLength(500)))
.addSubcommand(s=>s.setName("untimeout").setDescription("Retira la restricción temporal de un miembro.").addUserOption(o=>o.setName("user").setDescription("Miembro al que se aplica la acción.").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Motivo de la acción.").setMaxLength(300)))
.addSubcommand(s=>s.setName("kick").setDescription("Expulsa a un miembro del servidor.").addUserOption(o=>o.setName("user").setDescription("Miembro al que se aplica la acción.").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Motivo de la acción.").setMaxLength(500).setRequired(true)))
.addSubcommand(s=>s.setName("ban").setDescription("Banea una cuenta e indica el motivo de la medida.").addUserOption(o=>o.setName("user").setDescription("Cuenta de Discord que se desea banear.").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Motivo de la acción.").setMaxLength(500).setRequired(true)).addIntegerOption(o=>o.setName("days").setDescription("Días de mensajes previos que se eliminarán (0–7).").setMinValue(0).setMaxValue(7)))
.addSubcommand(s=>s.setName("unban").setDescription("Retira un baneo usando el ID de Discord.").addStringOption(o=>o.setName("user_id").setDescription("ID numérico de la cuenta de Discord.").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Motivo de la acción.").setMaxLength(300)))
.addSubcommand(s=>s.setName("purge").setDescription("Elimina mensajes recientes del canal, opcionalmente filtrados por autor.").addIntegerOption(o=>o.setName("amount").setDescription("Cantidad de mensajes (1–1.000).").setMinValue(1).setMaxValue(1000).setRequired(true)).addUserOption(o=>o.setName("user").setDescription("Filter by author.")))
.addSubcommand(s=>s.setName("purgeall").setDescription("Limpia el historial de mensajes accesible del canal actual."))
.addSubcommand(s=>s.setName("slowmode").setDescription("Ajusta el intervalo mínimo entre mensajes del canal.").addIntegerOption(o=>o.setName("seconds").setDescription("Duración en segundos (0–21.600).").setMinValue(0).setMaxValue(21600).setRequired(true)).addChannelOption(o=>o.setName("channel").setDescription("Canal de destino; por defecto, el actual.").addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement)))
.addSubcommand(s=>s.setName("lock").setDescription("Bloquea temporalmente el envío de mensajes en un canal.").addChannelOption(o=>o.setName("channel").setDescription("Canal de destino; por defecto, el actual.").addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement)).addStringOption(o=>o.setName("reason").setDescription("Motivo de la acción.").setMaxLength(300)))
.addSubcommand(s=>s.setName("unlock").setDescription("Retira el bloqueo de mensajes del canal.").addChannelOption(o=>o.setName("channel").setDescription("Canal de destino; por defecto, el actual.").addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement)))
.addSubcommand(s=>s.setName("nick").setDescription("Cambia el apodo visible de un miembro.").addUserOption(o=>o.setName("user").setDescription("Miembro al que se aplica la acción.").setRequired(true)).addStringOption(o=>o.setName("nickname").setDescription("Nuevo apodo (máximo 32 caracteres).").setMaxLength(32).setRequired(true)))
.addSubcommand(s=>s.setName("reset-nick").setDescription("Restaura el nombre original de un miembro.").addUserOption(o=>o.setName("user").setDescription("Miembro al que se aplica la acción.").setRequired(true)))
.addSubcommand(s=>s.setName("modlog").setDescription("Selecciona el canal que recibirá los registros de moderación.").addChannelOption(o=>o.setName("channel").setDescription("Canal de texto para el registro.").addChannelTypes(ChannelType.GuildText).setRequired(true)))
.addSubcommand(s=>s.setName("case").setDescription("Consulta los detalles de un caso de moderación.").addIntegerOption(o=>o.setName("number").setDescription("Número del caso que quieres consultar.").setMinValue(1).setRequired(true)))
;
const reportCommand = new SlashCommandBuilder().setName("report")
 .setDescription("Envía un reporte privado al equipo de moderación.")
 .addStringOption(o=>o.setName("reason").setDescription("Describe brevemente lo ocurrido.").setMinLength(8).setMaxLength(1000).setRequired(true))
 .addUserOption(o=>o.setName("user").setDescription("Miembro relacionado con el reporte; opcional.").setRequired(false));

export const moderationSlashCommands=[
 cmd.toJSON(),
 reportCommand.toJSON()
];

export const purgeSlashCommands = [
 new SlashCommandBuilder().setName("purge").setDescription("Limpia una cantidad de mensajes recientes del canal actual.")
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
  .addIntegerOption(o=>o.setName("cantidad").setDescription("Cantidad de mensajes que quieres eliminar (1–1.000).").setMinValue(1).setMaxValue(1000).setRequired(true))
  .addUserOption(o=>o.setName("usuario").setDescription("Limita la limpieza a los mensajes de este usuario.")),
 new SlashCommandBuilder().setName("purgeall").setDescription("Elimina todo el historial de mensajes del canal actual.")
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
].map(command=>command.toJSON());

async function deleteMessagesRegardlessOfAge(channel, messages) {
 const list=[...messages];
 const cutoff=Date.now()-14*24*60*60*1000+5000;
 const recent=list.filter(message=>message.createdTimestamp>cutoff);
 const old=list.filter(message=>message.createdTimestamp<=cutoff);
 let deleted=0;
 for(let offset=0;offset<recent.length;offset+=100){
  const batch=recent.slice(offset,offset+100);
  if(!batch.length)continue;
  try{
   if(batch.length===1){await batch[0].delete();deleted++;}
   else deleted+=(await channel.bulkDelete(batch,true)).size;
  }catch{
   for(let i=0;i<batch.length;i+=10){
    const results=await Promise.allSettled(batch.slice(i,i+10).map(message=>message.delete()));
    deleted+=results.filter(result=>result.status==="fulfilled").length;
   }
  }
 }
 for(let offset=0;offset<old.length;offset+=10){
  const results=await Promise.allSettled(old.slice(offset,offset+10).map(message=>message.delete()));
  deleted+=results.filter(result=>result.status==="fulfilled").length;
 }
 return deleted;
}

const requiredPerm={
 warn:PermissionFlagsBits.ModerateMembers,warnings:PermissionFlagsBits.ModerateMembers,"clear-warnings":PermissionFlagsBits.ModerateMembers,
 timeout:PermissionFlagsBits.ModerateMembers,untimeout:PermissionFlagsBits.ModerateMembers,kick:PermissionFlagsBits.KickMembers,
 ban:PermissionFlagsBits.BanMembers,unban:PermissionFlagsBits.BanMembers,purge:PermissionFlagsBits.ManageMessages,purgeall:PermissionFlagsBits.ManageMessages,
 slowmode:PermissionFlagsBits.ManageChannels,lock:PermissionFlagsBits.ManageChannels,unlock:PermissionFlagsBits.ManageChannels,
 nick:PermissionFlagsBits.ManageNicknames,"reset-nick":PermissionFlagsBits.ManageNicknames,
 "role-add":PermissionFlagsBits.ManageRoles,"role-remove":PermissionFlagsBits.ManageRoles,
 modlog:PermissionFlagsBits.ManageGuild,panel:PermissionFlagsBits.ManageGuild,automod:PermissionFlagsBits.ManageGuild,case:PermissionFlagsBits.ModerateMembers
};
const has=(interaction,p)=>Boolean(interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)||interaction.memberPermissions?.has(p));
function createCase(d,action,targetId,moderatorId,reason,extra={}){const entry={id:d.nextCase++,action,targetId:String(targetId),moderatorId:String(moderatorId),reason:String(reason||"Sin motivo indicado").slice(0,500),createdAt:new Date().toISOString(),...extra};d.cases.push(entry);if(d.cases.length>1000)d.cases.splice(0,d.cases.length-1000);return entry;}
async function log(guild,d,entry){if(!d.logChannelId)return;const ch=await guild.channels.fetch(d.logChannelId).catch(()=>null);if(!ch?.isTextBased?.()||!ch.send)return;const e=new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle(getBixieSystemEmoji("moderation","📋")+" Registro de moderación · Caso #"+entry.id).setThumbnail("https://bixie.go.altare.global/assets/molly-companion.webp").addFields({name:"Acción",value:entry.action,inline:true},{name:"Usuario / recurso",value:String(entry.targetId),inline:true},{name:"Moderador",value:"<@"+entry.moderatorId+">",inline:true},{name:"Motivo",value:entry.reason}).setTimestamp(new Date(entry.createdAt)).setFooter(buildBixieFooterPayload("Bixie · Registro de moderación", "moderation"));await ch.send({embeds:[e],allowedMentions:{parse:[]}}).catch(()=>{});}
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
 const entry=await record(guild,d,action,targetId,actorId||guild.client.user.id,reason||"Acción automática de Bixie");
 d.automodActionsTotal=Math.max(0,Number(d.automodActionsTotal)||0)+1;
 if(String(action).includes("AutoMod")&&String(action).includes("Mensaje retirado")){
  const now=Date.now();
  d.warnings=d.warnings.filter(item=>!item.expiresAt||Number(item.expiresAt)>now);
  d.warnings.push({caseId:entry.id,userId:String(targetId),reason:String(reason||"Infracción de AutoMod").slice(0,500),source:"automod",createdAt:entry.createdAt,expiresAt:now+30*24*60*60*1000});
  if(d.warnings.length>2000)d.warnings.splice(0,d.warnings.length-2000);
  await save();
 }
 return entry;
}



function securityPanelEmbed(guild,d,view="actions",auto=null){
 if(view==="automod"){
  const s=auto||getAutoModerationDashboardSettings(guild.id);
  const waveActionLabel=value=>value==="timeout_actor"?"Timeout al responsable":value==="ban_actor"?"Ban al responsable":"Solo alerta";
  return new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle(getBixieSystemEmoji("security","🛡️")+" Bixie · Seguridad del servidor")
   .setDescription("Desde aquí puedes revisar las protecciones del servidor y ajustar cómo responde Bixie ante spam, enlaces, raids y otras situaciones.")
   .addFields(
    {name:"Estado general",value:s.enabled?"Activo":"Pausado",inline:true},
    {name:"No proteger al staff",value:s.noStaffProtection?"Activado · el staff también queda sujeto a las respuestas automáticas":"Desactivado · se omiten filtros y anti-raid para el staff",inline:true},
    {name:"Anti-raid",value:s.raidEnabled?"Activo":"Pausado",inline:true},
    {name:"Filtros",value:["Invitaciones: "+(s.invites?"ON":"OFF"),"Enlaces: "+(s.links?"ON":"OFF"),"Menciones: "+(s.mentions?"ON":"OFF"),"Mayúsculas: "+(s.caps?"ON":"OFF"),"Spam: "+(s.spam?"ON":"OFF")].join("\n")},
    {name:"Límites",value:"Menciones: "+s.maxMentions+" · Spam: "+s.spamMessages+" en "+s.windowSeconds+" s · Timeout: "+s.timeoutMinutes+" min"},
    {name:"Protección anti-raid",value:s.raidThreshold+" entradas / "+s.raidWindowSeconds+" s · cuentas < "+s.raidAccountAgeHours+" h · "+(s.raidAction==="timeout"?"Timeout "+s.raidTimeoutMinutes+" min":s.raidAction==="kick"?"Expulsar":s.raidAction==="ban"?"Banear":"Solo alerta")},
    {name:"Olas de acciones masivas",value:[["Baneos",s.banWaveEnabled],["Desbaneos",s.unbanWaveEnabled],["Expulsiones",s.kickWaveEnabled],["Timeouts",s.timeoutWaveEnabled],["Quitar timeouts",s.untimeoutWaveEnabled]].map(([name,on])=>name+": "+(on?"ON":"OFF")).join(" · ")+"\nAcciones: "+["banWaveAction","unbanWaveAction","kickWaveAction","timeoutWaveAction","untimeoutWaveAction"].map((key,index)=>["Baneos","Desbaneos","Expulsiones","Timeouts","Quitar timeouts"][index]+": "+waveActionLabel(s[key])).join(" · ")+"\nTimeout al responsable: "+s.waveActorTimeoutMinutes+" min"},
    {name:"Bots no verificados",value:(s.unverifiedBotAction==="kick"?"Expulsar si no está permitido":"Solo alertar")+" · "+s.allowedBotIds.length+" bots permitidos"},
    {name:"Spam de bots externos",value:(s.botSpamEnabled?"Activo · "+s.botSpamMessages+" mensajes / "+s.botSpamWindowSeconds+" s · "+(s.botSpamAction||"ban"):"Pausado")+" · responsable: "+(s.botSpamInviterAction||"alert")},
    {name:"Entrada de bots",value:"No autorizados: "+(s.botAdditionAction||"alert")},
    {name:"Excepciones y listas",value:(s.exemptRoles.length+" roles · "+s.exemptChannels.length+" canales excluidos · "+s.blockedWords.length+" palabras bloqueadas · "+s.allowedDomains.length+" dominios permitidos")}
   ).setFooter(buildBixieFooterPayload("Los cambios se guardan por servidor. Ajusta los límites desde el formulario.", "security"));
 }
 if(view==="logs"){
  return new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle(getBixieSystemEmoji("security","🛡️")+" Bixie · Seguridad del servidor")
   .setDescription("Registros y expedientes del servidor **"+guild.name+"**.")
   .addFields({name:"Canal de registros",value:d.logChannelId?"<#"+d.logChannelId+">":"No configurado",inline:true},{name:"Expedientes guardados",value:String(d.cases.length),inline:true},{name:"Siguiente número",value:"#"+d.nextCase,inline:true})
   .setFooter(buildBixieFooterPayload("Elige dónde quieres guardar los próximos registros.", "security"));
 }
 const autoSettings=auto||getAutoModerationDashboardSettings(guild.id);
 return new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle(getBixieSystemEmoji("security","🛡️")+" Bixie · Seguridad del servidor")
  .setDescription("Aquí tienes a mano las acciones de moderación, los registros y las herramientas de protección. Elige una sección en el menú para continuar.")
  .addFields({name:"Canal de registros",value:d.logChannelId?"<#"+d.logChannelId+">":"No configurado",inline:true},{name:"Expedientes guardados",value:String(d.cases.length),inline:true},{name:"AutoMod",value:autoSettings.enabled?"Activo":"Pausado",inline:true},{name:"Protección anti-raid",value:autoSettings.raidEnabled?"Activa":"Pausada",inline:true})
  .setFooter(buildBixieFooterPayload("Solo miembros con permisos de administración pueden abrir este centro.", "security"));
}
function securityViewRow(guildId,userId,view){
 return new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("molly_security_view:"+guildId+":"+userId).setPlaceholder("Centro de seguridad y moderación")
  .addOptions([
   {label:"Acciones manuales",value:"actions",description:"Advertencias, sanciones, canales y roles",default:view==="actions"},
   {label:"Protección automática",value:"automod",description:"Filtros, spam, enlaces y anti-raid",default:view==="automod"},
   {label:"Registros y expedientes",value:"logs",description:"Canal de logs y casos",default:view==="logs"},
   {label:"Alternar protección al staff",value:"toggle_no_staff_protection",description:"Activa o desactiva la protección para miembros del staff"},
   {label:"Volver al dashboard principal",value:"main_dashboard",description:"Regresa a la sección Seguridad del panel principal"}
  ]));
}
function securityPanelRows(guildId,userId,view="actions",auto=null){
 const actionButton=(action,label,style=ButtonStyle.Secondary)=>new ButtonBuilder().setCustomId("molly_mod_action:"+action+":"+userId).setLabel(label).setStyle(style);
 const navigation=securityViewRow(guildId,userId,view);
 if(view==="automod"){
  const s=auto||getAutoModerationDashboardSettings(guildId);
  const toggleItems=[
   ["enabled","AutoMod"],["invites","Invitaciones"],["links","Enlaces"],["mentions","Menciones"],["caps","Mayúsculas"],
   ["spam","Spam"],["raidEnabled","Anti-raid"],["banWaveEnabled","Ola de baneos"],["unbanWaveEnabled","Ola de desbaneos"],
   ["kickWaveEnabled","Ola de expulsiones"],["timeoutWaveEnabled","Ola de timeouts"],["untimeoutWaveEnabled","Quitar timeouts"],
   ["unverifiedBotAction","Bots no verificados"],["botSpamEnabled","Spam de bots"]
  ];
  const toggles=new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
   .setCustomId("molly_security_automod_options:"+guildId+":"+userId)
   .setPlaceholder("Selecciona un filtro o ajuste de protección")
   .addOptions([
    ...toggleItems.map(([key,label])=>({label:(label+": "+((key==="unverifiedBotAction"?s.unverifiedBotAction==="kick":Boolean(s[key]))?"ON":"OFF")).slice(0,100),value:key,description:"Activa o desactiva "+label.toLowerCase()})),
    {label:"Ajustar límites avanzados",value:"limits",description:"Edita umbrales de spam, menciones, anti-raid y timeouts"}
   ]));
  const waves=new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
   .setCustomId("molly_security_automod_waves:"+guildId+":"+userId)
   .setPlaceholder("Configurar respuesta de las olas de moderación")
   .addOptions([["banWaveAction","Baneos"],["unbanWaveAction","Desbaneos"],["kickWaveAction","Expulsiones"],["timeoutWaveAction","Timeouts"],["untimeoutWaveAction","Quitar timeouts"]].map(([key,label])=>{
    const action=s[key]||"alert",caption=action==="timeout_actor"?"Timeout":action==="ban_actor"?"Ban":"Alerta";
    return {label:(label+": "+caption).slice(0,100),value:"waveAction_"+key,description:"Cambia la respuesta automática de esta ola"};
   })));
  return [navigation,toggles,waves];
 }
 if(view==="logs"){
  return [navigation,
   new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("molly_modlog_select:"+guildId+":"+userId).setPlaceholder("Selecciona el canal de registros").setChannelTypes(ChannelType.GuildText).setMinValues(1).setMaxValues(1)),
   new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_modlog_refresh:"+guildId+":"+userId).setLabel("Actualizar expedientes").setStyle(ButtonStyle.Primary))
  ];
 }
 const actions=[
  ["warn","Advertir","Registra una advertencia para un miembro"],
  ["timeout","Aplicar timeout","Pausa temporalmente a un miembro"],
  ["untimeout","Quitar timeout","Retira una pausa temporal"],
  ["kick","Expulsar","Retira a un miembro del servidor"],
  ["ban","Banear","Banea una cuenta del servidor"],
  ["unban","Desbanear","Retira un baneo usando el ID de Discord"],
  ["warnings","Ver advertencias","Consulta las advertencias de un miembro"],
  ["clear-warnings","Limpiar advertencias","Elimina las advertencias de un miembro"],
  ["purge","Limpiar mensajes","Elimina mensajes del canal actual"],
  ["slowmode","Configurar modo lento","Ajusta el intervalo entre mensajes"],
  ["lock","Bloquear canal","Impide que se envíen mensajes en un canal"],
  ["unlock","Desbloquear canal","Vuelve a permitir mensajes en un canal"],
  ["nick","Cambiar apodo","Edita el apodo visible de un miembro"],
  ["reset-nick","Quitar apodo","Restaura el nombre habitual de un miembro"],
  ["case","Consultar expediente","Muestra los detalles de un caso de moderación"]
 ];
 return [navigation,new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
  .setCustomId("molly_mod_action_menu:"+userId)
  .setPlaceholder("Selecciona una acción de moderación")
  .addOptions(actions.map(([value,label,description])=>({value,label,description}))))];
}
export async function openModerationPanel(interaction){
 if(!interaction.guild){await interaction.reply({content:"Este panel solo funciona dentro de un servidor.",flags: MessageFlags.Ephemeral});return true;}
 if(!has(interaction,PermissionFlagsBits.ManageGuild)){await interaction.reply({content:"Necesitas Gestionar servidor para abrir el panel de moderación.",flags: MessageFlags.Ephemeral});return true;}
 await ensureModerationStore();const d=dataFor(interaction.guild.id);
 const auto=getAutoModerationDashboardSettings(interaction.guild.id);await interaction.reply({embeds:[securityPanelEmbed(interaction.guild,d,"actions",auto)],components:securityPanelRows(interaction.guild.id,interaction.user.id,"actions",auto),flags: MessageFlags.Ephemeral});return true;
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
  if(i.guildId!==guildId||i.user.id!==ownerId){await i.reply({content:"Este centro pertenece a otra persona o servidor.",flags: MessageFlags.Ephemeral});return true;}
  if(!has(i,PermissionFlagsBits.ManageGuild)){await i.reply({content:"Necesitas Gestionar servidor.",flags: MessageFlags.Ephemeral});return true;}
  await ensureModerationStore();
  if(i.values[0]==="toggle_no_staff_protection"){
   const current=getAutoModerationDashboardSettings(guildId);
   await updateAutoModerationDashboardSettings(guildId,{noStaffProtection:!current.noStaffProtection});
   const d=dataFor(guildId),updated=getAutoModerationDashboardSettings(guildId);
   await i.update({embeds:[securityPanelEmbed(i.guild,d,"automod",updated)],components:securityPanelRows(guildId,ownerId,"automod",updated)});return true;
  }
  const view=["actions","automod","logs"].includes(i.values[0])?i.values[0]:"actions";
  const d=dataFor(guildId),auto=getAutoModerationDashboardSettings(guildId);
  await i.update({embeds:[securityPanelEmbed(i.guild,d,view,auto)],components:securityPanelRows(guildId,ownerId,view,auto)});return true;
 }
 if((i.isButton()&&i.customId.startsWith("molly_security_automod:"))||
   (i.isStringSelectMenu()&&(i.customId.startsWith("molly_security_automod_options:")||i.customId.startsWith("molly_security_automod_waves:")))){
  const parts=i.customId.split(":");
  const guildId=parts[1],ownerId=parts[2];
  const key=i.isButton()?parts.slice(3).join(":"):String(i.values?.[0]||"");
  if(i.guildId!==guildId||i.user.id!==ownerId){await i.reply({content:"Este centro pertenece a otra persona o servidor.",flags: MessageFlags.Ephemeral});return true;}
  if(!has(i,PermissionFlagsBits.ManageGuild)){await i.reply({content:"Necesitas Gestionar servidor para cambiar estos ajustes.",flags: MessageFlags.Ephemeral});return true;}
  const auto=getAutoModerationDashboardSettings(guildId);
  if(key==="limits"){
   const values=await collectDashboardFields(i,[
    {key:"mentions",label:"máximo de menciones",maxLength:2,prompt:"Escribe el máximo de menciones permitido (1 a 20). Actual: "+auto.maxMentions},
    {key:"spam",label:"mensajes para detectar spam",maxLength:2,prompt:"Escribe el umbral de mensajes para detectar spam (3 a 15). Actual: "+auto.spamMessages},
    {key:"window",label:"ventana de spam",maxLength:2,prompt:"Escribe la ventana de detección de spam en segundos (3 a 30). Actual: "+auto.windowSeconds},
    {key:"timeout",label:"timeout",maxLength:2,prompt:"Escribe el timeout en minutos (1 a 60). Actual: "+auto.timeoutMinutes},
    {key:"raid",label:"umbral anti-raid",maxLength:2,prompt:"Escribe cuántas entradas activan la alerta anti-raid (3 a 30). Actual: "+auto.raidThreshold},
     {key:"waveTimeout",label:"timeout al responsable",maxLength:5,prompt:"Escribe cuántos minutos debe durar el timeout de quien provoque una ola de moderación (1 a 40320). Actual: "+auto.waveActorTimeoutMinutes}
   ]);
   if(!values)return true;
   const ranges={mentions:[1,20,"maxMentions"],spam:[3,15,"spamMessages"],window:[3,30,"windowSeconds"],timeout:[1,60,"timeoutMinutes"],raid:[3,30,"raidThreshold"],waveTimeout:[1,40320,"waveActorTimeoutMinutes"]},patch={};
   for(const [field,[min,max,keyName]] of Object.entries(ranges)){const value=Number(values[field]);if(!Number.isInteger(value)||value<min||value>max){await i.followUp({content:"El valor de "+field+" debe estar entre "+min+" y "+max+".",flags: MessageFlags.Ephemeral}).catch(()=>{});return true;}patch[keyName]=value;}
   await updateAutoModerationDashboardSettings(guildId,patch);
   await ensureModerationStore();const d=dataFor(guildId),updated=getAutoModerationDashboardSettings(guildId);
   await i.editReply({embeds:[securityPanelEmbed(i.guild,d,"automod",updated)],components:securityPanelRows(guildId,ownerId,"automod",updated)}).catch(()=>{});
   await i.followUp({content:"Límites de protección automática guardados.",flags: MessageFlags.Ephemeral}).catch(()=>{});return true;
  }
  if(!["enabled","invites","links","mentions","caps","spam","noStaffProtection","raidEnabled","banWaveEnabled","unbanWaveEnabled","kickWaveEnabled","timeoutWaveEnabled","untimeoutWaveEnabled","unverifiedBotAction","botSpamEnabled","waveAction_banWaveAction","waveAction_unbanWaveAction","waveAction_kickWaveAction","waveAction_timeoutWaveAction","waveAction_untimeoutWaveAction"].includes(key)){await i.reply({content:"Control no reconocido.",flags: MessageFlags.Ephemeral});return true;}
   const waveActionFields=["banWaveAction","unbanWaveAction","kickWaveAction","timeoutWaveAction","untimeoutWaveAction"];
   if(key.startsWith("waveAction_")){
    const actionKey=key.slice("waveAction_".length);
    if(!waveActionFields.includes(actionKey)){await i.reply({content:"Configuración de ola no reconocida.",flags: MessageFlags.Ephemeral});return true;}
    const sequence=["alert","timeout_actor","ban_actor"],current=auto[actionKey]||"alert",next=sequence[(sequence.indexOf(current)+1)%sequence.length];
    await updateAutoModerationDashboardSettings(guildId,{[actionKey]:next});
    const d=await getModerationDashboardSettings(guildId),updated=getAutoModerationDashboardSettings(guildId);
    await i.update({embeds:[securityPanelEmbed(i.guild,d,"automod",updated)],components:securityPanelRows(guildId,ownerId,"automod",updated)});return true;
   }
   const patch=key==="unverifiedBotAction"?{unverifiedBotAction:auto.unverifiedBotAction==="kick"?"alert":"kick"}:{[key]:!auto[key]};
  await updateAutoModerationDashboardSettings(guildId,patch);
  await ensureModerationStore();const d=dataFor(guildId),updated=getAutoModerationDashboardSettings(guildId);
  await i.update({embeds:[securityPanelEmbed(i.guild,d,"automod",updated)],components:securityPanelRows(guildId,ownerId,"automod",updated)});return true;
 }


 if((i.isButton()&&i.customId.startsWith("molly_mod_action:"))||
   (i.isStringSelectMenu()&&i.customId.startsWith("molly_mod_action_menu:"))){
  const parts=i.customId.split(":");
  const action=i.isButton()?parts[1]:String(i.values?.[0]||"");
  const ownerId=i.isButton()?parts[2]:parts[1];
  if(i.user.id!==ownerId){await i.reply({content:"Este panel pertenece a otra persona.",flags: MessageFlags.Ephemeral});return true;}
  const permission=requiredPerm[action];
  if(!permission||!has(i,permission)){await i.reply({content:"No tienes el permiso de Discord necesario para esta acción.",flags: MessageFlags.Ephemeral});return true;}
  const fields=[];
  const channelAction=["lock","unlock","slowmode"].includes(action);
  fields.push({key:"target",label:"objetivo",maxLength:24,prompt:action==="purge"?"Escribe la cantidad de mensajes que quieres limpiar (1 a 100).":action==="unban"?"Escribe el ID de la cuenta que quieres desbanear.":action==="case"?"Escribe el número del expediente.":channelAction?"Escribe el ID del canal o «limpiar» para usar este canal.":"Escribe el ID o menciona al miembro."});
  if(!["warnings","case"].includes(action))fields.push({key:"reason",label:"motivo",maxLength:500,prompt:"Escribe el motivo (o «limpiar» para usar el motivo predeterminado)."});
  if(action==="timeout")fields.push({key:"minutes",label:"duración",maxLength:5,prompt:"Escribe la duración del timeout en minutos (1 a 40320)."});
  if(action==="ban")fields.push({key:"days",label:"días",maxLength:1,prompt:"Escribe los días de mensajes que se borrarán (0 a 7)."});
  if(action==="slowmode")fields.push({key:"seconds",label:"segundos",maxLength:5,prompt:"Escribe los segundos del modo lento (0 a 21600)."});
  if(action==="nick")fields.push({key:"nickname",label:"apodo",maxLength:32,prompt:"Escribe el nuevo apodo (máximo 32 caracteres)."});
  if(action==="role-add"||action==="role-remove")fields.push({key:"role",label:"ID del rol",maxLength:24,prompt:"Escribe el ID del rol que quieres asignar o retirar."});
  const values=await collectDashboardFields(i,fields);if(!values)return true;
  await ensureModerationStore();const d=dataFor(i.guild.id),raw=String(values.target||"").trim(),reason=String(values.reason||"").trim()||"Acción desde el dashboard";
  const reply=async content=>i.followUp({content,flags: MessageFlags.Ephemeral}).catch(()=>{});
  try{
   if(action==="case"){const entry=d.cases.find(x=>x.id===Number(raw));await reply(entry?"Caso #"+entry.id+"\nAcción: "+entry.action+"\nUsuario/recurso: "+entry.targetId+"\nModerador: <@"+entry.moderatorId+">\nMotivo: "+entry.reason+"\nFecha: <t:"+Math.floor(new Date(entry.createdAt).getTime()/1000)+":F>":"No existe el caso indicado.");return true;}
   if(action==="purge"){
    const amount=Number(raw);if(!Number.isInteger(amount)||amount<1||amount>100){await reply("Indica una cantidad entre 1 y 100.");return true;}
    const fetched=await i.channel.messages.fetch({limit:amount}),deleted=await deleteMessagesRegardlessOfAge(i.channel,fetched.values());
    const entry=await record(i.guild,d,"Limpieza de mensajes",i.channel.id,i.user.id,"Mensajes eliminados: "+deleted,{count:deleted});
    await reply("Se eliminaron "+deleted+" mensajes, incluidos los antiguos · Caso #"+entry.id+".");return true;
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
   if(channelAction){
    const channelId=raw.replace(/[<#>]/g,"")||i.channelId,channel=await i.guild.channels.fetch(channelId).catch(()=>null);
    if(!channel?.isTextBased()){await reply("No encontré un canal de texto válido.");return true;}
    if(action==="slowmode"){const seconds=Number(values.seconds);if(!Number.isInteger(seconds)||seconds<0||seconds>21600){await reply("El modo lento debe estar entre 0 y 21600 segundos.");return true;}await channel.setRateLimitPerUser(seconds,"Moderación por "+i.user.tag);}
    else await channel.permissionOverwrites.edit(i.guild.roles.everyone,{SendMessages:action==="unlock"?null:false},{reason});
    const entry=await record(i.guild,d,action==="slowmode"?"Modo lento · "+values.seconds+" s":action==="lock"?"Bloquear canal":"Desbloquear canal",channel.id,i.user.id,reason);
    await reply((action==="slowmode"?"Modo lento actualizado":action==="lock"?"Canal bloqueado":"Canal desbloqueado")+" en <#"+channel.id+"> · Caso #"+entry.id+".");return true;
   }
   const id=raw.replace(/[<@!>]/g,"");if(!/^\d{17,20}$/.test(id)){await reply("Escribe un ID de Discord válido o menciona al miembro.");return true;}
   if(action==="role-add"||action==="role-remove"){
    const target=await i.guild.members.fetch(id).catch(()=>null),role=await i.guild.roles.fetch(String(values.role||"").trim()).catch(()=>null),actor=await i.guild.members.fetch(i.user.id).catch(()=>null),bot=await i.guild.members.fetchMe().catch(()=>null);
    if(!target||!role||role.managed||role.id===i.guild.id||!actor||!bot||bot.roles.highest.comparePositionTo(role)<=0||actor.id!==i.guild.ownerId&&actor.roles.highest.comparePositionTo(role)<=0||target.id===i.guild.ownerId||actor.id!==i.guild.ownerId&&actor.roles.highest.comparePositionTo(target.roles.highest)<=0||bot.roles.highest.comparePositionTo(target.roles.highest)<=0){await reply("No puedo modificar ese rol o miembro por permisos o jerarquía.");return true;}
    await target.roles[action==="role-add"?"add":"remove"](role,reason);const entry=await record(i.guild,d,action==="role-add"?"Asignar rol":"Retirar rol",id,i.user.id,role.name,{roleId:role.id});await reply("Rol actualizado · Caso #"+entry.id+".");return true;
   }
   const target=await i.guild.members.fetch(id).catch(()=>null),actor=await i.guild.members.fetch(i.user.id).catch(()=>null),bot=await i.guild.members.fetchMe().catch(()=>null);
   if(!target){await reply("No encontré al miembro en este servidor.");return true;}
   if(!actor||target.id===actor.id||target.id===i.guild.ownerId||actor.id!==i.guild.ownerId&&actor.roles.highest.comparePositionTo(target.roles.highest)<=0||!bot||bot.roles.highest.comparePositionTo(target.roles.highest)<=0){await reply("No se puede actuar sobre ese miembro por permisos o jerarquía de roles.");return true;}
   if(action==="warn"){const entry=createCase(d,"Advertencia",id,i.user.id,reason);d.warnings.push({caseId:entry.id,userId:id,reason:entry.reason,createdAt:entry.createdAt});await save();await log(i.guild,d,entry);await target.send("Has recibido una advertencia en "+i.guild.name+". Motivo: "+reason).catch(()=>{});await reply("Advertencia registrada · Caso #"+entry.id+".");}
   else if(action==="timeout"||action==="untimeout"){const minutes=action==="timeout"?Number(values.minutes):0;if(action==="timeout"&&(!Number.isInteger(minutes)||minutes<1||minutes>40320)){await reply("La duración debe estar entre 1 y 40320 minutos.");return true;}await target.timeout(action==="timeout"?minutes*60000:null,reason);const entry=await record(i.guild,d,action==="timeout"?"Timeout · "+minutes+" min":"Retirar timeout",id,i.user.id,reason);await reply("Acción completada · Caso #"+entry.id+".");}
   else if(action==="kick"){await target.kick(reason);const entry=await record(i.guild,d,"Expulsión",id,i.user.id,reason);await reply("Miembro expulsado · Caso #"+entry.id+".");}
   else if(action==="ban"){const days=Number(values.days||0);if(!Number.isInteger(days)||days<0||days>7){await reply("Los días deben estar entre 0 y 7.");return true;}await i.guild.members.ban(id,{reason,deleteMessageSeconds:days*86400});const entry=await record(i.guild,d,"Baneo",id,i.user.id,reason,{deleteMessageDays:days});await reply("Cuenta baneada · Caso #"+entry.id+".");}
   else if(action==="nick"||action==="reset-nick"){const nickname=action==="reset-nick"?null:String(values.nickname||"");await target.setNickname(nickname,reason);const entry=await record(i.guild,d,action==="reset-nick"?"Quitar apodo":"Cambiar apodo",id,i.user.id,nickname||"Apodo retirado");await reply("Apodo actualizado · Caso #"+entry.id+".");}
   return true;
  }catch(error){console.error("[BIXIE][MODERATION]",error);await reply("No se pudo completar la acción. Revisa permisos, jerarquía y los datos.");return true;}
 }
if(!(i.isChannelSelectMenu()&&i.customId.startsWith("molly_modlog_select:"))&&!(i.isButton()&&i.customId.startsWith("molly_modlog_refresh:")))return false;
 const [,guildId,ownerId]=i.customId.split(":");
 if(i.guildId!==guildId||i.user.id!==ownerId){await i.reply({content:"Este panel pertenece a otra persona o servidor.",flags: MessageFlags.Ephemeral});return true;}
 if(!has(i,PermissionFlagsBits.ManageGuild)){await i.reply({content:"Necesitas Gestionar servidor.",flags: MessageFlags.Ephemeral});return true;}
 await ensureModerationStore();const d=dataFor(guildId);
 if(i.isChannelSelectMenu()){
  const channel=await i.guild.channels.fetch(i.values[0]).catch(()=>null);
  if(!channel||channel.type!==ChannelType.GuildText){await i.reply({content:"Selecciona un canal de texto de este servidor.",flags: MessageFlags.Ephemeral});return true;}
  d.logChannelId=channel.id;await save();
 }
 const auto=getAutoModerationDashboardSettings(guildId);await i.update({embeds:[securityPanelEmbed(i.guild,d,"logs",auto)],components:securityPanelRows(guildId,ownerId,"logs",auto)});return true;
}


export async function executeModerationDashboardAction(guild, actorId, action, input = {}) {
 await ensureModerationStore();
 const permission=requiredPerm[action];
 if(!permission)throw Object.assign(new Error("Acción de moderación no reconocida."),{status:400});
 const actor=await guild.members.fetch(String(actorId)).catch(()=>null);
 if(!actor)throw Object.assign(new Error("No pude comprobar tus permisos en este servidor."),{status:403});
 if(!actor.permissions.has(PermissionFlagsBits.Administrator)&&!actor.permissions.has(permission))throw Object.assign(new Error("No tienes el permiso de Discord necesario para esta acción."),{status:403});
 const d=dataFor(guild.id),reason=String(input.reason||"Acción desde el dashboard").trim().slice(0,500)||"Acción desde el dashboard";
 const id=String(input.targetId||"").replace(/[<@!>]/g,"").trim();
 const reply=async message=>({ok:true,message,cases:(await getModerationDashboardSettings(guild.id)).cases});
 const validId=value=>/^\d{17,20}$/.test(String(value||""));
 if(action==="case"){
  const entry=d.cases.find(x=>x.id===Number(input.caseNumber));
  return reply(entry?"Caso #"+entry.id+" · "+entry.action+" · Objetivo: "+entry.targetId+" · Motivo: "+entry.reason:"No existe el expediente indicado.");
 }
 if(action==="warnings"||action==="clear-warnings"){
  if(!validId(id))throw Object.assign(new Error("Introduce un ID de usuario válido."),{status:400});
  if(action==="warnings"){const rows=d.warnings.filter(x=>x.userId===id).slice(-15);return reply(rows.length?rows.map(x=>"Caso #"+x.caseId+": "+x.reason).join(" | "):"Este miembro no tiene advertencias registradas.");}
  const before=d.warnings.length;d.warnings=d.warnings.filter(x=>x.userId!==id);const entry=createCase(d,"Limpiar advertencias",id,actorId,reason,{removed:before-d.warnings.length});await save();await log(guild,d,entry);return reply("Se limpiaron "+entry.removed+" advertencias · Caso #"+entry.id+".");
 }
 if(action==="unban"){
  if(!validId(id))throw Object.assign(new Error("Introduce un ID de Discord válido."),{status:400});
  await guild.members.unban(id,reason);const entry=await record(guild,d,"Retirar baneo",id,actorId,reason);return reply("Baneo retirado · Caso #"+entry.id+".");
 }
 if(action==="purge"||action==="slowmode"||action==="lock"||action==="unlock"){
  const channelId=String(input.channelId||"").trim();
  const channel=channelId?await guild.channels.fetch(channelId).catch(()=>null):null;
  if(!channel||!channel.isTextBased()||channel.type===ChannelType.GuildVoice)throw Object.assign(new Error("Selecciona un canal de texto válido del servidor."),{status:400});
  if(action==="purge"){
   const amount=Number(input.amount);
   if(!Number.isInteger(amount)||amount<1||amount>100)throw Object.assign(new Error("La cantidad debe estar entre 1 y 100 mensajes."),{status:400});
   const fetched=await channel.messages.fetch({limit:amount}),filtered=[...fetched.values()].filter(x=>!input.filterUserId||x.author.id===String(input.filterUserId));
   const deleted=await deleteMessagesRegardlessOfAge(channel,filtered);
   const entry=await record(guild,d,"Limpieza de mensajes",channel.id,actorId,"Mensajes eliminados: "+deleted,{count:deleted});
   return reply("Se eliminaron "+deleted+" mensajes, incluidos los antiguos · Caso #"+entry.id+".");
  }
  if(action==="slowmode"){
   const seconds=Number(input.seconds);if(!Number.isInteger(seconds)||seconds<0||seconds>21600)throw Object.assign(new Error("El modo lento debe estar entre 0 y 21600 segundos."),{status:400});
   await channel.setRateLimitPerUser(seconds,reason);
  }else await channel.permissionOverwrites.edit(guild.roles.everyone,{SendMessages:action==="unlock"?null:false},{reason});
  const entry=await record(guild,d,action==="slowmode"?"Modo lento · "+input.seconds+" s":action==="lock"?"Bloquear canal":"Desbloquear canal",channel.id,actorId,reason);
  return reply("Acción aplicada en <#"+channel.id+"> · Caso #"+entry.id+".");
 }
 if(!validId(id))throw Object.assign(new Error("Introduce un ID de usuario válido."),{status:400});
 const target=await guild.members.fetch(id).catch(()=>null);
 if(!target)throw Object.assign(new Error("No encontré al miembro en este servidor."),{status:404});
 const bot=await guild.members.fetchMe().catch(()=>null);
 const needsHierarchy=["warn","timeout","untimeout","kick","ban","nick","reset-nick","role-add","role-remove"].includes(action);
 if(needsHierarchy&&(target.id===guild.ownerId||target.id===actor.id||!bot||bot.roles.highest.comparePositionTo(target.roles.highest)<=0||actor.id!==guild.ownerId&&actor.roles.highest.comparePositionTo(target.roles.highest)<=0))throw Object.assign(new Error("No se puede actuar sobre ese miembro por la jerarquía de roles."),{status:403});
 if(action==="warn"){
  const entry=createCase(d,"Advertencia",id,actorId,reason);d.warnings.push({caseId:entry.id,userId:id,reason:entry.reason,createdAt:entry.createdAt});await save();await log(guild,d,entry);await target.send("Has recibido una advertencia en "+guild.name+". Motivo: "+reason).catch(()=>{});return reply("Advertencia registrada · Caso #"+entry.id+".");
 }
 if(action==="timeout"||action==="untimeout"){
  const minutes=action==="timeout"?Number(input.minutes):0;if(action==="timeout"&&(!Number.isInteger(minutes)||minutes<1||minutes>40320))throw Object.assign(new Error("La duración debe estar entre 1 y 40320 minutos."),{status:400});
  await target.timeout(action==="timeout"?minutes*60000:null,reason);const entry=await record(guild,d,action==="timeout"?"Timeout · "+minutes+" min":"Retirar timeout",id,actorId,reason);return reply("Acción completada · Caso #"+entry.id+".");
 }
 if(action==="kick"){await target.kick(reason);const entry=await record(guild,d,"Expulsión",id,actorId,reason);return reply("Miembro expulsado · Caso #"+entry.id+".");}
 if(action==="ban"){const days=Number(input.days??0);if(!Number.isInteger(days)||days<0||days>7)throw Object.assign(new Error("Los días deben estar entre 0 y 7."),{status:400});await guild.members.ban(id,{reason,deleteMessageSeconds:days*86400});const entry=await record(guild,d,"Baneo",id,actorId,reason,{deleteMessageDays:days});return reply("Cuenta baneada · Caso #"+entry.id+".");}
 if(action==="nick"||action==="reset-nick"){const nickname=action==="reset-nick"?null:String(input.nickname||"").trim();if(action==="nick"&&(!nickname||nickname.length>32))throw Object.assign(new Error("El apodo debe tener entre 1 y 32 caracteres."),{status:400});await target.setNickname(nickname,reason);const entry=await record(guild,d,action==="reset-nick"?"Quitar apodo":"Cambiar apodo",id,actorId,nickname||"Apodo retirado");return reply("Apodo actualizado · Caso #"+entry.id+".");}
 if(action==="role-add"||action==="role-remove"){
  const roleId=String(input.roleId||"").trim(),role=validId(roleId)?await guild.roles.fetch(roleId).catch(()=>null):null;
  if(!role||role.managed||role.id===guild.id||!bot||bot.roles.highest.comparePositionTo(role)<=0||actor.id!==guild.ownerId&&actor.roles.highest.comparePositionTo(role)<=0)throw Object.assign(new Error("El rol no existe o está fuera de tu jerarquía o la de Bixie."),{status:403});
  await target.roles[action==="role-add"?"add":"remove"](role,reason);const entry=await record(guild,d,action==="role-add"?"Asignar rol":"Retirar rol",id,actorId,role.name,{roleId:role.id});return reply("Rol actualizado · Caso #"+entry.id+".");
 }
 throw Object.assign(new Error("Acción no implementada."),{status:400});
}

export async function handleModerationSlash(i){
 const standalonePurge=i.isChatInputCommand()&&["purge","purgeall"].includes(i.commandName);
 const standaloneAutoMod=i.isChatInputCommand()&&i.commandName==="automod";
 const standaloneReport=i.isChatInputCommand()&&i.commandName==="report";
 if(!i.isChatInputCommand()||(i.commandName!=="mod"&&!standalonePurge&&!standaloneAutoMod&&!standaloneReport))return false;
 if(!i.guild){await i.reply({content:"Este comando solo funciona dentro de un servidor.",flags: MessageFlags.Ephemeral});return true;}
 await ensureModerationStore();
 if(standaloneReport){
  const d=dataFor(i.guild.id);
  const reply=content=>i.reply({content,flags:MessageFlags.Ephemeral});
  const body=String(i.options.getString("reason",true)||"").trim();
  const related=i.options.getUser("user");
  if(body.length<8){await reply("Describe lo ocurrido con al menos 8 caracteres.");return true;}
  d.reportCooldowns ||= {};
  const now=Date.now(),last=Number(d.reportCooldowns[i.user.id])||0;
  if(now-last<60000){await reply("Ya enviaste un reporte hace poco. Espera un minuto antes de enviar otro.");return true;}
  if(!d.logChannelId){await reply("El equipo de moderación todavía no ha configurado su canal de registros. Puedes avisar directamente a un moderador.");return true;}
  const channel=await i.guild.channels.fetch(d.logChannelId).catch(()=>null);
  if(!channel?.isTextBased()||typeof channel.send!=="function"){await reply("El canal de registros configurado ya no está disponible. Avisa a un moderador.");return true;}
  const embed=new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle("Nuevo reporte de la comunidad")
   .setDescription(body.slice(0,1000))
   .addFields(
    {name:"Miembro relacionado",value:related?"<@"+related.id+">":"No especificado",inline:true},
    {name:"Reporte enviado por",value:"<@"+i.user.id+">",inline:true}
   ).setTimestamp();
  try{
   await channel.send({embeds:[embed],allowedMentions:{parse:[]}});
  }catch(error){
   console.error("[BIXIE][REPORT] No se pudo enviar el reporte:",error);
   await reply("No se pudo entregar el reporte al canal de moderación. Inténtalo más tarde.");
   return true;
  }
  d.reportCooldowns[i.user.id]=now;
  for(const [userId,at] of Object.entries(d.reportCooldowns))if(now-Number(at)>86400000)delete d.reportCooldowns[userId];
  await save();
  await reply("Tu reporte se envió de forma privada al equipo de moderación.");
  return true;
 }
 const sub=standalonePurge?i.commandName:standaloneAutoMod?"automod":i.options.getSubcommand(),permission=requiredPerm[sub];
 if(!permission||!has(i,permission)){await i.reply({content:"No tienes el permiso de Discord necesario para esta acción.",flags: MessageFlags.Ephemeral});return true;}
 const d=dataFor(i.guild.id);
 if(sub==="panel"){const auto=getAutoModerationDashboardSettings(i.guild.id);await i.reply({embeds:[securityPanelEmbed(i.guild,d,"actions",auto)],components:securityPanelRows(i.guild.id,i.user.id,"actions",auto),flags: MessageFlags.Ephemeral});return true;}
 if(sub==="automod"){const auto=getAutoModerationDashboardSettings(i.guild.id);await i.reply({embeds:[securityPanelEmbed(i.guild,d,"automod",auto)],components:securityPanelRows(i.guild.id,i.user.id,"automod",auto),flags: MessageFlags.Ephemeral});return true;}
 const user=i.options.getUser("user"),reason=i.options.getString("reason")||"Sin motivo indicado";
 const reply=async content=>{if(i.deferred||i.replied)await i.editReply({content});else await i.reply({content,flags: MessageFlags.Ephemeral});};
 const target=user?await i.guild.members.fetch(user.id).catch(()=>null):null;
 const bot=await i.guild.members.fetchMe().catch(()=>null),actor=await i.guild.members.fetch(i.user.id).catch(()=>null);
 try{
  if(["warn","timeout","untimeout","kick","ban","nick","reset-nick","role-add","role-remove"].includes(sub)){
   if(!target){await reply("No encontré al miembro en este servidor.");return true;}
   if(!actor){await reply("No pude comprobar tu rol dentro del servidor.");return true;}
   if(target.id===actor.id||target.id===i.guild.ownerId){await reply("No puedes aplicar esta acción a ese miembro.");return true;}
   if(actor.id!==i.guild.ownerId&&actor.roles.highest.comparePositionTo(target.roles.highest)<=0){await reply("Tu rol debe estar por encima del rol del miembro.");return true;}
   if(!bot||bot.roles.highest.comparePositionTo(target.roles.highest)<=0){await reply("El rol de Bixie debe estar por encima del rol del miembro.");return true;}
  }
  if(sub==="warn"){
   const entry=createCase(d,"Advertencia",user.id,i.user.id,reason);d.warnings.push({caseId:entry.id,userId:user.id,reason:entry.reason,createdAt:entry.createdAt});await save();await log(i.guild,d,entry);
   await user.send("Has recibido una advertencia en "+i.guild.name+". Motivo: "+reason).catch(()=>{});await reply("Advertencia registrada para <@"+user.id+"> · Caso #"+entry.id+".");
  }else if(sub==="warnings"){
   const rows=d.warnings.filter(x=>x.userId===user.id).slice(-15);await reply(rows.length?"Advertencias de <@"+user.id+">:\n"+rows.map(x=>"• Caso #"+x.caseId+" · "+x.reason+" · <t:"+Math.floor(new Date(x.createdAt).getTime()/1000)+":R>").join("\n"):"Este miembro no tiene advertencias registradas.");
  }else if(sub==="clear-warnings"){
   const before=d.warnings.length;d.warnings=d.warnings.filter(x=>x.userId!==user.id);const entry=createCase(d,"Limpiar advertencias",user.id,i.user.id,i.options.getString("reason")||"Limpieza administrativa",{removed:before-d.warnings.length});await save();await log(i.guild,d,entry);await reply("Se limpiaron "+entry.removed+" advertencias · Caso #"+entry.id+".");
  }else if(sub==="timeout"){
   const mins=i.options.getInteger("minutes",true);await target.timeout(mins*60000,reason);const e=await record(i.guild,d,"Timeout · "+mins+" min",user.id,i.user.id,reason);await reply("Timeout aplicado durante "+mins+" minutos · Caso #"+e.id+".");
  }else if(sub==="untimeout"){
   await target.timeout(null,reason);const e=await record(i.guild,d,"Retirar timeout",user.id,i.user.id,reason);await reply("Timeout retirado · Caso #"+e.id+".");
  }else if(sub==="kick"){
   await target.kick(reason);const e=await record(i.guild,d,"Expulsión",user.id,i.user.id,reason);await reply("Miembro expulsado · Caso #"+e.id+".");
  }else if(sub==="ban"){
   const days=i.options.getInteger("days")??0;await i.guild.members.ban(user.id,{reason,deleteMessageSeconds:days*86400});const e=await record(i.guild,d,"Baneo",user.id,i.user.id,reason,{deleteMessageDays:days});await reply("Cuenta baneada · Caso #"+e.id+".");
  }else if(sub==="unban"){
   const id=i.options.getString("user_id",true).trim();if(!/^\d{17,20}$/.test(id)){await reply("El ID de Discord no parece válido.");return true;}await i.guild.members.unban(id,reason);const e=await record(i.guild,d,"Retirar baneo",id,i.user.id,reason);await reply("Baneo retirado · Caso #"+e.id+".");
  }else if(sub==="purge"||sub==="purgeall"){
   const channel=i.channel,botPermissions=bot&&channel?.permissionsFor?.(bot);
   if(!channel?.isTextBased?.()||!channel.messages||!botPermissions?.has([PermissionFlagsBits.ViewChannel,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageMessages])){
    await reply("No puedo limpiar este canal. Comprueba que Bixie tenga Ver canal, Leer el historial y Gestionar mensajes.");return true;
   }
   const amount=sub==="purgeall"?Number.POSITIVE_INFINITY:(standalonePurge?i.options.getInteger("cantidad",true):i.options.getInteger("amount",true));
   const only=sub==="purge"?(standalonePurge?i.options.getUser("usuario"):i.options.getUser("user")):null;
   await i.deferReply({flags: MessageFlags.Ephemeral});
   const selected=[];let before=null,scanned=0,deletedCount=0;
   while((sub==="purgeall"||selected.length<amount)&&(sub==="purgeall"||scanned<1000)){
    const page=await channel.messages.fetch({limit:100,...(before?{before}:{})});
    if(!page.size)break;
    scanned+=page.size;before=page.last().id;
    const matches=[...page.values()].filter(message=>!only||message.author.id===only.id);
    if(sub==="purgeall")deletedCount+=await deleteMessagesRegardlessOfAge(channel,matches);
    else selected.push(...matches.slice(0,Math.max(0,amount-selected.length)));
    if(page.size<100)break;
   }
   if(sub==="purge")deletedCount=await deleteMessagesRegardlessOfAge(channel,selected);
   const entry=await record(i.guild,d,sub==="purgeall"?"Limpieza masiva de mensajes":"Limpieza de mensajes",channel.id,i.user.id,"Mensajes eliminados: "+deletedCount,{count:deletedCount,scanned,userId:only?.id||null});
   const who=only?" del usuario <@"+only.id+">":"";
   const limit=sub==="purgeall"?" Se revisaron "+scanned+" mensajes del historial.":(scanned>=1000&&selected.length<amount?" Se alcanzó el límite de 1.000 mensajes revisados.":"");
   await reply((sub==="purgeall"?"Purgeall terminado: ":"Limpieza terminada: ")+"se eliminaron **"+deletedCount+"** mensajes"+who+" · Caso #"+entry.id+"."+limit);
  }else if(sub==="slowmode"){
   const secs=i.options.getInteger("seconds",true),ch=i.options.getChannel("channel")||i.channel;await ch.setRateLimitPerUser(secs,"Moderación por "+i.user.tag);const e=await record(i.guild,d,"Modo lento · "+secs+" s",ch.id,i.user.id,"Canal #"+ch.name);await reply("Modo lento actualizado en <#"+ch.id+"> · Caso #"+e.id+".");
  }else if(sub==="lock"||sub==="unlock"){
   const ch=i.options.getChannel("channel")||i.channel;await ch.permissionOverwrites.edit(i.guild.roles.everyone,{SendMessages:sub==="unlock"?null:false},{reason:i.options.getString("reason")||"Moderación por "+i.user.tag});const e=await record(i.guild,d,sub==="lock"?"Bloquear canal":"Desbloquear canal",ch.id,i.user.id,reason);await reply((sub==="lock"?"Canal bloqueado":"Canal desbloqueado")+" · Caso #"+e.id+".");
  }else if(sub==="nick"||sub==="reset-nick"){
   const nick=sub==="reset-nick"?null:i.options.getString("nickname",true);await target.setNickname(nick,"Moderación por "+i.user.tag);const e=await record(i.guild,d,sub==="nick"?"Cambiar apodo":"Quitar apodo",user.id,i.user.id,nick||"Apodo retirado");await reply("Apodo actualizado · Caso #"+e.id+".");
  }else if(sub==="role-add"||sub==="role-remove"){
   const role=i.options.getRole("role",true);if(role.managed||role.id===i.guild.id||bot.roles.highest.comparePositionTo(role)<=0||(actor.id!==i.guild.ownerId&&actor.roles.highest.comparePositionTo(role)<=0)){await reply("No puedo modificar ese rol por su jerarquía o porque es administrado.");return true;}
   await target.roles[sub==="role-add"?"add":"remove"](role,"Moderación por "+i.user.tag);const e=await record(i.guild,d,sub==="role-add"?"Asignar rol":"Retirar rol",user.id,i.user.id,role.name,{roleId:role.id});await reply("Rol actualizado · Caso #"+e.id+".");
  }else if(sub==="modlog"){d.logChannelId=i.options.getChannel("channel",true).id;await save();await reply("Canal de registros configurado: <#"+d.logChannelId+">.");}
  else if(sub==="case"){const n=i.options.getInteger("number",true),e=d.cases.find(x=>x.id===n);await reply(e?"Caso #"+e.id+"\nAcción: "+e.action+"\nUsuario/recurso: "+e.targetId+"\nModerador: <@"+e.moderatorId+">\nMotivo: "+e.reason+"\nFecha: <t:"+Math.floor(new Date(e.createdAt).getTime()/1000)+":F>":"No existe el caso #"+n+".");}
 }catch(error){console.error("[BIXIE][MODERATION]",error);await reply("No se pudo completar la acción. Comprueba permisos, jerarquía de roles y que el miembro siga en el servidor.");}
 return true;
}
