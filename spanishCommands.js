// Localización de comandos Slash de Bixie al español.
// Las claves internas se restauran en cada interacción para no modificar los controladores.
const COMMAND_NAMES_ES = {
 help:"ayuda", dashboard:"panel", embed:"crear-embed", autoreact:"autorreaccion", report:"reportar", tts:"tts",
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
 "bixie-customize":"personalizar-bixie", prefix:"prefijo", "server-info":"info-servidor", automod:"moderacion-automatica",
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

  anonymous:"anonimos", autoreply:"respuestas-auto", museum:"museo", "community-roles":"roles-comunidad",
  suggestions:"sugerencias", welcome:"bienvenida", goodbye:"despedida", "private-welcome":"bienvenida-privada",
  boost:"boosts", logs:"registros", security:"seguridad", captcha:"captcha", honeypot:"honeypot",
  automod:"automod", levels:"niveles", tickets:"tickets", economy:"economia", server:"servidor",
  alliances:"alianzas", counters:"contadores", counting:"conteo", invitations:"invitaciones",
  forms:"formularios", giveaway:"sorteos", roles:"roles-servidor",
};

const OPTION_NAMES_ES = {
  name:"nombre", category_id:"id_categoria", date:"fecha",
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
  idea:"idea", job:"trabajo", item:"articulo", winners:"ganadores", event:"evento", join_message:"mensaje_bienvenida", leave_message:"mensaje_despedida", response_channel:"canal_respuestas", new_prefix:"nuevo_prefijo", links:"enlaces", mentions:"menciones", spam:"spam", slot:"espacio", word:"palabra", title:"titulo", description:"descripcion", nickname:"apodo", level:"nivel", value:"valor", count:"cantidad", recipient:"destinatario", sides:"caras",
  emoji:"emoji", names:"nombres", all:"todos", image_url:"url_imagen", symbol:"simbolo", duration:"duracion", target:"destino", role_id:"id_rol", recipe:"receta", period:"periodo", text:"texto", text_channel:"canal_texto", voice_channel:"canal_voz", language:"idioma", voice:"voz", speed:"velocidad", volume:"volumen",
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
  report:"Envía un reporte privado al equipo de moderación.",
  auction:"Consulta o administra las subastas de objetos de este servidor.",
  apply:"Crea y administra los formularios del servidor: canales, modalidad, preguntas, publicación y revisión.",
  configure:"Abre el editor unificado para cambiar los ajustes de comunidad, seguridad, niveles, tickets, economía y otras funciones del servidor.",
  help:"Consulta la guía de comandos y descubre cómo usar cada función.",
  dashboard:"Abre el panel privado para configurar las funciones de este servidor.",
  embed:"Abre el editor interactivo para crear, previsualizar, guardar plantillas, publicar o actualizar embeds.",
  mod:"Abre las herramientas de moderación: advertencias, timeout, expulsión, baneo, roles, canales, expedientes y AutoMod.",
  role:"Abre todos los ajustes de roles: etiquetas, actividad, reacciones, asignaciones, autoroles y roles permanentes.",
  autoreact:"Configura emojis que Bixie añadirá al detectar palabras o frases en los mensajes.",
  verification:"Administra verificadores CAPTCHA independientes: canal, método, roles, condiciones de acceso, mensajes y paneles para cada flujo.",
  "bump-reminder":"Consulta cuándo corresponde el próximo recordatorio de bump de este servidor.",
  register:"Añade este servidor al directorio público de comunidades Bixie Servers.",
  bump:"Destaca la ficha de este servidor en Bixie Servers para darle más visibilidad.",
  profile:"Muestra tu perfil público o el de otra persona y sus estadísticas.",
  voice:"Conecta Bixie a tu canal de voz o desconéctalo; la conexión se controla con join y leave.",
  "voice-rooms":"Publica el panel en el chat de un canal de voz para crear salas temporales.",
  babel:"Publica la Torre de Babel global para que todos los miembros añadan bloques con mensajes.",
  "role-schedule":"Programa la entrega de un rol en una fecha, a todo el servidor o a un miembro concreto.",
  invite:"Genera un enlace para invitar a Bixie con permisos recomendados o de administrador.",
  leaderboard:"Muestra la clasificación de miembros de este servidor según su nivel y experiencia.",
  rank:"Consulta tu nivel y experiencia, o los de otro miembro de este servidor.",
  ping:"Muestra la latencia actual de Bixie y su conexión con Discord.",
  placeholders:"Lista las variables que puedes insertar en mensajes y embeds automáticos.",
  "upload-file":"Adjunta un archivo y recibe un enlace de Discord para compartirlo.",
  "security-config":"Configura el canal Honeypot, su acción automática y los filtros antispam del servidor; consulta el estado general en /security.",
  "tag-role":"Configura el rol que Bixie asigna al detectar una etiqueta de servidor.",
  rankup:"Activa o pausa la obtención de XP y consulta el estado del sistema de niveles.",
  interactionrole:"Abre el gestor de roles por reacción para crear, consultar o retirar reglas.",
  giveaway:"Crea sorteos, permite participar mediante botones y finaliza sorteos activos.",
  alliances:"Abre los ajustes para recibir y gestionar solicitudes de alianzas con otros servidores.",
  community:"Abre las herramientas de comunidad y permite probar los eventos configurados.",
  security:"Abre el centro de seguridad para revisar CAPTCHA, AutoMod, Honeypot y moderación.",
  experience:"Abre los ajustes de experiencia, niveles, anuncios de subida y recompensas.",
  server:"Abre las herramientas de ficha pública, visibilidad y bumps de este servidor.",
  tools:"Abre las herramientas de embeds, contadores y autorreacciones del servidor.",
  "economy-dashboard":"Abre los ajustes del mercado y de las funciones de la economía global.",
  economy:"Abre tu economía global: saldo, inventario, tienda, banco, trabajos, misiones y colecciones.",
  social:"Abre Social para consultar perfiles, conexiones e interacciones.",
  "welcome-settings":"Configura el canal, el mensaje y el rol que Bixie usa al recibir miembros.",
  "goodbye-settings":"Configura el canal y el mensaje que Bixie publica cuando alguien se va.",
  "private-welcome-settings":"Edita el mensaje privado que Bixie envía a los nuevos miembros.",
  "boost-settings":"Configura los avisos y las recompensas que se envían cuando alguien impulsa el servidor.",
  "logs-settings":"Selecciona el canal donde Bixie registrará los eventos del servidor.",
  "roles-settings":"Abre la configuración de roles automáticos y roles asignables.",
  "reaction-roles":"Configura roles que los miembros obtienen o pierden al reaccionar a mensajes.",
  "activity-roles":"Configura roles que se asignan según la actividad de los miembros.",
  "tag-roles":"Configura la asignación de roles según las etiquetas del servidor.",
  "self-roles":"Configura los roles que los miembros pueden asignarse por sí mismos.",
  "security-settings":"Abre los ajustes de protección y seguridad de este servidor.",
  "captcha-settings":"Configura el desafío CAPTCHA y los roles del proceso de verificación.",
  "honeypot-settings":"Configura el canal señuelo y la acción que Bixie aplicará al detectar actividad.",
  "automod-settings":"Configura los filtros automáticos de contenido, spam, enlaces e invitaciones.",
  "moderation-settings":"Abre las herramientas de moderación, protección contra raids y registros.",
  "levels-settings":"Configura la experiencia, los anuncios de nivel y las recompensas por nivel.",
  "community-settings":"Abre los ajustes de bienvenida, despedida, boosts y otras funciones comunitarias.",
  "giveaway-settings":"Abre las herramientas para crear y administrar sorteos.",
  "tools-settings":"Abre los ajustes de embeds, contadores y autorreacciones.",
  "tickets-settings":"Configura los paneles de tickets, categorías, permisos y equipo de soporte.",
  "server-settings":"Configura la ficha pública del servidor y sus recordatorios.",
  "economy-settings":"Abre los ajustes del mercado y de las funciones económicas.",
  "revival-settings":"Configura los avisos que ayudan a reactivar un chat inactivo.",
  "bump-settings":"Configura los recordatorios que Bixie envía después de un bump.",
  "afk-embed":"Edita el embed personalizado que Bixie publica cuando activas el modo AFK.",
  automation:"Configura los avisos para reactivar el chat y los recordatorios de bump.",
  prefix:"Consulta o cambia el prefijo de comandos de este servidor.",
  "server-info":"Muestra información general, miembros y estadísticas de este servidor.",
  automod:"Abre los controles centrales de AutoMod, spam, enlaces, raids y protección del servidor.",
  counter:"Crea y administra canales que muestran estadísticas actualizadas del servidor.",
  counting:"Configura el canal y el número inicial del juego comunitario de conteo.",
  market:"Selecciona el canal donde Bixie anunciará la aparición del mercado nocturno.",
  balance:"Consulta tus Bolts disponibles en la cartera y en el banco global.",
  inventory:"Muestra los objetos que tienes guardados en tu inventario global.",
  wordgame:"Juega al desafío de palabras para conseguir recompensas de economía.",
  mine:"Envía a tu personaje a una expedición minera para reunir minerales y recompensas.",
  archery:"Participa en desafíos de tiro con arco y consigue recompensas.",
  fish:"Inicia una jornada de pesca en una de las zonas disponibles.",
  gather:"Recolecta materiales y recursos en el bosque.",
  shop:"Explora los objetos disponibles en la tienda y sus precios.",
  buy:"Compra un objeto de la tienda usando su identificador.",
  sell:"Vende objetos de tu inventario y recibe Bolts a cambio.",
  daily:"Reclama la recompensa diaria de tu economía global.",
  "coin-leaderboard":"Muestra la clasificación global de usuarios según sus Bolts.",
  bank:"Consulta tu banco global y deposita o retira Bolts.",
  craft:"Consulta recetas y fabrica objetos con los materiales que has reunido.",
  missions:"Consulta tus misiones diarias y semanales y reclama sus recompensas.",
  collection:"Muestra los conjuntos y objetos coleccionables que has reunido.",
  use:"Usa un objeto, consume una bebida o abre una caja de tu inventario.",
  upgrade:"Mejora tus herramientas para obtener mejores resultados en las actividades.",
  boost:"Activa potenciadores temporales para mejorar tus actividades de economía.",
  work:"Consulta empleos, solicita un puesto y completa turnos para ganar Bolts.",
  crime:"Emprende una misión de riesgo para intentar obtener una recompensa.",
  prank:"Prepara una travesura y descubre qué recompensa puedes conseguir.",
  courier:"Realiza un encargo y recibe la recompensa correspondiente.",
  vault:"Consulta y utiliza las funciones de tu bóveda.",
  museum:"Explora el museo y consulta sus colecciones.",
  race:"Consulta tu raza, descubre otras y administra tu colección de razas.",
  "profile-customize":"Edita la biografía, el estado, el color y las imágenes de tu perfil público.",
  "bixie-customize":"Personaliza el nombre, la descripción y la imagen del bot en este servidor.",
  mod:"Abre las herramientas de moderación: advertencias, timeout, expulsión, baneo, roles, canales, expedientes y AutoMod.",
  purge:"Elimina mensajes recientes de este canal; puedes limitar la limpieza a un autor. La acción queda registrada.",
  purgeall:"Elimina el historial accesible del canal actual y registra la limpieza en los expedientes de moderación.",
  tickets:"Abre el editor privado para configurar paneles, categorías, permisos y soporte.",
  roles:"Asigna o retira uno o varios roles a una persona o a todos los miembros del servidor.",
  anonymous:"Publica un mensaje en el canal anónimo configurado sin mostrar tu identidad.",
  suggestion:"Envía una idea o sugerencia al equipo de Bixie.",
  apply:"Crea, configura, edita, publica y revisa los formularios de postulación del servidor.",
  invites:"Configura el seguimiento de invitaciones y consulta quién invita a los nuevos miembros.",
  automessage:"Configura respuestas automáticas cuando alguien escribe una frase en un canal.",
  tts:"Configura la lectura en voz alta de tus mensajes en un canal de voz.",
  hug:"Envía un GIF de abrazo a otra persona y permite que pueda responderte.",
  kiss:"Envía un GIF de beso a otra persona y permite que pueda devolverte la interacción.",
  pat:"Envía una animación de caricia en la cabeza a otra persona.",
  cuddle:"Envía una animación de acurrucarse con la persona que elijas.",
  slap:"Envía una bofetada caricaturesca de broma a otra persona.",
  handhold:"Envía una animación de dos personas tomándose de la mano.",
  bite:"Envía un mordisquito de broma a la persona que elijas.",
  poke:"Envía un toquecito animado a otra persona.",
  hello:"Saluda a otra persona con una animación y permite que te devuelva el saludo.",
  dance:"Comparte una animación de baile con otra persona.",
  blush:"Envía una animación de sonrojo dirigida a otra persona.",
  cry:"Publica una animación para expresar que estás llorando.",
  smile:"Envía una animación de sonrisa a otra persona.",
  bonk:"Envía un golpecito caricaturesco de broma a otra persona.",
  cheer:"Anima a otra persona con una reacción positiva.",
  laugh:"Comparte una animación de risa con otra persona.",
  wink:"Envía un guiño animado a otra persona.",
  nom:"Comparte una animación de comida con la persona que elijas.",
  love:"Envía una animación para demostrar cariño a otra persona.",
  comfort:"Envía una animación de consuelo a la persona que elijas.",
  celebrate:"Celebra un momento con otra persona mediante una animación.",
  thank:"Agradece a otra persona con una animación.",
  highfive:"Choca los cinco con otra persona mediante una animación.",
  spin:"Comparte una animación de giro con otra persona.",
  carry:"Envía una animación de cargar a otra persona en brazos.",
  feed:"Envía una animación de ofrecer comida a otra persona.",
  shrug:"Publica una animación para expresar que te encoges de hombros.",
  facepalm:"Publica una animación para expresar sorpresa o vergüenza ajena.",
  stare:"Envía una mirada fija animada a otra persona.",
  handshake:"Comparte un apretón de manos animado con otra persona.",
  fistbump:"Choca los puños con otra persona mediante una animación.",
  nuzzle:"Envía una animación de rozar la nariz con otra persona.",
  pout:"Publica una animación para expresar que haces un puchero.",
  nod:"Publica una animación para expresar que asientes.",
  clap:"Publica una animación de aplausos.",
  happy:"Publica una animación para expresar que estás feliz.",
  confused:"Publica una animación para expresar que estás confundido.",
  scared:"Publica una animación para expresar que te has asustado.",
  sleep:"Publica una animación para expresar que tienes sueño.",
  wedding:"Envía propuestas de boda y consulta o administra tu estado de pareja.",
  interactions:"Consulta cuántas interacciones has enviado o recibido y sus estadísticas.",
  roll:"Lanza un dado y obtiene un resultado aleatorio con la cantidad de caras elegida.",
  birthday:"Guarda y consulta tu fecha de cumpleaños; el personal del servidor puede configurar los avisos y las celebraciones.",
  avatar:"Muestra tu avatar de Discord o consulta la imagen de perfil de otra persona en alta resolución.",
  "channel-template":"Genera una plantilla editable para renombrar una categoría y sus canales sin cambiar sus IDs, permisos ni posiciones.",
  "role-template":"Genera una plantilla con los roles que puedes administrar; edita sus nombres y responde al mensaje para aplicar los cambios.",
  botprofile:"Personaliza el perfil que Bixie muestra en este servidor: nombre, descripción e imagen, sin cambiar su identidad global.",
  emoji:"Abre el gestor para agregar, editar o eliminar emojis del servidor.",
};

