# Molly

**Versión actual: 0.43.24**

Molly es un bot de Discord con herramientas de comunidad, moderación, AutoMod, tickets, perfiles, economía, interacciones sociales con GIF y un sitio web de administración. Molly 0.43.24 convierte las interacciones sociales en comandos con prefijo y añade gestión de roles mediante prefijo con permisos y comprobaciones de jerarquía. Para interactuar con otra persona, responde a su mensaje con el comando, por ejemplo `m;pat` o `m;hug`; Molly responde al mensaje original. Molly 0.43.23 incorporó un editor de embeds con menú seleccionable, vista previa y acciones separadas para guardar o publicar. Molly 0.43.22 mejoró Honeypot con un embed propio y un canal de publicación independiente. La versión 0.43.21 mejoró AFK con embeds, avatar y etiqueta [AFK] en el apodo, y permite usar {user.image} como miniatura dinámica en los embeds de eventos. Molly 0.43.20 incorpora `/community test` y simplifica el creador del embed de bienvenida, que se vincula automáticamente y reutiliza una única plantilla. La versión 0.43.16 incorporó pruebas de comunidad y limpieza de mensajes de cualquier antigüedad. La versión anterior amplió AutoMod para detectar olas de baneos, desbaneos, expulsiones, timeouts aplicados y retirados, y permite aplicar un timeout al responsable identificado por la auditoría de Discord. Se mantiene el español como único idioma de la interfaz web y de los dashboards de Discord.

## Creador de embeds · 0.43.23

- `/embed create` abre un editor interactivo con vista previa y un menú para elegir el campo que quieres modificar.
- Puedes editar título, descripción, color, autor, icono del autor, miniatura, imagen y pie de página.
- **Guardar plantilla** conserva el embed en la biblioteca del servidor. **Publicar embed** lo envía al canal donde abriste el creador.
- El borrador se mantiene durante la edición y los errores de permisos al publicar no eliminan el trabajo.
- El mismo editor se utiliza desde el acceso del dashboard.

## Honeypot y creadores de embeds · 0.43.22

- Honeypot tiene un creador de embed independiente de la biblioteca general. Se edita por mensajes en el chat, no mediante ventanas modales.
- Puedes elegir el canal señuelo y, por separado, el canal donde Molly publica el aviso. Si cambias el destino, Molly actualiza la publicación y elimina la anterior cuando tiene permisos.
- El embed de Honeypot admite título, descripción, color, autor, icono, miniatura, imagen y pie.
- `/embed create` utiliza el mismo flujo por chat: recoge los campos, guarda una plantilla y permite publicarla en un canal de texto elegido.
- El dashboard web incluye el selector independiente del canal de aviso.

## AFK y miniaturas dinámicas · 0.43.21

- `m;afk [motivo]` publica una confirmación en embed con tu avatar como miniatura y el motivo indicado.
- Molly intenta añadir `[AFK]` al inicio de tu apodo. Cuando vuelves con `m;back` o escribes un mensaje normal, retira la etiqueta y restaura el apodo anterior si tiene permisos suficientes.
- Si alguien menciona a una persona AFK, Molly responde con un embed que muestra su avatar, motivo y tiempo ausente.
- En los creadores de embeds de bienvenida, bienvenida privada, despedida y boost, escribe `{user.image}` en el campo **Miniatura**. Molly sustituirá el marcador por el avatar del miembro correspondiente en cada evento. No necesitas copiar una URL.
- Las URL HTTPS normales siguen siendo compatibles.

## Pruebas de comunidad y bienvenida rápida · 0.43.20

- `/community test event` permite probar bienvenida, despedida, boost, bienvenida privada y registros. También se mantiene `/community-test event` como alias.
- Al crear el embed de bienvenida desde el editor, Molly solicita los campos directamente por chat, sin pedir un nombre de plantilla, y lo vincula automáticamente.
- Las siguientes ediciones reutilizan la misma plantilla de bienvenida en lugar de crear copias.

## Creador de embeds por chat · 0.43.17\n\n- El botón principal ya no abre el editor antiguo con formularios.\n- Molly pide título, descripción, color, autor, iconos, miniatura, imagen, pie y nombre de plantilla mediante mensajes sucesivos en el canal.\n- Escribe **cancelar** en cualquier paso para salir o **limpiar** para dejar vacío el campo actual.\n\n## Creador de embeds, pruebas y limpieza completa · 0.43.16

