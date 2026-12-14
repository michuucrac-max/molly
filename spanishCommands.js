// Localización de comandos Slash de Molly al español.
// Las claves internas se restauran en cada interacción para no modificar los controladores.
const COMMAND_NAMES_ES = {
 help:"ayuda", dashboard:"panel", embed:"crear-embed", autoreact:"autorreaccion", tts:"tts",
 verification:"verificacion", "bump-reminder":"recordatorio-bump", register:"registrar",
 bump:"destacar-servidor", profile:"perfil", "profile-customize":"personalizar-perfil",
 voice:"voz", invite:"invitar", leaderboard:"clasificacion", ping:"latencia",
 placeholders:"variables", "upload-file":"subir-archivo", "security-config":"configurar-seguridad",
 "tag-role":"rol-etiqueta", rankup:"niveles", interactionrole:"rol-reaccion",
 giveaway:"sorteo", community:"comunidad", "community-test":"probar-comunidad",
 security:"seguridad", experience:"experiencia", server:"servidor", tools:"herramientas",
 "economy-dashboard":"panel-economia", social:"social", "social-config":"configurar-social",
 "welcome-settings":"configurar-bienvenida",
 "goodbye-settings":"configurar-despedida",
 "private-welcome-settings":"configurar-bienvenida-privada",
 "boost-settings":"configurar-boosts",
 "logs-settings":"configurar-registros",
 "roles-settings":"configurar-roles",
 "reaction-roles":"roles-por-reaccion",
 "activity-roles":"roles-por-actividad",
 "tag-roles":"roles-por-etiqueta",
 "self-roles":"autorroles",
 "security-settings":"ajustes-seguridad",
 "captcha-settings":"ajustes-captcha",
 "honeypot-settings":"ajustes-honeypot",
 "automod-settings":"ajustes-automod",
 "moderation-settings":"ajustes-moderacion",
 "levels-settings":"ajustes-niveles",
 "community-settings":"ajustes-comunidad",
 "giveaway-settings":"ajustes-sorteos",
 "tools-settings":"ajustes-herramientas",
 "tickets-settings":"ajustes-tickets",
 "server-settings":"ajustes-servidor",
 "economy-settings":"ajustes-economia",
 "revival-settings":"ajustes-reactivacion",
 "bump-settings":"ajustes-bump",
 "afk-embed":"ajustes-embed-afk",

 automation:"automatizaciones",
 "molly-customize":"personalizar-molly", prefix:"prefijo", "server-info":"info-servidor", automod:"moderacion-automatica",
 automessage:"respuestas-automaticas", apply:"postulaciones", invites:"invitaciones", automod:"moderacion-automatica",
 market:"mercado", bank:"banco", craft:"fabricar", missions:"misiones", collection:"coleccion", upgrade:"mejorar", boost:"potenciadores", work:"trabajo",
 crime:"mision", prank:"travesura", courier:"encargo", vault:"boveda", museum:"museo",
 mine:"minar", fish:"pescar", gather:"recolectar", shop:"tienda", buy:"comprar",
 sell:"vender", daily:"diario", balance:"saldo", inventory:"inventario",
 wordgame:"juego-palabras", archery:"tiro-arco", "coin-leaderboard":"clasificacion-economia",
 roll:"dado", interactions:"interacciones", wedding:"boda", race:"raza",
 mod:"moderacion", purge:"limpiar", purgeall:"limpiar-todo", counter:"contador",
 counting:"conteo", "server-info":"info-servidor", tickets:"tickets", roles:"roles",
 "bump-reminder":"recordatorio-bump"
};

