# Bixie

Bixie está creciendo mucho y cada vez llega a más comunidades. Seguimos ampliando sus herramientas y esperamos llegar a más usuarios y servidores.

**Novedades 0.44.83:** el gestor `/emoji` y `b;emoji` ahora reúne las acciones Agregar, Editar y Eliminar. La eliminación acepta varios nombres o `TODOS` desde el menú y exige confirmación antes de borrar. Se retiran `/emoji-delete`, `/emoji-library`, `/emojis` y los atajos antiguos de biblioteca. Al iniciar, Bixie elimina todos los emojis registrados por la antigua biblioteca, sin importar su etiqueta de origen; los emojis creados con el gestor manual `/emoji` se conservan.

**Novedades 0.44.68:** Bixie prepara una biblioteca de hasta 1.000 emojis personalizados distintos, con diseños estáticos y animados de estilos como Cute, Furry, animales, reacciones, seguridad, anime, videojuegos, memes, pixel art, aesthetic, corazones y blobs. Se filtran fuentes NSFW y se verifica el hash de cada archivo para evitar repetir imágenes. Los emojis se crean realmente en los servidores privados de reserva y se conserva la autoría del recurso. Cada servidor utilizado recibe una galería paginada en `#general` o `#emojis`; `/emojis` permite consultar el catálogo global.


**Novedades 0.44.64:** al añadir Bixie a un servidor nuevo, se sincronizan sus comandos administrativos en ese servidor sin volver a modificar el catálogo global. El dashboard y los paneles reconocen correctamente el permiso Administrador de Discord además de Gestionar servidor y la propiedad del servidor. Bixie comprueba automáticamente su rol identificador en los servidores existentes al iniciar y al incorporarse a uno nuevo; lo crea sin permisos propios y se lo asigna cuando el bot tiene Gestionar roles y la jerarquía lo permite. Los enlaces de instalación solicitan Gestionar servidor y Gestionar roles para habilitar estas funciones.


**Gestor manual de emojis:** usa `/emoji` o `b;emoji` dentro del servidor y elige Agregar, Editar o Eliminar. La plantilla de creación y edición admite lotes de hasta 250 emojis con enlaces CDN de Discord o archivos adjuntos. Para eliminar, selecciona Eliminar emojis y escribe nombres separados por comas o `TODOS`; Bixie muestra una vista previa y solicita confirmación. Solo quien inició la operación puede confirmarla durante cinco minutos. Los emojis administrados por integraciones se omiten. El importador y los comandos antiguos de la biblioteca ya no están disponibles.


**Novedades 0.45.1:** la Torre de Babel ahora tiene una página web pública y animada. Cualquier usuario puede abrirla con `/babel` y aportar desde la web con su cuenta de Discord o directamente con `/babel mensaje`; todas las aportaciones comparten el enfriamiento global de una hora. Se conserva el sistema de entregas programadas de roles y la retirada de viviendas de la versión anterior.

**Versión actual: 0.45.1**

**Novedades 0.44.62:** se corrige la colocación de la vegetación para que algas, pastos, corales, anémonas y arrecifes queden anclados por su base al fondo marino. Los peces comunes vuelven a las aguas superiores; los peces luminosos permanecen en el abismo. Se corrige la orientación de peces y eventos para que coincida con su dirección de nado, manteniendo los eventos aleatorios.
**Novedades 0.44.61:** los peces comunes nadan ahora en las aguas superiores y los peces bioluminiscentes quedan separados en la zona abisal. El ecosistema incorpora bosques de algas, pastos marinos, corales, anémonas y formaciones de arrecife. Los eventos aleatorios conservan ballenas, bancos de peces y mantarrayas, y suman delfines y tortugas marinas.
**Novedades 0.44.60:** se restaura la respiración mínima de la ilustración propia de Bixie, con movimiento de 3 píxeles y respeto por la preferencia de movimiento reducido. El fondo continúa siendo mar abierto, sin observatorio, y los eventos oceánicos conservan sus capas y profundidades.
**Novedades 0.44.59:** se sustituye el fondo equivocado por mar abierto, sin el observatorio. La superficie, las aguas medias, la zona profunda y el abismo vuelven a diferenciarse; los peces luminosos y los eventos aleatorios se mantienen dentro de la escena ligada al documento.
**Novedades 0.44.58:** el mar se oscurece y permanece unido al documento, con peces bioluminiscentes en la zona abisal y peces de superficie tenues. No fija el escenario a la ventana.

**Novedades 0.44.57:** la portada deja de cargar el sprite y el globo de Molly; la imagen propia de Bixie recibe únicamente un movimiento muy leve. Se definen franjas de superficie, aguas medias y abismo, con fauna distribuida por profundidad.

**Novedades 0.44.56:** la web recupera eventos oceánicos aleatorios (ballenas, bancos de peces y mantarrayas), corrige la orientación y la posición de los peces. Los botones vuelven a mostrar su texto completo y los emojis de la interfaz se convierten en iconos SVG transparentes con temática marina y astronómica. También se corrigen unidades tipográficas defectuosas en la documentación.

**Novedades 0.44.55:** el creador y editor de emojis limpian las plantillas, los bloques enviados y el comando `finalizar` al terminar o cancelar. Bixie comprueba que tenga Gestionar mensajes en el canal, prioriza las sesiones activas frente a otros filtros y confirma los renombrados con Discord.

