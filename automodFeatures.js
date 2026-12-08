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
 enabled:false,invites:true,links:false,mentions:true,caps:true,spam:true,
 maxMentions:5,capsPercent:80,spamMessages:6,windowSeconds:8,timeoutMinutes:5,
 exemptRoles:[],exemptChannels:[],blockedWords:[],allowedDomains:[],
 raidEnabled:false,raidThreshold:8,raidWindowSeconds:20,raidAccountAgeHours:24,raidAction:"alert",raidTimeoutMinutes:10,
 unverifiedBotAction:"alert",allowedBotIds:[],
 banWaveEnabled:false,banWaveThreshold:8,banWaveWindowSeconds:15,banWaveAction:"alert",
 unbanWaveEnabled:false,unbanWaveThreshold:5,unbanWaveWindowSeconds:20,unbanWaveAction:"alert"
};
function settings(id){store.guilds[id]||=structuredClone(defaults);const s=store.guilds[id];for(const [k,v] of Object.entries(defaults))if(s[k]===undefined)s[k]=structuredClone(v);return s;}
export function getAutoModerationDashboardSettings(guildId){return structuredClone(settings(String(guildId)));}
export async function updateAutoModerationDashboardSettings(guildId,patch){
 const s=settings(String(guildId));
 const allowed=Object.keys(defaults);
 for(const key of allowed)if(patch[key]!==undefined)s[key]=Array.isArray(defaults[key])?[...patch[key]]:patch[key];
 await save();return structuredClone(s);
}

