import fs from "node:fs";
import path from "node:path";
import { SlashCommandBuilder, PermissionFlagsBits } from "discord.js";
import { getStoredJson,setStoredJson,isDatabaseReady } from "./database.js";
import { recordAutomaticModeration } from "./moderationFeatures.js";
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
const cmd=new SlashCommandBuilder().setName("automod").setDescription("Configurar la protección automática del servidor.")
.addSubcommand(s=>s.setName("status").setDescription("Consultar la configuración actual."))
.addSubcommand(s=>s.setName("toggle").setDescription("Activar o pausar toda la protección.").addBooleanOption(o=>o.setName("activo").setDescription("Activar protección").setRequired(true)))
.addSubcommand(s=>s.setName("rule").setDescription("Activar o desactivar una regla.").addStringOption(o=>o.setName("regla").setDescription("Regla que quieres configurar").setRequired(true).addChoices({name:"Invitaciones",value:"invites"},{name:"Enlaces",value:"links"},{name:"Menciones masivas",value:"mentions"},{name:"Mayúsculas excesivas",value:"caps"},{name:"Spam y flood",value:"spam"})).addBooleanOption(o=>o.setName("activo").setDescription("Activar regla").setRequired(true)))
.addSubcommand(s=>s.setName("limits").setDescription("Ajustar umbrales de detección.").addIntegerOption(o=>o.setName("menciones").setDescription("Máximo de menciones por mensaje (1–20)").setMinValue(1).setMaxValue(20)).addIntegerOption(o=>o.setName("spam").setDescription("Mensajes por ventana (3–15)").setMinValue(3).setMaxValue(15)).addIntegerOption(o=>o.setName("segundos").setDescription("Ventana de spam (3–30)").setMinValue(3).setMaxValue(30)).addIntegerOption(o=>o.setName("timeout").setDescription("Timeout tras infracciones repetidas (1–60 min)").setMinValue(1).setMaxValue(60)))
.addSubcommand(s=>s.setName("exempt-channel").setDescription("Añadir un canal a las excepciones.").addStringOption(o=>o.setName("canal_id").setDescription("ID del canal").setRequired(true)))
.addSubcommand(s=>s.setName("exempt-role").setDescription("Añadir un rol a las excepciones.").addStringOption(o=>o.setName("rol_id").setDescription("ID del rol").setRequired(true)))
.addSubcommand(s=>s.setName("domain").setDescription("Gestionar dominios permitidos para enlaces.").addStringOption(o=>o.setName("dominio").setDescription("Dominio, por ejemplo example.com").setRequired(true)).addBooleanOption(o=>o.setName("permitir").setDescription("true para permitir; false para quitar").setRequired(true)))
.addSubcommand(s=>s.setName("word").setDescription("Gestionar palabras bloqueadas.").addStringOption(o=>o.setName("palabra").setDescription("Palabra o frase").setRequired(true)).addBooleanOption(o=>o.setName("bloquear").setDescription("true para bloquear; false para quitar").setRequired(true)))
.addSubcommand(s=>s.setName("raid").setDescription("Configurar protección contra entradas en ráfaga.").addBooleanOption(o=>o.setName("activo").setDescription("Activar detección anti-raid").setRequired(true)).addIntegerOption(o=>o.setName("umbral").setDescription("Entradas para detectar una ráfaga (3–30)").setMinValue(3).setMaxValue(30)).addIntegerOption(o=>o.setName("ventana").setDescription("Ventana en segundos (5–60)").setMinValue(5).setMaxValue(60)).addIntegerOption(o=>o.setName("antiguedad").setDescription("Edad mínima de cuenta en horas (1–168)").setMinValue(1).setMaxValue(168)).addStringOption(o=>o.setName("accion").setDescription("Qué hacer con cuentas nuevas durante una ráfaga").addChoices({name:"Solo registrar alerta",value:"alert"},{name:"Aplicar timeout",value:"timeout"})).addIntegerOption(o=>o.setName("timeout").setDescription("Duración del timeout en minutos (1–60)").setMinValue(1).setMaxValue(60)));
export const automodSlashCommands=[cmd.toJSON()];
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
export async function handleAutoModerationCommand(i){
 if(!i.isChatInputCommand()||i.commandName!=="automod")return false;
 if(!i.guild){await i.reply({content:"Este comando solo funciona en servidores.",ephemeral:true});return true;}
 if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)&&!i.memberPermissions?.has(PermissionFlagsBits.Administrator)){await i.reply({content:"Necesitas Gestionar servidor para configurar AutoMod.",ephemeral:true});return true;}
 const s=settings(i.guild.id),sub=i.options.getSubcommand();
 if(sub==="status"){await i.reply({content:"**AutoMod:** "+(s.enabled?"activado":"pausado")+"\n• Invitaciones: "+(s.invites?"sí":"no")+"\n• Enlaces: "+(s.links?"sí":"no")+"\n• Menciones: "+(s.mentions?"sí":"no")+" (máx. "+s.maxMentions+")\n• Mayúsculas: "+(s.caps?"sí":"no")+"\n• Spam: "+(s.spam?"sí":"no")+" ("+s.spamMessages+" mensajes / "+s.windowSeconds+" s)\n• Timeout tras 3 infracciones: "+s.timeoutMinutes+" min\n• Anti-raid: "+(s.raidEnabled?"activado":"pausado")+" ("+s.raidThreshold+" entradas / "+s.raidWindowSeconds+" s)\n• Acción durante raid: "+s.raidAction,ephemeral:true});return true;}
 if(sub==="toggle")s.enabled=i.options.getBoolean("activo",true);
 if(sub==="rule")s[i.options.getString("regla",true)]=i.options.getBoolean("activo",true);
 if(sub==="limits"){for(const [key,name] of [["maxMentions","menciones"],["spamMessages","spam"],["windowSeconds","segundos"],["timeoutMinutes","timeout"]]){const v=i.options.getInteger(name);if(v!==null)s[key]=v;}}
 if(sub==="exempt-channel"){const id=i.options.getString("canal_id",true);if(!/^\d{17,20}$/.test(id)){await i.reply({content:"ID no válido.",ephemeral:true});return true;}if(!s.exemptChannels.includes(id))s.exemptChannels.push(id);}
 if(sub==="exempt-role"){const id=i.options.getString("rol_id",true);if(!/^\d{17,20}$/.test(id)){await i.reply({content:"ID no válido.",ephemeral:true});return true;}if(!s.exemptRoles.includes(id))s.exemptRoles.push(id);}
 if(sub==="domain"){const raw=i.options.getString("dominio",true).trim().toLowerCase();const domain=raw.replace("https://","").replace("http://","").split("/")[0];if(!domain.includes(".")||domain.includes("..")||!/^[a-z0-9.-]+$/.test(domain)){await i.reply({content:"Dominio no válido.",ephemeral:true});return true;}const allow=i.options.getBoolean("permitir",true);s.allowedDomains=allow?[...new Set([...s.allowedDomains,domain])]:s.allowedDomains.filter(x=>x!==domain);}
 if(sub==="word"){const word=i.options.getString("palabra",true).trim().slice(0,80);if(word.length<2){await i.reply({content:"La palabra o frase es demasiado corta.",ephemeral:true});return true;}const block=i.options.getBoolean("bloquear",true);s.blockedWords=block?[...new Set([...s.blockedWords,word])]:s.blockedWords.filter(x=>x.toLowerCase()!==word.toLowerCase());}
 if(sub==="raid"){s.raidEnabled=i.options.getBoolean("activo",true);for(const [key,name] of [["raidThreshold","umbral"],["raidWindowSeconds","ventana"],["raidAccountAgeHours","antiguedad"],["raidTimeoutMinutes","timeout"]]){const v=i.options.getInteger(name);if(v!==null)s[key]=v;}const action=i.options.getString("accion");if(action)s.raidAction=action;}
 await save();await i.reply({content:"Configuración de AutoMod guardada para este servidor. Usa /automod status para revisarla.",ephemeral:true});return true;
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