**Novedades 0.44.54:** el formato de apodo se vuelve a aplicar al cambiar el nombre visible dentro del servidor. Por ejemplo, `ellie el mas pro` pasa a `ellie el mas pro VIP`. Bixie distingue ese cambio de los cambios globales de la cuenta y de sus propias actualizaciones automáticas.

**Novedades 0.44.53:** los gestores de emojis, canales y roles ya no caducan ni necesitan responder al mensaje de plantilla; aceptan varios mensajes hasta escribir `finalizar` o `cancelar`. Emojis admite hasta 250 elementos, con enlaces CDN o varias imágenes adjuntas, y muestra el resultado visual. Los catálogos de canales y roles se dividen en varias partes.

**Novedades 0.44.52:** `{user}` prioriza el apodo/nombre visible propio del servidor y deja el nombre global como alternativa. Los editores de texto del dashboard ya no caducan por tiempo o inactividad.

**Novedades 0.44.51:** se había añadido la actualización automática del formato cuando cambia el nombre de la cuenta, manteniendo los apodos personalizados del servidor como base.

**Novedades 0.44.50:** el editor de apodos evita guardar emojis personalizados o enlaces de imágenes que Discord solo mostraría como texto y que podían quedar cortados. La sincronización distingue a propietarios y miembros bloqueados por jerarquía. Solo los emojis Unicode se muestran en apodos; Discord no permite al bot cambiar el apodo del propietario ni el de miembros con un rol igual o superior al de Bixie.

**Novedades 0.44.49:** cuando el servidor está lleno, editar un emoji del mismo tipo (estático/animado) ahora respalda y retira primero el anterior para liberar su cupo; si la creación falla, Bixie intenta restaurar la imagen y el nombre. Cambiar entre estático y animado todavía necesita un cupo libre del tipo nuevo.

**Novedades 0.44.48:** `/emoji` y `b;emoji` abren un gestor con dos rutas: agregar emojis o editar los existentes. La edición consulta el catálogo de nombre, ID y URL CDN, permite renombrar o sustituir imágenes. El formato de apodo por rol sincroniza miembros existentes, altas y cambios de roles; incluye administradores cuando la jerarquía de Discord permite modificar su apodo.

**Novedades 0.44.34:** los accesos de administración vuelven a usar nombres de categoría (`/community`, `/security`, `/experience`, `/roles panel`, `/tickets`, `/server`, `/tools` y `/economy`). Se retiran los accesos duplicados y se impide que los módulos antiguos vuelvan a publicarlos. La lista de Discord se sincroniza y verifica por registro global y por servidor.

**Novedades 0.44.33:** la sincronización contrasta cada registro Slash global y de servidor con el catálogo vigente, elimina comandos obsoletos antes de publicar y comprueba que no queden nombres antiguos.

**Novedades 0.44.32:** bodas con embeds y GIF independientes para propuesta, aceptación, rechazo y estado; el canal privado de animaciones muestra el catálogo completo al escribir `interactions`; se retiraron accesos Slash duplicados que abrían paneles idénticos y se centralizó la configuración comunitaria.


**Novedades 0.44.27:** los turnos laborales y las actividades completadas pueden descubrir esencia de forma aleatoria: probabilidad del 8% y hallazgos de 1 a 3 puntos. La recompensa se integra con el perfil racial existente.

**Novedades 0.44.25:** los embeds solo se guardan cuando se pulsa **Guardar plantilla**; publicarlos no crea una copia editable. Se eliminan los índices históricos de publicaciones y se incorporan editores para el panel y los mensajes de CAPTCHA.

**Novedades 0.44.24:** se recupera el editor de identidad de Bixie por servidor: apodo, avatar, banner y biografía, disponible desde `/botprofile`, el dashboard de Discord y el dashboard web.

**Novedades 0.44.23:** /invites incorpora seguimiento real, un aviso predeterminado en texto normal, contador acumulado por invitador y placeholders propios. También se habilitan /invites panel, /invites configure y /invites status.

Bixie es un bot de Discord con herramientas de comunidad, seguridad y moderación, roles, perfiles, Social, economía, tickets y un dashboard web. La interfaz, las descripciones, las opciones visibles y la documentación están en español. Los identificadores de comandos Slash se mantienen en inglés. En los comandos de texto, el prefijo predeterminado es `b;` y también puedes usar `b!`, `bix` o `bixie`; el prefijo se puede personalizar por servidor. `m;` y `molly` ya no son alias de invocación. Las menciones directas a Bixie siguen funcionando.


## Paneles unificados de Discord y web

Los comandos de configuración agrupados abren paneles privados dentro de Discord. El punto de entrada general es `/dashboard`; cada categoría conserva sus controles específicos y sus rutas de navegación. Los módulos de formularios, tickets, seguridad, moderación, roles, comunidad, niveles, herramientas y economía mantienen sus propios controladores y almacenamiento. Los accesos rápidos que sirven para acciones frecuentes siguen siendo comandos independientes.

El dashboard web (`/dashboard`) utiliza OAuth2 de Discord. Después de iniciar sesión, selecciona un servidor que administres y en el que Bixie esté instalada. Desde allí puedes consultar el resumen y configurar eventos, embeds, botones, formularios, tickets, moderación, CAPTCHA, Honeypot, roles por actividad, autorreacciones, alianzas y la ficha pública del servidor. Los formularios pueden publicarse para Discord, la web o ambos canales de respuesta. También encontrarás **Perfil de Bixie**, separado de la ficha pública de Bixie Servers, para cambiar el apodo del bot, su avatar, banner y biografía dentro del servidor seleccionado.

