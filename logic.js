// ─────────────────────────────────────────────────────────────
// MÓDULO · Núcleo de comandos, perfiles, AFK y creador de embeds.
// ─────────────────────────────────────────────────────────────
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
    PermissionFlagsBits,
    Routes
} from "discord.js";

import fs from "fs";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";

import {
    saveEmbedTemplate, getSavedEmbeds, getPublishedEmbed, getPublishedEmbeds,
    getPublishedEmbedMigration, savePublishedEmbed, savePublishedEmbedsBatch,
    removePublishedEmbed, flushEmbedStorage
} from "./embedStorage.js";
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
const embedHistoryImportJobs = new Map();
const afkEmbedDrafts = new Map();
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

function listCloseRow(ownerId){
 return new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("molly_list_close:"+ownerId).setLabel("Cerrar").setStyle(ButtonStyle.Secondary)
 );
}
const HELP_PAGES = [
 {title:"Primeros pasos",description:"**/help** — Abre esta guía interactiva. Cambia de sección con el menú o con las flechas.\n**/dashboard** — Abre el panel principal privado. Conserva las categorías actuales: Comunidad, Seguridad, Roles, Experiencia, Tickets, Economía, Servidor y Herramientas.\n**Comandos agrupadores** — Entradas como **/community panel**, **/mod panel**, **/tickets**, **/apply**, **/tools**, **/experience** y **/server** abren la categoría o el subpanel correspondiente del dashboard. Desde allí se continúa con menús, botones y selectores.\n**/invite** — Comparte el enlace de instalación y la opción personal para usar interacciones compatibles en servidores donde Molly no está invitada.\n**/ping** — Consulta la latencia de Discord.\n\n**Instalación y contexto:** las herramientas de administración necesitan que Molly esté instalada en el servidor. Las interacciones sociales y TTS admiten sus contextos personales compatibles. Los permisos de Discord y la jerarquía de roles siguen aplicándose aunque un comando aparezca en el menú."},
 {title:"Configuración del servidor",description:"Elige primero el servidor correcto y abre **/dashboard**. Las categorías y su organización se mantienen; los comandos agrupadores son accesos directos a esas mismas secciones.\n\n**Comunidad:** **/community panel**, **/alliances**, **/invites panel** y **/giveaway panel**.\n**Seguridad:** **/security**, **/automod**, **/verification panel** y **/mod panel**.\n**Roles:** **/roles setup** y **/interactionrole**.\n**Experiencia:** **/experience** o **/rankup panel**.\n**Tickets y formularios:** **/tickets** y **/apply**.\n**Herramientas:** **/tools**, **/embed**, **/autoreact panel**, **/counter panel** y **/counting panel**.\n**Servidor y economía:** **/server** y **/economy-dashboard**.\n\nLos accesos agrupadores abren el dashboard; las acciones concretas siguen disponibles cuando eliges un subcomando de ejecución. Los selectores visuales se usan siempre que Discord los admite."},
 {title:"Comunidad y eventos",description:"**/community panel** — Abre Comunidad en el dashboard para gestionar bienvenida, despedida, boosts, alianzas, invitaciones, formularios y sorteos.\n**/setwelcome** — Abre directamente la configuración de bienvenida. **/setbye** abre la configuración de despedida y **/setboost** los avisos y el rol de boost.\n**/community test** — Envía una prueba de bienvenida, despedida, boost, bienvenida privada o registros. La prueba no sustituye la configuración real.\n**/alliances** — Abre la sección de alianzas dentro del dashboard.\n**/invites panel** o **/invites configure** — Abren el panel visual para elegir el canal, editar mensajes y activar el seguimiento. **/invites status** consulta las estadísticas.\n**/giveaway panel** — Abre el panel de sorteos. **/giveaway start** y **/giveaway end** siguen disponibles para crear o finalizar uno directamente.\n**/register** — Añade el servidor al directorio Molly Servers. **/bump** renueva su visibilidad.\n**/anonymous message** y **/suggestion idea** — Publican mensajes anónimos o envían ideas privadas, según la configuración.\n\nLos avisos de bienvenida, despedida, boosts y registros se administran desde la categoría Comunidad del dashboard."},
 {title:"Roles y asignaciones",description:"**/configure roles** — Abre la sección interactiva completa de roles. Incluye rol por etiqueta del servidor, roles por actividad, roles por reacción, asignaciones en lote, autorroles y roles permanentes.\n**Roles por reacción** — Vincula un canal, un mensaje, un emoji y un rol; los miembros podrán obtenerlo mediante la reacción configurada.\n**Roles por actividad** — Define umbrales y roles que se otorgan o retiran al alcanzar la actividad configurada.\n**Autoroles** — Selecciona roles que Molly asigna automáticamente al entrar un miembro.\n**Roles permanentes** — Guarda roles seleccionados cuando un miembro sale y los restaura cuando vuelve.\n\nPara operaciones rápidas con prefijo usa **m;roles add @rol [@usuario]** o **m;roles remove @rol1 @rol2 [@usuario]**. Si omites el usuario, la acción se aplica a los miembros que Molly pueda gestionar.\n\nMolly respeta los roles administrados, el rol más alto del bot y tu propia jerarquía. La verificación CAPTCHA tiene su configuración de roles separada en **/verification setup**."},
 {title:"Experiencia y niveles",description:"**/experience** — Abre la categoría Experiencia del dashboard.\n**/rankup panel** — Abre el panel visual de niveles, canal de anuncios y recompensas.\n**/rank** — Consulta tu nivel y XP en el servidor actual. Puedes indicar **user** para revisar a otra persona.\n**/leaderboard** — Muestra la clasificación de experiencia del servidor.\n**/rankup status** — Consulta si la obtención de XP está activa. **/rankup enable** y **/rankup disable** cambian su estado sin borrar niveles, XP ni recompensas.\n\nLos niveles y XP son independientes por servidor y usuario. Los anuncios, recompensas y multiplicadores se administran desde el panel de Experiencia."},
 {title:"Moderación y protección",description:"**/security** o **/automod** — Abren la categoría Seguridad del dashboard.\n**/mod panel** — Abre el centro visual de moderación, expedientes y registros.\n**/mod warn**, **/mod warnings**, **/mod clear-warnings**, **/mod timeout**, **/mod untimeout**, **/mod kick**, **/mod ban** y **/mod unban** — Ejecutan acciones concretas sobre miembros.\n**/mod purge** y **/mod purgeall** — Limpian mensajes según la opción seleccionada y los permisos disponibles.\n**/mod slowmode**, **/mod lock**, **/mod unlock**, **/mod nick** y **/mod reset-nick** — Administran canales y apodos.\n**/mod modlog** y **/mod case** — Configuran registros y consultan expedientes.\n**/verification panel** — Abre el panel visual de CAPTCHA, canal y roles de entrada; **/verification setup**, **/verification disable** y **/verification status** siguen disponibles como acciones concretas.\n\nLa protección automática, Honeypot y las opciones anti-raid se administran desde Seguridad. Las acciones requieren permisos específicos, jerarquía adecuada y acceso a los canales."},
 {title:"Embeds y herramientas",description:"**/tools** — Abre la categoría Herramientas del dashboard.\n**/embed** — Abre un panel privado sin opciones de canal ni ID. El menú permite crear un embed, editar una publicación existente o eliminarla escribiendo su ID; también reúne los campos, botones de enlace y plantillas.\n**/autoreact panel** — Abre las reglas visuales de autorreacción. **/autoreact add**, **/autoreact remove** y **/autoreact list** siguen disponibles para gestionar reglas concretas.\n**/counter panel** y **/counting panel** — Abren los paneles visuales de contadores y del juego de conteo. Las acciones directas **/counter create/edit/label/list/delete** y **/counting configure/status** siguen disponibles.\n**/afk-embed** — Abre tu editor personal del embed AFK.\n**m;placeholders** — Consulta las variables de los mensajes y embeds compatibles.\n**/server-info** — Muestra información general y estadísticas del servidor.\n\nMolly necesita permisos para ver el canal, enviar mensajes e insertar enlaces. Para editar un mensaje, también debe poder gestionarlo."},
 {title:"Tickets y formularios",description:"**/tickets** — Abre el editor visual de soporte. Desde allí eliges canal del panel, categoría, registros, roles de soporte, formato de nombres, embeds y tipos de ticket; también puedes publicar o actualizar el panel.\n**/apply** — Abre el gestor de formularios dentro de Comunidad. Selecciona un formulario y usa los botones para crearlo, editar preguntas, configurar, publicar, revisar respuestas o eliminarlo tras confirmar.\n\nCada formulario tiene sus propias preguntas, canales y modalidad. El servidor puede mantener varios formularios; al eliminar uno, Molly retira su panel y deja de aceptar respuestas.\n\nLos controles requieren permisos de administración o permisos de staff admitidos por el módulo. Si Molly no puede abrir un canal privado, revisa Ver canal, Administrar canales y los permisos específicos del rol de soporte."},
 {title:"Economía y actividades",description:"La economía es global por usuario: tu saldo, inventario, empleo, artículos y enfriamientos te acompañan entre servidores.\n\n**Con prefijo:** **m;balance**, **m;inventory**, **m;daily**, **m;shop**, **m;buy [id]** y **m;sell** — Consulta tu cartera, administra artículos y reclama recompensas.\n**Actividades:** **m;mine**, **m;fish**, **m;gather** y **m;archery** — Reúne recursos y recompensas.\n**Progreso:** **m;work**, **m;craft**, **m;missions**, **m;collection**, **m;use**, **m;upgrade** y **m;boost** — Gestiona empleos, recetas, misiones, colecciones, objetos y mejoras.\n\nEl prefijo por defecto es **m;**. Los objetos usan identificadores para comprar, vender o utilizar el elemento correcto. El catálogo y sus precios pueden cambiar según la configuración vigente."},
 {title:"Social, perfiles y juegos",description:"**/profile** — Consulta tu perfil o el de otra persona, con estadísticas compatibles.\n**/social** — Abre el acceso a Molly Social. Desde la web puedes personalizar biografía, estado, color y elementos visuales del perfil.\n**Interacciones** — Los comandos individuales como **/hug**, **/kiss**, **/pat**, **/cuddle**, **/wave**, **/dance** y **/highfive** envían una acción animada a otra persona cuando el contexto lo permite.\n**Acciones personales** — **/cry**, **/sleep**, **/happy** y **/confused** expresan un estado sin destinatario.\n**/race** — Permite descubrir, consultar, coleccionar y equipar razas.\n**/interactions** — Consulta las estadísticas de acciones enviadas y recibidas.\n**/wedding proponer**, **/wedding aceptar**, **/wedding rechazar** y **/wedding estado** — Gestionan propuestas y el estado de pareja.\n**/roll** — Lanza un dado con la cantidad de caras indicada.\n\nLas interacciones personales son los comandos Slash globales de Molly; algunas acciones requieren una instalación o contexto de Discord compatible. Las estadísticas sociales se reflejan en los perfiles."},
 {title:"Voz, TTS y prefijo",description:"**/voice join** — Conecta a Molly al canal de voz en el que estás, si cuenta con permisos para entrar.\n**/voice leave** — Desconecta a Molly del canal de voz.\n**/tts enable** y **/tts disable** — Activan o pausan tu lector personal.\n**/tts language** — Elige el idioma de lectura.\n**/tts voice** — Selecciona la voz disponible para tu configuración.\n**/tts status** — Consulta tus preferencias.\n**/tts test** — Envía una prueba de voz.\n**/tts info** — Muestra la guía del lector.\n**/prefix** — Consulta o cambia el prefijo de texto del servidor, si tienes permiso. Por defecto se utiliza **m;**.\n\n**Comandos con prefijo:** **m;help**, **m;profile**, **m;placeholders**, **m;afk [reason]**, **m;back**, **m;roles add**, **m;roles remove** y **m;tts**. Las acciones sociales con prefijo pueden responder al mensaje de otra persona; los nombres se escriben en inglés.\n\nSi un comando no aparece, comprueba que Molly esté instalada, que estés en el contexto correcto y que el servidor no lo haya desactivado."}
];
function buildHelpEmbed(page = 0) {
 const index=Math.max(0,Math.min(HELP_PAGES.length-1,Number(page)||0));
 const current=HELP_PAGES[index];
 return new EmbedBuilder().setTitle("Molly · "+current.title).setDescription("Una guía de Molly para descubrir las herramientas, configuraciones y atajos disponibles.\n\n"+current.description).setColor(0xE8A8D8).setFooter({text:"Molly · Guía de comandos • Página "+(index+1)+" de "+HELP_PAGES.length});
}
function helpRows(userId,page=0) {
 const current=Math.max(0,Math.min(HELP_PAGES.length-1,Number(page)||0));
 const select=new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("molly_help_select:"+userId).setPlaceholder("Elige una constelación de la guía").addOptions(HELP_PAGES.map((item,index)=>({label:item.title,value:String(index),default:index===current}))));
 const navigation=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("molly_help_page:"+userId+":"+(current-1)).setEmoji("⬅️").setStyle(ButtonStyle.Secondary).setDisabled(current===0),
  new ButtonBuilder().setCustomId("molly_help_exit:"+userId).setLabel("Cerrar").setEmoji("✖️").setStyle(ButtonStyle.Danger),
  new ButtonBuilder().setCustomId("molly_help_page:"+userId+":"+(current+1)).setEmoji("➡️").setStyle(ButtonStyle.Primary).setDisabled(current===HELP_PAGES.length-1)
 );
 return [select,navigation];
}
function buildDraftEmbed(draft) {
    const rawColor = String(draft.color || "E8A8D8").replace(/^#/, "");
    const color = /^[0-9a-f]{6}$/i.test(rawColor) ? Number.parseInt(rawColor, 16) : 0xE8A8D8;
    const embed = new EmbedBuilder().setColor(color);
    if (draft.author) embed.setAuthor({
        name: String(draft.author).slice(0, 256),
        ...(draft.authorIcon ? { iconURL: draft.authorIcon } : {}),
        ...(draft.authorUrl ? { url: draft.authorUrl } : {})
    });
    if (draft.title) embed.setTitle(String(draft.title).slice(0, 256));
    if (draft.description) embed.setDescription(String(draft.description).slice(0, 4096));
    if (Array.isArray(draft.fields) && draft.fields.length) {
        embed.addFields(draft.fields.slice(0, 25).map(field => ({
            name: String(field.name || "Campo").slice(0, 256),
            value: String(field.value || " ").slice(0, 1024),
            ...(field.inline === true ? { inline: true } : {})
        })));
    }
    if (draft.thumbnail) embed.setThumbnail(draft.thumbnail);
    if (draft.image) embed.setImage(draft.image);
    if (draft.footer) embed.setFooter({
        text: String(draft.footer).slice(0, 2048),
        ...(draft.footerIcon ? { iconURL: draft.footerIcon } : {})
    });
    if (draft.timestamp && Number.isFinite(Date.parse(draft.timestamp))) embed.setTimestamp(new Date(draft.timestamp));
    if (draft.url) embed.setURL(String(draft.url).slice(0, 1000));
    const hasEmbedContent = Boolean(
        draft.title || draft.description || draft.author || draft.authorIcon || draft.authorUrl ||
        draft.image || draft.thumbnail || draft.footer || draft.footerIcon || draft.fields?.length || draft.timestamp
    );
    if (!hasEmbedContent) {
        embed.setDescription("Selecciona un campo en el menú para comenzar.");
    }
    return embed;
}
function publishedEmbedComponents(draft) {
    const rows = [];
    const linkButtons = (Array.isArray(draft.buttons) ? draft.buttons : [])
        .filter(item => item?.label && item?.url)
        .slice(0, 20);
    for (let index = 0; index < linkButtons.length; index += 5) {
        rows.push(new ActionRowBuilder().addComponents(
            ...linkButtons.slice(index, index + 5).map(item =>
                new ButtonBuilder().setLabel(String(item.label).slice(0, 80)).setStyle(ButtonStyle.Link).setURL(item.url)
            )
        ));
    }
    return rows;
}

function embedDraftFromPublishedMessage(targetMessage, guildId) {
    const originalEmbed = targetMessage.embeds?.[0];
    const source = typeof originalEmbed?.toJSON === "function"
        ? originalEmbed.toJSON()
        : originalEmbed;
    if (!source || typeof source !== "object") {
        throw new Error("El mensaje no contiene un embed que se pueda editar.");
    }
    const rawColor = Number(source.color);
    const color = Number.isFinite(rawColor) ? rawColor.toString(16).padStart(6, "0").toUpperCase() : "E8A8D8";
    const buttons = (targetMessage.components || []).flatMap(row => row.components || [])
        .filter(component => Number(component.style) === ButtonStyle.Link && component.url)
        .map(component => ({ label: component.label || "Abrir enlace", url: component.url, action: "url" }))
        .slice(0, 20);
    return {
        title: source.title || "",
        description: source.description || "",
        url: source.url || "",
        color,
        author: source.author?.name || "",
        authorIcon: source.author?.icon_url || "",
        authorUrl: source.author?.url || "",
        thumbnail: source.thumbnail?.url || "",
        image: source.image?.url || "",
        footer: source.footer?.text || "",
        footerIcon: source.footer?.icon_url || "",
        fields: Array.isArray(source.fields) ? source.fields.map(field => ({ name: field.name, value: field.value, inline: field.inline === true })) : [],
        timestamp: source.timestamp || null,
        buttons,
        guildId: String(guildId),
        targetChannelId: targetMessage.channelId,
        mode: "edit",
        editMessageId: String(targetMessage.id),
        editChannelId: String(targetMessage.channelId),
        selectedField: "title"
    };
}

/**
 * One-time historical import for publications created before the title catalogue.
 * Message history is read in Discord pages of 100, then all discovered entries
 * are written to saved-embeds.json together in a single storage snapshot.
 */
function getHistoricalEmbedExclusionReason(message) {
    const textParts = [String(message?.content || "")];
    for (const rawEmbed of Array.isArray(message?.embeds) ? message.embeds : []) {
        const embed = typeof rawEmbed?.toJSON === "function" ? rawEmbed.toJSON() : rawEmbed;
        if (!embed || typeof embed !== "object") continue;
        textParts.push(
            embed.title,
            embed.description,
            embed.author?.name,
            embed.footer?.text,
            ...(Array.isArray(embed.fields) ? embed.fields.flatMap(field => [field?.name, field?.value]) : [])
        );
    }
    const searchable = textParts.filter(Boolean).join("\n").normalize("NFKC").toLowerCase();

    const rules = [
        ["bump", /\b(?:bump(?:ed|ing|s)?|disboard)\b|\b(?:subir|sube|subido|promocionar|promociona|promocionado)\s+(?:el\s+)?(?:servidor|server)\b|\b(?:recordatorio|reminder)\s+(?:de\s+)?(?:bump|subir)\b/i],
        ["afk", /\bafk\b|away\s+from\s+keyboard|\b(?:ausente|ausencia)\b|\bse\s+ausent[oó]\b|\best[aá]\s+ausente\b/i],
        ["welcome", /\bwelcome\b|\bwelcoming\b|\bbienvenid[oa]s?\b|\bse\s+ha\s+unido\b|\bha\s+entrado\s+al\s+servidor\b|\bnew\s+member\b|\bmember\s+joined\b|\bjoined\s+the\s+server\b|ようこそ|欢迎/i],
        ["farewell", /\bgoodbye\b|\bfarewell\b|\bdespedid[oa]s?\b|\bhasta\s+pronto\b|\bse\s+ha\s+marchado\b|\bdej[oó]\s+el\s+servidor\b|\bleft\s+the\s+server\b|\bmember\s+left\b/i],
        ["boost", /\bboost(?:ed|ing|s)?\b|\bnitro\b|\bimpulso(?:s)?\b|\bmejor[oó]\s+el\s+servidor\b|\bserver\s+boost\b/i],
        ["invite", /\bjoined\s+using\s+(?:an?\s+)?invite\b|\binvitad[oa]\s+por\b|\binvit[oó]\s+a\b|\binvitaci[oó]n\s+(?:utilizada|usada|de\s+entrada)\b|\binviter\b/i],
        ["moderation", /\bmoderation\s+(?:log|case)\b|\bregistro\s+de\s+moderaci[oó]n\b|\bcaso\s+#?\d+\b|\b(?:advertencia|amonestaci[oó]n|baneado|expulsad[oa]|timeout\s+aplicado|member\s+banned|member\s+kicked|user\s+warned)\b/i],
        ["ticket", /\b(?:ticket\s+(?:opened|closed|created|resolved)|(?:ticket|canal\s+de\s+soporte)\s+(?:abierto|cerrado|creado|resuelto))\b/i],
        ["verification", /\b(?:captcha|verification\s+(?:required|complete|completed)|verificaci[oó]n\s+(?:requerida|completada)|verify\s+yourself)\b/i],
        ["giveaway", /\b(?:giveaway|sorteo|ganador(?:es)?\s+del\s+sorteo|giveaway\s+winner)\b/i]
    ];
    for (const [reason, pattern] of rules) {
        if (pattern.test(searchable)) return reason;
    }
    return null;
}

async function backfillPublishedEmbedHistory(guild, interaction) {
    const SEARCH_STRATEGY = "author-embed-search-filtered-v2";
    const migration = getPublishedEmbedMigration(guild.id) || {};
    if (migration.strategy === SEARCH_STRATEGY && migration.attempted === true && migration.complete === true) {
        return {
            complete: migration.complete === true,
            attempted: true,
            skipped: true,
            imported: 0,
            scannedMessages: 0,
            pendingChannels: 0,
            pages: 0
        };
    }

    if (!guild?.id) throw new Error("No se pudo identificar el servidor para importar los embeds.");
    const botUserId = guild.client?.user?.id || interaction?.client?.user?.id;
    const rest = guild.client?.rest || interaction?.client?.rest;
    if (!botUserId || !rest?.get) {
        throw new Error("No se pudo acceder al buscador de mensajes de Discord.");
    }

    const imported = [];
    const excludedCounts = {};
    const excludedMessageIds = [];
    const seenMessageIds = new Set();
    let scannedMessages = 0;
    let pages = 0;
    let beforeId = null;
    let complete = true;
    let truncated = false;
    let failure = null;
    const PAGE_SIZE = 25;
    const INDEX_RETRIES = 5;

    try {
        while (true) {
            const query = new URLSearchParams();
            query.set("author_id", String(botUserId));
            query.set("has", "embed");
            query.set("limit", String(PAGE_SIZE));
            query.set("sort_by", "timestamp");
            query.set("sort_order", "desc");
            if (beforeId) query.set("max_id", beforeId);

            let result = null;
            let indexed = false;
            for (let attempt = 0; attempt < INDEX_RETRIES; attempt++) {
                result = await rest.get(Routes.guildMessagesSearch(guild.id), { query });
                if (Number(result?.code) !== 110000) {
                    indexed = true;
                    break;
                }
                const retrySeconds = Math.min(5, Math.max(1, Number(result.retry_after) || 1));
                console.warn(
                    "[MOLLY][EMBEDS] Discord todavía indexa el historial de " + guild.id +
                    "; reintentando búsqueda (" + (attempt + 1) + "/" + INDEX_RETRIES + ")."
                );
                await new Promise(resolve => setTimeout(resolve, retrySeconds * 1000));
            }
            if (!indexed) {
                throw new Error("Discord todavía no termina de indexar los mensajes del servidor.");
            }

            const groups = Array.isArray(result?.messages) ? result.messages : [];
            const pageMessages = groups.flatMap(group => Array.isArray(group) ? group : (group ? [group] : []))
                .filter(message => message && String(message.author?.id || "") === String(botUserId) &&
                    Array.isArray(message.embeds) && message.embeds.length > 0);
            pages++;
            scannedMessages += pageMessages.length;
            if (!pageMessages.length) break;

            let oldestId = null;
            for (const message of pageMessages) {
                const messageId = String(message.id || "");
                if (!/^\d{17,20}$/.test(messageId)) continue;
                if (!oldestId || BigInt(messageId) < BigInt(oldestId)) oldestId = messageId;
                if (seenMessageIds.has(messageId)) continue;
                seenMessageIds.add(messageId);

                const exclusionReason = getHistoricalEmbedExclusionReason(message);
                if (exclusionReason) {
                    excludedCounts[exclusionReason] = (excludedCounts[exclusionReason] || 0) + 1;
                    excludedMessageIds.push(messageId);
                    continue;
                }

                const normalizedMessage = {
                    id: messageId,
                    channelId: String(message.channel_id || ""),
                    author: { id: String(message.author?.id || "") },
                    embeds: message.embeds,
                    components: Array.isArray(message.components) ? message.components : [],
                    createdTimestamp: Date.parse(message.timestamp || "") || null,
                    editedTimestamp: message.edited_timestamp ? (Date.parse(message.edited_timestamp) || null) : null
                };
                if (!/^\d{17,20}$/.test(normalizedMessage.channelId)) continue;
                const draft = embedDraftFromPublishedMessage(normalizedMessage, guild.id);
                imported.push({
                    channelId: normalizedMessage.channelId,
                    messageId,
                    title: draft.title || "Embed sin título · " + messageId.slice(-5),
                    draft,
                    importedFromHistory: true,
                    createdAt: normalizedMessage.createdTimestamp,
                    updatedAt: normalizedMessage.editedTimestamp || normalizedMessage.createdTimestamp || Date.now()
                });
            }

            // max_id es exclusivo. Avanzamos por el mensaje más antiguo de la
            // página, sin descargar mensajes de otros autores.
            if (!oldestId || oldestId === beforeId ||
                (beforeId && BigInt(oldestId) >= BigInt(beforeId))) {
                truncated = true;
                complete = false;
                break;
            }
            beforeId = oldestId;
            // Aunque Discord devuelva páginas parciales por optimización,
            // seguimos desde max_id para no saltarnos mensajes anteriores.
        }
    } catch (error) {
        complete = false;
        failure = String(error?.message || "error").slice(0, 240);
        console.error("[MOLLY][EMBEDS] Error en búsqueda filtrada de embeds de Molly:", failure);
    }

    const migrationState = {
        strategy: SEARCH_STRATEGY,
        attempted: true,
        attemptedAt: Date.now(),
        complete,
        scannedMessages: Number(migration.scannedMessages || 0) + scannedMessages,
        importedCount: Number(migration.importedCount || 0) + imported.length,
        excludedCounts: {
            ...(migration.excludedCounts || {}),
            ...Object.fromEntries(Object.entries(excludedCounts).map(([key, value]) => [
                key,
                Number(migration.excludedCounts?.[key] || 0) + value
            ]))
        },
        searchPages: Number(migration.searchPages || 0) + pages,
        failedReason: failure,
        truncated,
        scannedChannelIds: Array.isArray(migration.scannedChannelIds) ? migration.scannedChannelIds : []
    };

    if (!savePublishedEmbedsBatch(guild.id, imported, migrationState, excludedMessageIds)) {
        throw new Error("No se pudo guardar la biblioteca de embeds importados.");
    }
    await flushEmbedStorage();

    return {
        complete,
        attempted: true,
        imported: imported.length,
        excludedCounts,
        scannedMessages,
        pendingChannels: 0,
        pages,
        truncated,
        failure
    };
}


let embedHistoryStartupStarted = false;

/**
 * Run the temporary historical embed migration after the Discord client and
 * PostgreSQL-backed library are ready. This is deliberately detached from
 * /embed so the editor never waits for Discord's historical message search.
 */
export function startPublishedEmbedsHistoryMigration(client) {
    if (embedHistoryStartupStarted || !client?.isReady?.() || !client.user || !isDatabaseReady()) return false;
    embedHistoryStartupStarted = true;

    const guilds = [...(client.guilds?.cache?.values?.() || [])]
        .filter(guild => guild && /^\d{17,20}$/.test(String(guild.id || "")));

    void (async () => {
        let processed = 0;
        for (const guild of guilds) {
            const guildKey = String(guild.id);
            if (embedHistoryImportJobs.has(guildKey)) continue;

            const job = backfillPublishedEmbedHistory(guild, null);
            embedHistoryImportJobs.set(guildKey, job);
            try {
                const result = await job;
                processed++;
                if (result.skipped) {
                    console.info("[MOLLY][EMBEDS] Historial ya migrado en " + guild.name + "; se conserva la biblioteca existente.");
                } else {
                    const excluded = Object.values(result.excludedCounts || {}).reduce((sum, count) => sum + Number(count || 0), 0);
                    console.info(
                        "[MOLLY][EMBEDS] Migración de arranque en " + guild.name + ": " +
                        result.imported + " embeds guardados, " + excluded + " automáticos excluidos, " +
                        result.pages + " páginas."
                    );
                }
            } catch (error) {
                console.error("[MOLLY][EMBEDS] Falló la migración de arranque en " + guild.name + ":", error.message);
            } finally {
                if (embedHistoryImportJobs.get(guildKey) === job) embedHistoryImportJobs.delete(guildKey);
            }
        }
        console.info("[MOLLY][EMBEDS] Revisión histórica de arranque finalizada en " + processed + " servidores.");
    })().catch(error => {
        console.error("[MOLLY][EMBEDS] Error general en la migración de arranque:", error.message);
    });

    console.info("[MOLLY][EMBEDS] Migración histórica iniciada en segundo plano para " + guilds.length + " servidores.");
    return true;
}

async function canManagePublishedEmbed(interaction, targetMessage) {
    const channel = targetMessage.channel;
    const guild = interaction.guild;
    if (!channel || !guild || String(channel.guildId || channel.guild?.id || "") !== String(guild.id)) return false;
    const actor = await guild.members.fetch(interaction.user.id).catch(() => null);
    const actorPermissions = actor ? channel.permissionsFor(actor) : null;
    if (!actorPermissions?.has(PermissionFlagsBits.ManageMessages) &&
        !actorPermissions?.has(PermissionFlagsBits.Administrator)) return false;
    const botMember = guild.members.me || await guild.members.fetchMe().catch(() => null);
    const botPermissions = botMember ? channel.permissionsFor(botMember) : null;
    return Boolean(botPermissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory]));
}
export async function openEmbedBuilderFromDashboard(interaction, options = {}) {
    if (!interaction.guild) {
        const payload = { content: "El editor de embeds solo está disponible dentro de un servidor.", ephemeral: true };
        if (interaction.deferred || interaction.replied) await interaction.followUp(payload).catch(() => {});
        else await interaction.reply(payload).catch(() => {});
        return true;
    }

    const permissions = interaction.memberPermissions;
    const canManageEmbeds = Boolean(
        permissions?.has(PermissionFlagsBits.ManageMessages) ||
        permissions?.has(PermissionFlagsBits.Administrator) ||
        interaction.guild.ownerId === interaction.user?.id
    );
    if (!canManageEmbeds) {
        const payload = { content: "Necesitas el permiso Administrar mensajes para crear y guardar embeds.", ephemeral: true };
        if (interaction.deferred || interaction.replied) await interaction.followUp(payload).catch(() => {});
        else await interaction.reply(payload).catch(() => {});
        return true;
    }

    try {
        // El editor debe responder rápido, sin depender de la migración histórica.
        if (!interaction.deferred && !interaction.replied) {
            if (interaction.isChatInputCommand?.()) {
                await interaction.deferReply({ ephemeral: true });
            } else {
                await interaction.deferUpdate();
            }
        }

        const draft = {
            title: "", description: "", color: "E8A8D8", author: "", authorIcon: "", authorUrl: "",
            footer: "", footerIcon: "", thumbnail: "", image: "", fields: [], timestamp: null, buttons: [],
            guildId: interaction.guild.id, targetChannelId: interaction.channelId,
            mode: "create", catalogPage: 0, eventPrefix: options.eventPrefix || null, selectedField: "title"
        };
        const publishedCount = getPublishedEmbeds(interaction.guild.id).length;
        const historyImportRunning = embedHistoryImportJobs.has(String(interaction.guild.id));
        const historyNotice = historyImportRunning
            ? " La recuperación de publicaciones anteriores sigue ejecutándose en segundo plano; puedes usar el editor mientras tanto."
            : "";
        embedDrafts.set(interaction.user.id, draft);
        await interaction.editReply({
            content: "Biblioteca de embeds: " + publishedCount + " publicaciones disponibles. Selecciona una por su título en la barra superior o elige **Crear nuevo embed**." + historyNotice,
            embeds: [buildDraftEmbed(draft)],
            components: embedBuilderRows(interaction.user.id, draft.selectedField, draft)
        });
        return true;
    } catch (error) {
        console.error("[MOLLY][EMBEDS] Falló la construcción o respuesta del editor:", error);
        const payload = {
            content: "No se pudo mostrar la biblioteca de embeds. El error quedó registrado para diagnóstico.",
            embeds: [],
            components: []
        };
        if (interaction.deferred || interaction.replied) {
            await interaction.editReply(payload).catch(() => {});
        } else {
            await interaction.reply({ ...payload, ephemeral: true }).catch(() => {});
        }
        return true;
    }
}
function embedBuilderRows(userId, selectedField = "title", draft = {}) {
    const fields = [
        ["title", "Título", "Texto principal del encabezado"],
        ["description", "Descripción", "Contenido del embed"],
        ["url", "Enlace del título", "URL HTTPS opcional"],
        ["color", "Color", "Color hexadecimal"],
        ["author", "Autor", "Nombre del autor"],
        ["authorIcon", "Icono del autor", "URL HTTPS del icono"],
        ["authorUrl", "Enlace del autor", "URL HTTPS opcional"],
        ["thumbnail", "Miniatura", "URL HTTPS de la miniatura"],
        ["image", "Imagen", "URL HTTPS de la imagen principal"],
        ["footer", "Pie de página", "Texto inferior del embed"],
        ["footerIcon", "Icono del pie", "URL HTTPS opcional"],
        ["action:add_button", "Agregar botón", "Añade un botón con un enlace HTTPS"],
        ["action:save_template", "Guardar plantilla", "Guarda este diseño como plantilla"],
        ["action:load_template", "Cargar plantilla", "Abre las plantillas guardadas"],
        ["action:delete_selected", "Eliminar embed seleccionado", "Previsualiza y confirma la eliminación"]
    ];

    const published = getPublishedEmbeds(draft.guildId || "");
    const pageSize = 24;
    const pageCount = Math.max(1, Math.ceil(published.length / pageSize));
    const page = Math.max(0, Math.min(pageCount - 1, Number(draft.catalogPage) || 0));
    const catalogOptions = [];
    if (page === 0) {
        catalogOptions.push({
            label: "Crear nuevo embed",
            value: "__new__",
            description: "Comenzar un diseño desde cero",
            default: !draft.editMessageId
        });
    }
    for (const record of published.slice(page * pageSize, (page + 1) * pageSize)) {
        const messageId = String(record.messageId || "");
        const title = String(record.title || "Embed sin título · " + messageId.slice(-5)).slice(0, 100);
        catalogOptions.push({
            label: title || "Embed sin título",
            value: messageId,
            description: ("Canal " + String(record.channelId || "").slice(-5) + " · mensaje " + messageId.slice(-5)).slice(0, 100),
            default: messageId === String(draft.editMessageId || "")
        });
    }

    return [
        new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId("molly_embed_catalog:" + userId)
                .setPlaceholder(draft.editMessageId
                    ? "Seleccionado: " + String(draft.title || "Embed sin título").slice(0, 70)
                    : "Selecciona un embed por su título")
                .addOptions(catalogOptions)
        ),
        new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId("molly_embed_field:" + userId)
                .setPlaceholder("Selecciona un campo o una acción")
                .addOptions(fields.map(([value, label, description]) => ({
                    value, label, description, default: value === selectedField
                })))
        ),
        new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId("molly_embed_page:" + userId + ":previous:" + Math.max(0, page - 1))
                .setLabel("Anterior").setStyle(ButtonStyle.Secondary).setDisabled(page === 0),
            new ButtonBuilder().setCustomId("molly_embed:" + userId + ":preview")
                .setLabel("Vista previa").setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId("molly_embed:" + userId + ":publish")
                .setLabel(draft?.mode === "edit" || draft?.editMessageId ? "Publicar cambios" : "Publicar embed")
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId("molly_embed_page:" + userId + ":next:" + Math.min(pageCount - 1, page + 1))
                .setLabel("Siguiente").setStyle(ButtonStyle.Secondary).setDisabled(page >= pageCount - 1)
        ),
        new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId("molly_dashboard_return:tools:welcome").setLabel("Volver a Herramientas").setStyle(ButtonStyle.Secondary)
        )
    ];
}

