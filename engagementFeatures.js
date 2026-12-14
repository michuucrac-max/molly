import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { collectDashboardText, collectDashboardFields } from "./dashboardInput.js";
import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, ChannelSelectMenuBuilder, StringSelectMenuBuilder, EmbedBuilder, AttachmentBuilder,
  ModalBuilder, PermissionFlagsBits, TextInputBuilder, TextInputStyle,
  SlashCommandBuilder
} from "discord.js";

const FILE = path.resolve("./community-engagement.json");
function loadLocal() { try { const x=JSON.parse(fs.readFileSync(FILE,"utf8")); return x&&typeof x==="object"?x:{guilds:{}}; } catch { return {guilds:{}}; } }
const storedEngagement = isDatabaseReady() ? await getStoredJson("community-engagement.json", null) : null;
const store = storedEngagement && typeof storedEngagement === "object" ? storedEngagement : loadLocal();
store.guilds ||= {};
let pendingWrite = Promise.resolve();
function save(){
 const tmp=FILE+".tmp";
 try{
  fs.writeFileSync(tmp,JSON.stringify(store,null,2));
  fs.renameSync(tmp,FILE);
  if(isDatabaseReady()){
   const snapshot=structuredClone(store);
   pendingWrite=pendingWrite.catch(()=>{}).then(()=>setStoredJson("community-engagement.json",snapshot));
   pendingWrite.catch(e=>console.error("[MOLLY][DB] No se pudo guardar community-engagement.json:",e.message));
  }
  return true;
 }catch(e){try{fs.unlinkSync(tmp);}catch{}console.error("[MOLLY] No se pudo guardar community-engagement.json:",e);return false;}
}
export async function flushEngagementStorage(){await pendingWrite;}
function blankApplication(id,creatorId=null){const now=Date.now();return {id:id||crypto.randomBytes(6).toString("hex"),title:"Nuevo formulario",description:"Responde con sinceridad.",questions:[],submissions:[],sessions:{},channelId:null,responseChannelId:null,mode:"both",enabled:false,createdBy:creatorId,createdAt:now,updatedAt:now,lastActivityAt:now,panelMessageId:null};}
function guildData(id){
 store.guilds||={};store.guilds[id]||={application:blankApplication("legacy"),invites:{enabled:false,joins:{},leaves:{},inviterStats:{}}};
 const d=store.guilds[id];d.application||=blankApplication("legacy");d.application.questions||=[];d.application.submissions||=[];d.application.sessions||={};d.application.responseChannelId??=null;d.application.mode||="both";
 d.applications=Array.isArray(d.applications)?d.applications:[d.application];if(d.applications.length&&!d.applications.some(x=>x.id===d.application.id))d.applications.unshift(d.application);
 for(const f of d.applications){f.id||=crypto.randomBytes(6).toString("hex");f.questions||=[];f.submissions||=[];f.sessions||={};f.responseChannelId??=null;f.mode||="both";f.createdAt||=Date.now();f.updatedAt||=f.createdAt;f.lastActivityAt||=f.updatedAt;f.createdBy??=null;}
 if(d.applications.length){d.activeApplicationId||=d.application.id;d.application=d.applications.find(x=>x.id===d.activeApplicationId)||d.applications[0];d.activeApplicationId=d.application.id;}else{d.application=blankApplication(null,null);d.activeApplicationId=null;}
 d.invites||={enabled:false,joins:{},leaves:{},inviterStats:{}};d.invites.joins||={};d.invites.leaves||={};d.invites.inviterStats||={};return d;
}
function getApplication(guildId,formId){const d=guildData(String(guildId));return d.applications.find(x=>x.id===String(formId))||null;}
export function canManageApplicationForm(guildId,formId,userId,member){return Boolean(getApplication(String(guildId),formId)&&canManageApplications(member));}
function touchApplication(app){const now=Date.now();app.updatedAt=now;app.lastActivityAt=now;}
export function canManageApplications(member){const p=member?.permissions;return Boolean(p?.has(PermissionFlagsBits.Administrator)||p?.has(PermissionFlagsBits.ManageGuild)||p?.has(PermissionFlagsBits.ManageMessages)||p?.has(PermissionFlagsBits.ManageRoles)||p?.has(PermissionFlagsBits.ModerateMembers));}
const admin=i=>Boolean(i.memberPermissions?.has(PermissionFlagsBits.Administrator)||i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)||i.memberPermissions?.has(PermissionFlagsBits.ManageMessages)||i.memberPermissions?.has(PermissionFlagsBits.ManageRoles)||i.memberPermissions?.has(PermissionFlagsBits.ModerateMembers));
const em=(title,description)=>new EmbedBuilder().setColor(0xE8A8D8).setTitle(title).setDescription(description).setFooter({text:"Molly • Comunidad · Observatorio kitsune"});
const safe=(s,n=1000)=>String(s||"").slice(0,n);
function fill(template,member,inviter,invite,stats){return String(template||"").replace(/\{(member|username|userId|server|inviter|inviterId|inviteCode|inviteUses|inviterInvites|joins|leaves)\}/gi,(m,k)=>({member:"<@"+member.id+">",username:member.user.username,userId:member.id,server:member.guild.name,inviter:inviter?"<@"+inviter.id+">":"Desconocido",inviterId:inviter?.id||"desconocido",inviteCode:invite?.code||"desconocido",inviteUses:String(invite?.uses??"—"),inviterInvites:String(stats?.uses||0),joins:String(stats?.joins||0),leaves:String(stats?.leaves||0)})[k]??m);}
const inviteCache=new Map();
export const engagementSlashCommands=[
 new SlashCommandBuilder()
  .setName("apply")
  .setDescription("Administra los formularios y las postulaciones del servidor.")
  .setDefaultMemberPermissions(null)
  .addSubcommand(s=>s.setName("panel").setDescription("Abre el gestor y permite seleccionar un formulario."))
  .addSubcommand(s=>s.setName("create").setDescription("Crea un formulario y abre su editor.")
   .addStringOption(o=>o.setName("title").setDescription("Título del formulario.").setMaxLength(180).setRequired(false))
   .addStringOption(o=>o.setName("description").setDescription("Descripción del formulario.").setMaxLength(900).setRequired(false)))
  .addSubcommand(s=>s.setName("configure").setDescription("Configura los canales y la modalidad de respuesta.")
   .addChannelOption(o=>o.setName("channel").setDescription("Canal donde se publicará el formulario.").addChannelTypes(ChannelType.GuildText).setRequired(false))
   .addChannelOption(o=>o.setName("response_channel").setDescription("Canal privado donde llegarán las respuestas.").addChannelTypes(ChannelType.GuildText).setRequired(false))
   .addStringOption(o=>o.setName("mode").setDescription("Dónde podrán responder las personas.")
    .addChoices({name:"Discord",value:"discord"},{name:"Web",value:"web"},{name:"Ambos",value:"both"}).setRequired(false)))
  .addSubcommand(s=>s.setName("edit").setDescription("Abre el editor de título, descripción y preguntas."))
  .addSubcommand(s=>s.setName("publish").setDescription("Publica el formulario seleccionado."))
  .addSubcommand(s=>s.setName("review").setDescription("Revisa y decide sobre las respuestas pendientes."))
  .addSubcommand(s=>s.setName("delete").setDescription("Solicita confirmación para eliminar el formulario seleccionado."))
  .toJSON(),
 new SlashCommandBuilder().setName("invites").setDescription("Configure invite tracking and view join and leave statistics.")
  .addSubcommand(s=>s.setName("configure").setDescription("Choose the log channel, customise messages and enable or pause tracking.").addChannelOption(o=>o.setName("channel").setDescription("Log channel; leave empty to keep the current one.").addChannelTypes(ChannelType.GuildText).setRequired(false)).addStringOption(o=>o.setName("join_message").setDescription("Join message; placeholders are supported.").setMaxLength(1500).setRequired(false)).addStringOption(o=>o.setName("leave_message").setDescription("Leave message; placeholders are supported.").setMaxLength(1500).setRequired(false)).addBooleanOption(o=>o.setName("enable").setDescription("Enable invite tracking.").setRequired(false)))
  .addSubcommand(s=>s.setName("status").setDescription("View joins, leaves and statistics attributed to each invite."))
].map(x=>x.toJSON());