const SUBCOMMAND_NAMES_ES = {
  create:"crear", edit:"editar", delete:"eliminar", remove:"quitar", add:"agregar",
  configure:"configurar", setup:"preparar", status:"estado", list:"listar", start:"iniciar", stop:"detener", settings:"ajustes", end:"finalizar",
  view:"ver", open:"abrir", set:"establecer", disable:"desactivar", enable:"activar",
  join:"entrar", leave:"salir", warn:"advertir", warnings:"advertencias",
  "clear-warnings":"limpiar-advertencias", timeout:"silenciar-temporalmente",
  untimeout:"quitar-silencio", kick:"expulsar", ban:"banear", unban:"desbanear",
  slowmode:"modo-lento", lock:"bloquear", unlock:"desbloquear", nick:"apodo",
  "reset-nick":"restablecer-apodo", "role-add":"agregar-rol", "role-remove":"quitar-rol",
  modlog:"canal-registros", case:"caso", panel:"panel", apply:"solicitar",
  resign:"renunciar", shift:"turno", propose:"proponer", accept:"aceptar",
  decline:"rechazar", language:"idioma", voice:"voz", test:"probar", "reward-add":"agregar-recompensa", "reward-remove":"quitar-recompensa",
  multiplier:"multiplicador", "multiplier-off":"quitar-multiplicador", recover:"recuperar",
  revival:"reactivar-chat", bump:"recordatorio-bump", channel:"canal",
  market:"mercado", rod:"caña", pickaxe:"pico", fishing:"pesca", luck:"suerte", speak:"hablar",
  archery:"tiro-arco", wordgame:"juego-palabras", equip:"equipar", info:"informacion", publish:"publicar",
  balance:"saldo", inventory:"inventario", shop:"tienda", buy:"comprar", sell:"vender",
  daily:"diario", mine:"minar", fish:"pescar", gather:"recolectar", bank:"banco", craft:"fabricar", missions:"misiones", recipes:"recetas", make:"crear", deposit:"depositar", withdraw:"retirar", claim:"reclamar", collection:"coleccion", use:"usar", list:"listar",

};

const OPTION_NAMES_ES = {
  user:"usuario", user_id:"id_usuario", usuario:"usuario", role:"rol", rol:"rol",
  reason:"motivo", channel:"canal", channel_id:"id_canal", channel_type:"tipo_canal",
  message:"mensaje", message_id:"id_mensaje", amount:"cantidad", number:"numero",
  minutes:"minutos", duration_minutes:"duracion_minutos", seconds:"segundos", days:"dias",
  type:"tipo", label:"etiqueta", category:"categoria", prize:"premio", winners:"ganadores",
  blocked_words:"palabras_bloqueadas", capitalisation:"mayusculas", timeout:"tiempo_silencio",
  max_messages:"max_mensajes", history_days:"dias_historial", honeypot_channel:"canal_trampa",
  honeypot_action:"accion_trampa", anti_spam:"antispam", temporary_role:"rol_temporal",
  final_role:"rol_final", remove_role:"rol_a_quitar", style:"metodo", start_number:"numero_inicial",
  embed_title:"titulo_embed", embed_description:"descripcion_embed", multiplier:"multiplicador",
  area:"zona", side:"lado", enable:"activar", enabled:"activo", file:"archivo",
  permissions:"permisos", form:"formulario", phrase:"frase", response:"respuesta",
  idea:"idea", job:"trabajo", item:"articulo", winners:"ganadores", event:"evento", join_message:"mensaje_bienvenida", leave_message:"mensaje_despedida", new_prefix:"nuevo_prefijo", links:"enlaces", mentions:"menciones", spam:"spam", slot:"espacio", word:"palabra", title:"titulo", description:"descripcion", nickname:"apodo", level:"nivel", value:"valor", count:"cantidad", recipient:"destinatario", sides:"caras",
  emoji:"emoji", duration:"duracion", target:"destino", role_id:"id_rol", recipe:"receta", period:"periodo", text:"texto", text_channel:"canal_texto", voice_channel:"canal_voz", language:"idioma", voice:"voz", speed:"velocidad", volume:"volumen",
  channel_id:"id_canal", bot_id:"id_bot", "bot-id":"id-bot", "message_id":"id_mensaje", bag:"bolsa", catalog:"catalogo", collection:"coleccion", counting:"conteo", luck:"suerte", pickaxe:"pico", rod:"cana", start_number:"numero_inicial", job:"trabajo", work:"trabajo", market:"mercado", fishing:"pesca", archery:"tiro_arco", bow:"arco", area:"zona", bot_id:"id_bot", form:"formulario", item:"articulo", shift:"turno", resign:"renunciar", review:"revisar", nick:"apodo", modlog:"canal_registros", status:"estado", number:"numero", sides:"caras", collection:"coleccion", catalog:"catalogo"
};