function embedDeleteConfirmationRows(userId) {
    return [new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("molly_embed_delete:" + userId + ":confirm")
            .setLabel("Confirmar eliminación")
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId("molly_embed_delete:" + userId + ":cancel")
            .setLabel("Cancelar")
            .setStyle(ButtonStyle.Secondary)
    )];
}

const DEFAULT_AFK_EMBED = Object.freeze({
    title: "[AFK] {username}",
    description: "**Motivo**\n{reason}",
    color: "B99AE8",
    author: "",
    authorIcon: "",
    thumbnail: "{avatar}",
    image: "",
    footer: "{server}"
});

function getAfkEmbedConfig(userId) {
    const saved = utilityConfig?.settings?.afkEmbed?.[String(userId)] || {};
    return { ...DEFAULT_AFK_EMBED, ...(saved && typeof saved === "object" ? saved : {}) };
}

function renderAfkTemplate(value, values) {
    return String(value ?? "").replace(/\{([a-z][a-z0-9_]*)\}/gi, (match, key) =>
        Object.prototype.hasOwnProperty.call(values, String(key).toLowerCase())
            ? String(values[String(key).toLowerCase()] ?? "")
            : match
    );
}

function safeAfkAssetUrl(value) {
    if (!value) return "";
    try {
        const parsed = new URL(String(value));
        return parsed.protocol === "https:" ? parsed.toString() : "";
    } catch {
        return "";
    }
}

