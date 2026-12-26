# Configuración del portal web de Bixie

El portal utiliza OAuth2 oficial de Discord. No compartas el Client Secret, el token del bot, la URL de la base de datos ni el secreto de sesión en mensajes, capturas o repositorios.

## 1. Aplicación de Discord y OAuth2

En Discord Developer Portal, abre la aplicación de Bixie.

En OAuth2 → Redirects agrega la URL exacta:

`https://bixie.go.altare.global/auth/discord/callback`

En las variables de entorno configura:
- `DISCORD_CLIENT_ID`: Application ID de Bixie.
- `DISCORD_CLIENT_SECRET`: Client Secret de OAuth2.
- `DISCORD_REDIRECT_URL`: la URL de callback anterior.
- `WEB_SESSION_SECRET`: secreto aleatorio, privado y largo.
- `TOKEN`: token del bot de Discord.

El portal utiliza los scopes OAuth2 necesarios para identificar al usuario y consultar los servidores a los que tiene acceso. No publiques credenciales ni copies valores secretos en este documento.

## 2. Instalación de Bixie en Discord

El botón de instalación de la web y el comando `/invite` usan el mismo enlace de Discord. En Discord Developer Portal → Installation:
1. Activa **Guild Install** y **User Install**.
2. Selecciona **Discord Provided Link** como Install Link.
3. Para User Install configura el scope `applications.commands`.
4. Para Guild Install configura `applications.commands` y `bot`, y selecciona los permisos que realmente necesite Bixie.

Guild Install añade el bot a un servidor y Discord crea su rol de integración. El administrador puede ajustar sus permisos y posición. User Install autoriza comandos personales compatibles en los mensajes directos de la cuenta; no añade Bixie a un servidor ni crea un rol de miembro. Los comandos que dependen de canales, roles o permisos del servidor requieren Guild Install.

## 3. Variables de entorno y base de datos

Bixie se ejecuta en Altare con Node.js 22 y utiliza PostgreSQL externo. Configura las variables del entorno de producción en el panel del servicio; usa los nombres nuevos indicados en la tabla y actualiza `GITHUB_REPO` después de renombrar el repositorio.

| Variable | Uso |
| --- | --- |
| `TOKEN` | Token del bot de Discord. |
| `DISCORD_CLIENT_ID` | Application ID de Discord. |
| `DISCORD_CLIENT_SECRET` | Client Secret OAuth2. |
| `DISCORD_REDIRECT_URL` | Callback OAuth2 exacto; debe coincidir con la URL registrada en Discord Developer Portal. |
| `DATABASE_URL` | URL de conexión PostgreSQL externa para los módulos generales del bot y portal. No guarda los proyectos de Bixie Studio. |
| `PUBLIC_BASE_URL` | URL pública del portal: `https://bixie.go.altare.global`. |
| `WEB_SESSION_SECRET` | Secreto privado para las sesiones web. |
| `GITHUB_TOKEN` | Token de GitHub, si el flujo de la aplicación lo requiere. |
| `BIXIE_STORAGE_SECRET` | Secreto aleatorio de al menos 32 caracteres para cifrar los archivos JSON guardados en Discord, incluidos los proyectos de Bixie Studio. Debe permanecer estable para poder descifrarlos. |
| `BIXIE_STORAGE_GUILD_ID` | Servidor privado de respaldo del almacenamiento runtime general, independiente de los canales de proyectos de cada servidor. |
| `BIXIE_IMAGE_CHANNEL_ID` | ID del canal de Discord que contiene la biblioteca de GIF. |
| `BIXIE_STREAM_URL` | URL HTTPS opcional de Twitch o YouTube para la actividad Transmitiendo. |
| `BIXIE_HOME_GUILD_ID` | ID del servidor oficial, si utilizas la incorporación OAuth a ese servidor. |

Usa la URL pooled de tu proveedor PostgreSQL cuando corresponda y sigue sus requisitos de SSL. La base de datos es externa a Altare; no reemplaces `DATABASE_URL` por la URL pública de la web. No guardes secretos en archivos versionados ni los incluyas en capturas.

## 4. Rutas principales

