# Molly

**Versión actual: 0.43.55**

Molly es un bot de Discord con herramientas de comunidad, seguridad y moderación, roles, perfiles, Social, economía, tickets y un dashboard web. La interfaz y la administración del servidor están en español. Los comandos personales están disponibles con prefijo (por defecto `m;`); Las interacciones se publican como comandos Slash globales con sus nombres principales en inglés (`/hug`, `/kiss`, `/pat`, etc.); TTS es personal por usuario y se configura con `/tts info`, `/tts enable`, `/tts disable`, `/tts language`, `/tts voice`, `/tts status` y `/tts test`, o con `m;tts` y sus subcomandos. Se conservan los comandos con prefijo como compatibilidad. Se conservan los alias en español para los comandos con prefijo.

## Comandos personales

- TTS personal: ejecuta `/tts info` o `m;tts` para abrir la guía. Comandos Slash: `/tts enable`, `/tts disable`, `/tts language`, `/tts voice`, `/tts status` y `/tts test`; con prefijo: `m;tts enable`, `m;tts disable`, `m;tts idioma es-CO`, `m;tts voz femenina`, `m;tts voz masculina`, `m;tts voz grave`, `m;tts voz niño`, `m;tts voz niña`, `m;tts estado` y `m;tts probar`. Molly reproduce el audio en memoria directamente en el canal de voz, sin adjuntos de texto. Niño y niña son presets de tono juvenil sobre voces neuronales existentes, no modelos infantiles independientes.
- Interacciones: `/hello`, `/hug`, `/kiss`, `/pat`, `/cry`, `/carry`, `/blush` y las demás acciones del catálogo; también se pueden usar con el prefijo personal `m;`.

## Administración en Discord

La administración en Discord utiliza comandos Slash independientes. Cada comando abre directamente su módulo y conserva los menús, selectores, botones y formularios interactivos. El dashboard web continúa disponible desde el sitio para administrar la configuración del servidor.

**Comunidad:** `/configurar-bienvenida`, `/configurar-despedida`, `/configurar-bienvenida-privada`, `/configurar-boosts`, `/configurar-registros`, `/ajustes-comunidad` y `/ajustes-sorteos`.

**Roles:** `/configurar-roles`, `/roles-por-reaccion`, `/roles-por-actividad`, `/roles-por-etiqueta` y `/autorroles`.

**Seguridad:** `/ajustes-seguridad`, `/ajustes-captcha`, `/ajustes-honeypot`, `/ajustes-automod` y `/ajustes-moderacion`.

**Otras secciones:** `/ajustes-niveles`, `/ajustes-herramientas`, `/ajustes-tickets`, `/ajustes-servidor`, `/ajustes-economia`, `/ajustes-reactivacion` y `/ajustes-bump`.

Los antiguos comandos generales de configuración de Discord fueron retirados. No es necesario abrir un comando principal para navegar por categorías: se ejecuta directamente el comando de la función deseada.

## Roles

La sección **Roles** es independiente de CAPTCHA. Incluye:

- **Roles por reacción:** vincula un emoji de un mensaje con un rol; los miembros reciben el rol al reaccionar y lo pierden al quitar la reacción.
- **Roles por etiqueta:** asigna un rol cuando Molly detecta la etiqueta de servidor correspondiente.
- **Roles por actividad:** asigna o cambia roles al alcanzar un objetivo de mensajes. Sus reglas son independientes del XP y se conservan por miembro y servidor.
- **Autorroles y roles permanentes:** configura roles autoasignables y roles compatibles que Molly restaura cuando un miembro vuelve al servidor.
- **Gestión individual o masiva:** asigna roles a una persona o a todos los miembros que Molly pueda administrar.

Los comandos de gestión masiva son `/roles añadir` y `/roles quitar`. En ambos casos, dejar el usuario vacío aplica la acción a todos los miembros administrables. La retirada permite seleccionar hasta 25 roles.