- El creador general de embeds está disponible desde **Dashboard → Herramientas → Creador de embeds**. Molly solicita nombre, título, descripción, color, imagen, miniatura y pie mediante mensajes en el canal, sin abrir un formulario modal.
- Bienvenida, bienvenida privada, despedida, boosts, postulaciones e invitaciones tienen un botón para crear su propio embed. La plantilla se guarda en la biblioteca del servidor y queda vinculada automáticamente a esa acción.
- Se recupera `/community-test event`, con pruebas para bienvenida, despedida, boost, bienvenida privada y registros.
- `/purge`, `/purgeall` y la limpieza desde el centro de moderación ahora incluyen mensajes antiguos. Los mensajes recientes se eliminan en lotes y los que superan los 14 días se eliminan individualmente, ya que Discord no permite incluirlos en la operación masiva.
- Se mantienen los permisos **Gestionar mensajes**, **Ver canal** y **Leer historial**; las operaciones registran la cantidad que Molly pudo eliminar.

## Protección contra olas de moderación · 0.43.15

- AutoMod puede detectar olas de baneos, desbaneos, expulsiones, timeouts aplicados y retirada de timeouts.
- Cada protección tiene su propio interruptor, umbral y ventana temporal. Las acciones se agrupan por la persona identificada en el registro de auditoría de Discord.
- La respuesta predeterminada al habilitar una ola es aplicar timeout al responsable. También puedes elegir solo alertar o banear al responsable.
- La duración del timeout al responsable se puede configurar entre 1 y 40.320 minutos.
- Molly no sanciona al propietario ni a sí misma. Si no hay una entrada de auditoría coincidente o no se puede confirmar quién ejecutó la acción, no aplica una sanción automática.
- Para aplicar timeout, Molly necesita Ver registro de auditoría y Moderar miembros, además de una jerarquía suficiente. Las detecciones empiezan desactivadas y se pueden configurar desde el dashboard web o el centro de seguridad de Discord.

## Limpieza independiente y rendimiento del dashboard · 0.43.14

- `/purge cantidad [usuario]` elimina la cantidad indicada de mensajes recientes del canal actual, con filtro opcional por usuario.
- `/purgeall` recorre y limpia todo el historial del canal actual; los mensajes antiguos se eliminan individualmente por la limitación de la API de Discord.
- Ambos comandos requieren **Gestionar mensajes** y que Molly pueda ver el canal, leer el historial y gestionar mensajes. Cada operación queda registrada; ahora los mensajes antiguos también se intentan eliminar individualmente.
- Las acciones del dashboard usan la configuración en memoria y guardan los cambios en una cola ordenada. PostgreSQL se consulta al abrir el panel y con una ventana de caché de cinco segundos, no en cada clic.

## Comando principal del dashboard · 0.43.13

- Se incluye `/dashboard` en la lista de comandos admitidos por su controlador.
- `/dashboard` abre la sección general del panel privado y muestra los selectores para navegar entre Comunidad, Seguridad, Experiencia, Servidor, Herramientas y las demás secciones disponibles.
- La ejecución sigue limitada al servidor y respeta la comprobación de permisos de administración.

## Sincronización y configuración de seguridad · 0.43.12

- Se registran los manejadores de comandos, botones, menús y modales del dashboard de Discord en el flujo principal de interacciones; los controles ya no quedan visibles sin un controlador conectado.
- Los dashboards recargan la configuración compartida desde PostgreSQL antes de procesar las acciones administrativas, evitando que una copia antigua o cargada antes de que la base de datos estuviera lista oculte canales y roles ya guardados.
- Los selectores web de CAPTCHA muestran los canales de texto y roles válidos del servidor; ya no es necesario copiar IDs manualmente.
- La activación valida que el canal exista, que el rol sea válido y que Molly tenga jerarquía suficiente. Los errores indican qué ajuste falta.
- Publicar el panel guarda primero los cambios y muestra el canal de destino. También comprueba los permisos de Molly para ver el canal, enviar mensajes y publicar embeds.

## Moderación desde los dashboards

- El centro de seguridad está disponible desde `/dashboard → Seguridad → Centro de seguridad y moderación` y desde el dashboard web.
- Ambos paneles permiten ejecutar las acciones manuales de `/mod`: advertencias, consulta y limpieza de advertencias, timeout, expulsión, baneo, desbaneo, limpieza de mensajes, modo lento, bloqueo y desbloqueo de canales, apodos, gestión de roles y consulta de expedientes.
- Las acciones usan los permisos específicos de Discord, verifican la jerarquía del moderador y de Molly, y guardan los casos en el mismo registro del servidor.
- Las operaciones realizadas desde la web también aparecen en el historial de casos y se envían al canal de registros configurado.