const recent=new Map(),strikes=new Map(),cooldowns=new Map(),raidJoins=new Map(),activeRaids=new Map(),auditWindows=new Map(),noticeCooldowns=new Map();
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
 await recordAutomaticModeration(message.guild,message.author.id,timeoutApplied?"AutoMod · Timeout":"AutoMod · Mensaje retirado",reason+" · Infracción "+count+"/3"+(timeoutApplied?" · Timeout de "+s.timeoutMinutes+" minutos":""),message.client.user.id).catch(error=>console.error("[MOLLY][AUTOMOD] No se pudo registrar el caso:",error));
 console.log("[MOLLY][AUTOMOD] "+message.guild.id+" "+message.author.id+" "+reason+" strike="+count);
 return true;
}
export async function handleAutoModerationMessage(message){
 if(!message.guild||message.author.bot||!message.member)return false;
 const s=settings(message.guild.id);if(!s.enabled)return false;
 if(s.exemptChannels.includes(message.channel.id)||message.member.roles.cache.some(r=>s.exemptRoles.includes(r.id)))return false;
 if(message.member.permissions.has(PermissionFlagsBits.Administrator)||message.member.permissions.has(PermissionFlagsBits.ManageMessages))return false;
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
  if(channel?.isTextBased())await channel.send({embeds:[{color:0xE8A8D8,title,description,timestamp:new Date().toISOString()}],allowedMentions:{parse:[]}});
 }catch(error){console.warn("[MOLLY][SECURITY] No se pudo enviar alerta:",error.message);}
}
export async function handleAutoModerationMemberAdd(member){
 if(!member?.guild)return false;
 const s=settings(member.guild.id),now=Date.now(),guildId=member.guild.id;
 if(member.user?.bot){
  const allowed=s.allowedBotIds.includes(member.id);
  const verified=Boolean(member.user.flags?.has?.(UserFlags.VerifiedBot));
  if(!allowed&&!verified){
   let kicked=false;
   if(s.unverifiedBotAction==="kick"&&member.kickable)kicked=await member.kick("Protección de Molly: bot no verificado y no incluido en la lista permitida.").then(()=>true).catch(()=>false);
   await recordAutomaticModeration(member.guild,member.id,kicked?"Seguridad · Bot no verificado expulsado":"Seguridad · Bot no verificado detectado","El bot no presenta la insignia de verificación de Discord y no está en la lista permitida.",member.client.user.id).catch(()=>{});
   await sendSecurityAlert(member.guild,"Bot no verificado detectado","Se detectó "+member.user.tag+" ("+member.id+"). Acción: "+(kicked?"expulsado":"solo alerta")+". Agrega el ID a la lista permitida si es legítimo.","unverified-bot");
  }
  return true;
 }
 if(!s.raidEnabled)return false;
 const windowMs=s.raidWindowSeconds*1000;
 const joins=(raidJoins.get(guildId)||[]).filter(t=>now-t<windowMs);joins.push(now);raidJoins.set(guildId,joins);
 if(joins.length>=s.raidThreshold&&(activeRaids.get(guildId)||0)<now){
  activeRaids.set(guildId,now+Math.max(windowMs*3,60000));
  await recordAutomaticModeration(member.guild,member.id,"Alerta anti-raid","Se detectaron "+joins.length+" entradas en "+s.raidWindowSeconds+" segundos.",member.client.user.id).catch(()=>{});
  await sendSecurityAlert(member.guild,"Posible raid detectado","Se registraron "+joins.length+" entradas en "+s.raidWindowSeconds+" segundos. Molly está aplicando la política anti-raid configurada.","join-raid");
 }
 if((activeRaids.get(guildId)||0)>now&&Date.now()-member.user.createdTimestamp<s.raidAccountAgeHours*3600000){
  let timedOut=false;
  if(s.raidAction==="timeout"&&member.moderatable&&member.guild.members.me?.permissions.has(PermissionFlagsBits.ModerateMembers))timedOut=await member.timeout(s.raidTimeoutMinutes*60000,"Protección anti-raid: cuenta reciente durante una ráfaga de entradas").then(()=>true).catch(()=>false);
  await recordAutomaticModeration(member.guild,member.id,timedOut?"Anti-raid · Timeout":"Anti-raid · Cuenta reciente","Cuenta creada hace menos de "+s.raidAccountAgeHours+" horas durante una ráfaga de entradas"+(timedOut?" · Timeout de "+s.raidTimeoutMinutes+" minutos":" · Solo alerta"),member.client.user.id).catch(()=>{});
 }
 return true;
}
export async function handleAutoModerationBanChange(guild,targetId,type){
 if(!guild||!["ban","unban"].includes(type))return false;
 const s=settings(guild.id),enabled=type==="ban"?s.banWaveEnabled:s.unbanWaveEnabled;
 if(!enabled)return false;
 const threshold=type==="ban"?s.banWaveThreshold:s.unbanWaveThreshold;
 const windowSeconds=type==="ban"?s.banWaveWindowSeconds:s.unbanWaveWindowSeconds;
 const action=type==="ban"?s.banWaveAction:s.unbanWaveAction;
 const auditType=type==="ban"?AuditLogEvent.MemberBanAdd:AuditLogEvent.MemberBanRemove;
 let executorId=null;
 try{
  const logs=await guild.fetchAuditLogs({type:auditType,limit:5});
  const entry=logs.entries.find(item=>String(item.target?.id)===String(targetId)&&Date.now()-item.createdTimestamp<15000);
  executorId=entry?.executor?.id||null;
 }catch(error){console.warn("[MOLLY][SECURITY] No se pudo consultar auditoría:",error.message);}
 if(!executorId)return false;
 const now=Date.now(),key=guild.id+":"+type+":"+executorId;
 const events=(auditWindows.get(key)||[]).filter(item=>now-item.time<windowSeconds*1000);
 events.push({time:now,targetId:String(targetId)});auditWindows.set(key,events);
 pruneMap(auditWindows,now,Math.max(120000,windowSeconds*1000*3));
 if(events.length<threshold)return true;
 auditWindows.set(key,[]);
 const executor=await guild.members.fetch(executorId).catch(()=>null);
 let bannedActor=false;
 if(action==="ban_actor"&&executor&&executor.id!==guild.ownerId&&executor.id!==guild.client.user.id&&executor.bannable){
  bannedActor=await guild.members.ban(executor.id,{reason:"Protección anti-"+(type==="unban"?"ola de desbaneos":"ola de baneos")+": "+events.length+" acciones en "+windowSeconds+" segundos."}).then(()=>true).catch(()=>false);
 }
 const description="Se detectaron "+events.length+" acciones de "+(type==="unban"?"desbaneo":"baneo")+" en "+windowSeconds+" segundos. Responsable identificado por el registro de auditoría: <@"+executorId+">. Resultado: "+(bannedActor?"responsable baneado por la política configurada":"alerta registrada; no se aplicó un baneo automático")+".";
 await recordAutomaticModeration(guild,String(executorId),"Seguridad · "+(type==="unban"?"Ola de desbaneos":"Ola de baneos"),description, guild.client.user.id).catch(()=>{});
 await sendSecurityAlert(guild,type==="unban"?"Ola de desbaneos detectada":"Actividad masiva de baneos detectada",description,type+"-wave");
 return true;
}