- `/`: sitio público de Bixie.
- `/dashboard`: panel web y selección de servidores autorizados.
- `/servers`: directorio público Bixie Servers.
- `/help`: documentación oficial.
- `/auth/discord`: inicio de sesión OAuth2.
- `/auth/discord/callback`: retorno de Discord.
- `/api/auth/status`: diagnóstico público de OAuth: variables ausentes (solo nombres), coincidencia entre dominio y callback y estado de PostgreSQL. Nunca muestra secretos.
- `/api/public-status`: versión, compilación, estado del bot y disponibilidad de la base de datos.
- `/api/public-release`: novedades de la versión activa.
- `/health`: estado, versión y conexión de los servicios.
- `/ready`: confirma si Discord y PostgreSQL están listos para operar.

Para una instalación de producción, `PUBLIC_BASE_URL` debe ser `https://bixie.go.altare.global` y `DISCORD_REDIRECT_URL` debe ser exactamente `https://bixie.go.altare.global/auth/discord/callback`. La misma URL de callback debe figurar en OAuth2 → Redirects del Developer Portal. `WEB_SESSION_SECRET` debe tener al menos 32 caracteres y `DATABASE_URL` debe permitir que PostgreSQL acepte conexiones desde la instancia.

## 5. Acceso y permisos del dashboard

El dashboard de administración está publicado en `/dashboard`; no existe una ruta independiente `/panel`. La documentación pública y los enlaces de navegación usan la ruta canónica.

El dashboard muestra los servidores que Discord autorizó para la cuenta autenticada y en los que Bixie está instalada. Para cada operación protegida, el servidor consulta de nuevo al miembro en Discord y comprueba que siga siendo propietario o conserve un permiso compatible (Administrador, Gestionar servidor, Gestionar roles, Gestionar mensajes o Moderar miembros). Por ello, retirar los permisos o expulsar a la cuenta del servidor revoca el acceso a las operaciones en el siguiente intento. Tener User Install no concede permisos de administración de un servidor.

Las escrituras requieren el token CSRF de la sesión. Los canales y roles enviados por el navegador se vuelven a resolver dentro del servidor seleccionado; la interfaz nunca debe considerarse una fuente de autorización. Si un servidor recién administrable no aparece, vuelve a autorizar Discord para actualizar la lista OAuth2.

El registro y la edición de una ficha pública de Bixie Servers requieren cumplir las condiciones indicadas por la propia web y mantener una invitación válida.

## 5 bis. Funciones disponibles desde la web

El dashboard web comparte los datos de configuración de Bixie y expone paneles para el resumen, eventos de comunidad, plantillas de embeds y botones, formularios, tickets, moderación/AutoMod, CAPTCHA, Honeypot, roles por actividad, autorreacciones, alianzas y la ficha pública de Bixie Servers. Bixie Studio (`/builder`) es un creador independiente de sitios web y guarda cada proyecto dentro del servidor de Discord seleccionado, no en PostgreSQL.

El selector de servidor requiere que Bixie esté instalada para ejecutar acciones. Los formularios públicos pueden responderse desde la web cuando el administrador habilita el modo web o ambos modos. Los cambios muestran el resultado o el error que entrega la API y se guardan en el almacenamiento correspondiente del bot.

Las páginas generales utilizan un fondo fijo de tonos violetas, azules y morados, sin fondos estacionales, fotografías de fondo ni partículas. La Torre de Babel (`/babel`) conserva su escena independiente y su paleta propia.

### Bixie Studio: almacenamiento en el servidor de Discord

Cada proyecto está separado por el ID del servidor y el ID de la cuenta que lo creó. Cuando una persona abre /builder, OAuth2 identifica su cuenta y la lista de servidores a los que pertenece. En un servidor donde Bixie ya está instalada, cualquier miembro puede utilizar su espacio personal de proyectos; no se exige una cuota de invitaciones ni que un desarrollador incorpore manualmente a cada usuario.