const SUBCOMMAND_DESCRIPTIONS_ES = {
  "birthday.set":"Guarda tu fecha de cumpleaños para preparar el aviso de tu celebración anual.",
  "birthday.show":"Consulta de forma privada la fecha de cumpleaños que tienes guardada.",
  "birthday.remove":"Elimina tu fecha de cumpleaños guardada y detiene sus avisos futuros.",
  "birthday.panel":"Abre el panel administrativo para configurar canales y mensajes de cumpleaños.",
  "counter.edit":"Modifica el dato que cuenta el canal, su etiqueta o el rol usado para el recuento.",
  "auction.list":"Consulta las subastas activas de este servidor y sus pujas actuales.",
  "auction.create":"Publica objetos de tu inventario con un precio inicial y una duración.",
  "auction.bid":"Realiza una puja en Bolts o mejora tu oferta actual.",
  "auction.cancel":"Cancela una subasta propia que todavía no tenga pujas.",
  "rankup.enable":"Activa la obtención de experiencia y las subidas de nivel en este servidor.",
  "rankup.disable":"Pausa la obtención de experiencia sin borrar los niveles ni las recompensas guardadas.",
  "rankup.status":"Muestra si los niveles están activos y resume su configuración actual.",
  "mod.automod":"Abre la configuración de AutoMod, anti-raid, filtros y acciones automáticas.",
  "role.setup":"Abre todos los ajustes de roles: etiqueta, actividad, reacciones, asignaciones, autoroles y roles permanentes.",
  "embed.create":"Abre el editor para crear un embed y previsualizarlo antes de publicarlo.",
  "embed.edit":"Modifica el título o la descripción de un embed de Bixie ya publicado.",
  "embed.delete":"Elimina un embed de Bixie publicado en el canal actual.",
  "autoreact.add":"Añade una palabra o frase y el emoji que Bixie debe usar al detectarla.",
  "autoreact.remove":"Elimina la regla de autorreacción asociada a la palabra o frase indicada.",
  "autoreact.list":"Muestra las reglas de autorreacción configuradas en este servidor.",
  "verification.setup":"Configura el canal, el CAPTCHA y los roles que se aplican al entrar y verificar.",
  "verification.disable":"Desactiva el CAPTCHA sin borrar la configuración ni los roles guardados.",
  "verification.status":"Muestra el estado del CAPTCHA, el canal y los roles configurados.",
  "interactionrole.add":"Crea una regla para que una reacción concreta asigne un rol a los miembros.",
  "interactionrole.remove":"Elimina la regla de rol vinculada al mensaje y emoji indicados.",
  "interactionrole.list":"Muestra las reglas de roles por reacción configuradas en este servidor.",
  "giveaway.start":"Publica un sorteo con premio, duración y cantidad de ganadores.",
  "giveaway.end":"Finaliza el sorteo indicado y selecciona sus ganadores.",
  "automation.revival":"Configura el aviso que Bixie publica cuando el chat lleva tiempo inactivo.",
  "automation.bump":"Configura cuándo y cómo Bixie recuerda que ya se puede volver a hacer bump.",
  "automation.status":"Muestra el estado de las automatizaciones y sus ajustes principales.",
  "market.channel":"Selecciona el canal donde se publicarán los avisos del mercado nocturno.",
  "bank.balance":"Muestra por separado los Bolts de tu cartera y los que tienes depositados.",
  "bank.deposit":"Transfiere Bolts de tu cartera al banco global.",
  "bank.withdraw":"Retira Bolts del banco y los devuelve a tu cartera.",
  "craft.recipes":"Muestra las recetas disponibles y los materiales necesarios para cada objeto.",
  "craft.make":"Fabrica el objeto de la receta elegida si tienes los materiales necesarios.",
  "missions.view":"Muestra tus misiones diarias y semanales y el progreso de cada una.",
  "missions.claim":"Entrega la recompensa de una misión completada del período seleccionado.",
  "upgrade.rod":"Mejora tu caña para progresar en las actividades de pesca.",
  "upgrade.pickaxe":"Mejora tu pico para obtener mejores resultados en la minería.",
  "upgrade.bag":"Amplía tu bolsa para aumentar tu capacidad de exploración.",
  "upgrade.bow":"Mejora tu arco para los desafíos de tiro con arco.",
  "boost.luck":"Activa un potenciador temporal que aumenta la posibilidad de hallar objetos especiales.",
  "boost.fishing":"Atrae peces más raros durante el período de efecto del potenciador.",
  "boost.archery":"Activa una mejora temporal para tus desafíos de tiro con arco.",
  "work.list":"Muestra los empleos disponibles y sus condiciones.",
  "work.apply":"Solicita el empleo seleccionado para empezar a recibir turnos.",
  "work.shift":"Completa un turno de trabajo y cobra la recompensa correspondiente.",
  "work.resign":"Deja tu empleo actual y libera tu puesto.",
  "race.roll":"Realiza giros para descubrir razas; los duplicados pueden convertirse en esencia.",
  "race.collection":"Muestra las razas que tienes guardadas en tus espacios de colección.",
  "race.catalog":"Consulta las razas disponibles, su rareza, probabilidades y habilidades.",
  "race.equip":"Activa la raza guardada en el espacio que elijas.",
  "counter.create":"Crea un canal de contador que se actualizará con el dato seleccionado.",
  "counter.label":"Cambia el texto que aparece junto al número de un contador existente.",
  "counter.list":"Muestra los contadores configurados en este servidor.",
  "counter.delete":"Elimina un contador y deja de actualizar el canal asociado.",
  "counting.configure":"Selecciona el canal del juego de conteo y define el número inicial.",
  "counting.status":"Muestra el canal de conteo y el próximo número válido.",
  "apply.configure":"Configura los canales, el método de respuesta y el formulario que quieres ajustar.",
  "apply.create":"Crea un formulario nuevo para recibir postulaciones o solicitudes.",
  "apply.edit":"Abre el editor del formulario seleccionado para cambiar sus preguntas y ajustes.",
  "apply.publish":"Publica el formulario seleccionado para que los miembros puedan responder.",
  "apply.review":"Consulta y revisa las respuestas recibidas en un formulario.",
  "apply.delete":"Elimina el formulario seleccionado y su configuración.",
  "invites.configure":"Configura el canal de registros, los mensajes y el seguimiento de invitaciones.",
  "invites.status":"Muestra estadísticas de entradas, salidas e invitaciones atribuidas.",
  "roles.add":"Asigna el rol elegido a una persona o, si no indicas usuario, a todos los miembros.",
  "roles.quitar":"Retira los roles seleccionados de una persona o de todos los miembros.",
  "automessage.add":"Crea una respuesta automática para una frase detectada en el canal elegido.",
  "automessage.remove":"Elimina la respuesta automática asociada a la frase indicada.",
  "automessage.list":"Muestra las frases y respuestas automáticas configuradas.",
  "tts.info":"Muestra la guía de uso, los comandos disponibles y las opciones de voz.",
  "tts.enable":"Activa tu lector de voz personal para que Bixie lea tus mensajes en voz.",
  "tts.disable":"Desactiva tu lector de voz personal y detiene la lectura de mensajes.",
  "tts.language":"Cambia el idioma y la voz lingüística que utilizará tu lector personal.",
  "tts.voice":"Selecciona el tipo de voz que usará Bixie al leer tus mensajes.",
  "tts.status":"Muestra el estado actual y las preferencias de tu lector de voz.",
  "tts.test":"Reproduce una prueba para comprobar cómo suena tu configuración en voz.",
  "wedding.proponer":"Envía una propuesta de boda a la persona que selecciones.",
  "wedding.aceptar":"Acepta la propuesta de boda que tienes pendiente.",
  "wedding.rechazar":"Rechaza la propuesta de boda que tienes pendiente.",
  "wedding.estado":"Muestra si tienes una boda registrada y con quién.",
  "mod.warn":"Registra una advertencia para el miembro indicado y guarda el motivo.",
  "mod.warnings":"Consulta el historial de advertencias de un miembro.",
  "mod.clear-warnings":"Borra las advertencias registradas para el miembro seleccionado.",
  "mod.timeout":"Aplica una pausa temporal al miembro durante la cantidad de minutos indicada.",
  "mod.untimeout":"Retira la pausa temporal que tiene aplicada un miembro.",
  "mod.kick":"Expulsa al miembro del servidor; podrá volver a entrar con una invitación.",
  "mod.ban":"Banea la cuenta del servidor y permite definir cuántos días de mensajes borrar.",
  "mod.unban":"Retira el baneo de una cuenta usando su ID de Discord.",
  "mod.slowmode":"Establece el tiempo mínimo entre mensajes de cada miembro en un canal.",
  "mod.lock":"Bloquea el envío de mensajes en el canal seleccionado.",
  "mod.unlock":"Vuelve a permitir que los miembros escriban en el canal seleccionado.",
  "mod.nick":"Cambia el apodo visible de un miembro dentro del servidor.",
  "mod.reset-nick":"Quita el apodo personalizado y restaura el nombre habitual del miembro.",
  "mod.role-add":"Asigna el rol seleccionado al miembro indicado.",
  "mod.role-remove":"Retira el rol seleccionado al miembro indicado.",
  "mod.modlog":"Selecciona el canal donde se publicarán los registros de moderación.",
  "mod.case":"Muestra los detalles del expediente de moderación indicado.",
  "mod.panel":"Abre el panel interactivo para revisar los registros y expedientes de moderación.",
  create:"Abre el asistente para crear un elemento nuevo.",
  edit:"Abre el editor para modificar una configuración existente.",
  delete:"Elimina el elemento seleccionado y su configuración asociada.",
  remove:"Elimina la regla o configuración que indiques.",
  add:"Crea una regla nueva con los datos que proporciones.",
  configure:"Abre los ajustes de esta función y aplica los valores que indiques.",
  setup:"Configura esta función por primera vez y guarda sus opciones.",
  status:"Muestra el estado actual y los ajustes principales de esta función.",
  list:"Muestra los elementos o reglas que tienes configurados.",
  start:"Inicia la función o actividad seleccionada.",
  end:"Finaliza la actividad indicada y aplica su resultado.",
  view:"Muestra la información y el progreso disponibles.",
  open:"Abre el panel interactivo de esta función.",
  set:"Guarda los valores que indiques para esta configuración.",
  disable:"Desactiva esta función sin borrar sus datos guardados.",
  enable:"Activa esta función con la configuración guardada.",
  join:"Conecta a Bixie al canal de voz en el que estás.",
  leave:"Desconecta a Bixie del canal de voz actual.",
  warn:"Registra una advertencia para el miembro seleccionado.",
  warnings:"Muestra las advertencias registradas para un miembro.",
  "clear-warnings":"Elimina las advertencias guardadas para el miembro seleccionado.",
  timeout:"Aplica una pausa temporal al miembro seleccionado.",
  untimeout:"Retira la pausa temporal de un miembro.",
  kick:"Expulsa del servidor al miembro seleccionado.",
  ban:"Banea del servidor a la cuenta seleccionada.",
  unban:"Retira el baneo de la cuenta indicada.",
  slowmode:"Configura el intervalo mínimo entre mensajes del canal.",
  lock:"Impide que los miembros envíen mensajes en el canal.",
  unlock:"Permite nuevamente que los miembros escriban en el canal.",
  nick:"Cambia el apodo de un miembro en este servidor.",
  "reset-nick":"Restaura el nombre habitual del miembro en el servidor.",
  "role-add":"Asigna el rol elegido al miembro indicado.",
  "role-remove":"Retira el rol elegido al miembro indicado.",
  modlog:"Establece el canal de registros de moderación.",
  case:"Consulta un expediente de moderación por su número.",
  panel:"Abre un panel interactivo con herramientas de configuración.",
  apply:"Envía o administra una solicitud según la opción elegida.",
  resign:"Deja el empleo que tienes actualmente.",
  shift:"Completa un turno de trabajo y recibe su recompensa.",
  propose:"Envía una propuesta a la persona indicada.",
  accept:"Acepta la propuesta que tienes pendiente.",
  decline:"Rechaza la propuesta que tienes pendiente.",
  language:"Cambia el idioma que utilizará esta función.",
  voice:"Selecciona la voz que usará Bixie.",
  test:"Envía una prueba para comprobar la configuración actual.",
  "reward-add":"Asocia un rol a un nivel para entregarlo como recompensa.",
  "reward-remove":"Elimina la recompensa de rol asociada al nivel indicado.",
  multiplier:"Activa un multiplicador de experiencia durante un período.",
  "multiplier-off":"Finaliza el multiplicador de experiencia activo.",
  recover:"Importa niveles leyendo los anuncios del bot anterior en un canal.",
  revival:"Configura avisos para reactivar el chat tras un período sin mensajes.",
  bump:"Configura los recordatorios que se envían después de un bump.",
  channel:"Selecciona el canal donde se publicará esta función.",
  recipes:"Muestra las recetas y los materiales necesarios para fabricar objetos.",
  make:"Fabrica el objeto de la receta que selecciones.",
  missions:"Muestra tus misiones disponibles y sus recompensas.",
  claim:"Reclama la recompensa de una misión completada.",
  collection:"Muestra los objetos o razas que tienes reunidos.",
  use:"Usa el objeto que selecciones de tu inventario.",
  rod:"Mejora tu caña de pescar.",
  pickaxe:"Mejora tu pico de minería.",
  bag:"Mejora la capacidad de tu bolsa.",
  bow:"Mejora tu arco para los desafíos.",
  luck:"Aumenta temporalmente la posibilidad de encontrar objetos especiales.",
  fishing:"Mejora temporalmente los resultados de pesca.",
  archery:"Mejora temporalmente los resultados del tiro con arco.",
  work:"Consulta y administra tu empleo.",
  roll:"Realiza giros o tiradas según la función seleccionada.",
  equip:"Activa el elemento guardado en el espacio indicado.",
  catalog:"Muestra el catálogo y las características de los elementos disponibles.",
  proponer:"Envía una propuesta de boda a otra persona.",
  aceptar:"Acepta la propuesta que tienes pendiente.",
  rechazar:"Rechaza la propuesta que tienes pendiente.",
  estado:"Muestra el estado actual de tu configuración o registro.",
  "configure.anonymous":"Edita el canal, el título, el pie del mensaje y la pausa entre publicaciones anónimas.",
  "configure.autoreply":"Abre el editor para crear, modificar o eliminar respuestas automáticas exactas.",
  "configure.museum":"Edita los canales vigilado y de exposición, la reacción y el estado del museo.",
  "configure.community-roles":"Selecciona los autoroles y los roles que Bixie restaura cuando alguien vuelve.",
  "configure.suggestions":"Pausa o reactiva el envío de sugerencias y cambia el intervalo entre propuestas.",
  "configure.welcome":"Configura la bienvenida pública, privada o ambas desde un solo editor.",
  "configure.goodbye":"Configura la despedida pública, privada o ambas desde un solo editor.",
  "configure.community":"Abre el panel de bienvenida, despedida, boosts, alianzas, invitaciones y formularios.",
  "configure.security":"Abre el centro de seguridad, verificación y moderación del servidor.",
  "configure.progress":"Abre los ajustes de experiencia, niveles y recompensas independientes de este servidor.",
  "configure.roles":"Abre los ajustes de roles por reacción, etiqueta, actividad y gestión manual.",
  "configure.support":"Abre el editor de tickets, solicitudes y formularios de soporte.",
  "configure.economy":"Abre la configuración del mercado y las funciones económicas.",
  "configure.server":"Abre la configuración de la ficha pública, visibilidad y bumps.",
  "configure.tools":"Abre embeds, contadores, conteo y utilidades del servidor.",
  "configure.entertainment":"Abre mensajes anónimos, respuestas automáticas, museo comunitario y sugerencias.",
  "automessage.edit":"Modifica una respuesta automática existente sin eliminar su regla ni crear otra.",
  "counter.edit":"Modifica la etiqueta, el dato contabilizado o el rol de un contador existente.",

  automod:"Abre los filtros automáticos, el antispam y los controles de protección del servidor.",
  balance:"Consulta los Bolts disponibles en tu cartera y el dinero guardado en el banco global.",
  buy:"Compra el artículo indicado con tus Bolts y añade la compra a tu inventario.",
  community:"Abre las herramientas de comunidad: bienvenida, despedida, boosts, invitaciones y alianzas.",
  deposit:"Transfiere la cantidad indicada desde tu cartera al banco global.",
  economy:"Abre los ajustes de economía y del mercado nocturno del servidor.",
  entertainment:"Abre las herramientas de entretenimiento, como mensajes anónimos, museo y sugerencias.",
  goodbye:"Configura el aviso que Bixie enviará cuando un miembro abandone el servidor.",
  info:"Muestra cómo utilizar el lector de voz y consulta sus opciones personales.",
  invite:"Invita a la persona seleccionada a participar en esta función.",
  label:"Cambia el texto que acompaña al valor de un canal contador.",
  privacy:"Configura quién puede acceder a este contenido.",
  progress:"Abre los ajustes de experiencia, niveles y recompensas de este servidor.",
  purge:"Elimina mensajes recientes de este canal; puedes limitar la limpieza a un autor. La acción queda registrada.",
  purgeall:"Elimina el historial accesible del canal actual y registra la limpieza en los expedientes de moderación.",
  roles:"Abre las herramientas para configurar los roles de la comunidad.",
  security:"Abre el centro de seguridad, CAPTCHA, AutoMod y protección del servidor.",
  server:"Abre las herramientas de información y configuración pública del servidor.",
  support:"Abre la configuración de soporte y los paneles de tickets.",
  tools:"Abre los ajustes de embeds, contadores y herramientas del servidor.",
  welcome:"Configura el mensaje que Bixie enviará cuando alguien entre al servidor.",
  withdraw:"Retira Bolts del banco global y los devuelve a tu cartera.",
  "rankup.panel":"Abre los ajustes visuales de XP, niveles, anuncios y recompensas del servidor.",
  "automation.panel":"Abre el panel de automatizaciones para configurar Chat Revival y recordatorios de bump.",
  "invites.panel":"Abre el panel visual de invitaciones y sus estadísticas.",
  "verification.panel":"Abre el dashboard de CAPTCHA, canal de verificación y roles.",
  "autoreact.panel":"Abre las herramientas del dashboard para administrar las autorreacciones.",
  "community.panel":"Abre el dashboard principal en la sección Comunidad.",
  "giveaway.panel":"Abre el panel visual para crear y administrar sorteos.",
  "counter.panel":"Abre las herramientas visuales de contadores en el dashboard.",
  "counting.panel":"Abre las herramientas visuales del juego de conteo en el dashboard.",
};

