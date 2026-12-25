import { BIXIE_COLORS, buildBixieFooterPayload } from "./bixiePresentation.js";
import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";
const KEY="molly-races.json", FILE="./molly-races.json", fallback={users:{}};
let state=(isDatabaseReady()?await getStoredJson(KEY,null):null)||fallback;state.users||={};const pending=new Map();
const races=[
{id:"human",name:"Humano",emoji:"🧑",rarity:"Común",weight:22,description:"Una raza versátil y equilibrada, capaz de adaptarse a cualquier actividad.",bonus:"Sin bonificación especial"},
{id:"elf",name:"Elfo",emoji:"🧝",rarity:"Común",weight:18,description:"Disciplinado y preciso; destaca en los oficios.",bonus:"+5% de monedas en turnos laborales"},
{id:"fairy",name:"Hada",emoji:"🧚",rarity:"Común",weight:16,description:"Ligada a la esencia; aprovecha las razas repetidas que conserva.",bonus:"+1 esencia adicional al repetir una raza guardada"},
{id:"dwarf",name:"Enano",emoji:"⛏️",rarity:"Común",weight:14,description:"Experto en minerales y vetas subterráneas.",bonus:"+8% de recompensa en minería"},
{id:"goblin",name:"Goblin",emoji:"👺",rarity:"Común",weight:13,description:"Astuto y oportunista; atrae sucesos inesperados.",bonus:"+2 puntos porcentuales de probabilidad de evento"},
{id:"wolf",name:"Lobuno",emoji:"🐺",rarity:"Poco común",weight:11,description:"Incansable y constante; recupera antes su energía laboral.",bonus:"3 minutos menos de enfriamiento laboral"},
{id:"merfolk",name:"Sirénido",emoji:"🧜",rarity:"Poco común",weight:10,description:"Nacido de las aguas; consigue mejores capturas.",bonus:"+8% de recompensa en pesca"},
{id:"neko",name:"Neko",emoji:"🐱",rarity:"Poco común",weight:9,description:"Ágil y curioso; encuentra más sucesos especiales.",bonus:"+3 puntos porcentuales de probabilidad de evento"},
{id:"orc",name:"Orco",emoji:"👹",rarity:"Poco común",weight:8,description:"Fuerte y resistente; mejora sus expediciones mineras.",bonus:"+10% de recompensa en minería"},
{id:"vampire",name:"Vampiro",emoji:"🧛",rarity:"Raro",weight:6.5,description:"Una presencia nocturna que aprovecha mejor las misiones.",bonus:"+10% de recompensa en misiones"},
{id:"angel",name:"Ángel",emoji:"👼",rarity:"Raro",weight:6,description:"Su precisión celestial favorece los desafíos de arco.",bonus:"1 minuto menos de enfriamiento de arco"},
{id:"dryad",name:"Dríade",emoji:"🌳",rarity:"Raro",weight:5.5,description:"Guardiana del bosque; encuentra recursos naturales de mayor calidad.",bonus:"+12% de recompensa en recolección"},
{id:"demon",name:"Demonio",emoji:"😈",rarity:"Épico",weight:4,description:"Su energía intensa potencia los sucesos especiales.",bonus:"+15% de recompensa en eventos"},
{id:"griffin",name:"Grifo",emoji:"🦅",rarity:"Épico",weight:3.5,description:"Domina el viento y la puntería.",bonus:"+12% de recompensa en tiro con arco"},
{id:"phoenix",name:"Fénix",emoji:"🔥",rarity:"Legendario",weight:2.4,description:"Renace con cada aventura y atrae sucesos extraordinarios.",bonus:"+5 puntos porcentuales de probabilidad de evento"},
{id:"reaper",name:"Segador",emoji:"🌑",rarity:"Legendario",weight:2,description:"Se mueve entre los límites de la aventura.",bonus:"8 minutos menos de enfriamiento de misiones"},
{id:"celestial",name:"Celestial",emoji:"🌟",rarity:"Mítico",weight:1.5,description:"Una entidad de energía pura que mejora todas las actividades.",bonus:"+10% de recompensa en todas las actividades"},
{id:"kitsune",name:"Explorador",emoji:"🧭",rarity:"Mítico",weight:1.1,description:"Organizado y veloz; aprovecha mejor sus turnos de trabajo.",bonus:"+22% de paga laboral y 8 minutos menos de enfriamiento"},
{id:"dragon",name:"Dragón",emoji:"🐉",rarity:"Etéreo",weight:0.55,description:"Fuerza ancestral que domina expediciones y trabajo.",bonus:"+28% en trabajo y +18% en minería"},
{id:"voidborn",name:"Nacido del Vacío",emoji:"🌌",rarity:"Etéreo",weight:0.3,description:"Criatura de otro plano; sus eventos ofrecen mayores recompensas.",bonus:"+30% de recompensa en eventos y +10% en trabajo"},
{id:"sharkman",name:"Sharkman",emoji:"🦈",rarity:"Poco común",weight:7.5,description:"Habitante de las profundidades con instinto natural para la pesca.",bonus:"2 minutos menos de enfriamiento de pesca y +10% de recompensa"}
];
const mutations=[
{id:"shiny",name:"Radiante",emoji:"✨",chance:.035,detail:"Un brillo luminoso envuelve tu raza"},
{id:"shadow",name:"Umbría",emoji:"🌘",chance:.025,detail:"Una sombra antigua acompaña tu aura"},
{id:"crystal",name:"Cristalina",emoji:"💎",chance:.02,detail:"Tu esencia toma una forma cristalina"},
{id:"lunar",name:"Lunar",emoji:"🌙",chance:.018,detail:"La energía de la luna altera tu apariencia"},
{id:"astral",name:"Astral",emoji:"🌌",chance:.015,detail:"Polvo estelar recorre tu aura"},
{id:"solar",name:"Solar",emoji:"☀️",chance:.012,detail:"Una luz solar rodea tu forma"},
{id:"infernal",name:"Infernal",emoji:"🔥",chance:.009,detail:"Tu aura adquiere un fulgor infernal"},
{id:"divine",name:"Divina",emoji:"🪽",chance:.007,detail:"Una energía sagrada transforma tu aura"},
{id:"ancient",name:"Ancestral",emoji:"🗝️",chance:.004,detail:"Despierta una energía de tiempos remotos"},
{id:"prismatic",name:"Prismática",emoji:"🌈",chance:.002,detail:"Tu aura refleja todos los colores"}
];
function profile(id){state.users[id]||={essence:6,slots:[],activeSlot:0};const p=state.users[id];p.essence=Number.isFinite(Number(p.essence))?Number(p.essence):6;p.slots=Array.isArray(p.slots)?p.slots.slice(0,3):[];p.activeSlot=Math.max(0,Math.min(2,Number(p.activeSlot)||0));return p;}
async function save(){if(isDatabaseReady())await setStoredJson(KEY,state);try{const fs=await import("node:fs/promises");await fs.writeFile(FILE,JSON.stringify(state,null,2));}catch{}}
export async function initializeRaceStorage(){if(!isDatabaseReady())return;const stored=await getStoredJson(KEY,null);if(stored&&typeof stored==="object"&&stored.users){state=stored;state.users||={};}else await setStoredJson(KEY,state);const economy=await getStoredJson("economy-state.json",null);let changed=false;for(const uid of Object.keys(economy?.globalUsers||{})){if(!state.users[uid]){profile(uid);changed=true;}}if(changed)await save();}
function roll(){const total=races.reduce((a,r)=>a+r.weight,0);let n=Math.random()*total;const race=races.find(r=>(n-=r.weight)<=0)||races[0];const mutation=mutations.find(m=>Math.random()<m.chance)||null;return {...race,mutation:mutation?{id:mutation.id,name:mutation.name,emoji:mutation.emoji}:null};}
function show(r){return (r.mutation?.emoji||"")+r.emoji+" **"+r.name+"** · **"+r.rarity+"**"+(r.mutation?" · "+r.mutation.emoji+" "+r.mutation.name:"");}
function em(title,description){return new EmbedBuilder().setColor(BIXIE_COLORS.brand).setTitle(title).setDescription(description).setFooter(buildBixieFooterPayload("Bixie • Razas y esencia","collectibles"));}
function raceCloseRow(uid,token=null){return new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("race:"+uid+":close"+(token?":"+token:"")).setLabel("Cerrar").setStyle(ButtonStyle.Secondary));}
function chooseRows(uid,token,list){const menu=new StringSelectMenuBuilder().setCustomId("race:"+uid+":choose:"+token).setPlaceholder("Selecciona las razas que quieres conservar").setMinValues(1).setMaxValues(Math.min(list.length,3)).addOptions(list.map((r,n)=>({label:r.name+(r.mutation?" · "+r.mutation.name:""),value:String(n),description:r.rarity,emoji:r.emoji})));return [new ActionRowBuilder().addComponents(menu),new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("race:"+uid+":reject:"+token).setLabel("Rechazar todos").setStyle(ButtonStyle.Secondary)),raceCloseRow(uid,token)];}
export const raceSlashCommands=[new SlashCommandBuilder().setName("race").setDescription("Administra tus razas y tu esencia.").addSubcommand(s=>s.setName("roll").setDescription("Haz giros para descubrir nuevas razas.").addIntegerOption(o=>o.setName("amount").setDescription("Cantidad de giros (1–5).").setMinValue(1).setMaxValue(5).setRequired(true))).addSubcommand(s=>s.setName("collection").setDescription("Consulta los tres espacios de tu colección.")).addSubcommand(s=>s.setName("catalog").setDescription("Consulta las razas, sus probabilidades y habilidades.")).addSubcommand(s=>s.setName("equip").setDescription("Elige la raza que quieres tener activa.").addIntegerOption(o=>o.setName("slot").setDescription("Espacio de la raza (1, 2 o 3).").setMinValue(1).setMaxValue(3).setRequired(true)))].map(x=>x.toJSON());
export async function handleRaceSlash(i){if(!i.isChatInputCommand()||i.commandName!=="race")return false;const p=profile(i.user.id),sub=i.options.getSubcommand();
if(sub==="catalog"){const total=races.reduce((sum,r)=>sum+r.weight,0);const lines=races.map(r=>"**"+r.emoji+" "+r.name+"** · "+r.rarity+" · **"+(r.weight/total*100).toFixed(2).replace(".",",")+"%**\n"+r.description+"\n_"+r.bonus+"_");await i.reply({embeds:[em("📚 Catálogo de razas",lines.join("\n\n").slice(0,4000))],components:[raceCloseRow(i.user.id)],ephemeral: i.context !== 1});return true;}if(sub==="collection"){const list=p.slots.map((r,n)=>(n===p.activeSlot?"⭐ ":"")+"**"+(n+1)+".** "+show(r)+"\n_"+r.bonus+"_").join("\n\n")||"Aún no tienes razas guardadas.";await i.reply({embeds:[em("🧬 Tu colección de razas",list+"\n\n✨ Esencia: **"+p.essence+"** · Espacios: **"+p.slots.length+"/3**")],components:[raceCloseRow(i.user.id)],ephemeral: i.context !== 1});return true;}
if(sub==="equip"){const slot=i.options.getInteger("slot",true)-1;if(!p.slots[slot])await i.reply({content:"Ese espacio todavía está vacío.",ephemeral: i.context !== 1});else{p.activeSlot=slot;await save();await i.reply({embeds:[em("⭐ Raza activa actualizada","Tu raza activa es "+show(p.slots[slot])+".")]});}return true;}
const amount=i.options.getInteger("amount",true),cost=amount*2;if(p.essence<cost){await i.reply({content:"Necesitas "+cost+" de esencia para "+amount+" giros. Tienes "+p.essence+".",ephemeral: i.context !== 1});return true;}p.essence-=cost;const results=Array.from({length:amount},roll),token=Math.random().toString(36).slice(2,9);pending.set(token,{userId:i.user.id,results,createdAt:Date.now()});await save();await i.reply({embeds:[em("🎲 Resultados del giro",results.map((r,n)=>"**"+(n+1)+".** "+show(r)+"\n_"+r.bonus+"_").join("\n\n")+"\n\nElige cuáles quieres guardar. Cada giro cuesta 2 de esencia.")],components:chooseRows(i.user.id,token,results),ephemeral: i.context !== 1});return true;}
export async function handleRacePrefix(message,command,args=[]){if(!["race","razas","esencia"].includes(command))return false;const p=profile(message.author.id),sub=(args[0]||"collection").toLowerCase();if(["catalog","catalogo"].includes(sub)){const total=races.reduce((sum,r)=>sum+r.weight,0);const lines=races.map(r=>"**"+r.emoji+" "+r.name+"** · "+r.rarity+" · **"+(r.weight/total*100).toFixed(2).replace(".",",")+"%**\n"+r.description+"\n_"+r.bonus+"_");await message.reply({embeds:[em("📚 Race catalogue",lines.join("\n\n").slice(0,4000))],components:[raceCloseRow(message.author.id)]});return true;}if(["roll","girar"].includes(sub)){const amount=Math.max(1,Math.min(5,Number(args[1])||1)),cost=amount*2;if(p.essence<cost){await message.reply("Necesitas "+cost+" de esencia. Tienes "+p.essence+".");return true;}p.essence-=cost;const results=Array.from({length:amount},roll),token=Math.random().toString(36).slice(2,9);pending.set(token,{userId:message.author.id,results,createdAt:Date.now()});await save();await message.reply({embeds:[em("🎲 Resultados del giro",results.map((r,n)=>"**"+(n+1)+".** "+show(r)).join("\n\n"))],components:chooseRows(message.author.id,token,results)});return true;}
if(["equip","activar"].includes(sub)){const slot=Number(args[1])-1;if(!p.slots[slot])await message.reply("Ese espacio está vacío.");else{p.activeSlot=slot;await save();await message.reply("⭐ Raza activa: "+show(p.slots[slot]));}return true;}
await message.reply({embeds:[em("🧬 Tu colección de razas",(p.slots.map((r,n)=>(n===p.activeSlot?"⭐ ":"")+"**"+(n+1)+".** "+show(r)).join("\n\n")||"Aún no tienes razas guardadas.")+"\n\n✨ Esencia: **"+p.essence+"** · Espacios: **"+p.slots.length+"/3**")],components:[raceCloseRow(message.author.id)]});return true;}
export async function handleRaceInteraction(i){if(!i.customId?.startsWith("race:"))return false;const [,uid,action,token]=i.customId.split(":");if(i.user.id!==uid){await i.reply({content:"Este menú pertenece a otra persona.",ephemeral: i.context !== 1});return true;}if(action==="close"){if(token)pending.delete(token);await i.deferUpdate();await i.message.delete().catch(()=>i.editReply({content:"Lista cerrada.",embeds:[],components:[]}).catch(()=>{}));return true;}const entry=pending.get(token);if(!entry||entry.userId!==uid||Date.now()-entry.createdAt>600000){pending.delete(token);await i.reply({content:"Este giro expiró. Haz uno nuevo.",ephemeral: i.context !== 1});return true;}const p=profile(uid);
if(action==="reject"){pending.delete(token);await i.update({embeds:[em("Giros rechazados","No guardaste ninguna raza. La esencia utilizada no se devuelve.")],components:[]});return true;}
if(action==="choose"&&i.isStringSelectMenu()){const chosen=i.values.map(v=>entry.results[Number(v)]).filter(Boolean),fresh=[];for(const race of chosen){if(p.slots.some(old=>old.id===race.id)||fresh.some(old=>old.id===race.id)){p.essence+=1+(p.slots[p.activeSlot]?.id==="fairy"?1:0);continue;}fresh.push(race);}const free=3-p.slots.length,overflow=Math.max(0,fresh.length-free);if(overflow){await save();entry.selected=fresh;entry.overflow=overflow;entry.stage="replace";const menu=new StringSelectMenuBuilder().setCustomId("race:"+uid+":replace:"+token).setPlaceholder("Elige "+overflow+" espacio(s) para reemplazar").setMinValues(overflow).setMaxValues(overflow).addOptions(p.slots.map((r,n)=>({label:(n+1)+". "+r.name,value:String(n),description:r.rarity,emoji:r.emoji})));await i.update({embeds:[em("🔁 Reemplazar razas","Elegiste "+fresh.length+" razas nuevas y solo tienes "+free+" espacios libres. Selecciona exactamente "+overflow+" espacio(s) que deseas reemplazar.")],components:[new ActionRowBuilder().addComponents(menu),raceCloseRow(uid,token)]});return true;}p.slots.push(...fresh);pending.delete(token);await save();await i.update({embeds:[em("🧬 Colección actualizada",(fresh.length?"Guardaste: "+fresh.map(show).join("\n"):"No había razas nuevas para guardar.")+"\n\n✨ Esencia: **"+p.essence+"** · Espacios: **"+p.slots.length+"/3**")],components:[]});return true;}
if(action==="replace"&&i.isStringSelectMenu()&&entry.stage==="replace"){const indexes=i.values.map(Number).sort((a,b)=>a-b),selected=entry.selected||[],replaceCount=entry.overflow;indexes.forEach((slot,n)=>{p.slots[slot]=selected[n];});const remaining=selected.slice(replaceCount);p.slots.push(...remaining.slice(0,3-p.slots.length));p.slots=p.slots.slice(0,3);pending.delete(token);await save();await i.update({embeds:[em("🧬 Colección actualizada","Reemplazaste "+indexes.map(n=>"el espacio "+(n+1)).join(", ")+" y guardaste tus nuevas razas.\n✨ Esencia: **"+p.essence+"** · Espacios: **"+p.slots.length+"/3**")],components:[]});return true;}return false;}
export async function setActiveRace(userId,slot){const p=profile(String(userId));const index=Number(slot);if(!Number.isInteger(index)||index<0||index>2||!p.slots[index])return false;p.activeSlot=index;await save();return true;}
export async function awardRaceEssence(userId,amount){const value=Math.max(0,Math.min(3,Math.floor(Number(amount)||0)));if(!value)return 0;const p=profile(String(userId));p.essence+=value;await save();return value;}
export function getRaceProfile(userId){const p=profile(String(userId));const slots=(p.slots||[]).slice(0,3).map(r=>({...r}));return {essence:Number(p.essence)||0,slots,activeSlot:Number(p.activeSlot)||0,activeRace:slots[Number(p.activeSlot)||0]||null};}