export function buildAfkEmbed({ guild, user, member, afk, elapsedMinutes = null, configOverride = null } = {}) {
    const config = { ...getAfkEmbedConfig(user?.id), ...(configOverride || {}) };
    const username = String(member?.displayName || user?.globalName || user?.username || "Usuario").replace(/^\[AFK\]\s*/i, "");
    const avatar = user?.displayAvatarURL?.({ size: 256 }) || "";
    const now = new Date();
    const values = {
        user: user?.id ? "<@" + user.id + ">" : username,
        username,
        reason: String(afk?.reason || "No especificó un motivo"),
        server: String(guild?.name || ""),
        avatar,
        duration: Number.isFinite(elapsedMinutes) ? String(elapsedMinutes) + " min." : "Recién activado",
        date: now.toLocaleDateString("es-CO"),
        time: now.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })
    };
    const fill = value => renderAfkTemplate(value, values);
    const rawColor = String(config.color || DEFAULT_AFK_EMBED.color).replace(/^#/, "");
    const color = /^[0-9a-f]{6}$/i.test(rawColor) ? Number.parseInt(rawColor, 16) : 0xB99AE8;
    const embed = new EmbedBuilder().setColor(color);
    const author = fill(config.author);
    const authorIcon = safeAfkAssetUrl(fill(config.authorIcon));
    if (author) embed.setAuthor({ name: author.slice(0, 256), ...(authorIcon ? { iconURL: authorIcon } : {}) });
    const title = fill(config.title);
    const description = fill(config.description);
    if (title) embed.setTitle(title.slice(0, 256));
    if (description) embed.setDescription(description.slice(0, 4096));
    const thumbnail = safeAfkAssetUrl(fill(config.thumbnail));
    const image = safeAfkAssetUrl(fill(config.image));
    if (thumbnail) embed.setThumbnail(thumbnail);
    if (image) embed.setImage(image);
    const footer = fill(config.footer);
    if (footer) embed.setFooter({ text: footer.slice(0, 2048) });
    if (Number.isFinite(elapsedMinutes) && !String(config.description || "").includes("{duration}")) {
        embed.addFields({ name: "Tiempo ausente", value: String(elapsedMinutes) + " min.", inline: true });
    }
    embed.setTimestamp(Number(afk?.since) || Date.now());
    return embed;
}

