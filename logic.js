import { joinVoiceChannel, getVoiceConnection } from "@discordjs/voice";
// =========================================================
// 📦 IMPORTACIONES
// =========================================================

import {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle
} from "discord.js";

import fs from "fs";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";

import { saveEmbedTemplate } from "./embedStorage.js";
import { getSocialProfile, isFollowing } from "./socialFeatures.js";
import { getGlobalEconomyProfile } from "./economyFeatures.js";
import { getRaceProfile } from "./raceFeatures.js";
import { getEngagementProfile } from "./engagementFeatures.js";
import { collectDashboardText } from "./dashboardInput.js";

// =========================================================
// 📁 ARCHIVOS
// =========================================================

const INTERACTIONS_PATH = "./interactions.json";
const EXTERNAL_INTERACTIONS_PATH = "./external-interactions.json";
const PROFILE_PATH = "./profile.json";
const UTILITY_PATH = "./utility.json";
const embedDrafts = new Map();
const imageUrlCooldowns = new Map();
const IMAGE_URL_MAX_BYTES = 20 * 1024 * 1024;
const IMAGE_STORAGE_CHANNEL_ID = process.env.MOLLY_IMAGE_CHANNEL_ID || "";

async function uploadFileToDiscord(client, buffer, originalName = "archivo.bin", contentType = "application/octet-stream") {
    if (!IMAGE_STORAGE_CHANNEL_ID) {
        throw new Error("Falta configurar MOLLY_IMAGE_CHANNEL_ID con el ID del canal privado de almacenamiento.");
    }
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw new Error("El archivo está vacío o no se pudo descargar.");
    }
    const safeName = String(originalName || "archivo.bin").replaceAll("/", "_").replaceAll(String.fromCharCode(92), "_").replace(/[^a-zA-Z0-9._() -]/g, "_").slice(0, 120) || "archivo.bin";
    if (buffer.length > IMAGE_URL_MAX_BYTES) throw new Error("El archivo supera el límite de 20 MB.");
    const channel = await client.channels.fetch(IMAGE_STORAGE_CHANNEL_ID);
    if (!channel?.isTextBased?.() || typeof channel.send !== "function") {
        throw new Error("El canal configurado para almacenar archivos no existe o no permite adjuntos.");
    }
    const stored = await channel.send({
        content: "🗂️ Archivo almacenado por /upload-file.",
        files: [{ attachment: buffer, name: "molly-" + Date.now() + "-" + safeName }]
    });
    const uploaded = stored.attachments.first();
    if (!uploaded?.url) throw new Error("Discord no devolvió el enlace del archivo almacenado.");
    return uploaded.url;
}

function checkImageUrlCooldown(userId) {
    const now = Date.now();
    const previous = imageUrlCooldowns.get(String(userId)) || 0;
    if (now - previous < 30000) return Math.ceil((30000 - (now - previous)) / 1000);
    imageUrlCooldowns.set(String(userId), now);
    if (imageUrlCooldowns.size > 5000) {
        for (const [id, timestamp] of imageUrlCooldowns) if (now - timestamp > 60000) imageUrlCooldowns.delete(id);
    }
    return 0;
}



function applyInteractionPlaceholders(template, guild, channel, member, target) {
    const values = {
        server: guild?.name || "",
        memberCount: String(guild?.memberCount ?? 0),
        channel: channel?.name ? "#" + channel.name : "",
        member: member ? "<@" + member.id + ">" : "",
        user: member ? "<@" + member.id + ">" : "",
        author: member?.username || "",
        target: target ? "<@" + target.id + ">" : "",
        targetName: target?.username || "",
        date: new Date().toLocaleDateString("es-CO"),
        time: new Date().toLocaleTimeString("es-CO", {hour:"2-digit",minute:"2-digit"})
    };
    const lookup=Object.fromEntries(Object.entries(values).map(([key,value])=>[key.toLowerCase(),value]));
    return String(template ?? "").replace(/\{([a-z][a-z0-9_]*)\}/gi,(match,key)=>lookup[String(key).toLowerCase()] ?? match);
}