Las operaciones de escritura requieren una sesión válida y token CSRF. El servidor comprueba de nuevo que la cuenta autenticada siga siendo miembro y conserve permisos de administración compatibles; los roles y canales se validan dentro del servidor seleccionado. La web muestra el error de la API cuando una acción no puede completarse, en lugar de ocultarlo con un mensaje genérico.

El sitio público conserva fondos ilustrados por estación (imágenes locales de invierno, primavera, verano y otoño) y partículas animadas. El diario de Bixie y sus accesos ocultos fueron retirados. Las animaciones respetan la preferencia de movimiento reducido del sistema.

## Economía, trabajos y Torre de Babel

La economía es global por usuario: los Bolts, el banco, los objetos y los empleos acompañan a la cuenta entre servidores. Los niveles y la experiencia siguen siendo específicos de cada servidor.

- Empleo: `/work list`, `/work apply`, `/work status`, `/work shift` y `/work resign`. Con prefijo: `b;work`, `b;work list`, `b;work apply PUESTO`, `b;work shift` y `b;work resign`. Cada turno es un minijuego de tres preguntas cortas A/B/C, narradas desde el punto de vista del trabajador. Los comienzos de turno y las situaciones tienen detalles aleatorios propios de cada oficio, personajes secundarios peculiares, contratiempos simpáticos y opciones para conseguir propina extra. Cuando el empleo admite propinas, acertar el plan especial añade un 18 % del pago base; los bonos de combo se mantienen.
- Perfil: el editor del perfil permite restaurar avatar, banner, fondo, transparencia, color, paleta y distribución. Cada usuario solo puede editar su propio perfil.

### Torre de Babel

La Torre de Babel es una página web pública en `/babel`, compartida por todos los servidores de Bixie. Cualquier usuario puede abrirla con `/babel`; la página muestra la torre, sus bloques y la altura global. Para aportar desde la web, inicia sesión con Discord. También puedes añadir un bloque directamente con `/babel mensaje`. Cada aportación admite hasta 180 caracteres y añade un bloque firmado con el nombre de Discord del autor.

La torre se actualiza en directo cuando alguien participa, con una animación de llegada y colocación del nuevo bloque. Cada persona puede aportar una vez cada 60 minutos en toda Bixie; el enfriamiento es común para la web y Discord y no se reinicia al cambiar de servidor. La página es pública para consultar la torre, y el inicio de sesión solo se requiere para enviar una aportación desde la web.

## Comandos personales

- TTS personal: `/tts` abre un panel privado y `b;tts` envía ese panel por mensaje directo. Desde el panel puedes activar o desactivar la lectura, seleccionar el idioma y tipo de voz, escuchar una prueba y editar velocidad, tono y volumen (de -50 a +50). Las preferencias son personales y globales por usuario; el panel solo puede modificarlo su propietario. Bixie reproduce el audio directamente en el canal de voz, sin enviar archivos de audio al chat.
- Interacciones: `/hello`, `/hug`, `/kiss`, `/pat`, `/cry`, `/carry`, `/blush` y las demás acciones del catálogo. También funcionan con el prefijo del servidor (`b;hug`, `b;kiss`), con el alias textual `bix hug` o `bix abrazar`, y mencionando al bot antes del comando (`@Bixie hug`). Las acciones dirigidas a otra persona aceptan una mención o una respuesta a su mensaje.
- Estado AFK: `b;afk [motivo]`, `bix afk [motivo]` o menciona a Bixie y escribe `afk [motivo]`. Para volver, usa `b;back`, `bix back` o la mención seguida de `back`. Estas respuestas no añaden el botón automático «Salir».
- GIF de interacciones: Bixie evita repetir los dos últimos GIF de la misma categoría mientras haya animaciones alternativas. Con dos GIF disponibles, alterna entre ellos; con uno solo, la repetición es inevitable.

## Administración en Discord

El punto de entrada para la configuración administrativa es **`/dashboard`**. Abre un panel privado organizado por secciones: Comunidad, Seguridad, Roles, Experiencia y niveles, Tickets, Servidor, Herramientas, Economía y Entretenimiento. Cada opción muestra qué hace antes de abrir sus controles. Los ajustes se guardan por servidor y los controladores validan los permisos y la jerarquía de Discord.

No hace falta memorizar un comando diferente para cada ajuste. Las funciones de configuración se administran desde el dashboard; los comandos independientes se conservan para acciones frecuentes, tareas directas y funciones que los miembros utilizan sin administrar el servidor.

**Perfil de Bixie por servidor**

- `/botprofile panel`: abre el editor privado de la identidad de Bixie en el servidor actual. Desde allí puedes cambiar el apodo y la biografía; también enlaza al dashboard web para cargar avatar y banner.
- `/botprofile edit`: cambia el apodo (`nickname`), la biografía (`bio`) o adjunta un avatar y/o banner (`avatar`, `banner`).
- `/botprofile reset`: restaura el nombre, avatar y banner globales de Bixie y elimina la biografía local de ese servidor. Requiere Gestionar servidor.

**Comandos de administración por categoría**