## Biblioteca GIF e interacciones

- En el canal de biblioteca GIF (<code>1579210470450143403</code>), escribe una categoría como `hug`, `kiss` o `pat` y después envía los GIF o animaciones compatibles.
- Escribe `view interactions` como mensaje normal en el canal de biblioteca para mostrar todas las categorías y cuántos GIF tiene cada una. El texto solo se reconoce en ese canal.
- `/interactions` consulta las estadísticas personales de interacciones; no es el listado administrativo de la biblioteca.

## Perfil, razas y personalización visual

El perfil web incluye una ruleta de razas privada para su propietario: permite hacer de 1 a 5 giros por 2 de esencia cada uno, seleccionar resultados, reemplazar espacios de una colección de hasta tres razas y consultar el catálogo con probabilidades. Las razas activas aplican sus modificadores a los sistemas de economía correspondientes.

El fondo ilustrado especial y las partículas Neón RGB están disponibles sin desbloqueos. También se pueden elegir corazones flotantes, burbujas mágicas y lluvia de estrellas. Las ventanas, menús y controles utilizan animaciones globales compatibles con la preferencia de movimiento reducido.

## Novedades destacadas

### Comandos de interacción y roles con prefijo

- Responde al mensaje de otra persona con `m;pat`, `m;hug`, `m;kiss`, `m;cuddle`, `m;wave`, `m;highfive` o cualquier otra acción disponible. Molly detecta automáticamente al destinatario y publica el GIF como respuesta al mensaje original.
- `m;cry`, `m;sleep`, `m;happy` y `m;confused` son acciones personales y pueden usarse sin responder a un mensaje.
- `m;interactions [@usuario]` consulta las estadísticas de interacciones.
- `m;roles add @rol [@usuario]` asigna un rol. `m;roles remove @rol1 @rol2 [@usuario]` retira uno o varios roles. Si omites el usuario, se aplica a los miembros que Molly pueda gestionar. Requiere Gestionar roles y respeta la jerarquía de Discord.

## Seguridad y anti-raid
- Durante una oleada de entradas, cada servidor puede elegir la respuesta ante cuentas recientes: alerta, timeout, expulsión o baneo.
- La propiedad del servidor y los miembros con permisos de Administrador o Gestionar servidor están excluidos de las sanciones automáticas anti-raid.
- La protección de bots externos detecta ráfagas, mensajes repetidos, invitaciones repetidas, menciones masivas, enlaces no permitidos y envíos continuos de archivos.
- Cuando confirma spam, puede retirar mensajes recientes y expulsar o banear al bot atacante según la política configurada.
- Molly consulta el registro de auditoría para identificar quién añadió el bot. La respuesta contra esa persona es configurable y permanece en modo de alerta por defecto.
- Estas funciones requieren los permisos de Discord correspondientes. La limpieza necesita Gestionar mensajes; la identificación del responsable necesita Ver registro de auditoría; las sanciones necesitan Expulsar miembros o Banear miembros y una jerarquía de roles válida.

### Un único enlace de instalación
- El botón de instalación de la web y el comando `/invite` entregan el mismo enlace de Discord.
- Discord ofrece dos modalidades: **Guild Install** para añadir Molly a un servidor y **User Install** para instalarla en la cuenta personal.
- User Install habilita solo los comandos compatibles en mensajes directos. No añade el bot a los servidores ni crea un rol de miembro.
- Guild Install añade Molly al servidor y Discord crea su rol de integración; sus permisos y posición se pueden ajustar desde la configuración del servidor.
- Para ofrecer ambas modalidades, activa Guild Install y User Install en Discord Developer Portal → Installation y selecciona Discord Provided Link. Configura `applications.commands` para User Install y `applications.commands` + `bot` para Guild Install, junto con los permisos necesarios.
- Los comandos que necesitan canales, roles, miembros o permisos del servidor siguen requiriendo Guild Install.

## Enlaces

- Manual: https://molly.go.altare.global/help
- Dashboard web: https://molly.go.altare.global/dashboard
- Directorio: https://molly.go.altare.global/servers
- Sitio: https://molly.go.altare.global/
- Repositorio: https://github.com/michuucrac-max/molly

## Presencia en Google y SEO

- La página pública incluye título, descripción, URL canónica y datos estructurados para que los buscadores identifiquen Molly.
- `https://molly.go.altare.global/robots.txt` indica qué rutas pueden rastrearse y enlaza el sitemap.
- `https://molly.go.altare.global/sitemap.xml` enumera las páginas públicas principales.
- Para solicitar indexación, el propietario debe añadir el sitio en Google Search Console y completar la verificación de propiedad. La indexación depende de Google y puede tardar.

