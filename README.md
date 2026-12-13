# Molly

**Versión actual: 0.43.32**

Molly es un bot de Discord con herramientas de comunidad, seguridad y moderación, roles, perfiles, Social, economía, tickets y un dashboard web. Su interfaz y sus comandos publicados están en español. La configuración se organiza en un único dashboard y accesos directos mediante `/set`.

## Administración en Discord

### Dashboard completo

`dashboard web` abre el dashboard privado con todas las categorías, selectores, botones y formularios. Las opciones guardan la configuración por servidor y comprueban permisos y jerarquía antes de realizar cambios.

### Accesos directos de configuración

`/set` abre una sección concreta del mismo dashboard. No crea una configuración paralela ni sustituye los menús existentes.

**Comunidad:** `comando independiente bienvenida`, `comando independiente despedida`, `comando independiente bienvenida-privada`, `comando independiente boost`, `comando independiente registros`, `comando independiente sorteo`.

**Roles:** `comando independiente roles`, `comando independiente reacciones`, `comando independiente actividad`, `comando independiente etiquetas`, `comando independiente autorroles`.

**Seguridad:** `comando independiente seguridad`, `comando independiente captcha`, `comando independiente honeypot`, `comando independiente automod`, `comando independiente moderacion`.

**Otras secciones:** `comando independiente niveles`, `comando independiente herramientas`, `comando independiente tickets`, `comando independiente servidor`, `comando independiente economia`, `comando independiente reactivacion` y `comando independiente recordatorio-bump`.

Los antiguos comandos que solo abrían una categoría independiente se retiraron. El comando `dashboard web` sigue disponible y conserva el dashboard completo.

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

`comando independiente seguridad` abre los módulos de protección. Usa `comando independiente captcha`, `comando independiente honeypot` y `comando independiente automod` para entrar directamente en cada uno. `comando independiente moderacion` abre el Centro de seguridad y moderación.

El centro privado reúne tres vistas: **Acciones manuales**, **Protección automática** y **Registros y expedientes**. Incluye filtros de invitaciones, enlaces, menciones, mayúsculas y spam, controles anti-raid, alertas y expedientes. La opción **No proteger al staff** puede activarse o desactivarse por servidor. Discord sigue aplicando sus límites de jerarquía: un bot no puede sancionar miembros que estén por encima de su rol.

El comando `/moderacion` ofrece las acciones de moderación. Los comandos administrativos se ejecutan dentro de servidores y comprueban los permisos necesarios.

## Comunidad, herramientas y soporte

La categoría Comunidad y sus accesos de `/set` configuran bienvenida pública y privada, despedidas, boosts, registros, formularios, invitaciones y sorteos. `/probar-comunidad` permite enviar una prueba de un evento.

En Herramientas, `comando independiente herramientas` abre el acceso al creador de embeds, contadores, juego de conteo y autorreacciones. Los comandos disponibles incluyen `/crear-embed`, `/autorreaccion`, `/contador`, `/conteo` y `/voz`.

Los tickets se configuran desde `comando independiente tickets` o desde **dashboard web → Tickets**. Los formularios e invitaciones se administran con `/postulaciones` e `/invitaciones`.

## Comandos de usuario y Social

Los comandos de consulta y perfil incluyen `/ayuda`, `/perfil`, `/personalizar-perfil`, `/clasificacion`, `/latencia`, `/invitar`, `/variables` y `/subir-archivo`.

Las acciones sociales utilizan el prefijo del servidor, normalmente `m;`. Para dirigir una interacción a otra persona, responde a uno de sus mensajes con el comando; Molly toma al autor del mensaje citado como destinatario y publica el GIF como respuesta. Algunos ejemplos son `m;abrazar`, `m;besar`, `m;acariciar`, `m;acurrucar`, `m;saludar`, `m;chocar-cinco`, `m;consolar` y `m;celebrar`. Las acciones personales `m;llorar`, `m;dormir`, `m;alegrarse` y `m;confundirse` no requieren responder a otra persona.

La biblioteca de GIF utiliza el canal `1579210470450143403` por defecto. Se puede cambiar mediante `MOLLY_IMAGE_CHANNEL_ID`. Para que Molly detecte las categorías en el canal, necesita acceso y permiso para leer el historial y el contenido de mensajes.

## Economía

La economía personal mantiene saldo e inventario globales por usuario. Los comandos de prefijo incluyen `m;saldo`, `m;inventario`, `m;trabajo listar`, `m;trabajo solicitar PUESTO`, `m;trabajo turno`, `m;trabajo renunciar`, `m;minar`, `m;pescar`, `m;recolectar`, `m;tiro-arco`, `m;tienda`, `m;comprar`, `m;vender`, `m;abrir-caja`, `m;mejorar`, `m;potenciadores` y `m;mercado`.

La experiencia y los niveles son independientes por servidor y usuario. Los ajustes de economía del servidor y el mercado se abren con `comando independiente economia`.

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

No publiques tokens, credenciales, cookies ni claves de entorno. Concede a Molly solo los permisos requeridos por los módulos habilitados y comprueba la jerarquía de roles antes de activar funciones automáticas.

Para validar los archivos JavaScript, ejecuta `node --check` sobre los archivos del proyecto. GitHub Actions también valida la sintaxis de JavaScript, los scripts públicos y los scripts integrados en las páginas HTML.