function afkEmbedPreview(interaction, draft) {
    return buildAfkEmbed({
        guild: interaction.guild,
        user: interaction.user,
        member: interaction.member,
        afk: { reason: "Estoy tomando un descanso.", since: Date.now() },
        configOverride: draft
    });
}

function afkEmbedBuilderRows(userId, selectedField = "title") {
    const fields = [
        ["title", "Título", "Encabezado del embed"],
        ["description", "Descripción", "Motivo y contenido principal"],
        ["color", "Color", "Código hexadecimal"],
        ["author", "Autor", "Texto superior"],
        ["authorIcon", "Icono del autor", "URL HTTPS o {avatar}"],
        ["thumbnail", "Miniatura", "URL HTTPS o {avatar}"],
        ["image", "Imagen", "URL HTTPS"],
        ["footer", "Pie de página", "Texto inferior"]
    ];
    return [
        new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
            .setCustomId("molly_afk_embed_field:" + userId)
            .setPlaceholder("Selecciona el campo que quieres editar")
            .addOptions(fields.map(([value, label, description]) => ({ value, label, description, default: value === selectedField })))),
        new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId("molly_afk_embed:" + userId + ":edit").setLabel("Editar campo").setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId("molly_afk_embed:" + userId + ":preview").setLabel("Vista previa").setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId("molly_afk_embed:" + userId + ":save").setLabel("Guardar cambios").setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId("molly_afk_embed:" + userId + ":reset").setLabel("Restablecer").setStyle(ButtonStyle.Secondary)
        )
    ];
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