## Administración en Discord

Las postulaciones admiten preguntas configurables, publicación en Discord y respuestas tanto por mensaje privado como desde la página web pública.

El punto de entrada para configurar el servidor es **`/dashboard`**. Abre un panel privado con categorías, selectores, botones y formularios. Los accesos de administración y los controles de los dashboards se muestran en español. El idioma de la interfaz es único y no depende de preferencias por cuenta o servidor.

En Seguridad y moderación hay un único centro privado con tres vistas: acciones manuales, protección automática (AutoMod) y registros/expedientes. AutoMod y las acciones manuales comparten el mismo sistema de casos. La protección automática incluye filtros de invitaciones, enlaces, menciones, mayúsculas y spam; detección de raids por oleadas de entradas; revisión de cuentas recientes; alertas ante olas de baneos/desbaneos; control de bots externos no autorizados y detección de spam automatizado. Durante una raid, el administrador puede elegir alertar, aplicar timeout, expulsar o banear cuentas recientes; las cuentas propietarias y administrativas quedan excluidas de esas sanciones automáticas. Las defensas de bots y anti-raid tienen interruptores propios y no dependen del filtro de mensajes humanos. En Herramientas puedes abrir el creador de embeds, Contadores y Juego de conteo. Las acciones de administración se responden de forma privada; los anuncios que deben ver los miembros se publican en sus canales configurados. La vista general del dashboard resume los módulos y su estado.

**`/mod`**, **`/counter`** y **`/counting`** siguen activos. Los ajustes de seguridad y comunidad que ya tienen una sección propia en los dashboards se administran desde `/dashboard`, sin comandos Slash paralelos que repitan la misma configuración.

## Comandos Slash canónicos

Los comandos y sus opciones conservan los identificadores registrados en Discord. Los textos visibles de la web y de los dashboards de Molly se presentan en español.

- `/dashboard`: panel principal de administración del servidor.
- `/community`: bienvenida, despedida, boosts, formularios e invitaciones.
- `/security`: centro de seguridad y moderación.
- `/experience`: XP, niveles, anuncios y recompensas.
- `/server`: registro, visibilidad y bump del servidor.
- `/tools`: embeds, contadores, autorreacciones y utilidades.
- `/economy-dashboard`: configuración de la economía del servidor. La economía personal sigue agrupada bajo `/economy`.
- `/prefix`: consultar, cambiar o restablecer el prefijo clásico.
- `/mod`: moderación manual, advertencias, sanciones y expedientes.
- `/roles añadir`: asignar un rol a una persona o, si se omite `usuario`, a todos los miembros del servidor.
- `/roles quitar`: seleccionar hasta 25 roles y retirarlos de una persona o de todos los miembros del servidor. Requiere Gestionar roles y respeta los permisos y la jerarquía.
- `/rankup`: anuncios de nivel, recompensas, multiplicadores e importación.
- `/tag-role`, `/interactionrole` y `/giveaway`: roles por etiqueta, roles por reacción y sorteos.
- `/autoreact`: autorreacciones por palabras y reglas de contenido.
- `/counter` y `/counting`: contadores y juego de conteo.
- `/tickets`, `/apply` e `/invites`: tickets, formularios e invitaciones.
- `/register` y `/bump`: registrar y destacar el servidor en Molly Servers.
- `/profile`, `/leaderboard`, `/help`, `/ping`, `/invite` y `/upload-file`: consultas y utilidades.
- Las interacciones sociales se ejecutan con prefijo: `m;hug`, `m;kiss`, `m;pat`, `m;cuddle`, `m;wave`, `m;highfive` y las demás acciones disponibles. Para dirigir una acción a otra persona, responde a uno de sus mensajes con el comando; Molly toma al autor del mensaje citado como destinatario. `m;cry`, `m;sleep`, `m;happy` y `m;confused` son acciones personales y no requieren responder a un mensaje.

Los nombres de las opciones también utilizan identificadores ingleses, por ejemplo `user`, `channel`, `role`, `message` y `duration_minutes`. Los nombres antiguos en español dejan de publicarse; Discord recibirá el catálogo actualizado cuando Molly se reinicie.

## Roles automáticos al entrar y verificación

