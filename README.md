# Molly

**Versión actual: 0.44.33**

**Novedades 0.44.33:** la sincronización contrasta cada registro Slash global y de servidor con el catálogo vigente, elimina comandos obsoletos antes de publicar y comprueba que no queden nombres antiguos.

**Novedades 0.44.32:** bodas con embeds y GIF independientes para propuesta, aceptación, rechazo y estado; el canal privado de animaciones muestra el catálogo completo al escribir `interactions`; se retiraron accesos Slash duplicados que abrían paneles idénticos y se centralizó la configuración comunitaria.


**Novedades 0.44.27:** los turnos laborales y las actividades completadas pueden descubrir esencia de forma aleatoria: probabilidad del 8% y hallazgos de 1 a 3 puntos. La recompensa se integra con el perfil racial existente.

**Novedades 0.44.25:** los embeds solo se guardan cuando se pulsa **Guardar plantilla**; publicarlos no crea una copia editable. Se eliminan los índices históricos de publicaciones y se incorporan editores para el panel y los mensajes de CAPTCHA.

**Novedades 0.44.24:** se recupera el editor de identidad de Molly por servidor: apodo, avatar, banner y biografía, disponible desde `/botprofile`, el dashboard de Discord y el dashboard web.

**Novedades 0.44.23:** /invites incorpora seguimiento real, un aviso predeterminado en texto normal, contador acumulado por invitador y placeholders propios. También se habilitan /invites panel, /invites configure y /invites status.

Molly es un bot de Discord con herramientas de comunidad, seguridad y moderación, roles, perfiles, Social, economía, tickets y un dashboard web. La interfaz, las descripciones, las opciones visibles y la documentación están en español. Los identificadores de todos los comandos y subcomandos se mantienen en inglés. Los comandos que ya disponen de versión con prefijo pueden ejecutarse con el prefijo configurable del servidor (por defecto `m;`), escribiendo `molly <comando>` o mencionando a Molly antes del comando; las tres formas comparten los mismos controladores y argumentos; Las interacciones se publican como comandos Slash globales con sus nombres principales en inglés (`/hug`, `/kiss`, `/pat`, etc.); TTS es personal por usuario y se configura con `/tts info`, `/tts enable`, `/tts disable`, `/tts language`, `/tts voice`, `/tts status` y `/tts test`, o con `m;tts` y sus subcomandos. Se conservan los comandos con prefijo como compatibilidad. Se conservan alias anteriores en español para mantener compatibilidad, pero los nombres principales documentados son los ingleses.


## Paneles unificados de Discord y web

Los comandos de configuración agrupados abren paneles privados dentro de Discord. El punto de entrada general es `/dashboard`; cada categoría conserva sus controles específicos y sus rutas de navegación. Los módulos de formularios, tickets, seguridad, moderación, roles, comunidad, niveles, herramientas y economía mantienen sus propios controladores y almacenamiento. Los accesos rápidos que sirven para acciones frecuentes siguen siendo comandos independientes.

El dashboard web (`/dashboard`) utiliza OAuth2 de Discord. Después de iniciar sesión, selecciona un servidor que administres y en el que Molly esté instalada. Desde allí puedes consultar el resumen y configurar eventos, embeds, botones, formularios, tickets, moderación, CAPTCHA, Honeypot, roles por actividad, autorreacciones, alianzas y la ficha pública del servidor. Los formularios pueden publicarse para Discord, la web o ambos canales de respuesta. También encontrarás **Perfil de Molly**, separado de la ficha pública de Molly Servers, para cambiar el apodo del bot, su avatar, banner y biografía dentro del servidor seleccionado.

Las operaciones de escritura requieren una sesión válida y token CSRF. El servidor comprueba de nuevo que la cuenta autenticada siga siendo miembro y conserve permisos de administración compatibles; los roles y canales se validan dentro del servidor seleccionado. La web muestra el error de la API cuando una acción no puede completarse, en lugar de ocultarlo con un mensaje genérico.

El sitio público conserva fondos ilustrados por estación (imágenes locales de invierno, primavera, verano y otoño) y partículas animadas. El diario de Molly y sus accesos ocultos fueron retirados. Las animaciones respetan la preferencia de movimiento reducido del sistema.