La primera vez que se guarda un proyecto en un servidor, Bixie crea el canal #bixie-pages-data. El canal se crea con acceso denegado para @everyone y permisos explícitos para Bixie. Como Discord permite que los administradores del servidor inspeccionen canales privados, el contenido no se guarda en texto plano: los proyectos se serializan, comprimen y cifran con AES-256-GCM antes de adjuntarse a un mensaje de Bixie. La clave solo está en el entorno del bot. El contenido se mantiene separado por servidor y usuario, y cada archivo incluye una comprobación de integridad. No se debe borrar ni modificar el canal o los mensajes de almacenamiento.

Bixie necesita estos permisos para crear y utilizar el canal: Gestionar canales, Ver canales, Enviar mensajes, Leer el historial de mensajes y Adjuntar archivos. Si Bixie ya estaba instalada con permisos más limitados, vuelve a autorizarla con los permisos requeridos desde el selector del creador.

Configura BIXIE_STORAGE_SECRET con un secreto aleatorio de al menos 32 caracteres. No lo cambies después de guardar proyectos: los archivos existentes dependen de esa clave para poder descifrarse. Si falta la clave o Bixie no tiene los permisos, el creador debe mostrar un error y no debe guardar datos de los proyectos en DATABASE_URL.

Los enlaces públicos mantienen el dominio y la ruta de páginas de Bixie, ampliados para identificar el origen del almacenamiento: /p/:guildId/:userId/:slug. Por ejemplo, cambiar el servidor o el usuario produce un espacio diferente aunque el nombre de la página sea el mismo. Las páginas permanecen privadas como borradores hasta que su propietario decide publicarlas; retirar una publicación no borra el proyecto.

Bixie Studio incluye editor HTML/CSS/JavaScript, constructor por bloques, plantillas de portafolio/presentación/negocio, vista previa de escritorio/tablet/móvil, metadatos SEO, icono del sitio, exportación HTML, y controles para guardar, publicar, retirar y eliminar proyectos. Los sitios publicados se ejecutan en un iframe aislado con política de contenido restrictiva.

## 6. Bumps

Los bumps desde la web y desde Discord comparten el sistema de enfriamiento configurado por Bixie. Primero hay que registrar y publicar el servidor en Bixie Servers. Las confirmaciones de servicios externos solo actualizan el recordatorio cuando corresponda; no sustituyen el bump propio del directorio.

## 7. Despliegue y comprobación

Después de actualizar el repositorio, comprueba que Altare ejecuta la rama `main`, utiliza Node.js 22 y completa el comando de inicio `npm start`. Tras reiniciar, verifica:
- `/health` informa la versión esperada y el estado de Discord y PostgreSQL.
- `/api/public-release` devuelve el título y la descripción de la versión activa.
- El botón web y `/invite` muestran el mismo enlace de instalación.
- La documentación pública corresponde a la versión desplegada.

No marques un despliegue como correcto hasta comprobar el estado real del servicio y el flujo de autorización en Discord.


### Lista de servidores del dashboard

El inicio de sesión de Discord solicita `identify` y `guilds`. La sesión conserva la lista completa de servidores a los que pertenece la cuenta junto con los permisos OAuth. El endpoint `/api/dashboard/guilds` distingue los servidores donde Bixie está instalada, los que admiten una invitación y aquellos donde el usuario no tiene permisos de gestión. La administración sigue protegida por la validación de permisos en vivo de cada ruta. El enlace `/auth/discord?next=dashboard` vuelve a autorizar OAuth y actualiza la lista.

El selector web usa filas de texto en lugar de tarjetas o botones grandes. Incluye búsqueda, filtros, orden por actividad reciente/nombre/miembros y un buscador de herramientas con historial de accesos recientes.


## 8. Organización del código web

El portal se encuentra dentro de `web/`:

- `web/portal.js`: servidor Express, OAuth2, sesiones, rutas API y páginas.
- `web/public/`: HTML, CSS, JavaScript del navegador, imágenes e iconos.
- `web/README.md`: mapa breve de los archivos y reglas de edición.

El punto de entrada general sigue siendo `index.js`, que importa `web/portal.js`. Las rutas públicas conservan sus direcciones actuales; solo cambió la ubicación física de los archivos. No vuelvas a crear una carpeta `public/` en la raíz.
