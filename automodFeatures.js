import { BIXIE_COLORS } from "./bixiePresentation.js";
// ─────────────────────────────────────────────────────────────
// MÓDULO · AutoMod, filtros y protección automática.
// ─────────────────────────────────────────────────────────────
import fs from "node:fs";
import path from "node:path";
import { AuditLogEvent, PermissionFlagsBits, UserFlags } from "discord.js";
import { getStoredJson,setStoredJson,isDatabaseReady } from "./database.js";

async function recordAutomaticModeration(...args){
 const mod=await import("./moderationFeatures.js");
 return mod.recordAutomaticModeration(...args);
}
const FILE=path.resolve("./automod-data.json");
const DEFAULT={guilds:{}};
function read(){try{return JSON.parse(fs.readFileSync(FILE,"utf8"));}catch{return structuredClone(DEFAULT);}}
let store=isDatabaseReady()?(await getStoredJson("automod-data.json",null)??read()):read();store.guilds||={};
async function save(){const tmp=FILE+".tmp";fs.writeFileSync(tmp,JSON.stringify(store,null,2));fs.renameSync(tmp,FILE);if(isDatabaseReady())await setStoredJson("automod-data.json",store);}
const defaults={
 enabled:false,invites:true,links:false,mentions:true,caps:true,spam:true,noStaffProtection:false,
 maxMentions:5,capsPercent:80,spamMessages:6,windowSeconds:8,timeoutMinutes:5,
 exemptRoles:[],exemptChannels:[],blockedWords:[],allowedDomains:[],
 raidEnabled:false,raidThreshold:8,raidWindowSeconds:20,raidAccountAgeHours:24,raidAction:"alert",raidTimeoutMinutes:10,
 unverifiedBotAction:"alert",allowedBotIds:[],
 botAdditionAction:"alert",botSpamEnabled:false,botSpamMessages:5,botSpamWindowSeconds:8,botSpamAction:"ban",botSpamDeleteDays:1,botSpamInviterAction:"alert",botSpamInviterTimeoutMinutes:60,
 banWaveEnabled:false,banWaveThreshold:8,banWaveWindowSeconds:15,banWaveAction:"timeout_actor",
 unbanWaveEnabled:false,unbanWaveThreshold:5,unbanWaveWindowSeconds:20,unbanWaveAction:"timeout_actor",
 kickWaveEnabled:false,kickWaveThreshold:5,kickWaveWindowSeconds:20,kickWaveAction:"timeout_actor",
 timeoutWaveEnabled:false,timeoutWaveThreshold:5,timeoutWaveWindowSeconds:20,timeoutWaveAction:"timeout_actor",
 untimeoutWaveEnabled:false,untimeoutWaveThreshold:5,untimeoutWaveWindowSeconds:20,untimeoutWaveAction:"timeout_actor",
 waveActorTimeoutMinutes:60
};
function settings(id){
 store.guilds[id]||=structuredClone(defaults);
 const s=store.guilds[id];
 for(const [k,v] of Object.entries(defaults))if(s[k]===undefined)s[k]=structuredClone(v);
 let migrated=false;
 if(s.wavePolicyVersion!==1){
  for(const key of ["banWaveAction","unbanWaveAction","kickWaveAction","timeoutWaveAction","untimeoutWaveAction"]){
   if(!s[key]||s[key]==="alert")s[key]="timeout_actor";
  }
  s.wavePolicyVersion=1;
  migrated=true;
 }
 if(migrated)save().catch(error=>console.warn("[BIXIE][AUTOMOD] No se pudo guardar la política de olas actualizada:",error.message));
 return s;
}
export function getAutoModerationDashboardSettings(guildId){return structuredClone(settings(String(guildId)));}
export async function updateAutoModerationDashboardSettings(guildId,patch){
 const s=settings(String(guildId));
 const allowed=Object.keys(defaults);
 for(const key of allowed)if(patch[key]!==undefined)s[key]=Array.isArray(defaults[key])?[...patch[key]]:patch[key];
 await save();return structuredClone(s);
}