## Economía, trabajos y viviendas

La economía es global por usuario: los Bolts, el banco, los objetos, los empleos y la vivienda acompañan a la cuenta entre servidores. Los niveles y la experiencia siguen siendo específicos de cada servidor.

- Empleo: `/work list`, `/work apply`, `/work status`, `/work shift` y `/work resign`. Con prefijo: `m;work`, `m;work list`, `m;work apply PUESTO`, `m;work shift` y `m;work resign`. Cada turno es un minijuego de tres preguntas cortas A/B/C, narradas desde el punto de vista del trabajador. Los comienzos de turno y las situaciones tienen detalles aleatorios propios de cada oficio, personajes secundarios peculiares, contratiempos simpáticos y opciones para conseguir propina extra. Cuando el empleo admite propinas, acertar el plan especial añade un 18 % del pago base; los bonos de combo se mantienen.
- Vivienda: `/house catalog`, `/house buy`, `/house view`, `/house invite` y `/house privacy`. Con prefijo: `m;house catalog`, `m;house buy cottage|apartment|observatory (casa pequeña, apartamento o ático)`, `m;house view`, `m;house invite @usuario` y `m;house public/private`.
- Decoración y avatar: compra mobiliario y accesorios desde `/shop`, en las categorías Vivienda y Avatares. Abre tu casa mediante el enlace personal que genera `/house view` para editar distribución, colores, suelo, privacidad y avatar.
- Perfil: el editor del perfil permite restaurar avatar, banner, fondo, transparencia, color, paleta y distribución. Cada usuario solo puede editar su propio perfil y su propia casa.

La presencia de transmisión utiliza la variable existente `MOLLY_STREAM_URL`. Discord requiere una URL HTTPS compatible de Twitch o YouTube para mostrar el tipo de actividad Transmitiendo.

## Comandos personales

- TTS personal: ejecuta `/tts info` o `m;tts` para abrir la guía. Comandos Slash: `/tts enable`, `/tts disable`, `/tts language`, `/tts voice`, `/tts status` y `/tts test`; con prefijo: `m;tts enable`, `m;tts disable`, `m;tts language es-CO`, `m;tts voice female`, `m;tts voice male`, `m;tts voice deep`, `m;tts voice young_male`, `m;tts voice young_female`, `m;tts status` y `m;tts test`. Molly reproduce el audio en memoria directamente en el canal de voz, sin adjuntos de texto. Niño y niña son presets de tono juvenil sobre voces neuronales existentes, no modelos infantiles independientes.
- Interacciones: `/hello`, `/hug`, `/kiss`, `/pat`, `/cry`, `/carry`, `/blush` y las demás acciones del catálogo. También funcionan con el prefijo del servidor (`m;hug`, `m;kiss`), con el alias textual `molly hug` o `molly abrazar`, y mencionando al bot antes del comando (`@Molly hug`). Las acciones dirigidas a otra persona aceptan una mención o una respuesta a su mensaje.
- Estado AFK: `m;afk [motivo]`, `molly afk [motivo]` o menciona a Molly y escribe `afk [motivo]`. Para volver, usa `m;back`, `molly back` o la mención seguida de `back`. Estas respuestas no añaden el botón automático «Salir».
- GIF de interacciones: Molly evita repetir los dos últimos GIF de la misma categoría mientras haya animaciones alternativas. Con dos GIF disponibles, alterna entre ellos; con uno solo, la repetición es inevitable.

## Administración en Discord

El punto de entrada para la configuración administrativa es **`/dashboard`**. Abre un panel privado organizado por secciones: Comunidad, Seguridad, Roles, Experiencia y niveles, Tickets, Servidor, Herramientas, Economía y Entretenimiento. Cada opción muestra qué hace antes de abrir sus controles. Los ajustes se guardan por servidor y los controladores validan los permisos y la jerarquía de Discord.

No hace falta memorizar un comando diferente para cada ajuste. Las funciones de configuración se administran desde el dashboard; los comandos independientes se conservan para acciones frecuentes, tareas directas y funciones que los miembros utilizan sin administrar el servidor.