En el panel web, abre **Seguridad → Verificación CAPTCHA**. En «Roles automáticos al entrar» puedes seleccionar varios roles disponibles. Molly los asigna al miembro inmediatamente cuando se une al servidor, incluso antes de que complete el CAPTCHA. Esta función requiere que Molly tenga Gestionar roles y que los roles estén por debajo de su rol más alto. Evita seleccionar roles que concedan permisos sensibles a miembros todavía no verificados.

## Gestión de roles y roles permanentes

Desde `/dashboard → Seguridad` puedes abrir el panel de gestión de roles. Permite seleccionar hasta cinco autoroles y hasta cinco roles permanentes. Los roles permanentes se guardan cuando una persona sale del servidor y se restauran cuando vuelve, siempre que la restauración esté activada. Seleccionar roles permanentes activa la función; también puedes desactivarla desde el botón del panel. La configuración y los miembros guardados son independientes para cada servidor.

El comando `/roles añadir` o `/roles quitar` permite aplicar un rol a una persona concreta o a todos los miembros si se deja vacío el campo `usuario`. Molly comprueba permisos, jerarquía del rol y roles administrados, y omite a miembros que el ejecutor no puede gestionar.

## CAPTCHA y roles por actividad

El CAPTCHA se configura por servidor desde Seguridad en los dashboards de Discord y web. Hay tres métodos: código privado, operación matemática y selección interactiva entre cuatro botones. El método de botones no necesita mensajes directos. La publicación del panel puede realizarse desde el dashboard web.

Las reglas de roles por actividad son independientes del sistema de XP. Cada regla puede exigir un rol inicial, contar una cantidad de mensajes, asignar un rol de destino y retirar un rol anterior al completar el umbral. El progreso se conserva por miembro y servidor y cada transición se ejecuta una sola vez.

## Comandos de usuario

- `/help` o `m;help`: guía interactiva.
- `/profile` o `m;profile`: consultar perfiles.
- `/leaderboard` o `m;top`: clasificación de XP.
- `/ping`: latencia.
- `/invite`: enlace de invitación.
- `/upload-file` o `m;fileurl`: subir archivos adjuntos y obtener su enlace.
- Interacciones sociales con prefijo: responde al mensaje de otra persona con `m;hug`, `m;kiss`, `m;pat`, `m;cuddle`, `m;wave`, `m;highfive`, etc. Molly publica la interacción como respuesta al mensaje original.
- `m;cry`, `m;sleep`, `m;happy` y `m;confused` son acciones personales. `m;interactions [@usuario]` consulta estadísticas.
- `m;roles add @rol [@usuario]` y `m;roles remove @rol1 @rol2 [@usuario]` permiten gestionar roles con permiso Gestionar roles.
- `/bump` o `m;bump`: destacar el servidor en Molly Servers.
- `m;afk`, `m;back`, `m;rank`, `m;daily`, `m;tip`: funciones personales.
- Economía: `/economy balance`, `/economy inventory`, `/economy mine zona`, `/economy fish zona`, `/economy archery`, `/economy gather`, `/economy shop`, `/economy buy`, `/economy sell`, `/economy daily`, `/economy leaderboard` y `/economy market`. Los nueve empleos usan `/work list`, `/work apply` y `/work shift`; las mejoras usan `/upgrade rod|pickaxe|bag|bow`; los potenciadores usan `/boost luck|fishing|archery`; las misiones tienen comandos independientes `/crime`, `/prank`, `/courier`, `/vault` y `/museum`. El empleo activo aparece en los perfiles de Discord y web.

La guía `m;help` enumera los comandos de prefijo y ejemplos. El catálogo Slash utiliza un solo nombre canónico por función; los nombres antiguos retirados no se publican como comandos alternativos.

## Bumps y directorio

Los mensajes de confirmación de DISBOARD solo actualizan el recordatorio de bump del servidor. No incrementan las estadísticas de Molly Servers. El comando `/bump` de Molly registra un bump del directorio únicamente si el servidor está publicado y verificado.

## Interacciones sociales

Las acciones sociales usan el prefijo del servidor: `m;hug`, `m;kiss`, `m;pat`, `m;cuddle`, `m;wave`, `m;highfive`, etc. Para interactuar con otra persona, responde a su mensaje con el comando. Molly publica el GIF como respuesta al mensaje original, sin pedir una mención. `m;cry`, `m;sleep`, `m;happy` y `m;confused` son acciones personales y no requieren responder a nadie. `m;interactions [@usuario]` muestra las estadísticas. Las estadísticas se consultan desde `/profile`.

Las acciones actualizan el registro central del perfil de Molly, de modo que sus estadísticas quedan disponibles en Discord y en la web.
## Seguridad

