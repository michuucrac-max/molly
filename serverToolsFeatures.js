import fs from "node:fs";
import path from "node:path";
import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, ChannelSelectMenuBuilder } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
const FILE=path.resolve("./server-tools-config.json");
function loadLocal(){try{return JSON.parse(fs.readFileSync(FILE,"utf8"));}catch{return {guilds:{}};}}
let data = isDatabaseReady() ? (await getStoredJson("server-tools-config.json", null) ?? loadLocal()) : loadLocal();
data.guilds ||= {};
async function save(){
  // Persist to PostgreSQL first; keep an atomic local mirror for rollback/dev.
  if (isDatabaseReady()) await setStoredJson("server-tools-config.json", data);
  const t=FILE+".tmp";
  fs.writeFileSync(t,JSON.stringify(data,null,2));
  fs.renameSync(t,FILE);
}
function cfg(id){data.guilds||={};data.guilds[id]||={automod:{enabled:false,spam:true,links:false,invites:true,caps:false,mentions:true,timeoutMinutes:10,badWords:[]},counters:[],counting:null,automessages:{}};const c=data.guilds[id];c.automod||={enabled:false,spam:true,links:false,invites:true,caps:false,mentions:true,timeoutMinutes:10};c.counters||=[];c.automessages||={};return c;}
const admin=m=>Boolean(m?.permissions?.has?.(PermissionFlagsBits.Administrator)||m?.permissions?.has?.(PermissionFlagsBits.ManageGuild)||m?.permissions?.has?.(PermissionFlagsBits.ManageMessages)||m?.permissions?.has?.(PermissionFlagsBits.ModerateMembers));
const em=(t,d)=>new EmbedBuilder().setColor(0xE8A8D8).setTitle(t).setDescription(d).setFooter({text:"Molly • Herramientas"});
export const serverToolSlashCommands=[
 new SlashCommandBuilder().setName("automod").setDescription("Configurar filtros automáticos para spam, enlaces, invitaciones y mensajes").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild).addSubcommand(s=>s.setName("configurar").setDescription("Activar y ajustar AutoMod").addBooleanOption(o=>o.setName("activar").setDescription("Habilitar o pausar todo el sistema AutoMod de Molly").setRequired(true)).addBooleanOption(o=>o.setName("spam").setDescription("Detectar ráfagas de mensajes repetidos en poco tiempo").setRequired(false)).addBooleanOption(o=>o.setName("enlaces").setDescription("Bloquear enlaces cuando esta regla esté activada").setRequired(false)).addBooleanOption(o=>o.setName("invitaciones").setDescription("Bloquear invitaciones de Discord publicadas en el servidor").setRequired(false)).addBooleanOption(o=>o.setName("mayusculas").setDescription("Detectar exceso de mayúsculas").setRequired(false)).addBooleanOption(o=>o.setName("menciones").setDescription("Limitar menciones masivas").setRequired(false)).addStringOption(o=>o.setName("palabras_bloqueadas").setDescription("Palabras separadas por comas que deben activar el filtro (máximo 30)").setMaxLength(500).setRequired(false)).addIntegerOption(o=>o.setName("timeout").setDescription("Timeout en minutos").setMinValue(1).setMaxValue(1440).setRequired(false))).addSubcommand(s=>s.setName("estado").setDescription("Ver configuración")),
 new SlashCommandBuilder().setName("counter").setDescription("Crear y administrar canales contadores visibles del servidor").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild).addSubcommand(s=>s.setName("crear").setDescription("Crear un canal contador nuevo").addStringOption(o=>o.setName("tipo_canal").setDescription("Tipo de canal que se creará").setRequired(true).addChoices({name:"Texto",value:"text"},{name:"Voz",value:"voice"},{name:"Foro (servidores con Comunidad)",value:"forum"})).addChannelOption(o=>o.setName("categoria").setDescription("Categoría donde se creará el contador (opcional)").addChannelTypes(ChannelType.GuildCategory).setRequired(false)).addStringOption(o=>o.setName("tipo").setDescription("Dato a contar").setRequired(true).addChoices({name:"Miembros",value:"members"},{name:"Personas",value:"humans"},{name:"Bots",value:"bots"},{name:"Baneados",value:"bans"},{name:"Miembros con rol",value:"role"})).addStringOption(o=>o.setName("etiqueta").setDescription("Texto antes de :número; ejemplo miembros").setMaxLength(70).setRequired(true)).addRoleOption(o=>o.setName("rol").setDescription("Rol para contar").setRequired(false))).addSubcommand(s=>s.setName("etiqueta").setDescription("Cambiar la etiqueta de un contador existente").addStringOption(o=>o.setName("canal_id").setDescription("ID del canal contador").setRequired(true)).addStringOption(o=>o.setName("etiqueta").setDescription("Nueva etiqueta, por ejemplo miembros").setMaxLength(70).setRequired(true))).addSubcommand(s=>s.setName("listar").setDescription("Listar contadores")).addSubcommand(s=>s.setName("eliminar").setDescription("Eliminar un contador y dejar de actualizar su canal").addStringOption(o=>o.setName("canal_id").setDescription("ID del canal").setRequired(true))),
 new SlashCommandBuilder().setName("counting").setDescription("Configurar el canal donde la comunidad lleva un conteo numérico").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild).addSubcommand(s=>s.setName("configurar").setDescription("Configurar canal").addChannelOption(o=>o.setName("canal").setDescription("Canal de texto donde los miembros enviarán los resultados").addChannelTypes(ChannelType.GuildText).setRequired(true)).addIntegerOption(o=>o.setName("inicio").setDescription("Primer número que debe publicarse en el canal (1–1.000.000)").setMinValue(1).setMaxValue(1000000).setRequired(false))).addSubcommand(s=>s.setName("estado").setDescription("Consultar el canal de conteo y el siguiente resultado válido")),
 new SlashCommandBuilder().setName("server-info").setDescription("Consultar información general, miembros y estadísticas del servidor")
].map(x=>x.toJSON());
async function refresh(g){const c=cfg(g.id);for(const x of c.counters){const ch=await g.channels.fetch(x.channelId).catch(()=>null);if(!ch)continue;let n=g.memberCount;if(x.type==="humans"||x.type==="bots"){await g.members.fetch().catch(()=>{});n=g.members.cache.filter(m=>x.type==="bots"?m.user.bot:!m.user.bot).size;}else if(x.type==="role"){await g.members.fetch().catch(()=>{});n=g.members.cache.filter(m=>m.roles.cache.has(x.roleId)).size;}else if(x.type==="bans"){const b=await g.bans.fetch().catch(()=>null);if(b)n=b.size;}const name=(x.label.replace(/:$/,"")+":"+n).slice(0,100);if(ch.name!==name)await ch.setName(name,"Actualizar contador").catch(()=>{});}await save();}
function calc(src){let s=String(src).replace(/×/g,"*").replace(/÷/g,"/").replace(/√\s*(\d+(?:\.\d+)?)/g,"sqrt($1)").replace(/\s+/g,"");if(!/^[0-9.+\-*/()^a-z]+$/.test(s))return null;let i=0;function expr(){let v=term();while(s[i]==="+"||s[i]==="-"){let o=s[i++],b=term();v=o==="+"?v+b:v-b;}return v;}function term(){let v=pow();while(s[i]==="*"||s[i]==="/"){let o=s[i++],b=pow();if(o==="/"&&b===0)throw 0;v=o==="*"?v*b:v/b;}return v;}function pow(){let v=atom();if(s[i]==="^"){i++;v=Math.pow(v,pow());}return v;}function atom(){if(s.slice(i,i+4)==="sqrt"){i+=4;if(s[i++]!=="(")throw 0;let v=expr();if(s[i++]!==")"||v<0)throw 0;return Math.sqrt(v);}if(s[i]==="-"){i++;return -atom();}if(s[i]==="+"){i++;return atom();}if(s[i]==="("){i++;let v=expr();if(s[i++]!==")")throw 0;return v;}let m=s.slice(i).match(/^\d+(?:\.\d+)?/);if(!m)throw 0;i+=m[0].length;return Number(m[0]);}try{let v=expr();return i===s.length&&Number.isFinite(v)?v:null;}catch{return null;}}