**Perfil de Molly por servidor**

- `/botprofile panel`: abre el editor privado de la identidad de Molly en el servidor actual. Desde allí puedes cambiar el apodo y la biografía; también enlaza al dashboard web para cargar avatar y banner.
- `/botprofile edit`: cambia el apodo (`nickname`), la biografía (`bio`) o adjunta un avatar y/o banner (`avatar`, `banner`).
- `/botprofile reset`: restaura el nombre, avatar y banner globales de Molly y elimina la biografía local de ese servidor. Requiere Gestionar servidor.

**Comandos directos de administración y herramientas**

- `/dashboard`: abre el centro de configuración del servidor.
- `/security`: abre directamente **Seguridad**, con CAPTCHA, Honeypot, AutoMod y el centro de protección.
- `/roles setup`: abre directamente la sección Roles del dashboard.
- `/roles add` y `/roles remove`: asignan o retiran roles de una persona o de los miembros que el moderador puede administrar. En `add`, selecciona el rol; en `remove`, selecciona hasta 25 roles. El campo de usuario es opcional: si se omite, la operación se aplica al grupo administrable, con un límite de 1.000 miembros por ejecución.
- `/alliances`: abre el administrador de alianzas para configurar la recepción, publicación y revisión de comunidades aliadas.
- `/interactionrole`: abre directamente Roles → Roles por reacción. Desde su menú puedes crear, consultar o retirar reglas.
- `/apply`: abre el panel privado para crear, editar, publicar, revisar y eliminar formularios. Solo está disponible para responsables del servidor.
- `/mod`: reúne las acciones de moderación, protección y consulta de expedientes; sus opciones requieren los permisos adecuados.
- `/verification setup`, `/verification status` y `/verification disable`: accesos directos para activar, revisar o pausar CAPTCHA. La configuración avanzada y todos sus roles siguen disponibles en **Dashboard → Seguridad → CAPTCHA y verificación**.
- `/automod`: abre directamente los controles centrales de AutoMod y protección automática dentro de Seguridad. Usa `/mod automod` para llegar al mismo panel desde las herramientas de moderación.
- `/report`: permite que cualquier miembro envíe un reporte privado al equipo. El servidor debe tener configurado el canal de registros mediante `/mod modlog`; cada miembro tiene un intervalo mínimo de 60 segundos entre reportes.
- `/purge` y `/purgeall`: limpian mensajes con los permisos y límites correspondientes.
- `/giveaway start` y `/giveaway end`: crean un sorteo o finalizan uno activo directamente, sin tener que abrir el menú del dashboard.
- `/counter create`, `/counter list`, `/counter label`, `/counter edit` y `/counter delete`: administran los canales de contadores del servidor.
- `/counting configure` y `/counting status`: configuran o consultan el canal del juego de conteo.
- `/embed`: abre el creador privado y la biblioteca de **plantillas guardadas explícitamente**. Solo se conserva un diseño cuando pulsas **Guardar plantilla**; puedes cargarlo, editarlo y guardar cambios. **Publicar embed** envía el contenido a Discord sin guardarlo y no podrás editar esa publicación desde Molly. **Eliminar plantilla** borra solo el diseño guardado, no el mensaje publicado.
- `/placeholders`: consulta las variables que puedes utilizar en mensajes y embeds.
- `/upload-file`: guarda un adjunto de Discord y devuelve su enlace público.
- `/autoreact`: administra reglas de autorreacción.
- `/voice`: conecta o desconecta a Molly del canal de voz.
- `/rankup`: activa, pausa o consulta el sistema de experiencia del servidor.
- `/register` y `/bump`: registran la comunidad o aumentan su visibilidad en Molly Servers; son acciones distintas.
- `/bump-reminder`: consulta cuándo corresponde el siguiente recordatorio.
- `/community panel`: abre la configuración comunitaria, incluidas las invitaciones.
- `/invites status`: consulta el total acumulado y los invitadores con más entradas.
- `/community test`: publica una prueba de un evento comunitario.