export async function cleanupEngagementData(client){
 const now=Date.now(),formTtl=90*24*60*60*1000,responseTtl=90*24*60*60*1000,sessionTtl=24*60*60*1000;
 let changed=false;
 for(const guildId of Object.keys(store.guilds||{})){
  const original=store.guilds[guildId],needsMigration=!Array.isArray(original.applications)||!original.application?.id||(original.applications||[]).some(f=>!f.id);
  const d=guildData(guildId);if(needsMigration)changed=true;
  const forms=Array.isArray(d.applications)?d.applications:(d.application?[d.application]:[]);
  for(const form of forms){
   const before=form.submissions?.length||0;
   form.submissions=(form.submissions||[]).filter(x=>now-Number(x.createdAt||0)<responseTtl);
   if(form.submissions.length!==before)changed=true;
   for(const [userId,session] of Object.entries(form.sessions||{})){if(now-Number(session.startedAt||0)>sessionTtl){delete form.sessions[userId];changed=true;}}
  }
  const active=forms.filter(f=>now-Number(f.lastActivityAt||f.updatedAt||f.createdAt||0)<formTtl);
  if(active.length!==forms.length){
   for(const expired of forms.filter(f=>!active.includes(f))){if(client&&expired.channelId&&expired.panelMessageId){const channel=await client.channels.fetch(expired.channelId).catch(()=>null);if(channel?.isTextBased()){const message=await channel.messages.fetch(expired.panelMessageId).catch(()=>null);if(message)await message.delete().catch(()=>{});}}}
   d.applications=active;changed=true;
  }
  if(!d.applications.length){d.application=blankApplication(null,null);d.activeApplicationId=null;}
  else if(!d.applications.some(f=>f.id===d.activeApplicationId)){d.application=d.applications[0];d.activeApplicationId=d.application.id;}
  const invites=d.invites||{};
  for(const key of ["joins","leaves"]){for(const [id,entry] of Object.entries(invites[key]||{})){if(now-Number(entry.at||0)>formTtl){delete invites[key][id];changed=true;}}}
  for(const [id,stats] of Object.entries(invites.inviterStats||{})){if(stats.lastActivityAt&&now-Number(stats.lastActivityAt)>formTtl){delete invites.inviterStats[id];changed=true;}}
 }
 if(changed){save();await flushEngagementStorage();}
 return {changed};
}
export async function startEngagementTracking(client){
 await cleanupEngagementData(client).catch(error=>console.error("[MOLLY] Error limpiando datos inactivos:",error));
 const cleanupTimer=setInterval(()=>cleanupEngagementData(client).catch(error=>console.error("[MOLLY] Error limpiando datos inactivos:",error)),24*60*60*1000);
 cleanupTimer.unref?.();
 for(const guild of client.guilds.cache.values()){
  try{inviteCache.set(guild.id,await guild.invites.fetch());}catch(e){console.warn("[MOLLY] No pude leer invitaciones de "+guild.id+"; revisa Gestionar servidor:",e.message);}
 }
 client.on("inviteCreate",invite=>{const cached=inviteCache.get(invite.guild.id)||new Map();cached.set(invite.code,invite);inviteCache.set(invite.guild.id,cached);});
 client.on("inviteDelete",invite=>{const cached=inviteCache.get(invite.guild.id);cached?.delete(invite.code);});
}
export async function handleEngagementMemberAdd(member){
 const d=guildData(member.guild.id),cfg=d.invites;
 let fresh=null,used=null,inviter=null;
 try{
  fresh=await member.guild.invites.fetch();
  const before=inviteCache.get(member.guild.id);
  if(before){used=fresh.find(inv=>Number(inv.uses||0)>Number(before.get(inv.code)?.uses||0))||null;}
  inviteCache.set(member.guild.id,fresh);
  if(used?.inviter)inviter=used.inviter;
 }catch(e){console.warn("[MOLLY] No se pudo atribuir la invitación:",e.message);}
 const key=inviter?.id||"unknown";
 cfg.joins[member.id]={at:Date.now(),inviterId:inviter?.id||null,code:used?.code||null};
 cfg.inviterStats[key]||={uses:0,joins:0,leaves:0};
 cfg.inviterStats[key].joins++;cfg.inviterStats[key].lastActivityAt=Date.now();
 if(inviter)cfg.inviterStats[key].uses++;
 save();
 if(cfg.enabled&&cfg.channelId){const ch=await member.guild.channels.fetch(cfg.channelId).catch(()=>null);if(ch?.isTextBased()){const text=fill(cfg.joinMessage,member,inviter,used,cfg.inviterStats[key]);await ch.send({content:text,allowedMentions:{users:[member.id,...(inviter?[inviter.id]:[])]}}).catch(()=>{});}}
}
export async function handleEngagementMemberRemove(member){
 const d=guildData(member.guild.id),cfg=d.invites,record=cfg.joins[member.id]||{};
 const key=record.inviterId||"unknown";cfg.leaves[member.id]={at:Date.now(),inviterId:record.inviterId||null};
 cfg.inviterStats[key]||={uses:0,joins:0,leaves:0};cfg.inviterStats[key].leaves++;cfg.inviterStats[key].lastActivityAt=Date.now();
 save();
 if(cfg.enabled&&cfg.channelId){const ch=await member.guild.channels.fetch(cfg.channelId).catch(()=>null);if(ch?.isTextBased()){const inviter=record.inviterId?await member.client.users.fetch(record.inviterId).catch(()=>null):null;const text=fill(cfg.leaveMessage,member,inviter,{code:record.code},cfg.inviterStats[key]);await ch.send({content:text,allowedMentions:{users:inviter?[inviter.id]:[]}}).catch(()=>{});}}
}
function applicationPanel(d,guildId){const base=String(process.env.PUBLIC_BASE_URL||process.env.APP_URL||"https://mitty-stoz.onrender.com").replace(/\/$/,"");const formId=String(d.id||"legacy");const webUrl=base+"/apply/"+guildId+"/"+formId;const mode=d.mode||"both";const buttons=[];if(mode!=="web")buttons.push(new ButtonBuilder().setCustomId("molly_apply_start:"+guildId+":"+formId).setLabel("Formulario en Discord").setStyle(ButtonStyle.Primary));if(mode!=="discord")buttons.push(new ButtonBuilder().setLabel("Formulario web").setStyle(ButtonStyle.Link).setURL(webUrl));const description=d.description+"\n\n**"+d.questions.length+" preguntas** · "+(mode==="discord"?"Responde por mensaje privado de Discord.":mode==="web"?"Responde desde la web.":"Elige cómo responder: por Discord o desde la web.");return {embeds:[em(d.title,description)],components:buttons.length?[new ActionRowBuilder().addComponents(buttons)]:[]};}
async function publishApplication(i,d){
 const app=d.application;
 if(!Array.isArray(app.questions)||!app.questions.length||app.questions.some(q=>!String(q||"").trim())){
  await i.reply({content:"Agregá y guardá al menos una pregunta completa antes de publicar.",ephemeral:true});return;
 }
 const channel=app.channelId?await i.guild.channels.fetch(app.channelId).catch(()=>null):null;
 if(!channel?.isTextBased()){await i.reply({content:"Elegí primero un canal con /apply configure y la opción channel.",ephemeral:true});return;}
 const bot=await i.guild.members.fetchMe().catch(()=>null);
 if(!bot||!channel.permissionsFor(bot)?.has([PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.EmbedLinks])){
  await i.reply({content:"Molly necesita Ver canal, Enviar mensajes e Insertar enlaces en el canal seleccionado.",ephemeral:true});return;
 }
 app.enabled=true;
 if(app.panelMessageId){const previous=await channel.messages.fetch(app.panelMessageId).catch(()=>null);if(previous)await previous.delete().catch(()=>{});}
 const sent=await channel.send(applicationPanel(app,i.guild.id));
 app.panelMessageId=sent.id;touchApplication(app);save();await flushEngagementStorage();
 await i.reply({content:"Panel de postulaciones publicado en "+channel+". El botón web abre el formulario en la página de Molly.",ephemeral:true});
}
const APPLY_TEXT={"es-AR":{start:"📝 Iniciar formulario",answer:"✍️ Responder pregunta",cancel:"✖️ Cancelar formulario",saved:"¡Respuesta guardada! Seguimos con la próxima pregunta.",done:"¡Listo! Tu formulario se envió correctamente. Gracias por participar.",cancelled:"Cancelaste el formulario. Podés volver a iniciarlo desde el botón del servidor.",notReady:"El formulario no está disponible en este momento.",already:"Ya tenés una postulación pendiente o un formulario en curso.",needAdmin:"Necesitás el permiso Gestionar servidor para administrar formularios.",add:"➕ Agregar pregunta",details:"✏️ Editar título y descripción",remove:"➖ Quitar última pregunta",clear:"🗑️ Borrar preguntas",publish:"📢 Publicar formulario",editor:"Editor de formularios",empty:"Todavía no agregaste preguntas.",question:"Pregunta",of:"de",answerPrompt:"Respondé esta pregunta para continuar. Tus respuestas son privadas.",questionAdded:"Pregunta agregada.",removed:"Se quitó la última pregunta.",cleared:"Se borraron las preguntas."}};
function at(guildId,key){return APPLY_TEXT["es-AR"][key]||key;}
function editorPayload(app,guildId){
 const preview=app.questions.length?app.questions.slice(0,18).map((q,n)=>"**"+(n+1)+".** "+q).join("\n"):"_"+at(guildId,"empty")+"_";
 const more=app.questions.length>18?"\n… y "+(app.questions.length-18)+" preguntas más.":"";
 const rows=[
  new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_apply_editor_add").setLabel(at(guildId,"add")).setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("molly_apply_editor_details").setLabel(at(guildId,"details")).setStyle(ButtonStyle.Primary)),
  new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_apply_editor_remove").setLabel(at(guildId,"remove")).setStyle(ButtonStyle.Secondary).setDisabled(!app.questions.length),new ButtonBuilder().setCustomId("molly_apply_editor_clear").setLabel(at(guildId,"clear")).setStyle(ButtonStyle.Danger).setDisabled(!app.questions.length),new ButtonBuilder().setCustomId("molly_apply_editor_publish").setLabel(at(guildId,"publish")).setStyle(ButtonStyle.Success).setDisabled(!app.questions.length)),
  new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_apply_menu_back").setLabel("Volver al gestor").setStyle(ButtonStyle.Secondary))
 ];
 return {embeds:[em("📝 "+at(guildId,"editor")+" · Molly","**"+safe(app.title,180)+"**\n"+safe(app.description,900)+"\n\n**Preguntas ("+app.questions.length+"):**\n"+preview+more+"\n\nCanales y modalidad: /apply configure. Podés agregar todas las preguntas que necesites. Se enviarán por privado, una por una.")],components:rows};
}
function questionPayload(app,guildId,session,index){
 const questions=session.questions||app.questions;
 return {embeds:[em("📝 "+safe(app.title,180),"**"+at(guildId,"question")+" "+(index+1)+" "+at(guildId,"of")+" "+questions.length+"**\n\n"+questions[index]+"\n\n"+at(guildId,"answerPrompt"))],components:[new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("molly_apply_answer:"+guildId+":"+app.id+":"+index+":"+session.id).setLabel(at(guildId,"answer")).setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setCustomId("molly_apply_cancel:"+guildId+":"+app.id).setLabel(at(guildId,"cancel")).setStyle(ButtonStyle.Danger)
 )]};
}
async function sendNextApplicationQuestion(user,app,guildId,session){
 const index=session.answers.length;
 const questions=session.questions||app.questions;
 if(index>=questions.length)throw new Error("No quedan preguntas en esta sesión");
 const sent=await user.send(questionPayload(app,guildId,session,index));
 session.lastMessageId=sent.id;save();return sent;
}
async function showReview(i,app,guildId=i.guild?.id){
 const pending=app.submissions.filter(x=>x.status==="pending").slice(0,10);
 if(!pending.length){await i.reply({content:"No hay postulaciones pendientes.",ephemeral:true});return;}
 const target=pending[0],questions=target.questions||app.questions,desc=target.answers.map((a,n)=>"**"+(n+1)+". "+(questions[n]||"Pregunta "+(n+1))+"**\n"+a).join("\n\n").slice(0,3800);
 const row=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("molly_apply_decide:"+app.id+":"+target.id+":accepted").setLabel("✅ Aceptar").setStyle(ButtonStyle.Success),
  new ButtonBuilder().setCustomId("molly_apply_decide:"+app.id+":"+target.id+":rejected").setLabel("❌ Rechazar").setStyle(ButtonStyle.Danger),
  new ButtonBuilder().setCustomId("molly_apply_next:"+app.id).setLabel("➡️ Siguiente").setStyle(ButtonStyle.Secondary)
 );
 await i.reply({embeds:[em("📨 Postulación de "+(target.username||target.respondentName||"Participante web"),desc+"\n\nOrigen: "+(target.source==="web"?"Página web":"Discord")+"\nEstado: pendiente · Enviada <t:"+Math.floor(target.createdAt/1000)+":R>")],components:[row],ephemeral:true});
}
function applicationMenuPayload(guildId, notice="") {
 const d=guildData(guildId), forms=d.applications||[];
 const options=forms.slice(0,25).map(app=>({label:safe(app.title||"Formulario",100),description:"ID: "+app.id+" · "+(app.enabled?"Publicado":"Borrador"),value:app.id,default:app.id===d.activeApplicationId}));
 const rows=[];
 if(options.length) rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("molly_apply_form_select").setPlaceholder("Seleccioná el formulario que querés administrar").addOptions(options)));
 rows.push(new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("molly_apply_menu_create").setLabel("Crear formulario").setStyle(ButtonStyle.Success),
  new ButtonBuilder().setCustomId("molly_apply_menu_edit").setLabel("Editar").setStyle(ButtonStyle.Primary).setDisabled(!forms.length),
  new ButtonBuilder().setCustomId("molly_apply_menu_publish").setLabel("Publicar").setStyle(ButtonStyle.Success).setDisabled(!forms.length),
  new ButtonBuilder().setCustomId("molly_apply_menu_review").setLabel("Respuestas").setStyle(ButtonStyle.Secondary).setDisabled(!forms.length),
  new ButtonBuilder().setCustomId("molly_apply_menu_settings").setLabel("Ajustes").setStyle(ButtonStyle.Secondary).setDisabled(!forms.length)
 ));
 rows.push(new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("molly_apply_menu_delete").setLabel("Eliminar formulario seleccionado").setStyle(ButtonStyle.Danger).setDisabled(!forms.length)
 ));
 const active=forms.find(x=>x.id===d.activeApplicationId)||d.application;
 const description=active?"**Formulario seleccionado:** "+safe(active.title,180)+"\nID: `"+active.id+"`\nPreguntas: "+active.questions.length+" · Respuestas: "+active.submissions.length+"\nEstado: "+(active.enabled?"Publicado":"Borrador"):"Todavía no hay formularios. Creá uno para empezar.";
 return {embeds:[em("Gestor de formularios · Molly",(notice?notice+"\n\n":"")+description+"\n\nElegí un formulario en el menú y después seleccioná la acción que querés realizar. Podés administrar hasta 20 formularios por servidor.")],components:rows};
}
async function openApplicationEditor(i,formId){
 const d=guildData(i.guild.id),app=formId?getApplication(i.guild.id,formId):d.application;
 if(!app)throw new Error("No se encontró ese formulario.");d.activeApplicationId=app.id;d.application=app;touchApplication(app);save();
 await i.reply({...editorPayload(app,i.guild.id),ephemeral:true});
}
export async function handleEngagementInteraction(i){
 if(i.isChatInputCommand()&&i.commandName==="configure"){
  const section=i.options.getSubcommand(false);
  if(section==="forms"){
   if(!i.guild||!admin(i)){await i.reply({content:"Necesitas Administrar servidor para editar los formularios.",ephemeral:true});return true;}
   const d=guildData(i.guild.id);
   let form=d.application||d.applications?.[0]||null;
   if(!form){form=createWebApplicationForm(i.guild.id,i.user.id);d.activeApplicationId=form.id;d.application=form;}
   await openApplicationEditor(i,form.id);
   return true;
  }
  if(section==="invitations"){
   if(!i.guild||!admin(i)){await i.reply({content:"Necesitas Administrar servidor para configurar las invitaciones.",ephemeral:true});return true;}
   const d=guildData(i.guild.id),channel=i.options.getChannel("channel");
   if(channel)d.invites.channelId=channel.id;
   if(!d.invites.channelId){await i.reply({content:"Selecciona un canal con /configure invitations para iniciar el seguimiento.",ephemeral:true});return true;}
   if(i.options.getString("join_message")!==null)d.invites.joinMessage=i.options.getString("join_message");
   if(i.options.getString("leave_message")!==null)d.invites.leaveMessage=i.options.getString("leave_message");
   const enabled=i.options.getBoolean("enable");if(enabled!==null)d.invites.enabled=enabled;
   save();await i.reply({content:"✅ Configuración de invitaciones guardada. Estado: **"+(d.invites.enabled?"Activado":"Desactivado")+"**. Puedes omitir el canal en futuras ediciones para conservarlo.",ephemeral:true});return true;
  }
 }
 if(i.isChatInputCommand()&&i.commandName==="apply"){
  if(!i.guild){await i.reply({content:"Usá /apply dentro de un servidor.",ephemeral:true});return true;}
  if(!admin(i)){await i.reply({content:at(i.guild.id,"needAdmin"),ephemeral:true});return true;}
  const action=i.options.getSubcommand(false)||"panel";
  const guildId=i.guild.id,d=guildData(guildId);
  let app=d.application||d.applications?.[0]||null;

  if(action==="panel"){
   await i.reply({...applicationMenuPayload(guildId),ephemeral:true});
   return true;
  }

  if(action==="create"){
   try{
    const created=createWebApplicationForm(guildId,i.user.id);
    const patch={};
    const title=i.options.getString("title"),description=i.options.getString("description");
    if(title!==null)patch.title=title;
    if(description!==null)patch.description=description;
    if(Object.keys(patch).length)updateWebApplicationForm(guildId,patch,created.id);
    app=getApplication(guildId,created.id);
    d.activeApplicationId=app.id;d.application=app;save();
    await flushEngagementStorage();
    await i.reply({...editorPayload(app,guildId),ephemeral:true});
   }catch(error){
    await i.reply({content:error.message||"No se pudo crear el formulario.",ephemeral:true}).catch(()=>{});
   }
   return true;
  }

  if(!app){
   await i.reply({content:"Primero crea un formulario con **/apply create**.",ephemeral:true});
   return true;
  }

  if(action==="configure"){
   const channel=i.options.getChannel("channel"),responseChannel=i.options.getChannel("response_channel"),mode=i.options.getString("mode");
   const patch={};
   if(channel){
    if(channel.guildId!==guildId||!channel.isTextBased()){await i.reply({content:"Seleccioná un canal de texto de este servidor.",ephemeral:true});return true;}
    patch.channelId=channel.id;
   }
   if(responseChannel){
    if(responseChannel.guildId!==guildId||!responseChannel.isTextBased()){await i.reply({content:"Seleccioná un canal privado de texto de este servidor.",ephemeral:true});return true;}
    patch.responseChannelId=responseChannel.id;
   }
   if(mode)patch.mode=mode;
   if(!Object.keys(patch).length){
    const modeLabel={discord:"Discord",web:"Web",both:"Discord y Web"}[app.mode]||"Discord y Web";
    await i.reply({embeds:[em("Configuración de "+safe(app.title,180),
     "**Publicación:** "+(app.channelId?"<#"+app.channelId+">":"Sin configurar")+
     "\n**Respuestas:** "+(app.responseChannelId?"<#"+app.responseChannelId+">":"Sin configurar")+
     "\n**Modalidad:** "+modeLabel+
     "\n\nSeleccioná las opciones de este comando para actualizar los ajustes.")],ephemeral:true});
    return true;
   }
   try{
    updateWebApplicationForm(guildId,patch,app.id);
    await flushEngagementStorage();
    app=getApplication(guildId,app.id);
    const modeLabel={discord:"Discord",web:"Web",both:"Discord y Web"}[app.mode]||"Discord y Web";
    await i.reply({content:"Configuración guardada para **"+safe(app.title,180)+"**.\nPublicación: "+(app.channelId?"<#"+app.channelId+">":"Sin configurar")+" · Respuestas: "+(app.responseChannelId?"<#"+app.responseChannelId+">":"Sin configurar")+" · Modalidad: **"+modeLabel+"**.",ephemeral:true});
   }catch(error){
    await i.reply({content:error.message||"No se pudo guardar la configuración.",ephemeral:true}).catch(()=>{});
   }
   return true;
  }

  if(action==="edit"){
   await openApplicationEditor(i,app.id);
   return true;
  }
  if(action==="publish"){
   await publishApplication(i,d);
   return true;
  }
  if(action==="review"){
   await showReview(i,app,guildId);
   return true;
  }
  if(action==="delete"){
   await i.reply({
    embeds:[em("Confirmar eliminación","¿Querés eliminar **"+safe(app.title,180)+"** y todas sus respuestas? Esta acción no se puede deshacer.")],
    components:[new ActionRowBuilder().addComponents(
     new ButtonBuilder().setCustomId("molly_apply_menu_delete_confirm:"+app.id).setLabel("Sí, eliminar").setStyle(ButtonStyle.Danger),
     new ButtonBuilder().setCustomId("molly_apply_menu_delete_cancel:"+app.id).setLabel("Cancelar").setStyle(ButtonStyle.Secondary)
    )],
    ephemeral:true
   });
   return true;
  }

  await i.reply({...applicationMenuPayload(guildId),ephemeral:true});
  return true;
 }
 if(i.isChatInputCommand()&&i.commandName==="invites"){
  if(!i.guild){await i.reply({content:"Usá este comando dentro de un servidor.",ephemeral:true});return true;}
  const d=guildData(i.guild.id),sub=i.options.getSubcommand();
  if(sub==="configure"){
   if(!admin(i)){await i.reply({content:"Necesitás Gestionar servidor.",ephemeral:true});return true;}
   const channel=i.options.getChannel("channel");
   if(channel)d.invites.channelId=channel.id;
   if(!d.invites.channelId){await i.reply({content:"Selecciona el canal de registros la primera vez que configures las invitaciones.",ephemeral:true});return true;}
   if(i.options.getString("join_message")!==null)d.invites.joinMessage=i.options.getString("join_message");
   if(i.options.getString("leave_message")!==null)d.invites.leaveMessage=i.options.getString("leave_message");
   const active=i.options.getBoolean("enable");if(active!==null)d.invites.enabled=active;else if(typeof d.invites.enabled!=="boolean")d.invites.enabled=true;
   save();await i.reply({content:"Seguimiento de invitaciones "+(d.invites.enabled?"activado":"desactivado")+". Placeholders: {member}, {username}, {userId}, {server}, {inviter}, {inviterId}, {inviteCode}, {inviteUses}, {inviterInvites}, {joins}, {leaves}.",ephemeral:true});return true;
  }
  const stats=Object.entries(d.invites.inviterStats).sort((a,b)=>(b[1].joins||0)-(a[1].joins||0)).slice(0,10);
  await i.reply({embeds:[em("Invitaciones","Estado: "+(d.invites.enabled?"Activado":"Desactivado")+"\n"+(stats.map(([id,x],n)=>(n+1)+". "+(id==="unknown"?"Invitación desconocida":"<@"+id+">")+" · Entradas: "+x.joins+" · Salidas: "+x.leaves+" · Invitaciones atribuidas: "+x.uses).join("\n")||"Todavía no hay registros."))],ephemeral:true});return true;
 }
 if(i.isStringSelectMenu()&&i.customId==="molly_apply_form_select"){
  if(!i.guild||!admin(i)){await i.reply({content:"No tenés permiso para administrar formularios.",ephemeral:true});return true;}
  const d=guildData(i.guild.id),app=getApplication(i.guild.id,i.values[0]);
  if(!app){await i.reply({content:"Ese formulario ya no existe.",ephemeral:true});return true;}
  d.activeApplicationId=app.id;d.application=app;save();
  await i.update(applicationMenuPayload(i.guild.id,"Formulario seleccionado: "+safe(app.title,180)));
  return true;
 }
 if(i.isButton()&&i.customId.startsWith("molly_apply_menu_")){
  if(!i.guild||!admin(i)){await i.reply({content:"No tenés permiso para administrar formularios.",ephemeral:true});return true;}
  const d=guildData(i.guild.id),parts=i.customId.slice("molly_apply_menu_".length).split(":");
  const action=parts[0],requestedFormId=parts[1]||null;
  let app=requestedFormId?getApplication(i.guild.id,requestedFormId):(d.application||d.applications?.[0]||null);
  if(requestedFormId&&app){d.activeApplicationId=app.id;d.application=app;save();}
  if(action==="create"){
   const created=createWebApplicationForm(i.guild.id,i.user.id);
   app=getApplication(i.guild.id,created.id);
   await i.update({...editorPayload(app,i.guild.id),content:"Formulario creado. Ahora podés añadir preguntas y editar sus detalles.",ephemeral:true});
   return true;
  }
  if(!app){await i.reply({content:"Primero creá un formulario.",ephemeral:true});return true;}
  if(action==="edit"){await i.update({...editorPayload(app,i.guild.id),content:"Editando: "+safe(app.title,180)});return true;}
  if(action==="publish"){await publishApplication(i,d);return true;}
  if(action==="review"){await showReview(i,app,i.guild.id);return true;}
  if(action==="delete"){
   await i.update({embeds:[em("Confirmar eliminación","¿Querés eliminar **"+safe(app.title,180)+"** y todas sus respuestas? Esta acción no se puede deshacer.")],components:[new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("molly_apply_menu_delete_confirm:"+app.id).setLabel("Sí, eliminar").setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId("molly_apply_menu_delete_cancel:"+app.id).setLabel("Cancelar").setStyle(ButtonStyle.Secondary)
   )]});return true;
  }
  if(action==="delete_confirm"){
   await deleteApplicationForm(i.client,i.guild.id,app.id);
   await i.update(applicationMenuPayload(i.guild.id,"Formulario eliminado correctamente."));
   return true;
  }
  if(action==="delete_cancel"||action==="back"){await i.update(applicationMenuPayload(i.guild.id));return true;}
  if(action==="settings"){
   const values=await collectDashboardFields(i,[
    {key:"channelId",label:"ID del canal de publicación",maxLength:20,prompt:"ID del canal donde se publicará el formulario. Dejalo vacío para conservar el actual."},
    {key:"responseChannelId",label:"ID del canal privado de respuestas",maxLength:20,prompt:"ID del canal privado donde llegarán las respuestas. Dejalo vacío para conservar el actual."},
    {key:"mode",label:"Modalidad",maxLength:10,prompt:"Escribí discord, web o both."}
   ]);
   if(!values)return true;
   const updates={};
   for(const key of ["channelId","responseChannelId"]){
    const value=String(values[key]||"").trim();
    if(value){const channel=await i.guild.channels.fetch(value).catch(()=>null);if(!channel?.isTextBased()){await i.followUp({content:"El ID de canal indicado no corresponde a un canal de texto de este servidor.",ephemeral:true}).catch(()=>{});return true;}updates[key]=channel.id;}
   }
   const mode=String(values.mode||"").trim().toLowerCase();
   if(mode){if(!["discord","web","both"].includes(mode)){await i.followUp({content:"La modalidad debe ser discord, web o both.",ephemeral:true}).catch(()=>{});return true;}updates.mode=mode;}
   updateWebApplicationForm(i.guild.id,updates,app.id);await flushEngagementStorage();
   await i.editReply(applicationMenuPayload(i.guild.id,"Ajustes guardados para "+safe(app.title,180)+".")).catch(()=>{});
   return true;
  }
 }
 if(i.isButton()&&i.customId.startsWith("molly_apply_start")){
  const [,guildId,rawFormId]=i.customId.split(":");
  if(!guildId){await i.reply({content:"No pude identificar este formulario."});return true;}
  const formId=rawFormId||guildData(guildId).applications[0]?.id;
  const app=formId?getApplication(guildId,formId):null;
  if(!app){await i.reply({content:at(guildId,"notReady"),ephemeral:true});return true;}
  if(!app.enabled||app.mode==="web"||!app.questions.length){await i.reply({content:at(guildId,"notReady"),ephemeral:true});return true;}
  if(app.submissions.some(x=>x.userId===i.user.id&&x.status==="pending")||app.sessions[i.user.id]){
   await i.reply({content:at(guildId,"already"),ephemeral:true});return true;
  }
  const session={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),formId:app.id,answers:[],questions:[...app.questions],startedAt:Date.now()};
  try{
   await i.deferReply({ephemeral:true});
   await i.user.send({embeds:[em("📝 "+safe(app.title,180),safe(app.description,900)+"\n\nEl formulario tiene **"+app.questions.length+" preguntas**. Te las voy a enviar una por una.")]});
   app.sessions[i.user.id]=session;save();
   await sendNextApplicationQuestion(i.user,app,guildId,session);
   await i.editReply("📬 Te mandé el formulario por mensaje privado. Revisá tus DMs para empezar.");
  }catch(error){
   delete app.sessions[i.user.id];save();
   const msg="No pude enviarte un mensaje privado. Habilitá los mensajes directos de este servidor y volvé a intentarlo.";
   if(i.deferred)await i.editReply(msg).catch(()=>{});else await i.reply({content:msg,ephemeral:true}).catch(()=>{});
  }
  return true;
 }
 if(i.isButton()&&i.customId.startsWith("molly_apply_answer:")){
  const [,guildId,formId,rawIndex,sessionId]=i.customId.split(":"),app=getApplication(guildId,formId),session=app?.sessions[i.user.id],index=Number(rawIndex);
  if(!session||session.id!==sessionId||session.answers.length!==index||!(session.questions||app.questions)[index]){
   await i.reply({content:"Esta pregunta ya no está activa. Volvé a iniciar el formulario desde el servidor."});return true;
  }
  const modal=new ModalBuilder().setCustomId("molly_apply_answer_modal:"+guildId+":"+session.formId+":"+index+":"+sessionId).setTitle("Pregunta "+(index+1));
  modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("answer").setLabel(safe((session.questions||app.questions)[index],45)).setStyle(TextInputStyle.Paragraph).setMaxLength(4000).setRequired(true)));
  await i.showModal(modal);return true;
 }
 if(i.isModalSubmit()&&i.customId.startsWith("molly_apply_answer_modal:")){
  const [,guildId,formId,rawIndex,sessionId]=i.customId.split(":"),app=getApplication(guildId,formId),session=app?.sessions[i.user.id],index=Number(rawIndex);
  if(!app||!session||session.id!==sessionId||session.answers.length!==index||!(session.questions||app.questions)[index]){
   await i.reply({content:"Esta sesión ya no está activa."});return true;
  }
  const answer=i.fields.getTextInputValue("answer").trim();
  if(!answer){await i.reply({content:"La respuesta no puede estar vacía."});return true;}
  session.answers.push(answer);touchApplication(app);save();
  if(session.answers.length<(session.questions||app.questions).length){
   await i.reply({content:at(guildId,"saved")});
   try{await sendNextApplicationQuestion(i.user,app,guildId,session);}catch(error){console.error("[MOLLY] No pude enviar la siguiente pregunta:",error);}
  }else{
   const submission={id:Date.now().toString(36)+i.user.id.slice(-5),userId:i.user.id,username:i.user.username,answers:[...session.answers],questions:[...(session.questions||app.questions)],source:"discord",status:"pending",createdAt:Date.now()};
   app.submissions.push(submission);
   delete app.sessions[i.user.id];touchApplication(app);save();
   await i.reply({content:at(guildId,"done")});
   await notifyApplicationResponse(i.client,guildId,submission,formId).catch(error=>console.error("[MOLLY] No se pudo notificar la respuesta:",error));
  }
  return true;
 }
 if(i.isButton()&&i.customId.startsWith("molly_apply_cancel:")){
  const [,guildId,formId]=i.customId.split(":"),app=getApplication(guildId,formId);
  if(!app?.sessions?.[i.user.id]){await i.reply({content:"No tenés un formulario activo."});return true;}
  delete app.sessions[i.user.id];save();await i.update({content:at(guildId,"cancelled"),embeds:[],components:[]});return true;
 }
 if(i.isButton()&&i.customId.startsWith("molly_apply_editor_")){
  if(!i.guild||!admin(i)){await i.reply({content:"Necesitás Gestionar servidor para editar el formulario.",ephemeral:true});return true;}
  const app=guildData(i.guild.id).application;
  if(i.customId==="molly_apply_editor_add"){
   const q=await collectDashboardText(i,"Escribe la nueva pregunta del formulario.",1000);
   if(q===null)return true;
   if(!q.trim()){await i.followUp({content:"Escribe una pregunta válida.",ephemeral:true}).catch(()=>{});return true;}
   if(app.questions.length>=40){await i.followUp({content:"El formulario admite hasta 40 preguntas.",ephemeral:true}).catch(()=>{});return true;}
   app.questions.push(q.trim());app.enabled=true;touchApplication(app);save();await flushEngagementStorage();
   await i.editReply(editorPayload(app,i.guild.id)).catch(()=>{});
   await i.followUp({content:"Pregunta agregada al formulario.",ephemeral:true}).catch(()=>{});
   return true;
  }
  if(i.customId==="molly_apply_editor_details"){
   const values=await collectDashboardFields(i,[
    {key:"title",label:"título",maxLength:180,prompt:"Escribe el título del formulario. Actual: "+safe(app.title,180)},
    {key:"description",label:"descripción",maxLength:900,prompt:"Escribe la descripción del formulario."}
   ]);
   if(!values)return true;
   app.title=values.title.trim()||"Formulario de Molly";app.description=values.description.trim()||"Responde con sinceridad.";touchApplication(app);save();await flushEngagementStorage();
   await i.editReply(editorPayload(app,i.guild.id)).catch(()=>{});
   await i.followUp({content:"Título y descripción del formulario actualizados.",ephemeral:true}).catch(()=>{});
   return true;
  }
  if(i.customId==="molly_apply_editor_remove"){app.questions.pop();touchApplication(app);save();await i.update(editorPayload(app,i.guild.id));return true;}
  if(i.customId==="molly_apply_editor_clear"){app.questions=[];app.enabled=false;touchApplication(app);save();await i.update(editorPayload(app,i.guild.id));return true;}
  if(i.customId==="molly_apply_editor_publish"){await publishApplication(i,guildData(i.guild.id));return true;}
 }
 if(i.isButton()&&i.customId.startsWith("molly_apply_decide:")){
  if(!i.guild||!admin(i)){await i.reply({content:"Solo el equipo de administración puede revisar postulaciones.",ephemeral:true});return true;}
  const [,formId,id,status]=i.customId.split(":"),app=getApplication(i.guild.id,formId),target=app?.submissions.find(x=>x.id===id);
  if(!target){await i.reply({content:"No encontré esa postulación.",ephemeral:true});return true;}
  target.status=status;target.reviewedBy=i.user.id;target.reviewedAt=Date.now();save();
  await i.update({content:"✅ Postulación de "+(target.userId?"<@"+target.userId+">":(target.respondentName||"participante web"))+" marcada como "+(status==="accepted"?"aceptada":"rechazada")+".",embeds:[],components:[]});return true;
 }
 if(i.isButton()&&i.customId.startsWith("molly_apply_next:")){
  if(!i.guild||!admin(i)){await i.reply({content:"No tenés permiso para revisar.",ephemeral:true});return true;}
  const [,formId]=i.customId.split(":"),app=getApplication(i.guild.id,formId),pending=app?.submissions.filter(x=>x.status==="pending")||[];
  if(!pending.length){await i.update({content:"No hay más postulaciones pendientes.",embeds:[],components:[]});return true;}
  const currentId=i.message?.components?.[0]?.components?.[0]?.customId?.split(":")[2];
  const next=pending.find(x=>x.id!==currentId)||pending[0],questions=next.questions||app.questions,desc=next.answers.map((a,n)=>"**"+(n+1)+". "+(questions[n]||"Pregunta "+(n+1))+"**\n"+a).join("\n\n").slice(0,3800);
  const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_apply_decide:"+app.id+":"+next.id+":accepted").setLabel("Aceptar").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("molly_apply_decide:"+app.id+":"+next.id+":rejected").setLabel("Rechazar").setStyle(ButtonStyle.Danger),new ButtonBuilder().setCustomId("molly_apply_next:"+app.id).setLabel("Siguiente").setStyle(ButtonStyle.Secondary));
  await i.update({embeds:[em("📨 Postulación de "+(next.username||next.respondentName||"Participante web"),desc+"\n\nOrigen: "+(next.source==="web"?"Página web":"Discord"))],components:[row]});return true;
 }
 return false;
}