const OPTION_DESCRIPTIONS_ES = {
  user:"Miembro al que se aplicará la acción o cuya información quieres consultar.",
  user_id:"ID de Discord de la cuenta que quieres localizar o desbanear.",
  usuario:"Persona a la que quieres dirigir la acción o de la que consultarás los datos.",
  role:"Rol que Bixie debe asignar, retirar o utilizar en esta configuración.",
  rol:"Rol que quieres asignar o quitar.",
  reason:"Motivo que quedará registrado para explicar esta acción administrativa.",
  channel:"Canal que contiene el embed publicado; si lo omites, se usa el canal actual.",
  channel_id:"ID del canal de contador que quieres modificar o eliminar.",
  channel_type:"Tipo de canal que Bixie debe crear para mostrar el contador.",
  message:"Texto que Bixie publicará o utilizará en esta configuración.",
  message_id:"ID del mensaje de Bixie que quieres editar. Déjalo vacío para crear un embed nuevo.",
  amount:"Cantidad que quieres usar en esta operación.",
  number:"Número del expediente o valor que quieres consultar.",
  minutes:"Duración o intervalo expresado en minutos.",
  duration_minutes:"Duración de la actividad o del efecto, expresada en minutos.",
  seconds:"Intervalo expresado en segundos.",
  days:"Cantidad de días de historial que se conservará o eliminará.",
  type:"Dato que quieres contabilizar o tipo de elemento que quieres configurar.",
  label:"Texto breve que aparecerá junto al valor mostrado.",
  category:"Categoría que quieres consultar o usar como filtro.",
  prize:"Descripción del premio que recibirá la persona ganadora.",
  winners:"Cantidad de personas que serán seleccionadas como ganadoras.",
  blocked_words:"Palabras separadas por comas que activarán el filtro.",
  capitalisation:"Activa o desactiva la detección del uso excesivo de mayúsculas.",
  timeout:"Duración de la pausa temporal que aplicará el filtro.",
  max_messages:"Cantidad máxima de mensajes permitidos durante el intervalo de detección.",
  history_days:"Días de mensajes anteriores que se eliminarán al aplicar la sanción.",
  honeypot_channel:"Canal señuelo que Bixie vigilará para detectar actividad no permitida.",
  honeypot_action:"Acción que Bixie realizará cuando alguien escriba en el canal señuelo.",
  anti_spam:"Activa o desactiva la detección de mensajes repetidos.",
  temporary_role:"Rol temporal que se asignará al entrar antes de completar la verificación.",
  final_role:"Rol que se asignará cuando termine el período temporal.",
  remove_role:"Rol que Bixie retirará cuando el miembro complete el CAPTCHA.",
  style:"Tipo de desafío CAPTCHA que deberán completar los nuevos miembros.",
  start_number:"Primer número que deberán publicar los miembros en el canal de conteo.",
  embed_title:"Título que aparecerá en la parte superior del embed.",
  embed_description:"Texto principal que aparecerá dentro del embed.",
  multiplier:"Factor por el que se multiplicará la experiencia obtenida.",
  area:"Zona donde quieres realizar la actividad.",
  side:"Lado u opción que quieres elegir.",
  enable:"Indica si quieres activar esta función.",
  enabled:"Activa o pausa esta función sin borrar su configuración.",
  file:"Archivo que quieres subir para obtener un enlace de Discord.",
  permissions:"Nivel de permisos que incluirá el enlace de invitación.",
  form:"Identificador del formulario que quieres editar, publicar, revisar o eliminar.",
  phrase:"Palabra o frase que Bixie buscará para activar esta respuesta.",
  response:"Mensaje que Bixie enviará cuando detecte la frase configurada.",
  idea:"Explica la idea o sugerencia que quieres enviar al equipo.",
  job:"Empleo al que quieres postularte.",
  item:"Identificador del objeto que quieres comprar o usar.",
  winners:"Cantidad de ganadores que tendrá el sorteo.",
  event:"Evento comunitario del que quieres enviar una vista previa.",
  join_message:"Mensaje que Bixie enviará cuando una persona entre al servidor.",
  leave_message:"Mensaje que Bixie enviará cuando una persona abandone el servidor.",
  new_prefix:"Nuevo prefijo de este servidor, de 1 a 5 caracteres; usa «reset» para volver a b;.",
  links:"Enlaces que quieres añadir o administrar.",
  mentions:"Límite o comportamiento de las menciones masivas.",
  spam:"Activa o desactiva la detección de spam.",
  slot:"Número del espacio de colección que quieres seleccionar.",
  word:"Palabra o frase que Bixie debe detectar.",
  title:"Nuevo título que quieres mostrar.",
  description:"Texto descriptivo que quieres mostrar.",
  nickname:"Nuevo apodo del miembro, de hasta 32 caracteres.",
  level:"Nivel en el que se entregará o administrará esta recompensa.",
  value:"Valor que quieres guardar en esta configuración.",
  count:"Cantidad que quieres contabilizar o mostrar.",
  recipient:"Persona que recibirá esta acción.",
  sides:"Cantidad de caras que tendrá el dado.",
  caras:"Cantidad de caras del dado; el resultado será un número aleatorio entre 1 y ese valor.",
  emoji:"Emoji exacto que los miembros deberán usar para activar esta regla.",
  duration:"Tiempo durante el que se mantendrá activa esta función.",
  target:"Persona o elemento al que se aplicará la acción.",
  role_id:"ID del rol que Bixie debe utilizar.",
  recipe:"Receta del objeto que quieres fabricar.",
  period:"Período de la misión cuya recompensa quieres reclamar.",
  text:"Texto que Bixie publicará o guardará.",
  text_channel:"Canal de texto que quieres seleccionar.",
  voice_channel:"Canal de voz al que quieres conectar a Bixie.",
  language:"Idioma que utilizará el lector de voz.",
  voice:"Tipo de voz que utilizará Bixie al leer tus mensajes.",
  speed:"Velocidad a la que se leerá el texto.",
  volume:"Volumen de reproducción de la voz.",
  bot_id:"ID del bot que publica los bumps que Bixie debe reconocer.",
  "bot-id":"ID del bot que publica los bumps que Bixie debe reconocer.",
  catalog:"Catálogo que quieres consultar.",
  collection:"Colección que quieres consultar.",
  shift:"Turno de trabajo que quieres completar.",
  resign:"Confirma que quieres dejar tu empleo actual.",
  review:"Formulario cuyas respuestas quieres revisar.",
  nick:"Apodo que quieres asignar al miembro.",
  modlog:"Canal donde se publicarán los registros de moderación.",
  status:"Estado que quieres consultar.",
  period:"Período diario o semanal que quieres seleccionar.",
  category:"Categoría de objetos que quieres mostrar.",
  cantidad:"Cantidad de mensajes que quieres eliminar o de elementos que quieres procesar.",
  idioma:"Idioma que utilizará el lector de voz para pronunciar los mensajes.",
  visibility:"Elige si el contenido será público o estará limitado a personas autorizadas.",
  voz:"Tipo de voz que Bixie utilizará al leer tus mensajes."
};

