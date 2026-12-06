# Molly

**Versión actual: 0.40.29**

Molly es un bot de Discord con herramientas de comunidad, moderación, AutoMod, tickets, perfiles, economía, interacciones sociales con GIF y un sitio web de administración.

## Enlaces

- Manual: https://mitty-stoz.onrender.com/help
- Dashboard web: https://mitty-stoz.onrender.com/dashboard
- Directorio: https://mitty-stoz.onrender.com/servers
- Sitio: https://mitty-stoz.onrender.com/
- Repositorio: https://github.com/michuucrac-max/molly

## Administración en Discord

El punto de entrada para configurar el servidor es **`/dashboard`**. Abre un panel privado con categorías, selectores, botones y formularios. Los controles disponibles incluyen comunidad, XP y rangos, seguridad, AutoMod, verificación, tickets, economía, herramientas, autorreacciones, embeds, alianzas, postulaciones e invitaciones.

En Seguridad y moderación hay accesos privados a AutoMod y al panel completo de moderación. En Herramientas puedes abrir el creador de embeds, Contadores y Juego de conteo. Las acciones de administración se responden de forma privada; los anuncios que deben ver los miembros se publican en sus canales configurados.

Los antiguos comandos administrativos **`/mod`**, **`/counter`** y **`/counting`** fueron retirados del registro: sus funciones se administran desde los botones del `/dashboard`.

## Comandos de usuario

- `/help` o `m;help`: guía interactiva.
- `/profile` o `m;profile`: consultar perfiles.
- `/leaderboard` o `m;top`: clasificación de XP.
- `/ping`: latencia.
- `/invite`: enlace de invitación.
- `/upload-file` o `m;fileurl`: subir archivos adjuntos y obtener su enlace.
- `/bump` o `m;bump`: destacar el servidor en Molly Servers.
- `m;afk`, `m;back`, `m;rank`, `m;daily`, `m;tip`: funciones personales.
- Economía por prefijo: `m;balance`, `m;inventory`, `m;work`, `m;mine`, `m;fish`, `m;gather`, `m;shop`, `m;buy`, `m;sell`, `m;openbox`, `m;wordgame`, `m;adventure`, `m;coin-daily`, `m;market` y `m;coin-leaderboard`.

La guía `m;help` enumera los comandos de prefijo, alias y ejemplos.

## Interacciones sociales y biblioteca de GIF

Las acciones sociales se ejecutan con comandos directos de prefijo. La biblioteca no limita la cantidad de GIF por acción: puedes seguir acumulándolos en mensajes separados. Molly selecciona uno al azar al enviar la interacción. Se añadieron acciones como boop, comfort, celebrate, salute, welcome, thank, spin, carry, feed, shrug, facepalm y stare. También se reconoce el alias `m;wabe` como `wave`. Ejemplos:

- `m;hug @usuario`
- `m;pat @usuario`
- `m;kiss @usuario`
- `m;cuddle @usuario`
- `m;highfive @usuario`
- `m;wave @usuario`
- `m;dance @usuario`
- `m;love @usuario`

También están disponibles `m;interact acción @usuario` y `m;interactions [@usuario]` para estadísticas.

### Añadir GIF desde Discord

La biblioteca se alimenta desde el canal dedicado **1579210470450143403**:

1. Publica solo el nombre de la acción, por ejemplo `pat pat`, `hug` o `cuddle`.
2. Molly selecciona esa acción para el canal y te confirma que está lista.
3. Publica los GIF en mensajes siguientes, como archivos adjuntos, enlaces directos o GIF insertados.
4. Todos se añaden a la acción seleccionada hasta que publiques otro nombre de acción.
5. Puedes repetir el proceso para acumular más GIF; Molly evita registrar enlaces duplicados.

Se aceptan adjuntos GIF de Discord y enlaces directos HTTPS terminados en `.gif`. No hay un límite de tres GIF: se pueden añadir tantos como quieras en mensajes sucesivos. Los enlaces se guardan en `interaction-links.json` y en el almacenamiento persistente cuando la base de datos está disponible. No se utiliza una API externa para seleccionar GIF.

## Seguridad

AutoMod y anti-raid se configuran por servidor. Antes de activar reglas estrictas, revisa los umbrales y las excepciones. Las acciones automáticas se registran en expedientes de moderación. Comprueba que Molly tenga permisos suficientes y que su rol esté por encima de los roles que deba gestionar.

## Desarrollo

- Mantén `public/help.html`, `release-notes.json` y este README sincronizados.
- No publiques tokens, credenciales, cookies ni claves de entorno.
- No añadas archivos privados a la biblioteca de GIF.
- Verifica los permisos y la jerarquía de roles antes de habilitar sanciones automáticas.

## Versión 0.40.28

- El panel privado de moderación, accesible desde `/dashboard`, incorpora botones y formularios para advertir, aplicar o retirar timeout, expulsar, banear, consultar/limpiar advertencias y limpiar mensajes.
- Se conservan las comprobaciones de permisos, jerarquía de roles y registro de expedientes.
- La biblioteca social admite una cantidad ilimitada de GIF por acción y amplía el catálogo de interacciones.
- Se centralizan más opciones administrativas en el panel privado `/dashboard`.
- Se agregan accesos directos desde Seguridad a los paneles privados de AutoMod y moderación.
- Se agrega el acceso al creador de embeds desde Herramientas.
- Se registran GIF desde el canal 1579210470450143403 mediante el nombre de acción y adjuntos.
- Se añaden comandos sociales directos como `m;hug`, `m;pat` y `m;kiss`.
- Se actualiza `m;help` con la guía de comandos de prefijo.

## Versión 0.40.28 y anteriores

La versión 0.40.28 introdujo la biblioteca social sin límite fijo de GIF por acción y los comandos sociales directos. Consulta el manual web para el detalle de cambios anteriores.

## Versiones anteriores

Consulta las notas de versión en el manual web.