// One-time migration for servers that had the retired server-tools AutoMod enabled.
// Keep active filters, move them to the single Security engine, and never overwrite
// a central AutoMod configuration that is already enabled.
async function migrateLegacyServerToolsAutoMod(){
 let legacy=null;
 try {
  legacy=isDatabaseReady()?await getStoredJson("server-tools-config.json",null):null;
  if(!legacy){
   const legacyFile=path.resolve("./server-tools-config.json");
   if(fs.existsSync(legacyFile))legacy=JSON.parse(fs.readFileSync(legacyFile,"utf8"));
  }
 } catch(error) {
  console.warn("[BIXIE][AUTOMOD] No se pudo leer la configuración heredada:",error.message);
  return;
 }
 const guilds=legacy?.guilds;
 if(!guilds||typeof guilds!=="object")return;
 let changed=false;
 for(const [guildId,guildData] of Object.entries(guilds)){
  const old=guildData?.automod;
  if(!old||old.enabled!==true)continue;
  const current=settings(String(guildId));
  if(current.legacyServerToolsAutoModMigrationVersion===1)continue;
  if(current.enabled!==true){
   current.enabled=true;
   for(const key of ["spam","links","invites","caps","mentions"]){
    if(typeof old[key]==="boolean")current[key]=old[key];
   }
   if(Number.isFinite(Number(old.timeoutMinutes))&&Number(old.timeoutMinutes)>=1){
    current.timeoutMinutes=Math.min(1440,Math.floor(Number(old.timeoutMinutes)));
   }
   if(Array.isArray(old.badWords)){
    current.blockedWords=[...new Set([...(Array.isArray(current.blockedWords)?current.blockedWords:[]),...old.badWords])]
      .map(word=>String(word).trim().toLowerCase())
      .filter(Boolean).slice(0,100);
   }
   const legacySpamLimit=Number(old.maxMessages);
   if(Number.isInteger(legacySpamLimit)&&legacySpamLimit>=3&&legacySpamLimit<=20){
    current.spamMessages=legacySpamLimit;
   }
  }
  current.legacyServerToolsAutoModMigrationVersion=1;
  changed=true;
 }
 if(changed)await save();
}
await migrateLegacyServerToolsAutoMod().catch(error=>{
 console.error("[BIXIE][AUTOMOD] Error migrando los filtros heredados:",error);
});