AutoMod y las protecciones anti-raid se configuran por servidor desde el centro unificado de Discord y el dashboard web. El filtrado de mensajes usa un único motor para evitar duplicar el anti-spam: detecta invitaciones, enlaces fuera de lista, palabras bloqueadas, menciones excesivas, mayúsculas, mensajes repetidos y flood de archivos. Las infracciones quedan registradas como advertencias automáticas con vencimiento de 30 días y pueden escalar a timeout según el umbral.

La protección anti-raid detecta entradas en ráfaga y cuentas recientes. También puede vigilar olas de baneos y desbaneos mediante los registros de auditoría de Discord, y detectar bots sin insignia verificada con una lista de bots permitidos. La detección de olas y bots necesita el permiso **Ver registro de auditoría**; las acciones automáticas dependen además de los permisos y de la jerarquía de roles. El modo predeterminado para olas es solo alertar; el baneo del responsable es opcional y debe activarse conscientemente.

El CAPTCHA disponible actualmente ofrece un código privado o una operación matemática enviada por DM, con expiración e intentos limitados. El desafío web y otros estilos visuales todavía no están implementados. La protección DDoS de red no puede ejecutarse desde un bot de Discord: requiere reglas y mitigación del proveedor de hosting/CDN. Molly complementa esa capa con un límite de 300 solicitudes por minuto y por IP en las rutas API del portal, con respuestas 429 y espera indicada. Este control reduce abuso a nivel de aplicación, pero no sustituye la mitigación de red, WAF ni protección DDoS del proveedor.

El constructor de embeds admite botones de enlace HTTPS, accesos a canales, respuestas privadas con mensajes o embeds, mensajes directos y asignación de roles. Los roles se validan para que Molly solo pueda entregar roles que estén por debajo de su propio rol y no sean administrados por integraciones.

## Versión 0.40.80

- Se unifica el filtrado anti-spam de Molly en un solo motor para evitar acciones duplicadas.
- AutoMod detecta mensajes repetidos, flood de archivos, enlaces no permitidos, invitaciones, palabras bloqueadas, exceso de menciones y mayúsculas.
- Las infracciones de AutoMod se integran en los expedientes y en las advertencias con vencimiento de 30 días.
- Se incorporan detección de olas de baneos y desbaneos mediante auditoría, y detección de bots no verificados con lista de permitidos.
- El dashboard web y el centro de seguridad de Discord incorporan controles para las nuevas protecciones.
- Los botones del constructor de embeds pueden asignar roles con validación de jerarquía.
- El CAPTCHA web y otros estilos de desafío quedan pendientes; la verificación actual continúa mediante código privado en Discord.
- Se actualizan este README y el manual web. La mitigación DDoS de red sigue dependiendo del proveedor de hosting/CDN.

## Desarrollo

- Mantén `public/help.html`, `release-notes.json` y este README sincronizados.
- No publiques tokens, credenciales, cookies ni claves de entorno.
- Verifica los permisos y la jerarquía de roles antes de habilitar sanciones automáticas.

## Versión 0.40.57

- Molly mantiene el catálogo global y habilita comandos compatibles en mensajes directos.
- En DMs funcionan `/help`, `/ping`, `/profile`, `/invite`, `/placeholders`, `/upload-file` y las acciones sociales con prefijo cuando se responde a un mensaje de otra persona.
- Las funciones que necesitan servidor (moderación, eventos, tickets, economía y ajustes) siguen limitadas al servidor.
- Las interacciones sociales ya no exigen pertenecer al mismo servidor para usarse en un DM con Molly.

## Versión 0.40.56

- Bienvenida, despedida y anuncios de boosts se agrupan bajo `/events`.
- Las operaciones generales de economía siguen bajo `/economy`; empleos, mejoras, potenciadores y misiones usan comandos Slash independientes registrados por servidor.

## Versión 0.40.55

- La economía combina operaciones generales bajo `/economy` con comandos independientes para empleos, herramientas, potenciadores y misiones.
- Las acciones sociales se publican como comandos Slash individuales.
- Se actualizan los ejemplos y rutas de documentación.

## Versión 0.40.45

- Se retiran del registro Slash las acciones individuales que no necesitan una persona destinataria.
- Los contadores usan el formato pequeño `-#`, sin emojis de enviado y recibido.
- Las estadísticas sociales se consultan desde `/profile`; se actualizan la ayuda y la documentación.

## Versión 0.40.33