Los identificadores de comandos y subcomandos están en inglés. Las descripciones, los paneles y las respuestas visibles de Molly se muestran en español.

## Roles

La sección **Roles** agrupa las funciones de administración de roles del servidor:

- **Roles por etiqueta:** asigna un rol a los miembros que tengan activa la etiqueta del servidor.
- **Roles por actividad:** entrega o retira roles al alcanzar una cantidad de mensajes configurada. Estas reglas son independientes del sistema de XP.
- **Roles por reacción:** vincula una reacción a un mensaje con un rol que los miembros pueden obtener o retirar.
- **Autorroles y roles permanentes:** permite elegir hasta cinco roles que Molly asigna automáticamente cuando una persona entra, y roles que restaura cuando un miembro vuelve al servidor.
- **Asignación manual:** administra los roles de una persona o de los miembros que el responsable puede gestionar.

Los comandos manuales también están disponibles con prefijo:

- `m;roles add @rol [@usuario]`
- `m;roles remove @rol1 @rol2 [@usuario]`

Al omitir la persona, Molly aplica el cambio a los miembros que el responsable puede administrar. Las operaciones masivas tienen un límite de 1.000 miembros por ejecución. Se omiten los miembros que superen la jerarquía del responsable y los roles que Molly no pueda gestionar. No se modifican roles administrados por integraciones, el rol @everyone ni roles iguales o superiores al rol más alto de Molly.

**CAPTCHA no forma parte de Roles.** Sus roles propios de verificación —verificado, temporal, definitivo y retirada al completar el proceso— se configuran exclusivamente en **Dashboard → Seguridad → CAPTCHA y verificación**. Los roles genéricos que se asignan al entrar pertenecen a **Roles → Autorroles**.

## Seguridad y moderación

La sección **Seguridad** contiene las medidas de protección del servidor:

- **CAPTCHA y verificación:** método de desafío, canal, vigencia, intentos, rol verificado, rol temporal, rol definitivo, rol que se retira al verificar y publicación del panel. El editor también permite personalizar el título, descripción y color del embed público, además de los mensajes de respuesta incorrecta, intentos agotados, desafío vencido, éxito y error al asignar roles. Los campos vacíos conservan los textos predeterminados. Placeholders disponibles: `{mention}`, `{username}`, `{attempts}` y `{server}`.
- **Honeypot:** canal trampa, canal del aviso, acción aplicada y cantidad de historial que se elimina cuando corresponde.
- **AutoMod:** consulta y registro de acciones de protección automática, incluidas las reglas nativas configuradas en Discord.
- **Centro de seguridad y moderación:** acciones manuales, protección automática, controles anti-raid, filtros y expedientes. También puedes abrir la sección con `/security`, configurar filtros con `/automod` y administrar sanciones con `/mod`.

En Discord, entra en `/dashboard` → Seguridad → CAPTCHA y verificación → **Editar embed y mensajes**. En la web, los mismos campos están en `/dashboard` → Seguridad → Verificación CAPTCHA. Los roles de CAPTCHA permanecen dentro del propio módulo de Seguridad; no se muestran en la sección Roles. Las respuestas de configuración son privadas y cada acción respeta los permisos y la jerarquía del servidor. Molly no puede moderar miembros ni administrar roles que estén por encima de su posición.

## Comunidad, herramientas y soporte

La sección **Comunidad** reúne bienvenida pública o privada, despedida, anuncios de boost (con un rol personalizable que se asigna a quien impulsa el servidor), celebraciones de cumpleaños, registros, sorteos, alianzas, invitaciones y formularios. `/community panel` es el acceso único para configurar estos eventos y seleccionar el apartado que necesitas; ya no hay comandos independientes `/setwelcome`, `/setbye` ni `/setboost` que abran paneles repetidos. El selector de categorías del dashboard permite entrar y volver entre Comunidad, Seguridad, Roles, XP, Herramientas, Tickets, Servidor y Economía. `/apply` conserva su panel independiente para administrar varios formularios de un servidor. Los comandos Slash operativos, como `/embed`, `/apply`, `/roles`, `/security`, `/automod`, `/giveaway`, `/counter` y `/counting`, siguen disponibles para sus acciones concretas. El selector de categorías incluye tres páginas de administración de comandos: frecuentes, utilidades y economía. Cada entrada muestra sus usos en el servidor y globales y permite activar o desactivar su uso en ese servidor.

