import fs from "node:fs";
import path from "node:path";
import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, ChannelSelectMenuBuilder } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
import { collectDashboardFields } from "./dashboardInput.js";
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
const em=(t,d)=>new EmbedBuilder().setColor(0xE8A8D8).setTitle(t).setDescription(d).setFooter({text:"Molly • Herramientas · Observatorio kitsune"});
export const serverToolSlashCommands=[
 new SlashCommandBuilder().setName("automod").setDescription("Configure automatic spam, link, invite and message filters.").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild).addSubcommand(s=>s.setName("configure").setDescription("Enable and configure AutoMod.").addBooleanOption(o=>o.setName("enable").setDescription("Enable or pause Molly's entire AutoMod system.").setRequired(true)).addBooleanOption(o=>o.setName("spam").setDescription("Detect repeated message bursts.").setRequired(false)).addBooleanOption(o=>o.setName("links").setDescription("Block links when this rule is enabled.").setRequired(false)).addBooleanOption(o=>o.setName("invites").setDescription("Block Discord invites posted in the server.").setRequired(false)).addBooleanOption(o=>o.setName("capitalisation").setDescription("Detect excessive capitalisation.").setRequired(false)).addBooleanOption(o=>o.setName("mentions").setDescription("Limit mass mentions.").setRequired(false)).addStringOption(o=>o.setName("blocked_words").setDescription("Comma-separated words that trigger the filter (up to 30).").setMaxLength(500).setRequired(false)).addIntegerOption(o=>o.setName("timeout").setDescription("Timeout duration in minutes.").setMinValue(1).setMaxValue(1440).setRequired(false))).addSubcommand(s=>s.setName("status").setDescription("View the current configuration.")),
 new SlashCommandBuilder().setName("counter").setDescription("Create and manage the server's public counter channels.").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild).addSubcommand(s=>s.setName("create").setDescription("Create a new counter channel.").addStringOption(o=>o.setName("channel_type").setDescription("Type of channel to create.").setRequired(true).addChoices({name:"Text",value:"text"},{name:"Voice",value:"voice"},{name:"Forum (Community-enabled servers)",value:"forum"})).addStringOption(o=>o.setName("type").setDescription("Data to count.").setRequired(true).addChoices({name:"Members",value:"members"},{name:"People",value:"humans"},{name:"Bots",value:"bots"},{name:"Banned members",value:"bans"},{name:"Members with a role",value:"role"})).addStringOption(o=>o.setName("label").setDescription("Text shown before :number; for example, members.").setMaxLength(70).setRequired(true)).addChannelOption(o=>o.setName("category").setDescription("Category where the counter will be created (optional).").addChannelTypes(ChannelType.GuildCategory).setRequired(false)).addRoleOption(o=>o.setName("role").setDescription("Role to count.").setRequired(false))).addSubcommand(s=>s.setName("label").setDescription("Change the label of an existing counter.").addStringOption(o=>o.setName("channel_id").setDescription("Counter channel ID.").setRequired(true)).addStringOption(o=>o.setName("label").setDescription("New label, for example, members.").setMaxLength(70).setRequired(true))).addSubcommand(s=>s.setName("edit").setDescription("Change the label, data type or role used by an existing counter.").addStringOption(o=>o.setName("channel_id").setDescription("Counter channel ID.").setRequired(true)).addStringOption(o=>o.setName("type").setDescription("New data to count.").addChoices({name:"Members",value:"members"},{name:"People",value:"humans"},{name:"Bots",value:"bots"},{name:"Banned members",value:"bans"},{name:"Members with a role",value:"role"})).addStringOption(o=>o.setName("label").setDescription("New text shown before the count.").setMaxLength(70)).addRoleOption(o=>o.setName("role").setDescription("Role to count when data type is role."))).addSubcommand(s=>s.setName("list").setDescription("List counters.")).addSubcommand(s=>s.setName("delete").setDescription("Delete a counter and stop updating its channel.").addStringOption(o=>o.setName("channel_id").setDescription("Channel ID.").setRequired(true))),
 new SlashCommandBuilder().setName("counting").setDescription("Configure the channel used for the community count.").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild).addSubcommand(s=>s.setName("configure").setDescription("Configure the channel.").addChannelOption(o=>o.setName("channel").setDescription("Text channel where members will post results.").addChannelTypes(ChannelType.GuildText).setRequired(true)).addIntegerOption(o=>o.setName("start_number").setDescription("First number to be posted in the channel (1–1,000,000).").setMinValue(1).setMaxValue(1000000).setRequired(false))).addSubcommand(s=>s.setName("status").setDescription("View the counting channel and the next valid number.")),
 new SlashCommandBuilder().setName("server-info").setDescription("View general server, member and statistics information.")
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
export async function handleServerToolsDashboardInteraction(i){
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
    if(type==="role"&&!/^\\d{17,20}$/.test(roleId)){await i.followUp({content:"Para contar un rol, introduce un ID de rol válido.",ephemeral:true}).catch(()=>{});return true;}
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

 }catch(error){console.error("[MOLLY][DASHBOARD TOOLS]",error);if(!i.replied&&!i.deferred)await i.reply({content:"No se pudo guardar el cambio. Comprueba los permisos y vuelve a intentarlo.",ephemeral:true}).catch(()=>{});return true;}
 return true;
}