function toolsAdmin(i){return Boolean(i.memberPermissions?.has(PermissionFlagsBits.Administrator)||i.memberPermissions?.has(PermissionFlagsBits.ManageGuild));}
function countersDashboardEmbed(guild,c){
 const lines=c.counters.map((x,n)=>{const channel=guild.channels.cache.get(x.channelId);return (n+1)+". "+(channel?"<#"+channel.id+">":"Canal eliminado")+" · "+x.label+" · "+x.type;});
 return em("Contadores del servidor",lines.join("\\n")||"Todavía no hay contadores configurados.").addFields({name:"Total",value:String(c.counters.length),inline:true},{name:"Actualización",value:"Automática cada 15 minutos y al cambiar miembros o roles",inline:true});
}
function countersDashboardRows(guildId,userId,c){
 const rows=[new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("molly_st_counter:create:"+guildId+":"+userId).setLabel("Crear contador").setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setCustomId("molly_st_counter:refresh:"+guildId+":"+userId).setLabel("Actualizar cifras").setStyle(ButtonStyle.Secondary)
 )];
 if(c.counters.length)rows.push(new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("molly_st_counter:unlink:"+guildId+":"+userId).setPlaceholder("Selecciona un contador para desvincularlo").setChannelTypes(ChannelType.GuildText,ChannelType.GuildVoice,ChannelType.GuildForum).setMinValues(1).setMaxValues(1)));
 return rows;
}
function countingDashboardEmbed(guild,c){
 return em("Juego de conteo",c.counting?"Canal: <#"+c.counting.channelId+">\\nSiguiente número: **"+c.counting.next+"**\\nÚltima persona: "+(c.counting.lastUserId?"<@"+c.counting.lastUserId+">":"Nadie todavía"):"El juego de conteo todavía no está configurado.");
}
function countingDashboardRows(guildId,userId){
 return [
  new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("molly_st_counting:channel:"+guildId+":"+userId).setPlaceholder("Selecciona el canal del juego").setChannelTypes(ChannelType.GuildText).setMinValues(1).setMaxValues(1)),
  new ActionRowBuilder().addComponents(
   new ButtonBuilder().setCustomId("molly_st_counting:start:"+guildId+":"+userId).setLabel("Cambiar número inicial").setStyle(ButtonStyle.Primary),
   new ButtonBuilder().setCustomId("molly_st_counting:disable:"+guildId+":"+userId).setLabel("Desactivar juego").setStyle(ButtonStyle.Danger)
  )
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
function counterCreateModal(guildId,userId){
 const modal=new ModalBuilder().setCustomId("molly_st_counter_create:"+guildId+":"+userId).setTitle("Crear canal contador");
 const fields=[
  ["label","Etiqueta del canal (ej. Miembros)","Short",true,70],
  ["type","Dato: members, humans, bots, bans o role","Short",true,10],
  ["channelKind","Canal: text, voice o forum","Short",true,10],
  ["roleId","ID del rol (solo tipo role)","Short",false,24],
  ["categoryId","ID de categoría (opcional)","Short",false,24]
 ];
 return modal.addComponents(...fields.map(([id,label,style,required,max])=>new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId(id).setLabel(label).setStyle(style==="Paragraph"?TextInputStyle.Paragraph:TextInputStyle.Short).setRequired(required).setMaxLength(max))));
}
function countingStartModal(guildId,userId){
 return new ModalBuilder().setCustomId("molly_st_counting_start:"+guildId+":"+userId).setTitle("Número inicial del conteo").addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("start").setLabel("Primer número (1–1000000)").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(7)));
}
export async function handleServerToolsDashboardInteraction(i){
 const ids=["molly_st_counter:","molly_st_counting:","molly_st_counter_create:","molly_st_counting_start:"];
 if(!ids.some(prefix=>i.customId?.startsWith(prefix)))return false;
 if(!i.guild||!toolsAdmin(i)){await i.reply({content:"Necesitas Gestionar servidor en el servidor correspondiente.",ephemeral:true});return true;}
 const parts=i.customId.split(":");
 const ownerId=parts[parts.length-1];
 if(i.user.id!==ownerId){await i.reply({content:"Este panel pertenece a otra persona.",ephemeral:true});return true;}
 const c=cfg(i.guild.id);
 try{
  if(i.isButton()&&i.customId.startsWith("molly_st_counter:")){
   const action=parts[1];
   if(action==="create"){await i.showModal(counterCreateModal(i.guild.id,i.user.id));return true;}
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
   if(action==="start"){await i.showModal(countingStartModal(i.guild.id,i.user.id));return true;}
   c.counting=null;await save();await i.update({embeds:[countingDashboardEmbed(i.guild,c)],components:countingDashboardRows(i.guild.id,i.user.id)});return true;
  }
  if(i.isModalSubmit()&&i.customId.startsWith("molly_st_counter_create:")){
   const label=i.fields.getTextInputValue("label").replace(/:/g,"").trim();
   const type=i.fields.getTextInputValue("type").trim().toLowerCase();
   const kind=i.fields.getTextInputValue("channelKind").trim().toLowerCase();
   const roleId=i.fields.getTextInputValue("roleId").trim();
   const categoryId=i.fields.getTextInputValue("categoryId").trim();
   if(!label||!["members","humans","bots","bans","role"].includes(type)||!["text","voice","forum"].includes(kind)){await i.reply({content:"Revisa la etiqueta, el tipo de dato y el tipo de canal. Usa members, humans, bots, bans o role; y text, voice o forum.",ephemeral:true});return true;}
   if(type==="role"&&!/^\\d{17,20}$/.test(roleId)){await i.reply({content:"Para contar un rol, introduce un ID de rol válido.",ephemeral:true});return true;}
   const role=roleId?await i.guild.roles.fetch(roleId).catch(()=>null):null;
   if(type==="role"&&!role){await i.reply({content:"No encontré ese rol en este servidor.",ephemeral:true});return true;}
   const category=categoryId?await i.guild.channels.fetch(categoryId).catch(()=>null):null;
   if(categoryId&&category?.type!==ChannelType.GuildCategory){await i.reply({content:"La categoría indicada no existe o no es válida.",ephemeral:true});return true;}
   if(kind==="forum"&&!i.guild.features.includes("COMMUNITY")){await i.reply({content:"Los canales de foro requieren que el servidor tenga activada la función Comunidad.",ephemeral:true});return true;}
   const channelType=kind==="text"?ChannelType.GuildText:kind==="voice"?ChannelType.GuildVoice:ChannelType.GuildForum;
   const everyone=i.guild.roles.everyone;
   const permissionOverwrites=[{id:everyone.id,allow:[PermissionFlagsBits.ViewChannel],deny:[PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.SendMessages,PermissionFlagsBits.SendMessagesInThreads,PermissionFlagsBits.CreatePublicThreads,PermissionFlagsBits.CreatePrivateThreads,PermissionFlagsBits.Connect]}];
   const channel=await i.guild.channels.create({name:(label+":0").slice(0,100),type:channelType,parent:category?.id??null,reason:"Crear contador desde dashboard",permissionOverwrites});
   c.counters.push({channelId:channel.id,type,label,roleId:role?.id||null,channelKind:kind});await refresh(i.guild);
   await i.reply({content:"Contador creado en <#"+channel.id+">. El canal es visible, pero los miembros no pueden leer su historial, escribir ni conectarse. Puedes desvincularlo desde el panel sin borrar el canal.",ephemeral:true});return true;
  }
  if(i.isModalSubmit()&&i.customId.startsWith("molly_st_counting_start:")){
   const start=Number(i.fields.getTextInputValue("start"));
   if(!Number.isInteger(start)||start<1||start>1000000){await i.reply({content:"El número inicial debe estar entre 1 y 1.000.000.",ephemeral:true});return true;}
   if(!c.counting?.channelId){await i.reply({content:"Primero selecciona el canal del juego de conteo en el panel.",ephemeral:true});return true;}
   c.counting.next=start;c.counting.lastUserId=null;await save();
   await i.reply({content:"El juego de conteo quedó configurado. El siguiente número válido es "+start+".",ephemeral:true});return true;
  }
 }catch(error){console.error("[MOLLY][DASHBOARD TOOLS]",error);if(!i.replied&&!i.deferred)await i.reply({content:"No se pudo guardar el cambio. Comprueba los permisos y vuelve a intentarlo.",ephemeral:true}).catch(()=>{});return true;}
 return true;
}

