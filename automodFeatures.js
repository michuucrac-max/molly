import fs from "node:fs";
import path from "node:path";
import { PermissionFlagsBits } from "discord.js";
import { getStoredJson,setStoredJson,isDatabaseReady } from "./database.js";
async function recordAutomaticModeration(...args){const mod=await import("./moderationFeatures.js");return mod.recordAutomaticModeration(...args);}
const FILE=path.resolve("./automod-data.json");
const DEFAULT={guilds:{}};
function read(){try{return JSON.parse(fs.readFileSync(FILE,"utf8"));}catch{return structuredClone(DEFAULT);}}
let store=isDatabaseReady()?(await getStoredJson("automod-data.json",null)??read()):read();store.guilds||={};
async function save(){const tmp=FILE+".tmp";fs.writeFileSync(tmp,JSON.stringify(store,null,2));fs.renameSync(tmp,FILE);if(isDatabaseReady())await setStoredJson("automod-data.json",store);}
const defaults={enabled:false,invites:true,links:false,mentions:true,caps:true,spam:true,maxMentions:5,capsPercent:80,spamMessages:6,windowSeconds:8,timeoutMinutes:5,exemptRoles:[],exemptChannels:[],blockedWords:[],allowedDomains:[],raidEnabled:false,raidThreshold:8,raidWindowSeconds:20,raidAccountAgeHours:24,raidAction:"alert",raidTimeoutMinutes:10};
function settings(id){store.guilds[id]||=structuredClone(defaults);const s=store.guilds[id];for(const [k,v] of Object.entries(defaults))if(s[k]===undefined)s[k]=structuredClone(v);return s;}
export function getAutoModerationDashboardSettings(guildId){return structuredClone(settings(String(guildId)));}
export async function updateAutoModerationDashboardSettings(guildId,patch){
 const s=settings(String(guildId));
 const allowed=["enabled","invites","links","mentions","caps","spam","maxMentions","capsPercent","spamMessages","windowSeconds","timeoutMinutes","exemptRoles","exemptChannels","blockedWords","allowedDomains","raidEnabled","raidThreshold","raidWindowSeconds","raidAccountAgeHours","raidAction","raidTimeoutMinutes"];
 for(const key of allowed)if(patch[key]!==undefined)s[key]=Array.isArray(s[key])?[...patch[key]]:patch[key];
 await save();return structuredClone(s);
}
const recent=new Map(),strikes=new Map(),cooldowns=new Map(),raidJoins=new Map(),activeRaids=new Map();
const invitePattern=/(?:discord\.gg\/|discord(?:app)?\.com\/invite\/)/i;
function domainAllowed(url,allow){try{const host=new URL(url).hostname.toLowerCase();return allow.some(x=>host===x||host.endsWith("."+x));}catch{return false;}}
function violation(message,s){
 const text=message.content||"",mentions=message.mentions.users.size+message.mentions.roles.size;
 if(s.invites&&invitePattern.test(text))return "Enlace de invitación";
 if(s.blockedWords.some(word=>word&&text.toLowerCase().includes(word.toLowerCase())))return "Palabra bloqueada";
 if(s.links&&/https?:\/\//i.test(text)){const urls=text.match(/https?:\/\/[^\s<>]+/gi)||[];if(urls.some(url=>!domainAllowed(url,s.allowedDomains)))return "Enlace no permitido";}
 if(s.mentions&&mentions>s.maxMentions)return "Exceso de menciones";
 const letters=text.replace(/[^a-záéíóúüñ]/gi,"");if(s.caps&&letters.length>=12){const upper=(letters.match(/[A-ZÁÉÍÓÚÜÑ]/g)||[]).length;if(upper/letters.length*100>=s.capsPercent)return "Mayúsculas excesivas";}
 if(s.spam){const key=message.guild.id+":"+message.author.id,now=Date.now(),items=(recent.get(key)||[]).filter(x=>now-x.time<s.windowSeconds*1000);items.push({time:now,text:text.toLowerCase().replace(/\s+/g," ").slice(0,300)});recent.set(key,items);if(items.length>=s.spamMessages||items.length>=3&&items.slice(-3).every(x=>x.text===items.at(-1).text))return "Spam o flood";}
 return null;
}
export async function handleAutoModerationMessage(message){
 if(!message.guild||message.author.bot||!message.member)return false;
 const s=settings(message.guild.id);if(!s.enabled)return false;
 if(s.exemptChannels.includes(message.channel.id)||message.member.roles.cache.some(r=>s.exemptRoles.includes(r.id)))return false;
 if(message.member.permissions.has(PermissionFlagsBits.Administrator)||message.member.permissions.has(PermissionFlagsBits.ManageMessages))return false;
 const reason=violation(message,s);if(!reason)return false;
 const now=Date.now(),key=message.guild.id+":"+message.author.id,last=cooldowns.get(key)||0;if(now-last<2500)return true;cooldowns.set(key,now);
 await message.delete().catch(()=>{});
 const count=(strikes.get(key)||0)+1;strikes.set(key,count);
 let timeoutApplied=false;
 if(count>=3){const bot=message.guild.members.me;if(bot?.permissions.has(PermissionFlagsBits.ModerateMembers)&&message.member.moderatable){timeoutApplied=await message.member.timeout(s.timeoutMinutes*60000,"AutoMod: "+reason).then(()=>true).catch(()=>false);if(timeoutApplied)strikes.set(key,0);}}
 const notice=await message.channel.send({content:"<@"+message.author.id+"> mensaje retirado por **"+reason+"**."+(timeoutApplied?" Se aplicó una pausa temporal por infracciones repetidas.":" Advertencia "+count+"/3."),allowedMentions:{users:[message.author.id]}}).catch(()=>null);
 if(notice)setTimeout(()=>notice.delete().catch(()=>{}),8000);
 await recordAutomaticModeration(message.guild,message.author.id,timeoutApplied?"AutoMod · Timeout":"AutoMod · Mensaje retirado",reason+" · Infracción "+count+"/3"+(timeoutApplied?" · Timeout de "+s.timeoutMinutes+" minutos":""),message.client.user.id).catch(error=>console.error("[MOLLY][AUTOMOD] No se pudo registrar el caso:",error));
 console.log("[MOLLY][AUTOMOD] "+message.guild.id+" "+message.author.id+" "+reason+" strike="+count);
 return true;
}
export async function handleAutoModerationMemberAdd(member){
 if(!member?.guild||member.user?.bot)return false;
 const s=settings(member.guild.id);if(!s.raidEnabled)return false;
 const now=Date.now(),guildId=member.guild.id,windowMs=s.raidWindowSeconds*1000;
 const joins=(raidJoins.get(guildId)||[]).filter(t=>now-t<windowMs);joins.push(now);raidJoins.set(guildId,joins);
 const raidUntil=activeRaids.get(guildId)||0;
 if(joins.length>=s.raidThreshold&&raidUntil<now){activeRaids.set(guildId,now+windowMs*3);await recordAutomaticModeration(member.guild,member.id,"Alerta anti-raid","Se detectaron "+joins.length+" entradas en "+s.raidWindowSeconds+" segundos.",member.client.user.id).catch(error=>console.error("[MOLLY][ANTIRAID] Error registrando alerta:",error));}
 const active=activeRaids.get(guildId)||0;
 if(active>now&&Date.now()-member.user.createdTimestamp<s.raidAccountAgeHours*3600000){
  let timedOut=false;
  if(s.raidAction==="timeout"&&member.moderatable&&member.guild.members.me?.permissions.has(PermissionFlagsBits.ModerateMembers))timedOut=await member.timeout(s.raidTimeoutMinutes*60000,"Protección anti-raid: cuenta reciente durante una ráfaga de entradas").then(()=>true).catch(()=>false);
  await recordAutomaticModeration(member.guild,member.id,timedOut?"Anti-raid · Timeout":"Anti-raid · Cuenta reciente", "Cuenta creada hace menos de "+s.raidAccountAgeHours+" horas durante una ráfaga de entradas"+(timedOut?" · Timeout de "+s.raidTimeoutMinutes+" minutos":" · Solo alerta"),member.client.user.id).catch(error=>console.error("[MOLLY][ANTIRAID] Error registrando miembro:",error));
 }
 return true;
}