export async function handleServerToolsPrefix(message, commandName) {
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
 if(i.isChatInputCommand()&&i.commandName==="configure"){
  const section=i.options.getSubcommand(false);
  if(section==="counters"||section==="counting")return openServerToolsDashboardPanel(i,section);
 }
 if(!i.isChatInputCommand()||!["automod","counter","counting","server-info","serverstatus"].includes(i.commandName))return false;if(!i.guild){await i.reply({content:"Usá este comando dentro de un servidor.",ephemeral:true});return true;}const c=cfg(i.guild.id),n=i.commandName;if(n!=="server-info"&&n!=="serverstatus"&&!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)&&!i.memberPermissions?.has(PermissionFlagsBits.Administrator)){await i.reply({content:"Necesitás Administrar servidor.",ephemeral:true});return true;}
if(n==="automod"){const sub=i.options.getSubcommand(),a=c.automod;if(sub==="configure"){a.enabled=i.options.getBoolean("enable");for(const [k,o] of [["spam","spam"],["links","enlaces"],["invites","invitaciones"],["caps","mayusculas"],["mentions","menciones"]]){const v=i.options.getBoolean(({links:"links",invites:"invites",caps:"capitalisation",mentions:"mentions"}[k]||o));if(v!==null)a[k]=v;}a.timeoutMinutes=i.options.getInteger("timeout")??a.timeoutMinutes;const words=i.options.getString("blocked_words");if(words!==null)a.badWords=words.split(",").map(x=>x.trim().toLowerCase()).filter(Boolean).slice(0,30);await save();}await i.reply({embeds:[em("🛡️ AutoMod", "Estado: "+(a.enabled?"Activado":"Desactivado")+"\nSpam: "+a.spam+" · Enlaces: "+a.links+" · Invitaciones: "+a.invites+" · Mayúsculas: "+a.caps+" · Menciones: "+a.mentions+"\nTimeout: "+a.timeoutMinutes+" min")],ephemeral:true});}
else if(n==="counter"){const sub=i.options.getSubcommand();if(sub==="create"){const channelKind=i.options.getString("channel_type"),type=i.options.getString("type"),label=i.options.getString("label").replace(/:/g,"").trim(),role=i.options.getRole("role"),category=i.options.getChannel("category");if(!label){await i.reply({content:"Escribe una etiqueta válida para el contador.",ephemeral:true});return true;}if(type==="role"&&!role){await i.reply({content:"Elegí el rol que querés contar.",ephemeral:true});return true;}if(channelKind==="forum"&&!i.guild.features.includes("COMMUNITY")){await i.reply({content:"Los canales de foro solo están disponibles en servidores que tienen activada la función Comunidad.",ephemeral:true});return true;}const channelType=channelKind==="text"?ChannelType.GuildText:channelKind==="voice"?ChannelType.GuildVoice:ChannelType.GuildForum;const everyone=i.guild.roles.everyone;const permissionOverwrites=[{id:everyone.id,allow:[PermissionFlagsBits.ViewChannel],deny:[PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.SendMessages,PermissionFlagsBits.SendMessagesInThreads,PermissionFlagsBits.CreatePublicThreads,PermissionFlagsBits.CreatePrivateThreads,PermissionFlagsBits.Connect]}];let ch;try{ch=await i.guild.channels.create({name:(label+":0").slice(0,100),type:channelType,parent:category?.id??null,reason:"Crear canal contador de Molly",permissionOverwrites});}catch(error){await i.reply({content:"No pude crear el canal. Comprueba que Molly tenga Administrar canales y que su rol esté por encima de los permisos necesarios.",ephemeral:true});return true;}c.counters.push({channelId:ch.id,type,label,roleId:role?.id||null,channelKind});await refresh(i.guild);await i.reply({content:"Canal contador creado: <#"+ch.id+">. Los miembros podrán verlo en la lista de canales, pero no leer su historial, enviar mensajes, conectarse ni crear publicaciones. Molly actualizará la cifra automáticamente.",ephemeral:true});}else if(sub==="list")await i.reply({embeds:[em("🔢 Contadores",c.counters.map(x=>"<#"+x.channelId+"> · "+x.label+":{count} · "+x.type).join("\n")||"No hay contadores.")],ephemeral:true});else if(sub==="label"){const id=i.options.getString("channel_id"),label=i.options.getString("label").replace(/:/g,"").trim(),item=c.counters.find(x=>x.channelId===id);if(!item){await i.reply({content:"No encontré ese contador.",ephemeral:true});return true;}item.label=label;await refresh(i.guild);await i.reply({content:"Etiqueta actualizada. El formato conserva el número: "+label+":N.",ephemeral:true});}else if(sub==="edit"){const id=i.options.getString("channel_id"),item=c.counters.find(x=>x.channelId===id);if(!item){await i.reply({content:"No encontré ese contador.",ephemeral:true});return true;}const type=i.options.getString("type"),label=i.options.getString("label"),role=i.options.getRole("role");if(type===null&&label===null&&!role){await i.reply({content:"Indica al menos un dato para cambiar: tipo, etiqueta o rol.",ephemeral:true});return true;}const nextLabel=label===null?null:label.replace(/:/g,"").trim();if(nextLabel!==null&&!nextLabel){await i.reply({content:"La etiqueta no puede estar vacía.",ephemeral:true});return true;}const nextType=type??(role?"role":item.type);const nextRoleId=role?.id||(nextType==="role"?item.roleId:null);if(nextType==="role"&&!nextRoleId){await i.reply({content:"Selecciona el rol que quieres contar cuando cambies el contador a ese tipo.",ephemeral:true});return true;}item.type=nextType;if(nextLabel!==null)item.label=nextLabel;item.roleId=nextType==="role"?nextRoleId:null;await refresh(i.guild);await i.reply({content:"Contador actualizado. Molly aplicó los nuevos criterios y actualizó el canal.",ephemeral:true});}else{const id=i.options.getString("channel_id");c.counters=c.counters.filter(x=>x.channelId!==id);await save();await i.reply({content:"Contador eliminado.",ephemeral:true});}}
else if(n==="counting"){if(i.options.getSubcommand()==="configure"){c.counting={channelId:i.options.getChannel("channel").id,next:i.options.getInteger("start_number")||1,lastUserId:null};await save();await i.reply({content:"Conteo configurado. El próximo resultado debe ser "+c.counting.next+". Acepta sumas, restas, multiplicaciones, divisiones, potencias y raíces.",ephemeral:true});}else await i.reply({embeds:[em("🔢 Conteo","Canal: "+(c.counting?"<#"+c.counting.channelId+">":"Sin configurar")+"\nSiguiente: "+(c.counting?.next||1))],ephemeral:true});}
else if(n==="automessage"){if(i.options.getSubcommand()==="desactivar"){delete c.automessages.welcome;await save();await i.reply({content:"Bienvenida automática desactivada.",ephemeral:true});}else{const ch=i.options.getChannel("channel"),image=i.options.getString("image");if(image){try{const url=new URL(image);if(url.protocol!=="https:")throw new Error();}catch{await i.reply({content:"La imagen del embed debe tener una URL HTTPS válida.",ephemeral:true});return true;}}c.automessages.welcome={channelId:ch.id,message:i.options.getString("message")||"¡Bienvenido/a, {user}! Ya somos {members}.",title:i.options.getString("title"),description:i.options.getString("description"),color:(i.options.getString("color")||"E8A8D8").replace(/^#/,""),image};await save();await i.reply({content:"Bienvenida guardada. Placeholders: {user}, {username}, {server}, {members}. Puede incluir título, descripción, color e imagen en el embed.",ephemeral:true});}}
else{await i.guild.members.fetch().catch(()=>{});const g=i.guild,h=g.members.cache.filter(m=>!m.user.bot).size;await i.reply({embeds:[em("📊 Estado del servidor · "+g.name,"Miembros: "+g.memberCount+"\nPersonas: "+h+" · Bots: "+(g.memberCount-h)+"\nCanales: "+g.channels.cache.size+" · Roles: "+g.roles.cache.size+"\nBoosts: "+g.premiumSubscriptionCount+" · Nivel: "+g.premiumTier+"\nCreado: <t:"+Math.floor(g.createdTimestamp/1000)+":D>")],ephemeral:true});}return true;}
export async function handleServerToolsMessage(m){if(!m.guild||m.author.bot)return false;const c=cfg(m.guild.id);if(c.counting?.channelId===m.channel.id){const v=calc(m.content),next=Number(c.counting.next)||1;if(v!==null&&Math.abs(v-next)<1e-9&&c.counting.lastUserId!==m.author.id){c.counting.next++;c.counting.lastUserId=m.author.id;await m.react("✅").catch(()=>{});await save();}else{await m.react("❌").catch(()=>{});await m.reply("Ese no era el número correcto. Sigue siendo "+next+".").catch(()=>{});}}
const a=c.automod;if(!a.enabled||admin(m.member))return false;const t=m.content||"",why=[];if(a.invites&&/(discord\.gg\/|discord(?:app)?\.com\/invite\/)/i.test(t))why.push("invitación");if(a.links&&/https?:\/\//i.test(t))why.push("enlace");const letters=t.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g,"");const caps=t.replace(/[^A-ZÁÉÍÓÚÜÑ]/g,"");if(a.caps&&letters.length>12&&caps.length/letters.length>.8)why.push("mayúsculas");if(a.mentions&&(m.mentions.users.size+m.mentions.roles.size>=5||m.mentions.everyone))why.push("menciones masivas");if((a.badWords||[]).some(w=>w&&t.toLowerCase().includes(w)))why.push("palabra bloqueada");const map=m.client.__mollySpam||(m.client.__mollySpam=new Map()),key=m.guild.id+":"+m.author.id,now=Date.now(),arr=(map.get(key)||[]).filter(x=>now-x<7000);arr.push(now);map.set(key,arr);if(a.spam&&arr.length>=6)why.push("spam");if(why.length){await m.delete().catch(()=>{});const offender=m.member||await m.guild.members.fetch(m.author.id).catch(()=>null);if(offender)await offender.timeout((Number(a.timeoutMinutes)||10)*60000,"AutoMod: "+why.join(", ")).catch(()=>{});await m.channel.send("⚠️ <@"+m.author.id+"> mensaje moderado por Molly: "+why.join(", ")+".").catch(()=>{});return true;}return false;}
export async function handleServerToolsMemberAdd(member){refresh(member.guild).catch(()=>{});let communityWelcome=false;try{const community=(isDatabaseReady()?await getStoredJson("community-config.json",null):null)??loadLocal();communityWelcome=Boolean(community.guildEvents?.[member.guild.id]?.welcomeChannelId || ["private","both"].includes(community.guildEvents?.[member.guild.id]?.welcomeMode));}catch{}if(communityWelcome)return;const w=cfg(member.guild.id).automessages.welcome;if(!w)return;const ch=await member.guild.channels.fetch(w.channelId).catch(()=>null);if(!ch?.isTextBased())return;const rep=s=>String(s||"").replaceAll("{user}","<@"+member.id+">").replaceAll("{username}",member.user.username).replaceAll("{server}",member.guild.name).replaceAll("{members}",String(member.guild.memberCount));const payload={content:rep(w.message),allowedMentions:{users:[member.id]}};if(w.title||w.description||w.image){const e=new EmbedBuilder().setColor(/^[0-9a-f]{6}$/i.test(w.color)?parseInt(w.color,16):0xE8A8D8);if(w.title)e.setTitle(rep(w.title));e.setDescription(rep(w.description||w.message));if(w.image)e.setImage(w.image);payload.embeds=[e];}await ch.send(payload).catch(()=>{});}
export async function handleServerToolsMemberRemove(member){await refresh(member.guild).catch(()=>{});}
export async function handleServerToolsBanChange(guild){await refresh(guild).catch(()=>{});}
export async function handleServerToolsMemberUpdate(oldMember,newMember){await refresh(newMember.guild).catch(()=>{});}
export function stopServerTools(){if(globalThis.__mollyCounters){clearInterval(globalThis.__mollyCounters);globalThis.__mollyCounters=null;}}
export function startServerTools(client){stopServerTools();globalThis.__mollyCounters=setInterval(async()=>{for(const g of client.guilds.cache.values())await refresh(g).catch(()=>{});},900000);for(const g of client.guilds.cache.values())refresh(g).catch(()=>{});}
