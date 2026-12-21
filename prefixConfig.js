import fs from "node:fs";
import path from "node:path";
import { SlashCommandBuilder, PermissionFlagsBits } from "discord.js";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";

const FILE = path.resolve("./prefix-config.json");
const API = "https://api.github.com";
const OWNER = process.env.GITHUB_OWNER || "michuucrac-max";
const REPO = process.env.GITHUB_REPO || "bixie";
const BRANCH = process.env.GITHUB_BRANCH || "main";
const TOKEN = process.env.GITHUB_TOKEN;
const DEFAULT_PREFIX = "b;";
let config = { guilds: {} };
let sha = null;

const headers = () => ({ Accept:"application/vnd.github+json", Authorization:`Bearer ${TOKEN}`, "X-GitHub-Api-Version":"2022-11-28" });
const fileUrl = () => `${API}/repos/${OWNER}/${REPO}/contents/prefix-config.json`;
function hasLegacyDefaultPrefix(value) {
  return Object.values(value?.guilds || {}).some(entry => String(entry?.prefix || "").toLowerCase() === "m;");
}
function normalize(value) {
  const source = value?.guilds && typeof value.guilds === "object" ? value.guilds : {};
  const guilds = Object.fromEntries(Object.entries(source).map(([guildId, entry]) => [guildId, entry && typeof entry === "object" ? { ...entry } : entry]));
  for (const entry of Object.values(guilds)) {
    if (String(entry?.prefix || "").toLowerCase() === "m;") entry.prefix = DEFAULT_PREFIX;
  }
  return { guilds };
}

export async function loadPrefixConfig() {
  try {
    if (isDatabaseReady()) {
      const stored = await getStoredJson("prefix-config.json", null);
      if (stored) {
        const migrateLegacy = hasLegacyDefaultPrefix(stored);
        config = normalize(stored);
        if (migrateLegacy) {
          await persist();
          console.info("[BIXIE][PREFIX] Prefijos m; anteriores migrados a b;.");
        }
        return config;
      }
    }
    let source = {};
    if (TOKEN) {
      const response = await fetch(fileUrl()+`?ref=${encodeURIComponent(BRANCH)}`,{headers:headers()});
      if (response.ok) {
        const file=await response.json(); sha=file.sha;
        source=JSON.parse(Buffer.from(file.content.replace(/\\n/g,""),"base64").toString("utf8"));
      } else if (response.status===404) {
        source=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE,"utf8")):{};
      } else throw new Error(`GitHub respondió ${response.status}`);
    } else {
      source=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE,"utf8")):{};
      console.warn("[BIXIE] GITHUB_TOKEN no configurado; usando respaldo local para prefijos.");
    }
    const migrateLegacy = hasLegacyDefaultPrefix(source);
    config = normalize(source);
    if (isDatabaseReady()) await setStoredJson("prefix-config.json", config);
    if (migrateLegacy) {
      await persist();
      console.info("[BIXIE][PREFIX] Prefijos m; anteriores migrados a b;.");
    } else {
      try { fs.writeFileSync(FILE,JSON.stringify(config,null,2)); } catch {}
    }
  } catch(error) {
    console.error("[BIXIE] No se pudo cargar prefix-config.json:",error);
    try { const source=JSON.parse(fs.readFileSync(FILE,"utf8")); config=normalize(source); if (hasLegacyDefaultPrefix(source) && isDatabaseReady()) await setStoredJson("prefix-config.json",config); }
    catch { config={guilds:{}}; }
  }
  return config;
}
export function getGuildPrefix(guildId) { return String(config.guilds?.[guildId]?.prefix || DEFAULT_PREFIX); }