En **Invitaciones**, abre `/community panel` y selecciona el apartado Invitaciones para elegir el canal, editar el texto normal y activar el seguimiento. Molly necesita el permiso **Gestionar servidor** para consultar los enlaces de invitación, además de **Ver canal** y **Enviar mensajes** en el canal elegido. El mensaje predeterminado es: `{member} entró al servidor gracias a la invitación de {inviter}. {inviter} ha invitado a {inviteCount} personas en total.` Los contadores se conservan por servidor; al inicializarse, Molly incorpora los usos que Discord todavía muestra para enlaces activos. Los enlaces eliminados antes de que Molly pudiera registrar sus usos no pueden recuperarse. `/invites status` muestra el total y el ranking de invitadores. Placeholders disponibles: `{inviter}`, `{inviterName}`, `{inviterUsername}`, `{inviterTag}`, `{inviterId}`, `{inviteCode}`, `{inviteUrl}`, `{inviteLink}` y `{inviteCount}` (también `{invitesCount}`, `{inviterInviteCount}` y `{inviteUses}`).

En **Herramientas**, `/embed` abre el creador privado. La barra superior lista los embeds publicados por su título y permite seleccionarlos; también incluye la opción de crear uno nuevo. Al elegir una publicación se recupera el mensaje original. El menú secundario permite editar campos, agregar botones, cargar o guardar plantillas y eliminar el embed seleccionado. Las publicaciones se guardan en una biblioteca por servidor. Al abrir el editor por primera vez, Molly importa el historial de embeds antiguos que puede leer y guarda los resultados en bloque. Los embeds publicados solo muestran los botones de enlace configurados; no incluyen controles administrativos.

Los tickets se administran desde **Dashboard → Tickets y soporte** o desde el dashboard web.


## Cumpleaños y embeds por evento

Cada usuario registra su fecha completa con `/birthday set date`; el campo acepta formatos como `25/12/2008`, `2008/12/25`, `25 de diciembre de 2008` o `veinticinco de diciembre de dos mil ocho`. También reconoce el día, el mes y el año escritos con palabras o números, y convierte el resultado al formato interno. La fecha completa se guarda en privado; `/birthday show` la consulta de forma privada y `/birthday remove` la elimina. El equipo con permiso **Gestionar servidor** abre `/birthday panel`, un panel privado desde el que selecciona el canal de anuncios, define la zona horaria, edita el texto y las imágenes del embed y publica una vista previa. Las felicitaciones se envían una vez al día según la zona horaria configurada.

El embed predeterminado incluye un saludo, el nombre de la persona, el día y mes del cumpleaños y la edad que cumple ese día. Molly calcula la edad automáticamente con el año de nacimiento registrado y el año del cumpleaños; `{age}` devuelve el número y `{age_line}` una frase lista para usar. Al registrar su fecha, la persona acepta que el anuncio indique cuántos años cumple. El año de nacimiento permanece privado y no se publica en las felicitaciones. Los administradores nunca necesitan consultar las fechas personales para configurar el evento.

Los anuncios de subida de nivel también tienen plantillas aisladas: un embed general y un embed independiente para cada nivel exacto. Desde **Dashboard → Experiencia y niveles**, edita el embed general o crea una plantilla para un nivel concreto; la plantilla específica tiene prioridad al llegar a ese nivel. Los embeds de bienvenida, cumpleaños y XP permanecen separados entre sí.

### Variables de cumpleaños y rangos

- Cumpleaños: `{birthday_date}`, `{day}`, `{month}`, `{month_name}`. `{age}` calcula los años que cumple la persona y `{age_line}` ofrece la frase «Hoy cumple N años».
- Subidas de nivel: `{member}`, `{username}`, `{userId}`, `{level}`, `{oldLevel}`, `{levelsGained}`, `{xp}` y `{nextLevel}`.
- Los placeholders generales disponibles y los de invitaciones, tickets y eventos se consultan con `/placeholders`. Cada módulo documenta qué variables entiende; las variables de un sistema no son universales.


