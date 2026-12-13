# Molly

**Versión actual: 0.43.39**

Molly es un bot de Discord con herramientas de comunidad, seguridad y moderación, roles, perfiles, Social, economía, tickets y un dashboard web. La interfaz y los comandos de configuración están en español; las acciones sociales usan nombres de comandos en inglés. La configuración de Discord utiliza comandos Slash independientes por función; el dashboard web sigue disponible para administrar el servidor.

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

## Comandos de usuario y Social

Los comandos de consulta y perfil incluyen `/ayuda`, `/perfil`, `/personalizar-perfil`, `/clasificacion`, `/latencia`, `/invitar`, `/variables` y `/subir-archivo`.

Las acciones sociales se publican como comandos Slash globales con nombres en inglés: `/hug`, `/kiss`, `/pat`, `/facepalm`, `/happy` y el resto del catálogo. Las acciones dirigidas a otra persona muestran la opción `user`; también puedes usar el prefijo del servidor, normalmente `m;`, respondiendo al mensaje de esa persona (por ejemplo, `m;pat` o `m;hug`). Las acciones personales `/cry`, `/sleep`, `/happy` y `/confused` no requieren destinatario y también funcionan como `m;cry`, `m;sleep`, `m;happy` y `m;confused`.

La biblioteca de GIF utiliza el canal `1579210470450143403` por defecto. Se puede cambiar mediante `MOLLY_IMAGE_CHANNEL_ID`. Para que Molly detecte las categorías en el canal, necesita acceso y permiso para leer el historial y el contenido de mensajes.

## Economía

La economía personal mantiene una única billetera, banco e inventario globales por usuario. Incluye empleos, expediciones, tienda por categorías, mercado negro nocturno, misiones diarias y semanales, fabricación, colecciones y consumibles. Los comandos Slash son directos: `/saldo`, `/inventario`, `/tienda`, `/comprar`, `/vender`, `/diario`, `/clasificacion-economia`, `/banco saldo`, `/banco depositar`, `/banco retirar`, `/fabricar recetas`, `/fabricar crear`, `/misiones ver`, `/misiones reclamar`, `/coleccion`, `/use`, `/juego-palabras`, `/minar`, `/pescar`, `/recolectar`, `/tiro-arco`, `/mercado ver`, `/mercado canal`, `/mejorar`, `/potenciadores` y `/trabajo`. `/use` ofrece un selector único para abrir cajas, comer el bento, beber el té o usar el pase de expedición. Los comandos de prefijo `m;` mantienen sus alias históricos; para usar estos objetos, `m;usar ID`. El saldo, banco e inventario siguen siendo globales por usuario.

La experiencia y los niveles son independientes por servidor y usuario. Los ajustes de economía del servidor y el mercado se abren con `/ajustes-economia`.


## TTS personal y global por usuario

Cada persona gestiona sus propias preferencias, que se guardan globalmente en su cuenta y se aplican en todos los servidores. Usa `/tts activar`, `/tts desactivar`, `/tts idioma`, `/tts voz`, `/tts estado` y `/tts probar`. Puedes elegir idioma, voz femenina, masculina o grave. Cuando estés dentro de un canal de voz, escribe `diga: (Nombre) dijo: texto` o `diga: texto`; Molly se conectará al canal donde estés y leerá el texto con tu voz elegida. El nombre entre paréntesis se pronuncia como parte de la frase, no cambia la identidad de la voz. No se leen automáticamente todos los mensajes: solo los que empiezan con `diga:`.

## Personalización del embed AFK

`/ajustes-embed-afk` abre el editor personal del embed AFK. Cada usuario guarda una sola plantilla global en su cuenta: título, descripción, color, autor, iconos, miniatura, imagen y pie de página. El diseño se reutiliza cuando esa persona activa AFK en cualquier servidor y cuando Molly avisa que está ausente. El estado AFK y su motivo siguen siendo independientes por servidor; cambiarlo en uno no altera los demás.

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

TTS no tiene canales ni ajustes globales del servidor. Cada usuario activa o desactiva su propia lectura, elige idioma y voz, y escribe `diga:` cuando quiere que Molly lea un texto en el canal de voz donde está conectado.