const CHOICE_NAMES_ES = {
  Text:"Texto", Voice:"Voz", Spanish:"Español", English:"Inglés", Japanese:"Japonés", Portuguese:"Portugués", French:"Francés", German:"Alemán", "Forum (Community-enabled servers)":"Foro (servidores con Comunidad)",
  Members:"Miembros", People:"Personas", Bots:"Bots", "Banned members":"Miembros baneados",
  "Members with a role":"Miembros con un rol", Recommended:"Recomendados",
  Administrator:"Administrador", "Private code":"Código privado", "Math challenge":"Desafío matemático",
  "Button challenge":"Desafío con botones", "Welcome":"Bienvenida", "Goodbye":"Despedida",
  "Private welcome":"Bienvenida privada", Logs:"Registros", Boost:"Impulso",
  Maid:"Doncella", Blacksmith:"Herrero", Baker:"Panadero", Farmer:"Granjero",
  Gardener:"Jardinero", Courier:"Mensajero", Barista:"Barista", Librarian:"Bibliotecario",
  Tailor:"Sastre", Florist:"Florista", Surface:"Superficie", "Silver Caverns":"Cavernas plateadas",
  River:"Río", "Mirror Lake":"Lago Espejo", "Deep Sea":"Abismo Lunar",
  "Galería superficial":"Galería superficial", "Cavernas plateadas":"Cavernas plateadas",
  "Núcleo antiguo":"Núcleo antiguo", "Río de los Sauces":"Río de los Sauces",
  "Lago Espejo":"Lago Espejo", "Abismo Lunar":"Abismo Lunar",
  Bienvenida:"Bienvenida", Despedida:"Despedida", "Bienvenida privada":"Bienvenida privada",
  Registros:"Registros", "Código privado":"Código privado", "Desafío matemático":"Desafío matemático",
  "Doncella":"Doncella", "Herrero":"Herrero", "Panadero":"Panadero", "Jardinero":"Jardinero",
  "Mensajero":"Mensajero", "Barista":"Barista", "Bibliotecario":"Bibliotecario",
  "Sastre":"Sastre", "Florista":"Florista"
};

const ROOT_DESCRIPTIONS_ES = {
  set:"Abre los ajustes de bienvenida, despedida, boosts, roles y seguridad del servidor.",
  help:"Abre la guia de comandos y funciones de Molly.",
  dashboard:"Abre el panel privado para administrar Molly en este servidor.",
  roles:"Asigna o retira roles a una persona o a todos los miembros.",
  profile:"Consulta tu perfil o el de otra persona.",
  mod:"Administra advertencias, sanciones, canales y registros.",
  community:"Configura la comunidad y prueba sus eventos.",
  "community-test":"Envia una prueba de un evento de comunidad.",
  "afk-embed":"Abre el editor del embed que se publica al activar AFK.",
  social:"Abre el espacio Social de Molly."
};

const reverse = object => Object.fromEntries(Object.entries(object).filter(([key,value])=>key !== value).map(([key,value])=>[value,key]));
const COMMAND_NAMES_CANONICAL = reverse(COMMAND_NAMES_ES);
const OPTION_NAMES_CANONICAL = reverse(OPTION_NAMES_ES);
const SUBCOMMAND_NAMES_CANONICAL = reverse(SUBCOMMAND_NAMES_ES);