export function registerInteraction(userId, interactionName, targetId, options = {}) {
    const userProfile = ensureProfile(userId);
    const selfAction = String(userId) === String(targetId);
    const targetProfile = selfAction ? userProfile : ensureProfile(targetId);

    userProfile.interactions.given[interactionName] ??= 0;
    userProfile.interactions.given[interactionName]++;

    if (!selfAction) {
        targetProfile.interactions.received[interactionName] ??= 0;
        targetProfile.interactions.received[interactionName]++;
    }

    if (options.countGif !== false) {
        userProfile.gifs.sent++;
        if (!selfAction) targetProfile.gifs.received++;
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

// La experiencia permanece desactivada hasta que cada servidor la active manualmente.
let xpSystemEnabledCheck = () => false;
export function setXpSystemEnabledCallback(callback) {
    xpSystemEnabledCheck = typeof callback === "function" ? callback : () => false;
}
export function isXpSystemEnabled(guildId) {
    try { return Boolean(xpSystemEnabledCheck(String(guildId))); }
    catch { return false; }
}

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
    if (!message.guild || !isXpSystemEnabled(message.guild.id) || message.author.bot || !message.content?.trim()) return null;
    const key = message.guild.id + ":" + message.author.id;
    const now = Date.now();
    if (now - (xpCooldowns.get(key) || 0) < XP_COOLDOWN_MS) return null;
    xpCooldowns.set(key, now);
    const profile = ensureProfile(message.author.id);
    profile.stats.messages = (Number(profile.stats.messages) || 0) + 1;
    return addXpToProfile(profile, message.guild.id, 12 + Math.floor(Math.random() * 11), "message");
}

export function grantVoiceXp(member) {
    if (!member?.guild || !isXpSystemEnabled(member.guild.id) || member.user?.bot || !member.voice?.channelId || member.voice.selfMute || member.voice.serverMute || member.voice.selfDeaf || member.voice.serverDeaf) return null;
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
    if (!isXpSystemEnabled(guildId)) return { claimed: false, disabled: true };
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
        new ButtonBuilder().setCustomId("molly_profile_exit:"+ownerId).setLabel("Cerrar").setEmoji("✖️").setStyle(ButtonStyle.Danger)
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


    if (normalized === "afk-embed") {
        const draft = { ...getAfkEmbedConfig(message.author.id), selectedField: "title" };
        afkEmbedDrafts.set(message.author.id, draft);
        const previewContext = { guild: message.guild || null, user: message.author, member: message.member || null };
        await message.reply({
            content: "Editor personal del embed AFK. Esta plantilla se usa cada vez que activas m;afk. Elige un campo, edítalo, revisa la vista previa y guarda los cambios.\n\nVariables: {user}, {username}, {reason}, {server}, {avatar}, {duration}, {date} y {time}.",
            embeds: [afkEmbedPreview(previewContext, draft)],
            components: afkEmbedBuilderRows(message.author.id, draft.selectedField)
        });
        return;
    }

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
        const embed = buildAfkEmbed({ guild: message.guild, user: message.author, member, afk });
        await message.reply({ embeds: [embed] });
        return;
    }
    if (normalized === "daily" || normalized === "diario") {
        if (!message.guild) { await message.reply("Este comando solo funciona en un servidor."); return; }
        const result = claimDailyReward(message.guild.id, message.author.id);
        if (result.disabled) { await message.reply("El sistema de niveles está desactivado en este servidor. Un administrador puede activarlo con /rankup enable."); return; }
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
        await message.reply({ embeds: [new EmbedBuilder().setColor(0xE8A8D8).setTitle("🏆 Clasificación XP").setDescription(rows.length ? rows.map((x,i) => "**" + (i+1) + ".** <@" + x.userId + "> · Nivel **" + x.level + "** (" + x.xp + "/100 XP)").join("\n") : "Todavía no hay datos de XP.")], components:[listCloseRow(message.author.id)] });
        return;
    }

    if (normalized === "back" || normalized === "backafk" || normalized === "volver") {
        if (!message.guild) return;
        const afk = clearAfkStatus(message.guild.id, message.author.id);
        if (afk && message.member?.manageable) await message.member.setNickname(afk.originalNickname ?? null, "Regresó de su estado AFK").catch(() => {});
        await message.reply(afk ? "👋 ¡Volviste! Ya no apareces como AFK." : "No estabas marcado como AFK.");
        return;
    }
    if (normalized === "ping" || normalized === "latencia") {
        const latency = Math.max(0, Number(message.client.ws?.ping) || 0);
        await message.reply("🏓 Molly responde correctamente. Latencia de Discord: **" + Math.round(latency) + " ms**.");
        return;
    }

    if (normalized === "invite" || normalized === "invitar") {
        const applicationId = message.client.user.id;
        const installUrl = "https://discord.com/oauth2/authorize?client_id=" + applicationId;
        const userInstallUrl = "https://discord.com/oauth2/authorize?client_id=" + applicationId + "&integration_type=1&scope=applications.commands";
        await message.reply(
            "**Instalar Molly**\n" +
            "**Enlace general de instalación:** " + installUrl + "\n" +
            "Elige la instalación en un servidor para añadir el bot y sus funciones administrativas. Requiere permiso para administrar ese servidor.\n\n" +
            "**Añadir a mi cuenta:** " + userInstallUrl + "\n" +
            "Esta opción habilita tus comandos sociales compatibles en todos tus servidores, incluso cuando Molly no está invitada allí. Solo tú podrás usar esa instalación; no añade el bot al servidor ni activa funciones administrativas."
        );
        return;
    }

    if (normalized === "tip" || normalized === "thought" || normalized === "consejo") {
        const tips = [
            "💡 Consejo: usa `m;afk [motivo]` para avisar que no estás disponible y `m;back` al regresar.",
            "💡 Consejo: usa `m;rango` para consultar tu nivel y `m;top` para ver la clasificación.",
            "💡 Consejo: no olvides reclamar tu recompensa diaria con `m;diario`.",
            "💡 Consejo: puedes consultar los comandos disponibles con `m;ayuda`."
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
            await message.reply("📎 Adjuntá cualquier archivo (imagen, GIF, vídeo o documento), o responde a un mensaje con un archivo, y usa `m;subir-archivo`.");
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
            .setDescription("Puedes usar estas variables en mensajes automáticos y textos compatibles. Molly las reemplaza cuando envía el mensaje.")
            .addFields(
                { name: "{server}", value: "Nombre del servidor", inline: true },
                { name: "{memberCount}", value: "Cantidad de miembros", inline: true },
                { name: "{channel}", value: "Canal donde se publica el mensaje", inline: true },
                { name: "{date}", value: "Fecha actual", inline: true },
                { name: "{time}", value: "Hora actual", inline: true },
                { name: "{role}", value: "Mención del rol configurado", inline: true },
                { name: "{member}", value: "Mención del miembro", inline: true },
                { name: "{user}", value: "Alias de {member}", inline: true },
                { name: "{username}", value: "Nombre de usuario", inline: true },
                { name: "{userId}", value: "ID del usuario", inline: true },
                { name: "{author}", value: "Autor de una interacción compatible", inline: true },
                { name: "{target}", value: "Mención del usuario objetivo", inline: true },
                { name: "{targetName}", value: "Nombre del usuario objetivo", inline: true },
                { name: "Invitaciones", value: "{inviter} · Mención de quien creó el enlace\n{inviterName} · Nombre del invitador\n{inviterUsername} / {inviterTag} · Usuario y etiqueta\n{inviterId} · ID del invitador\n{inviteCode} · Código utilizado\n{inviteUrl} / {inviteLink} / {invite} · Enlace utilizado\n{inviteCount} · Total acumulado (también {invitesCount}, {inviterInviteCount} y {inviteUses})", inline: false }
            )
            .setColor(0xE8A8D8)
            .setFooter({ text: "Molly • Ayuda de configuración" });
        await message.reply({ embeds: [embed] });
        return;
    }

    if (normalized === "social") {
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel("Open Molly Social").setStyle(ButtonStyle.Link).setURL("https://molly.go.altare.global/social")
        );
        await message.reply({
            content: "Molly Social brings together your public profile, connections and interactions. Profile settings are managed on the web.",
            components: [row]
        });
        return;
    }

    if (normalized === "profile-customize") {
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel("Edit my profile").setStyle(ButtonStyle.Link).setURL("https://molly.go.altare.global/social")
        );
        await message.reply({
            content: "Your biography, status, accent colour, avatar and banner are edited in your Molly Social profile.",
            components: [row]
        });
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

    if (command === "afk-embed") {
        const draft = { ...getAfkEmbedConfig(user.id), selectedField: "title" };
        afkEmbedDrafts.set(user.id, draft);
        await interaction.reply({
            content: "Editor del embed AFK. El diseño se aplica cuando alguien usa `m;afk`. Puedes personalizar sus campos y ver una vista previa antes de guardar.\n\n**Variables:** `{user}`, `{username}`, `{reason}`, `{server}`, `{avatar}`, `{duration}`, `{date}` y `{time}`. Para imágenes puedes usar `{avatar}`.",
            embeds: [afkEmbedPreview(interaction, draft)],
            components: afkEmbedBuilderRows(user.id, draft.selectedField),
            ephemeral: true
        });
        return true;
    }

    if (command === "placeholders") {
        const embed = new EmbedBuilder()
            .setTitle("🧩 Molly • Placeholders")
            .setDescription("Variables disponibles en los mensajes y embeds de los sistemas compatibles. No todas las variables se aplican en todos los sistemas.")
            .addFields(
                { name: "Generales", value: "`{server}` · Nombre del servidor\n`{memberCount}` · Cantidad de miembros\n`{channel}` · Canal de publicación\n`{date}` · Fecha actual\n`{time}` · Hora actual", inline: false },
                { name: "Miembros · bienvenida y despedida", value: "`{member}` o `{user}` · Mención del miembro\n`{username}` · Nombre de usuario\n`{userId}` · ID del miembro\n`{avatar}` o `{user.image}` · URL del avatar del miembro (miniatura dinámica)\n`{role}` o `@(rol)` · Mención del rol configurado", inline: false },
                { name: "XP y rangos", value: "`{level}` · Nivel alcanzado\n`{xp}` · XP actual\n`{nextLevel}` · XP restante o referencia al siguiente nivel", inline: false },
                { name: "Tickets · embeds del ticket", value: "`{ticketNumber}` · Número del ticket\n`{ticketType}` · Tipo de solicitud\n`{ticketDescription}` · Descripción enviada por el usuario", inline: false },
                { name: "Invitaciones", value: "`{inviter}` · Mención de quien creó el enlace\n`{inviterName}` · Nombre del invitador\n`{inviterUsername}` / `{inviterTag}` · Cuenta del invitador\n`{inviterId}` · ID del invitador\n`{inviteCode}` · Código utilizado\n`{inviteUrl}` o `{inviteLink}` · Enlace utilizado\n`{inviteCount}` · Total acumulado de entradas atribuidas (también `{invitesCount}`, `{inviterInviteCount}` y `{inviteUses}`)", inline: false }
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
        const applicationId = interaction.client.user.id;
        const installUrl = "https://discord.com/oauth2/authorize?client_id=" + applicationId;
        const userInstallUrl = "https://discord.com/oauth2/authorize?client_id=" + applicationId + "&integration_type=1&scope=applications.commands";
        await interaction.reply({
            content: `**Instalar Molly**

**Enlace general de instalación:** ${installUrl}
Elige la instalación en un servidor para añadir el bot y sus funciones administrativas. Requiere permiso para administrar ese servidor.

**Añadir a mi cuenta:** ${userInstallUrl}
Esta opción habilita tus comandos sociales compatibles en todos tus servidores, incluso cuando Molly no está invitada allí. Solo tú podrás usar esa instalación; no añade el bot al servidor ni activa funciones administrativas.`,
            ephemeral: interaction.context !== 1
        });
        return true;
    }
    if (command === "rank") {
        if (!interaction.guild) { await interaction.reply({ content: "Este comando solo funciona dentro de un servidor.", ephemeral: true }); return true; }
        const target = interaction.options.getUser("user") || user;
        const stats = ensureProfile(target.id).guildStats?.[interaction.guild.id] || { level: 0, xp: 0 };
        const enabled = isXpSystemEnabled(interaction.guild.id);
        const embed = new EmbedBuilder()
            .setColor(0xE8A8D8)
            .setTitle("🏅 Rango de " + (target.globalName || target.username))
            .setThumbnail(target.displayAvatarURL({ size: 128 }))
            .setDescription("**Nivel:** " + (Number(stats.level) || 0) + "\n**Experiencia:** " + (Number(stats.xp) || 0) + "/100 XP\n\n" + (enabled ? "El sistema de niveles está activo en este servidor." : "El sistema de niveles está desactivado en este servidor."));
        await interaction.reply({ embeds: [embed] });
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
                "Respondé al mensaje de otra persona con `m;hug`, `m;wave`, `m;pat` o `m;highfive`; Molly publicará el GIF como respuesta al mensaje original.",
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
        return await openEmbedBuilderFromDashboard(interaction);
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

export async function handleEmbedModalSubmit() {
    // Compatibilidad: el creador estable recoge texto en el canal, no usa modales.
    return false;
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

    if (interaction.isButton() && interaction.customId.startsWith("molly_list_close:")) {
        const ownerId = interaction.customId.split(":")[1];
        if (interaction.user.id !== ownerId) {
            await interaction.reply({ content: "Solo quien abrió esta lista puede cerrarla.", ephemeral: true });
            return;
        }
        await interaction.deferUpdate();
        await interaction.message.delete().catch(() => interaction.editReply({ content: "Lista cerrada.", embeds: [], components: [] }).catch(() => {}));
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


    if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_afk_embed_field:")) {
        const ownerId = interaction.customId.split(":")[1];
        if (interaction.user.id !== ownerId) { await interaction.reply({ content: "Este editor lo abrió otra persona.", ephemeral: true }); return true; }
        const draft = afkEmbedDrafts.get(ownerId);
        if (!draft) { await interaction.reply({ content: "La sesión del editor venció. Ejecuta m;afk-embed otra vez.", ephemeral: true }); return true; }
        const allowed = ["title", "description", "color", "author", "authorIcon", "thumbnail", "image", "footer"];
        if (!allowed.includes(interaction.values[0])) { await interaction.reply({ content: "Ese campo no está disponible.", ephemeral: true }); return true; }
        draft.selectedField = interaction.values[0];
        await interaction.update({ embeds: [afkEmbedPreview(interaction, draft)], components: afkEmbedBuilderRows(ownerId, draft.selectedField) });
        return true;
    }

    if (interaction.isButton() && interaction.customId.startsWith("molly_afk_embed:")) {
        const [, ownerId, action] = interaction.customId.split(":");
        if (interaction.user.id !== ownerId) { await interaction.reply({ content: "Este editor lo abrió otra persona.", ephemeral: true }); return true; }
        const draft = afkEmbedDrafts.get(ownerId);
        if (!draft) { await interaction.reply({ content: "La sesión del editor venció. Ejecuta m;afk-embed otra vez.", ephemeral: true }); return true; }
        if (action === "edit") {
            const field = draft.selectedField || "title";
            const labels = { title: "título", description: "descripción", color: "color hexadecimal", author: "autor", authorIcon: "URL HTTPS del icono del autor", thumbnail: "URL HTTPS de la miniatura", image: "URL HTTPS de la imagen", footer: "pie de página" };
            const limits = { title: 256, description: 4000, color: 7, author: 256, authorIcon: 1000, thumbnail: 1000, image: 1000, footer: 2048 };
            const value = await collectDashboardText(interaction, "Escribe el valor de **" + labels[field] + "**. Usa limpiar para dejarlo vacío.", limits[field] || 1900);
            if (value === null) return true;
            if (field === "color") {
                const normalized = String(value || "").replace(/^#/, "");
                if (normalized && !/^[0-9a-fA-F]{6}$/.test(normalized)) {
                    await interaction.followUp({ content: "El color debe ser hexadecimal de seis caracteres.", ephemeral: true });
                    return true;
                }
                draft.color = normalized || DEFAULT_AFK_EMBED.color;
            } else if (["authorIcon", "thumbnail", "image"].includes(field)) {
                if (!value) draft[field] = "";
                else if (value.trim() === "{avatar}") draft[field] = "{avatar}";
                else {
                    try {
                        const url = new URL(value);
                        if (url.protocol !== "https:") throw new Error("https");
                        draft[field] = url.toString();
                    } catch {
                        await interaction.followUp({ content: "La URL debe ser HTTPS válida. En los campos compatibles también puedes escribir {avatar}.", ephemeral: true });
                        return true;
                    }
                }
            } else {
                draft[field] = value;
            }
            await interaction.editReply({
                content: "Campo actualizado. Puedes seguir editando, previsualizar o guardar los cambios.",
                embeds: [afkEmbedPreview(interaction, draft)],
                components: afkEmbedBuilderRows(ownerId, field)
            }).catch(() => {});
            return true;
        }
        if (action === "preview") {
            await interaction.update({
                content: "Vista previa del embed AFK. Los cambios todavía no se guardaron.",
                embeds: [afkEmbedPreview(interaction, draft)],
                components: afkEmbedBuilderRows(ownerId, draft.selectedField)
            });
            return true;
        }
        if (action === "reset") {
            Object.assign(draft, DEFAULT_AFK_EMBED, { selectedField: "title" });
            await interaction.update({
                content: "Diseño predeterminado restaurado en el borrador. Pulsa Guardar cambios para aplicarlo a tu cuenta en todos los servidores.",
                embeds: [afkEmbedPreview(interaction, draft)],
                components: afkEmbedBuilderRows(ownerId, draft.selectedField)
            });
            return true;
        }
        if (action === "save") {
            const hasContent = ["title", "description", "author", "thumbnail", "image"].some(key => String(draft[key] || "").trim());
            if (!hasContent) {
                await interaction.reply({ content: "Agrega al menos un título, descripción, autor o imagen antes de guardar.", ephemeral: true });
                return true;
            }
            await interaction.deferUpdate();
            utilityConfig.settings ||= {};
            utilityConfig.settings.afkEmbed ||= {};
            const savedConfig = {};
            for (const key of ["title", "description", "color", "author", "authorIcon", "thumbnail", "image", "footer"]) savedConfig[key] = String(draft[key] ?? "");
            utilityConfig.settings.afkEmbed[ownerId] = savedConfig;
            if (!saveJSON(UTILITY_PATH, utilityConfig)) {
                await interaction.editReply({ content: "No pude guardar el embed AFK. Comprueba el almacenamiento e inténtalo de nuevo." }).catch(() => {});
                return true;
            }
            await flushLogicStorage();
            await interaction.editReply({
                content: "Tu embed AFK quedó guardado globalmente. Molly lo usará cuando actives AFK en cualquier servidor.",
                embeds: [afkEmbedPreview(interaction, draft)],
                components: afkEmbedBuilderRows(ownerId, draft.selectedField)
            });
            return true;
        }
        return true;
    }

    if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_embed_catalog:")) {
        const ownerId = interaction.customId.split(":")[1];
        if (interaction.user.id !== ownerId) {
            await interaction.reply({ content: "Esta biblioteca pertenece a otra persona.", ephemeral: true });
            return true;
        }
        const current = embedDrafts.get(ownerId);
        if (!current || !interaction.guild) {
            await interaction.reply({ content: "La sesión venció. Ejecuta /embed para abrir la biblioteca otra vez.", ephemeral: true });
            return true;
        }
        const selected = String(interaction.values?.[0] || "");
        if (selected === "__new__") {
            const freshDraft = {
                title: "", description: "", url: "", color: "E8A8D8",
                author: "", authorIcon: "", authorUrl: "", footer: "", footerIcon: "",
                thumbnail: "", image: "", fields: [], timestamp: null, buttons: [],
                guildId: interaction.guildId,
                targetChannelId: current.targetChannelId || interaction.channelId,
                mode: "create",
                catalogPage: 0,
                eventPrefix: current.eventPrefix || null,
                selectedField: "title"
            };
            embedDrafts.set(ownerId, freshDraft);
            await interaction.update({
                content: "Nuevo embed. Completa los campos que necesites y publícalo; Molly lo guardará en la biblioteca con su título.",
                embeds: [buildDraftEmbed(freshDraft)],
                components: embedBuilderRows(ownerId, freshDraft.selectedField, freshDraft)
            });
            return true;
        }

        const record = getPublishedEmbed(interaction.guildId, selected);
        if (!record) {
            await interaction.reply({ content: "Ese embed ya no aparece en la biblioteca. Vuelve a abrir el selector.", ephemeral: true });
            return true;
        }
        const channel = await interaction.guild.channels.fetch(String(record.channelId)).catch(() => null);
        const message = channel?.messages?.fetch
            ? await channel.messages.fetch(String(record.messageId)).catch(() => null)
            : null;
        if (!message || message.author?.id !== interaction.client.user?.id || !message.embeds?.length) {
            await interaction.reply({ content: "No pude recuperar esa publicación. Puede que el mensaje haya sido eliminado o que Molly ya no tenga acceso al canal.", ephemeral: true });
            return true;
        }
        if (!await canManagePublishedEmbed(interaction, message)) {
            await interaction.reply({ content: "Necesitas Administrar mensajes en el canal de ese embed, y Molly debe poder leer su historial.", ephemeral: true });
            return true;
        }
        const loadedDraft = embedDraftFromPublishedMessage(message, interaction.guildId);
        loadedDraft.mode = "edit";
        loadedDraft.catalogPage = Number(current.catalogPage || 0);
        loadedDraft.eventPrefix = current.eventPrefix || null;
        embedDrafts.set(ownerId, loadedDraft);
        await interaction.update({
            content: "Embed **" + String(loadedDraft.title || record.title || "sin título").slice(0, 100) +
                "** cargado desde la biblioteca. Esta es la publicación original; puedes cambiar solo los campos necesarios y actualizarla sin crear otra.",
            embeds: [buildDraftEmbed(loadedDraft)],
            components: embedBuilderRows(ownerId, loadedDraft.selectedField, loadedDraft)
        });
        return true;
    }

    if (interaction.isButton() && interaction.customId.startsWith("molly_embed_page:")) {
        const [, ownerId, directionOrPage, legacyPage] = interaction.customId.split(":");
        const requestedPage = legacyPage === undefined ? directionOrPage : legacyPage;
        if (interaction.user.id !== ownerId) {
            await interaction.reply({ content: "Esta biblioteca pertenece a otra persona.", ephemeral: true });
            return true;
        }
        const draft = embedDrafts.get(ownerId);
        if (!draft) {
            await interaction.reply({ content: "La sesión venció. Ejecuta /embed para abrir la biblioteca otra vez.", ephemeral: true });
            return true;
        }
        draft.catalogPage = Math.max(0, Number(requestedPage) || 0);
        await interaction.update({
            content: "Biblioteca de embeds. Selecciona una publicación por su título.",
            embeds: [buildDraftEmbed(draft)],
            components: embedBuilderRows(ownerId, draft.selectedField, draft)
        });
        return true;
    }

    if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_embed_template:")) {
        const ownerId = interaction.customId.split(":")[1];
        if (interaction.user.id !== ownerId) {
            await interaction.reply({ content: "Este selector pertenece a otra persona.", ephemeral: true });
            return true;
        }
        const draft = embedDrafts.get(ownerId);
        if (!draft) {
            await interaction.reply({ content: "La sesión del editor venció. Ejecuta /embed para abrirlo de nuevo.", ephemeral: true });
            return true;
        }
        const template = getSavedEmbeds(draft.guildId || interaction.guildId)
            .find(item => String(item.id) === String(interaction.values?.[0] || ""));
        if (!template) {
            await interaction.reply({ content: "No encontré esa plantilla. Vuelve a abrir el selector e inténtalo otra vez.", ephemeral: true });
            return true;
        }
        const loadedDraft = {
            ...draft,
            ...template,
            guildId: draft.guildId || interaction.guildId,
            eventPrefix: draft.eventPrefix || null,
            selectedField: "title",
            catalogPage: Number(draft.catalogPage || 0),
            // Loading a template must not detach an edit from its original message.
            targetChannelId: draft.targetChannelId || draft.editChannelId || interaction.channelId,
            mode: draft.mode === "edit" ? "edit" : "create",
            editMessageId: draft.editMessageId || null,
            editChannelId: draft.editChannelId || null
        };
        embedDrafts.set(ownerId, loadedDraft);
        await interaction.update({
            content: "Plantilla **" + String(template.name || "sin nombre").slice(0, 80) + "** cargada. Puedes modificarla antes de publicar.",
            embeds: [buildDraftEmbed(loadedDraft)],
            components: embedBuilderRows(ownerId, loadedDraft.selectedField, loadedDraft)
        });
        return true;
    }

    if (interaction.isStringSelectMenu() && interaction.customId.startsWith("molly_embed_field:")) {
        const ownerId = interaction.customId.split(":")[1];
        if (interaction.user.id !== ownerId) {
            await interaction.reply({ content: "Este creador no es tuyo.", ephemeral: true });
            return true;
        }
        const draft = embedDrafts.get(ownerId);
        if (!draft) {
            await interaction.reply({ content: "La sesión venció. Abre /embed otra vez.", ephemeral: true });
            return true;
        }

        const selected = String(interaction.values?.[0] || "");

        if (selected === "action:delete_selected") {
            if (draft.mode !== "edit" || !draft.editMessageId || !draft.editChannelId) {
                await interaction.reply({ content: "Primero selecciona un embed existente en la barra superior para poder eliminarlo.", ephemeral: true });
                return true;
            }
            const deleteDraft = { ...draft, mode: "delete" };
            embedDrafts.set(ownerId, deleteDraft);
            await interaction.update({
                content: "Revisa la vista previa de **" + String(draft.title || "este embed").slice(0, 100) +
                    "**. El mensaje original solo se eliminará cuando pulses **Confirmar eliminación**.",
                embeds: [buildDraftEmbed(deleteDraft)],
                components: embedDeleteConfirmationRows(ownerId)
            });
            return true;
        }

        if (selected === "action:add_button") {
            if (draft.buttons.length >= 5) {
                await interaction.reply({ content: "Ya alcanzaste el máximo de cinco botones.", ephemeral: true });
                return true;
            }
            const label = await collectDashboardText(interaction, "Escribe el texto del botón.", 80);
            if (label === null) return true;
            const urlValue = await collectDashboardText(interaction, "Escribe la URL HTTPS que abrirá el botón.", 1000);
            if (urlValue === null) return true;
            try {
                const url = new URL(urlValue);
                if (url.protocol !== "https:") throw new Error();
                draft.buttons.push({ label: label.slice(0, 80), url: url.toString(), action: "url" });
            } catch {
                await interaction.followUp({ content: "El enlace debe ser una URL HTTPS válida.", ephemeral: true });
                return true;
            }
            await interaction.editReply({
                content: "Botón agregado. Puedes seguir editando o publicar el embed.",
                embeds: [buildDraftEmbed(draft)],
                components: embedBuilderRows(ownerId, draft.selectedField, draft)
            }).catch(() => {});
            return true;
        }

        if (selected === "action:save_template") {
            const hasContent = Boolean(draft.title || draft.description || draft.author || draft.image || draft.thumbnail || draft.fields?.length);
            if (!hasContent) {
                await interaction.reply({ content: "Agrega al menos un título, descripción, autor, imagen o campo antes de guardar.", ephemeral: true });
                return true;
            }
            const name = await collectDashboardText(interaction, "Escribe el nombre de la plantilla que quieres guardar.", 80);
            if (name === null) return true;
            const saved = saveEmbedTemplate(
                draft.guildId || interaction.guildId,
                name.trim() || draft.title.slice(0, 80) || "Embed de Molly",
                draft
            );
            if (!saved) {
                await interaction.followUp({ content: "No pude guardar la plantilla. Comprueba el almacenamiento o el límite de 50 plantillas.", ephemeral: true });
                return true;
            }
            await flushEmbedStorage();
            await interaction.editReply({
                content: "Plantilla **" + saved.name + "** guardada correctamente en la biblioteca de este servidor.",
                embeds: [buildDraftEmbed(draft)],
                components: embedBuilderRows(ownerId, draft.selectedField, draft)
            }).catch(() => {});
            return true;
        }

        if (selected === "action:load_template") {
            const templates = getSavedEmbeds(draft.guildId || interaction.guildId)
                .slice()
                .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0))
                .slice(0, 25);
            if (!templates.length) {
                await interaction.reply({ content: "Todavía no hay plantillas guardadas en este servidor. Completa un embed y elige **Guardar plantilla** para crear la primera.", ephemeral: true });
                return true;
            }
            const selector = new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId("molly_embed_template:" + ownerId)
                    .setPlaceholder("Selecciona una plantilla guardada")
                    .addOptions(templates.map(template => ({
                        label: String(template.name || "Plantilla").slice(0, 100),
                        value: String(template.id),
                        description: String(template.title || template.description || "Plantilla de embed").slice(0, 100)
                    })))
            );
            await interaction.update({
                content: "Selecciona una plantilla para cargarla en el editor. Se conservará el mensaje original si estás editando uno.",
                embeds: [],
                components: [selector]
            });
            return true;
        }

        const allowed = ["title", "description", "url", "color", "author", "authorIcon", "authorUrl", "thumbnail", "image", "footer", "footerIcon"];
        if (!allowed.includes(selected)) {
            await interaction.reply({ content: "Ese campo no está disponible.", ephemeral: true });
            return true;
        }

        draft.selectedField = selected;
        const labels = {
            title: "título", description: "descripción", url: "URL HTTPS del título", color: "color hexadecimal",
            author: "autor", authorIcon: "URL HTTPS del icono del autor",
            authorUrl: "URL HTTPS del enlace del autor", thumbnail: "URL HTTPS de la miniatura",
            image: "URL HTTPS de la imagen", footer: "pie de página",
            footerIcon: "URL HTTPS del icono del pie"
        };
        const limits = {
            title: 256, description: 1900, url: 1000, color: 7, author: 256,
            authorIcon: 1000, authorUrl: 1000, thumbnail: 1000,
            image: 1000, footer: 1900, footerIcon: 1000
        };
        const value = await collectDashboardText(
            interaction,
            "Escribe el valor de **" + (labels[selected] || selected) + "**. Puedes mencionar usuarios con @ y canales con #. Escribe limpiar para vaciarlo.",
            limits[selected] || 1900
        );
        if (value === null) return true;
        if (selected === "url") {
            if (!value) draft.url = "";
            else {
                try {
                    const url = new URL(value);
                    if (url.protocol !== "https:") throw new Error();
                    draft.url = url.toString();
                } catch {
                    await interaction.followUp({ content: "El enlace del título debe ser una URL HTTPS válida.", ephemeral: true });
                    return true;
                }
            }
        } else if (selected === "color") {
            const normalized = String(value || "").replace(/^#/, "");
            if (normalized && !/^[0-9a-fA-F]{6}$/.test(normalized)) {
                await interaction.followUp({ content: "El color debe ser hexadecimal de seis caracteres.", ephemeral: true });
                return true;
            }
            draft.color = normalized || "E8A8D8";
        } else if (["authorIcon", "authorUrl", "thumbnail", "image", "footerIcon"].includes(selected)) {
            if (!value) draft[selected] = "";
            else {
                try {
                    const url = new URL(value);
                    if (url.protocol !== "https:") throw new Error();
                    draft[selected] = url.toString();
                } catch {
                    await interaction.followUp({ content: "El enlace debe ser una URL HTTPS válida.", ephemeral: true });
                    return true;
                }
            }
        } else {
            draft[selected] = value;
        }

        await interaction.editReply({
            content: "Campo actualizado. Elige otro campo o una acción en el menú, o utiliza la vista previa y publica cuando esté listo.",
            embeds: [buildDraftEmbed(draft)],
            components: embedBuilderRows(ownerId, selected, draft)
        }).catch(() => {});
        return true;
    }
    if (interaction.isButton() && interaction.customId.startsWith("molly_embed_delete:")) {
        const [, ownerId, action] = interaction.customId.split(":");
        if (interaction.user.id !== ownerId) {
            await interaction.reply({ content: "Esta confirmación pertenece a otra persona.", ephemeral: true });
            return true;
        }
        const draft = embedDrafts.get(ownerId);
        if (!draft || draft.mode !== "delete" || !draft.editMessageId || !draft.editChannelId) {
            await interaction.reply({ content: "La confirmación venció. Abre /embed e inténtalo de nuevo.", ephemeral: true });
            return true;
        }
        if (action === "cancel") {
            draft.mode = "edit";
            embedDrafts.set(ownerId, draft);
            await interaction.update({
                content: "Eliminación cancelada. El embed sigue intacto.",
                embeds: [buildDraftEmbed(draft)],
                components: embedBuilderRows(ownerId, draft.selectedField, draft)
            });
            return true;
        }
        if (action !== "confirm") {
            await interaction.reply({ content: "La acción de eliminación no es válida.", ephemeral: true });
            return true;
        }
        await interaction.deferUpdate();
        try {
            if (!interaction.guild || String(draft.guildId) !== String(interaction.guildId)) {
                throw new Error("El embed pertenece a otro servidor.");
            }
            const channel = await interaction.guild.channels.fetch(String(draft.editChannelId)).catch(() => null);
            if (!channel || String(channel.guildId || channel.guild?.id || "") !== String(interaction.guildId)) {
                throw new Error("No encuentro el canal del embed original.");
            }
            const targetMessage = await channel.messages.fetch(String(draft.editMessageId)).catch(() => null);
            if (!targetMessage || targetMessage.author?.id !== interaction.client.user?.id || !targetMessage.embeds?.length) {
                throw new Error("El mensaje ya no existe o no es un embed publicado por Molly.");
            }
            if (!await canManagePublishedEmbed(interaction, targetMessage)) {
                throw new Error("Necesitas Administrar mensajes en ese canal y Molly debe poder consultar el historial.");
            }
            await targetMessage.delete();
            removePublishedEmbed(interaction.guildId, targetMessage.id);
            await flushEmbedStorage();
            embedDrafts.delete(ownerId);
            await interaction.editReply({ content: "Embed eliminado correctamente.", embeds: [], components: [] });
        } catch (error) {
            console.error("[MOLLY][EMBED] No se pudo confirmar la eliminación:", error.message);
            await interaction.editReply({
                content: "No pude eliminar el embed: " + String(error.message || "error desconocido").slice(0, 220),
                embeds: [buildDraftEmbed(draft)],
                components: embedDeleteConfirmationRows(ownerId)
            }).catch(() => {});
        }
        return true;
    }

    if (interaction.isButton() && interaction.customId.startsWith("molly_embed:")) {
        const [, ownerId, action] = interaction.customId.split(":");
        if (interaction.user.id !== ownerId) { await interaction.reply({ content: "Este creador no es tuyo.", ephemeral: true }); return true; }
        const draft = embedDrafts.get(ownerId);
        if (!draft) { await interaction.reply({ content: "La sesión venció. Abrí /embed otra vez.", ephemeral: true }); return true; }
        if (action === "edit") {
            const field = draft.selectedField || "title";
            const labels = {
                title:"título", description:"descripción", color:"color hexadecimal",
                author:"autor", authorIcon:"URL HTTPS del icono del autor",
                authorUrl:"URL HTTPS del enlace del autor", thumbnail:"URL HTTPS de la miniatura",
                image:"URL HTTPS de la imagen", footer:"pie de página",
                footerIcon:"URL HTTPS del icono del pie"
            };
            const limits = {
                title:256, description:1900, color:7, author:256,
                authorIcon:1000, authorUrl:1000, thumbnail:1000,
                image:1000, footer:1900, footerIcon:1000
            };
            const value = await collectDashboardText(
                interaction,
                "Escribe el valor de **" + (labels[field] || field) + "**. Puedes mencionar usuarios con @ y canales con #. Escribe limpiar para vaciarlo.",
                limits[field] || 1900
            );
            if (value === null) return true;
            if (field === "color") {
                const normalized = String(value || "").replace(/^#/, "");
                if (normalized && !/^[0-9a-fA-F]{6}$/.test(normalized)) {
                    await interaction.followUp({ content: "El color debe ser hexadecimal de seis caracteres.", ephemeral: true });
                    return true;
                }
                draft.color = normalized || "E8A8D8";
            } else if (["authorIcon","authorUrl","thumbnail","image","footerIcon"].includes(field)) {
                if (!value) draft[field] = "";
                else {
                    try {
                        const url = new URL(value);
                        if (url.protocol !== "https:") throw new Error();
                        draft[field] = url.toString();
                    } catch {
                        await interaction.followUp({ content: "El enlace debe ser una URL HTTPS válida.", ephemeral: true });
                        return true;
                    }
                }
            } else {
                draft[field] = value;
            }
            await interaction.editReply({
                content: "Campo actualizado. Puedes elegir otro campo, guardar la plantilla o publicar.",
                embeds: [buildDraftEmbed(draft)],
                components: embedBuilderRows(ownerId, field, draft)
            }).catch(() => {});
            return true;
        }
        if (action === "save") {
            const hasContent = Boolean(draft.title || draft.description || draft.author || draft.image || draft.thumbnail || draft.fields?.length);
            if (!hasContent) {
                await interaction.reply({ content: "Agrega al menos un título, descripción, autor, imagen o campo antes de guardar.", ephemeral: true });
                return true;
            }
            const name = await collectDashboardText(interaction, "Escribe el nombre de la plantilla que quieres guardar.", 80);
            if (name === null) return true;
            const saved = saveEmbedTemplate(
                draft.guildId || interaction.guildId,
                name.trim() || draft.title.slice(0, 80) || "Embed de Molly",
                draft
            );
            if (!saved) {
                await interaction.followUp({ content: "No pude guardar la plantilla. Comprueba el almacenamiento o el límite de 50 plantillas.", ephemeral: true });
                return true;
            }
            await flushEmbedStorage();
            await interaction.editReply({
                content: "Plantilla **" + saved.name + "** guardada correctamente en la biblioteca de este servidor.",
                embeds: [buildDraftEmbed(draft)],
                components: embedBuilderRows(ownerId, draft.selectedField, draft)
            }).catch(() => {});
            return true;
        }
        if (action === "load") {
            const templates = getSavedEmbeds(draft.guildId || interaction.guildId)
                .slice()
                .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0))
                .slice(0, 25);
            if (!templates.length) {
                await interaction.reply({ content: "Todavía no hay plantillas guardadas en este servidor. Completa un embed y pulsa **Guardar plantilla** para crear la primera.", ephemeral: true });
                return true;
            }
            const selector = new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId("molly_embed_template:" + ownerId)
                    .setPlaceholder("Selecciona una plantilla guardada")
                    .addOptions(templates.map(template => ({
                        label: String(template.name || "Plantilla").slice(0, 100),
                        value: String(template.id),
                        description: String(template.title || template.description || "Plantilla de embed").slice(0, 100)
                    })))
            );
            await interaction.update({
                content: "Selecciona una plantilla para cargarla en el editor. Se conservará el mensaje original si estás editando uno.",
                embeds: [],
                components: [selector]
            });
            return true;
        }
        if (action === "linkbutton") {
            if (draft.buttons.length >= 5) {
                await interaction.reply({ content: "Ya alcanzaste el máximo de cinco botones.", ephemeral: true });
                return true;
            }
            const label = await collectDashboardText(interaction, "Escribe el texto del botón.", 80);
            if (label === null) return true;
            const urlValue = await collectDashboardText(interaction, "Escribe la URL HTTPS que abrirá el botón.", 1000);
            if (urlValue === null) return true;
            try {
                const url = new URL(urlValue);
                if (url.protocol !== "https:") throw new Error();
                draft.buttons.push({ label: label.slice(0, 80), url: url.toString(), action: "url" });
            } catch {
                await interaction.followUp({ content: "El enlace debe ser una URL HTTPS válida.", ephemeral: true });
                return true;
            }
            await interaction.editReply({
                content: "Botón agregado. Puedes seguir editando, guardar la plantilla o publicar.",
                embeds: [buildDraftEmbed(draft)],
                components: embedBuilderRows(ownerId, draft.selectedField, draft)
            }).catch(() => {});
            return true;
        }
        if (action === "preview") { await interaction.reply({ embeds: [buildDraftEmbed(draft)], ephemeral: true }); return true; }
        if (action === "publish") {
            if (!draft.title && !draft.description && !draft.author && !draft.image && !draft.thumbnail && !draft.fields?.length) {
                await interaction.reply({ content: "Agrega al menos un título, descripción, autor o imagen antes de publicar.", ephemeral: true });
                return true;
            }
            if (!interaction.memberPermissions?.has("ManageMessages") && !interaction.memberPermissions?.has("Administrator")) {
                await interaction.reply({ content: "Necesitas Administrar mensajes para publicar o actualizar este embed.", ephemeral: true });
                return true;
            }
            const publishedDraft = {
                ...draft,
                title: applyInteractionPlaceholders(draft.title, interaction.guild, interaction.channel, interaction.user, null),
                description: applyInteractionPlaceholders(draft.description, interaction.guild, interaction.channel, interaction.user, null),
                author: applyInteractionPlaceholders(draft.author, interaction.guild, interaction.channel, interaction.user, null),
                footer: applyInteractionPlaceholders(draft.footer, interaction.guild, interaction.channel, interaction.user, null)
            };
            const payload = { embeds: [buildDraftEmbed(publishedDraft)], components: publishedEmbedComponents(draft) };
            let publishedMessage = null;
            try {
                if (String(draft.guildId) !== String(interaction.guildId) || !interaction.guild) {
                    throw new Error("El embed pertenece a otro servidor.");
                }
                const targetChannelId = String(draft.editChannelId || draft.targetChannelId || interaction.channelId || "");
                const targetChannel = await interaction.client.channels.fetch(targetChannelId).catch(() => null);
                if (!targetChannel?.isTextBased?.() || !targetChannel.messages?.fetch || typeof targetChannel.send !== "function") {
                    throw new Error("No encuentro un canal de texto válido para publicar el embed.");
                }
                if (String(targetChannel.guildId || targetChannel.guild?.id || "") !== String(interaction.guildId)) {
                    throw new Error("Solo puedes publicar embeds en canales del servidor actual.");
                }
                const botMember = interaction.guild.members.me || await interaction.guild.members.fetchMe().catch(() => null);
                const botPermissions = botMember ? targetChannel.permissionsFor(botMember) : null;
                if (!botPermissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) {
                    throw new Error("Molly necesita Ver canal, Enviar mensajes e Insertar enlaces en <#" + targetChannel.id + ">.");
                }
                const actor = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
                const actorPermissions = actor ? targetChannel.permissionsFor(actor) : null;
                if (!actorPermissions?.has(PermissionFlagsBits.ManageMessages) && !actorPermissions?.has(PermissionFlagsBits.Administrator)) {
                    throw new Error("Necesitas Administrar mensajes en <#" + targetChannel.id + "> para publicar o editar embeds allí.");
                }
                const editingExisting = draft.mode === "edit" || Boolean(draft.editMessageId);
                if (editingExisting && (!draft.editMessageId || !draft.editChannelId)) {
                    throw new Error("Se perdió la referencia del mensaje original. No se publicará un mensaje nuevo; vuelve a cargar el embed existente.");
                }
                if (editingExisting && String(targetChannel.id) !== String(draft.editChannelId)) {
                    throw new Error("El canal de destino ya no coincide con el embed original.");
                }
                if (editingExisting) {
                    const targetMessage = await targetChannel.messages.fetch(String(draft.editMessageId)).catch(() => null);
                    if (!targetMessage || targetMessage.author?.id !== interaction.client.user?.id || !targetMessage.embeds?.length) {
                        throw new Error("El mensaje ya no existe o no es un embed administrado por Molly.");
                    }
                    publishedMessage = await targetMessage.edit(payload);
                } else {
                    publishedMessage = await targetChannel.send(payload);
                }
                if (publishedMessage?.id) {
                    savePublishedEmbed(interaction.guildId, targetChannel.id, publishedMessage.id, publishedDraft);
                    await flushEmbedStorage();
                }
            } catch (error) {
                console.error("[MOLLY][EMBED] No se pudo publicar o actualizar el embed:", error.message);
                await interaction.reply({
                    content: "No pude publicar o actualizar el embed: " + String(error.message || "error desconocido").slice(0, 250),
                    ephemeral: true
                }).catch(() => {});
                return true;
            }
            embedDrafts.delete(ownerId);
            await interaction.update({
                content: draft.mode === "edit" || draft.editMessageId ? "Embed actualizado correctamente en su mensaje original." : "Embed publicado correctamente en <#" + String(draft.targetChannelId || interaction.channelId) + ">.",
                embeds: [],
                components: []
            });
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