- Las interacciones sociales usan comandos Slash directos y actualizan el perfil compartido de Molly.
- Las confirmaciones de bump externas se ignoran en servidores que no están registrados y verificados en Molly Servers.
- El dashboard de Discord presenta una vista general renovada y mantiene las herramientas administrativas agrupadas.
- La sincronización global deduplica comandos por nombre y elimina registros antiguos por servidor.

## Versión 0.40.30

- AutoMod, moderación manual y registros se reúnen en un único centro privado del dashboard con tres vistas.
- Se retiran los paneles y comandos administrativos separados de AutoMod y moderación.
- Se eliminan los comandos sociales genéricos duplicados; las acciones se ejecutan mediante comandos directos.
- Se unifica el alias wavehand con wave y se corrige la definición duplicada de highfive.
- Se actualizan el manual web, las novedades y la ayuda de prefijo.

## Versión 0.40.28

- El panel privado de moderación, accesible desde `/dashboard`, incorpora botones y formularios para advertir, aplicar o retirar timeout, expulsar, banear, consultar/limpiar advertencias y limpiar mensajes.
- Se conservan las comprobaciones de permisos, jerarquía de roles y registro de expedientes.
- La biblioteca social admite una cantidad ilimitada de GIF por acción y amplía el catálogo de interacciones.
- Se centralizan más opciones administrativas en el panel privado `/dashboard`.
- Se agrega el acceso al creador de embeds desde Herramientas.
- Se añaden comandos sociales directos como `m;hug`, `m;pat` y `m;kiss`.
- Se actualiza `m;help` con la guía de comandos de prefijo.

## Versión 0.40.28 y anteriores

La versión 0.40.28 introdujo la biblioteca social sin límite fijo de GIF por acción y los comandos sociales directos. Consulta el manual web para el detalle de cambios anteriores.

## Versiones anteriores

Consulta las notas de versión en el manual web.


Los formularios permiten configurar un canal independiente para publicar el panel y otro canal privado para recibir un archivo con todas las respuestas y un enlace directo al mensaje. Se pueden eliminar desde el dashboard o con `/apply eliminar`.


### Formularios múltiples y retención

Cada servidor puede mantener hasta 20 formularios independientes. Cada formulario guarda su creador, preguntas, enlace web, canales y respuestas. Administradores y staff con permisos de gestión pueden administrarlos desde el dashboard. La limpieza automática elimina formularios sin actividad durante 90 días, respuestas de más de 90 días, sesiones incompletas de más de 24 horas y registros individuales de invitaciones de más de 90 días; conserva configuraciones y estadísticas agregadas.


### Formularios múltiples y retención de datos

Cada servidor puede crear hasta 20 formularios independientes desde Comunidad → Formularios. Cada uno mantiene sus propias preguntas, enlace web, canal de publicación y canal privado de respuestas. Crear y administrar formularios requiere permisos de administrador o staff; el creador autorizado y los administradores pueden modificarlos o eliminarlos. Al eliminar un formulario, Molly retira su panel publicado y borra sus respuestas y sesiones. La limpieza automática elimina formularios inactivos durante 90 días, respuestas con más de 90 días y sesiones sin terminar después de 24 horas; también depura registros antiguos de invitaciones.


### Eventos de comunidad agrupados

- `/events welcome configure` y `/events welcome private`: mensajes de bienvenida.
- `/events goodbye configure`: canal y mensaje de despedida.
- `/events boost configure`: canal y mensaje de anuncios de boosts.

Estos comandos complementan `/dashboard`; el panel conserva la edición visual completa de mensajes y embeds. Solo pueden usarlos administradores y staff con permisos de Administrador, Gestionar servidor, Gestionar mensajes, Gestionar roles o Moderar miembros. La misma autorización se aplica a crear, editar, publicar y eliminar formularios desde Discord y la web.

### Uso de Molly fuera de servidores

Los comandos personales se pueden invocar en un mensaje directo con Molly: `/help`, `/ping`, `/profile`, `/invite`, `/placeholders`, `/upload-file` y las interacciones sociales con prefijo, respondiendo al mensaje de la persona. Los comandos de configuración y administración permanecen disponibles dentro de servidores porque requieren canales, roles o permisos de ese servidor.

### Instalación en servidores y cuentas de usuario

Molly utiliza un único enlace de instalación de Discord, disponible desde el botón de la web y el comando `/invite`. En el flujo de Discord, cada persona puede elegir **Añadir a un servidor** o **Añadir a mi cuenta**. Para habilitar ambas opciones, el propietario debe activar **Guild Install** y **User Install** en Discord Developer Portal → Installation y seleccionar **Discord Provided Link**. En Default Install Settings configura `applications.commands` para User Install y `applications.commands` + `bot` con los permisos necesarios para Guild Install.