## Bodas y biblioteca de GIF

El sistema de bodas ofrece cuatro eventos independientes. **/wedding proponer @usuario** publica un embed de declaración —por ejemplo, «A le ha declarado su amor a B y le ha propuesto matrimonio»— con botones para que solo la persona destinataria acepte o rechace. Al responder, Molly actualiza la publicación original con un embed y un GIF propios de la aceptación o el rechazo. **/wedding estado** muestra la situación de pareja mediante su propio embed. Los GIF se toman de la biblioteca privada, no de una API externa.

En el canal configurado mediante `MOLLY_IMAGE_CHANNEL_ID`, escribe **`interactions`** para recibir un catálogo paginado con las categorías, la cantidad de GIF y los enlaces a cada animación guardada. Para añadir GIF de bodas, escribe el identificador de una categoría y envía las animaciones en los mensajes siguientes: `wedding_propose`, `wedding_accept`, `wedding_decline` o `wedding_status`. Cada categoría conserva su propia colección. El catálogo incluye también las interacciones sociales normales, como `hug`, `kiss` y `pat`.

## Comandos personales y Social

Los comandos personales de consulta usan prefijo; las acciones sociales también permanecen publicadas como comandos Slash globales. Usa `m;help`, `m;profile`, `m;avatar [@usuario]`, `m;profile-customize`, `m;top`, `m;ping`, `m;invite`, `m;placeholders`, `m;uploadfile` y `m;social`. El comando `/avatar` acepta el campo opcional `user`, muestra la imagen en tamaño completo y conserva los GIF animados. También están disponibles `m;anonymous TEXTO`, `m;suggestion TEXTO`, `m;server-info` y `m;bump-reminder` para enviar un mensaje anónimo, sugerencias al equipo, consultar información del servidor y ver cuándo corresponde el siguiente bump. El prefijo puede cambiarse por servidor desde `/prefix`; todos los comandos con prefijo reconocen automáticamente el valor configurado en cada servidor. En mensajes directos se conserva `m;`.

Las interacciones usan comandos principales en inglés y se publican tanto como Slash globales (`/hug`, `/kiss`, `/pat` y el resto del catálogo) como con el prefijo del servidor (`m;hug`, `m;kiss`, `m;pat`, `m;facepalm`, `m;happy`). También aceptan `molly <acción>` y la mención directa de Molly, por ejemplo `molly abrazar @usuario` o `@Molly hug @usuario`. También funcionan alias en español como `m;abrazar`, `m;besar`, `m;acariciar`, `m;sonreír` y `m;alegrarse`. Para una interacción dirigida a otra persona, responde a su mensaje con el comando o menciona a la persona; Molly publicará la interacción con su GIF. Si una categoría no tiene GIF cargados, Molly vuelve a revisar el historial del canal de biblioteca antes de responder. Las acciones personales `/cry`, `/sleep`, `/happy` y `/confused` (también `m;cry`, `m;sleep`, `m;happy` y `m;confused`) no requieren destinatario. Sus contadores registran la acción realizada por quien ejecuta el comando, sin duplicarla como una interacción recibida. Los resultados extensos y catálogos disponen de un botón `Cerrar` que solo puede usar quien abrió el mensaje.

La biblioteca de GIF utiliza el canal `1579210470450143403` por defecto. Se puede cambiar mediante `MOLLY_IMAGE_CHANNEL_ID`. Molly conserva las animaciones registradas en PostgreSQL y en el respaldo local; también revisa el historial del canal al iniciar para recuperar GIF que ya se habían publicado.

## Formularios y postulaciones

Cada servidor puede gestionar hasta 20 formularios independientes desde un único comando: `/apply`. Este comando abre un dashboard privado con acciones para crear, seleccionar, configurar, editar, publicar, revisar y eliminar formularios; no hay subcomandos separados para cada acción. Cada formulario puede incluir hasta 40 preguntas y tener su propio canal de publicación, canal privado de respuestas y modalidad Discord, web o ambas.