- `/dashboard`: abre el panel principal del servidor.
- `/community panel`: abre Comunidad para bienvenida, despedida, boosts, cumpleaños, invitaciones, formularios y sorteos.
- `/security`: abre Seguridad, con CAPTCHA, Honeypot, AutoMod y moderación.
- `/roles panel`: abre Roles. `/roles add` y `/roles remove` siguen siendo acciones directas de asignación. El formato de apodo por rol se aplica también a miembros que ya tienen el rol y se actualiza al cambiar sus roles o su nombre visible dentro del servidor. `{user}` conserva primero el apodo específico de esa comunidad; el nombre global solo se utiliza cuando no existe un nombre propio del servidor. Los administradores se incluyen si Bixie está por encima de su rol más alto. Discord sigue bloqueando el cambio para miembros iguales o superiores al rol de Bixie.
- `/experience`: abre Experiencia y niveles. `/rankup enable`, `/rankup disable` y `/rankup status` controlan la obtención de XP.
- `/tickets`: abre la categoría de tickets y soporte.
- `/server`: abre la configuración de Bixie Servers, bumps y perfil de Bixie.
- `/tools`: abre las herramientas del servidor: embeds, contadores, juego de conteo, autorreacciones, prefijo y utilidades. Para emojis usa `/emoji` o `b;emoji`: elige Agregar, Editar o Eliminar. Crear y editar admite lotes de hasta 250 elementos; para retirar, indica nombres separados por comas o escribe `TODOS` en el formulario. La eliminación requiere confirmación y omite emojis de integraciones.
- `/channel-template`: prepara una edición por lotes de los nombres de los canales de una categoría. La lista puede venir dividida en varios mensajes; envía los bloques normales y termina con `finalizar` o `cancelar`, sin responder a la plantilla y sin caducidad.
- `/role-template`: prepara una edición por lotes de los nombres de los roles administrables. También admite varios mensajes normales, sin responder al prompt y sin caducidad; escribe `finalizar` para aplicar.
- `/economy`: abre los ajustes del mercado y la economía del servidor.
- `/mod`: conserva las acciones de moderación y consulta de expedientes; sus opciones requieren los permisos adecuados.
- `/report`: permite enviar un reporte privado al equipo.
- `/purge` y `/purgeall`: limpian mensajes con los permisos y límites correspondientes.
- `/giveaway start` y `/giveaway end`: crean un sorteo o finalizan uno activo.
- `/embed`, `/placeholders`, `/upload-file` y `/voice`: conservan sus funciones específicas.
- `/register`, `/bump` y `/bump-reminder`: gestionan el directorio y los recordatorios de Bixie Servers.
- `/invites status`: consulta el seguimiento de invitaciones.
- `/community test`: publica una prueba de un evento comunitario.
- `/birthday set`, `/birthday show` y `/birthday remove` son opciones personales; `/birthday panel` administra la configuración del servidor.

Los identificadores de comandos y subcomandos están en inglés. Las descripciones, los paneles y las respuestas visibles de Bixie se muestran en español.

## Entrega programada de roles

Usa `/role-schedule add` para programar la entrega de un rol. Selecciona el rol y el destino; puedes dejar el miembro vacío para entregarlo a todas las personas del servidor o elegir a una sola cuenta.

- Una fecha como `12-12` se repite cada año, el 12 de diciembre.
- Una fecha completa como `2027-12-12` se ejecuta una sola vez.
- `/role-schedule list` muestra las programaciones activas y `/role-schedule remove` permite retirar una usando su ID.

Las entregas se procesan automáticamente cada minuto usando la fecha local de Colombia (America/Bogota). Si Bixie estuvo desconectada en la fecha indicada, recuperará la tarea al volver a iniciar. El bot necesita Gestionar roles y su rol debe estar por encima del rol que se entregará.

## Roles

La sección **Roles** agrupa las funciones de administración de roles del servidor:

- **Roles por etiqueta:** asigna un rol a los miembros que tengan activa la etiqueta del servidor.
- **Roles por actividad:** entrega o retira roles al alcanzar una cantidad de mensajes configurada. Estas reglas son independientes del sistema de XP.
- **Roles por reacción:** vincula una reacción a un mensaje con un rol que los miembros pueden obtener o retirar.
- **Autorroles y roles permanentes:** permite elegir hasta cinco roles que Bixie asigna automáticamente cuando una persona entra, y roles que restaura cuando un miembro vuelve al servidor.
- **Asignación manual:** administra los roles de una persona o de los miembros que el responsable puede gestionar.

Los comandos manuales también están disponibles con prefijo:

- `b;roles add @rol [@usuario]`
- `b;roles remove @rol1 @rol2 [@usuario]`

Al omitir la persona, Bixie aplica el cambio a los miembros que el responsable puede administrar. Las operaciones masivas tienen un límite de 1.000 miembros por ejecución. Se omiten los miembros que superen la jerarquía del responsable y los roles que Bixie no pueda gestionar. No se modifican roles administrados por integraciones, el rol @everyone ni roles iguales o superiores al rol más alto de Bixie.

**CAPTCHA no forma parte de Roles.** Sus roles propios de verificación —verificado, temporal, definitivo y retirada al completar el proceso— se configuran exclusivamente en **Dashboard → Seguridad → CAPTCHA y verificación**. Los roles genéricos que se asignan al entrar pertenecen a **Roles → Autorroles**.

## Seguridad y moderación