const OPTION_DESCRIPTION_OVERRIDES_ES = {
  "voice-rooms.channel":"Canal de voz cuyo chat mostrará el panel público de creación.",
  "role-schedule.date":"DD-MM para repetir cada año o YYYY-MM-DD para una sola entrega.",
  "role-schedule.member":"Miembro concreto; déjalo vacío para todo el servidor.",
  "voice-rooms.category":"Categoría opcional donde se crearán las salas temporales de los miembros.",
  "birthday.set.date":"Tu fecha de nacimiento. Se guarda de forma privada y se usa para anunciar tu cumpleaños.",
  "channel-template.category_id":"ID de la categoría cuyos canales quieres incluir en la plantilla editable.",
  "emoji.value":"Nombre de un emoji existente o enlace directo/proxy de una imagen alojada en el CDN de Discord.",
  "emoji.name":"Nombre del nuevo emoji; utiliza entre 2 y 32 letras, números o guiones bajos.",
  "counter.edit.channel_id":"ID del canal de contador cuyos datos, etiqueta o rol quieres modificar.",
  "counter.edit.type":"Dato del servidor que se mostrará en el contador a partir de ahora.",
  "counter.edit.label":"Nuevo texto que aparecerá antes de la cifra del contador.",
  "counter.edit.role":"Rol cuyos miembros se contarán cuando el contador use el tipo de dato por rol.",
  "embed.channel":"Canal de texto donde se publicará el embed nuevo o donde está el mensaje que quieres editar.",
  "embed.message_id":"ID del mensaje de Bixie que quieres editar. Déjalo vacío para crear un embed nuevo.",
  "embed.edit.message":"ID del mensaje de Bixie cuyo embed quieres editar.",
  "embed.edit.title":"Nuevo título del embed. Déjalo vacío para conservar el actual.",
  "embed.edit.description":"Nueva descripción del embed. Déjala vacía para conservar la actual.",
  "verification.setup.channel":"Canal público donde los nuevos miembros completarán el CAPTCHA.",
  "verification.setup.role":"Rol que recibirá el miembro después de verificar su cuenta.",
  "verification.setup.temporary_role":"Rol provisional que se asignará inmediatamente al entrar.",
  "verification.setup.final_role":"Rol que se entregará al terminar el período temporal.",
  "verification.setup.remove_role":"Rol que se retirará después de completar el CAPTCHA.",
  "verification.setup.duration_minutes":"Tiempo, en minutos, durante el que se mantendrá el rol temporal.",
  "verification.setup.style":"Método de verificación que deberán completar los nuevos miembros.",
  "interactionrole.add.channel":"Canal donde está publicado el mensaje al que se vinculará la reacción.",
  "interactionrole.add.message":"ID del mensaje que contiene la reacción para obtener el rol.",
  "interactionrole.add.emoji":"Emoji exacto al que los miembros deberán reaccionar.",
  "interactionrole.add.role":"Rol que Bixie asignará al reaccionar con el emoji indicado.",
  "interactionrole.remove.message":"ID del mensaje cuya regla de rol por reacción quieres eliminar.",
  "interactionrole.remove.emoji":"Emoji de la regla que quieres eliminar.",
  "giveaway.start.channel":"Canal donde Bixie publicará el sorteo.",
  "giveaway.start.prize":"Premio que se sorteará entre las personas participantes.",
  "giveaway.start.duration_minutes":"Duración del sorteo en minutos antes de elegir ganadores.",
  "giveaway.start.winners":"Número de ganadores que Bixie seleccionará al finalizar.",
  "giveaway.end.message_id":"ID del mensaje del sorteo que quieres finalizar.",
  "automation.revival.enabled":"Activa o pausa los avisos para reactivar el chat.",
  "automation.revival.channel":"Canal donde Bixie publicará el aviso de chat inactivo.",
  "automation.revival.role":"Rol que Bixie mencionará en el aviso para reactivar el chat.",
  "automation.revival.minutes":"Minutos sin actividad que deben pasar antes de publicar el aviso.",
  "automation.revival.message":"Texto del aviso; puedes incluir menciones y variables compatibles.",
  "automation.bump.enabled":"Activa o pausa los recordatorios automáticos después de un bump.",
  "automation.bump.minutes":"Minutos que deben pasar desde el bump antes de recordar el siguiente.",
  "automation.bump.message":"Texto que Bixie enviará como recordatorio de bump.",
  "automation.bump.bot-id":"ID del bot de bump que Bixie debe reconocer en este servidor.",
  "counter.create.channel_type":"Formato del canal que se creará para mostrar el contador.",
  "counter.create.type":"Dato del servidor que se actualizará en el contador.",
  "counter.create.label":"Palabra o texto que aparecerá antes del número del contador.",
  "counter.create.category":"Categoría donde se creará el nuevo canal de contador.",
  "counter.create.role":"Rol cuyos miembros se contarán en este canal.",
  "counter.label.channel_id":"ID del canal que ya funciona como contador.",
  "counter.label.label":"Nuevo texto que aparecerá junto al número del contador.",
  "counter.delete.channel_id":"ID del canal de contador que quieres eliminar.",
  "counting.configure.channel":"Canal de texto donde los miembros publicarán los números.",
  "counting.configure.start_number":"Número que deberá escribir la primera persona para iniciar el conteo.",
  "mod.warn.user":"Miembro que recibirá la advertencia.",
  "mod.warn.reason":"Motivo de la advertencia que quedará guardado en su expediente.",
  "mod.warnings.user":"Miembro cuyo historial de advertencias quieres consultar.",
  "mod.clear-warnings.user":"Miembro al que quieres borrar las advertencias registradas.",
  "mod.clear-warnings.reason":"Motivo administrativo para dejar constancia del borrado.",
  "mod.timeout.user":"Miembro al que se aplicará la pausa temporal.",
  "mod.timeout.minutes":"Duración de la pausa en minutos, entre 1 y 40.320.",
  "mod.timeout.reason":"Motivo de la pausa temporal.",
  "mod.untimeout.user":"Miembro al que se le retirará la pausa temporal.",
  "mod.untimeout.reason":"Motivo por el que se retira la pausa.",
  "mod.kick.user":"Miembro que será expulsado del servidor.",
  "mod.kick.reason":"Motivo de la expulsión.",
  "mod.ban.user":"Cuenta que será baneada del servidor.",
  "mod.ban.reason":"Motivo del baneo.",
  "mod.ban.days":"Cantidad de días de mensajes anteriores que también se eliminarán.",
  "mod.unban.user_id":"ID de Discord de la cuenta a la que quieres retirar el baneo.",
  "mod.unban.reason":"Motivo por el que se retira el baneo.",
  "mod.purge.amount":"Cantidad de mensajes recientes que quieres eliminar, entre 1 y 1.000.",
  "mod.purge.user":"Limita la limpieza a los mensajes publicados por esta persona.",
  "mod.slowmode.seconds":"Segundos que cada miembro deberá esperar entre mensajes.",
  "mod.slowmode.channel":"Canal al que se aplicará el modo lento; si lo omites, se usa el actual.",
  "mod.lock.channel":"Canal donde se bloqueará el envío de mensajes; por defecto, el actual.",
  "mod.lock.reason":"Motivo por el que se bloquea el canal.",
  "mod.unlock.channel":"Canal donde se volverá a permitir el envío de mensajes.",
  "mod.nick.user":"Miembro cuyo apodo quieres cambiar.",
  "mod.nick.nickname":"Nuevo apodo que se mostrará en este servidor.",
  "mod.reset-nick.user":"Miembro al que quieres quitar el apodo personalizado.",
  "mod.role-add.user":"Miembro que recibirá el rol.",
  "mod.role-add.role":"Rol que quieres asignar al miembro.",
  "mod.role-remove.user":"Miembro al que quieres quitar el rol.",
  "mod.role-remove.role":"Rol que quieres retirar al miembro.",
  "mod.modlog.channel":"Canal de texto donde se enviarán los registros de moderación.",
  "mod.case.number":"Número del expediente de moderación que quieres consultar.",
  "purge.cantidad":"Número de mensajes recientes que quieres eliminar, entre 1 y 1.000.",
  "purge.usuario":"Limita la limpieza a los mensajes escritos por este usuario.",
  "prefix.new_prefix":"Prefijo nuevo de 1 a 5 caracteres; escribe «reset» para restaurar b;.",
  "apply.edit.form":"ID del formulario que quieres abrir en el editor.",
  "apply.publish.form":"ID del formulario que quieres publicar.",
  "apply.review.form":"ID del formulario cuyas respuestas quieres revisar.",
  "apply.configure.form":"ID del formulario que quieres configurar; si lo omites, se usa el activo.",
  "apply.configure.channel":"Canal donde se publicará el panel del formulario.",
  "apply.configure.response_channel":"Canal privado donde Bixie enviará las respuestas recibidas.",
  "apply.configure.mode":"Elige si los miembros podrán responder por Discord, por la web o por ambos medios.",
  "apply.delete.form":"ID del formulario que quieres eliminar.",
  "invites.configure.channel":"Canal donde Bixie publicará los registros de invitaciones y movimientos.",
  "invites.configure.join_message":"Mensaje de bienvenida para las entradas atribuidas a una invitación.",
  "invites.configure.leave_message":"Mensaje que se publicará cuando una persona abandone el servidor.",
  "invites.configure.enable":"Activa o pausa el seguimiento de invitaciones de este servidor.",
  "roles.add.rol":"Rol que se asignará a la persona indicada o a todos los miembros.",
  "roles.add.usuario":"Miembro que recibirá el rol; déjalo vacío para asignarlo a todos.",
  "roles.quitar.usuario":"Miembro al que se le quitarán los roles; déjalo vacío para aplicarlo a todos.",
  "anonymous.message":"Contenido que Bixie publicará de forma anónima en el canal configurado.",
  "suggestion.idea":"Describe la sugerencia que quieres enviar al equipo de Bixie.",
  "apply.configure.form":"Formulario que quieres configurar; déjalo vacío para usar el formulario activo.",
  "apply.configure.channel":"Canal de texto donde Bixie publicará el panel del formulario.",
  "apply.configure.response_channel":"Canal privado donde Bixie enviará las respuestas recibidas.",
  "apply.configure.mode":"Elige si las respuestas se recibirán por Discord, por la web o por ambos medios.",
  "automessage.add.channel":"Canal donde Bixie buscará la frase indicada.",
  "automessage.add.phrase":"Palabra o frase exacta que activará la respuesta automática.",
  "automessage.add.response":"Respuesta que Bixie enviará; admite variables como {user}, {server} y {role}.",
  "automessage.add.role":"Rol que Bixie mencionará al enviar la respuesta automática.",
  "automessage.remove.phrase":"Frase de la respuesta automática que quieres eliminar.",
  "mine.area":"Mina donde quieres explorar y buscar minerales.",
  "fish.area":"Zona de pesca donde quieres intentar capturar peces.",
  "shop.category":"Muestra solo los objetos de la categoría seleccionada.",
  "buy.item":"ID numérico del objeto que quieres comprar en la tienda.",
  "bank.deposit.amount":"Cantidad de Bolts que quieres transferir de tu cartera al banco.",
  "bank.withdraw.amount":"Cantidad de Bolts que quieres retirar del banco a tu cartera.",
  "craft.make.recipe":"Receta del objeto que quieres fabricar con tus materiales.",
  "missions.claim.period":"Elige si quieres reclamar una misión diaria o semanal.",
  "use.item":"ID numérico del objeto de tu inventario que quieres utilizar.",
  "work.apply.job":"Empleo al que quieres postularte.",
  "race.roll.amount":"Cantidad de giros que quieres realizar, entre 1 y 5.",
  "race.equip.slot":"Espacio de colección (1, 2 o 3) cuya raza quieres activar.",
  "wedding.proponer.usuario":"Persona a la que quieres enviar una propuesta de boda.",
  "interactions.usuario":"Persona cuyas estadísticas de interacciones quieres consultar.",
  "roll.caras":"Cantidad de caras del dado, entre 2 y 1.000.",
  "rank.user":"Miembro cuyo nivel y experiencia quieres consultar.",
  "profile.user":"Persona cuyo perfil público quieres ver.",
  "automessage.edit.channel":"Canal donde está guardada la respuesta automática que quieres modificar.",
  "automessage.edit.phrase":"Frase actual que activa la respuesta que quieres editar.",
  "automessage.edit.response":"Nuevo texto que Bixie enviará cuando detecte la frase.",
  "automessage.edit.role":"Rol que Bixie mencionará en la nueva respuesta; déjalo vacío para quitar la mención.",
  "counter.edit.channel_id":"ID del canal que ya funciona como contador.",
  "counter.edit.type":"Dato que contará a partir de ahora: miembros, personas, bots, baneos o miembros con un rol.",
  "counter.edit.label":"Nuevo texto que aparecerá antes del número del contador.",
  "counter.edit.role":"Rol cuyos miembros quieres contar cuando el tipo sea «miembros con un rol».",
  "configure.invitations.channel":"Canal donde se publicarán las entradas y salidas; déjalo vacío para conservar el actual.",
  "configure.invitations.join_message":"Mensaje que se enviará cuando alguien entre; admite variables de invitación.",
  "configure.invitations.leave_message":"Mensaje que se enviará cuando alguien se vaya; admite variables de invitación.",
  "configure.invitations.enable":"Activa o pausa el seguimiento de invitaciones sin borrar sus estadísticas.",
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
  "bixie-customize":"el perfil del bot en este servidor", automod:"la moderación automática", tickets:"los tickets",
  rank:"consultar tu rango y experiencia", alliances:"la configuración de alianzas del servidor",
  role:"la configuración de roles", "social-config":"la configuración de Social",
  anonymous:"los mensajes anónimos", suggestion:"enviar sugerencias al equipo de Bixie",
  prefix:"el prefijo del servidor",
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
const ROOT_COMMAND_EMOJIS = {
 help:"📖",dashboard:"⚙️",embed:"🧩",autoreact:"✨",tts:"🔊",verification:"🛡️",
 "bump-reminder":"🔔",register:"🌐",bump:"📣",profile:"👤","profile-customize":"🎨",
 voice:"🎙️",invite:"🔗",leaderboard:"🏆",ping:"📡",placeholders:"🧷","upload-file":"📎",
 "security-config":"🛡️","tag-role":"🏷️",rankup:"📈",interactionrole:"🎭",giveaway:"🎁",
 community:"🏘️",security:"🛡️",experience:"⭐",server:"🖥️",tools:"🧰","economy-dashboard":"🪙",
 social:"💬",automation:"⚙️",prefix:"🔤","server-info":"🗂️",automod:"🛡️",apply:"📝",
 invites:"✉️",market:"🌙",bank:"🏦",craft:"🧵",missions:"📜",collection:"🏅",upgrade:"🔧",
 boost:"✨",work:"💼",crime:"🗝️",prank:"🎭",courier:"📦",vault:"🧩",museum:"🏛️",
 mine:"⛏️",fish:"🎣",gather:"🌿",shop:"🛍️",buy:"🪙",sell:"💰",daily:"🎁",
 balance:"🪙",inventory:"🎒",wordgame:"🔤",archery:"🏹","coin-leaderboard":"🏆",
 roll:"🎲",interactions:"💞",wedding:"💍",race:"🌌",mod:"🔨","voice-rooms":"🔊",purge:"🧹",
 purgeall:"🧹",counter:"🔢",counting:"🔢",tickets:"🎟️",roles:"🏷️"
};
const SUBCOMMAND_EMOJIS = {
 create:"➕",edit:"✏️",delete:"🗑️",remove:"➖",add:"➕",configure:"⚙️",setup:"🛠️",
 status:"📊",list:"📋",start:"▶️",stop:"⏹️",settings:"⚙️",end:"🏁",view:"👀",
 open:"📂",set:"📝",disable:"⛔",enable:"✅",join:"🔗",leave:"🚪",warn:"⚠️",
 warnings:"📜",timeout:"⏳",untimeout:"🔓",kick:"👢",ban:"🔨",unban:"↩️",
 slowmode:"🐢",lock:"🔒",unlock:"🔓",nick:"🏷️",case:"📁",panel:"🧩",
 apply:"📝",resign:"🚪",shift:"🧩",propose:"💍",accept:"✅",decline:"🚫",
 language:"🌐",voice:"🔊",test:"🧪",channel:"📍",market:"🌙",rod:"🎣",
 pickaxe:"⛏️",fishing:"🐟",luck:"🍀",speak:"🗣️",archery:"🏹",wordgame:"🔤",
 equip:"✨",info:"ℹ️",publish:"📣",balance:"🪙",inventory:"🎒",shop:"🛍️",
 buy:"🪙",sell:"💰",daily:"🎁",mine:"⛏️",fish:"🎣",gather:"🌿",bank:"🏦",
 craft:"🧵",missions:"📜",recipes:"📖",make:"🛠️",deposit:"📥",withdraw:"📤",
 claim:"🎁",collection:"🏅",use:"🧪",catalog:"📚",privacy:"🔒"
};
const OPTION_EMOJIS = {
 user:"👤",user_id:"🆔",usuario:"👤",role:"🏷️",rol:"🏷️",reason:"📝",channel:"📍",
 channel_id:"🆔",channel_type:"🗂️",message:"💬",message_id:"🆔",amount:"🪙",
 number:"🔢",minutes:"⏱️",duration_minutes:"⏳",seconds:"⏱️",days:"📅",
 type:"🗂️",label:"🏷️",category:"📚",prize:"🎁",winners:"🏆",blocked_words:"🚫",
 timeout:"⏳",max_messages:"🔢",history_days:"📜",honeypot_channel:"🪤",
 honeypot_action:"🛡️",anti_spam:"🛡️",temporary_role:"⏳",final_role:"🏷️",
 remove_role:"➖",style:"🎨",start_number:"🔢",embed_title:"📝",
 embed_description:"📄",multiplier:"✖️",area:"🗺️",side:"🎲",enable:"✅",
 enabled:"⚙️",file:"📎",permissions:"🔐",form:"📝",phrase:"💬",response:"↩️",
 idea:"💡",job:"💼",item:"🎁",event:"🎉",join_message:"👋",leave_message:"🚪",
 response_channel:"📍",new_prefix:"🔤",links:"🔗",mentions:"👥",spam:"🚫",
 slot:"🔢",word:"🔤",title:"📝",description:"📄",nickname:"🏷️",level:"📈",
 value:"🔢",count:"🔢",recipient:"👤",sides:"🎲",emoji:"😀",duration:"⏳",
 target:"🎯",role_id:"🆔",recipe:"📖",period:"📅",text:"📝",text_channel:"💬",
 voice_channel:"🔊",language:"🌐",speed:"⚡",volume:"🔊",bot_id:"🤖",
 catalog:"📚",collection:"🏅",luck:"🍀",pickaxe:"⛏️",rod:"🎣",market:"🌙",
 fishing:"🐟",archery:"🏹",bow:"🏹",shift:"🧩",resign:"🚪"
};
function withDescriptionEmoji(description) {
  const value = String(description || "").trim()
    .replace(/^\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*\s*/u, "")
    .replace(/\bMolly\b/gi, "Bixie")
    .trim();
  return (value || "Consulta esta opción.").slice(0, 100);
}

function localizedDescription(name, kind, context = {}) {
  const original = String(name || "");
  const command = String(context.command || "");
  const parents = Array.isArray(context.parents) ? context.parents : [];
  if (kind === "option") {
    const path = [command, ...parents, original].filter(Boolean).join(".");
    const label = OPTION_NAMES_ES[original] || original.replace(/[-_]/g, " ");
    const description = OPTION_DESCRIPTION_OVERRIDES_ES[path]
      || OPTION_DESCRIPTIONS_ES[original]
      || ("Indica " + label + " para completar la acción.");
    return String(description).slice(0, 100);
  }
  if (kind === "subcommand") {
    const path = [command, ...parents, original].filter(Boolean).join(".");
    const parentPath = [...parents, original].filter(Boolean).join(".");
    const label = SUBCOMMAND_NAMES_ES[original] || original.replace(/[-_]/g, " ");
    const description = SUBCOMMAND_DESCRIPTIONS_ES[path]
      || SUBCOMMAND_DESCRIPTIONS_ES[parentPath]
      || SUBCOMMAND_DESCRIPTIONS_ES[original]
      || ("Abre esta opción para " + label + ".");
    return String(description).slice(0, 100);
  }
  return ROOT_DESCRIPTIONS_ES[original]
    || (COMMAND_LABELS_ES[original] ? "Abre las opciones para " + COMMAND_LABELS_ES[original] + "." : "Consulta esta función del servidor.");
}

function localizeOptions(options = [], command = "", parents = []) {
  for (const option of options) {
    const originalName = String(option.name || "");
    if (option.type === 1 || option.type === 2) {
      option.description = withDescriptionEmoji(localizedDescription(originalName, "subcommand", { command, parents }), SUBCOMMAND_EMOJIS[originalName] || "🔹");
      option.name = originalName;
      if (Array.isArray(option.options)) {
        localizeOptions(option.options, command, [...parents, originalName]);
      }
    } else {
      option.description = withDescriptionEmoji(localizedDescription(originalName, "option", { command, parents }), OPTION_EMOJIS[originalName] || "🔹");
      option.name = OPTION_NAMES_ES[originalName] || originalName;
    }
    if (Array.isArray(option.choices)) {
      for (const choice of option.choices) {
        choice.name = CHOICE_NAMES_ES[choice.name] || choice.name;
      }
    }
  }
}

export function localizeSlashCommand(command) {
  const localized = structuredClone(command);
  // Los nombres Slash se conservan en inglés; las descripciones y los campos visibles se localizan al español.
  const originalName = String(localized.name || "");
  localized.name = originalName;
  localized.description = withDescriptionEmoji(ROOT_DESCRIPTIONS_ES[originalName] || localizedDescription(originalName, "command"), ROOT_COMMAND_EMOJIS[originalName] || "✨");
  if (Array.isArray(localized.options)) localizeOptions(localized.options, originalName);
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
  mensajero:"courier", barista:"barista", bibliotecario:"librarian", sastre:"tailor", florista:"florist",
  observador:"observatory", cartografo:"anomaly_mapper", "cartógrafo":"anomaly_mapper", restaurador:"relic_restorer", vigilante:"storm_listener"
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
          return (name, ...args) => {
            const canonicalOptionName = String(name);
            const localizedOptionName = OPTION_NAMES_ES[canonicalOptionName] || canonicalOptionName;
            if (localizedOptionName !== canonicalOptionName) {
              try {
                return target[property](localizedOptionName, ...args);
              } catch (error) {
                // Some legacy command definitions still register the English option key.
                // Retry the canonical key instead of failing with CommandInteractionOptionNotFound.
                if (error?.code !== "CommandInteractionOptionNotFound") throw error;
              }
            }
            return target[property](canonicalOptionName, ...args);
          };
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