export function getRaceCatalog(){
 const total=races.reduce((sum,r)=>sum+r.weight,0);
 return races.map(({weight,...race})=>({...race,probability:Number((weight/total*100).toFixed(3))}));
}
export function getRaceMutations(){return mutations.map(({chance,...mutation})=>({...mutation,probability:Number((chance*100).toFixed(3))}));}
function getWebPending(userId,token){
 const entry=pending.get(String(token));
 if(!entry||entry.userId!==String(userId)||Date.now()-entry.createdAt>600000){pending.delete(String(token));throw new Error("Este giro expiró. Inicia uno nuevo.");}
 return entry;
}
export async function createWebRaceRoll(userId,amount=1){
 const uid=String(userId),count=Number(amount);
 if(!Number.isInteger(count)||count<1||count>5)throw new Error("Puedes hacer entre 1 y 5 giros.");
 const p=profile(uid),cost=count*2;
 if(p.essence<cost)throw new Error("Necesitas "+cost+" de esencia. Tienes "+p.essence+".");
 p.essence-=cost;
 const results=Array.from({length:count},roll);
 const token=Date.now().toString(36)+Math.random().toString(36).slice(2,12);
 pending.set(token,{userId:uid,results,createdAt:Date.now(),source:"web"});
 await save();
 return {token,results,essence:p.essence,cost};
}
export async function chooseWebRaceResults(userId,token,indexes=[]){
 const uid=String(userId),entry=getWebPending(uid,token),p=profile(uid);
 if(entry.source!=="web"||entry.stage)throw new Error("Este giro ya está siendo procesado.");
 if(!Array.isArray(indexes)||!indexes.length||indexes.length>3)throw new Error("Puedes guardar hasta tres resultados por giro.");
 const chosen=[...new Set(indexes.map(Number))];
 if(chosen.length!==indexes.length||chosen.some(n=>!Number.isInteger(n)||n<0||n>=entry.results.length))throw new Error("La selección no es válida.");
 const fresh=[];
 for(const race of chosen.map(n=>entry.results[n])){
  if(p.slots.some(old=>old.id===race.id)||fresh.some(old=>old.id===race.id)){
   p.essence+=1+(p.slots[p.activeSlot]?.id==="fairy"?1:0);
   continue;
  }
  fresh.push(race);
 }
 const free=3-p.slots.length,overflow=Math.max(0,fresh.length-free);
 if(overflow){
  entry.selected=fresh;entry.overflow=overflow;entry.stage="replace";
  await save();
  return {needsReplacement:true,overflow,slots:p.slots,essence:p.essence};
 }
 p.slots.push(...fresh);
 pending.delete(String(token));
 await save();
 return {needsReplacement:false,races:getRaceProfile(uid),saved:fresh.length,essence:p.essence};
}
export async function replaceWebRaceSlots(userId,token,slots=[]){
 const uid=String(userId),entry=getWebPending(uid,token),p=profile(uid);
 if(entry.source!=="web"||entry.stage!=="replace")throw new Error("No hay razas pendientes de reemplazo.");
 if(!Array.isArray(slots)||slots.length!==entry.overflow)throw new Error("Selecciona exactamente "+entry.overflow+" espacio(s).");
 const indexes=[...new Set(slots.map(Number))];
 if(indexes.length!==slots.length||indexes.some(n=>!Number.isInteger(n)||n<0||n>=p.slots.length))throw new Error("Los espacios seleccionados no son válidos.");
 indexes.sort((a,b)=>a-b);
 indexes.forEach((slot,n)=>{p.slots[slot]=entry.selected[n];});
 const remaining=entry.selected.slice(indexes.length);
 p.slots.push(...remaining.slice(0,3-p.slots.length));
 p.slots=p.slots.slice(0,3);
 pending.delete(String(token));
 await save();
 return {races:getRaceProfile(uid),saved:entry.selected.length,essence:p.essence};
}
export async function rejectWebRaceRoll(userId,token){
 const uid=String(userId),entry=getWebPending(uid,token);
 if(entry.source!=="web")throw new Error("Este giro no pertenece al perfil web.");
 pending.delete(String(token));
 return {races:getRaceProfile(uid),essence:profile(uid).essence};
}