const HELP_PAGES = [
{title:"Inicio y perfiles",description:"**/help** — Abre esta guía interactiva. Elegí una sección con el menú y avanzá con Anterior/Siguiente.\n**/dashboard** — Panel privado para configurar los sistemas del servidor; requiere Gestionar servidor.\n**/profile [usuario]** — Muestra el perfil por categorías: resumen, interacciones, multimedia, actividad y economía.\n**/profile-customize** — Personaliza tu biografía, estado, color, avatar y banner con imágenes GIF o vídeos MP4, WebM y MOV mediante enlaces HTTPS.\n**/social** — Abre el centro Social con accesos a perfil, conexiones e interacciones.\n**/molly-customize** — Permite al equipo autorizado cambiar el apodo, avatar o banner de Molly en este servidor.\n**/ping** — Muestra la latencia.\n**/invite [permisos]** — Genera el enlace de invitación.\n**/upload-file [archivo]** — Guarda imágenes, GIF, vídeos, documentos y otros archivos adjuntos de hasta 20 MB y devuelve un enlace público.\n**m;fileurl [archivo adjunto]** — Alias con prefijo para subir cualquier archivo."},
{title:"Dashboard y configuración",description:"**/dashboard** es el centro visual de administración de Molly. Abre el panel privado y selecciona Comunidad, XP y rangos, Seguridad y moderación, Herramientas, Tickets, Economía o Comunidad avanzada. Para tareas directas también existen **/automation revival**, **/automation bump**, **/automation estado**, **/prefix**, **/events welcome configure**, **/events welcome private**, **/events goodbye configure**, **/events boost configure**, **/verification**, **/security-config**, **/mod**, **/rankup**, **/tickets**, **/apply**, **/invites**, **/counter** y **/counting**. La economía se agrupa bajo **/economy**; las acciones sociales tienen comandos individuales como **/hug**, **/kiss**, **/wave** y **/highfive**.\n\nLos botones activan funciones, los menús permiten elegir canales y roles, y los formularios editan mensajes y límites. Las respuestas del panel son privadas y los cambios se guardan por servidor. El panel conserva sus botones y selectores. Cada función tiene un único comando Slash canónico cuando existe una alternativa por comando; no se publican nombres alternativos que repitan la misma acción.\n\n**/help** y **m;help** abren esta guía. Las interacciones sociales usan comandos individuales como **/hug**, **/kiss**, **/wave** y **/highfive**. Cada acción dirigida a otra persona muestra la opción de usuario; **/cry**, **/sleep**, **/happy** y **/confused** no requieren destinatario. También puedes usar estos comandos desde un mensaje directo con Molly."},
{title:"Comunidad y mensajes",description:"Configura bienvenida, despedida, boosts, logs, Chat Revival, recordatorios, invitaciones, postulaciones y sorteos desde **/dashboard → Comunidad** o la categoría correspondiente.\n\n**/bump** y **m;bump** — Destacan el servidor en Molly Servers, con enfriamiento compartido.\n**/bump-reminder** y **m;recordatorio** — Consultan cuándo corresponde el próximo aviso.\n**m;help** — Muestra esta guía.\n\nLos anuncios de eventos configurados se publican en los canales elegidos; las confirmaciones de ajustes se mantienen privadas."},
{title:"XP y rangos",description:"**/leaderboard** — Clasificación de experiencia del servidor.\n**m;rank [@usuario]**, **m;nivel [@usuario]** o **m;xp [@usuario]** — Consulta nivel y experiencia.\n**m;top** o **m;leaderboard** — Ranking de XP.\n**m;daily** o **m;diario** — Recompensa diaria de XP.\n**m;tip**, **m;thought** o **m;consejo** — Consejo de uso.\n\nCanal de anuncios, recompensas por nivel y multiplicadores se administran desde **/dashboard → XP y rangos**."},
{title:"Seguridad y moderación",description:"Abre **/dashboard → Seguridad y moderación → Centro de seguridad y moderación**. Es un único panel privado con tres vistas: **Acciones manuales** (advertencias, timeout, expulsiones, baneos, limpieza, canales, apodos, roles y expedientes), **Protección automática** (invitaciones, enlaces, menciones, mayúsculas, spam y anti-raid) y **Registros y expedientes** (canal de logs y casos). AutoMod y las acciones manuales comparten el mismo registro.\\n\\nLos formularios son privados y vuelven a comprobar permisos de Discord y jerarquía de roles. CAPTCHA, Honeypot y otras opciones preventivas siguen disponibles en los selectores de Seguridad.\\n\\nLa categoría **Tickets** conserva su panel independiente para administrar soporte."},
{title:"Herramientas, contadores y placeholders",description:"**/dashboard → Herramientas** incluye el creador de embeds, **Contadores** y **Juego de conteo**. En Contadores puedes crear canales de texto, voz o foro, elegir qué dato contar, cambiar la etiqueta y desvincular un contador sin borrar el canal. En Juego de conteo seleccionas el canal, defines el número inicial o desactivas la partida.\\n**/placeholders** o **m;placeholders** — Muestra variables disponibles para mensajes y embeds compatibles.\\n**m;fileurl [archivo]**, **m;upload [archivo]**, **m;uploadfile [archivo]**, **m;imageurl [archivo]**, **m;imagen [archivo]** o **m;img [archivo]** — Obtiene un enlace de Discord para un archivo adjunto. No subas archivos privados."},
{title:"Economía",description:"**m;economy** o **m;economia** — Guía de economía.\n**m;balance** o **m;bal** — Consulta monedas.\n**m;inventory** — Abre tu inventario.\n**m;work list**, **m;work apply ID** y **m;work shift** — Consulta, solicita y completa turnos de empleo. Hay nueve puestos con tareas propias; solo puedes tener uno activo y tras 72 horas sin un turno exitoso, el puesto queda libre. El puesto activo también se muestra en tu perfil.\n**/work list**, **/work apply** y **/work shift** — Los mismos empleos mediante Slash.\n**m;mine / m;minar [surface|cavern|core]**, **m;fish / m;pescar [river|lake|deep]**, **m;archery / m;tiroarco**, **m;gather / m;recolectar** — Minería por galerías, pesca por zonas, tiro con arco rúnico y recolección, cada una con desafíos y recompensas.\n**m;upgrade rod**, **m;upgrade pickaxe**, **m;upgrade bag** y **m;upgrade bow** — Mejoran tus herramientas hasta nivel 3.\n**m;boost luck**, **m;boost fishing** y **m;boost archery** — Potenciadores temporales.\n**m;shop / m;tienda**, **m;buy / m;comprar ID**, **m;sell / m;vender ID** — Tienda y objetos.\n**m;openbox** — Abre una caja disponible.\n**m;wordgame / m;word** — Juego de palabras.\n**/crime**, **/prank**, **/courier**, **/vault** y **/museum** — Misiones independientes con desafíos, recompensas y minijefes.\n**m;coin-daily** — Recompensa diaria.\n**m;market / m;mercado** — Mercado especial cuando esté abierto.\n**m;coin-leaderboard** — Clasificación económica."},
{title:"Comandos de prefijo",description:"Usa el prefijo configurado en el servidor (por defecto **m;**).\n\n**Ayuda y perfil**\n**m;help / m;ayuda** — Abre esta guía interactiva.\n**m;profile / m;perfil [@usuario]** — Consulta un perfil.\n**m;afk [motivo]** — Activa AFK. **m;back / m;backafk / m;volver** — Quita AFK.\n**m;placeholders / m;placeholder / m;variables** — Lista variables compatibles.\n**m;fileurl / m;upload / m;uploadfile / m;imageurl / m;imagen / m;img [archivo]** — Guarda un archivo adjunto y devuelve su enlace.\n\n**Interacciones sociales**\nUsa comandos individuales como **/hug**, **/kiss**, **/wave**, **/highfive** y **/cry**. Las acciones dirigidas a otra persona solicitan destinatario; **/cry**, **/sleep**, **/happy** y **/confused** no lo requieren.\nLas estadísticas sociales se consultan desde /profile y también aparecen en los perfiles web.\n\n**XP y economía**\n**m;rank / m;nivel / m;xp [@usuario]**, **m;top / m;leaderboard**, **m;daily / m;diario**, **m;tip / m;thought / m;consejo**.\nEn mensajes directos funcionan /help, /ping, /profile, /profile-customize, /social, /invite, /placeholders, /upload-file, /race, /economy, /work, /upgrade, /boost, las misiones individuales y los comandos sociales. Cada persona debe autorizar la instalación personal de Molly una vez; el bot instalado en un servidor no concede por sí solo comandos Slash en los MD de todos sus miembros. Los comandos m; y las herramientas administrativas siguen siendo de servidor. La economía usa **/economy** para balance, inventory, mine, fish, gather, shop, buy, sell, openbox, wordgame, daily, leaderboard y market. Los empleos tienen **/work list**, **/work apply** y **/work shift**; las mejoras usan **/upgrade**; los potenciadores **/boost**; y las misiones tienen comandos individuales **/crime**, **/prank**, **/courier**, **/vault** y **/museum**.\n\n**Comunidad**\n**m;bump** — Destaca el servidor en Molly Servers.\n**m;recordatorio** — Consulta el recordatorio de bump.\n\nLa configuración administrativa se realiza desde **/dashboard**. Esta guía reúne comandos personales y de economía con prefijo, además de las interacciones sociales con comandos individuales."},
];
function buildHelpEmbed(page = 0) {
 const index=Math.max(0,Math.min(HELP_PAGES.length-1,Number(page)||0));
 const current=HELP_PAGES[index];
 return new EmbedBuilder().setTitle("📖 Molly • "+current.title).setDescription(current.description).setColor(0xE8A8D8).setFooter({text:"Guía de Molly • Página "+(index+1)+" de "+HELP_PAGES.length});
}
function helpRows(userId,page=0) {
 const current=Math.max(0,Math.min(HELP_PAGES.length-1,Number(page)||0));
 const select=new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("molly_help_select:"+userId).setPlaceholder("Elegí una sección de la guía").addOptions(HELP_PAGES.map((item,index)=>({label:item.title,value:String(index),default:index===current}))));
 const navigation=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("molly_help_page:"+userId+":"+(current-1)).setEmoji("⬅️").setStyle(ButtonStyle.Secondary).setDisabled(current===0),
  new ButtonBuilder().setCustomId("molly_help_exit:"+userId).setEmoji("✖️").setStyle(ButtonStyle.Danger),
  new ButtonBuilder().setCustomId("molly_help_page:"+userId+":"+(current+1)).setEmoji("➡️").setStyle(ButtonStyle.Primary).setDisabled(current===HELP_PAGES.length-1)
 );
 return [select,navigation];
}
function buildDraftEmbed(draft) {
    const rawColor = String(draft.color || "E8A8D8").replace(/^#/, "");
    const color = /^[0-9a-f]{6}$/i.test(rawColor) ? Number.parseInt(rawColor, 16) : 0xE8A8D8;
    const embed = new EmbedBuilder().setColor(color);
    if (draft.author) embed.setAuthor({ name: String(draft.author).slice(0, 256), ...(draft.authorIcon ? { iconURL: draft.authorIcon } : {}) });
    if (draft.title) embed.setTitle(String(draft.title).slice(0, 256));
    if (draft.description) embed.setDescription(String(draft.description).slice(0, 4096));
    if (draft.thumbnail) embed.setThumbnail(draft.thumbnail);
    if (draft.image) embed.setImage(draft.image);
    if (draft.footer) embed.setFooter({ text: String(draft.footer).slice(0, 2048) });
    if (!draft.title && !draft.description && !draft.author && !draft.image && !draft.thumbnail) embed.setDescription("Use the menu to choose a field and edit your embed.");
    return embed;
}
export async function openEmbedBuilderFromDashboard(interaction, options = {}) {
    if (!interaction.guild || !interaction.memberPermissions?.has("ManageMessages")) {
        await interaction.reply({ content: "Necesitas el permiso Administrar mensajes para crear y guardar embeds.", ephemeral: true });
        return true;
    }
    await interaction.deferUpdate().catch(() => {});
    const draft = { title: "", description: "", color: "E8A8D8", author: "", authorIcon: "", footer: "", thumbnail: "", image: "", buttons: [], guildId: interaction.guildId, eventPrefix: options.eventPrefix || null };
    const fields = [
        { key: "title", label: "Título", prompt: "Título: escribe en el chat el título del embed. Escribe limpiar para dejarlo vacío.", max: 256 },
        { key: "description", label: "Descripción", prompt: "Descripción: escribe en el chat el contenido del embed. Escribe limpiar para dejarlo vacío.", max: 4000 },
        { key: "color", label: "Color", prompt: "Color: escribe un hexadecimal de seis caracteres (por ejemplo #E8A8D8) o limpiar para usar el color predeterminado.", max: 7 },
        { key: "author", label: "Autor", prompt: "Autor: escribe el nombre del autor o limpiar para omitirlo.", max: 256 },
        { key: "authorIcon", label: "Icono del autor", prompt: "Icono del autor: escribe una URL HTTPS o limpiar para omitirla.", max: 1000 },
        { key: "thumbnail", label: "Miniatura", prompt: "Miniatura: escribe una URL HTTPS o limpiar para omitirla.", max: 1000 },
        { key: "image", label: "Imagen", prompt: "Imagen: escribe una URL HTTPS o limpiar para omitirla.", max: 1000 },
        { key: "footer", label: "Pie", prompt: "Pie: escribe el texto del pie o limpiar para omitirlo.", max: 2048 },
        { key: "name", label: "Nombre de plantilla", prompt: "Nombre: escribe cómo se llamará la plantilla guardada.", max: 80 }
    ];
    for (const field of fields) {
        const value = await collectDashboardText(interaction, field.prompt, field.max);
        if (value === null) return true;
        if (field.key === "color") {
            const normalized = String(value || "").replace(/^#/, "");
            if (normalized && !/^[0-9a-fA-F]{6}$/.test(normalized)) {
                await interaction.followUp({ content: "El color debe ser hexadecimal de seis caracteres. Vuelve a abrir el creador para intentarlo otra vez.", ephemeral: true }).catch(() => {});
                return true;
            }
            draft.color = normalized || "E8A8D8";
        } else if (["image", "thumbnail", "authorIcon"].includes(field.key)) {
            if (value) {
                try {
                    const parsed = new URL(value);
                    if (parsed.protocol !== "https:") throw new Error("HTTPS requerido");
                    draft[field.key] = parsed.toString();
                } catch {
                    await interaction.followUp({ content: "La URL debe ser válida y comenzar por HTTPS. Vuelve a abrir el creador para intentarlo otra vez.", ephemeral: true }).catch(() => {});
                    return true;
                }
            }
        } else if (field.key === "name") {
            draft.name = value.trim() || draft.title.trim().slice(0, 80) || "Embed de Molly";
        } else {
            draft[field.key] = value;
        }
    }
    if (!draft.title && !draft.description && !draft.image && !draft.thumbnail && !draft.author) {
        await interaction.followUp({ content: "El embed necesita al menos un título, una descripción, un autor o una imagen. No se guardó la plantilla.", ephemeral: true }).catch(() => {});
        return true;
    }
    const saved = saveEmbedTemplate(interaction.guildId, draft.name, draft);
    if (!saved) {
        await interaction.followUp({ content: "No pude guardar la plantilla. Puede que hayas alcanzado el límite de 50 embeds guardados.", ephemeral: true }).catch(() => {});
        return true;
    }
    if (draft.eventPrefix) {
        const eventLabel = ({ welcome: "bienvenida", welcomeDm: "bienvenida privada", goodbye: "despedida", boost: "boost" })[draft.eventPrefix] || draft.eventPrefix;
        await interaction.followUp({ content: "Plantilla **" + saved.name + "** guardada para configurar " + eventLabel + ".", ephemeral: true }).catch(() => {});
    } else {
        await interaction.followUp({ content: "Plantilla **" + saved.name + "** guardada correctamente. Ya puedes seleccionarla desde los ajustes del evento o usarla como plantilla general.", ephemeral: true }).catch(() => {});
    }
    return true;
}
function embedBuilderRows(userId, selectedField = "title") {
    const fields = [
        ["title","Título","Texto principal del encabezado"],
        ["description","Descripción","Contenido del embed"],
        ["color","Color","Color hexadecimal"],
        ["author","Autor","Nombre del autor"],
        ["authorIcon","Icono del autor","URL HTTPS del icono"],
        ["thumbnail","Miniatura","URL HTTPS de la miniatura"],
        ["image","Imagen","URL HTTPS de la imagen principal"],
        ["footer","Pie de página","Texto inferior del embed"]
    ];
    return [
        new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
            .setCustomId("molly_embed_field:" + userId)
            .setPlaceholder("Selecciona el campo que quieres editar")
            .addOptions(fields.map(([value,label,description])=>({value,label,description,default:value===selectedField})))),
        new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId("molly_embed:" + userId + ":edit").setLabel("Editar campo").setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId("molly_embed:" + userId + ":linkbutton").setLabel("Añadir botón").setStyle(ButtonStyle.Secondary)
        ),
        new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId("molly_embed:" + userId + ":preview").setLabel("Vista previa").setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId("molly_embed:" + userId + ":save").setLabel("Guardar plantilla").setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId("molly_embed:" + userId + ":publish").setLabel("Publicar embed").setStyle(ButtonStyle.Success)
        )
    ];
}
function makeEmbedModal(userId, field) {
    const labels = { title:"Título", description:"Descripción", color:"Color hexadecimal", author:"Nombre del autor", authorIcon:"URL HTTPS del icono del autor", thumbnail:"URL HTTPS de la miniatura", image:"URL HTTPS de la imagen principal", footer:"Texto del pie de página" };
    const limits = { title:256, description:4000, color:7, author:256, authorIcon:500, thumbnail:500, image:500, footer:2048 };
    const modal = new ModalBuilder().setCustomId("molly_embed_modal:" + userId + ":" + field)
        .setTitle(field === "save" ? "Guardar plantilla" : field === "linkbutton" ? "Añadir botón con enlace" : "Editar " + (labels[field] || field));
    if (field === "save") {
        modal.addComponents(new ActionRowBuilder().addComponents(
            new TextInputBuilder().setCustomId("name").setLabel("Nombre de la plantilla").setStyle(TextInputStyle.Short).setMaxLength(80).setRequired(true)
        ));
    } else if (field === "linkbutton") {
        modal.addComponents(
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("label").setLabel("Texto del botón").setStyle(TextInputStyle.Short).setMaxLength(80).setRequired(true)),
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("url").setLabel("Enlace HTTPS").setStyle(TextInputStyle.Short).setRequired(true))
        );
    } else {
        modal.addComponents(new ActionRowBuilder().addComponents(
            new TextInputBuilder().setCustomId("value")
                .setLabel(labels[field] || "Contenido")
                .setStyle(["description","footer"].includes(field) ? TextInputStyle.Paragraph : TextInputStyle.Short)
                .setRequired(false)
                .setMaxLength(limits[field] || 500)
        ));
    }
    return modal;
}