const recent=new Map(),strikes=new Map(),cooldowns=new Map(),raidJoins=new Map(),activeRaids=new Map(),auditWindows=new Map(),noticeCooldowns=new Map();
const processedAuditEntries=new Map(),waveCooldowns=new Map();
const botRecentMessages=new Map(),botAttackCooldowns=new Map();
const invitePattern=/(?:discord\.gg\/|discord(?:app)?\.com\/invite\/)/i;
function domainAllowed(url,allow){try{const host=new URL(url).hostname.toLowerCase();return allow.some(x=>host===x||host.endsWith("."+x));}catch{return false;}}
function pruneMap(map,now,maxAge){for(const [key,entries] of map){const fresh=entries.filter(x=>now-Number(typeof x==="object"?x.time:x)<maxAge);if(fresh.length)map.set(key,fresh);else map.delete(key);}}
function violation(message,s){
 const text=message.content||"",mentions=message.mentions.users.size+message.mentions.roles.size;
 if(s.invites&&invitePattern.test(text))return "Enlace de invitación";
 if(s.blockedWords.some(word=>word&&text.toLowerCase().includes(word.toLowerCase())))return "Palabra bloqueada";
 if(s.links&&/https?:\/\//i.test(text)){const urls=text.match(/https?:\/\/[^\s<>]+/gi)||[];if(urls.some(url=>!domainAllowed(url,s.allowedDomains)))return "Enlace no permitido";}
 if(s.mentions&&mentions>s.maxMentions)return "Exceso de menciones";
 const letters=text.replace(/[^a-záéíóúüñ]/gi,"");
 if(s.caps&&letters.length>=12){const upper=(letters.match(/[A-ZÁÉÍÓÚÜÑ]/g)||[]).length;if(upper/letters.length*100>=s.capsPercent)return "Mayúsculas excesivas";}
 if(s.spam){
  const key=message.guild.id+":"+message.author.id,now=Date.now(),items=(recent.get(key)||[]).filter(x=>now-x.time<s.windowSeconds*1000);
  const normalized=text.toLowerCase().normalize("NFKC").replace(/\s+/g," ").trim().slice(0,300);
  items.push({time:now,text:normalized,hasAttachment:message.attachments?.size>0});recent.set(key,items);
  const identical=items.filter(x=>x.text===normalized&&normalized.length>=8).length;
  const attachmentFlood=items.filter(x=>x.hasAttachment).length>=Math.max(3,s.spamMessages-2);
  if(items.length>=s.spamMessages||identical>=3||attachmentFlood)return "Spam, mensajes repetidos o flood de archivos";
 }
 return null;
}
async function applyStrike(message,reason,s){
 const key=message.guild.id+":"+message.author.id,now=Date.now(),last=cooldowns.get(key)||0;
 if(now-last<2500)return true;
 cooldowns.set(key,now);
 await message.delete().catch(()=>{});
 const count=(strikes.get(key)||0)+1;strikes.set(key,count);
 let timeoutApplied=false;
 if(count>=3){
  const bot=message.guild.members.me;
  if(bot?.permissions.has(PermissionFlagsBits.ModerateMembers)&&message.member?.moderatable){
   timeoutApplied=await message.member.timeout(s.timeoutMinutes*60000,"AutoMod: "+reason).then(()=>true).catch(()=>false);
   if(timeoutApplied)strikes.set(key,0);
  }
 }
 const notice=await message.channel.send({content:"<@"+message.author.id+"> mensaje retirado por **"+reason+"**."+(timeoutApplied?" Se aplicó una pausa temporal por infracciones repetidas.":" Advertencia "+count+"/3."),allowedMentions:{users:[message.author.id]}}).catch(()=>null);
 if(notice)setTimeout(()=>notice.delete().catch(()=>{}),8000).unref?.();
 await recordAutomaticModeration(message.guild,message.author.id,timeoutApplied?"AutoMod · Timeout":"AutoMod · Mensaje retirado",reason+" · Infracción "+count+"/3"+(timeoutApplied?" · Timeout de "+s.timeoutMinutes+" minutos":""),message.client.user.id).catch(error=>console.error("[BIXIE][AUTOMOD] No se pudo registrar el caso:",error));

 return true;
}
async function fetchBotAdder(guild,botId){
 try{
  const logs=await guild.fetchAuditLogs({type:AuditLogEvent.BotAdd,limit:10});
  return logs.entries.find(entry=>String(entry.target?.id)===String(botId)&&Date.now()-entry.createdTimestamp<45*24*60*60*1000)||null;
 }catch(error){console.warn("[BIXIE][SECURITY] No se pudo identificar quién añadió el bot:",error.message);return null;}
}
async function deleteBotSpamMessages(entries){
 const unique=[...new Map(entries.map(item=>[item.message.id,item.message])).values()].slice(-100);
 let removed=0;
 for(let i=0;i<unique.length;i+=10){
  const results=await Promise.allSettled(unique.slice(i,i+10).map(message=>message.delete()));
  removed+=results.filter(result=>result.status==="fulfilled").length;
 }
 return removed;
}
async function handleExternalBotMessage(message,s){
 const botId=String(message.author.id),guild=message.guild,now=Date.now(),key=guild.id+":"+botId;
 if(!s.botSpamEnabled||botId===String(message.client.user.id)||s.allowedBotIds.includes(botId)||s.exemptChannels.includes(message.channel.id))return false;
 if((botAttackCooldowns.get(key)||0)>now){await message.delete().catch(()=>{});return true;}
 const text=String(message.content||"").normalize("NFKC").toLowerCase().replace(/\s+/g," ").trim().slice(0,500);
 const entries=(botRecentMessages.get(key)||[]).filter(item=>now-item.time<s.botSpamWindowSeconds*1000);
 entries.push({time:now,text,message,attachments:message.attachments?.size||0,mentions:message.mentions.users.size+message.mentions.roles.size});
 botRecentMessages.set(key,entries.slice(-100));
 const identical=entries.filter(item=>text.length>=8&&item.text===text).length;
 const inviteCount=entries.filter(item=>invitePattern.test(item.text)).length;
 const attachmentCount=entries.filter(item=>item.attachments>0).length;
 const suspiciousLinkCount=entries.reduce((total,item)=>total+((item.text.match(/https?:\/\/[^\s<>]+/gi)||[]).filter(url=>!domainAllowed(url,s.allowedDomains)).length),0);
 const mentionBurst=entries.some(item=>item.mentions>=Math.max(12,s.maxMentions*2));
 let reason=null;
 if(entries.length>=s.botSpamMessages)reason="ráfaga de "+entries.length+" mensajes en "+s.botSpamWindowSeconds+" segundos";
 else if(identical>=3)reason="repetición automatizada del mismo contenido";
 else if(inviteCount>=2)reason="difusión repetida de invitaciones";
 else if(s.links&&suspiciousLinkCount>=2)reason="difusión repetida de enlaces no permitidos";
 else if(mentionBurst)reason="menciones masivas";
 else if(attachmentCount>=3)reason="envío repetido de archivos";
 if(!reason)return false;
 botAttackCooldowns.set(key,now+10*60*1000);
 const removed=await deleteBotSpamMessages(entries);
 const botMember=await guild.members.fetch(botId).catch(()=>null);
 const botAction=s.botSpamAction||"ban";
 let botSanction="mensajes eliminados";
 if(botAction==="ban"&&botMember?.bannable){
  const days=Math.max(0,Math.min(7,Number(s.botSpamDeleteDays)||0));
  const banned=await guild.members.ban(botId,{deleteMessageSeconds:days*86400,reason:"Protección de Bixie: spam automatizado confirmado ("+reason+")."}).then(()=>true).catch(()=>false);
  botSanction=banned?"bot baneado":"no se pudo banear el bot por permisos o jerarquía";
 }else if(botAction==="kick"&&botMember?.kickable){
  const kicked=await botMember.kick("Protección de Bixie: spam automatizado confirmado ("+reason+").").then(()=>true).catch(()=>false);
  botSanction=kicked?"bot expulsado":"no se pudo expulsar el bot";
 }else if(botAction==="ban")botSanction="mensajes retirados; no se pudo banear el bot por permisos o jerarquía";
 else if(botAction==="kick")botSanction="mensajes retirados; no se pudo expulsar el bot por permisos o jerarquía";
 else if(botAction==="alert")botSanction="solo alerta";
 const addEntry=await fetchBotAdder(guild,botId),inviterId=addEntry?.executor?.id?String(addEntry.executor.id):null;
 let inviterResult="sin responsable identificable en los registros de auditoría";
 if(inviterId){
  const inviter=await guild.members.fetch(inviterId).catch(()=>null);
  const inviterAction=s.botSpamInviterAction||"alert";
  if(inviterId===String(guild.ownerId)||inviterId===String(message.client.user.id)){
   inviterResult="responsable identificado; se protegió la cuenta propietaria o de Bixie";
  }else if(inviterAction==="ban"&&inviter?.bannable){
   const banned=await guild.members.ban(inviterId,{reason:"Protección de Bixie: añadió el bot "+botId+" que después ejecutó spam automatizado confirmado."}).then(()=>true).catch(()=>false);
   inviterResult=banned?"persona que añadió el bot baneada":"no se pudo banear a la persona que añadió el bot";
   if(banned)await recordAutomaticModeration(guild,inviterId,"Seguridad · Responsable de bot spam baneado","Añadió el bot "+botId+" que generó "+reason+".",message.client.user.id).catch(()=>{});
  }else if(inviterAction==="timeout"&&inviter?.moderatable){
   const timedOut=await inviter.timeout(Math.max(1,Math.min(40320,Number(s.botSpamInviterTimeoutMinutes)||60))*60000,"Protección de Bixie: añadió un bot que ejecutó spam automatizado confirmado.").then(()=>true).catch(()=>false);
   inviterResult=timedOut?"persona que añadió el bot en timeout":"no se pudo aplicar timeout al responsable";
   if(timedOut)await recordAutomaticModeration(guild,inviterId,"Seguridad · Responsable de bot spam en timeout","Añadió el bot "+botId+" que generó "+reason+".",message.client.user.id).catch(()=>{});
  }else inviterResult="persona que añadió el bot identificada: "+inviterId+" · solo alerta";
 }
 const detail="Bot: "+message.author.tag+" ("+botId+"). Motivo: "+reason+". Mensajes retirados: "+removed+". Resultado: "+botSanction+". Añadido por: "+(inviterId?"<@"+inviterId+"> ("+inviterId+")":"no identificado")+". Acción sobre quien lo añadió: "+inviterResult+".";
 await recordAutomaticModeration(guild,botId,"Seguridad · Bot externo detectado y limpiado",detail,message.client.user.id).catch(error=>console.error("[BIXIE][SECURITY] No se pudo guardar el caso de bot spam:",error.message));
 await sendSecurityAlert(guild,"Ataque de spam de bot externo",detail,"external-bot-spam");
 botRecentMessages.delete(key);
 return true;
}
export async function handleAutoModerationMessage(message){
 if(!message.guild)return false;
 const s=settings(message.guild.id);
 if(message.author.bot)return handleExternalBotMessage(message,s);
 if(!message.member||!s.enabled)return false;
 if(s.exemptChannels.includes(message.channel.id)||message.member.roles.cache.some(r=>s.exemptRoles.includes(r.id)))return false;
 if(!s.noStaffProtection&&(message.member.permissions.has(PermissionFlagsBits.Administrator)||message.member.permissions.has(PermissionFlagsBits.ManageMessages)||message.member.permissions.has(PermissionFlagsBits.ManageGuild)))return false;
 const reason=violation(message,s);return reason?applyStrike(message,reason,s):false;
}
async function sendSecurityAlert(guild,title,description,key){
 const now=Date.now(),last=noticeCooldowns.get(guild.id+":"+key)||0;if(now-last<30000)return;
 noticeCooldowns.set(guild.id+":"+key,now);
 const settingsForGuild=settings(guild.id);
 try{
  const mod=await import("./moderationFeatures.js");
  const data=await mod.getModerationDashboardSettings(guild.id);
  const channel=data.logChannelId?await guild.channels.fetch(data.logChannelId).catch(()=>null):null;
  if(channel?.isTextBased())await channel.send({embeds:[{color:BIXIE_COLORS.brand,title,description,timestamp:new Date().toISOString()}],allowedMentions:{parse:[]}});
 }catch(error){console.warn("[BIXIE][SECURITY] No se pudo enviar alerta:",error.message);}
}
export async function handleAutoModerationMemberAdd(member){
 if(!member?.guild)return false;
 const s=settings(member.guild.id),now=Date.now(),guildId=member.guild.id;
 if(member.user?.bot){
  if(s.allowedBotIds.includes(member.id))return true;
  const verified=Boolean(member.user.flags?.has?.(UserFlags.VerifiedBot));
  const addedBy=await fetchBotAdder(member.guild,member.id);
  const inviterId=addedBy?.executor?.id?String(addedBy.executor.id):null;
  let action=s.botAdditionAction||"alert";
  if(!verified&&s.unverifiedBotAction==="kick"&&action==="alert")action="kick";
  let result="solo alerta";
  if(action==="ban"&&member.bannable)result=await member.guild.members.ban(member.id,{reason:"Protección de Bixie: bot externo no incluido en la lista permitida."}).then(()=>"bot baneado").catch(()=>"no se pudo banear");
  else if(action==="kick"&&member.kickable)result=await member.kick("Protección de Bixie: bot externo no incluido en la lista permitida.").then(()=>"bot expulsado").catch(()=>"no se pudo expulsar");
  const detail="Se añadió el bot "+member.user.tag+" ("+member.id+"). Verificado por Discord: "+(verified?"sí":"no")+". Añadido por: "+(inviterId?"<@"+inviterId+"> ("+inviterId+")":"no identificado en auditoría")+". Política aplicada: "+result+".";
  await recordAutomaticModeration(member.guild,member.id,"Seguridad · Bot externo añadido",detail,member.client.user.id).catch(()=>{});
  await sendSecurityAlert(member.guild,"Bot externo añadido al servidor",detail,"external-bot-added");
  return true;
 }
 if(!s.raidEnabled)return false;
 const windowMs=s.raidWindowSeconds*1000;
 const joins=(raidJoins.get(guildId)||[]).filter(t=>now-t<windowMs);joins.push(now);raidJoins.set(guildId,joins);
 if(joins.length>=s.raidThreshold&&(activeRaids.get(guildId)||0)<now){
  activeRaids.set(guildId,now+Math.max(windowMs*3,60000));
  await recordAutomaticModeration(member.guild,member.id,"Alerta anti-raid","Se detectaron "+joins.length+" entradas en "+s.raidWindowSeconds+" segundos.",member.client.user.id).catch(()=>{});
  await sendSecurityAlert(member.guild,"Posible raid detectado","Se registraron "+joins.length+" entradas en "+s.raidWindowSeconds+" segundos. Bixie está aplicando la política anti-raid configurada.","join-raid");
 }
 if((activeRaids.get(guildId)||0)>now&&Date.now()-member.user.createdTimestamp<s.raidAccountAgeHours*3600000){
  const action=s.raidAction||"alert";
  const protectedMember=member.id===String(member.guild.ownerId)||(!s.noStaffProtection&&(member.permissions.has(PermissionFlagsBits.Administrator)||member.permissions.has(PermissionFlagsBits.ManageGuild)||member.permissions.has(PermissionFlagsBits.ManageMessages)));
  let result="solo alerta";
  if(!protectedMember&&action==="timeout"&&member.moderatable&&member.guild.members.me?.permissions.has(PermissionFlagsBits.ModerateMembers)){
   const ok=await member.timeout(s.raidTimeoutMinutes*60000,"Protección anti-raid: cuenta reciente durante una ráfaga de entradas").then(()=>true).catch(()=>false);result=ok?"timeout de "+s.raidTimeoutMinutes+" minutos":"no se pudo aplicar timeout";
  }else if(!protectedMember&&action==="kick"&&member.kickable){
   const ok=await member.kick("Protección anti-raid: cuenta reciente durante una ráfaga de entradas").then(()=>true).catch(()=>false);result=ok?"miembro expulsado":"no se pudo expulsar";
  }else if(!protectedMember&&action==="ban"&&member.bannable){
   const ok=await member.guild.members.ban(member.id,{reason:"Protección anti-raid: cuenta reciente durante una ráfaga de entradas."}).then(()=>true).catch(()=>false);result=ok?"miembro baneado":"no se pudo banear";
  }else if(protectedMember)result="acción automática omitida para una cuenta protegida";
  const detail="Cuenta creada hace menos de "+s.raidAccountAgeHours+" horas durante una ráfaga de entradas. Respuesta: "+result+".";
  await recordAutomaticModeration(member.guild,member.id,"Anti-raid · "+(result==="solo alerta"?"Cuenta reciente":"Respuesta aplicada"),detail,member.client.user.id).catch(()=>{});
  if(action!=="alert")await sendSecurityAlert(member.guild,"Respuesta anti-raid aplicada","Miembro: <@"+member.id+"> ("+member.id+"). "+detail,"raid-account-action");
 }
 return true;
}
const MODERATION_WAVE_DEFINITIONS = {
 ban: { enabled:"banWaveEnabled", threshold:"banWaveThreshold", window:"banWaveWindowSeconds", action:"banWaveAction", auditType:AuditLogEvent.MemberBanAdd, label:"baneos", title:"Ola de baneos detectada" },
 unban: { enabled:"unbanWaveEnabled", threshold:"unbanWaveThreshold", window:"unbanWaveWindowSeconds", action:"unbanWaveAction", auditType:AuditLogEvent.MemberBanRemove, label:"desbaneos", title:"Ola de desbaneos detectada" },
 kick: { enabled:"kickWaveEnabled", threshold:"kickWaveThreshold", window:"kickWaveWindowSeconds", action:"kickWaveAction", auditType:AuditLogEvent.MemberKick, label:"expulsiones", title:"Ola de expulsiones detectada" },
 timeout: { enabled:"timeoutWaveEnabled", threshold:"timeoutWaveThreshold", window:"timeoutWaveWindowSeconds", action:"timeoutWaveAction", auditType:AuditLogEvent.MemberUpdate, changeKey:"communication_disabled_until", label:"timeouts aplicados", title:"Ola de timeouts detectada" },
 untimeout: { enabled:"untimeoutWaveEnabled", threshold:"untimeoutWaveThreshold", window:"untimeoutWaveWindowSeconds", action:"untimeoutWaveAction", auditType:AuditLogEvent.MemberUpdate, changeKey:"communication_disabled_until", label:"timeouts retirados", title:"Ola de retirada de timeouts detectada" }
};

async function findModerationAuditEntry(guild,targetId,definition){
 const lookup=async()=>{
  const logs=await guild.fetchAuditLogs({type:definition.auditType,limit:15});
  const now=Date.now();
  const candidates=[...logs.entries.values()].filter(entry=>{
   const age=now-Number(entry.createdTimestamp||0);
   if(String(entry.target?.id)!==String(targetId)||age<0||age>15000)return false;
   if(definition.changeKey&&!entry.changes?.some(change=>change.key===definition.changeKey))return false;
   return true;
  });
  return candidates.sort((a,b)=>b.createdTimestamp-a.createdTimestamp)[0]||null;
 };
 try{
  let entry=await lookup();
  if(!entry){await new Promise(resolve=>setTimeout(resolve,350));entry=await lookup();}
  if(!entry)return null;
  const now=Date.now();
  pruneMap(processedAuditEntries,now,5*60*1000);
  if(processedAuditEntries.has(String(entry.id)))return null;
  processedAuditEntries.set(String(entry.id),{time:now});
  return entry;
 }catch(error){
  console.warn("[BIXIE][SECURITY] No se pudo consultar la auditoría:",error.message);
  return null;
 }
}

async function processModerationWave(guild,targetId,type){
 const definition=MODERATION_WAVE_DEFINITIONS[type];
 if(!guild||!definition)return false;
 const s=settings(guild.id);
 if(!s[definition.enabled])return false;

 const entry=await findModerationAuditEntry(guild,targetId,definition);
 // Sin una entrada coincidente no se confirma una acción de moderación:
 // puede tratarse de una salida voluntaria o un timeout que expiró naturalmente.
 if(!entry)return false;
 const executorId=entry.executor?.id?String(entry.executor.id):null;
 if(!executorId){
  await sendSecurityAlert(guild,"No se pudo identificar una acción de moderación","Bixie encontró una acción de "+definition.label+" en la auditoría, pero Discord no indicó quién la ejecutó. No se aplicó ninguna sanción automática. Comprueba que Bixie tenga el permiso Ver registro de auditoría.","wave-audit-"+type).catch(()=>{});
  return false;
 }
 if(executorId===String(guild.client.user?.id||""))return true;

 const now=Date.now(),key=guild.id+":"+type+":"+executorId;
 pruneMap(auditWindows,now,Math.max(120000,Number(s[definition.window]||20)*3000));
 pruneMap(waveCooldowns,now,10*60*1000);
 if((waveCooldowns.get(key)?.until||0)>now)return true;

 const windowSeconds=Math.max(5,Math.min(120,Number(s[definition.window])||20));
 const threshold=Math.max(3,Math.min(30,Number(s[definition.threshold])||5));
 const events=(auditWindows.get(key)||[]).filter(item=>now-item.time<windowSeconds*1000);
 events.push({time:now,targetId:String(targetId),auditId:String(entry.id)});
 auditWindows.set(key,events);
 if(events.length<threshold)return true;

 auditWindows.set(key,[]);
 waveCooldowns.set(key,{time:now,until:now+2*60*1000});
 const executor=await guild.members.fetch(executorId).catch(()=>null);
 const action=s[definition.action]||"alert";
 const actorTimeoutMinutes=Math.max(1,Math.min(40320,Number(s.waveActorTimeoutMinutes)||60));
 const reason="Protección de Bixie: ola de "+definition.label+" ("+events.length+" acciones en "+windowSeconds+" segundos).";
 let result="solo alerta; no se aplicó una sanción automática";

 if(executorId===String(guild.ownerId)){
  result="no se sancionó al propietario del servidor";
 }else if(!executor){
  result="responsable identificado, pero ya no es miembro del servidor";
 }else if(action==="timeout_actor"){
  const botMember=guild.members.me||await guild.members.fetchMe().catch(()=>null);
  if(!botMember?.permissions.has(PermissionFlagsBits.ModerateMembers)){
   result="no se pudo aplicar timeout: Bixie necesita Moderar miembros";
  }else if(!executor.moderatable){
   result="no se pudo aplicar timeout por jerarquía, propiedad o permisos del responsable";
  }else{
   const timedOut=await executor.timeout(actorTimeoutMinutes*60000,reason).then(()=>true).catch(error=>{
    console.warn("[BIXIE][SECURITY] No se pudo aplicar timeout al responsable:",error.message);
    return false;
   });
   result=timedOut?"responsable en timeout durante "+actorTimeoutMinutes+" minutos":"Discord rechazó el timeout por permisos o jerarquía";
  }
 }else if(action==="ban_actor"){
  const banned=executor.bannable?await guild.members.ban(executor.id,{reason}).then(()=>true).catch(error=>{
   console.warn("[BIXIE][SECURITY] No se pudo banear al responsable:",error.message);
   return false;
  }):false;
  result=banned?"responsable baneado por la política configurada":"no se pudo banear al responsable por permisos o jerarquía";
 }

 const description="Se detectaron "+events.length+" acciones de "+definition.label+" en "+windowSeconds+" segundos. Responsable identificado por el registro de auditoría: <@"+executorId+">. Resultado: "+result+".";
 await recordAutomaticModeration(guild,String(executorId),"Seguridad · Ola de "+definition.label,description,guild.client.user.id).catch(error=>console.error("[BIXIE][SECURITY] No se pudo guardar el caso de ola:",error.message));
 await sendSecurityAlert(guild,definition.title,description,"moderation-wave-"+type);
 return true;
}

export async function handleAutoModerationBanChange(guild,targetId,type){
 if(!["ban","unban"].includes(type))return false;
 return processModerationWave(guild,targetId,type);
}

export async function handleAutoModerationMemberRemove(member){
 if(!member?.guild)return false;
 return processModerationWave(member.guild,member.id,"kick");
}

export async function handleAutoModerationMemberUpdate(oldMember,newMember){
 if(!oldMember?.guild||!newMember?.guild||oldMember.id!==newMember.id)return false;
 const now=Date.now();
 const before=Number(oldMember.communicationDisabledUntilTimestamp)||0;
 const after=Number(newMember.communicationDisabledUntilTimestamp)||0;
 let type=null;
 if(after>now&&after!==before)type="timeout";
 else if(before>now&&after<=now)type="untimeout";
 if(!type)return false;
 return processModerationWave(newMember.guild,newMember.id,type);
}