Estas funciones requieren los permisos correspondientes y respetan la jerarquía de Discord. Molly no puede administrar roles gestionados por integraciones ni roles iguales o superiores a su rol más alto. CAPTCHA conserva su propia configuración en **Seguridad → CAPTCHA y verificación**; sus roles no se mezclan con los roles de comunidad.

## Seguridad y moderación

`/ajustes-seguridad` abre los módulos de protección. Usa `/ajustes-captcha`, `/ajustes-honeypot` y `/ajustes-automod` para entrar directamente en cada uno. `/ajustes-moderacion` abre el Centro de seguridad y moderación.

El centro privado reúne tres vistas: **Acciones manuales**, **Protección automática** y **Registros y expedientes**. Incluye filtros de invitaciones, enlaces, menciones, mayúsculas y spam, controles anti-raid, alertas y expedientes. La opción **No proteger al staff** puede activarse o desactivarse por servidor. Discord sigue aplicando sus límites de jerarquía: un bot no puede sancionar miembros que estén por encima de su rol.

El comando `/moderacion` ofrece las acciones de moderación. Los comandos administrativos se ejecutan dentro de servidores y comprueban los permisos necesarios.

## Comunidad, herramientas y soporte

Los comandos `/configurar-bienvenida`, `/configurar-despedida`, `/configurar-bienvenida-privada`, `/configurar-boosts`, `/configurar-registros` y `/ajustes-sorteos` configuran las funciones de comunidad. `/probar-comunidad` permite enviar una prueba de un evento. `/probar-comunidad` permite enviar una prueba de un evento.

En Herramientas, `/ajustes-herramientas` abre el acceso al creador de embeds, contadores, juego de conteo y autorreacciones. Los comandos disponibles incluyen `/crear-embed`, `/autorreaccion`, `/contador`, `/conteo` y `/voz`.

Los tickets se configuran desde `/ajustes-tickets` o desde **dashboard web → Tickets**. Los formularios e invitaciones se administran con `/postulaciones` e `/invitaciones`.

## Comandos personales y Social

Los comandos de usuario ya no se registran como Slash. Usa `m;ayuda`, `m;perfil`, `m;personalizar-perfil`, `m;top`, `m;latencia`, `m;invitar`, `m;variables`, `m;subir-archivo` y `m;social`. También están disponibles `m;anonimo TEXTO`, `m;sugerencia TEXTO`, `m;info-servidor` y `m;recordatorio-bump` para enviar un mensaje anónimo, sugerencias al equipo, consultar información del servidor y ver cuándo corresponde el siguiente bump. El prefijo puede cambiarse por servidor desde `/prefijo`; todos los comandos con prefijo reconocen automáticamente el valor configurado en cada servidor. En mensajes directos se conserva `m;`.

Las interacciones usan comandos principales en inglés y se publican tanto como Slash globales (`/hug`, `/kiss`, `/pat` y el resto del catálogo) como con prefijo (`m;hug`, `m;kiss`, `m;pat`, `m;facepalm`, `m;happy`). También funcionan alias en español como `m;abrazar`, `m;besar`, `m;acariciar`, `m;sonreír` y `m;alegrarse`. Para una interacción dirigida a otra persona, responde a su mensaje con el comando o menciona a la persona; Molly publicará la interacción con su GIF. Si una categoría no tiene GIF cargados, Molly vuelve a revisar el historial del canal de biblioteca antes de responder. Las acciones personales `m;cry`, `m;sleep`, `m;happy` y `m;confused` no requieren destinatario.

La biblioteca de GIF utiliza el canal `1579210470450143403` por defecto. Se puede cambiar mediante `MOLLY_IMAGE_CHANNEL_ID`. Molly conserva las animaciones registradas en PostgreSQL y en el respaldo local; también revisa el historial del canal al iniciar para recuperar GIF que ya se habían publicado.

## Economía