const ACHIEVEMENTS=[
 {id:"first_message",label:"Primera charla",emoji:"🐣",description:"Envía tu primer mensaje",kind:"messages",at:1,pet:"🐥"},
 {id:"social_50",label:"Parte de la comunidad",emoji:"🐾",description:"Participa 50 veces",kind:"messages",at:50,pet:"🐱"},
 {id:"chat_250",label:"Corazón del servidor",emoji:"🌟",description:"Participa 250 veces",kind:"messages",at:250,pet:"🐰"},
 {id:"commands_25",label:"Explorador de Molly",emoji:"🧭",description:"Usa 25 comandos",kind:"commands",at:25,pet:"🦊"}
];
export function recordEngagement(guildId,userId,kind){
 if(!guildId||!userId)return null;
 const d=guildData(guildId);d.engagement||={};d.engagement[userId]||={messages:0,commands:0,achievements:[],pets:[]};
 const u=d.engagement[userId];if(kind==="message")u.messages++;if(kind==="command")u.commands++;
 const newly=[];
 for(const a of ACHIEVEMENTS){if(u[a.kind]>=a.at&&!u.achievements.includes(a.id)){u.achievements.push(a.id);if(!u.pets.includes(a.pet))u.pets.push(a.pet);newly.push(a);}}
 save();
 return {stats:u,unlocked:newly};
}
export function getEngagementProfile(guildId,userId){
 const u=guildData(guildId).engagement?.[userId]||{messages:0,commands:0,achievements:[],pets:[]};
 const catalog={"🐥":{id:"chick",name:"Pollito",emoji:"🐥",probability:"100% al enviar tu primer mensaje",method:"Se obtiene al desbloquear el logro «Primera charla»."},"🐱":{id:"cat",name:"Gatito",emoji:"🐱",probability:"100% al llegar a 50 mensajes",method:"Se obtiene al desbloquear «Parte de la comunidad»."},"🐰":{id:"bunny",name:"Conejito",emoji:"🐰",probability:"100% al llegar a 250 mensajes",method:"Se obtiene al desbloquear «Corazón del servidor»."},"🦊":{id:"fox",name:"Zorrito",emoji:"🦊",probability:"100% al usar 25 comandos",method:"Se obtiene al desbloquear «Explorador de Molly»."}};
 return {messages:u.messages||0,commands:u.commands||0,achievements:(u.achievements||[]).map(id=>ACHIEVEMENTS.find(a=>a.id===id)).filter(Boolean),pets:u.pets||[],petDetails:(u.pets||[]).map(p=>catalog[p]||{id:p,name:p,emoji:p,probability:"No disponible",method:"Mascota registrada en tu historial."})};
}