La instalación personal habilita únicamente los comandos compatibles y no añade el bot a los servidores ni crea un rol de miembro. La instalación en servidor requiere que quien autoriza tenga permisos para administrar ese servidor; Discord crea el rol de integración del bot, cuyos permisos y posición se pueden ajustar en el servidor. Los comandos que necesitan canales, roles, miembros o permisos administrativos siguen limitados a Guild Install.


### Alcance de los comandos de Molly

El catálogo Slash se publica globalmente. Molly marca individualmente qué comandos admiten User Install y contextos DM: entre ellos están las interacciones sociales, utilidades personales y varios comandos de perfil, economía y actividades. Los comandos que necesitan datos del servidor, canales, roles, miembros o permisos administrativos se limitan a Guild Install y al contexto de servidor. Que un comando sea global no significa que pueda ejecutarse en mensajes directos: la compatibilidad depende de sus contextos y de su tipo de instalación. Discord puede tardar en propagar cambios del catálogo.


## Automensajes

- `/automessage add` permite configurar respuestas por canal, frase y rol; `/automessage list` y `/automessage remove` administran las reglas.

## Razas (0.40.70)

- El catálogo contiene 20 razas y siete rarezas. Dragón y Nacido del Vacío son Etéreos; Kitsune es Mítico; Ángel es Raro.
- Las mutaciones disponibles son Radiante, Umbría, Cristalina, Lunar, Astral, Solar, Infernal, Divina, Ancestral y Prismática.


## Versión 0.40.72 · Perfiles y Social
- Se simplifica el perfil público, se retira la actividad de seguimiento y se corrige la transparencia del banner vacío.
- Las novedades del perfil admiten imágenes, edición y eliminación, con expiración automática a las 24 horas.
- Social incorpora menús contextuales, denuncias con motivo, edición y eliminación de publicaciones.
- Las herramientas de administración y desarrollo se abren desde una ventana emergente para mantener el feed más ligero.


## Versión 0.40.75 · Perfiles y documentación
- Se elimina la llamada obsoleta a `loadFollowActivity()` del cargador del perfil, ya que la actividad de seguimiento fue retirada. Esto corrige el error `loadFollowActivity is not defined`.
- Se mantienen las estadísticas, los logros y las mascotas del perfil.
- Las mascotas se desbloquean por hitos: Pollito al enviar 1 mensaje, Gatito al llegar a 50 mensajes, Conejito al llegar a 250 mensajes y Zorrito al usar 25 comandos. El perfil muestra el emoji y permite consultar el nombre, el método y el requisito de desbloqueo.
- Se sincronizan el manual web, `docs/index.html`, el README y las notas de versión.


## Biblioteca de GIF e interacciones (v0.43.4)

- El canal predeterminado es `1579210470450143403`. Puedes sobrescribirlo con `MOLLY_IMAGE_CHANNEL_ID` si utilizas otro canal.
- En ese canal, envía el nombre de una categoría reconocida (por ejemplo `hug`, `kiss` o `pat`) y después publica los GIF o animaciones MP4/WebM. Molly guardará los archivos en esa categoría y evitará duplicados.
- Activa `Message Content Intent` en Discord Developer Portal → Bot → Privileged Gateway Intents. Molly necesita leer el texto para identificar las categorías.
- Al iniciar, Molly revisa el historial del canal para recuperar medios antiguos publicados siguiendo el formato categoría → GIF.
- Cada interacción y cada respuesta con GIF contabilizan los GIF enviados y recibidos en los perfiles.
- Consulta las estadísticas con `/interactions` o `m;view interactions`. La lista muestra usos enviados, recibidos y GIF disponibles por interacción.
- Para recuperar el historial, Molly necesita acceso al canal y permiso para ver el historial de mensajes.


### 0.43.20 · Embeds independientes por evento

Los eventos de bienvenida pública, bienvenida privada, despedida y boost cuentan con un creador de embeds propio. Cada diseño se guarda directamente en la configuración de su evento, sin crear plantillas en la biblioteca general. Los envíos automáticos y las pruebas de comunidad usan el embed correspondiente. El creador general de embeds sigue disponible por separado.


### 0.43.20 · Comandos de prueba de comunidad

Se consolidan al final del catálogo las definiciones de `/community test` y `/community-test`, evitando que otro módulo reemplace el subcomando de prueba. Ambos permiten probar bienvenida, despedida, boost, bienvenida privada y registros.
