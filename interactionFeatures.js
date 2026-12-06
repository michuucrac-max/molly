import fs from "node:fs";
import path from "node:path";
import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";

const FILE=path.resolve("./interaction-data.json");
const CATALOG=path.resolve("./interaction-links.json");
const DEFAULT={guilds:{},users:{},marriages:{}};
function read(file,fallback){try{return JSON.parse(fs.readFileSync(file,"utf8"));}catch{return structuredClone(fallback);}}
let data=isDatabaseReady()?(await getStoredJson("interaction-data.json",null)??read(FILE,DEFAULT)):read(FILE,DEFAULT);
data.guilds||={};data.users||={};data.marriages||={};
async function save(){const tmp=FILE+".tmp";fs.writeFileSync(tmp,JSON.stringify(data,null,2));fs.renameSync(tmp,FILE);if(isDatabaseReady())await setStoredJson("interaction-data.json",data);}
function profile(id){data.users[id]||={given:0,received:0,actions:{}};return data.users[id];}
let catalog=read(CATALOG,{});
const actionNames=Object.keys(catalog.actions||{});
export async function initializeInteractionLibrary(){
 if(!isDatabaseReady())return false;
 const stored=await getStoredJson("interaction-links.json",null).catch(()=>null);
 if(stored&&stored.actions&&typeof stored.actions==="object"){catalog=stored;return true;}
 return false;
}
async function saveCatalog(){
 const tmp=CATALOG+".tmp";
 fs.writeFileSync(tmp,JSON.stringify(catalog,null,2));
 fs.renameSync(tmp,CATALOG);
 if(isDatabaseReady())await setStoredJson("interaction-links.json",catalog);
}
export async function handleInteractionLibraryMessage(message){
 if(!message||message.author?.bot||message.channelId!=="1579210470450143403")return false;
 const channelId=message.channelId;
 const actionFromText=String(message.content||"").trim()?findAction(message.content.trim()):null;
 const attachments=[...message.attachments.values()];
 const attachmentGifs=attachments.filter(file=>String(file.contentType||"").toLowerCase()==="image/gif"||String(file.name||"").toLowerCase().endsWith(".gif")).map(file=>file.url);
 const embedGifs=(message.embeds||[]).flatMap(embed=>[embed.image?.url,embed.thumbnail?.url]).filter(url=>typeof url==="string"&&/\\.gif(?:[?#]|$)/i.test(url));
 const linkedGifs=(String(message.content||"").match(/https:\/\/[^\\s<>]+/gi)||[]).filter(url=>/\\.gif(?:[?#]|$)/i.test(url));
 const candidates=[...new Set([...attachmentGifs,...embedGifs,...linkedGifs])];
 catalog.activeActionByChannel||={};
 if(actionFromText){
  catalog.activeActionByChannel[channelId]=actionFromText;
  if(!candidates.length){
   await saveCatalog();
   await message.reply("🎞️ Acción seleccionada: **"+(catalog.actions[actionFromText]?.label||actionFromText)+"**. Ahora publica los GIF en mensajes siguientes; se añadirán a esta acción hasta que escribas otra.").catch(()=>{});
   return true;
  }
 }
 if(!candidates.length){
  if(attachments.length){
   await message.reply("Solo puedo registrar archivos GIF en esta biblioteca. Adjunta GIF o comparte un enlace directo terminado en .gif.").catch(()=>{});
   return true;
  }
  return Boolean(actionFromText);
 }
 const action=actionFromText||catalog.activeActionByChannel[channelId];
 if(!action){
  await message.reply("Primero escribe el nombre de una acción, por ejemplo **pat pat**, **hug** o **cuddle**. Después publica sus GIF.").catch(()=>{});
  return true;
 }
 const entry=catalog.actions[action]||{label:action,links:[]};
 entry.links=Array.isArray(entry.links)?entry.links:[];
 const known=new Set(entry.links.map(value=>String(value).split("?")[0]));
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
 await saveCatalog();
 await message.reply(added
  ? "✅ Añadí **"+added+"** GIF a **"+(entry.label||action)+"**. La biblioteca ahora tiene **"+entry.links.length+"** GIF para esta acción."
  : "Esos GIF ya estaban registrados o no pude validar sus enlaces.").catch(()=>{});
 return true;
}
const interact=new SlashCommandBuilder().setName("interact").setDescription("Enviar una interacción social con GIF.")
 .addStringOption(o=>o.setName("accion").setDescription("Tipo de interacción").setRequired(true).addChoices(...actionNames.slice(0,25).map(x=>({name:String(catalog.actions[x]?.label||x).slice(0,100),value:x}))))
 .addUserOption(o=>o.setName("usuario").setDescription("Persona con quien interactuar").setRequired(true));
const stats=new SlashCommandBuilder().setName("interactions").setDescription("Consultar tus estadísticas de interacciones.")
 .addUserOption(o=>o.setName("usuario").setDescription("Consultar a otra persona"));
const marriage=new SlashCommandBuilder().setName("wedding").setDescription("Sistema de bodas de Molly.")
 .addSubcommand(s=>s.setName("propose").setDescription("Enviar una propuesta de boda.").addUserOption(o=>o.setName("usuario").setDescription("Persona a quien proponer").setRequired(true)))
 .addSubcommand(s=>s.setName("accept").setDescription("Aceptar una propuesta pendiente."))
 .addSubcommand(s=>s.setName("decline").setDescription("Rechazar una propuesta pendiente."))
 .addSubcommand(s=>s.setName("status").setDescription("Consultar tu estado de boda."));
export const interactionSlashCommands=[interact.toJSON(),stats.toJSON(),marriage.toJSON()];
function pick(list){return list[Math.floor(Math.random()*list.length)];}
function validUrl(value){try{const u=new URL(value);return u.protocol==="https:";}catch{return false;}}
const actionAliases={pat:["pat pat","headpat","head pat"],hug:["hug","hugs"],kiss:["kiss","kisses"],cuddle:["cuddle","cuddles"],highfive:["high five","high-five"],handhold:["hand hold","hold hands"],slap:["slap","slaps"],bite:["bite","bites"],poke:["poke","pokes"],wave:["wave","waves"],dance:["dance","dances"],blush:["blush"],cry:["cry"],smile:["smile"],bonk:["bonk"],cheer:["cheer"],laugh:["laugh"],wink:["wink"],nom:["nom"],love:["love"]};
function findAction(raw){
 const value=String(raw||"").trim().toLowerCase().replace(/\s+/g," ");
 return actionNames.find(key=>key===value||String(catalog.actions[key]?.label||"").toLowerCase()===value||(actionAliases[key]||[]).includes(value))||null;
}

function buttons(action,targetId){return new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_interact:"+action+":"+targetId).setLabel("Corresponder").setStyle(ButtonStyle.Primary));}
export async function handleInteractionFeatures(i){
 if(!i.isChatInputCommand())return false;
 if(i.commandName==="interactions"){
  const id=i.options.getUser("usuario")?.id||i.user.id,p=profile(id);
  await i.reply({embeds:[new EmbedBuilder().setColor(0xE8A8D8).setTitle("Interacciones de "+(i.options.getUser("usuario")?.username||i.user.username)).addFields({name:"Interacciones enviadas",value:String(p.given),inline:true},{name:"Interacciones recibidas",value:String(p.received),inline:true}).setDescription(Object.entries(p.actions||{}).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>"• "+k+": "+v).join("\n")||"Aún no hay interacciones registradas.")],ephemeral:true});return true;
 }
 if(i.commandName==="wedding"){
  const sub=i.options.getSubcommand(),me=i.user.id;
  if(sub==="propose"){
   const target=i.options.getUser("usuario",true);
   if(target.bot||target.id===me){await i.reply({content:"Elige a otra persona; no puedes proponerte matrimonio a ti mismo ni a un bot.",ephemeral:true});return true;}
   const existing=Object.values(data.marriages).find(x=>x.status==="married"&&(x.a===me||x.b===me||x.a===target.id||x.b===target.id));
   if(existing){await i.reply({content:"Una de las dos personas ya tiene una boda registrada.",ephemeral:true});return true;}
   const pending=Object.values(data.marriages).find(x=>x.status==="pending"&&(x.a===me||x.b===me||x.a===target.id||x.b===target.id));
   if(pending){await i.reply({content:"Ya existe una propuesta pendiente que involucra a una de las dos personas.",ephemeral:true});return true;}
   const id=Date.now().toString(36)+Math.random().toString(36).slice(2,7);data.marriages[id]={id,a:me,b:target.id,status:"pending",createdAt:Date.now(),guildId:i.guildId};await save();
   const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("molly_wedding:accept:"+id).setLabel("Aceptar").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("molly_wedding:decline:"+id).setLabel("Rechazar").setStyle(ButtonStyle.Secondary));
   await i.reply({content:"💍 <@"+me+"> ha enviado una propuesta de boda a <@"+target.id+">. Solo esa persona puede responder.",components:[row],allowedMentions:{users:[target.id]}});return true;
  }
  if(sub==="accept"||sub==="decline"){
   const pending=Object.values(data.marriages).find(x=>x.status==="pending"&&x.b===me);
   if(!pending){await i.reply({content:"No tienes propuestas pendientes.",ephemeral:true});return true;}
   pending.status=sub==="accept"?"married":"declined";pending.respondedAt=Date.now();await save();
   await i.reply({content:sub==="accept"?"💍 ¡La boda ha sido confirmada! <@"+pending.a+"> y <@"+pending.b+"> ahora figuran como pareja.":"La propuesta ha sido rechazada.",allowedMentions:{parse:[]}});return true;
  }
  const married=Object.values(data.marriages).find(x=>x.status==="married"&&(x.a===me||x.b===me));
  await i.reply({content:married?"💍 Tu boda registrada es con <@"+(married.a===me?married.b:married.a)+">.":"No tienes una boda registrada.",ephemeral:true});return true;
 }
 if(i.commandName==="interact"){
  const action=i.options.getString("accion",true),target=i.options.getUser("usuario",true);
  if(!i.guild){await i.reply({content:"Usa esta interacción dentro de un servidor.",ephemeral:true});return true;}
  if(target.bot||target.id===i.user.id){await i.reply({content:"Elige a otra persona que participe en la interacción.",ephemeral:true});return true;}
  const config=catalog.actions?.[action],urls=(config?.links||[]).filter(validUrl);
  if(!urls.length){await i.reply({content:"Esta interacción todavía no tiene GIF configurados.",ephemeral:true});return true;}
  const sender=profile(i.user.id),receiver=profile(target.id);sender.given++;receiver.received++;sender.actions[action]=(sender.actions[action]||0)+1;
  await save();
  const embed=new EmbedBuilder().setColor(0xE8A8D8).setDescription("**"+i.user.username+"** ha enviado **"+action+"** a **"+target.username+"**.").setImage(pick(urls)).setFooter({text:""+sender.given+" enviadas · "+receiver.received+" recibidas"});
  await i.reply({embeds:[embed],components:[buttons(action,i.user.id)],allowedMentions:{parse:[]}});return true;
 }
 return false;
}
export async function handleInteractionFeatureButton(i){
 if(!i.isButton())return false;
 if(i.customId.startsWith("molly_interact:")){
  const [,action,originalId]=i.customId.split(":");
  if(i.user.id===originalId){await i.reply({content:"No puedes corresponderte a ti mismo.",ephemeral:true});return true;}
  const urls=(catalog.actions?.[action]?.links||[]).filter(validUrl);if(!urls.length){await i.reply({content:"No hay GIF disponibles para esta acción.",ephemeral:true});return true;}
  const sender=profile(i.user.id),receiver=profile(originalId);sender.given++;receiver.received++;sender.actions[action]=(sender.actions[action]||0)+1;await save();
  await i.reply({embeds:[new EmbedBuilder().setColor(0xE8A8D8).setDescription("**"+i.user.username+"** ha correspondido **"+action+"** a <@"+originalId+">.").setImage(pick(urls))],allowedMentions:{parse:[]}});return true;
 }
 if(i.customId.startsWith("molly_wedding:")){
  const [,action,id]=i.customId.split(":"),proposal=data.marriages[id];
  if(!proposal||proposal.status!=="pending"){await i.reply({content:"Esta propuesta ya no está disponible.",ephemeral:true});return true;}
  if(i.user.id!==proposal.b){await i.reply({content:"Solo la persona destinataria puede responder.",ephemeral:true});return true;}
  proposal.status=action==="accept"?"married":"declined";proposal.respondedAt=Date.now();await save();
  await i.update({content:action==="accept"?"💍 ¡Boda confirmada! <@"+proposal.a+"> y <@"+proposal.b+"> ahora figuran como pareja.":"La propuesta de boda fue rechazada.",components:[],allowedMentions:{parse:[]}});return true;
 }
 return false;
}

export async function handleInteractionPrefix(message,command,args=[]){
 if(!message.guild||message.author.bot)return false;
 if(command==="interactions"||command==="interaction-stats"){
  const mentioned=message.mentions.users.first(),p=profile(mentioned?.id||message.author.id);
  await message.reply({embeds:[new EmbedBuilder().setColor(0xE8A8D8).setTitle("Interacciones de "+(mentioned?.username||message.author.username)).addFields({name:"Enviadas",value:String(p.given),inline:true},{name:"Recibidas",value:String(p.received),inline:true}).setDescription(Object.entries(p.actions||{}).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>"• "+(catalog.actions[k]?.label||k)+": "+v).join("\n")||"Aún no hay interacciones registradas.")]});return true;
 }
 const directAction=command!=="interact"&&command!=="interaction"?findAction(command):null;
 if(!directAction&&command!=="interact"&&command!=="interaction")return false;
 const action=directAction||findAction(args[0]);
 if(!action){await message.reply("Indica una interacción válida. Ejemplo: m;hug @usuario. Acciones: "+actionNames.map(k=>catalog.actions[k]?.label||k).join(", "));return true;}
 const target=message.mentions.users.first()||message.guild.members.cache.get(String((directAction?args[0]:args[1])||"").replace(/[<@!>]/g,""))?.user;
 if(!target||target.bot||target.id===message.author.id){await message.reply("Menciona a una persona válida para la interacción.");return true;}
 const config=catalog.actions?.[action],urls=(config?.links||[]).filter(validUrl);
 if(!urls.length){await message.reply("La interacción está disponible, pero todavía no tiene GIF configurados en la biblioteca local.");return true;}
 const sender=profile(message.author.id),receiver=profile(target.id);sender.given++;receiver.received++;sender.actions[action]=(sender.actions[action]||0)+1;await save();
 await message.reply({embeds:[new EmbedBuilder().setColor(0xE8A8D8).setDescription("**"+message.author.username+"** ha enviado **"+(config.label||action)+"** a **"+target.username+"**.").setImage(pick(urls)).setFooter({text:sender.given+" enviadas · "+receiver.received+" recibidas"})],components:[buttons(action,message.author.id)],allowedMentions:{parse:[]}});
 return true;
}