La caducidad se configura entre 1 y 240 horas desde la creación del formulario. El valor predeterminado es 240 horas (10 días); las respuestas nuevas no reinician el plazo. Al vencer, Molly elimina el formulario y retira el panel publicado cuando está disponible. Las respuestas se conservan hasta 90 días, las sesiones incompletas 24 horas y los registros individuales de invitaciones 90 días.

## Economía

La economía personal mantiene una única billetera, banco e inventario globales por usuario. Las operaciones de usuario se ejecutan con prefijo: `m;balance`, `m;inventory`, `m;shop`, `m;buy ID`, `m;sell ID`, `m;daily`, `m;coin-leaderboard`, `m;bank balance`, `m;bank deposit AMOUNT`, `m;bank withdraw AMOUNT`, `m;craft recipes`, `m;craft make ID`, `m;missions`, `m;missions claim daily`, `m;collection`, `m;use ID`, `m;wordgame`, `m;mine`, `m;fish`, `m;gather`, `m;archery`, `m;upgrade`, `m;boost` y `m;work`. El catálogo, el inventario y los selectores muestran un ID numérico único por objeto. Puedes usar ese número o el nombre/alias del artículo: por ejemplo, `m;buy 1001`, `m;buy pico`, `m;buy picota` o `m;buy pikaxe`. También funcionan `m;sell ID o nombre` y `m;use ID o nombre`; se conservan los alias españoles `m;buy` y `m;sell`. Los IDs numéricos se mantienen estables entre reinicios. `m;use ID` abre cajas y consume objetos. Algunas cajas requieren llaves: la caja de herramientas usa una llave pequeña y el maletín de seguridad una llave reforzada. Puedes fabricarlas con `m;craft make small_key` y `m;craft make security_key`; las cajas comunes también pueden entregar llaves. La billetera, el banco y el inventario siguen siendo globales por usuario.

La experiencia y los niveles son independientes por servidor y usuario. Las subastas se organizan por servidor, mientras los Bolts siguen perteneciendo a cada cuenta: usa `m;auction list`, `m;auction create ID CANTIDAD PRECIO MINUTOS`, `m;auction bid ID PUJA` y `m;auction cancel ID`. También están disponibles como `/auction list`, `/auction create`, `/auction bid` y `/auction cancel`. Los objetos quedan reservados hasta el cierre; las pujas se retienen en Bolts virtuales y se devuelven si alguien supera tu oferta. No hay pagos reales. Los ajustes del mercado temporal se administran desde `/market canal` y el dashboard con `/economy-settings`.


## TTS personal por usuario

Cada persona gestiona sus propias preferencias, que se guardan globalmente en su cuenta y se aplican en todos los servidores. Molly utiliza una identidad visual y una comunicación centradas en funciones prácticas para comunidades de Discord. TTS se configura principalmente con `/tts enable`, `/tts disable`, `/tts language`, `/tts voice`, `/tts status` y `/tts test`. Se conservan `m;tts` como alias compatibles. Puedes elegir idioma, voz femenina, masculina o grave. Cuando activas `/tts enable` y estás dentro de un canal de voz, Molly se conecta al canal y lee automáticamente tus mensajes de texto normales con el idioma y la voz que elegiste. No necesitas escribir `diga:`. Los comandos no se leen en voz alta. Cada persona controla su propia activación.

## Personalización del embed AFK

`m;afk-embed` abre el editor del embed AFK. Cada usuario guarda una sola plantilla global en su cuenta: título, descripción, color, autor, iconos, miniatura, imagen y pie de página. El diseño se reutiliza cuando esa persona activa AFK en cualquier servidor y cuando Molly avisa que está ausente. El estado AFK y su motivo siguen siendo independientes por servidor; cambiarlo en uno no altera los demás.

Variables disponibles: `{user}`, `{username}`, `{reason}`, `{server}`, `{avatar}`, `{duration}`, `{date}` y `{time}`.

## Presencia automática