// =========================================================
// 📄 CARGAR JSON
// =========================================================

function loadJSON(filePath, fallback = {}) {

    try {

        if (!fs.existsSync(filePath)) {
            return fallback;
        }

        return JSON.parse(
            fs.readFileSync(
                filePath,
                "utf8"
            )
        );

    } catch (error) {

        console.error(
            `[MOLLY] ❌ Error leyendo ${filePath}:`,
            error
        );

        return fallback;
    }
}


// =========================================================
// 💾 GUARDAR JSON
// =========================================================

const STORAGE_KEYS = new Map([
    [INTERACTIONS_PATH, "interactions.json"],
    [EXTERNAL_INTERACTIONS_PATH, "external-interactions.json"],
    [PROFILE_PATH, "profile.json"],
    [UTILITY_PATH, "utility.json"]
]);
const pendingStorageWrites = new Map();
function saveJSON(filePath, data) {
    const tempPath = filePath + ".tmp";
    const backupPath = filePath + ".bak";
    try {
        const serialized = JSON.stringify(data, null, 4);
        fs.writeFileSync(tempPath, serialized, "utf8");
        if (fs.existsSync(filePath)) {
            const backupIsOld = !fs.existsSync(backupPath) ||
                Date.now() - fs.statSync(backupPath).mtimeMs > 24 * 60 * 60 * 1000;
            if (backupIsOld) fs.copyFileSync(filePath, backupPath);
        }
        fs.renameSync(tempPath, filePath);
        const key = STORAGE_KEYS.get(filePath);
        if (key && isDatabaseReady()) {
            const snapshot = structuredClone(data);
            const previous = pendingStorageWrites.get(key) || Promise.resolve();
            const next = previous.catch(() => {}).then(() => setStoredJson(key, snapshot));
            pendingStorageWrites.set(key, next);
            next.catch(error => console.error("[MOLLY][DB] Error guardando " + key + ":", error.message));
        }
        return true;
    } catch (error) {
        try { if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath); } catch {}
        console.error(`[MOLLY] ❌ Error guardando ${filePath}:`, error);
        return false;
    }
}
async function loadStoredDocument(filePath, key, fallback) {
    if (isDatabaseReady()) {
        const stored = await getStoredJson(key, null);
        if (stored !== null && typeof stored === "object") return stored;
    }
    return loadJSON(filePath, fallback);
}
export async function flushLogicStorage() {
    await Promise.all([...pendingStorageWrites.values()]);
}


// =========================================================
// ⚙️ CONFIGURACIONES
// =========================================================

let externalInteractionLog = await loadStoredDocument(EXTERNAL_INTERACTIONS_PATH, "external-interactions.json", { events: [] });
const externalInteractionMessageIds = new Set((externalInteractionLog.events || []).map(event => event.messageId).filter(Boolean));

let interactionsConfig = await loadStoredDocument(INTERACTIONS_PATH, "interactions.json", { commands: {}, settings: {} });
let utilityConfig = await loadStoredDocument(UTILITY_PATH, "utility.json", { commands: {}, settings: {} });
let communityConfigForXp = await loadStoredDocument("./community-config.json", "community-config.json", {});


// =========================================================
// 👤 DATOS DE USUARIOS
// =========================================================

const storedProfiles = isDatabaseReady() ? await getStoredJson("profile.json", null) : null;
const profileLoadedFromDatabase = storedProfiles !== null && typeof storedProfiles === "object";
let profiles = profileLoadedFromDatabase ? storedProfiles : loadJSON(PROFILE_PATH, { users: {} });


// =========================================================
// 🧱 PERFIL PREDETERMINADO
// =========================================================

function createDefaultProfile() {

    return {

        stars: 0,

        social: {
            status: "Soltero/a"
        },

        interactions: {

            given: {},

            received: {}
        },

        gifs: {

            sent: 0,

            received: 0
        },

        stats: {

            messages: 0,

            commands: 0,

            summaries: 0
        },

        guildStats: {}
    };
}


// =========================================================
// 🛡️ ASEGURAR PERFIL
// =========================================================

function ensureProfile(userId) {

    if (!profiles.users) {
        profiles.users = {};
    }


    if (!profiles.users[userId]) {

        profiles.users[userId] =
            createDefaultProfile();
    }


    const profile =
        profiles.users[userId];


    profile.stars ??= 0;


    profile.social ??= {};

    profile.social.status ??=
        "Soltero/a";


    profile.interactions ??= {};

    profile.interactions.given ??= {};

    profile.interactions.received ??= {};


    profile.gifs ??= {};

    profile.gifs.sent ??= 0;

    profile.gifs.received ??= 0;


    profile.stats ??= {};

    profile.stats.messages ??= 0;

    profile.stats.commands ??= 0;

    profile.stats.summaries ??= 0;
    profile.guildStats ??= {};

    return profile;
}


// =========================================================
// 💾 GUARDAR PERFILES
// =========================================================

function saveProfiles() {

    const saved =
        saveJSON(
            PROFILE_PATH,
            profiles
        );


    return saved;
}


// =========================================================
// 🐘 INICIALIZAR PERFILES DESDE POSTGRESQL O RESPALDO LOCAL

export async function initializeProfiles() {
    profiles.users ||= {};
    if (profileLoadedFromDatabase) {

        return;
    }

    if (isDatabaseReady()) {
        await setStoredJson("profile.json", profiles);

    }
}

// =========================================================
// 👤 OBTENER PERFIL
// =========================================================

export function getProfile(userId) {

    return ensureProfile(userId);
}


// =========================================================
// 🔍 BUSCAR INTERACCIÓN
// =========================================================

export function findInteraction(commandName) {

    const commands =
        interactionsConfig.commands || {};


    const normalized =
        commandName.toLowerCase();


    if (commands[normalized]) {

        return {

            name: normalized,

            config:
                commands[normalized]
        };
    }


    for (
        const [name, config]
        of Object.entries(commands)
    ) {

        const aliases =
            config.aliases || [];


        if (
            aliases
                .map(
                    alias =>
                        alias.toLowerCase()
                )
                .includes(normalized)
        ) {

            return {

                name,

                config
            };
        }
    }


    return null;
}


// =========================================================
// 🔄 RECARGAR INTERACTIONS.JSON
// =========================================================

export function loadInteractions() {

    interactionsConfig =
        loadJSON(
            INTERACTIONS_PATH,
            {
                commands: {},
                settings: {}
            }
        );


    return interactionsConfig;
}


// =========================================================
// ➕ REGISTRAR INTERACCIÓN
// =========================================================

export function registerInteraction(
    userId,
    interactionName,
    targetId,
    options = {}
) {

    const userProfile =
        ensureProfile(userId);


    const targetProfile =
        ensureProfile(targetId);


    userProfile
        .interactions
        .given[interactionName] ??= 0;


    userProfile
        .interactions
        .given[interactionName]++;


    targetProfile
        .interactions
        .received[interactionName] ??= 0;


    targetProfile
        .interactions
        .received[interactionName]++;


    if (options.countGif !== false) {
        userProfile.gifs.sent++;
        targetProfile.gifs.received++;
    }


    saveProfiles();
}

export function recordExternalInteraction(message) {
    if (!message?.guild || !message.author?.bot || message.author.id === message.client?.user?.id) return false;
    if (externalInteractionMessageIds.has(message.id)) return false;
    const embedText = (message.embeds || []).map(embed =>
        [embed.title, embed.description, ...(embed.fields || []).flatMap(field => [field.name, field.value])]
            .filter(Boolean).join(" ")
    ).join(" ");
    const body = [message.content || "", embedText].join(" ").replace(/\s+/g, " ");
    const mentions = [...body.matchAll(/<@!?(\d{17,20})>/g)].map(match => match[1]);
    const uniqueMentions = [...new Set(mentions)].filter(id => {
        const mentionedUser = message.mentions?.users?.get(id) || message.client?.users?.cache?.get(id);
        return !mentionedUser?.bot;
    });
    if (uniqueMentions.length < 2) return false;
    const actions = [
        ["hug", /\b(hug|hugs|hugged|abraza|abrazar|abrazo)\b|abraz[oó]/i],
        ["kiss", /\b(kiss|kisses|kissed|besa|besar|besito)\b|bes[oó]/i],
        ["pat", /\b(pat|pats|patted|headpat|headpats|palmaditas|acaricia|acariciar)\b|acarici[oó]/i],
        ["boop", /\b(boop|boops|booped|boopea)\b|boope[oó]/i],
        ["poke", /\b(poke|pokes|poked|pokea)\b|poke[oó]/i],
        ["cuddle", /\b(cuddle|cuddles|cuddled|acurruca)\b|acurruc[oó] con/i],
        ["meow", /\b(meow|meows|meowed|miau)\b|maull[oó]/i],
        ["wave", /\b(wave|waves|waved|saluda|saludar)\b|salud[oó]/i],
        ["highfive", /\b(high.?five|choca los cinco)\b|choc[oó] los cinco/i],
        ["dance", /\b(dance|dances|danced|baila|bailar)\b|bail[oó]/i],
        ["happy", /\b(happy|happiness|feliz)\b|comparti[oó] su felicidad/i],
        ["bonk", /\b(bonk|bonks|bonked)\b|hizo un bonk/i],
        ["snuggle", /\b(snuggle|snuggles|snuggled)\b|acurruc[oó] junto/i],
        ["blep", /\b(blep|blepped)\b|hizo blep/i],
        ["spin", /\b(spin|spins|spun|gira|girar)\b|dio unas vueltas/i],
        ["sleep", /\b(sleep|sleeps|slept|duerme|dormir)\b|qued[oó] dormid[oa]/i],
        ["nom", /\b(nom|noms|nommed|muerde)\b|mordi[oó]/i]
    ];
    const detected = actions.find(([, pattern]) => pattern.test(body));
    if (!detected) return false;
    const [action] = detected;
    const [actorId, targetId] = uniqueMentions;
    if (actorId === targetId) return false;
    registerInteraction(actorId, action, targetId, { countGif: false });
    externalInteractionMessageIds.add(message.id);
    externalInteractionLog.events ||= [];
    externalInteractionLog.events.push({
        messageId: message.id, guildId: message.guild.id, channelId: message.channel.id,
        sourceBotId: message.author.id, sourceBotName: message.author.username,
        actorId, targetId, action, createdAt: message.createdTimestamp || Date.now()
    });
    if (externalInteractionLog.events.length > 2000) externalInteractionLog.events.splice(0, externalInteractionLog.events.length - 2000);
    saveJSON(EXTERNAL_INTERACTIONS_PATH, externalInteractionLog);
    return true;
}

function interactionCounterFields(actorId, targetId, interactionName, actorName, targetName) {
    const actor = ensureProfile(actorId);
    const target = ensureProfile(targetId);
    const given = Number(actor.interactions?.given?.[interactionName]) || 0;
    const received = Number(target.interactions?.received?.[interactionName]) || 0;
    return [
        { name: "📤 " + actorName + " ha dado", value: "**" + given + "** " + interactionName, inline: true },
        { name: "📥 " + targetName + " ha recibido", value: "**" + received + "** " + interactionName, inline: true }
    ];
}

// XP por servidor: evita que los niveles se mezclen entre comunidades.
let rankupCallback = null;
export function setRankupCallback(callback) { rankupCallback = typeof callback === "function" ? callback : null; }