const COMMAND_LABELS_ES = {
  help:"la ayuda y la guía", dashboard:"el panel de administración", embed:"los mensajes y embeds",
  autoreact:"las autorreacciones", verification:"la verificación", "bump-reminder":"los recordatorios de bump",
  register:"el registro del servidor", bump:"los bumps del directorio", profile:"los perfiles", voice:"la conexión de voz",
  invite:"las invitaciones", leaderboard:"la clasificación", ping:"la latencia", placeholders:"las variables disponibles",
  "upload-file":"la subida de archivos", "security-config":"la seguridad del servidor", "tag-role":"los roles por etiqueta",
  rankup:"los niveles y recompensas", interactionrole:"los roles por reacción", giveaway:"los sorteos",
  community:"la comunidad", "community-test":"las pruebas de eventos", security:"el centro de seguridad",
  experience:"la experiencia", server:"la configuración del servidor", tools:"las herramientas",
  "economy-dashboard":"el panel de economía", social:"el espacio Social", automessage:"las respuestas automáticas",
  apply:"los formularios de postulación", invites:"el seguimiento de invitaciones", market:"el mercado",
  interactions:"las estadísticas de interacciones", wedding:"las bodas", roll:"los dados", tts:"el lector de voz",
  mod:"la moderación", purge:"la limpieza de mensajes", purgeall:"la limpieza completa de mensajes",
  counter:"los contadores del servidor", counting:"el juego de conteo", "server-info":"la información del servidor",
  balance:"consultar tu saldo", inventory:"consultar tu inventario", wordgame:"el juego de palabras",
  mine:"la minería", archery:"el tiro con arco", fish:"la pesca", gather:"la recolección de recursos",
  shop:"la tienda", buy:"las compras", sell:"las ventas", daily:"las recompensas diarias",
  "coin-leaderboard":"la clasificación de monedas", bank:"tu banco", deposit:"los depósitos",
  withdraw:"los retiros", craft:"la fabricación de objetos", recipes:"las recetas",
  make:"la creación de objetos", missions:"las misiones", view:"la consulta de información",
  claim:"el reclamo de recompensas", period:"la selección de períodos", collection:"tu colección",
  use:"el uso de artículos", upgrade:"las mejoras", rod:"la caña de pescar", pickaxe:"el pico",
  bag:"tu bolsa", bow:"tu arco", boost:"los potenciadores", luck:"la suerte", fishing:"la pesca",
  work:"el trabajo y los empleos", race:"tus razas", "profile-customize":"la personalización de tu perfil",
  "molly-customize":"la apariencia de Molly", automod:"la moderación automática", tickets:"los tickets",
  rank:"consultar tu rango y experiencia", alliances:"la configuración de alianzas del servidor",
  anonymous:"los mensajes anónimos", suggestion:"enviar sugerencias al equipo de Molly",
  roles:"la gestión de roles", "social-config":"la configuración de Social", anonymous:"los mensajes anónimos",
  suggestion:"las sugerencias", prefix:"el prefijo del servidor",
  hug:"enviar abrazos", kiss:"enviar besos", pat:"acariciar", cuddle:"acurrucarse",
  slap:"enviar una bofetada de broma", handhold:"tomar de la mano", bite:"dar un mordisquito de broma",
  poke:"dar un toque", wave:"saludar", dance:"bailar", blush:"sonrojarse", cry:"expresar tristeza",
  smile:"sonreír", bonk:"dar un golpecito de broma", cheer:"animar", laugh:"reír", wink:"guiñar",
  nom:"compartir comida", love:"enviar cariño", boop:"dar un toquecito", comfort:"consolar",
  celebrate:"celebrar", salute:"saludar formalmente", welcome:"dar la bienvenida", thank:"agradecer",
  highfive:"chocar los cinco", spin:"girar", carry:"cargar", feed:"alimentar", shrug:"encogerse de hombros",
  facepalm:"llevarse la mano a la frente", stare:"mirar fijamente", handshake:"dar la mano",
  fistbump:"chocar los puños", nuzzle:"rozar la nariz", pout:"hacer puchero", nod:"asentir",
  clap:"aplaudir", happy:"expresar alegría", confused:"expresar confusión", scared:"expresar miedo",
  sleep:"dormir"
};
function localizedDescription(name, kind) {
  const canonical = String(name || "");
  if (kind === "option") {
    const label = OPTION_NAMES_ES[canonical] || canonical.replace(/[-_]/g, " ");
    return "Indica " + label + " para esta acción.";
  }
  if (kind === "subcommand") {
    const label = SUBCOMMAND_NAMES_ES[canonical] || canonical.replace(/[-_]/g, " ");
    return "Permite " + label + " dentro de este comando.";
  }
  return COMMAND_LABELS_ES[canonical] ? "Herramienta de Molly para " + COMMAND_LABELS_ES[canonical] + "." : "Ejecuta una función de Molly.";
}

function localizeOptions(options = []) {
  for (const option of options) {
    const originalName = String(option.name || "");
    if (option.type === 1 || option.type === 2) {
      option.name = SUBCOMMAND_NAMES_CANONICAL[originalName] || originalName;
      option.description = localizedDescription(option.name, "subcommand");
    } else {
      option.name = OPTION_NAMES_ES[originalName] || originalName;
      option.description = localizedDescription(originalName, "option");
    }
    if (Array.isArray(option.choices)) {
      for (const choice of option.choices) {
        choice.name = CHOICE_NAMES_ES[choice.name] || choice.name;
      }
    }
    if (Array.isArray(option.options)) localizeOptions(option.options);
  }
}