export async function handleServerToolsSlash(i){if(!i.isChatInputCommand()||!["automod","counter","counting","automessage","server-info","serverstatus"].includes(i.commandName))return false;if(!i.guild){await i.reply({content:"Usá este comando dentro de un servidor.",ephemeral:true});return true;}const c=cfg(i.guild.id),n=i.commandName;if(n!=="server-info"&&n!=="serverstatus"&&!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)&&!i.memberPermissions?.has(PermissionFlagsBits.Administrator)){await i.reply({content:"Necesitás Administrar servidor.",ephemeral:true});return true;}
if(n==="automod"){const sub=i.options.getSubcommand(),a=c.automod;if(sub==="configurar"){a.enabled=i.options.getBoolean("activar");for(const [k,o] of [["spam","spam"],["links","enlaces"],["invites","invitaciones"],["caps","mayusculas"],["mentions","menciones"]]){const v=i.options.getBoolean(o);if(v!==null)a[k]=v;}a.timeoutMinutes=i.options.getInteger("timeout")??a.timeoutMinutes;const words=i.options.getString("palabras_bloqueadas");if(words!==null)a.badWords=words.split(",").map(x=>x.trim().toLowerCase()).filter(Boolean).slice(0,30);await save();}await i.reply({embeds:[em("🛡️ AutoMod", "Estado: "+(a.enabled?"Activado":"Desactivado")+"\nSpam: "+a.spam+" · Enlaces: "+a.links+" · Invitaciones: "+a.invites+" · Mayúsculas: "+a.caps+" · Menciones: "+a.mentions+"\nTimeout: "+a.timeoutMinutes+" min")],ephemeral:true});}
else if(n==="counter"){const sub=i.options.getSubcommand();if(sub==="crear"){const channelKind=i.options.getString("tipo_canal"),type=i.options.getString("tipo"),label=i.options.getString("etiqueta").replace(/:/g,"").trim(),role=i.options.getRole("rol"),category=i.options.getChannel("categoria");if(!label){await i.reply({content:"Escribe una etiqueta válida para el contador.",ephemeral:true});return true;}if(type==="role"&&!role){await i.reply({content:"Elegí el rol que querés contar.",ephemeral:true});return true;}if(channelKind==="forum"&&!i.guild.features.includes("COMMUNITY")){await i.reply({content:"Los canales de foro solo están disponibles en servidores que tienen activada la función Comunidad.",ephemeral:true});return true;}const channelType=channelKind==="text"?ChannelType.GuildText:channelKind==="voice"?ChannelType.GuildVoice:ChannelType.GuildForum;const everyone=i.guild.roles.everyone;const permissionOverwrites=[{id:everyone.id,allow:[PermissionFlagsBits.ViewChannel],deny:[PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.SendMessages,PermissionFlagsBits.SendMessagesInThreads,PermissionFlagsBits.CreatePublicThreads,PermissionFlagsBits.CreatePrivateThreads,PermissionFlagsBits.Connect]}];let ch;try{ch=await i.guild.channels.create({name:(label+":0").slice(0,100),type:channelType,parent:category?.id??null,reason:"Crear canal contador de Molly",permissionOverwrites});}catch(error){await i.reply({content:"No pude crear el canal. Comprueba que Molly tenga Administrar canales y que su rol esté por encima de los permisos necesarios.",ephemeral:true});return true;}c.counters.push({channelId:ch.id,type,label,roleId:role?.id||null,channelKind});await refresh(i.guild);await i.reply({content:"Canal contador creado: <#"+ch.id+">. Los miembros podrán verlo en la lista de canales, pero no leer su historial, enviar mensajes, conectarse ni crear publicaciones. Molly actualizará la cifra automáticamente.",ephemeral:true});}else if(sub==="listar")await i.reply({embeds:[em("🔢 Contadores",c.counters.map(x=>"<#"+x.channelId+"> · "+x.label+":{count} · "+x.type).join("\n")||"No hay contadores.")],ephemeral:true});else if(sub==="etiqueta"){const id=i.options.getString("canal_id"),label=i.options.getString("etiqueta").replace(/:/g,"").trim(),item=c.counters.find(x=>x.channelId===id);if(!item){await i.reply({content:"No encontré ese contador.",ephemeral:true});return true;}item.label=label;await refresh(i.guild);await i.reply({content:"Etiqueta actualizada. El formato conserva el número: "+label+":N.",ephemeral:true});}else{const id=i.options.getString("canal_id");c.counters=c.counters.filter(x=>x.channelId!==id);await save();await i.reply({content:"Contador eliminado.",ephemeral:true});}}
else if(n==="counting"){if(i.options.getSubcommand()==="configurar"){c.counting={channelId:i.options.getChannel("canal").id,next:i.options.getInteger("inicio")||1,lastUserId:null};await save();await i.reply({content:"Conteo configurado. El próximo resultado debe ser "+c.counting.next+". Acepta sumas, restas, multiplicaciones, divisiones, potencias y raíces.",ephemeral:true});}else await i.reply({embeds:[em("🔢 Conteo","Canal: "+(c.counting?"<#"+c.counting.channelId+">":"Sin configurar")+"\nSiguiente: "+(c.counting?.next||1))],ephemeral:true});}
else if(n==="automessage"){if(i.options.getSubcommand()==="desactivar"){delete c.automessages.welcome;await save();await i.reply({content:"Bienvenida automática desactivada.",ephemeral:true});}else{const ch=i.options.getChannel("canal"),image=i.options.getString("imagen");if(image){try{const url=new URL(image);if(url.protocol!=="https:")throw new Error();}catch{await i.reply({content:"La imagen del embed debe tener una URL HTTPS válida.",ephemeral:true});return true;}}c.automessages.welcome={channelId:ch.id,message:i.options.getString("mensaje")||"¡Bienvenido/a, {user}! Ya somos {members}.",title:i.options.getString("titulo"),description:i.options.getString("descripcion"),color:(i.options.getString("color")||"E8A8D8").replace(/^#/,""),image};await save();await i.reply({content:"Bienvenida guardada. Placeholders: {user}, {username}, {server}, {members}. Puede incluir título, descripción, color e imagen en el embed.",ephemeral:true});}}
else{await i.guild.members.fetch().catch(()=>{});const g=i.guild,h=g.members.cache.filter(m=>!m.user.bot).size;await i.reply({embeds:[em("📊 Estado del servidor · "+g.name,"Miembros: "+g.memberCount+"\nPersonas: "+h+" · Bots: "+(g.memberCount-h)+"\nCanales: "+g.channels.cache.size+" · Roles: "+g.roles.cache.size+"\nBoosts: "+g.premiumSubscriptionCount+" · Nivel: "+g.premiumTier+"\nCreado: <t:"+Math.floor(g.createdTimestamp/1000)+":D>")],ephemeral:true});}return true;}
export async function handleServerToolsMessage(m){if(!m.guild||m.author.bot)return false;const c=cfg(m.guild.id);if(c.counting?.channelId===m.channel.id){const v=calc(m.content),next=Number(c.counting.next)||1;if(v!==null&&Math.abs(v-next)<1e-9&&c.counting.lastUserId!==m.author.id){c.counting.next++;c.counting.lastUserId=m.author.id;await m.react("✅").catch(()=>{});await save();}else{await m.react("❌").catch(()=>{});await m.reply("Ese no era el número correcto. Sigue siendo "+next+".").catch(()=>{});}}
const a=c.automod;if(!a.enabled||admin(m.member))return false;const t=m.content||"",why=[];if(a.invites&&/(discord\.gg\/|discord(?:app)?\.com\/invite\/)/i.test(t))why.push("invitación");if(a.links&&/https?:\/\//i.test(t))why.push("enlace");const letters=t.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g,"");const caps=t.replace(/[^A-ZÁÉÍÓÚÜÑ]/g,"");if(a.caps&&letters.length>12&&caps.length/letters.length>.8)why.push("mayúsculas");if(a.mentions&&(m.mentions.users.size+m.mentions.roles.size>=5||m.mentions.everyone))why.push("menciones masivas");if((a.badWords||[]).some(w=>w&&t.toLowerCase().includes(w)))why.push("palabra bloqueada");const map=m.client.__mollySpam||(m.client.__mollySpam=new Map()),key=m.guild.id+":"+m.author.id,now=Date.now(),arr=(map.get(key)||[]).filter(x=>now-x<7000);arr.push(now);map.set(key,arr);if(a.spam&&arr.length>=6)why.push("spam");if(why.length){await m.delete().catch(()=>{});const offender=m.member||await m.guild.members.fetch(m.author.id).catch(()=>null);if(offender)await offender.timeout((Number(a.timeoutMinutes)||10)*60000,"AutoMod: "+why.join(", ")).catch(()=>{});await m.channel.send("⚠️ <@"+m.author.id+"> mensaje moderado por Molly: "+why.join(", ")+".").catch(()=>{});return true;}return false;}
export async function handleServerToolsMemberAdd(member){refresh(member.guild).catch(()=>{});let communityWelcome=false;try{const community=(isDatabaseReady()?await getStoredJson("community-config.json",null):null)??loadLocal();communityWelcome=Boolean(community.guildEvents?.[member.guild.id]?.welcomeChannelId || ["private","both"].includes(community.guildEvents?.[member.guild.id]?.welcomeMode));}catch{}if(communityWelcome)return;const w=cfg(member.guild.id).automessages.welcome;if(!w)return;const ch=await member.guild.channels.fetch(w.channelId).catch(()=>null);if(!ch?.isTextBased())return;const rep=s=>String(s||"").replaceAll("{user}","<@"+member.id+">").replaceAll("{username}",member.user.username).replaceAll("{server}",member.guild.name).replaceAll("{members}",String(member.guild.memberCount));const payload={content:rep(w.message),allowedMentions:{users:[member.id]}};if(w.title||w.description||w.image){const e=new EmbedBuilder().setColor(/^[0-9a-f]{6}$/i.test(w.color)?parseInt(w.color,16):0xE8A8D8);if(w.title)e.setTitle(rep(w.title));e.setDescription(rep(w.description||w.message));if(w.image)e.setImage(w.image);payload.embeds=[e];}await ch.send(payload).catch(()=>{});}
export async function handleServerToolsMemberRemove(member){await refresh(member.guild).catch(()=>{});}
export async function handleServerToolsBanChange(guild){await refresh(guild).catch(()=>{});}
export async function handleServerToolsMemberUpdate(oldMember,newMember){await refresh(newMember.guild).catch(()=>{});}
export function stopServerTools(){if(globalThis.__mollyCounters){clearInterval(globalThis.__mollyCounters);globalThis.__mollyCounters=null;}}
export function startServerTools(client){stopServerTools();globalThis.__mollyCounters=setInterval(async()=>{for(const g of client.guilds.cache.values())await refresh(g).catch(()=>{});},900000);for(const g of client.guilds.cache.values())refresh(g).catch(()=>{});}