const xpCooldowns = new Map();
const XP_COOLDOWN_MS = 60_000;
export function xpNeeded(level) { return 100; }
export function setCommunityXpConfig(config) { communityConfigForXp = config && typeof config === "object" ? config : {}; }

function getXpMultiplier(guildId) {
    const settings = communityConfigForXp.xpSettings?.[guildId] || {};
    const expiresAt = Number(settings.multiplierExpiresAt || 0);
    if (expiresAt && Date.now() >= expiresAt) return 1;
    return Math.min(10, Math.max(1, Number(settings.multiplier) || 1));
}

function addXpToProfile(profile, guildId, amount, source) {
    const stats = profile.guildStats[guildId] ||= { xp: 0, level: 0, messages: 0 };
    const oldLevel = Number(stats.level) || 0;
    const gained = Math.max(0, Math.floor(amount * getXpMultiplier(guildId)));
    stats.xp = (Number(stats.xp) || 0) + gained;
    if (source === "message") stats.messages = (Number(stats.messages) || 0) + 1;
    while (stats.xp >= 100) {
        stats.xp -= 100;
        stats.level = (Number(stats.level) || 0) + 1;
    }
    saveProfiles();
    return { gained, oldLevel, level: stats.level, leveledUp: stats.level > oldLevel, levelsGained: stats.level - oldLevel, xp: stats.xp, next: 100 };
}

export function grantMessageXp(message) {
    if (!message.guild || message.author.bot || !message.content?.trim()) return null;
    const key = message.guild.id + ":" + message.author.id;
    const now = Date.now();
    if (now - (xpCooldowns.get(key) || 0) < XP_COOLDOWN_MS) return null;
    xpCooldowns.set(key, now);
    const profile = ensureProfile(message.author.id);
    profile.stats.messages = (Number(profile.stats.messages) || 0) + 1;
    return addXpToProfile(profile, message.guild.id, 12 + Math.floor(Math.random() * 11), "message");
}

export function grantVoiceXp(member) {
    if (!member?.guild || member.user?.bot || !member.voice?.channelId || member.voice.selfMute || member.voice.serverMute || member.voice.selfDeaf || member.voice.serverDeaf) return null;
    const profile = ensureProfile(member.id);
    return addXpToProfile(profile, member.guild.id, 5, "voice");
}

export function setAfkStatus(message, reason = "") {
    if (!message.guild) return false;
    const profile = ensureProfile(message.author.id);
    const stats = profile.guildStats[message.guild.id] ||= { xp: 0, level: 0, messages: 0 };
    stats.afk = { reason: String(reason || "No especificó un motivo").slice(0, 180), since: Date.now(), originalNickname: message.member?.nickname ?? null };
    saveProfiles();
    return true;
}

export function clearAfkStatus(guildId, userId) {
    const profile = ensureProfile(userId);
    const stats = profile.guildStats[guildId];
    if (!stats?.afk) return null;
    const afk = stats.afk;
    delete stats.afk;
    saveProfiles();
    return afk;
}

export function getAfkStatus(guildId, userId) {
    return ensureProfile(userId).guildStats?.[guildId]?.afk || null;
}

export function claimDailyReward(guildId, userId) {
    const profile = ensureProfile(userId);
    const stats = profile.guildStats[guildId] ||= { xp: 0, level: 0, messages: 0 };
    const now = Date.now();
    const last = Number(stats.dailyClaimAt || 0);
    const cooldown = 24 * 60 * 60 * 1000;
    if (now - last < cooldown) return { claimed: false, remaining: cooldown - (now - last) };
    stats.dailyClaimAt = now;
    const result = addXpToProfile(profile, guildId, 50, "daily");
    return { claimed: true, ...result };
}

export function setGuildLevel(guildId, userId, level) {
    const profile = ensureProfile(userId);
    const stats = profile.guildStats[guildId] ||= { xp: 0, level: 0, messages: 0 };
    stats.level = Math.max(0, Math.min(10000, Math.floor(Number(level) || 0)));
    stats.xp = 0;
    saveProfiles();
    return stats.level;
}

export function getGuildLeaderboard(guildId, limit = 10) {
    return Object.entries(profiles.users || {}).map(([userId, profile]) => ({ userId, ...(profile.guildStats?.[guildId] || {}) }))
        .filter(item => Number(item.level) > 0 || Number(item.xp) > 0)
        .sort((a, b) => (Number(b.level) - Number(a.level)) || (Number(b.xp) - Number(a.xp))).slice(0, limit);
}

// PARTE 2/3
// =========================================================


// =========================================================
// 🎞️ OBTENER GIF DE GIPHY
// =========================================================

async function getGif(search, interactionName = "") {
    const token = process.env.GIF_TOKEN || process.env.GIPHY_API_KEY;
    if (!token) {
        console.error("[MOLLY] Falta GIF_TOKEN; revisa la variable de entorno del hosting.");
        return null;
    }

    const actions = {
        hug:      { terms: /\b(hug|hugging|embrace)\b/i, avoid: /\b(kiss|slap|punch|kick)\b/i, queries: ["anime hug", "anime hugging", "anime embrace"] },
        pat:      { terms: /\b(headpat|head pat|patting|pats|pat)\b/i, avoid: /\b(slap|punch|kick|hit)\b/i, queries: ["anime headpat", "anime patting head", "anime pat"] },
        boop:     { terms: /\b(boop|nose boop)\b/i, avoid: /\b(kiss|slap|punch)\b/i, queries: ["anime boop", "anime nose boop"] },
        cuddle:   { terms: /\b(cuddle|cuddling|snuggle)\b/i, avoid: /\b(kiss|slap|punch)\b/i, queries: ["anime cuddle", "anime cuddling"] },
        poke:     { terms: /\b(poke|poking)\b/i, avoid: /\b(kiss|slap|punch|kick)\b/i, queries: ["anime poke", "anime poking"] },
        meow:     { terms: /\b(meow|meowing|cat)\b/i, avoid: /\b(kiss|slap|punch)\b/i, queries: ["anime meow", "anime cat meowing"] },
        wave:     { terms: /\b(wave|waving|hello)\b/i, avoid: /\b(kiss|slap|punch)\b/i, queries: ["anime waving", "anime wave hello"] },
        highfive: { terms: /\b(high.?five|highfive)\b/i, avoid: /\b(slap|punch|kick)\b/i, queries: ["anime high five", "anime highfive"] },
        dance:    { terms: /\b(dance|dancing)\b/i, avoid: /\b(kiss|slap|punch)\b/i, queries: ["anime dance", "anime dancing"] },
        happy:    { terms: /\b(happy|happiness|smile|excited)\b/i, avoid: /\b(sad|crying|angry)\b/i, queries: ["anime happy", "anime smiling"] },
        bonk:     { terms: /\b(bonk|bonking)\b/i, avoid: /\b(kiss|hug|cuddle)\b/i, queries: ["anime bonk", "anime bonking"] },
        snuggle:  { terms: /\b(snuggle|snuggling|cuddle)\b/i, avoid: /\b(kiss|slap|punch)\b/i, queries: ["anime snuggle", "anime snuggling"] },
        blep:     { terms: /\b(blep|tongue out)\b/i, avoid: /\b(kiss|slap|punch)\b/i, queries: ["anime blep", "anime tongue out"] },
        spin:     { terms: /\b(spin|spinning|twirl|twirling)\b/i, avoid: /\b(kiss|slap|punch)\b/i, queries: ["anime spin", "anime twirl"] },
        sleep:    { terms: /\b(sleep|sleeping|nap|napping)\b/i, avoid: /\b(kiss|slap|punch)\b/i, queries: ["anime sleeping", "anime nap"] },
        nom:      { terms: /\b(nom|eating|eat|snack)\b/i, avoid: /\b(kiss|slap|punch)\b/i, queries: ["anime nom", "anime eating"] }
    };

    const action = actions[String(interactionName).toLowerCase()];
    const queries = [...new Set([
        ...(action?.queries || []),
        search,
        `anime ${interactionName} gif`
    ].filter(Boolean))];

    try {
        for (const query of queries) {
            const url = new URL("https://api.giphy.com/v1/gifs/search");
            url.search = new URLSearchParams({
                api_key: token,
                q: query,
                rating: "g",
                limit: "50",
                lang: "en"
            }).toString();

            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 10000);
            let response;
            try {
                response = await fetch(url, {
                    method: "GET",
                    headers: { "User-Agent": "Molly Discord Bot/1.0" },
                    signal: controller.signal
                });
            } finally {
                clearTimeout(timeout);
            }

            if (!response.ok) {
                const error = new Error(`GIPHY respondió ${response.status}`);
                error.status = response.status;
                throw error;
            }

            const data = await response.json();
            const candidates = (data.data || []).map(item => {
                const tags = Array.isArray(item.tags) ? item.tags.join(" ") : "";
                const metadata = `${item.title || ""} ${item.slug || ""} ${tags}`.toLowerCase();
                const matches = action ? action.terms.test(metadata) : false;
                const excluded = action?.avoid?.test(metadata) || false;
                const imageUrl = item.images?.original?.url
                    || item.images?.downsized_large?.url
                    || item.images?.downsized?.url;
                return { imageUrl, metadata, matches, excluded };
            }).filter(item => item.imageUrl && !item.excluded);

            // Priorizar resultados etiquetados con la acción exacta. Si GIPHY no devuelve
            // etiquetas útiles, usar los resultados seguros de la búsqueda específica.
            const matched = candidates.filter(item => item.matches);
            const safeCandidates = matched.length ? matched : candidates;
            if (safeCandidates.length) {
                return safeCandidates[Math.floor(Math.random() * safeCandidates.length)].imageUrl;
            }
        }

        console.warn(`[MOLLY] GIPHY no devolvió un GIF etiquetado para la acción "${interactionName}".`);
        return null;
    } catch (error) {
        console.error("[MOLLY] Error obteniendo GIF de GIPHY:", error.message || error);
        return null;
    }
}

// =========================================================
// 🎯 OBTENER OBJETIVO DEL REPLY
// =========================================================

async function getTargetFromReply(message) {

    if (!message.reference?.messageId) {

        return null;
    }


    try {

        const replied =
            await message.channel.messages.fetch(
                message.reference.messageId
            );


        return replied.author;

    } catch {

        return null;
    }
}


// =========================================================
// 🧹 BORRAR MENSAJE DESPUÉS DE UN TIEMPO
// =========================================================

async function deleteAfter(
    message,
    time
) {

    if (!message) return;

    if (!time || time <= 0) return;


    setTimeout(
        async () => {

            try {

                await message.delete();

            } catch {}
        },
        time
    );
}


// =========================================================
// 📖 COMANDO HELP
// =========================================================

async function help(message) {
    const config = utilityConfig.commands?.help;
    if (!config || !config.enabled) return;
    const sent = await message.reply({ embeds: [buildHelpEmbed("general")], components: helpRows(message.author.id, 0) });
    const deleteTime = config.deleteAfter ?? utilityConfig.settings?.deleteAfter ?? 300000;
    deleteAfter(sent, deleteTime);
    deleteAfter(message, deleteTime);
}

// =========================================================
// 📊 TOTAL DE INTERACCIONES DEL PERFIL
// =========================================================

function getInteractionTotal(data) {
    return Object.values(data || {}).reduce(
        (total, value) => total + Number(value || 0),
        0
    );
}


// =========================================================
// 👤 COMANDO PROFILE
// =========================================================