export function engagementDashboardRows(guildId,target){
 const d=guildData(guildId),app=d.application,inv=d.invites;
 if(target==="apply")return [
  new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("molly_engage_dash_apply_channel").setPlaceholder("Selecciona el canal de postulaciones").setChannelTypes(ChannelType.GuildText)),
  new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("molly_engage_dash_apply_response_channel").setPlaceholder("Canal privado para recibir respuestas").setChannelTypes(ChannelType.GuildText)),
  new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_engage_dash_apply_edit").setLabel("✏️ Editar formulario").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("molly_engage_dash_apply_publish").setLabel("📢 Publicar formulario").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("molly_engage_dash_apply_review").setLabel("📨 Revisar respuestas").setStyle(ButtonStyle.Secondary))
 ];
 if(target==="invites")return [
  new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("molly_engage_dash_invites_channel").setPlaceholder("Selecciona el canal de invitaciones").setChannelTypes(ChannelType.GuildText)),
  new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_engage_dash_invites_edit").setLabel("✏️ Editar mensajes").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("molly_engage_dash_invites_toggle").setLabel(inv.enabled?"🔕 Desactivar":"🔔 Activar").setStyle(inv.enabled?ButtonStyle.Danger:ButtonStyle.Success))
 ];
 return [];
}
export async function handleEngagementDashboardInteraction(i){
 if(!i.customId?.startsWith("molly_engage_dash_"))return false;
 if(!i.guild||!admin(i)){await i.reply({content:"Necesitás Gestionar servidor para configurar estos sistemas.",ephemeral:true});return true;}
 const d=guildData(i.guild.id);
 if(i.isChannelSelectMenu()){
  const target=i.customId.includes("apply")?"apply":"invites";
  if(target==="apply"&&i.customId.includes("response"))d.application.responseChannelId=i.values[0];
  else if(target==="apply")d.application.channelId=i.values[0];else d.invites.channelId=i.values[0];
  save();await flushEngagementStorage();await i.reply({content:"Canal guardado.",ephemeral:true});return true;
 }
 if(i.isButton()&&i.customId==="molly_engage_dash_apply_edit"){
  await i.reply({...editorPayload(d.application,i.guild.id),ephemeral:true});return true;
 }
 if(i.isButton()&&i.customId==="molly_engage_dash_apply_publish"){await publishApplication(i,d);return true;}
 if(i.isButton()&&i.customId==="molly_engage_dash_apply_review"){await showReview(i,d.application);return true;}
 if(i.isButton()&&i.customId==="molly_engage_dash_invites_edit"){
  const values=await collectDashboardFields(i,[
   {key:"join",label:"mensaje de entrada",maxLength:1500,prompt:"Escribe el mensaje que se publicará cuando alguien entre mediante una invitación."},
   {key:"leave",label:"mensaje de salida",maxLength:1500,prompt:"Escribe el mensaje que se publicará cuando alguien salga del servidor."}
  ]);
  if(!values)return true;
  d.invites.joinMessage=values.join;d.invites.leaveMessage=values.leave;save();await flushEngagementStorage();
  await i.followUp({content:"Mensajes de invitaciones guardados.",ephemeral:true}).catch(()=>{});return true;
 }
 if(i.isButton()&&i.customId==="molly_engage_dash_invites_toggle"){
  d.invites.enabled=!d.invites.enabled;save();await i.reply({content:"Seguimiento de invitaciones "+(d.invites.enabled?"activado":"desactivado")+".",ephemeral:true});return true;
 }
 return false;
}