La sección **Seguridad**, disponible mediante `/security`, contiene las medidas de protección del servidor:

- **CAPTCHA y verificación:** método de desafío, canal, vigencia, intentos, rol verificado, rol temporal, rol definitivo, rol que se retira al verificar y publicación del panel. El editor también permite personalizar el título, descripción y color del embed público, además de los mensajes de respuesta incorrecta, intentos agotados, desafío vencido, éxito y error al asignar roles. Los campos vacíos conservan los textos predeterminados. Placeholders disponibles: `{mention}`, `{username}`, `{attempts}` y `{server}`.
- **Honeypot:** canal trampa, canal del aviso, acción aplicada y cantidad de historial que se elimina cuando corresponde.
- **AutoMod:** consulta y registro de acciones de protección automática, incluidas las reglas nativas configuradas en Discord.
- **Centro de seguridad y moderación:** acciones manuales, protección automática, controles anti-raid, filtros y expedientes. Todo se administra desde el mismo panel `/security`; `/mod` conserva las acciones concretas de moderación.

En Discord, ejecuta `/security` → CAPTCHA y verificación → **Editar embed y mensajes**. En la web, los mismos campos están en `/dashboard` → Seguridad → Verificación CAPTCHA. Los roles de CAPTCHA permanecen dentro del propio módulo de Seguridad; no se muestran en la sección Roles. Las respuestas de configuración son privadas y cada acción respeta los permisos y la jerarquía del servidor. Bixie no puede moderar miembros ni administrar roles que estén por encima de su posición.

## Comunidad, herramientas y soporte

La sección **Comunidad**, abierta con `/community panel`, reúne bienvenida pública o privada, despedida, anuncios de boost, cumpleaños, registros, sorteos, invitaciones y formularios. Los ajustes de Roles, Seguridad, Experiencia, Tickets, Servidor, Herramientas y Economía tienen sus propias entradas de categoría: `/roles panel`, `/security`, `/experience`, `/tickets`, `/server`, `/tools` y `/economy`. Las acciones operativas se mantienen como comandos separados cuando cumplen una función distinta, por ejemplo `/giveaway start`, `/invites status`, `/roles add` y `/mod ban`. Las páginas de administración de comandos muestran los usos en el servidor y globales y permiten activar o desactivar los comandos admitidos.

En **Invitaciones**, abre `/community panel` y selecciona el apartado Invitaciones para elegir el canal, editar el texto normal y activar el seguimiento. Bixie necesita el permiso **Gestionar servidor** para consultar los enlaces de invitación, además de **Ver canal** y **Enviar mensajes** en el canal elegido. El mensaje predeterminado es: `{member} entró al servidor gracias a la invitación de {inviter}. {inviter} ha invitado a {inviteCount} personas en total.` Los contadores se conservan por servidor; al inicializarse, Bixie incorpora los usos que Discord todavía muestra para enlaces activos. Los enlaces eliminados antes de que Bixie pudiera registrar sus usos no pueden recuperarse. `/invites status` muestra el total y el ranking de invitadores. Placeholders disponibles: `{inviter}`, `{inviterName}`, `{inviterUsername}`, `{inviterTag}`, `{inviterId}`, `{inviteCode}`, `{inviteUrl}`, `{inviteLink}` y `{inviteCount}` (también `{invitesCount}`, `{inviterInviteCount}` y `{inviteUses}`).

En **Herramientas**, abre `/tools` para configurar contadores, conteo, autorreacciones, prefijo y utilidades. `/embed` abre el creador privado. Una plantilla solo se conserva cuando pulsas **Guardar plantilla**; publicar un embed no crea una copia editable ni permite recuperarlo desde la biblioteca. El editor permite cargar, modificar o eliminar únicamente las plantillas guardadas.

Los tickets se administran desde **Dashboard → Tickets y soporte** o desde el dashboard web.


## Cumpleaños y embeds por evento

Cada usuario registra su fecha completa con `/birthday set date`; el campo acepta formatos como `25/12/2008`, `2008/12/25`, `25 de diciembre de 2008` o `veinticinco de diciembre de dos mil ocho`. También reconoce el día, el mes y el año escritos con palabras o números, y convierte el resultado al formato interno. La fecha completa se guarda en privado; `/birthday show` la consulta de forma privada y `/birthday remove` la elimina. El equipo con permiso **Gestionar servidor** abre `/birthday panel`, un panel privado desde el que selecciona el canal de anuncios, define la zona horaria, edita el texto y las imágenes del embed y publica una vista previa. Las felicitaciones se envían una vez al día según la zona horaria configurada.

El embed predeterminado incluye un saludo, el nombre de la persona, el día y mes del cumpleaños y la edad que cumple ese día. Bixie calcula la edad automáticamente con el año de nacimiento registrado y el año del cumpleaños; `{age}` devuelve el número y `{age_line}` una frase lista para usar. Al registrar su fecha, la persona acepta que el anuncio indique cuántos años cumple. El año de nacimiento permanece privado y no se publica en las felicitaciones. Los administradores nunca necesitan consultar las fechas personales para configurar el evento.

Los anuncios de subida de nivel también tienen plantillas aisladas: un embed general y un embed independiente para cada nivel exacto. Desde **Dashboard → Experiencia y niveles**, edita el embed general o crea una plantilla para un nivel concreto; la plantilla específica tiene prioridad al llegar a ese nivel. Los embeds de bienvenida, cumpleaños y XP permanecen separados entre sí.