function isVideoMediaUrl(value) {
    try { return /\.(mp4|webm|mov|m4v)$/i.test(new URL(String(value)).pathname); }
    catch { return false; }
}

function profilePageEmbed(user, data, guildId, page = 0) {
    const social = getSocialProfile(user.id);
    const economy = getGlobalEconomyProfile(user.id) || { coins: 0, items: 0, jobs: 0, mined: 0, fished: 0, gathered: 0, adventures: 0, archery: 0, job: null, dailyClaims: 0, sold: 0 };
    const races = getRaceProfile(user.id);
    const engagement = guildId ? getEngagementProfile(guildId, user.id) : { messages: 0, commands: 0, achievements: [], pets: [] };
    const guildStats = data.guildStats?.[guildId] || { level: 0, xp: 0 };
    const pages = [
        { title: "Resumen", fields: [
            { name: "⭐ Stars", value: String(data.stars), inline: true },
            { name: "💭 Estado", value: social.status || "Disponible", inline: true },
            { name: "🏆 Nivel", value: String(guildStats.level || 0), inline: true },
            { name: "✨ XP", value: String(guildStats.xp || 0), inline: true },
            { name: "👥 Seguidores", value: String(social.followers), inline: true },
            { name: "➡️ Siguiendo", value: String(social.following), inline: true },
            { name: "📝 Biografía", value: social.bio || "Todavía no escribió una biografía.", inline: false }
        ]},
        { title: "Interacciones", fields: [
            { name: "📤 Interacciones dadas", value: String(getInteractionTotal(data.interactions.given)), inline: true },
            { name: "📥 Interacciones recibidas", value: String(getInteractionTotal(data.interactions.received)), inline: true },
            { name: "📤 Detalle", value: Object.entries(data.interactions.given || {}).filter(([,n]) => n > 0).map(([name,n]) => "• **"+name+"**: "+n).join("\n").slice(0,1000) || "Todavía no hay interacciones.", inline: false },
            { name: "📥 Detalle", value: Object.entries(data.interactions.received || {}).filter(([,n]) => n > 0).map(([name,n]) => "• **"+name+"**: "+n).join("\n").slice(0,900) || "Todavía no hay interacciones.", inline: false },
            { name: "🎞️ GIF enviados", value: String(data.gifs.sent), inline: true },
            { name: "🎞️ GIF recibidos", value: String(data.gifs.received), inline: true }
        ]},
        { title: "Actividad", fields: [
            { name: "💬 Mensajes", value: String(data.stats.messages), inline: true },
            { name: "⚙️ Comandos", value: String(data.stats.commands), inline: true },
            { name: "📝 Resúmenes", value: String(data.stats.summaries), inline: true }
        ]},
        { title: "Economía", fields: [
            { name: "🪙 Saldo", value: Number(economy.coins).toLocaleString("es-CO") + " monedas", inline: true },
            { name: "🧬 Raza activa", value: races.activeRace ? (races.activeRace.emoji + " " + races.activeRace.name + " · " + races.activeRace.rarity) : "Sin raza activa", inline: true },
            { name: "✨ Esencia", value: String(races.essence), inline: true },
            { name: "🧬 Espacios de raza", value: String(races.slots.length) + "/3", inline: true },
            { name: "🎒 Objetos", value: String(economy.items), inline: true },
            { name: "🧰 Trabajos completados", value: String(economy.jobs), inline: true },
            { name: "💼 Empleo actual", value: economy.job ? (economy.job.emoji + " " + economy.job.name + " · " + economy.job.shifts + " turnos · combo " + Number(economy.job.combo || 0)) : "Sin empleo activo", inline: false },
            { name: "⛏️ Minería", value: String(economy.mined), inline: true },
            { name: "🎣 Pesca", value: String(economy.fished), inline: true },
            { name: "🏹 Tiro con arco", value: String(economy.archery || 0), inline: true },
            { name: "🌿 Recolección", value: String(economy.gathered), inline: true },
            { name: "🧭 Aventuras", value: String(economy.adventures), inline: true },
            { name: "🎁 Recompensas diarias", value: String(economy.dailyClaims), inline: true },
            { name: "🤝 Ventas", value: String(economy.sold), inline: true }
        ]}
    ];
    pages.push({ title: "Logros y mascotas", fields: [
        { name: "Logros", value: engagement.achievements.map(a => a.emoji + " " + a.label).join(" · ") || "Participá para desbloquear logros.", inline: false },
        { name: "Mascotas", value: engagement.pets.join("  ") || "Todavía no tienes mascotas.", inline: false },
        { name: "Participación", value: "Mensajes: " + engagement.messages + " · Comandos: " + engagement.commands, inline: false }
    ]});
    const index = Math.max(0, Math.min(pages.length - 1, Number(page) || 0));
    const embed = new EmbedBuilder().setTitle("🐾 Perfil de " + user.username + " • " + pages[index].title)
        .setThumbnail(social.avatarUrl || user.displayAvatarURL({ size: 512 }))
        .addFields(pages[index].fields)
        .setColor(parseInt(social.color || "E8A8D8", 16))
        .setFooter({ text: "Molly • Categoría " + (index + 1) + " de " + pages.length });
    if (social.bannerUrl && !isVideoMediaUrl(social.bannerUrl)) embed.setImage(social.bannerUrl);
    return embed;
}
function profileRows(ownerId, targetId, page = 0) {
    const categories = ["Resumen","Interacciones","Actividad","Economía","Logros y mascotas"];
    const options = categories.map((label,index) => ({ label, value: String(index), default: index === page }));
    const select = new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
        .setCustomId("molly_profile_select:"+ownerId+":"+targetId).setPlaceholder("Elegí una categoría del perfil").addOptions(options));
    const nav = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("molly_profile_page:"+ownerId+":"+targetId+":"+(page-1)).setLabel("Anterior").setStyle(ButtonStyle.Secondary).setDisabled(page <= 0),
        new ButtonBuilder().setCustomId("molly_profile_page:"+ownerId+":"+targetId+":"+(page+1)).setLabel("Siguiente").setStyle(ButtonStyle.Primary).setDisabled(page >= 4)
    );
    const actions = new ActionRowBuilder();
    if (ownerId !== targetId) actions.addComponents(
        new ButtonBuilder().setCustomId("molly_social_follow:"+targetId).setLabel(isFollowing(ownerId, targetId) ? "Dejar de seguir" : "Seguir").setStyle(isFollowing(ownerId, targetId) ? ButtonStyle.Secondary : ButtonStyle.Success)
    );
    if (ownerId === targetId) actions.addComponents(
        new ButtonBuilder().setCustomId("molly_social_edit").setLabel("Editar mi perfil").setStyle(ButtonStyle.Primary)
    );
    const publicBaseUrl = String(process.env.PUBLIC_BASE_URL || "").replace(/\/+$/, "");
    if (publicBaseUrl) actions.addComponents(
        new ButtonBuilder().setLabel("Abrir perfil web").setEmoji("🌐").setStyle(ButtonStyle.Link).setURL(publicBaseUrl + "/profile/" + targetId)
    );
    actions.addComponents(
        new ButtonBuilder().setCustomId("molly_profile_exit:"+ownerId).setLabel("Salir").setEmoji("🚪").setStyle(ButtonStyle.Danger)
    );
    const connections = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("molly_social_list:followers:"+targetId).setLabel("Seguidores").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("molly_social_list:following:"+targetId).setLabel("Siguiendo").setStyle(ButtonStyle.Secondary)
    );
    return actions.components.length ? [select, nav, actions, connections] : [select, nav, connections];
}
function profilePagePayload(user, data, guildId, page, ownerId) {
    const bannerUrl = getSocialProfile(user.id).bannerUrl;
    return {
        content: isVideoMediaUrl(bannerUrl) ? "🎬 Banner del perfil:\n" + bannerUrl : "",
        embeds: [profilePageEmbed(user, data, guildId, page)],
        components: profileRows(ownerId, user.id, page)
    };
}

async function profile(message, target) {
    const user = target || message.author;
    const data = ensureProfile(user.id);
    const guildId = message.guild?.id || "";
    const sent = await message.reply(profilePagePayload(user, data, guildId, 0, message.author.id));
    deleteAfter(sent, 300000);
    deleteAfter(message, 300000);
}

// 🐾 MOLLY • MOTOR UNIVERSAL
// PARTE 3/3
// =========================================================


// =========================================================
// 🐾 EJECUTAR INTERACCIÓN
// =========================================================

async function executeInteraction(
    message,
    interactionName,
    config,
    target
) {

    const settings =
        interactionsConfig.settings || {};


    if (!config.enabled) {
        return;
    }


    // =====================================================
    // 🎯 COMPROBAR REPLY
    // =====================================================

    if (
        settings.requireReply !== false &&
        !target
    ) {

        const reply =
            await message.reply(
                "🐾 Debes responder a un mensaje para usar esta interacción."
            );


        deleteAfter(
            reply,
            300000
        );

        return;
    }


    if (!target) {
        return;
    }


    // =====================================================
    // 🚫 EVITAR SELF
    // =====================================================

    if (
        settings.allowSelf === false &&
        target.id === message.author.id
    ) {

        const reply =
            await message.reply(
                "🐾 No puedes usar esta interacción contigo mismo."
            );


        deleteAfter(
            reply,
            300000
        );

        return;
    }


    // =====================================================
    // 🎞️ GIF
    // =====================================================

    const gif =
        await getGif(config.gif?.search || `anime ${interactionName}`, interactionName);


    if (!gif) {

        const reply =
            await message.reply(
                "🐾 No encontré un GIF para esta interacción."
            );


        deleteAfter(
            reply,
            300000
        );

        return;
    }


    // =====================================================
    // 📊 REGISTRAR ESTADÍSTICAS
    // =====================================================

    registerInteraction(
        message.author.id,
        interactionName,
        target.id
    );


    // =====================================================
    // 📝 TEXTO
    // =====================================================

    const actionText = applyInteractionPlaceholders(
        config.texts?.action || "interactuó con",
        message.guild, message.channel, message.author, target
    );


    const buttonText =
        config.texts?.button ||
        "🔄 Devolver";


    // =====================================================
    // 🖼️ EMBED
    // =====================================================

    const embed =
        new EmbedBuilder()

            .setDescription(
                `${config.emoji || "🐾"} **${message.author.username}** ${actionText} **${target.username}**`
            )
            .addFields(...interactionCounterFields(message.author.id, target.id, interactionName, message.author.username, target.username))
            .setImage(gif);


    // =====================================================
    // 🔘 BOTÓN DE RESPUESTA
    // =====================================================

    const button =
        new ButtonBuilder()

            .setCustomId(
                [
                    "molly",
                    "interaction",
                    interactionName,
                    message.author.id,
                    target.id,
                    Date.now()
                ].join("_")
            )

            .setLabel(
                buttonText
            )

            .setStyle(
                ButtonStyle.Secondary
            );


    const row =
        new ActionRowBuilder()
            .addComponents(button);


    // =====================================================
    // 📤 ENVIAR
    // =====================================================

    const sent =
        await message.channel.send({

            embeds: [
                embed
            ],

            components: [
                row
            ]
        });


    // =====================================================
    // 🧹 BORRAR EN 5 MINUTOS
    // =====================================================

    deleteAfter(
        sent,
        300000
    );


    deleteAfter(
        message,
        300000
    );
}


// =========================================================
// ⚙️ EJECUTAR COMANDO
// =========================================================

