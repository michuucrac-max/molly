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
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle
} from "discord.js";

import fs from "fs";
import { getStoredJson, setStoredJson, isDatabaseReady } from "./database.js";

import { saveEmbedTemplate, getSavedEmbeds, flushEmbedStorage } from "./embedStorage.js";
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
 {title:"Comunidad y eventos",description:"**/community panel** — Abre Comunidad en el dashboard para gestionar bienvenida, despedida, boosts, alianzas, invitaciones, formularios y sorteos.\n**/community test** — Envía una prueba de bienvenida, despedida, boost, bienvenida privada o registros. La prueba no sustituye la configuración real.\n**/alliances** — Abre la sección de alianzas dentro del dashboard.\n**/invites panel** o **/invites configure** — Abren el panel visual para elegir el canal, editar mensajes y activar el seguimiento. **/invites status** consulta las estadísticas.\n**/giveaway panel** — Abre el panel de sorteos. **/giveaway start** y **/giveaway end** siguen disponibles para crear o finalizar uno directamente.\n**/register** — Añade el servidor al directorio Molly Servers. **/bump** renueva su visibilidad.\n**/anonymous message** y **/suggestion idea** — Publican mensajes anónimos o envían ideas privadas, según la configuración.\n\nLos avisos de bienvenida, despedida, boosts y registros se administran desde la categoría Comunidad del dashboard."},
 {title:"Roles y asignaciones",description:"**/configure roles** — Abre la sección interactiva completa de roles. Incluye rol por etiqueta del servidor, roles por actividad, roles por reacción, asignaciones en lote, autorroles y roles permanentes.\n**Roles por reacción** — Vincula un canal, un mensaje, un emoji y un rol; los miembros podrán obtenerlo mediante la reacción configurada.\n**Roles por actividad** — Define umbrales y roles que se otorgan o retiran al alcanzar la actividad configurada.\n**Autoroles** — Selecciona roles que Molly asigna automáticamente al entrar un miembro.\n**Roles permanentes** — Guarda roles seleccionados cuando un miembro sale y los restaura cuando vuelve.\n\nPara operaciones rápidas con prefijo usa **m;roles add @rol [@usuario]** o **m;roles remove @rol1 @rol2 [@usuario]**. Si omites el usuario, la acción se aplica a los miembros que Molly pueda gestionar.\n\nMolly respeta los roles administrados, el rol más alto del bot y tu propia jerarquía. La verificación CAPTCHA tiene su configuración de roles separada en **/verification setup**."},
 {title:"Experiencia y niveles",description:"**/experience** — Abre la categoría Experiencia del dashboard.\n**/rankup panel** — Abre el panel visual de niveles, canal de anuncios y recompensas.\n**/rank** — Consulta tu nivel y XP en el servidor actual. Puedes indicar **user** para revisar a otra persona.\n**/leaderboard** — Muestra la clasificación de experiencia del servidor.\n**/rankup status** — Consulta si la obtención de XP está activa. **/rankup enable** y **/rankup disable** cambian su estado sin borrar niveles, XP ni recompensas.\n\nLos niveles y XP son independientes por servidor y usuario. Los anuncios, recompensas y multiplicadores se administran desde el panel de Experiencia."},
 {title:"Moderación y protección",description:"**/security** o **/automod** — Abren la categoría Seguridad del dashboard.\n**/mod panel** — Abre el centro visual de moderación, expedientes y registros.\n**/mod warn**, **/mod warnings**, **/mod clear-warnings**, **/mod timeout**, **/mod untimeout**, **/mod kick**, **/mod ban** y **/mod unban** — Ejecutan acciones concretas sobre miembros.\n**/mod purge** y **/mod purgeall** — Limpian mensajes según la opción seleccionada y los permisos disponibles.\n**/mod slowmode**, **/mod lock**, **/mod unlock**, **/mod nick** y **/mod reset-nick** — Administran canales y apodos.\n**/mod modlog** y **/mod case** — Configuran registros y consultan expedientes.\n**/verification panel** — Abre el panel visual de CAPTCHA, canal y roles de entrada; **/verification setup**, **/verification disable** y **/verification status** siguen disponibles como acciones concretas.\n\nLa protección automática, Honeypot y las opciones anti-raid se administran desde Seguridad. Las acciones requieren permisos específicos, jerarquía adecuada y acceso a los canales."},
 {title:"Embeds y herramientas",description:"**/tools** — Abre la categoría Herramientas del dashboard.\n**/embed** — Abre el editor visual para crear, previsualizar, guardar plantillas, cargar diseños y publicar o actualizar embeds. El selector **canal** define el destino; **id_mensaje** permite editar un embed de Molly existente.\n**/autoreact panel** — Abre las reglas visuales de autorreacción. **/autoreact add**, **/autoreact remove** y **/autoreact list** siguen disponibles para gestionar reglas concretas.\n**/counter panel** y **/counting panel** — Abren los paneles visuales de contadores y del juego de conteo. Las acciones directas **/counter create/edit/label/list/delete** y **/counting configure/status** siguen disponibles.\n**/afk-embed** — Abre tu editor personal del embed AFK.\n**m;placeholders** — Consulta las variables de los mensajes y embeds compatibles.\n**/server-info** — Muestra información general y estadísticas del servidor.\n\nMolly necesita permisos para ver el canal, enviar mensajes e insertar enlaces. Para editar un mensaje, también debe poder gestionarlo."},
 {title:"Tickets y formularios",description:"**/tickets** — Abre el editor visual de soporte. Desde allí eliges canal del panel, categoría, registros, roles de soporte, formato de nombres, embeds y tipos de ticket; también puedes publicar o actualizar el panel.\n**/apply** — Abre el gestor de formularios dentro de Comunidad. Selecciona un formulario y usa los botones para crearlo, editar preguntas, configurar, publicar, revisar respuestas o eliminarlo tras confirmar.\n\nCada formulario tiene sus propias preguntas, canales y modalidad. El servidor puede mantener varios formularios; al eliminar uno, Molly retira su panel y deja de aceptar respuestas.\n\nLos controles requieren permisos de administración o permisos de staff admitidos por el módulo. Si Molly no puede abrir un canal privado, revisa Ver canal, Administrar canales y los permisos específicos del rol de soporte."},
 {title:"Economía y actividades",description:"La economía es global por usuario: tu saldo, inventario, empleo, artículos y enfriamientos te acompañan entre servidores.\n\n**Con prefijo:** **m;balance**, **m;inventory**, **m;daily**, **m;shop**, **m;buy [id]** y **m;sell** — Consulta tu cartera, administra artículos y reclama recompensas.\n**Actividades:** **m;mine**, **m;fish**, **m;gather** y **m;archery** — Reúne recursos y recompensas.\n**Progreso:** **m;work**, **m;craft**, **m;missions**, **m;collection**, **m;use**, **m;upgrade** y **m;boost** — Gestiona empleos, recetas, misiones, colecciones, objetos y mejoras.\n\nEl prefijo por defecto es **m;**. Los objetos usan identificadores para comprar, vender o utilizar el elemento correcto. El catálogo y sus precios pueden cambiar según la configuración vigente."},
 {title:"Social, perfiles y juegos",description:"**/profile** — Consulta tu perfil o el de otra persona, con estadísticas compatibles.\n**/social** — Abre el acceso a Molly Social. Desde la web puedes personalizar biografía, estado, color y elementos visuales del perfil.\n**Interacciones** — Los comandos individuales como **/hug**, **/kiss**, **/pat**, **/cuddle**, **/wave**, **/dance** y **/highfive** envían una acción animada a otra persona cuando el contexto lo permite.\n**Acciones personales** — **/cry**, **/sleep**, **/happy** y **/confused** expresan un estado sin destinatario.\n**/race** — Permite descubrir, consultar, coleccionar y equipar razas.\n**/interactions** — Consulta las estadísticas de acciones enviadas y recibidas.\n**/wedding proponer**, **/wedding aceptar**, **/wedding rechazar** y **/wedding estado** — Gestionan propuestas y el estado de pareja.\n**/roll** — Lanza un dado con la cantidad de caras indicada.\n\nLas interacciones personales son los comandos Slash globales de Molly; algunas acciones requieren una instalación o contexto de Discord compatible. Las estadísticas sociales se reflejan en los perfiles."},
 {title:"Voz, TTS y prefijo",description:"**/voice join** — Conecta a Molly al canal de voz en el que estás, si cuenta con permisos para entrar.\n**/voice leave** — Desconecta a Molly del canal de voz.\n**/tts enable** y **/tts disable** — Activan o pausan tu lector personal.\n**/tts language** — Elige el idioma de lectura.\n**/tts voice** — Selecciona la voz disponible para tu configuración.\n**/tts status** — Consulta tus preferencias.\n**/tts test** — Envía una prueba de voz.\n**/tts info** — Muestra la guía del lector.\n**/prefix** — Consulta o cambia el prefijo de texto del servidor, si tienes permiso. Por defecto se utiliza **m;**.\n\n**Comandos con prefijo:** **m;help**, **m;profile**, **m;placeholders**, **m;afk [reason]**, **m;back**, **m;roles add**, **m;roles remove** y **m;tts**. Las acciones sociales con prefijo pueden responder al mensaje de otra persona; los nombres se escriben en inglés.\n\nSi un comando no aparece, comprueba que Molly esté instalada, que estés en el contexto correcto y que el servidor no lo haya desactivado."}
];
function buildHelpEmbed(page = 0) {
 const index=Math.max(0,Math.min(HELP_PAGES.length-1,Number(page)||0));
 const current=HELP_PAGES[index];
 return new EmbedBuilder().setTitle("Molly · "+current.title).setDescription("Una guía de Molly para descubrir las herramientas, configuraciones y atajos disponibles.\n\n"+current.description).setColor(0xE8A8D8).setThumbnail("https://molly.go.altare.global/assets/molly-banner.webp").setFooter({text:"Molly · Guía de comandos • Página "+(index+1)+" de "+HELP_PAGES.length});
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
    if (!draft.title && !draft.description && !draft.author && !draft.image && !draft.thumbnail && !draft.fields?.length) {
        embed.setDescription("Selecciona un campo en el menú y pulsa Editar campo para comenzar.");
    }
    return embed;
}
function managedEmbedActionRow() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("molly_embed_manage:edit").setLabel("Editar embed").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("molly_embed_manage:delete").setLabel("Eliminar embed").setStyle(ButtonStyle.Danger)
    );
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
    rows.push(managedEmbedActionRow());
    return rows;
}
export async function openEmbedBuilderFromDashboard(interaction, options = {}) {
    if (!interaction.guild || !interaction.memberPermissions?.has("ManageMessages")) {
        await interaction.reply({ content: "Necesitas el permiso Administrar mensajes para crear y guardar embeds.", ephemeral: true });
        return true;
    }
    await interaction.deferUpdate().catch(() => {});
    const draft = { title: "", description: "", color: "E8A8D8", author: "", authorIcon: "", authorUrl: "", footer: "", footerIcon: "", thumbnail: "", image: "", fields: [], timestamp: null, buttons: [], guildId: interaction.guildId, targetChannelId: interaction.channelId, eventPrefix: options.eventPrefix || null, selectedField: "title" };
    embedDrafts.set(interaction.user.id, draft);
    await interaction.editReply({
        content: "Configura tu embed desde este panel. Selecciona un campo y pulsa **Editar campo** para abrir su formulario. Puedes previsualizarlo, cargar o guardar plantillas y publicarlo cuando esté listo.",
        embeds: [buildDraftEmbed(draft)],
        components: embedBuilderRows(interaction.user.id, draft.selectedField, draft)
    }).catch(async () => {
        await interaction.followUp({ content: "No pude abrir el creador de embeds. Vuelve a intentarlo.", ephemeral: true }).catch(() => {});
    });
    return true;
}
function embedBuilderRows(userId, selectedField = "title", draft = {}) {
    const fields = [
        ["title","Título","Texto principal del encabezado"],
        ["description","Descripción","Contenido del embed"],
        ["color","Color","Color hexadecimal"],
        ["author","Autor","Nombre del autor"],
        ["authorIcon","Icono del autor","URL HTTPS del icono"],
        ["authorUrl","Enlace del autor","URL HTTPS opcional"],
        ["thumbnail","Miniatura","URL HTTPS de la miniatura"],
        ["image","Imagen","URL HTTPS de la imagen principal"],
        ["footer","Pie de página","Texto inferior del embed"],
        ["footerIcon","Icono del pie","URL HTTPS opcional"]
    ];
    return [
        new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
            .setCustomId("molly_embed_field:" + userId)
            .setPlaceholder("Selecciona un campo para editar")
            .addOptions(fields.map(([value,label,description])=>({value,label,description,default:value===selectedField})))),
        new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId("molly_embed:" + userId + ":edit").setLabel("Editar campo").setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId("molly_embed:" + userId + ":linkbutton").setLabel("Añadir botón").setStyle(ButtonStyle.Secondary)
        ),
        new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId("molly_embed:" + userId + ":load").setLabel("Cargar plantilla").setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId("molly_embed:" + userId + ":preview").setLabel("Vista previa").setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId("molly_embed:" + userId + ":save").setLabel("Guardar plantilla").setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId("molly_embed:" + userId + ":publish").setLabel(draft?.editMessageId ? "Publicar cambios" : "Publicar embed").setStyle(ButtonStyle.Success)
        ),
        new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId("molly_dashboard_return:tools:welcome").setLabel("Volver a Herramientas").setStyle(ButtonStyle.Secondary)
        )
    ];
}