### Variables de cumpleaños y rangos

- Cumpleaños: `{birthday_date}`, `{day}`, `{month}`, `{month_name}`. `{age}` calcula los años que cumple la persona y `{age_line}` ofrece la frase «Hoy cumple N años».
- Subidas de nivel: `{member}`, `{username}`, `{userId}`, `{level}`, `{oldLevel}`, `{levelsGained}`, `{xp}` y `{nextLevel}`.
- Los placeholders generales disponibles y los de invitaciones, tickets y eventos se consultan con `/placeholders`. Cada módulo documenta qué variables entiende; las variables de un sistema no son universales.


## Bodas y biblioteca de GIF

El sistema de bodas ofrece cuatro eventos independientes. **/wedding proponer @usuario** publica un embed de declaración —por ejemplo, «A le ha declarado su amor a B y le ha propuesto matrimonio»— con botones para que solo la persona destinataria acepte o rechace. Al responder, Bixie actualiza la publicación original con un embed y un GIF propios de la aceptación o el rechazo. **/wedding estado** muestra la situación de pareja mediante su propio embed. Los GIF se toman de la biblioteca privada, no de una API externa.

En el canal configurado mediante `BIXIE_IMAGE_CHANNEL_ID`, escribe **`interactions`** para recibir un catálogo paginado con las categorías, la cantidad de GIF y los enlaces a cada animación guardada. Para añadir GIF de bodas, escribe el identificador de una categoría y envía las animaciones en los mensajes siguientes: `wedding_propose`, `wedding_accept`, `wedding_decline` o `wedding_status`. Cada categoría conserva su propia colección. El catálogo incluye también las interacciones sociales normales, como `hug`, `kiss` y `pat`.

## Comandos personales y Social

Los comandos personales de consulta usan prefijo; las acciones sociales también permanecen publicadas como comandos Slash globales. Usa `b;help`, `b;profile`, `b;avatar [@usuario]`, `b;profile-customize`, `b;top`, `b;ping`, `b;invite`, `b;placeholders`, `b;uploadfile` y `b;social`. El comando `/avatar` acepta el campo opcional `user`, muestra la imagen en tamaño completo y conserva los GIF animados. También están disponibles `b;anonymous TEXTO`, `b;suggestion TEXTO`, `b;server-info` y `b;bump-reminder` para enviar un mensaje anónimo, sugerencias al equipo, consultar información del servidor y ver cuándo corresponde el siguiente bump. El prefijo puede cambiarse por servidor desde `/dashboard` → General → Prefijo del servidor; todos los comandos con prefijo reconocen automáticamente el valor configurado en cada servidor. En mensajes directos se conserva `b;`.

Las interacciones usan comandos principales en inglés y se publican tanto como Slash globales (`/hug`, `/kiss`, `/pat` y el resto del catálogo) como con el prefijo del servidor (`b;hug`, `b;kiss`, `b;pat`, `b;facepalm`, `b;happy`). También aceptan `bix <acción> o bixie <acción>` y la mención directa de Bixie, por ejemplo `bix abrazar @usuario` o `@Bixie hug @usuario`. También funcionan alias en español como `b;abrazar`, `b;besar`, `b;acariciar`, `b;sonreír` y `b;alegrarse`. Para una interacción dirigida a otra persona, responde a su mensaje con el comando o menciona a la persona; Bixie publicará la interacción con su GIF. Si una categoría no tiene GIF cargados, Bixie vuelve a revisar el historial del canal de biblioteca antes de responder. Las acciones personales `/cry`, `/sleep`, `/happy` y `/confused` (también `b;cry`, `b;sleep`, `b;happy` y `b;confused`) no requieren destinatario. Sus contadores registran la acción realizada por quien ejecuta el comando, sin duplicarla como una interacción recibida. Los resultados extensos y catálogos disponen de un botón `Cerrar` que solo puede usar quien abrió el mensaje.

La biblioteca de GIF utiliza el canal `1579210470450143403` por defecto. Se puede cambiar mediante `BIXIE_IMAGE_CHANNEL_ID`. Bixie conserva el catálogo en su almacenamiento cifrado de Discord y en el respaldo local; también revisa el historial del canal al iniciar para recuperar GIF que ya se habían publicado.

## Formularios y postulaciones

Cada servidor puede gestionar hasta 20 formularios independientes desde `/community panel` → Formularios. El panel permite crear, seleccionar, configurar, editar, publicar, revisar y eliminar formularios; no se registra un comando independiente para abrir el gestor de formularios. Cada formulario puede incluir hasta 40 preguntas y tener su propio canal de publicación, canal privado de respuestas y modalidad Discord, web o ambas.

La caducidad se configura entre 1 y 240 horas desde la creación del formulario. El valor predeterminado es 240 horas (10 días); las respuestas nuevas no reinician el plazo. Al vencer, Bixie elimina el formulario y retira el panel publicado cuando está disponible. Las respuestas se conservan hasta 90 días, las sesiones incompletas 24 horas y los registros individuales de invitaciones 90 días.

## Economía