export function getRaceModifiers(userId){
 const a=getRaceProfile(userId).activeRace;
 const result={payMultiplier:1,cooldownReductionMs:0,cooldownReductionByActivity:{},activityMultipliers:{},eventChanceBonus:0,eventRewardMultiplier:1};
 if(!a)return result;
 const set=(activity,multiplier=1,reduction=0)=>{result.activityMultipliers[activity]=multiplier;result.cooldownReductionByActivity[activity]=reduction;};
 switch(a.id){
  case "elf":result.payMultiplier=1.05;break;
  case "dwarf":set("mine",1.08);break;
  case "goblin":result.eventChanceBonus=.02;break;
  case "wolf":result.cooldownReductionMs=180000;break;
  case "merfolk":set("fish",1.08);break;
  case "neko":result.eventChanceBonus=.03;break;
  case "orc":set("mine",1.10);break;
  case "vampire":set("crime",1.10);break;
  case "angel":set("archery",1,60000);break;
  case "dryad":set("gather",1.12);break;
  case "demon":result.eventRewardMultiplier=1.15;break;
  case "griffin":set("archery",1.12);break;
  case "phoenix":result.eventChanceBonus=.05;break;
  case "reaper":set("crime",1,480000);break;
  case "celestial":result.payMultiplier=1.10;for(const key of ["mine","fish","gather","archery","crime"])set(key,1.10);break;
  case "kitsune":result.payMultiplier=1.22;result.cooldownReductionMs=480000;break;
  case "dragon":result.payMultiplier=1.28;set("mine",1.18);break;
  case "voidborn":result.payMultiplier=1.10;result.eventRewardMultiplier=1.30;break;
  case "sharkman":set("fish",1.10,120000);break;
 }
 return result;
}