export async function handleCommand(
    message,
    commandName,
    args = []
) {

    const normalized =
        commandName.toLowerCase();


    // =====================================================
    // 📊 CONTAR COMANDO
    // =====================================================

    const authorProfile =
        ensureProfile(
            message.author.id
        );


    authorProfile.stats.commands++;


    saveProfiles();


    if (normalized === "afk") {
        if (!message.guild) return;
        const reason = args.join(" ").trim();
        const existing = getAfkStatus(message.guild.id, message.author.id);
        if (!existing) setAfkStatus(message, reason);
        else {
            const profile = ensureProfile(message.author.id);
            profile.guildStats[message.guild.id].afk = { ...existing, reason: String(reason || existing.reason || "No especificó un motivo").slice(0, 180) };
            saveProfiles();
        }
        const member = message.member;
        if (member?.manageable) {
            const current = member.nickname || member.user.username;
            if (!/^\[AFK\]\s*/i.test(current)) await member.setNickname("[AFK] " + current.slice(0, 26), "Activó el estado AFK de Molly").catch(() => {});
        }
        const afk = getAfkStatus(message.guild.id, message.author.id);
        const displayName = (member?.displayName || message.author.globalName || message.author.username).replace(/^\[AFK\]\s*/i, "");
        const embed = new EmbedBuilder().setColor(0xB99AE8)
            .setTitle("[AFK] " + displayName)
            .setDescription("**Motivo**\n" + (afk?.reason || "No especificó un motivo"))
            .setThumbnail(message.author.displayAvatarURL({ size: 256 }))
            .setFooter({ text: message.guild.name }).setTimestamp(afk?.since || Date.now());
        await message.reply({ embeds: [embed] });
        return;
    }
    if (normalized === "daily" || normalized === "diario") {
        if (!message.guild) { await message.reply("Este comando solo funciona en un servidor."); return; }
        const result = claimDailyReward(message.guild.id, message.author.id);
        if (!result.claimed) { await message.reply("⏳ Ya reclamaste tu recompensa. Podrás volver a hacerlo <t:" + Math.ceil((Date.now() + result.remaining) / 1000) + ":R>."); return; }
        await message.reply("🎁 Recompensa diaria: **+" + result.gained + " XP**. Tu nivel actual es **" + result.level + "**.");
        if (result.leveledUp && rankupCallback && message.member) await rankupCallback(message.guild, message.member, result);
        return;
    }
    if (normalized === "rank" || normalized === "nivel" || normalized === "xp") {
        if (!message.guild) return;
        const target = message.mentions.users.first() || message.author;
        const data = ensureProfile(target.id).guildStats?.[message.guild.id] || { level: 0, xp: 0 };
        await message.reply({ embeds: [new EmbedBuilder().setColor(0xE8A8D8).setTitle("🏅 Rango de " + target.username).setDescription("Nivel **" + (data.level || 0) + "** · **" + (data.xp || 0) + "/100 XP**")] });
        return;
    }
    if (normalized === "top" || normalized === "leaderboard") {
        if (!message.guild) return;
        const rows = getGuildLeaderboard(message.guild.id, 10);
        await message.reply({ embeds: [new EmbedBuilder().setColor(0xE8A8D8).setTitle("🏆 Clasificación XP").setDescription(rows.length ? rows.map((x,i) => "**" + (i+1) + ".** <@" + x.userId + "> · Nivel **" + x.level + "** (" + x.xp + "/100 XP)").join("\\n") : "Todavía no hay datos de XP.")] });
        return;
    }

    if (normalized === "back" || normalized === "backafk" || normalized === "volver") {
        if (!message.guild) return;
        const afk = clearAfkStatus(message.guild.id, message.author.id);
        if (afk && message.member?.manageable) await message.member.setNickname(afk.originalNickname ?? null, "Regresó de su estado AFK").catch(() => {});
        await message.reply(afk ? "👋 ¡Volviste! Ya no apareces como AFK." : "No estabas marcado como AFK.");
        return;
    }
    if (normalized === "tip" || normalized === "thought" || normalized === "consejo") {
        const tips = [
            "💡 Consejo: usa `m;afk [motivo]` para avisar que no estás disponible y `m;back` al regresar.",
            "💡 Consejo: usa `m;rank` para consultar tu nivel y `m;top` para ver la clasificación.",
            "💡 Consejo: no olvides reclamar tu recompensa diaria con `m;daily`.",
            "💡 Consejo: puedes consultar los comandos disponibles con `m;help`."
        ];
        await message.reply(tips[Math.floor(Math.random()*tips.length)]);
        return;
    }

    if (["fileurl", "upload", "uploadfile", "imageurl", "imagen", "img"].includes(normalized)) {
        let attachment = message.attachments.first() || null;
        if (!attachment && message.reference) {
            try {
                const replied = await message.fetchReference();
                attachment = replied.attachments.first() || null;
            } catch {}
        }
        if (!attachment) {
            await message.reply("📎 Adjuntá cualquier archivo (imagen, GIF, vídeo o documento), o responde a un mensaje con un archivo, y usa `m;fileurl`.");
            return;
        }
        const cooldown = checkImageUrlCooldown(message.author.id);
        if (cooldown) { await message.reply("⏳ Esperá " + cooldown + " segundos antes de guardar otro archivo."); return; }
        try {
            const source = new URL(attachment.url);
            if (!["cdn.discordapp.com", "media.discordapp.net"].includes(source.hostname)) {
                throw new Error("El archivo debe ser un adjunto de Discord.");
            }
            const downloaded = await fetch(source, { signal: AbortSignal.timeout(20000) });
            if (!downloaded.ok) throw new Error("Discord ya no permite descargar ese adjunto. Volvé a adjuntar la imagen.");
            const contentLength = Number(downloaded.headers.get("content-length") || 0);
            if (contentLength > IMAGE_URL_MAX_BYTES) throw new Error("El archivo supera el límite de 20 MB.");
            const contentType = downloaded.headers.get("content-type") || attachment.contentType || "application/octet-stream";
            const buffer = Buffer.from(await downloaded.arrayBuffer());
            if (buffer.length > IMAGE_URL_MAX_BYTES) throw new Error("El archivo supera el límite de 20 MB.");
            const permanentUrl = await uploadFileToDiscord(message.client, buffer, attachment.name || "archivo.bin", contentType);
            await message.reply({ content: "🔗 **Enlace público del archivo:**\n" + permanentUrl + "\n_El archivo queda visible públicamente._" });
        } catch (error) {
            await message.reply("⚠️ No pude guardar el archivo: " + String(error.message || "error desconocido").slice(0, 350));
        }
        return;
    }

    if (["placeholders", "placeholder", "variables"].includes(normalized)) {
        const embed = new EmbedBuilder()
            .setTitle("🧩 Molly • Placeholders")
            .setDescription("You can use these variables in automatic messages and supported text. Molly replaces them when the message is sent.")
            .addFields(
                { name: "{server}", value: "Server name", inline: true },
                { name: "{memberCount}", value: "Member count", inline: true },
                { name: "{channel}", value: "Channel where the message is sent", inline: true },
                { name: "{date}", value: "Current date", inline: true },
                { name: "{time}", value: "Current time", inline: true },
                { name: "{role}", value: "Mención del rol configurado", inline: true },
                { name: "{member}", value: "Mención del miembro", inline: true },
                { name: "{user}", value: "Alias de {member}", inline: true },
                { name: "{username}", value: "Nombre de usuario", inline: true },
                { name: "{userId}", value: "ID del usuario", inline: true },
                { name: "{author}", value: "Autor de una interacción compatible", inline: true },
                { name: "{target}", value: "Mención del usuario objetivo", inline: true },
                { name: "{targetName}", value: "Nombre del usuario objetivo", inline: true }
            )
            .setColor(0xE8A8D8)
            .setFooter({ text: "Molly • Ayuda de configuración" });
        await message.reply({ embeds: [embed] });
        return;
    }

    // =====================================================
    // 📖 HELP
    // =====================================================

    if (
        normalized === "help" ||
        normalized === "ayuda"
    ) {

        await help(message);

        return;
    }


    // =====================================================
    // 👤 PROFILE
    // =====================================================

    if (
        normalized === "profile" ||
        normalized === "perfil"
    ) {

        await profile(
            message,
            message.mentions.users.first() || null
        );

        return;
    }


    // =====================================================

}