La economía personal mantiene una única billetera, banco e inventario globales por usuario. Las operaciones de usuario se ejecutan con prefijo: `b;balance`, `b;inventory`, `b;shop`, `b;buy ID`, `b;sell ID`, `b;daily`, `b;coin-leaderboard`, `b;bank balance`, `b;bank deposit AMOUNT`, `b;bank withdraw AMOUNT`, `b;craft recipes`, `b;craft make ID`, `b;missions`, `b;missions claim daily`, `b;collection`, `b;use ID`, `b;wordgame`, `b;mine`, `b;fish`, `b;gather`, `b;archery`, `b;upgrade`, `b;boost` y `b;work`. El catálogo, el inventario y los selectores muestran un ID numérico único por objeto. Puedes usar ese número o el nombre/alias del artículo: por ejemplo, `b;buy 1001`, `b;buy pico`, `b;buy picota` o `b;buy pikaxe`. También funcionan `b;sell ID o nombre` y `b;use ID o nombre`; se conservan los alias españoles `b;buy` y `b;sell`. Los IDs numéricos se mantienen estables entre reinicios. `b;use ID` abre cajas y consume objetos. Algunas cajas requieren llaves: la caja de herramientas usa una llave pequeña y el maletín de seguridad una llave reforzada. Puedes fabricarlas con `b;craft make small_key` y `b;craft make security_key`; las cajas comunes también pueden entregar llaves. La billetera, el banco y el inventario siguen siendo globales por usuario.

La experiencia y los niveles son independientes por servidor y usuario. Las subastas se organizan por servidor, mientras los Bolts siguen perteneciendo a cada cuenta: usa `b;auction list`, `b;auction create ID CANTIDAD PRECIO MINUTOS`, `b;auction bid ID PUJA` y `b;auction cancel ID`. También están disponibles como `/auction list`, `/auction create`, `/auction bid` y `/auction cancel`. Los objetos quedan reservados hasta el cierre; las pujas se retienen en Bolts virtuales y se devuelven si alguien supera tu oferta. No hay pagos reales. Los ajustes del mercado temporal se administran desde `/economy` → Canal de anuncios y Activar o desactivar mercado.


## TTS personal por usuario

Cada persona gestiona sus propias preferencias globales con un único panel privado. Ejecuta `/tts` para abrirlo de forma efímera o `b;tts` para recibir el mismo panel por mensaje directo. Desde allí puedes activar o desactivar la lectura, elegir entre **22 variantes regionales de español** y **22 opciones regionales de otros idiomas**, seleccionar el tipo de voz y escuchar una prueba. Los ajustes avanzados permiten editar velocidad, tono y volumen en un rango de -50 a +50; también puedes restablecer la configuración. Las voces y el idioma se guardan en tu cuenta y se aplican en todos los servidores. Bixie lee los mensajes normales mientras estás conectado a voz; los comandos no se leen en voz alta.

## Personalización del embed AFK

`b;afk-embed` abre el editor del embed AFK. Cada usuario guarda una sola plantilla global en su cuenta: título, descripción, color, autor, iconos, miniatura, imagen y pie de página. El diseño se reutiliza cuando esa persona activa AFK en cualquier servidor y cuando Bixie avisa que está ausente. El estado AFK y su motivo siguen siendo independientes por servidor; cambiarlo en uno no altera los demás.

Variables disponibles: `{user}`, `{username}`, `{reason}`, `{server}`, `{avatar}`, `{duration}`, `{date}` y `{time}`.

## Presencia automática

Bixie alterna cada 15 segundos entre dos únicas presencias: un globo personalizado `💬 Usa /help para ver todos los comandos` y la actividad **Transmitiendo** con el enlace de YouTube configurado en `BIXIE_STREAM_URL`. El globo utiliza `ActivityType.Custom` y envía el texto en `state`; Discord oculta el campo `name` de esa actividad. Si `BIXIE_STREAM_URL` no contiene una URL HTTPS admitida de YouTube o Twitch, la actividad Transmitiendo no se añade.

## Interfaz web

El sitio mantiene una presentación centrada en el texto y en el contenido, sin recuperar tarjetas decorativas para cada bloque. Los botones y controles siguen siendo visibles y utilizables, con superficies moradas oscuras, bordes discretos y estados de interacción sobrios, sin gradientes brillantes.

## Dashboard web y documentación

- Web: https://bixie.go.altare.global/
- Dashboard web: https://bixie.go.altare.global/dashboard
- Manual: https://bixie.go.altare.global/help
- Política de privacidad: https://bixie.go.altare.global/privacy
- Términos de servicio: https://bixie.go.altare.global/terms
- Repositorio: https://github.com/michuucrac-max/bixie

El manual web se organiza por función. Cuando se añade una novedad, se actualizan directamente las instrucciones, los requisitos y los ejemplos de la sección correspondiente, sin mantener un historial de versiones dentro del manual.

## Organización del repositorio

El proyecto separa ahora tres responsabilidades para que editar una parte no implique modificar las demás:

- **Comandos:** `commands/manifest.json` define el orden de las secciones y `commands/sections/*.json` mantiene las rutas del dashboard y los comandos independientes de Comunidad, Seguridad, Roles, Experiencia, Tickets, Servidor, Herramientas, Economía, Social y funciones personales. `commands/registry.js` carga y valida ese catálogo al iniciar.
- **Web:** `web/portal.js` contiene el servidor Express, OAuth2 y las rutas de la API. `web/public/` contiene únicamente la interfaz, HTML, CSS, JavaScript e imágenes. La guía técnica está en `web/SETUP.md`.
- **Lógica del bot:** los controladores JavaScript de cada función permanecen separados en la raíz (por ejemplo, `economyFeatures.js`, `moderationFeatures.js` y `ticketFeatures.js`). Los JSON no contienen código ejecutable: organizan las secciones y el enrutamiento sin sustituir los controladores.