export async function saveGuildPrefix(guildId, requestedValue) {
  const requested = String(requestedValue || "").trim();
  const previous = config.guilds[guildId];
  const reset = ["reset", "default", "predeterminado"].includes(requested.toLowerCase());
  if (!reset && requested.toLowerCase() === "m;") throw new Error("El prefijo anterior m; ya no está disponible. Usa b; o elige otro.");
  if (!reset && (!requested || requested.length > 5 || /\s/.test(requested) || /[<>@]/.test(requested))) throw new Error("El prefijo debe tener entre 1 y 5 caracteres, sin espacios ni menciones.");
  if (reset) delete config.guilds[guildId]; else config.guilds[guildId] = { prefix: requested };
  try { const cloud = await persist(); return { prefix: getGuildPrefix(guildId), cloud }; }
  catch (error) { if (previous) config.guilds[guildId] = previous; else delete config.guilds[guildId]; throw error; }
}

export const prefixSlashCommands = [
  new SlashCommandBuilder().setName("prefix").setDescription("View the current prefix or change it to 1–5 characters; use reset to restore b;.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption(option => option.setName("new_prefix").setDescription("New prefix (1–5 characters); use reset to restore b;.").setMaxLength(5).setRequired(false))
    .toJSON()
];

async function persist() {
  // PostgreSQL is authoritative when configured and connected.
  if (isDatabaseReady()) {
    await setStoredJson("prefix-config.json", config);
    try { fs.writeFileSync(FILE,JSON.stringify(config,null,2)); } catch {}
    // Keep the optional GitHub mirror for manual backups, but do not make
    // a successful database save fail because GitHub is temporarily unavailable.
    if (!TOKEN) return false;
    try {
      const body={message:"Bixie: actualizar prefijos por servidor",content:Buffer.from(JSON.stringify(config,null,2)).toString("base64"),branch:BRANCH};
      if(sha) body.sha=sha;
      let response=await fetch(fileUrl(),{method:"PUT",headers:{...headers(),"Content-Type":"application/json"},body:JSON.stringify(body)});
      if(!response.ok && [409,422].includes(response.status)) {
        const latest=await fetch(fileUrl()+`?ref=${encodeURIComponent(BRANCH)}`,{headers:headers()});
        if(latest.ok){const file=await latest.json();sha=file.sha;body.sha=sha;response=await fetch(fileUrl(),{method:"PUT",headers:{...headers(),"Content-Type":"application/json"},body:JSON.stringify(body)});}
      }
      if(!response.ok) throw new Error(`GitHub respondió ${response.status}`);
      const result=await response.json();sha=result.content?.sha||sha;return true;
    } catch(error) {
      console.warn("[BIXIE] Prefijos guardados en PostgreSQL; falló la copia de GitHub:",error.message);
      return false;
    }
  }

  // Legacy fallback while PostgreSQL is not configured.
  fs.writeFileSync(FILE,JSON.stringify(config,null,2));
  if(!TOKEN) return false;
  const body={message:"Bixie: actualizar prefijos por servidor",content:Buffer.from(JSON.stringify(config,null,2)).toString("base64"),branch:BRANCH};
  if(sha) body.sha=sha;
  let response=await fetch(fileUrl(),{method:"PUT",headers:{...headers(),"Content-Type":"application/json"},body:JSON.stringify(body)});
  if(!response.ok && [409,422].includes(response.status)) {
    const latest=await fetch(fileUrl()+`?ref=${encodeURIComponent(BRANCH)}`,{headers:headers()});
    if(latest.ok){const file=await latest.json();sha=file.sha;body.sha=sha;response=await fetch(fileUrl(),{method:"PUT",headers:{...headers(),"Content-Type":"application/json"},body:JSON.stringify(body)});}
  }
  if(!response.ok) throw new Error(`GitHub no guardó el prefijo (${response.status})`);
  const result=await response.json();sha=result.content?.sha||sha;return true;
}

export async function handlePrefixCommand(message,args=[]) {
  if(!message.guild)return message.reply("Este comando solo funciona dentro de un servidor.");
  if(!message.memberPermissions?.has("ManageGuild"))return message.reply("🔒 Necesitás el permiso **Administrar servidor** para cambiar el prefijo.");
  const current=getGuildPrefix(message.guild.id), requested=String(args[0]||"").trim();
  if(!requested)return message.reply(`🐾 El prefijo de este servidor es **${current}**. Usá ${current}prefix <nuevo> o ${current}prefix reset.`);
  if(["reset","default","predeterminado"].includes(requested.toLowerCase())) {
    const previous=config.guilds[message.guild.id];delete config.guilds[message.guild.id];
    try { const cloud=await persist();return message.reply("✅ Prefijo restablecido a **b;**."+ (cloud?" Guardado en GitHub.":" Guardado localmente.")); }
    catch(error){if(previous)config.guilds[message.guild.id]=previous;console.error("[BIXIE] Error guardando prefijo:",error);return message.reply("❌ No pude guardar el cambio en GitHub; el prefijo anterior se mantiene.");}
  }
  if(requested.toLowerCase()==="m;")return message.reply("❌ El prefijo anterior m; ya no está disponible. Usa b; o elige otro.");
  if(requested.length>5||/\s/.test(requested)||/[<>@]/.test(requested))return message.reply("❌ El prefijo debe tener entre 1 y 5 caracteres, sin espacios ni menciones.");
  const previous=config.guilds[message.guild.id];config.guilds[message.guild.id]={prefix:requested};
  try {const cloud=await persist();return message.reply(`✅ ¡Listo! El prefijo ahora es **${requested}** en este servidor.${cloud?" Guardado en GitHub.":" Guardado localmente; sin GITHUB_TOKEN no se conservará tras reinicios."}`);}
  catch(error){if(previous)config.guilds[message.guild.id]=previous;else delete config.guilds[message.guild.id];console.error("[BIXIE] Error guardando prefijo:",error);return message.reply("❌ No pude guardar el prefijo en GitHub; dejé el anterior sin cambios.");}
}


export async function handlePrefixSlash(interaction) {
  if (!interaction.isChatInputCommand() || interaction.commandName !== "prefix") return false;
  if (!interaction.guild) { await interaction.reply({ content: "Este comando solo funciona dentro de un servidor.", ephemeral: true }); return true; }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) { await interaction.reply({ content: "Necesitas el permiso Administrar servidor.", ephemeral: true }); return true; }
  const current = getGuildPrefix(interaction.guild.id);
  const requested = String(interaction.options.getString("new_prefix") || "").trim();
  if (!requested) { await interaction.reply({ content: "🐾 El prefijo de este servidor es **" + current + "**.", ephemeral: true }); return true; }
  if (["reset","default","predeterminado"].includes(requested.toLowerCase())) {
    const previous = config.guilds[interaction.guild.id]; delete config.guilds[interaction.guild.id];
    try { const cloud = await persist(); await interaction.reply({ content: "✅ Prefijo restablecido a **b;**." + (cloud ? " Guardado en GitHub." : " Guardado localmente."), ephemeral: true }); }
    catch (error) { if (previous) config.guilds[interaction.guild.id] = previous; console.error("[BIXIE] Error guardando prefijo:", error); await interaction.reply({ content: "❌ No pude guardar el cambio; el prefijo anterior se mantiene.", ephemeral: true }); }
    return true;
  }
  if (requested.toLowerCase() === "m;") { await interaction.reply({ content: "❌ El prefijo anterior m; ya no está disponible. Usa b; o elige otro.", ephemeral: true }); return true; }
  if (requested.length > 5 || /\s/.test(requested) || /[<>@]/.test(requested)) { await interaction.reply({ content: "❌ El prefijo debe tener entre 1 y 5 caracteres, sin espacios ni menciones.", ephemeral: true }); return true; }
  const previous = config.guilds[interaction.guild.id]; config.guilds[interaction.guild.id] = { prefix: requested };
  try { const cloud = await persist(); await interaction.reply({ content: "✅ El prefijo ahora es **" + requested + "**." + (cloud ? " Guardado en GitHub." : " Guardado localmente."), ephemeral: true }); }
  catch (error) { if (previous) config.guilds[interaction.guild.id] = previous; else delete config.guilds[interaction.guild.id]; console.error("[BIXIE] Error guardando prefijo:", error); await interaction.reply({ content: "❌ No pude guardar el cambio; el prefijo anterior se mantiene.", ephemeral: true }); }
  return true;
}