// =========================================================
// 🌐 COMANDOS SLASH
// =========================================================
export async function handleSlashCommand(interaction) {
    if (!interaction.isChatInputCommand()) return false;

    const command = interaction.commandName;
    const user = interaction.user;
    const authorProfile = ensureProfile(user.id);
    authorProfile.stats.commands++;
    saveProfiles();

    if (command === "placeholders") {
        const embed = new EmbedBuilder()
            .setTitle("🧩 Molly • Placeholders")
            .setDescription("Variables disponibles en los mensajes y embeds de los sistemas compatibles. No todas las variables se aplican en todos los sistemas.")
            .addFields(
                { name: "Generales", value: "`{server}` · Nombre del servidor\n`{memberCount}` · Cantidad de miembros\n`{channel}` · Canal de publicación\n`{date}` · Fecha actual\n`{time}` · Hora actual", inline: false },
                { name: "Miembros · bienvenida y despedida", value: "`{member}` o `{user}` · Mención del miembro\n`{username}` · Nombre de usuario\n`{userId}` · ID del miembro\n`{avatar}` o `{user.image}` · URL del avatar del miembro (miniatura dinámica)\n`{role}` o `@(rol)` · Mención del rol configurado", inline: false },
                { name: "XP y rangos", value: "`{level}` · Nivel alcanzado\n`{xp}` · XP actual\n`{nextLevel}` · XP restante o referencia al siguiente nivel", inline: false },
                { name: "Tickets · embeds del ticket", value: "`{ticketNumber}` · Número del ticket\n`{ticketType}` · Tipo de solicitud\n`{ticketDescription}` · Descripción enviada por el usuario", inline: false }
            ).setColor(0xE8A8D8).setFooter({ text: "Molly • Usa las variables solo en los sistemas compatibles" });
        await interaction.reply({ embeds: [embed], ephemeral: interaction.context !== 1 });
        return true;
    }
    if (command === "upload-file" || command === "upload-image" || command === "imageurl") {
        const attachment = interaction.options.getAttachment("file");
        if (!attachment) {
            await interaction.reply({ content: "Adjuntá cualquier archivo para obtener su enlace público de Discord.", ephemeral: false });
            return true;
        }
        const cooldown = checkImageUrlCooldown(user.id);
        if (cooldown) { await interaction.reply({ content: "⏳ Esperá " + cooldown + " segundos antes de guardar otro archivo.", ephemeral: false }); return true; }
        await interaction.deferReply({ ephemeral: false });
        try {
            const source = new URL(attachment.url);
            if (!["cdn.discordapp.com", "media.discordapp.net"].includes(source.hostname)) {
                throw new Error("El archivo debe ser un adjunto de Discord.");
            }
            const downloaded = await fetch(source, { signal: AbortSignal.timeout(20000) });
            if (!downloaded.ok) throw new Error("Discord ya no permite descargar ese adjunto. Adjuntá el archivo nuevamente.");
            const contentLength = Number(downloaded.headers.get("content-length") || 0);
            if (contentLength > IMAGE_URL_MAX_BYTES) throw new Error("El archivo supera el límite de 20 MB.");
            const contentType = downloaded.headers.get("content-type") || attachment.contentType || "application/octet-stream";
            const buffer = Buffer.from(await downloaded.arrayBuffer());
            if (buffer.length > IMAGE_URL_MAX_BYTES) throw new Error("El archivo supera el límite de 20 MB.");
            const permanentUrl = await uploadFileToDiscord(interaction.client, buffer, attachment.name || "archivo.bin", contentType);
            await interaction.editReply("🔗 **Enlace público del archivo:**\n" + permanentUrl + "\n_El archivo queda visible públicamente._");
        } catch (error) {
            await interaction.editReply("⚠️ No pude guardar el archivo: " + String(error.message || "error desconocido").slice(0, 350));
        }
        return true;
    }

    if (command === "voice") {
        if (!interaction.guild) { await interaction.reply({ content: "Este comando solo funciona en un servidor.", ephemeral: true }); return true; }
        const action = interaction.options.getSubcommand();
        if (action === "leave") {
            const connection = getVoiceConnection(interaction.guild.id);
            if (!connection) { await interaction.reply({ content: "No estoy conectada a ningún canal de voz.", ephemeral: true }); return true; }
            connection.destroy();
            await interaction.reply({ content: "👋 Molly salió del canal de voz.", ephemeral: true });
            return true;
        }
        const guildMember = await interaction.guild.members.fetch(user.id);
        const memberChannel = guildMember.voice.channel;
        if (!memberChannel) { await interaction.reply({ content: "Primero entra a un canal de voz.", ephemeral: true }); return true; }
        const botMember = await interaction.guild.members.fetchMe();
        const permissions = memberChannel.permissionsFor(botMember);
        if (!permissions?.has(["Connect", "ViewChannel"])) { await interaction.reply({ content: "No tengo permiso para entrar a ese canal.", ephemeral: true }); return true; }
        joinVoiceChannel({ channelId: memberChannel.id, guildId: interaction.guild.id, adapterCreator: interaction.guild.voiceAdapterCreator, selfDeaf: true });
        await interaction.reply({ content: "🔊 Molly se unió a **" + memberChannel.name + "**. Por ahora puedo permanecer conectada; no reproduce audio.", ephemeral: true });
        return true;
    }
    if (command === "invite") {
        const installUrl = "https://discord.com/oauth2/authorize?client_id=" + interaction.client.user.id;
        await interaction.reply({
            content: `**Instalar Molly**
Usá este único enlace y elegí en Discord cómo querés instalar Molly:

${installUrl}

**Añadir a un servidor:** requiere permiso para administrar el servidor y habilita las funciones comunitarias y de administración según los permisos concedidos.

**Añadir a mi cuenta:** autoriza los comandos personales compatibles para usarlos en tus mensajes directos. Esta opción no añade un bot ni crea un rol dentro de un servidor.`,
            ephemeral: interaction.context !== 1
        });
        return true;
    }
    if (command === "leaderboard") {
        if (!interaction.guild) { await interaction.reply({ content: "Este comando solo funciona en servidores.", ephemeral: true }); return true; }
        const rows = getGuildLeaderboard(interaction.guild.id, 10);
        const description = rows.length ? rows.map((item, index) => "**" + (index + 1) + ".** <@" + item.userId + "> — Nivel **" + item.level + "** · " + item.xp + " XP").join("\n") : "Todavía no hay experiencia registrada en este servidor.";
        await interaction.reply({ embeds: [new EmbedBuilder().setTitle("🏆 Molly • Clasificación XP").setDescription(description).setColor(0xE8A8D8)], ephemeral: true });
        return true;
    }
    if (command === "ping") {
        await interaction.reply({ content: `🏓 Pong: ${Math.round(interaction.client.ws.ping)} ms`, ephemeral: interaction.context !== 1 });
        return true;
    }

    if (command === "help") {
        await interaction.reply({ embeds: [buildHelpEmbed("general")], components: helpRows(user.id, 0), ephemeral: interaction.context !== 1 });
        return true;
    }

    if (command === "social") {
        const socialEmbed = new EmbedBuilder()
            .setColor(0xE8A8D8)
            .setTitle("Molly · Social")
            .setDescription([
                "Tu espacio social de Molly reúne tu perfil público, tus conexiones y las interacciones con otras personas.",
                "",
                "**Perfil**",
                "• `/profile` — consultar tu perfil o el de otra persona.",
                "• `/profile-customize` — editar biografía, estado, color, avatar y banner.",
                "",
                "**Interacciones**",
                "Usá comandos como `/hug`, `/wave`, `/pat` o `/highfive` para interactuar con otras personas.",
                "",
                "Las funciones sociales también están disponibles en la web de Molly."
            ].join("\n"))
            .setFooter({text:"Molly · Social"});
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel("Abrir Social en la web").setStyle(ButtonStyle.Link).setURL("https://molly.go.altare.global/social")
        );
        await interaction.reply({embeds:[socialEmbed],components:[row],ephemeral:interaction.context !== 1});
        return true;
    }

    if (command === "profile") {
        const target = interaction.options.getUser("user") || user;
        const data = ensureProfile(target.id);
        await interaction.reply(profilePagePayload(target, data, interaction.guildId || "", 0, user.id));
        return true;
    }

    if (command === "embed") {
        const subcommand = interaction.options.getSubcommand(false) || "create";
        if (subcommand === "create") {
            if (!interaction.guild || !interaction.channel?.isTextBased()) {
                await interaction.reply({ content: "El creador de embeds debe abrirse en un canal de texto de un servidor.", ephemeral: true });
                return true;
            }
            await interaction.deferReply({ ephemeral: true });
            const draft = { title: "", description: "", color: "E8A8D8", author: "", authorIcon: "", thumbnail: "", image: "", footer: "", buttons: [], guildId: interaction.guildId };
            const fields = [
                { key: "title", prompt: "Creador de embeds · Título: escribe el título o limpiar para omitirlo.", max: 256 },
                { key: "description", prompt: "Creador de embeds · Descripción: escribe el contenido o limpiar para omitirlo.", max: 4000 },
                { key: "color", prompt: "Creador de embeds · Color: escribe un hexadecimal de seis caracteres (por ejemplo #E8A8D8) o limpiar para usar el color predeterminado.", max: 7 },
                { key: "author", prompt: "Creador de embeds · Autor: escribe el nombre o limpiar para omitirlo.", max: 256 },
                { key: "authorIcon", prompt: "Creador de embeds · Icono del autor: escribe una URL HTTPS o limpiar para omitirlo.", max: 1000 },
                { key: "thumbnail", prompt: "Creador de embeds · Miniatura: escribe una URL HTTPS o limpiar para omitirla.", max: 1000 },
                { key: "image", prompt: "Creador de embeds · Imagen: escribe una URL HTTPS o limpiar para omitirla.", max: 1000 },
                { key: "footer", prompt: "Creador de embeds · Pie: escribe el texto o limpiar para omitirlo.", max: 2048 },
                { key: "name", prompt: "Creador de embeds · Nombre de la plantilla que se guardará.", max: 80 }
            ];
            for (const field of fields) {
                const value = await collectDashboardText(interaction, field.prompt, field.max);
                if (value === null) return true;
                if (field.key === "color") {
                    const color = String(value || "").replace(/^#/, "");
                    if (color && !/^[0-9a-fA-F]{6}$/.test(color)) {
                        await interaction.followUp({ content: "El color debe ser hexadecimal de seis caracteres. No se guardó el embed.", ephemeral: true });
                        return true;
                    }
                    draft.color = color || "E8A8D8";
                } else if (["authorIcon","thumbnail","image"].includes(field.key)) {
                    if (!value) continue;
                    try { const url = new URL(value); if (url.protocol !== "https:") throw new Error(); draft[field.key] = url.toString(); }
                    catch { await interaction.followUp({ content: "Las imágenes e iconos deben usar URL HTTPS válidas. No se guardó el embed.", ephemeral: true }); return true; }
                } else if (field.key === "name") draft.name = value.trim() || draft.title.slice(0,80) || "Embed de Molly";
                else draft[field.key] = value;
            }
            if (!draft.title && !draft.description && !draft.author && !draft.thumbnail && !draft.image) {
                await interaction.followUp({ content: "El embed necesita un título, descripción, autor, miniatura o imagen. No se guardó.", ephemeral: true });
                return true;
            }
            const destinationRaw = await collectDashboardText(interaction, "Creador de embeds · Canal de publicación: escribe el ID del canal o limpiar para guardar la plantilla sin publicarla todavía.", 20);
            if (destinationRaw === null) return true;
            let destination = null;
            if (destinationRaw) {
                if (!/^\d{17,20}$/.test(destinationRaw)) { await interaction.followUp({ content: "El ID del canal no es válido. No se guardó el embed.", ephemeral: true }); return true; }
                destination = await interaction.guild.channels.fetch(destinationRaw).catch(() => null);
                if (!destination?.isTextBased() || destination.type === 2) { await interaction.followUp({ content: "El canal debe ser un canal de texto de este servidor. No se guardó el embed.", ephemeral: true }); return true; }
            }
            const saved = saveEmbedTemplate(interaction.guildId, draft.name, draft);
            if (!saved) { await interaction.followUp({ content: "No pude guardar la plantilla. Puede que hayas alcanzado el límite de 50 embeds guardados.", ephemeral: true }); return true; }
            if (destination) {
                const published = { ...draft,
                    title: applyInteractionPlaceholders(draft.title, interaction.guild, destination, user, null),
                    description: applyInteractionPlaceholders(draft.description, interaction.guild, destination, user, null),
                    author: applyInteractionPlaceholders(draft.author, interaction.guild, destination, user, null),
                    footer: applyInteractionPlaceholders(draft.footer, interaction.guild, destination, user, null)
                };
                await destination.send({ embeds: [buildDraftEmbed(published)] });
            }
            await interaction.followUp({ content: destination ? "Plantilla **" + saved.name + "** guardada y publicada en <#" + destination.id + ">." : "Plantilla **" + saved.name + "** guardada correctamente en la biblioteca de embeds.", ephemeral: true });
            return true;
        }
        const messageId = interaction.options.getString("message", true).trim();
        if (!/^\d{17,20}$/.test(messageId) || !interaction.channel?.isTextBased()) {
            await interaction.reply({ content: "Pasame el ID de un mensaje válido de este canal.", ephemeral: true });
            return true;
        }
        let targetMessage;
        try { targetMessage = await interaction.channel.messages.fetch(messageId); }
        catch { await interaction.reply({ content: "No encontré ese mensaje en este canal.", ephemeral: true }); return true; }
        if (targetMessage.author.id !== interaction.client.user.id || !targetMessage.embeds.length) {
            await interaction.reply({ content: "Solo puedo editar o borrar embeds publicados por Molly.", ephemeral: true });
            return true;
        }
        if (subcommand === "delete") {
            await targetMessage.delete();
            await interaction.reply({ content: "🗑️ Listo, eliminé el embed.", ephemeral: true });
            return true;
        }
        const title = interaction.options.getString("title");
        const description = interaction.options.getString("description");
        if (title === null && description === null) {
            await interaction.reply({ content: "Indicá un título o una descripción nueva para editar el embed.", ephemeral: true });
            return true;
        }
        const edited = EmbedBuilder.from(targetMessage.embeds[0]);
        if (title !== null) edited.setTitle(title.slice(0, 256));
        if (description !== null) edited.setDescription(description.slice(0, 4096));
        await targetMessage.edit({ embeds: [edited] });
        await interaction.reply({ content: "✏️ Embed actualizado.", ephemeral: true });
        return true;
    }

    if (command === "security") {
        const guild = interaction.guild;
        const embed = new EmbedBuilder().setTitle("🛡️ Molly • Seguridad")
            .setDescription(guild
                ? `Nivel de verificación: **${guild.verificationLevel}**\nFiltro de contenido explícito: **${guild.explicitContentFilter}**\nNivel MFA del servidor: **${guild.mfaLevel}**\nPermiso Gestionar servidor: **${interaction.memberPermissions?.has("ManageGuild") ? "Sí" : "No"}**`
                : "Este comando solo está disponible dentro de un servidor.")
            .setColor(0xE8A8D8);
        await interaction.reply({ embeds: [embed], ephemeral: true });
        return true;
    }

    if (command === "bump") {
        const state = (isDatabaseReady() ? await getStoredJson("community-state.json", null) : null)
            ?? loadJSON("./community-state.json", {});
        const config = (isDatabaseReady() ? await getStoredJson("community-config.json", null) : null)
            ?? loadJSON("./community-config.json", {});
        const last = Number(state.lastBumpAt || 0);
        const wait = Number(config.bump?.reminderMinutes || 120) * 60000;
        const remaining = last ? Math.max(0, last + wait - Date.now()) : null;
        const status = !last ? "Todavía no hay un bump registrado." : remaining > 0
            ? `Último bump: <t:${Math.floor(last / 1000)}:R>\nRecordatorio estimado: <t:${Math.floor((last + wait) / 1000)}:R>`
            : `Último bump: <t:${Math.floor(last / 1000)}:R>\nYa debería estar disponible el siguiente bump.`;
        await interaction.reply({ embeds: [new EmbedBuilder().setTitle("🔔 Molly • Bump").setDescription(status).setColor(0xE8A8D8)], ephemeral: true });
        return true;
    }



    return false;
}