Para reorganizar un comando, edita el JSON de su sección y reinicia Bixie. Para cambiar cómo funciona, modifica el controlador indicado en ese JSON. Para diseñar la web, trabaja dentro de `web/public/`; para cambiar su API o autenticación, utiliza `web/portal.js`. La validación de GitHub Actions comprueba el catálogo, los controladores y las rutas antes de aceptar cambios.

## Configuración y desarrollo

Bixie utiliza Node.js 22 y **Discord como base de datos principal** para sus documentos JSON cifrados en el canal privado `#storage-backups`. PostgreSQL es opcional y se conserva como caché secundaria y fuente de migración/recuperación. La variable `BIXIE_STORAGE_BACKEND` usa `discord` por defecto. Bixie no elimina los mensajes existentes al actualizar documentos: edita el registro de la misma clave. Los nombres de variables de entorno utilizados por la instalación incluyen:

- `TOKEN`
- `BIXIE_STORAGE_BACKEND=discord` (opcional; Discord es el valor predeterminado)
- `BIXIE_STORAGE_SECRET` (clave de cifrado de almacenamiento Discord; mínimo 32 caracteres)
- `BIXIE_STORAGE_GUILD_ID` (servidor donde se encuentra el canal privado `#storage-backups`)
- `DATABASE_URL` (opcional; caché secundaria PostgreSQL y compatibilidad)
- `DISCORD_CLIENT_ID`
- `DISCORD_CLIENT_SECRET`
- `DISCORD_REDIRECT_URL`
- `PUBLIC_BASE_URL`
- `WEB_SESSION_SECRET`
- `DISCORD_REDIRECT_URL=https://bixie.go.altare.global/auth/discord/callback`
- `PUBLIC_BASE_URL=https://bixie.go.altare.global`
- `GITHUB_TOKEN`
- `BIXIE_IMAGE_CHANNEL_ID`
- `BIXIE_STREAM_URL` (opcional; URL de Twitch o YouTube para mostrar la actividad Transmitiendo).

Para diagnosticar el acceso web, revisa `/api/auth/status`, `/health` y `/ready` después del despliegue. El callback de Discord debe coincidir exactamente con `https://bixie.go.altare.global/auth/discord/callback` tanto en Altare como en el Developer Portal. No publiques tokens, credenciales, cookies ni claves de entorno. Concede a Bixie solo los permisos requeridos por los módulos habilitados y comprueba la jerarquía de roles antes de activar funciones automáticas.

Para validar los archivos JavaScript, ejecuta `node --check` sobre los archivos del proyecto. GitHub Actions también valida la sintaxis de JavaScript, los scripts públicos y los scripts integrados en las páginas HTML.



### TTS para canales de voz

TTS no tiene canales ni ajustes globales del servidor: cada usuario gestiona su propia lectura desde el panel privado. Usa `/tts` o `b;tts` para abrirlo. El panel incluye 22 variantes regionales de español y 22 opciones de otros idiomas, cinco tipos de voz, prueba de audio y ajustes de velocidad, tono y volumen. También puedes usar placeholders en los mensajes: `[feliz]`, `[triste]`, `[enojado]`, `[susurro]`, `[emocionado]` y `[calmado]`; cada emoción dura hasta la siguiente etiqueta y `[normal]` restaura la voz habitual. Las reacciones `[risa]` / `[risa_moderada]`, `[risa_exagerada]`, `[llanto]` y `[llanto_suave]` insertan una vocalización breve. Estas expresiones ajustan la prosodia disponible del motor, no generan efectos vocales independientes. Los cambios de voz se guardan globalmente por usuario. Después, envía un mensaje normal mientras estás conectado a voz y Bixie lo leerá automáticamente.


### Salas de voz temporales

Un administrador publica el panel público con \`/voice-rooms\` seleccionando obligatoriamente un canal de voz. Bixie lo envía al chat integrado de ese canal, donde todos los miembros pueden abrirlo y pulsar **Crear mi sala**. También se puede iniciar la publicación desde el dashboard administrativo y elegir allí el canal de voz de destino. Opcionalmente puede elegir la categoría donde aparecerán las salas. Después, cualquier miembro del servidor puede pulsar **Crear mi sala**, indicar un nombre y establecer el límite de participantes (0 significa sin límite). Si ya está conectado a voz, Bixie lo mueve a su nueva sala; de lo contrario, puede entrar desde el canal mencionado en la confirmación. Al crearla, el miembro elige si será pública o privada. Las salas privadas solo permiten ver y entrar al creador y a un máximo de 25 miembros seleccionados; el resto del servidor no podrá acceder al canal. Ambas modalidades respetan el límite de participantes y se eliminan cuando quedan vacías. Cada miembro puede tener una sala activa a la vez.

Bixie necesita Gestionar canales y Mover miembros para el sistema, además de Ver canal, Enviar mensajes e Insertar enlaces en el chat del canal de voz donde se publique el panel. Las salas se registran para que Bixie solo elimine los canales temporales que ha creado. Los comandos \`/purge\` y \`/purgeall\` se mantienen como accesos independientes, sin duplicarse dentro de \`/mod\`.