function makeEmbedModal(userId, field, draft = {}) {
    const labels = {
        title:"el título",description:"la descripción",color:"el color",author:"el autor",
        authorIcon:"el icono del autor",authorUrl:"el enlace del autor",thumbnail:"la miniatura",
        image:"la imagen principal",footer:"el pie de página",footerIcon:"el icono del pie"
    };
    const modal = new ModalBuilder()
        .setCustomId("molly_embed_modal:" + userId + ":" + field)
        .setTitle(field === "save" ? "Guardar plantilla" : field === "linkbutton" ? "Añadir botón" : "Editar " + (labels[field] || "embed"));
    const addInput = (id,label,value,style,maxLength,placeholder="",required=false) => {
        const input = new TextInputBuilder().setCustomId(id).setLabel(label).setStyle(style).setMaxLength(maxLength).setRequired(required);
        if (placeholder) input.setPlaceholder(placeholder);
        const initial=String(value||"").slice(0,maxLength);
        if (initial) input.setValue(initial);
        modal.addComponents(new ActionRowBuilder().addComponents(input));
    };
    if (field === "save") {
        addInput("name","Nombre de la plantilla",draft.title,TextInputStyle.Short,80,"Mi plantilla de embed",true);
    } else if (field === "linkbutton") {
        addInput("label","Texto del botón","",TextInputStyle.Short,80,"Abrir página",true);
        addInput("url","Enlace HTTPS","",TextInputStyle.Short,1000,"https://ejemplo.com",true);
    } else {
        const definitions = {
            title:["Título",draft.title,TextInputStyle.Short,256,"Título del embed"],
            description:["Descripción",draft.description,TextInputStyle.Paragraph,4000,"Contenido del embed"],
            color:["Color hexadecimal",draft.color,TextInputStyle.Short,7,"#E8A8D8"],
            author:["Autor",draft.author,TextInputStyle.Short,256,"Nombre del autor"],
            authorIcon:["Icono del autor · URL HTTPS",draft.authorIcon,TextInputStyle.Short,1000,"https://..."],
            authorUrl:["Enlace del autor · URL HTTPS",draft.authorUrl,TextInputStyle.Short,1000,"https://..."],
            thumbnail:["Miniatura · URL HTTPS",draft.thumbnail,TextInputStyle.Short,1000,"https://..."],
            image:["Imagen principal · URL HTTPS",draft.image,TextInputStyle.Short,1000,"https://..."],
            footer:["Pie de página",draft.footer,TextInputStyle.Short,2048,"Texto inferior"],
            footerIcon:["Icono del pie · URL HTTPS",draft.footerIcon,TextInputStyle.Short,1000,"https://..."]
        };
        const definition=definitions[field];
        if(!definition)throw new Error("Campo de embed no válido: "+String(field));
        addInput("value",definition[0],definition[1],definition[2],definition[3],definition[4],false);
    }
    return modal;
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
                { name: "{targetName}", value: "Nombre del usuario objetivo", inline: true }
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
        if (!interaction.guild) {
            await interaction.reply({ content: "El editor de embeds solo está disponible dentro de un servidor.", ephemeral: true });
            return true;
        }
        if (!interaction.memberPermissions?.has("ManageMessages") &&
            !interaction.memberPermissions?.has("Administrator")) {
            await interaction.reply({ content: "Necesitas el permiso Administrar mensajes para crear o editar embeds.", ephemeral: true });
            return true;
        }
        const messageId = String(interaction.options.getString("message_id") || "").trim();
        const targetChannel = interaction.options.getChannel("channel") || interaction.channel;
        if (!targetChannel?.isTextBased?.() || !targetChannel.messages) {
            await interaction.reply({ content: "Selecciona un canal de texto válido para trabajar con el embed.", ephemeral: true });
            return true;
        }

        let draft;
        if (messageId) {
            const targetMessage = await targetChannel.messages.fetch(messageId).catch(() => null);
            if (!targetMessage) {
                await interaction.reply({ content: "No encontré ese mensaje en el canal seleccionado. Comprueba el ID y el canal.", ephemeral: true });
                return true;
            }
            if (targetMessage.author?.id !== interaction.client.user?.id || !targetMessage.embeds?.length) {
                await interaction.reply({ content: "Solo puedes editar un embed publicado por Molly en ese canal.", ephemeral: true });
                return true;
            }
            const source = targetMessage.embeds[0].toJSON();
            const rawColor = Number(source.color);
            const color = Number.isFinite(rawColor) ? rawColor.toString(16).padStart(6, "0").toUpperCase() : "E8A8D8";
            const buttons = (targetMessage.components || []).flatMap(row => row.components || [])
                .filter(component => Number(component.style) === ButtonStyle.Link && component.url)
                .map(component => ({ label: component.label || "Abrir enlace", url: component.url, action: "url" }))
                .slice(0, 20);
            draft = {
                title: source.title || "",
                description: source.description || "",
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
                guildId: interaction.guildId,
                targetChannelId: targetChannel.id,
                editMessageId: targetMessage.id,
                editChannelId: targetMessage.channelId,
                selectedField: "title"
            };
        } else {
            draft = {
                title: "", description: "", color: "E8A8D8", author: "", authorIcon: "", authorUrl: "",
                thumbnail: "", image: "", footer: "", footerIcon: "", fields: [], timestamp: null,
                buttons: [], guildId: interaction.guildId, targetChannelId: targetChannel.id, eventPrefix: null, selectedField: "title"
            };
        }
        embedDrafts.set(interaction.user.id, draft);
        await interaction.reply({
            content: draft.editMessageId
                ? "Editando el embed publicado. Los cambios se aplicarán al mismo mensaje cuando pulses **Publicar cambios**. Los botones de enlace existentes se conservarán."
                : "Crea tu embed desde el menú. Puedes previsualizarlo, guardar una plantilla o publicarlo en este canal.",
            embeds: [buildDraftEmbed(draft)],
            components: embedBuilderRows(interaction.user.id, draft.selectedField, draft),
            ephemeral: true
        });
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
    if (!interaction.isModalSubmit() || !String(interaction.customId || "").startsWith("molly_embed_modal:")) return false;
    const [, ownerId, field] = interaction.customId.split(":");
    if (interaction.user.id !== ownerId) {
        await interaction.reply({content:"Este formulario pertenece a otra persona.",ephemeral:true});
        return true;
    }
    const draft=embedDrafts.get(ownerId);
    if(!draft){
        await interaction.reply({content:"La sesión del editor venció. Ejecuta /embed para abrirlo de nuevo.",ephemeral:true});
        return true;
    }
    if(draft.guildId&&interaction.guildId&&String(draft.guildId)!==String(interaction.guildId)){
        await interaction.reply({content:"Este embed pertenece a otro servidor.",ephemeral:true});
        return true;
    }
    if(field==="save"){
        const name=String(interaction.fields.getTextInputValue("name")||"").trim();
        const hasContent=Boolean(draft.title||draft.description||draft.author||draft.image||draft.thumbnail||draft.fields?.length);
        if(!hasContent){
            await interaction.reply({content:"Agrega al menos un título, descripción, autor, imagen o campo antes de guardar la plantilla.",ephemeral:true});
            return true;
        }
        const saved=saveEmbedTemplate(draft.guildId||interaction.guildId,name||draft.title.slice(0,80)||"Embed de Molly",draft);
        if(!saved){
            await interaction.reply({content:"No pude guardar la plantilla. Comprueba el almacenamiento o el límite de 50 plantillas.",ephemeral:true});
            return true;
        }
        await flushEmbedStorage();
        await interaction.update({
            content:"Plantilla **"+saved.name+"** guardada correctamente en la biblioteca de este servidor.",
            embeds:[buildDraftEmbed(draft)],
            components:embedBuilderRows(ownerId,draft.selectedField,draft)
        });
        return true;
    }
    if(field==="linkbutton"){
        const label=String(interaction.fields.getTextInputValue("label")||"").trim();
        const rawUrl=String(interaction.fields.getTextInputValue("url")||"").trim();
        if(draft.buttons.length>=5){
            await interaction.reply({content:"Ya alcanzaste el máximo de cinco botones.",ephemeral:true});
            return true;
        }
        let parsed;
        try{
            parsed=new URL(rawUrl);
            if(parsed.protocol!=="https:"||!label)throw new Error("invalid");
        }catch{
            await interaction.reply({content:"Escribe un texto para el botón y una URL HTTPS válida.",ephemeral:true});
            return true;
        }
        draft.buttons.push({label:label.slice(0,80),url:parsed.toString(),action:"url"});
        await interaction.update({
            content:"Botón agregado. Puedes seguir editando, guardar la plantilla o publicar.",
            embeds:[buildDraftEmbed(draft)],
            components:embedBuilderRows(ownerId,draft.selectedField,draft)
        });
        return true;
    }
    const allowed=["title","description","color","author","authorIcon","authorUrl","thumbnail","image","footer","footerIcon"];
    if(!allowed.includes(field)){
        await interaction.reply({content:"Ese campo no está disponible en el creador.",ephemeral:true});
        return true;
    }
    let value=String(interaction.fields.getTextInputValue("value")||"").trim();
    if(value.toLocaleLowerCase("es")==="limpiar")value="";
    if(field==="color"){
        const normalized=value.replace(/^#/,"");
        if(normalized&&!/^[0-9a-f]{6}$/i.test(normalized)){
            await interaction.reply({content:"El color debe ser un hexadecimal de seis caracteres, por ejemplo #E8A8D8.",ephemeral:true});
            return true;
        }
        draft.color=normalized||"E8A8D8";
    }else if(["authorIcon","authorUrl","thumbnail","image","footerIcon"].includes(field)){
        if(!value)draft[field]="";
        else{
            try{
                const parsed=new URL(value);
                if(parsed.protocol!=="https:")throw new Error("invalid");
                draft[field]=parsed.toString();
            }catch{
                await interaction.reply({content:"El enlace debe ser una URL HTTPS válida. Deja el campo vacío para quitarlo.",ephemeral:true});
                return true;
            }
        }
    }else{
        draft[field]=value;
    }
    draft.selectedField=field;
    await interaction.update({
        content:"Campo actualizado. Puedes elegir otro campo, guardar la plantilla o publicar.",
        embeds:[buildDraftEmbed(draft)],
        components:embedBuilderRows(ownerId,field,draft)
    });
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

    if (interaction.isButton() && interaction.customId.startsWith("molly_embed_manage:")) {
        const action = interaction.customId.split(":")[1];
        const targetMessage = interaction.message;
        if (!interaction.guild || !targetMessage) {
            await interaction.reply({ content: "Esta acción solo está disponible en embeds publicados dentro de un servidor.", ephemeral: true });
            return true;
        }
        if (!interaction.memberPermissions?.has("ManageMessages") && !interaction.memberPermissions?.has("Administrator")) {
            await interaction.reply({ content: "Necesitas el permiso Administrar mensajes para modificar este embed.", ephemeral: true });
            return true;
        }
        if (targetMessage.author?.id !== interaction.client.user?.id || !targetMessage.embeds?.length) {
            await interaction.reply({ content: "Solo puedes administrar embeds publicados por Molly.", ephemeral: true });
            return true;
        }
        if (action === "delete") {
            await interaction.deferReply({ ephemeral: true });
            try {
                await targetMessage.delete();
                await interaction.editReply("Embed eliminado correctamente.");
            } catch (error) {
                console.error("[MOLLY][EMBED] No se pudo eliminar el embed:", error.message);
                await interaction.editReply("No pude eliminar el embed. Comprueba que Molly todavía tenga acceso al mensaje.");
            }
            return true;
        }
        if (action !== "edit") {
            await interaction.reply({ content: "La acción del embed no es válida.", ephemeral: true });
            return true;
        }

        const source = targetMessage.embeds[0].toJSON();
        const rawColor = Number(source.color);
        const color = Number.isFinite(rawColor) ? rawColor.toString(16).padStart(6, "0").toUpperCase() : "E8A8D8";
        const buttons = (targetMessage.components || []).flatMap(row => row.components || [])
            .filter(component => Number(component.style) === ButtonStyle.Link && component.url)
            .map(component => ({ label: component.label || "Abrir enlace", url: component.url, action: "url" }))
            .slice(0, 20);
        const draft = {
            title: source.title || "",
            description: source.description || "",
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
            guildId: interaction.guildId,
            editMessageId: targetMessage.id,
            editChannelId: targetMessage.channelId,
            selectedField: "title"
        };
        embedDrafts.set(interaction.user.id, draft);
        await interaction.reply({
            content: "Editor del embed publicado. Puedes cambiar sus campos y pulsar **Publicar cambios** para actualizar el mismo mensaje. Los botones de enlace existentes se conservarán.",
            embeds: [buildDraftEmbed(draft)],
            components: embedBuilderRows(interaction.user.id, draft.selectedField, draft),
            ephemeral: true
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
            // Loading a template must not detach an edit from its original message.
            targetChannelId: draft.targetChannelId || draft.editChannelId || interaction.channelId,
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
        if (interaction.user.id !== ownerId) { await interaction.reply({ content: "Este creador no es tuyo.", ephemeral: true }); return true; }
        const draft = embedDrafts.get(ownerId);
        if (!draft) { await interaction.reply({ content: "La sesión venció. Abrí /embed otra vez.", ephemeral: true }); return true; }
        const allowed = ["title","description","color","author","authorIcon","authorUrl","thumbnail","image","footer","footerIcon"];
        if (!allowed.includes(interaction.values[0])) { await interaction.reply({ content: "Ese campo no está disponible.", ephemeral: true }); return true; }
        draft.selectedField = interaction.values[0];
        await interaction.update({ embeds: [buildDraftEmbed(draft)], components: embedBuilderRows(ownerId, draft.selectedField, draft) });
        return true;
    }
    if (interaction.isButton() && interaction.customId.startsWith("molly_embed:")) {
        const [, ownerId, action] = interaction.customId.split(":");
        if (interaction.user.id !== ownerId) { await interaction.reply({ content: "Este creador no es tuyo.", ephemeral: true }); return true; }
        const draft = embedDrafts.get(ownerId);
        if (!draft) { await interaction.reply({ content: "La sesión venció. Abrí /embed otra vez.", ephemeral: true }); return true; }
        if (action === "edit") {
            const field=draft.selectedField||"title";
            try {
                await interaction.showModal(makeEmbedModal(ownerId,field,draft));
            } catch(error) {
                console.error("[MOLLY][EMBED] No se pudo abrir el formulario de edición:",error.message);
                await interaction.reply({content:"No pude abrir el formulario de edición. Vuelve a intentarlo.",ephemeral:true}).catch(()=>{});
            }
            return true;
        }
        if (action === "save") {
            const hasContent=Boolean(draft.title||draft.description||draft.author||draft.image||draft.thumbnail||draft.fields?.length);
            if(!hasContent){
                await interaction.reply({content:"Agrega al menos un título, descripción, autor, imagen o campo antes de guardar.",ephemeral:true});
                return true;
            }
            try {
                await interaction.showModal(makeEmbedModal(ownerId,"save",draft));
            } catch(error) {
                console.error("[MOLLY][EMBED] No se pudo abrir el formulario de guardado:",error.message);
                await interaction.reply({content:"No pude abrir el formulario para guardar la plantilla.",ephemeral:true}).catch(()=>{});
            }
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
            if(draft.buttons.length>=5){
                await interaction.reply({content:"Ya alcanzaste el máximo de cinco botones.",ephemeral:true});
                return true;
            }
            try {
                await interaction.showModal(makeEmbedModal(ownerId,"linkbutton",draft));
            } catch(error) {
                console.error("[MOLLY][EMBED] No se pudo abrir el formulario del botón:",error.message);
                await interaction.reply({content:"No pude abrir el formulario del botón. Vuelve a intentarlo.",ephemeral:true}).catch(()=>{});
            }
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
                if (draft.editMessageId) {
                    const targetMessage = await targetChannel.messages.fetch(String(draft.editMessageId)).catch(() => null);
                    if (!targetMessage || targetMessage.author?.id !== interaction.client.user?.id || !targetMessage.embeds?.length) {
                        throw new Error("El mensaje ya no existe o no es un embed administrado por Molly.");
                    }
                    await targetMessage.edit(payload);
                } else {
                    await targetChannel.send(payload);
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
                content: draft.editMessageId ? "Embed actualizado correctamente en su mensaje original." : "Embed publicado correctamente en <#" + String(draft.targetChannelId || interaction.channelId) + ">.",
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