export async function publishWebApplicationPanel(client, guildId,formId) {
 const guild=client.guilds.cache.get(String(guildId));
 if(!guild)throw new Error("Molly no está disponible en ese servidor.");
 const app=formId?getApplication(String(guildId),formId):guildData(String(guildId)).application;
 if(!app||!app.enabled||!app.questions.length)throw new Error("Guardá al menos una pregunta antes de publicar.");
 const channel=app.channelId?await guild.channels.fetch(app.channelId).catch(()=>null):null;
 if(!channel?.isTextBased())throw new Error("Seleccioná un canal de texto válido para publicar el panel de Discord.");
 const bot=await guild.members.fetchMe().catch(()=>null);
 if(!bot||!channel.permissionsFor(bot)?.has([PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.EmbedLinks]))throw new Error("Molly necesita Ver canal, Enviar mensajes e Insertar enlaces en el canal seleccionado.");
 if(app.panelMessageId){const previous=await channel.messages.fetch(app.panelMessageId).catch(()=>null);if(previous)await previous.delete().catch(()=>{});}
 const message=await channel.send(applicationPanel(app,String(guildId)));
 app.panelMessageId=message.id;touchApplication(app);save();await flushEngagementStorage();
 return {channelId:channel.id,messageId:message.id};
}

export async function notifyApplicationResponse(client,guildId,submission,formId){
 const app=formId?getApplication(String(guildId),formId):guildData(String(guildId)).application,channelId=app?.responseChannelId||"";
 if(!channelId||!submission)return null;
 const channel=await client.channels.fetch(channelId).catch(()=>null);
 if(!channel?.isTextBased())return null;
 const bot=channel.guild?await channel.guild.members.fetchMe().catch(()=>null):null;
 if(!bot||!channel.permissionsFor(bot)?.has([PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.AttachFiles]))throw new Error("Molly necesita Ver canal, Enviar mensajes y Adjuntar archivos en el canal de respuestas.");
 const questions=submission.questions||app.questions||[];
 const lines=["Formulario: "+safe(app.title,180),"Participante: "+safe(submission.username||submission.respondentName||"Participante",100),"Origen: "+(submission.source==="web"?"Web":"Discord"),"Fecha: "+new Date(submission.createdAt||Date.now()).toLocaleString("es-CO"),""];
 for(let n=0;n<submission.answers.length;n++)lines.push((n+1)+". "+safe(questions[n]||"Pregunta "+(n+1),1000)+"\n"+safe(submission.answers[n],4000)+"\n");
 const file=new AttachmentBuilder(Buffer.from(lines.join("\n"),"utf8"),{name:"respuestas-"+safe(submission.id,40)+".txt"});
 const posted=await channel.send({content:"Nueva respuesta recibida para **"+safe(app.title,120)+"**.",files:[file],allowedMentions:{parse:[]}});
 await channel.send({content:"Ver respuestas de "+safe(submission.username||submission.respondentName||"participante",80)+": "+posted.url,allowedMentions:{parse:[]}});
 return posted.url;
}
export async function deleteApplicationForm(client,guildId,formId){
 const d=guildData(String(guildId)),app=getApplication(String(guildId),formId);if(!app)throw new Error("No se encontró ese formulario.");
 if(app.channelId&&app.panelMessageId){const channel=await client.channels.fetch(app.channelId).catch(()=>null);if(channel?.isTextBased()){const message=await channel.messages.fetch(app.panelMessageId).catch(()=>null);if(message)await message.delete().catch(()=>{});}}
 d.applications=d.applications.filter(x=>x.id!==app.id);if(d.applications.length){d.activeApplicationId=d.applications[0].id;d.application=d.applications[0];}else{d.activeApplicationId=null;d.application=blankApplication(null,null);}save();await flushEngagementStorage();return true;
}