export function localizeSlashCommand(command) {
  const localized = structuredClone(command);
  // Los nombres Slash se conservan en inglés; solo se localizan descripciones y campos visibles.
  const originalName = String(localized.name || "");
  localized.name = originalName;
  localized.description = ROOT_DESCRIPTIONS_ES[localized.name] || localizedDescription(localized.name, "command");
  if (Array.isArray(localized.options)) localizeOptions(localized.options);
  return localized;
}

const PREFIX_COMMAND_NAMES_ES = {
  ayuda:"help", perfil:"profile", variables:"placeholders", rango:"rank", niveles:"rank", clasificacion:"top", prefijo:"prefix", "subir-archivo":"uploadfile", archivo:"fileurl", moderacion:"mod",
  diario:"daily", saldo:"balance", inventario:"inventory", trabajo:"work", banco:"bank", fabricar:"craft", misiones:"missions", coleccion:"collection", usar:"use", razas:"race", esencia:"race", boda:"wedding", "personalizar-perfil":"profile-customize",
  minar:"mine", pescar:"fish", recolectar:"gather", tienda:"shop", comprar:"buy",
  vender:"sell", mercado:"market", "juego-palabras":"wordgame", 
  "tiro-arco":"archery", interacciones:"interactions", raza:"race", dado:"roll", latencia:"ping", invitar:"invite", economia:"economy", potenciadores:"boost", mejorar:"upgrade",
  toquecito:"boop", abrazar:"hug", abrazo:"hug", abrazos:"hug", besar:"kiss", beso:"kiss", besos:"kiss", acariciar:"pat", caricia:"pat", acurrucar:"cuddle", bofetada:"slap",
  "tomar-mano":"handhold", morder:"bite", tocar:"poke", saludar:"wave", bailar:"dance",
  sonrojarse:"blush", llorar:"cry", sonreir:"smile", golpecito:"bonk", animar:"cheer",
  reir:"laugh", "guiñar":"wink", "compartir-comida":"nom", "dar-carino":"love",
  consolar:"comfort", celebrar:"celebrate", "saludar-formal":"salute", bienvenida:"welcome",
  agradecer:"thank", "chocar-cinco":"highfive", girar:"spin", cargar:"carry", alimentar:"feed",
  "encogerse-hombros":"shrug", "palma-frente":"facepalm", "mirar-fijo":"stare",
  "dar-mano":"handshake", "chocar-punos":"fistbump", "rozar-nariz":"nuzzle",
  "hacer-puchero":"pout", asentir:"nod", aplaudir:"clap", alegrarse:"happy",
  confundirse:"confused", asustarse:"scared", dormir:"sleep", acurrucarse:"cuddle",
  "destacar-servidor":"bump", "recordatorio-bump":"bump-reminder", recordatorio:"bump-reminder", "bump-reminder":"bump-reminder", "recompensa-monedas":"coin-daily", "clasificacion-economia":"coin-leaderboard",
  voz:"voice", volver:"back", "info-servidor":"server-info", "ajustes-embed-afk":"afk-embed", "mision":"crime", "travesura":"prank", "encargo":"courier", "boveda":"vault", "museo":"museum", anonimo:"anonymous", sugerencia:"suggestion"
};

const PREFIX_SUBCOMMANDS_ES = {
  depositar:"deposit", retirar:"withdraw", recetas:"recipes", crear:"make", reclamar:"claim", ver:"view", semanal:"weekly", semanales:"weekly",
  solicitar:"apply", turno:"shift", caña:"rod", pico:"pickaxe", bolsa:"bag", arco:"bow", suerte:"luck", pesca:"fishing", "tiro-arco":"archery", saldo:"balance", inventario:"inventory", tienda:"shop", comprar:"buy", vender:"sell", diario:"daily", minar:"mine", pescar:"fish", recolectar:"gather", mercado:"market",
  "agregar-recompensa":"reward-add",
  "quitar-recompensa":"reward-remove", activar:"enable", desactivar:"disable", idioma:"language", voz:"voice", estado:"status", probar:"test", catalogo:"catalog", girar:"roll", equipar:"equip", proponer:"propose", aceptar:"accept", rechazar:"decline",
  "quitar-multiplicador":"multiplier-off",
  establecer:"set",
  agregar:"add",
  eliminar:"delete",
  quitar:"remove",
  listar:"list",
  estado:"status",
  configurar:"configure",
  prueba:"test"
};