La economía personal mantiene una única billetera, banco e inventario globales por usuario. Las operaciones de usuario se ejecutan con prefijo: `m;saldo`, `m;inventario`, `m;tienda`, `m;comprar ID`, `m;vender ID`, `m;diario`, `m;clasificacion-economia`, `m;banco saldo`, `m;banco depositar CANTIDAD`, `m;banco retirar CANTIDAD`, `m;fabricar recetas`, `m;fabricar crear ID`, `m;misiones`, `m;misiones reclamar diaria`, `m;coleccion`, `m;use ID`, `m;juego-palabras`, `m;minar`, `m;pescar`, `m;recolectar`, `m;tiro-arco`, `m;mejorar`, `m;potenciadores` y `m;trabajo`. El catálogo, el inventario y los selectores muestran un ID numérico único por objeto. Puedes usar ese número o el nombre/alias del artículo: por ejemplo, `m;buy 1001`, `m;buy pico`, `m;buy picota` o `m;buy pikaxe`. También funcionan `m;sell ID o nombre` y `m;use ID o nombre`; se conservan los alias españoles `m;comprar` y `m;vender`. Los IDs numéricos se mantienen estables entre reinicios. `m;use ID` unifica la apertura de cajas y el consumo de bento, té y pase de expedición. La billetera, el banco y el inventario siguen siendo globales por usuario.

La experiencia y los niveles son independientes por servidor y usuario. Los ajustes del mercado nocturno se administran desde `/mercado canal` y el dashboard con `/ajustes-economia`.


## TTS personal por usuario

Cada persona gestiona sus propias preferencias, que se guardan globalmente en su cuenta y se aplican en todos los servidores. La identidad de Molly sigue el lore del observatorio kitsune: sus guardianes contemplan las constelaciones y las fases de la luna. TTS se configura principalmente con `/tts enable`, `/tts disable`, `/tts language`, `/tts voice`, `/tts status` y `/tts test`. Se conservan `m;tts` como alias compatibles. Puedes elegir idioma, voz femenina, masculina o grave. Cuando activas `/tts enable` y estás dentro de un canal de voz, Molly se conecta al canal y lee automáticamente tus mensajes de texto normales con el idioma y la voz que elegiste. No necesitas escribir `diga:`. Los comandos no se leen en voz alta. Cada persona controla su propia activación.

## Personalización del embed AFK

`m;afk-embed` abre el editor del embed AFK. Cada usuario guarda una sola plantilla global en su cuenta: título, descripción, color, autor, iconos, miniatura, imagen y pie de página. El diseño se reutiliza cuando esa persona activa AFK en cualquier servidor y cuando Molly avisa que está ausente. El estado AFK y su motivo siguen siendo independientes por servidor; cambiarlo en uno no altera los demás.

Variables disponibles: `{user}`, `{username}`, `{reason}`, `{server}`, `{avatar}`, `{duration}`, `{date}` y `{time}`.

## Presencia automática

Molly rota su presencia cada 60 segundos entre los estados de Discord Activo, Inactivo y No molestar. También alterna actividades como Jugando, Escuchando, Mirando y Transmitiendo. Para que la actividad Transmitiendo aparezca como tal, configura `MOLLY_STREAM_URL` con una URL de Twitch o YouTube. Sin esa variable, el tramo de transmisión usa una actividad de Escuchando como alternativa.

## Dashboard web y documentación

- Web: https://molly.go.altare.global/
- Dashboard web: https://molly.go.altare.global/dashboard
- Manual: https://molly.go.altare.global/help
- Política de privacidad: https://molly.go.altare.global/privacy
- Términos de servicio: https://molly.go.altare.global/terms
- Repositorio: https://github.com/michuucrac-max/molly

El manual web se organiza por función. Cuando se añade una novedad, se actualizan directamente las instrucciones, los requisitos y los ejemplos de la sección correspondiente, sin mantener un historial de versiones dentro del manual.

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