export function getWebApplicationSettings(guildId,formId) {
 const d=guildData(String(guildId)),app=formId?getApplication(String(guildId),formId):d.application;if(!app)return null;
 return {id:app.id,title:safe(app.title,180),description:safe(app.description,900),questions:app.questions.map(q=>safe(q,1000)),channelId:app.channelId||"",responseChannelId:app.responseChannelId||"",mode:["discord","web","both"].includes(app.mode)?app.mode:"both",enabled:Boolean(app.enabled),createdBy:app.createdBy||null,createdAt:app.createdAt,lastActivityAt:app.lastActivityAt};
}
export function listWebApplicationForms(guildId){return guildData(String(guildId)).applications.map(app=>getWebApplicationSettings(guildId,app.id));}
export function createWebApplicationForm(guildId,creatorId){const d=guildData(String(guildId));if(d.applications.length>=20)throw new Error("Cada servidor puede tener hasta 20 formularios activos.");const app=blankApplication(null,String(creatorId));d.applications.push(app);d.application=app;d.activeApplicationId=app.id;save();return getWebApplicationSettings(guildId,app.id);}
export function updateWebApplicationForm(guildId, patch = {},formId) {
 const app=formId?getApplication(String(guildId),formId):guildData(String(guildId)).application;if(!app)throw new Error("No se encontró ese formulario.");
 if(patch.title!==undefined)app.title=safe(patch.title,180)||"Formulario de Molly";
 if(patch.description!==undefined)app.description=safe(patch.description,900)||"Responde con sinceridad.";
 if(patch.questions!==undefined){
  if(!Array.isArray(patch.questions)||patch.questions.length>40||patch.questions.some(q=>typeof q!=="string"||!q.trim()||q.trim().length>1000))throw new Error("Agregá entre 1 y 40 preguntas válidas (máximo 1.000 caracteres cada una).");
  app.questions=patch.questions.map(q=>safe(q,1000));
 }
 if(patch.channelId!==undefined)app.channelId=patch.channelId?String(patch.channelId):null;
 if(patch.responseChannelId!==undefined)app.responseChannelId=patch.responseChannelId?String(patch.responseChannelId):null;
 if(patch.mode!==undefined){if(!["discord","web","both"].includes(patch.mode))throw new Error("Seleccioná un método de respuesta válido.");app.mode=patch.mode;}
 if(patch.enabled!==undefined)app.enabled=Boolean(patch.enabled);
 else if(app.questions.length)app.enabled=true;
 touchApplication(app);save();
 return getWebApplicationSettings(guildId,app.id);
}
export function getWebApplicationForm(guildId,formId) {
 const app=formId?getApplication(String(guildId),formId):guildData(String(guildId)).application;
 if(!app||!app.enabled||app.mode==="discord"||!Array.isArray(app.questions)||!app.questions.length) return null;
 return {guildId:String(guildId),id:app.id,title:safe(app.title,180),description:safe(app.description,900),questions:app.questions.map(q=>safe(q,1000)),questionCount:app.questions.length};
}
export async function submitWebApplication(guildId, respondentId, respondentName, answers,formId) {
 const app=formId?getApplication(String(guildId),formId):guildData(String(guildId)).application;if(!app)return {ok:false,status:404,error:"Este formulario ya no está disponible."};
 if(!app.enabled||app.mode==="discord"||!Array.isArray(app.questions)||!app.questions.length) return {ok:false,status:404,error:"Este cuestionario web no está disponible."};
 if(typeof respondentId!=="string"||! /^[a-zA-Z0-9_-]{12,80}$/.test(respondentId)) return {ok:false,status:400,error:"No se pudo validar esta respuesta. Recargá el formulario."};
 if(app.submissions.some(item=>item.webRespondentId===respondentId)) return {ok:false,status:409,error:"Ya enviaste una respuesta desde este navegador."};
 if(!Array.isArray(answers)||answers.length!==app.questions.length||answers.some(value=>typeof value!=="string"||!value.trim()||value.length>4000)) return {ok:false,status:400,error:"Completá todas las preguntas. Cada respuesta admite hasta 4.000 caracteres."};
 const name=safe(respondentName,64)||"Participante web";
 const submission={id:Date.now().toString(36)+crypto.randomBytes(4).toString("hex"),userId:null,username:name,respondentName:name,webRespondentId:respondentId,source:"web",answers:answers.map(value=>safe(value,4000)),questions:[...app.questions],status:"pending",createdAt:Date.now()};
 app.submissions.push(submission);touchApplication(app);
 save(); await pendingWrite; return {ok:true,id:submission.id,formId:app.id,submission};
}