// =========================================================
// 🔘 MANEJAR BOTONES
// =========================================================

export async function handleEmbedModalSubmit(interaction) {
    if (!interaction.isModalSubmit() || !interaction.customId.startsWith("molly_embed_modal:")) return false;
    const [, ownerId, field] = interaction.customId.split(":");
    if (interaction.user.id !== ownerId) { await interaction.reply({ content: "Este creador no es tuyo.", ephemeral: true }); return true; }
    const draft = embedDrafts.get(ownerId);
    if (!draft) { await interaction.reply({ content: "La sesión venció. Abrí /embed create otra vez.", ephemeral: true }); return true; }
    if (field === "save") {
        const name = interaction.fields.getTextInputValue("name").trim();
        if (!draft.title && !draft.description && !draft.image && !draft.thumbnail && !draft.author) {
            await interaction.reply({ content: "Agregá contenido al embed antes de guardar la plantilla.", ephemeral: true });
            return true;
        }
        const saved = saveEmbedTemplate(interaction.guildId, name, draft);
        if (!saved) {
            await interaction.reply({ content: "No pude guardar la plantilla. Puede que ya hayas alcanzado el límite de 50 embeds guardados.", ephemeral: true });
            return true;
        }
        await interaction.update({ content: "Plantilla **" + saved.name + "** guardada. Puedes vincularla desde el selector del evento en /dashboard → Comunidad.", embeds: [buildDraftEmbed(draft)], components: embedBuilderRows(ownerId, draft.selectedField) });
        return true;
    }
    if (field === "linkbutton") {
        const label = interaction.fields.getTextInputValue("label").trim();
        const url = interaction.fields.getTextInputValue("url").trim();
        try {
            const parsed = new URL(url);
            if (parsed.protocol !== "https:" || draft.buttons.length >= 5) throw new Error();
            draft.buttons.push({ label: label.slice(0, 80), url: parsed.toString(), action: "url" });
        } catch {
            await interaction.reply({ content: "El enlace debe ser HTTPS y podés agregar hasta cinco botones.", ephemeral: true });
            return true;
        }
    } else {
        const value = interaction.fields.getTextInputValue("value").trim();
        if (field === "title") draft.title = value;
        else if (field === "description") draft.description = value;
        else if (field === "footer") draft.footer = value;
        else if (field === "author") draft.author = value;
        else if (field === "color") {
            if (!/^#?[0-9a-fA-F]{6}$/.test(value)) { await interaction.reply({ content: "Usá un color hexadecimal de seis caracteres.", ephemeral: true }); return true; }
            draft.color = value.replace(/^#/, "");
        } else if (["image","thumbnail","authorIcon"].includes(field)) {
            if (value) {
                try { const parsed = new URL(value); if (parsed.protocol !== "https:") throw new Error(); draft[field] = parsed.toString(); }
                catch { await interaction.reply({ content: "Las imágenes y sus iconos deben usar una URL HTTPS válida.", ephemeral: true }); return true; }
            } else draft[field] = "";
        }
    }
    await interaction.update({ content: "Creador de embeds de Molly · Vista previa actualizada. Puedes seguir editando, guardar la plantilla o publicar.", embeds: [buildDraftEmbed(draft)], components: embedBuilderRows(ownerId, draft.selectedField) });
    return true;
}

export async function handleButton(
    interaction
) {

    if (interaction.isButton() && interaction.customId.startsWith("molly_profile_exit:")) {
        const ownerId = interaction.customId.split(":")[1];
        if (interaction.user.id !== ownerId) {
            await interaction.reply({ content: "Solo quien abrió este perfil puede cerrarlo.", ephemeral: true });
            return;
        }
        await interaction.deferUpdate();
        try {
            await interaction.message.delete();
        } catch (error) {
            console.error("[MOLLY] No se pudo eliminar el mensaje del perfil:", error);
            await interaction.editReply({ content: "🚪 Perfil cerrado.", embeds: [], components: [] }).catch(() => {});
        }
        return;
    }

    if ((interaction.isButton() && interaction.customId.startsWith("molly_profile_page:")) ||
        (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_profile_select:"))) {
        const isSelect = interaction.isStringSelectMenu();
        const parts = interaction.customId.split(":");
        const ownerId = parts[1], targetId = parts[2];
        if (interaction.user.id !== ownerId) {
            await interaction.reply({ content: "Este perfil lo abrió otra persona. Ejecutá /profile para abrir el tuyo.", ephemeral: true });
            return;
        }
        const page = isSelect ? Number(interaction.values[0]) : Number(parts[3]);
        const safePage = Math.max(0, Math.min(5, Number.isFinite(page) ? page : 0));
        const target = await interaction.client.users.fetch(targetId).catch(() => null);
        if (!target) { await interaction.reply({ content: "No pude recuperar ese usuario.", ephemeral: true }); return; }
        const data = ensureProfile(targetId);
        await interaction.update(profilePagePayload(target, data, interaction.guildId || "", safePage, ownerId));
        return;
    }

    if (interaction.isButton() && interaction.customId.startsWith("molly_help_exit:")) {
        const ownerId = interaction.customId.split(":")[1];
        if (interaction.user.id !== ownerId) { await interaction.reply({ content: "Esta guía la abrió otra persona.", ephemeral: true }); return; }
        await interaction.deferUpdate();
        await interaction.message.delete().catch(() => interaction.editReply({ content: "Guía cerrada.", embeds: [], components: [] }).catch(() => {}));
        return;
    }

    if ((interaction.isButton() && interaction.customId.startsWith("molly_help_page:")) ||
        (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_help_select:"))) {
        const isSelect = interaction.isStringSelectMenu();
        const parts = interaction.customId.split(":");
        const ownerId = parts[1];
        if (interaction.user.id !== ownerId) {
            await interaction.reply({ content: "Esta guía la abrió otra persona. Ejecutá /help para abrir la tuya.", ephemeral: true });
            return;
        }
        const page = isSelect ? Number(interaction.values[0]) : Number(parts[2]);
        const safePage = Math.max(0, Math.min(HELP_PAGES.length - 1, Number.isFinite(page) ? page : 0));
        await interaction.update({ embeds: [buildHelpEmbed(safePage)], components: helpRows(ownerId, safePage) });
        return;
    }

    if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_embed_field:")) {
        const ownerId = interaction.customId.split(":")[1];
        if (interaction.user.id !== ownerId) { await interaction.reply({ content: "Este creador no es tuyo.", ephemeral: true }); return true; }
        const draft = embedDrafts.get(ownerId);
        if (!draft) { await interaction.reply({ content: "La sesión venció. Abrí /embed create otra vez.", ephemeral: true }); return true; }
        const allowed = ["title","description","color","author","authorIcon","thumbnail","image","footer"];
        if (!allowed.includes(interaction.values[0])) { await interaction.reply({ content: "Ese campo no está disponible.", ephemeral: true }); return true; }
        draft.selectedField = interaction.values[0];
        await interaction.update({ embeds: [buildDraftEmbed(draft)], components: embedBuilderRows(ownerId, draft.selectedField) });
        return true;
    }
    if (interaction.isButton() && interaction.customId.startsWith("molly_embed:")) {
        const [, ownerId, action] = interaction.customId.split(":");
        if (interaction.user.id !== ownerId) { await interaction.reply({ content: "Este creador no es tuyo.", ephemeral: true }); return true; }
        const draft = embedDrafts.get(ownerId);
        if (!draft) { await interaction.reply({ content: "La sesión venció. Abrí /embed create otra vez.", ephemeral: true }); return true; }
        if (action === "edit") { await interaction.showModal(makeEmbedModal(ownerId, draft.selectedField || "title")); return true; }
        if (action === "linkbutton" || action === "save") { await interaction.showModal(makeEmbedModal(ownerId, action)); return true; }
        if (action === "preview") { await interaction.reply({ embeds: [buildDraftEmbed(draft)], ephemeral: true }); return true; }
        if (action === "publish") {
            if (!draft.title && !draft.description && !draft.author && !draft.image && !draft.thumbnail) { await interaction.reply({ content: "Agregá contenido al embed antes de publicar.", ephemeral: true }); return true; }
            const components = [];
            for (let index = 0; index < draft.buttons.length; index += 5) {
                components.push(new ActionRowBuilder().addComponents(...draft.buttons.slice(index, index + 5).map(item => new ButtonBuilder().setLabel(item.label).setStyle(ButtonStyle.Link).setURL(item.url))));
            }
            const publishedDraft = {
                ...draft,
                title: applyInteractionPlaceholders(draft.title, interaction.guild, interaction.channel, interaction.user, null),
                description: applyInteractionPlaceholders(draft.description, interaction.guild, interaction.channel, interaction.user, null),
                author: applyInteractionPlaceholders(draft.author, interaction.guild, interaction.channel, interaction.user, null),
                footer: applyInteractionPlaceholders(draft.footer, interaction.guild, interaction.channel, interaction.user, null)
            };
            await interaction.channel.send({ embeds: [buildDraftEmbed(publishedDraft)], components });
            embedDrafts.delete(ownerId);
            await interaction.update({ content: "Embed publicado correctamente.", embeds: [], components: [] });
            return true;
        }
    }

    return false;

}


// =========================================================
// ☁️ GUARDADO AUTOMÁTICO
// =========================================================

const saveInterval =
    Number(
        process.env.SAVE_INTERVAL
    ) || 30000;


const autoSaveInterval = setInterval(async () => {
    try {
        await flushLogicStorage();
    } catch (error) {
        console.error("[MOLLY][DB] Error vaciando escrituras pendientes de perfiles:", error.message);
    }
}, saveInterval);


export function stopLogicBackgroundTasks() { clearInterval(autoSaveInterval); }

// =========================================================
// 📤 EXPORTACIONES
// =========================================================

export {
    saveProfiles
};