Molly alterna cada 15 segundos entre dos únicas presencias: un globo personalizado `💬 Usa /help para ver todos los comandos` y la actividad **Transmitiendo** con el enlace de YouTube configurado en `MOLLY_STREAM_URL`. El globo utiliza `ActivityType.Custom` y envía el texto en `state`; Discord oculta el campo `name` de esa actividad. Si `MOLLY_STREAM_URL` no contiene una URL HTTPS admitida de YouTube o Twitch, la actividad Transmitiendo no se añade.

## Interfaz web

El sitio mantiene una presentación centrada en el texto y en el contenido, sin recuperar tarjetas decorativas para cada bloque. Los botones y controles siguen siendo visibles y utilizables, con superficies moradas oscuras, bordes discretos y estados de interacción sobrios, sin gradientes brillantes.

## Dashboard web y documentación

- Web: https://molly.go.altare.global/
- Dashboard web: https://molly.go.altare.global/dashboard
- Manual: https://molly.go.altare.global/help
- Política de privacidad: https://molly.go.altare.global/privacy
- Términos de servicio: https://molly.go.altare.global/terms
- Repositorio: https://github.com/michuucrac-max/molly

El manual web se organiza por función. Cuando se añade una novedad, se actualizan directamente las instrucciones, los requisitos y los ejemplos de la sección correspondiente, sin mantener un historial de versiones dentro del manual.

## Organización del repositorio

El proyecto separa ahora tres responsabilidades para que editar una parte no implique modificar las demás:

- **Comandos:** `commands/manifest.json` define el orden de las secciones y `commands/sections/*.json` mantiene las rutas del dashboard y los comandos independientes de Comunidad, Seguridad, Roles, Experiencia, Tickets, Servidor, Herramientas, Economía, Social y funciones personales. `commands/registry.js` carga y valida ese catálogo al iniciar.
- **Web:** `web/portal.js` contiene el servidor Express, OAuth2 y las rutas de la API. `web/public/` contiene únicamente la interfaz, HTML, CSS, JavaScript e imágenes. La guía técnica está en `web/SETUP.md`.
- **Lógica del bot:** los controladores JavaScript de cada función permanecen separados en la raíz (por ejemplo, `economyFeatures.js`, `moderationFeatures.js` y `ticketFeatures.js`). Los JSON no contienen código ejecutable: organizan las secciones y el enrutamiento sin sustituir los controladores.

Para reorganizar un comando, edita el JSON de su sección y reinicia Molly. Para cambiar cómo funciona, modifica el controlador indicado en ese JSON. Para diseñar la web, trabaja dentro de `web/public/`; para cambiar su API o autenticación, utiliza `web/portal.js`. La validación de GitHub Actions comprueba el catálogo, los controladores y las rutas antes de aceptar cambios.

## Configuración y desarrollo

Molly utiliza Node.js 22 y una base de datos PostgreSQL externa. Los nombres de variables de entorno utilizados por la instalación incluyen:

- `TOKEN`
- `DATABASE_URL`
- `DISCORD_CLIENT_ID`
- `DISCORD_CLIENT_SECRET`
- `DISCORD_REDIRECT_URL`
- `PUBLIC_BASE_URL`
- `WEB_SESSION_SECRET`
- `GITHUB_TOKEN`
- `MOLLY_IMAGE_CHANNEL_ID`
- `MOLLY_STREAM_URL` (opcional; URL de Twitch o YouTube para mostrar la actividad Transmitiendo).

No publiques tokens, credenciales, cookies ni claves de entorno. Concede a Molly solo los permisos requeridos por los módulos habilitados y comprueba la jerarquía de roles antes de activar funciones automáticas.

Para validar los archivos JavaScript, ejecuta `node --check` sobre los archivos del proyecto. GitHub Actions también valida la sintaxis de JavaScript, los scripts públicos y los scripts integrados en las páginas HTML.



### TTS para canales de voz

TTS no tiene canales ni ajustes globales del servidor. Cada usuario activa o desactiva su propia lectura con `/tts enable` y `/tts disable`, elige idioma con `/tts language`, voz con `/tts voice`, consulta sus ajustes con `/tts status` y reproduce una prueba con `/tts test`. Luego envía un mensaje de texto normal mientras está conectado a voz y Molly lo lee automáticamente. Se mantienen los alias `m;tts` por compatibilidad.
