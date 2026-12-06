# Molly

**Versión actual: 0.40.26**

Molly es un bot de Discord acompañado por un sitio web y un dashboard de administración. Incluye herramientas comunitarias, moderación manual y automática, protección anti-raid, interacciones sociales con GIF locales, bodas, economía, perfiles, formularios, tickets y un directorio de servidores.

## Sitio oficial

- **Manual web y documentación completa:** https://mitty-stoz.onrender.com/help
- **Dashboard:** https://mitty-stoz.onrender.com/dashboard
- **Directorio de servidores:** https://mitty-stoz.onrender.com/servers
- **Sitio principal:** https://mitty-stoz.onrender.com/
- **Repositorio:** https://github.com/michuucrac-max/molly

La documentación, las novedades y el historial de versiones se publican exclusivamente en la web. Molly ya no crea ni actualiza publicaciones de documentación o novedades en canales de Discord.

## Primeros pasos

1. Invita Molly al servidor con los permisos necesarios.
2. Inicia sesión en el dashboard con Discord.
3. Selecciona un servidor que puedas administrar y donde Molly esté instalada.
4. Configura cada módulo por separado.
5. Revisa los permisos y prueba las funciones antes de activarlas para toda la comunidad.
6. Consulta el manual web para ver los comandos y sus opciones actualizadas.

## Comandos principales

- `/dashboard`: configuración central del servidor.
- `/mod`: advertencias, sanciones, expedientes y canal de registros.
- `/automod`: filtros, límites, excepciones y protección anti-raid.
- `/interact`: interacciones sociales con GIF de la biblioteca local.
- `/interactions`: estadísticas de interacciones enviadas y recibidas.
- `/wedding`: propuestas, aceptación, rechazo y estado de boda.
- `/upload-file`: subir imágenes, GIF, vídeos, documentos y otros archivos adjuntos.
- `/prefix`: consultar o cambiar el prefijo de texto.

El prefijo predeterminado de los comandos de texto es `m;`. Las opciones vigentes aparecen en el cliente de Discord y en el manual web.

## Moderación y protección

AutoMod se configura por servidor y comienza desactivado. Puede detectar invitaciones, enlaces no permitidos, menciones masivas, exceso de mayúsculas, palabras bloqueadas y spam/flood. Sus umbrales y excepciones se pueden ajustar.

La protección anti-raid detecta ráfagas de entradas. Puede registrar alertas o aplicar timeout a cuentas recientes durante una ráfaga, según la configuración del servidor. Las acciones automáticas se guardan como expedientes y se envían al canal configurado con `/mod modlog`. AutoMod, anti-raid y el canal de registros también se administran desde **Dashboard → Seguridad → AutoMod y anti-raid**. La configuración se comparte con los comandos de Discord.

- Dashboard de moderación: https://mitty-stoz.onrender.com/dashboard
- Manual de seguridad: https://mitty-stoz.onrender.com/help#seguridad

## Interacciones y biblioteca de GIF

Las acciones sociales usan el archivo local `interaction-links.json`. Cada acción contiene un arreglo `links` con enlaces HTTPS directos a GIF; Molly selecciona uno aleatoriamente. No se consulta una API externa. Añade varias direcciones por acción para ampliar la variedad.

Las estadísticas registran interacciones enviadas y recibidas. El botón **Corresponder** permite responder voluntariamente. El sistema de bodas usa propuestas que solo puede responder la persona destinataria.

## Desarrollo y seguridad

- Mantén el manual web y `release-notes.json` sincronizados con los cambios del código.
- Antes de activar filtros estrictos, configura excepciones y prueba los umbrales.
- No compartas tokens, credenciales, cookies ni claves de entorno en reportes o canales públicos.
- No publiques enlaces a archivos privados en la biblioteca de GIF o en canales públicos.

## Versión 0.40.26

- Centro de moderación web con AutoMod, anti-raid, excepciones y canal de registros.
- Configuración compartida entre el dashboard y los comandos de Discord.
- Vista de expedientes recientes y validación de canales/roles.

## Versión 0.40.23

- Protección anti-raid configurable por servidor.
- Registro de acciones automáticas de AutoMod y anti-raid en los expedientes de moderación.
- Documentación y novedades únicamente en el sitio web.
- Retirada de la publicación de documentación/novedades en Discord y de los comandos de suscripción antiguos.
- README y manual web actualizados.


## Paneles interactivos y bump público · 0.40.26

- /automod panel abre un panel con botones para activar o pausar AutoMod, invitaciones, enlaces, menciones, mayúsculas, spam y anti-raid; el botón de límites abre un formulario.
- m;automod abre el mismo panel desde el prefijo.
- Cuando el bot de bump confirma un bump real, Molly publica un anuncio público en ese canal. Las respuestas de /bump ya no son efímeras.
- Interacciones: /interact y m;interact <acción> @usuario. Estadísticas: /interactions y m;interactions.
- Los GIF se leen de interaction-links.json; los enlaces siguen pendientes de incorporar y verificar.


## Panel interactivo de moderación · 0.40.26

- /mod panel y m;mod abren el panel de registros; selecciona el canal con el menú de Discord y actualiza el panel con el botón.
- /automod panel y m;automod permiten activar y pausar filtros con botones y ajustar límites mediante formulario.
- Ambos paneles verifican permisos de administración y vinculan sus controles al servidor y a quien abrió el panel.