const PREFIX_COMMAND_NAMES_NORMALIZED = Object.fromEntries(Object.entries(PREFIX_COMMAND_NAMES_ES).map(([key,value])=>[key.normalize("NFD").replace(/[\u0300-\u036f]/g,""),value]));
export function normalizePrefixCommandName(value) {
  const original=String(value||"").trim().toLowerCase();
  const normalized=original.normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  return PREFIX_COMMAND_NAMES_ES[original] || PREFIX_COMMAND_NAMES_NORMALIZED[normalized] || normalized;
}

const JOB_NAMES_ES = {
  doncella:"maid", herrero:"blacksmith", panadero:"baker", jardinero:"gardener",
  mensajero:"courier", barista:"barista", bibliotecario:"librarian", sastre:"tailor", florista:"florist"
};
const MINING_AREAS_ES = {superficie:"surface", cavernas:"cavern", nucleo:"core"};
const FISHING_AREAS_ES = {rio:"river", lago:"lake", abismo:"deep"};

export function normalizePrefixArguments(commandName, args = []) {
  if (!Array.isArray(args) || !args.length) return args;
  const canonical=normalizePrefixCommandName(commandName);
  const allowed = new Set(["rankup","embed","community","mod","work","upgrade","boost","economy","mine","fish","bank","craft","missions","race","tts","wedding"]);
  if (!allowed.has(canonical)) return args;
  const copy=[...args];
  copy[0]=PREFIX_SUBCOMMANDS_ES[String(copy[0]||"").toLowerCase()] || copy[0];
  if(canonical==="work" && copy[0]==="apply" && copy[1]){
    copy[1]=JOB_NAMES_ES[String(copy[1]).toLowerCase()] || copy[1];
  }
  if(canonical==="mine" && copy[0])copy[0]=MINING_AREAS_ES[String(copy[0]).toLowerCase()] || copy[0];
  if(canonical==="fish" && copy[0])copy[0]=FISHING_AREAS_ES[String(copy[0]).toLowerCase()] || copy[0];
  return copy;
}

const OPTION_GETTERS = new Set([
  "getString","getInteger","getNumber","getBoolean","getUser","getMember",
  "getChannel","getRole","getAttachment","getMentionable"
]);

export function normalizeSpanishCommandInteraction(interaction) {
  if (!interaction || interaction.__mollySpanishCommandNormalized) return;
  const localizedName = String(interaction.commandName || "");
  const canonicalName = COMMAND_NAMES_CANONICAL[localizedName] || localizedName;
  if (canonicalName !== localizedName) {
    Object.defineProperty(interaction, "commandName", { value: canonicalName, configurable: true });
  }

  const options = interaction.options;
  if (options && !interaction.__mollySpanishOptionsNormalized) {
    const proxy = new Proxy(options, {
      get(target, property) {
        if (OPTION_GETTERS.has(property)) {
          return (name, ...args) => target[property](OPTION_NAMES_ES[String(name)] || name, ...args);
        }
        if (property === "getSubcommand" || property === "getSubcommandGroup") {
          return (...args) => {
            const value = target[property](...args);
            return SUBCOMMAND_NAMES_CANONICAL[value] || value;
          };
        }
        if (property === "getFocused") {
          return (...args) => {
            const focused = target.getFocused(...args);
            if (focused && typeof focused === "object" && focused.name) {
              return { ...focused, name: OPTION_NAMES_CANONICAL[focused.name] || focused.name };
            }
            return focused;
          };
        }
        const value = Reflect.get(target, property, target);
        return typeof value === "function" ? value.bind(target) : value;
      }
    });
    Object.defineProperty(interaction, "options", { value: proxy, configurable: true });
    Object.defineProperty(interaction, "__mollySpanishOptionsNormalized", { value: true, configurable: true });
  }
  Object.defineProperty(interaction, "__mollySpanishCommandNormalized", { value: true, configurable: true });
}
