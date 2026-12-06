# Molly — Manual oficial para Discord

**Versión de la guía: 0.40.22**  
**Manual web interactivo:** https://mitty-stoz.onrender.com/help  
**Dashboard:** https://mitty-stoz.onrender.com/dashboard  
**Sitio:** https://mitty-stoz.onrender.com/  
**Repositorio:** https://github.com/michuucrac-max/molly

Este documento está organizado para los canales de documentación de Discord. Puedes publicarlo en varios mensajes, siguiendo sus secciones. La guía web contiene explicaciones ampliadas, tablas, recorrido del dashboard y ejemplos interactivos que funcionan en el navegador.

---

## 0. Inicio de sesión e incorporación a la comunidad (0.40.21)

El acceso web usa Discord OAuth2. Al iniciar sesión, Discord solicita los permisos `identify`, `guilds` y `guilds.join`. El usuario debe autorizar expresamente la solicitud; Molly no añade cuentas sin consentimiento.

Después de la autorización, Molly intenta incorporar al usuario al servidor oficial `1578155596480249927`. Si ya es miembro, no realiza una segunda incorporación. Si la API rechaza la operación o el bot no puede acceder al servidor, el inicio de sesión continúa y la persona puede entrar mediante la invitación pública.

**Requisitos de configuración:**
- En Discord Developer Portal, registrar la URL de callback configurada en `DISCORD_REDIRECT_URI`.
- Configurar `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_REDIRECT_URI` y `WEB_SESSION_SECRET` (mínimo 32 caracteres) en el entorno de despliegue.
- Mantener el bot dentro del servidor oficial y concederle los permisos que Discord exige para añadir miembros.
- No compartir el secreto OAuth ni tokens de usuario.

El servidor de destino se puede cambiar mediante `MOLLY_HOME_GUILD_ID`; si no se define, se utiliza el servidor oficial indicado arriba.

---

## 1. Introducción y primeros pasos

Molly combina comandos Slash, comandos de texto con prefijo, interacciones con botones y menús, automatizaciones por eventos y un dashboard web.

Para empezar:

1. Invita Molly al servidor con los permisos que necesiten los módulos que vas a utilizar.
2. Comprueba que Molly aparece conectada.
3. Abre el dashboard e inicia sesión con Discord.
4. Selecciona un servidor que puedas administrar y donde Molly esté instalada.
5. Configura un módulo cada vez.
6. Guarda los cambios y utiliza la prueba disponible.
7. Comprueba el mensaje en el canal o DM esperado.

**Importante:** Discord muestra las opciones vigentes cuando escribes `/`. Si un campo no aparece en el selector, no lo inventes. Comprueba que el comando esté sincronizado y que estés usando la versión actual.

## 2. Comandos generales

| Comando | Función y uso |
|---|---|
| `/help` | Muestra ayuda general. |
| `/dashboard` | Abre el panel de administración. Requiere Administrar servidor. |
| `/ping` | Comprueba la latencia de Molly. |
| `/invite [permisos]` | Obtiene el enlace de invitación. Permite elegir permisos recomendados o administrador. |
| `/profile [usuario]` | Consulta tu perfil o el de otro usuario. |
| `/leaderboard` | Muestra la clasificación de experiencia del servidor. |
| `/placeholders` | Consulta variables disponibles para mensajes compatibles. |
| `/upload-file archivo` | Sube imágenes, GIF, vídeos, documentos y otros archivos adjuntos. Límite de 20 MB, sujeto al límite de Discord. Devuelve un enlace público. |
| `/bump-reminder` | Consulta cuándo corresponde el siguiente recordatorio de bump. |
| `/servers register` | Publica el servidor en Molly Servers. Requiere Administrar servidor. |
| `/servers edit` | Abre el editor de la ficha pública del servidor en el dashboard. |
| `/bump` | Destaca el servidor en Molly Servers. |
| `/security` | Consulta el estado de seguridad del servidor. |

### Cambios de nombres y comandos agrupados en 0.40.0

| Nombre anterior | Nombre actual | Uso |
|---|---|---|
| `/recordatorio` | `/bump-reminder` | Consultar el próximo recordatorio de bump. |
| `/imageurl` | `/upload-file` | Guardar cualquier archivo adjunto y recibir su enlace público. |
| `/tagrole` | `/tag-role` | Configurar el rol automático por etiqueta. |
| `/community set` | `/community setup` | Configurar canales y mensajes de comunidad. |
| `/community-test` | `/community test` | Probar eventos desde el grupo Comunidad. |
| `/community-setup` | `/social-config` | Abrir herramientas sociales avanzadas. |
| `/serverstatus` | `/server-info` | Consultar información del servidor. |
| `/bag` | `/inventory` | Consultar los objetos de tu bolsa. |
| `/crime` | `/adventure` | Iniciar una aventura narrativa ficticia. |
| `/daily` | `/coin-daily` | Reclamar monedas diarias. |
| `/economy-top` | `/coin-leaderboard` | Ver la clasificación de monedas. |

La ficha de Molly Servers se publica con `/servers register` y se edita desde Dashboard → Servidor → Ficha de Molly Servers (o con `/servers edit`, si está disponible en tu instalación). El editor conserva solo los datos necesarios para el directorio: descripción, invitación de Discord, sitio web, banner, etiquetas, categoría e idioma. Al seleccionar una comunidad en `/servers`, se abre una ventana emergente con la información de ese mismo servidor y sus enlaces; ya no se utiliza una página independiente ni opciones para personalizar el fondo, los colores o la distribución de una página. El banner admite imágenes, GIF y vídeos compatibles mediante enlaces HTTPS directos. El recordatorio de bump admite configurar el ID del bot que confirma el bump desde Dashboard → Servidor → Recordatorio; no depende de un bot específico.

La configuración de bienvenida se centraliza en el dashboard; el comando antiguo `/configurar bienvenida` deja de aparecer. Para el estado de seguridad usa `/security`; `/security-config configure` modifica Honeypot y anti-spam.

**Ejemplos de uso:**

```text
/community setup bienvenida:#bienvenida despedida:#salidas
/community test evento:welcome
/bump-reminder
/upload-file archivo:[adjunta un archivo]
/social-config
/inventory
/adventure actividad:prank
/coin-daily
/coin-leaderboard
/server-info
/tag-role set rol:@Miembros
/security-config configure anti_spam:true max_mensajes:6 timeout_minutos:10
```

La documentación de este canal se actualiza automáticamente con embeds cuando Molly inicia una versión nueva. No hace falta ejecutar un comando de publicación.

## 3. Configuración de comunidad

- `/dashboard → Comunidad → Bienvenida`: abre el panel de bienvenida.
- `/community setup`: alternativa para configurar canales y mensajes de bienvenida, despedida, boosts y registros.
- `/community thoughts`: programa consejos aleatorios. Requiere canal, intervalo de 30 a 10080 minutos y activación.
- `/community status`: consulta la configuración de comunidad.
- `/community test evento`: envía una muestra de `welcome`, `welcomeDm`, `goodbye`, `boost` o `logs`.
- `/prefix [nuevo]`: consulta o cambia el prefijo. Admite entre 1 y 5 caracteres, sin espacios ni menciones. Usa `reset` para volver a `m;`.

### Eventos disponibles desde el dashboard

**Bienvenida pública:** canal de texto, mensaje, rol opcional, título y descripción de embed, color, imagen y plantilla guardada.

**Bienvenida privada:** envía un DM al miembro que entra. El usuario debe permitir mensajes directos del servidor. Molly no puede saltarse la configuración de privacidad de Discord.

**Ambas:** intenta enviar la bienvenida pública y el DM.

**Despedida:** publica un mensaje cuando alguien abandona el servidor.

**Boost:** envía un agradecimiento cuando una persona mejora el servidor.

**Registros:** permite centralizar eventos en un canal privado.

**Pruebas:** envían una muestra para revisar formato, permisos y canal. No simulan por completo un evento real ni fuerzan la entrega de mensajes directos.

### Bump y Chat Revival

El recordatorio de bump puede activarse y configurarse desde el dashboard: intervalo de 15 a 10080 minutos y mensaje personalizado.

Chat Revival permite activar el aviso, elegir canal, rol, mensaje y minutos de inactividad (10 a 10080). Evita configurar mensajes demasiado frecuentes o menciones innecesarias.

## 4. Seguridad y moderación

- `/verification setup`: configura el canal CAPTCHA, el rol de verificación, un rol temporal que Molly asigna inmediatamente al entrar, un rol final que se entrega al vencer el temporal, un rol opcional que se retira al completar el CAPTCHA y una duración de 1 a 43200 minutos contados desde la entrada. Si el tiempo vence antes del CAPTCHA, Molly espera a que la persona se verifique antes de retirar el temporal y entregar el rol final.
- `/verification disable`: desactiva la verificación.
- `/verification status`: consulta su configuración.
- `/security-config set`: configura canal trampa, acción de honeypot (banear o eliminar), días de historial (0–7), anti-spam, máximo de mensajes (3–20 por ventana de 6 segundos) y timeout (1–1440 minutos).
- `/security`: consulta seguridad.
- `/automod configurar`: activa/desactiva AutoMod y ajusta spam, enlaces, invitaciones, mayúsculas, menciones, palabras bloqueadas separadas por comas y timeout (1–1440 minutos).
- `/automod estado`: consulta AutoMod.
- `/autoreact add palabra emoji`: añade una autorreacción.
- `/autoreact remove palabra`: elimina una regla.
- `/autoreact list`: muestra las reglas.
- `/tag-role set rol`: configura el rol automático por etiqueta.
- `/tag-role disable`: desactiva esa asignación.

### Centro de moderación `/mod`

- `/mod warn usuario motivo`: registra una advertencia y crea un caso.
- `/mod warnings usuario`: consulta las últimas advertencias registradas.
- `/mod clear-warnings usuario [motivo]`: limpia las advertencias del miembro.
- `/mod timeout usuario minutos [motivo]` y `/mod untimeout usuario [motivo]`: aplica o retira un timeout (1–40320 minutos).
- `/mod kick usuario motivo`, `/mod ban usuario motivo [dias]` y `/mod unban usuario_id [motivo]`: administra expulsiones y baneos; el borrado de mensajes del baneo es opcional (0–7 días).
- `/mod purge cantidad [usuario]`: elimina hasta 1000 mensajes recientes, opcionalmente filtrados por autor (recorre hasta 1000 mensajes para aplicar el filtro).
- `/mod slowmode segundos [canal]`: establece de 0 a 21600 segundos de modo lento.
- `/mod lock [canal] [motivo]` y `/mod unlock [canal]`: bloquea o restaura el permiso de escribir de @everyone.
- `/mod nick usuario apodo` y `/mod reset-nick usuario`: cambia o quita el apodo.
- `/mod role-add usuario rol` y `/mod role-remove usuario rol`: asigna o retira roles respetando la jerarquía.
- `/mod modlog canal`: define el canal de registros para las acciones realizadas mediante `/mod`.
- `/mod case numero`: consulta el expediente de una acción registrada.
 
Las advertencias y los expedientes de `/mod` se guardan por servidor. Cada subcomando comprueba el permiso correspondiente y las acciones sobre miembros verifican la jerarquía del moderador y de Molly. Los registros del canal modlog incluyen motivo, actor, objetivo y número de caso. Las acciones no sustituyen la revisión humana: comprueba siempre el usuario, el canal y el motivo antes de confirmar.

AutoMod no reemplaza al equipo de moderación. Ajusta una regla a la vez, revisa falsos positivos y limita el acceso a la configuración de seguridad.

## 5. XP, rangos y recompensas

- `m;rank [@usuario]`: consulta nivel y XP.
- `m;top` o `m;leaderboard`: clasificación.
- `m;daily`: recompensa diaria de XP.
- `/rankup set`: configura canal y mensaje de subida de nivel; permite título y descripción de embed opcionales.
- `/rankup disable`: desactiva anuncios.
- `/rankup reward-add nivel rol`: asigna una recompensa de rol a un nivel (1–10000).
- `/rankup reward-remove nivel`: elimina la recompensa.
- `/rankup multiplier valor duracion_minutos`: activa multiplicador x1–x10 durante 1–10080 minutos.
- `/rankup multiplier-off`: vuelve a x1.
- `/rankup recover canal`: importa niveles anunciados por un bot anterior desde el canal elegido.

## 6. Herramientas del servidor

- `/counter crear`: crea un canal contador nuevo. Elige el tipo de canal (texto, voz o foro si el servidor tiene Comunidad), el dato que se contará, la etiqueta y, opcionalmente, la categoría donde se creará. Si no eliges categoría, se crea fuera de una categoría. Los miembros pueden ver el canal, pero no acceder a su contenido ni publicar.
- `/counter etiqueta canal_id etiqueta`: cambia la etiqueta del contador.
- `/counter listar`: muestra contadores.
- `/counter eliminar canal_id`: elimina un contador.
- `/counting configurar canal [inicio]`: configura un canal de texto y un primer número opcional (1–1.000.000).
- `/counting estado`: muestra el conteo actual.
- `/server-info`: consulta el estado del servidor.

## 7. Tickets y formularios

**Tickets:** `/tickets` abre el editor privado. Configura canal del panel, categoría donde se crearán los tickets, canal de registros, roles de soporte, formato del nombre, apariencia del panel, mensaje dentro del ticket y tipos de solicitud.

Tipos iniciales: alianzas, afiliaciones, reportes, otro, pedir rol y reclamar recompensa.

Flujo: el miembro abre el panel, selecciona un tipo, Molly crea un canal privado, el equipo atiende la solicitud y después la cierra. Revisa los permisos de categoría y mantén privado el canal de registros.

**Postulaciones:**
- `/apply editar`: abre el editor.
- `/apply publicar`: publica o actualiza el panel.
- `/apply revisar`: revisa solicitudes pendientes.

**Formularios web:** el creador permite título, descripción, modalidad de respuesta, canal de avisos y preguntas. Guarda, publica y prueba desde una cuenta normal.

## 8. Embeds y botones

- `/embed create`: abre el creador visual.
- `/embed edit mensaje titulo descripcion`: edita un embed publicado por Molly.
- `/embed delete mensaje`: elimina un embed publicado por Molly.

El dashboard permite guardar hasta 50 plantillas con nombre, título (hasta 256 caracteres), descripción (hasta 4096), color hexadecimal, imagen HTTPS, thumbnail HTTPS y footer.

Cada embed admite hasta cinco botones:
- **Canal:** abre un canal del servidor.
- **URL:** abre un enlace HTTPS.
- **Embed privado:** muestra una plantilla guardada.
- **Varios embeds privados:** muestra varias plantillas.
- **Mensaje:** devuelve un texto.
- **DM:** intenta enviar un mensaje privado; el usuario debe permitir DMs.

Guardar una plantilla no la publica. Después de guardar, selecciona un canal y usa la acción Enviar.

## 9. Economía

| Comando | Función |
|---|---|
| `/economy` | Guía de economía. |
| `/balance` | Consulta monedas. |
| `/inventory` | Abre inventario. |
| `/wordgame` | Desafío de palabras. |
| `/work [puesto]` | Trabajo interactivo: Maid, Herrero, Panadero, Jardinero o Mensajero. |
| `/mine` | Minería; requiere pico. |
| `/fish` | Pesca; requiere caña. |
| `/gather` | Recolección; requiere bolsa. |
| `/shop` | Visita la tienda. |
| `/buy objeto` | Compra un objeto de la tienda. |
| `/sell` | Selecciona objetos para vender. |
| `/adventure actividad` | Aventura ficticia: Travesura, Paquete misterioso, Acertijo de la bóveda o Misterio del museo. |
| `/coin-daily` | Recompensa diaria de monedas. |
| `/coin-leaderboard` | Clasificación de monedas. |

Herramientas iniciales: pico gastado (180 monedas), caña de sauce (220) y bolsa de explorador (140).

Cooldowns predeterminados: trabajo 15 minutos; minería, pesca y recolección 10 minutos; aventura 30 minutos; recompensa diaria 24 horas. Los valores son los predeterminados del código y pueden cambiar en versiones futuras.


## 10. Perfiles y funciones sociales

- `/profile-customize`: personaliza tu perfil público.
- `/molly-customize`: personaliza el perfil de Molly en el servidor.
- `/social-config`: configura mensajes anónimos, respuestas, museo y roles persistentes.
- `/anonimo mensaje`: publica un mensaje anónimo en el canal configurado (máximo 1800 caracteres).
- `/sugerencia idea`: envía una sugerencia al equipo de Molly (máximo 1800 caracteres).

## 11. Alianzas, roles por reacción y sorteos

**Alianzas:** `/alliance add nombre invitacion [descripcion] [rol]` registra una alianza con enlace HTTPS; `remove nombre` la elimina; `list` muestra las registradas; `announce nombre canal` publica el anuncio.

**Roles por interacción:** `/interactionrole add canal mensaje emoji rol` vincula una reacción con un rol; `remove mensaje emoji` elimina la regla; `list` muestra reglas.

**Sorteos:** existe un solo sistema de sorteos: el comando `/giveaway` con dos acciones. `start` publica el sorteo y `end` finaliza uno activo; el creador antiguo del dashboard fue retirado. Ejemplos: `/giveaway start canal:#sorteos premio:Premio duracion_minutos:1440 ganadores:1` y `/giveaway end mensaje_id:123456789012345678`.

## 12. Voz

- `/voice join`: Molly entra al canal de voz donde estás. Debes estar conectado primero.
- `/voice leave`: Molly sale del canal de voz.

## 13. Comandos con prefijo

Prefijo predeterminado: `m;`. Se cambia con `/prefix`.

- Ayuda: `m;help`, `m;ayuda`.
- AFK: `m;afk [motivo]`.
- Volver: `m;back`, `m;volver`.
- Rango: `m;rank`, `m;nivel`, `m;xp`.
- Clasificación: `m;top`, `m;leaderboard`.
- XP diario: `m;daily`, `m;diario`.
- Consejo: `m;tip`, `m;thought`, `m;consejo`.
- Placeholders: `m;placeholders`, `m;variables`.
- Perfil: `m;profile`, `m;perfil`.
- Archivos: `m;fileurl`, `m;upload`, `m;uploadfile`; se mantienen los alias `m;imageurl`, `m;imagen` y `m;img`.

Economía con prefijo: `balance/bal`, `inventory/inv/inventory`, `wordgame/word`, `work`, `mine/minar`, `fish/pescar`, `gather/recolectar`, `shop/tienda`, `buy/comprar`, `sell/vender`, `adventure/aventura`, `coin-daily`, `economy/economia`, `coin-leaderboard`.

Ejemplos:
```
m;balance
m;shop
m;buy rusty_pickaxe
m;work baker
m;mine
m;rank
m;top
```

## 14. Placeholders

**Generales:** `{server}`, `{serverName}`, `{serverId}`, `{serverIcon}`, `{memberCount}`, `{channel}`, `{channelId}`, `{date}`, `{time}`, `{year}`, `{month}`, `{timestamp}`.

**Miembro:** `{member}`, `{user}`, `{username}`, `{globalName}`, `{displayName}`, `{userId}`, `{avatar}`, `{accountCreated}`, `{accountAgeDays}`, `{joinedAt}`, `{serverJoinAgeDays}`.

**Contextuales:** `{serverCreatedAt}`, `{serverAgeDays}`, `{role}`, `@(rol)`, `{author}`, `{target}`, `{targetName}`, `{alliance}`, `{allianceLink}`, `{level}`, `{xp}`, `{nextLevel}`, `{ticketNumber}`, `{ticketType}`, `{ticketDescription}`.

Ejemplo de bienvenida:
```
¡Hola {member}! Bienvenido/a a {server}.
Ya somos {memberCount} miembros.
```

No todas las variables están disponibles en todos los eventos. Si una variable queda escrita literalmente, revisa las llaves, la ortografía y la compatibilidad del módulo.

## 15. Permisos e intents

- Mensajes: Ver canal, Leer historial y Enviar mensajes.
- Embeds: Insertar enlaces.
- Archivos: Adjuntar archivos.
- Tickets y contadores: Administrar canales.
- Roles: Administrar roles y tener el rol de Molly por encima del rol objetivo.
- Moderación: permisos específicos de baneo, expulsión o moderación.
- Eventos de miembros: habilita Server Members Intent.
- Comandos de prefijo que leen contenido: habilita Message Content Intent.

Utiliza el principio de privilegio mínimo: no concedas Administrador si los permisos concretos son suficientes.

## 16. Solución de problemas

**No llega la bienvenida:** revisa activación, modalidad, canal, permisos, intents y prueba del dashboard.

**No llega el DM:** el usuario debe permitir mensajes directos del servidor. Molly no puede saltarse su privacidad.

**No aparece un comando:** confirma conexión, espera sincronización de comandos y comprueba el selector Slash.

**Placeholder sin reemplazar:** revisa sintaxis y disponibilidad contextual.

**Rol no asignado:** revisa Administrar roles y jerarquía.

**Contador sin actualizar:** comprueba que el canal sea de voz y que Molly pueda administrar canales.

**No guarda el dashboard:** valida IDs, sesión, permisos y disponibilidad de base de datos.

## 17. Seguridad y buenas prácticas

- Nunca compartas tokens, contraseñas, cookies ni códigos de autenticación.
- Mantén privados los canales de tickets, postulaciones y registros.
- No uses mensajes anónimos para acosar o divulgar datos personales.
- Ajusta AutoMod gradualmente y revisa falsos positivos.
- Solicita en formularios únicamente los datos necesarios.
- Los enlaces de `/upload-file` son públicos: no subas archivos privados.

Para explicaciones detalladas, tablas, ejemplos de configuración y laboratorios interactivos consulta el [manual web completo](https://mitty-stoz.onrender.com/help).


# CATÁLOGO EXTENDIDO DE COMANDOS — REFERENCIA OPERATIVA

Esta sección amplía el resumen anterior. Cada ejemplo indica qué seleccionar en Discord, qué revisar antes de ejecutar y cómo comprobar el resultado. Los nombres entre corchetes describen el tipo de dato esperado; no escribas los corchetes literalmente. Discord muestra los campos reales y sus opciones al abrir el comando.

## A. Comandos generales y navegación

### `/help` — Ayuda inicial
**Para qué sirve:** presenta los recursos de ayuda y orienta sobre el uso de Molly.
**Cómo usarlo:** 1) abre un canal donde Molly pueda responder; 2) escribe `/help`; 3) selecciona el comando de Molly; 4) envía sin argumentos si Discord no muestra campos adicionales.
**Ejemplo:** `/help`.
**Cuándo usarlo:** cuando no sabes qué módulo buscar. Para explicaciones extensas, usa el manual web.
**Comprobación:** debe aparecer una respuesta de ayuda; si no aparece, revisa que Molly esté conectada y que el comando esté sincronizado.

### `/dashboard` — Panel de administración
**Para qué sirve:** abre el panel web de configuración del servidor.
**Requisitos:** permiso Administrar servidor en Discord y autorización de inicio de sesión en la web.
**Pasos:** 1) ejecuta `/dashboard`; 2) abre el enlace; 3) inicia sesión con Discord; 4) elige el servidor correcto; 5) entra en el módulo; 6) modifica la configuración; 7) guarda; 8) vuelve a Discord y ejecuta una prueba si existe.
**Ejemplo:** `/dashboard`.
**Problemas habituales:** si no aparece el servidor, confirma que tu cuenta puede administrarlo y que Molly está instalada. Si el enlace abre una sesión incorrecta, cierra sesión y vuelve a autenticarte.

### `/ping` — Latencia
**Para qué sirve:** comprueba la respuesta de Molly y la latencia de conexión.
**Pasos:** escribe `/ping`, selecciónalo y envíalo. Interpreta el valor como una medición puntual, no como una garantía de disponibilidad futura.
**Ejemplo:** `/ping`.

### `/invite` — Invitación
**Para qué sirve:** genera un enlace para añadir Molly a un servidor.
**Opciones:** `permisos` puede ofrecer `Recomendados` o `Administrador`.
**Pasos:** 1) ejecuta `/invite`; 2) selecciona los permisos recomendados siempre que sean suficientes; 3) abre el enlace; 4) selecciona el servidor donde tienes permiso para añadir aplicaciones; 5) revisa la pantalla de autorización de Discord.
**Ejemplos:** `/invite` o `/invite permisos: Recomendados`.
**Seguridad:** evita conceder Administrador si los permisos específicos bastan.

### `/profile [usuario]` — Perfil de miembro
**Para qué sirve:** consulta el perfil de Molly de la persona indicada o el tuyo si no seleccionas usuario.
**Pasos:** 1) ejecuta `/profile`; 2) opcionalmente selecciona `usuario`; 3) envía; 4) revisa los datos públicos y estadísticas que se muestren.
**Ejemplos:** `/profile` y `/profile usuario: @Alex`.
**Nota:** la información visible depende de los datos disponibles y de la configuración de privacidad del perfil.

### `/profile-customize` — Personalizar perfil
**Para qué sirve:** abre el editor del perfil público personal de Molly.
**Pasos:** 1) ejecuta el comando; 2) completa los campos que muestre el formulario; 3) utiliza enlaces HTTPS para medios admitidos; 4) guarda; 5) vuelve a consultar `/profile`.
**Nota:** el código admite medios GIF y vídeos MP4, WebM o MOV mediante enlaces HTTPS. Usa únicamente archivos que tengas derecho a compartir.

### `/molly-customize` — Perfil de Molly en el servidor
**Para qué sirve:** permite personalizar la presentación local de Molly en ese servidor.
**Pasos:** ejecuta el comando, completa el editor interactivo, previsualiza los cambios y confirma el guardado. La personalización local no debe confundirse con el perfil global de un miembro.

### `/leaderboard` — Clasificación de XP
**Para qué sirve:** muestra la tabla de experiencia del servidor.
**Pasos:** ejecuta `/leaderboard`, consulta posiciones y compara los niveles mostrados. Para ver tu progreso individual utiliza `m;rank` o el comando de perfil.
**Ejemplo:** `/leaderboard`.

### `/placeholders` — Variables de mensajes
**Para qué sirve:** muestra variables que pueden insertarse en mensajes compatibles.
**Pasos:** ejecuta `/placeholders`; elige una variable de la lista; cópiala respetando llaves y mayúsculas/minúsculas; pégala en un mensaje del módulo compatible; ejecuta la prueba.
**Ejemplo:** `¡Hola {member}! Te damos la bienvenida a {server}.`
**Importante:** una variable válida para bienvenida no necesariamente existe en un mensaje de sorteo o ticket.

### `/upload-file archivo` — Subir cualquier archivo
**Para qué sirve:** recibe cualquier archivo adjunto y devuelve un enlace público.
**Pasos:** 1) ejecuta `/upload-file`; 2) adjunta el archivo en `archivo`; 3) comprueba que sea un archivo que puedes compartir y que no contenga información privada; 4) envía; 5) copia el enlace que devuelve Molly.
**Límite documentado:** 20 MB.
**Privacidad:** el enlace es público. No subas documentos privados, capturas con datos personales ni imágenes que no puedas publicar.

### `/security` — Estado de seguridad
**Para qué sirve:** consulta un resumen del estado de seguridad configurado.
**Pasos:** ejecuta `/security`, revisa el resumen y, si falta un módulo, abre el dashboard o los comandos de configuración correspondientes.

### `/server-info` — Estado del servidor
**Para qué sirve:** muestra estadísticas generales del servidor disponibles para Molly.
**Pasos:** ejecuta `/server-info` y revisa la información. Las cifras pueden depender de la caché de Discord y de los permisos de lectura.

## B. Comunidad, bienvenida y automatizaciones

### `/dashboard → Comunidad → Bienvenida`
**Para qué sirve:** abre el panel de configuración de bienvenida.
**Pasos:** 1) ejecuta `/configurar`; 2) selecciona el subcomando `bienvenida`; 3) sigue los controles interactivos; 4) elige canal y modalidad; 5) define el texto o embed; 6) guarda; 7) prueba desde el dashboard.
**Recomendación:** crea primero una bienvenida simple y luego añade imagen, rol y plantilla.

### `/community setup`
**Para qué sirve:** configura canales y mensajes de bienvenida, despedida, boosts y logs.
**Campos principales:** canales `bienvenida`, `despedida`, `boost`, `logs`; textos `mensaje_bienvenida`, `mensaje_despedida`, `mensaje_boost`; títulos y descripciones de embeds; plantillas guardadas.
**Pasos:** 1) ejecuta `/community setup`; 2) selecciona solo los campos que quieres cambiar; 3) elige canales de texto; 4) escribe mensajes cortos y claros; 5) elige una plantilla por nombre exacto cuando corresponda; 6) envía; 7) revisa el estado y ejecuta pruebas.
**Ejemplo:** `/community setup bienvenida: #bienvenidas mensaje_bienvenida: ¡Hola {member}! Bienvenido a {server}.`
**Nota:** deja sin seleccionar los campos que no deseas modificar.

### `/community thoughts`
**Para qué sirve:** programa consejos aleatorios de Molly en un canal.
**Campos:** canal, intervalo en minutos (30–10080) y activar.
**Pasos:** 1) selecciona un canal de texto; 2) elige un intervalo prudente; 3) activa; 4) envía; 5) comprueba que el canal sea adecuado para mensajes automáticos.
**Ejemplo:** `/community thoughts canal: #consejos intervalo_minutos: 240 activar: true`.
**No confundir:** los consejos no cambian el estado o actividad visible del bot.

### `/community status`
Muestra el estado de la configuración de comunidad. Ejecútalo después de cambiar ajustes para comprobar qué canales y mensajes están configurados.

### `/community test evento`
**Para qué sirve:** envía una vista previa de un evento compatible.
**Eventos:** `welcome`, `welcomeDm`, `goodbye`, `boost`, `logs`.
**Pasos:** 1) configura el evento; 2) ejecuta `/community test`; 3) selecciona el evento exacto; 4) envía; 5) revisa el canal o la respuesta de prueba.
**Ejemplo:** `/community test evento: welcome`.
**Límite:** una prueba de DM no puede obligar a Discord a aceptar mensajes privados si el destinatario los tiene bloqueados.

### `/bump-reminder` y `/bump`
`/bump-reminder` consulta cuándo corresponde el siguiente recordatorio. `/bump` destaca el servidor en Molly Servers cuando la función esté disponible.
**Pasos:** ejecuta `/bump` cuando corresponda; espera la confirmación; consulta `/bump-reminder` para revisar el siguiente momento. El recordatorio automático se configura en el dashboard.
**Configuración web:** activa el módulo, comprueba el intervalo (15–10080 minutos), personaliza el texto y guarda.

### Chat Revival
No es un comando independiente: se configura desde el dashboard. Selecciona el canal de avisos, el rol opcional, el mensaje y el intervalo de inactividad (10–10080 minutos). El sistema registra actividad y evita repetir el aviso continuamente sobre el mismo periodo de inactividad. Menciona únicamente un rol destinado a ese propósito y evita intervalos excesivamente cortos.

### `/invites configurar` y `/invites estado`
**Configurar:** selecciona un canal de registro, opcionalmente escribe mensajes de entrada y salida con variables como `{member}`, `{inviter}`, `{inviteCode}` y activa el seguimiento.
**Ejemplo:** `/invites configurar canal: #registros entrada: {member} entró con invitación de {inviter} salida: {member} salió activar: true`.
**Estado:** `/invites estado` muestra estadísticas disponibles.
**Permisos:** Molly necesita Gestionar servidor para consultar invitaciones; si no puede leerlas, el invitador puede aparecer como desconocido.

## C. Seguridad, moderación y automatización

### `/verification setup`
**Para qué sirve:** configura un flujo CAPTCHA para nuevos miembros.
**Campos:** canal público, rol de verificación, rol temporal opcional, rol final opcional y duración del rol temporal (1–43200 minutos).
**Pasos:** 1) crea un canal visible para recién llegados; 2) crea roles de acceso restringido y verificado; 3) ejecuta `/verification setup`; 4) selecciona canal y rol; 5) define roles temporales solo si realmente los necesitas; 6) confirma; 7) revisa la jerarquía de roles; 8) prueba con una cuenta de prueba autorizada.
**Ejemplo:** `/verification setup canal: #verificacion rol: @Verificado`.
**Precaución:** no retires permisos esenciales del equipo de moderación.

### `/verification status` y `/verification disable`
`status` permite comprobar los ajustes guardados. `disable` desactiva el sistema. Antes de desactivarlo, asegúrate de tener otro procedimiento para nuevos miembros.

### `/security-config set`
**Para qué sirve:** configura Honeypot y anti-spam.
**Campos:** canal trampa, acción (ban o delete), días de historial (0–7), anti-spam, máximo de mensajes (3–20 por ventana de 6 segundos) y timeout (1–1440 minutos).
**Pasos:** 1) crea un canal trampa que no se use para conversación; 2) ejecuta `/security-config set`; 3) elige acción; 4) ajusta el anti-spam gradualmente; 5) guarda; 6) revisa el estado y los permisos.
**Ejemplo:** `/security-config set anti_spam: true max_mensajes: 6 timeout_minutos: 10`.
**Advertencia:** una acción de baneo automática es estricta. Revisa cuidadosamente el canal trampa y considera comenzar con eliminación de mensajes.

### `/security`
Consulta el estado de Honeypot y anti-spam. Comprueba que el canal trampa y los permisos están correctos antes de confiar en la automatización.

### `/automod configurar` y `/automod estado`
**Para qué sirve:** controla reglas de spam, enlaces, invitaciones, mayúsculas, menciones y palabras bloqueadas.
**Pasos:** 1) ejecuta `/automod configurar`; 2) activa solo una regla cada vez; 3) define el timeout; 4) añade palabras bloqueadas separadas por comas si corresponde; 5) guarda; 6) observa resultados y falsos positivos; 7) usa `/automod estado` para revisar.
**Ejemplo ilustrativo:** `/automod configurar activar: true spam: true invitaciones: true menciones: true timeout: 10`.
**Buenas prácticas:** documenta qué regla está activa y permite que el equipo revise los casos dudosos.

### `/mod ban` y `/mod unban`
`/mod ban usuario motivo` aplica un baneo a un miembro. `/mod unban usuario_id motivo` retira un baneo usando el ID del usuario.
**Pasos para ban:** 1) confirma la identidad del miembro; 2) revisa el contexto y las reglas del servidor; 3) ejecuta `/mod ban`; 4) selecciona usuario; 5) escribe un motivo claro; 6) confirma.
**Ejemplo:** `/mod ban usuario: @Usuario motivo: Incumplimiento reiterado de las normas`.
**Pasos para unban:** ejecuta `/mod unban`, introduce el ID correcto y un motivo administrativo.
**Permisos:** se requiere permiso de banear miembros y respetar la jerarquía de roles.

### `/mod purge cantidad [usuario]`
**Para qué sirve:** elimina mensajes del canal actual.
**Pasos:** confirma que estás en el canal correcto; revisa el alcance; ejecuta `/mod purge cantidad: 200` para limpiar hasta 1000 mensajes, opcionalmente filtrados por autor.
**Precaución:** estas acciones pueden ser difíciles de revertir. Avisa al equipo y revisa dos veces el canal antes de confirmar.

### `/autoreact add`, `remove` y `list`
**Para qué sirve:** crea reglas de reacción automática basadas en texto.
**Añadir:** `/autoreact add palabra: hola emoji: 👋`. Molly reaccionará cuando el texto coincida con la regla implementada.
**Eliminar:** `/autoreact remove palabra: hola`.
**Listar:** `/autoreact list`.
**Consejo:** usa palabras específicas para evitar reacciones no deseadas en conversaciones normales.

### `/tag-role set` y `/tag-role disable`
Configura el rol que Molly asignará por la etiqueta de servidor cuando la función esté disponible. Ejecuta `/tag-role set rol: @Comunidad`, comprueba la jerarquía y desactívalo con `/tag-role disable` si ya no debe asignarse.

## D. Experiencia, niveles y recompensas

### Comandos de prefijo `m;rank`, `m;top` y `m;daily`
- `m;rank`: muestra tu nivel y XP; puede aceptar una mención para consultar a otra persona.
- `m;top` o `m;leaderboard`: muestra la clasificación.
- `m;daily`: reclama la recompensa diaria de XP, si está disponible.
**Pasos:** escribe el prefijo vigente seguido del comando; por ejemplo `m;rank`. Si el prefijo fue cambiado, usa el nuevo.

### `/rankup set`
Configura el canal y el texto que se publica al subir de nivel. El mensaje es obligatorio; título y descripción de embed son opcionales.
**Pasos:** 1) selecciona el canal de anuncios; 2) escribe el mensaje; 3) agrega un título o descripción si quieres un embed; 4) confirma; 5) sube de nivel o prueba el flujo según las herramientas disponibles.
**Ejemplo:** `/rankup set canal: #niveles mensaje: ¡Felicidades {member}, alcanzaste el nivel {level}!`.

### `/rankup reward-add` y `/rankup reward-remove`
Añade o elimina una recompensa de rol por nivel (1–10000).
**Añadir:** `/rankup reward-add nivel: 10 rol: @Nivel 10`.
**Eliminar:** `/rankup reward-remove nivel: 10`.
Comprueba que Molly tenga Administrar roles y que su rol esté por encima del rol de recompensa.

### `/rankup multiplier` y `/rankup multiplier-off`
Activa un multiplicador de XP de x1 a x10 durante 1–10080 minutos. Ejemplo: `/rankup multiplier valor: 2 duracion_minutos: 120`. Para volver a la ganancia normal, ejecuta `/rankup multiplier-off`. Informa a la comunidad cuándo comienza y termina el evento.

### `/rankup recover canal`
Importa anuncios de nivel publicados por un bot anterior desde un canal seleccionado. Úsalo solo si el historial contiene mensajes reconocibles y revisa el resultado después de la importación.

## E. Herramientas del servidor

### `/counter crear`, `etiqueta`, `listar` y `eliminar`
**Crear:** elige un canal de voz, tipo de contador, etiqueta y opcionalmente un rol. Tipos documentados: miembros, personas, bots, baneados o miembros que tienen un rol.
**Ejemplo:** `/counter crear tipo_canal: Texto categoria: Estadísticas tipo: Miembros etiqueta: Miembros`. La opción `categoria` es opcional.
**Renombrar:** proporciona el ID del canal y la nueva etiqueta.
**Listar:** muestra los contadores configurados.
**Eliminar:** proporciona el ID del canal.
**Permisos:** Molly necesita Administrar canales para crear o renombrar canales de voz.

### `/counting configurar` y `/counting estado`
Configura el canal de texto donde la comunidad contará. El inicio opcional admite 1–1.000.000.
**Pasos:** crea un canal dedicado; ejecuta `/counting configurar`; selecciona canal y número inicial; envía; consulta `/counting estado` para ver el progreso.
El juego puede validar operaciones matemáticas y secuencias según las reglas implementadas.

### `/voice join` y `/voice leave`
`join` conecta a Molly al canal de voz donde estás conectado; `leave` la desconecta.
**Pasos:** entra primero a un canal de voz; ejecuta `/voice join`; comprueba que Molly entró; para desconectarla ejecuta `/voice leave`.
Molly necesita permisos de Ver canal y Conectar. No ejecutes join si no estás en un canal de voz.

## F. Tickets, postulaciones y formularios

### `/tickets`
Abre un editor interactivo de tickets.
**Configuración inicial:** selecciona canal del panel, categoría de creación, canal de logs, hasta cinco roles de soporte, formato del nombre, embed del panel, embed interior y descripciones de tipos.
**Pasos:** 1) crea una categoría privada; 2) configura roles de soporte; 3) ejecuta `/tickets`; 4) selecciona los canales y roles; 5) ajusta los tipos; 6) publica el panel; 7) prueba la apertura con una cuenta normal; 8) verifica que solo el autor y el equipo vean el canal.
**Tipos iniciales:** alianzas, afiliaciones, reportes, otro, pedir rol y reclamar recompensa.
**Cierre:** el equipo puede cerrar el ticket desde sus controles. Mantén el canal de registros privado.

### `/apply editar`, `/apply publicar` y `/apply revisar`
- `editar`: abre el editor de postulaciones.
- `publicar`: publica o actualiza el panel.
- `revisar`: muestra solicitudes pendientes.
**Pasos:** diseña las preguntas y criterios; guarda el formulario; publica el panel; realiza una prueba; revisa las respuestas desde el comando de revisión.
**Permisos:** el módulo está destinado a administradores. Restringe los canales donde se almacenan respuestas.

### Formularios del dashboard
El creador web permite definir título, descripción, modalidad de respuesta, canal de notificaciones y preguntas. Completa los campos, guarda el borrador, publica el formulario y pruébalo con una cuenta normal. Explica a los participantes qué información se solicita y quién puede verla.

## G. Embeds, botones y plantillas

### `/embed create`
Abre el editor visual para construir un embed. Completa título, descripción, color y los elementos que muestre el editor; revisa la vista previa y publica en el canal elegido.
**Flujo recomendado:** redacta primero el contenido; separa instrucciones por párrafos; usa enlaces HTTPS; revisa el contraste; previsualiza; publica; guarda el identificador del mensaje si después vas a editarlo.

### `/embed edit mensaje titulo descripcion`
Edita un embed publicado por Molly. El campo `mensaje` es el ID del mensaje. Añade solo los campos que quieres cambiar.
**Ejemplo:** `/embed edit mensaje: 123456789012345678 titulo: Normas actualizadas`.
Comprueba que el mensaje pertenece a Molly y que tienes permiso para administrar embeds.

### `/embed delete mensaje`
Elimina un embed publicado por Molly usando el ID del mensaje.
**Precaución:** confirma el mensaje correcto antes de eliminarlo.

### Plantillas y botones del dashboard
El sistema admite hasta 50 plantillas guardadas. Los límites documentados incluyen título de hasta 256 caracteres y descripción de hasta 4096; pueden añadirse color hexadecimal, imagen HTTPS, miniatura HTTPS y pie de página.
Los botones pueden dirigir a un canal, abrir una URL HTTPS, mostrar una plantilla privada, mostrar varias plantillas, responder con un mensaje o intentar enviar un DM.
**Proceso:** crea y guarda la plantilla; configura botones; selecciona el canal; usa Enviar. Guardar no equivale a publicar. Para DMs, la privacidad del usuario sigue aplicando.

## H. Economía y actividades

La economía usa monedas y objetos virtuales. Las recompensas son datos del juego y no representan dinero real ni tienen valor monetario fuera de Molly.

### `/economy`
Abre la guía del sistema económico. Úsala antes de comenzar para conocer actividades, herramientas y reglas.

### `/balance`
Muestra tu saldo actual. Ejemplo: `/balance`. También puede utilizarse el alias de prefijo `m;balance`.

### `/inventory`
Abre tu inventario y muestra objetos disponibles. Revisa aquí si tienes herramientas necesarias para minería, pesca o recolección.

### `/shop` y `/buy objeto`
`/shop` muestra los objetos disponibles. `/buy` requiere seleccionar un objeto válido del menú.
**Ejemplo:** abre `/shop`, comprueba el precio y luego ejecuta `/buy objeto: Pico gastado` seleccionando la opción exacta.
No escribas un nombre inventado: utiliza las opciones que Discord ofrece.

### `/work puesto`
Inicia un trabajo interactivo. Puestos documentados: Maid, Herrero, Panadero, Jardinero y Mensajero.
**Pasos:** ejecuta `/work`; elige un puesto si aparece la opción; completa la interacción; revisa el resultado y el tiempo de espera.
**Cooldown predeterminado:** 15 minutos.

### `/mine`, `/fish` y `/gather`
- `/mine`: minería; requiere pico.
- `/fish`: pesca; requiere caña.
- `/gather`: recolección; requiere bolsa.
**Pasos:** consulta `/inventory`; compra la herramienta si falta; ejecuta la actividad; sigue el juego interactivo; revisa los objetos recibidos.
**Cooldowns predeterminados:** 10 minutos por actividad.

### `/wordgame`
Inicia un desafío de palabras. Lee la consigna y responde mediante los controles que presente Molly. Si la sesión expira, inicia otra.


### `/sell`
Abre el flujo para seleccionar objetos que deseas vender. Revisa cantidades y objetos seleccionados antes de confirmar; algunos objetos pueden ser herramientas útiles.

### `/adventure actividad`
Inicia una aventura ficticia interactiva. Las actividades documentadas incluyen Travesura, Paquete misterioso, Acertijo de la bóveda y Misterio del museo. Elige una opción del selector, sigue el flujo y revisa el resultado.
**Cooldown predeterminado:** 30 minutos. Se trata de una mecánica de juego ficticia, no de instrucciones sobre actividades reales.

### `/coin-daily` y `/coin-leaderboard`
`/coin-daily` reclama la recompensa diaria de monedas; `/coin-leaderboard` muestra la clasificación económica.
**Consejo:** revisa el saldo antes de comprar y vuelve a consultar el inventario después de una transacción.


## I. Funciones sociales y comunidad

### `/social-config`
Abre el panel de configuración de mensajes anónimos, respuestas automáticas, museo de comunidad y roles persistentes. Revisa cada sección, configura un canal de destino, guarda y prueba las funciones con mensajes apropiados.

### `/anonimo mensaje`
Publica un mensaje anónimo en el canal que haya configurado la administración. Máximo documentado: 1800 caracteres.
**Ejemplo:** `/anonimo mensaje: ¡Gracias a todos por participar en el evento!`.
**Normas:** anónimo no significa libre de reglas. No publiques datos privados, amenazas, acoso ni contenido que infrinja las normas del servidor.

### `/sugerencia idea`
Envía una propuesta al equipo de Molly. Máximo documentado: 1800 caracteres.
**Ejemplo:** `/sugerencia idea: Sería útil añadir una sección de preguntas frecuentes al dashboard.`.
Describe el problema y la mejora deseada con claridad.

### Interacciones sociales de prefijo
Las interacciones disponibles en `interactions.json` incluyen `hug` (alias `abrazo`), `pat` (alias `palmaditas`), `boop`, `cuddle` (alias `acurrucon`), `poke`, `meow` (alias `miau`), `wave` (alias `saludar`), `highfive` (alias `high`), `dance` (alias `bailar`), `happy` (alias `feliz`), `bonk`, `snuggle`, `blep`, `spin` (alias `girar`), `sleep` (alias `dormir`) y `nom`.
**Uso:** escribe el prefijo vigente y el nombre de la interacción seguido de la mención del destinatario cuando el comando lo solicite. Ejemplo: `m;hug @Alex`. Algunas acciones incluyen un botón para devolver la interacción. No se puede asumir que todos los alias están habilitados en cada versión.

## J. Prefijo y comandos de texto

### `/prefix`
Consulta el prefijo actual. Para cambiarlo, utiliza `/prefix nuevo: !`. Para volver al valor predeterminado, usa `/prefix nuevo: reset`.
**Reglas:** de 1 a 5 caracteres; sin espacios ni menciones.
**Ejemplo completo:** 1) ejecuta `/prefix`; 2) revisa el prefijo actual; 3) ejecuta `/prefix nuevo: !`; 4) prueba `!help`.

### Ayuda y estado AFK
- `m;help` o `m;ayuda`: ayuda de comandos con prefijo.
- `m;afk [motivo]`: registra que estás ausente y un motivo opcional.
- `m;back` o `m;volver`: elimina tu estado AFK al regresar.
**Ejemplo:** `m;afk Estaré fuera unos minutos`; al volver, `m;back`.

### XP, perfil y variables con prefijo
- `m;rank`, `m;nivel`, `m;xp`: consulta el progreso.
- `m;top`, `m;leaderboard`: clasificación.
- `m;daily`, `m;diario`: recompensa diaria de XP.
- `m;tip`, `m;thought`, `m;consejo`: consejo aleatorio.
- `m;placeholders`, `m;variables`: lista de variables.
- `m;profile`, `m;perfil`: perfil.
- `m;imageurl`, `m;imagen`, `m;img`: flujo de enlace de archivo para cualquier adjunto.
**Ejemplo:** `m;rank`.

### Economía con prefijo
Los alias de texto incluyen `balance/bal`, `inventory/inv/inventory`, `wordgame/word`, `openbox`, `work`, `mine/minar`, `fish/pescar`, `gather/recolectar`, `shop/tienda`, `buy/comprar`, `sell/vender`, `crime/adventuren`, `econ-daily`, `economy/economia`, `market/mercado` y `economy-top/topmoney`.
**Secuencia de ejemplo:** `m;balance` → `m;shop` → `m;buy rusty_pickaxe` → `m;mine`. Usa los nombres de objetos y opciones que aparezcan en la tienda; el ejemplo puede variar según el catálogo vigente.

## K. Placeholders: referencia ampliada

| Variable | Significado | Contexto habitual |
|---|---|---|
| `{server}`, `{serverName}` | Nombre del servidor | Comunidad |
| `{serverId}` | ID del servidor | Comunidad |
| `{serverIcon}` | URL del icono | Comunidad |
| `{memberCount}` | Miembros actuales | Bienvenida |
| `{channel}`, `{channelId}` | Canal y su ID | Eventos |
| `{date}`, `{time}`, `{year}`, `{month}`, `{timestamp}` | Fecha, hora y marca temporal | Eventos |
| `{member}`, `{user}` | Mención del miembro | Bienvenida |
| `{username}`, `{globalName}`, `{displayName}` | Nombres de cuenta y presentación | Bienvenida |
| `{userId}`, `{avatar}` | ID y avatar | Miembro |
| `{accountCreated}`, `{accountAgeDays}` | Antigüedad de cuenta | Miembro |
| `{joinedAt}`, `{serverJoinAgeDays}` | Fecha y antigüedad de ingreso | Miembro |
| `{serverCreatedAt}`, `{serverAgeDays}` | Antigüedad del servidor | Comunidad |
| `{role}`, `@(rol)` | Mención del rol configurado | Eventos compatibles |
| `{author}`, `{target}`, `{targetName}` | Autor y objetivo | Interacciones compatibles |
| `{alliance}`, `{allianceLink}` | Alianza e invitación | Alianzas |
| `{level}`, `{xp}`, `{nextLevel}` | Progreso de experiencia | Rangos |
| `{ticketNumber}`, `{ticketType}`, `{ticketDescription}` | Datos del ticket | Tickets |
| `{inviter}`, `{inviterId}`, `{inviteCode}` | Invitador e invitación | Registro de invitaciones |
| `{inviteUses}`, `{inviterInvites}`, `{joins}`, `{leaves}` | Estadísticas de invitaciones | Registro de invitaciones |

**Ejemplo de bienvenida completo:**
```
¡Hola {member}! Te damos la bienvenida a {server}.
Ahora somos {memberCount} miembros.
Tu cuenta fue creada hace {accountAgeDays} días.
```
Si una variable permanece escrita con llaves, comprueba que la hayas escrito correctamente y que el evento tenga acceso a ese dato. Los placeholders se expanden solo en los módulos que implementan su sustitución.

## L. Dashboard web: recorrido de configuración

### Acceso y selección del servidor
Abre el dashboard, inicia sesión con Discord y elige el servidor que quieres administrar. No compartas la sesión ni dejes abierta una cuenta de administración en equipos públicos. Si el servidor no aparece, revisa los permisos de tu cuenta y que Molly esté instalada.

### Eventos de comunidad
Entra en la sección de eventos y configura por separado bienvenida pública, bienvenida privada, despedida, boost y logs. Para cada evento, comprueba canal, mensaje, rol opcional, título, descripción, color, imagen y plantilla. Guarda los cambios y prueba. La modalidad de bienvenida puede ser pública, privada o ambas; los mensajes privados dependen de la privacidad de cada destinatario.

### Bump y Chat Revival
En la sección de automatizaciones, activa o desactiva cada función. Define intervalo, canal y mensaje. Para Chat Revival, selecciona el canal de destino y rol que se mencionará, y ajusta el periodo de inactividad. Evita canales de anuncios sensibles o menciones masivas.

### Seguridad y AutoMod
Configura Honeypot, anti-spam y filtros automáticos de forma gradual. Antes de activar una acción estricta, comprueba el canal trampa, los permisos y el mensaje de advertencia. Revisa periódicamente los resultados para detectar falsos positivos.

### Embeds y formularios
Crea plantillas con nombres fáciles de reconocer; revisa títulos, descripciones, colores, imágenes y botones. Guarda primero y publica después. En formularios, limita las preguntas a los datos necesarios, explica su finalidad y restringe el canal de respuestas.

### Tickets y postulaciones
Configura categoría, canal del panel, roles de soporte, canal de logs, tipos de solicitud y embeds. Abre un ticket de prueba desde una cuenta ordinaria. Comprueba que el autor y el equipo de soporte tengan acceso y que otros miembros no puedan leerlo. En postulaciones, publica el panel después de guardar preguntas y revisa las respuestas desde el comando correspondiente.

### XP, invitaciones y herramientas
Configura el canal de subida de nivel, recompensas, seguimiento de invitaciones, contadores y juego de conteo. Verifica que Molly pueda administrar los canales y roles necesarios. Cambiar la etiqueta o categoría de un canal puede afectar a otras automatizaciones.

## M. Permisos: lista de comprobación por función

| Función | Permisos habituales que Molly necesita |
|---|---|
| Respuestas y mensajes automáticos | Ver canal, Leer historial, Enviar mensajes |
| Embeds | Insertar enlaces |
| Imágenes y adjuntos | Adjuntar archivos |
| Moderación | Banear miembros y/o Moderar miembros según la acción |
| Tickets | Ver canal, Administrar canales, Gestionar permisos de canal |
| Contadores | Administrar canales |
| Roles automáticos y recompensas | Administrar roles; rol de Molly por encima del rol asignado |
| Invitaciones | Gestionar servidor para leer invitaciones |
| Voz | Ver canal y Conectar |
| Verificación | Enviar mensajes, insertar enlaces y gestionar roles si aplica |
| Eventos de miembros | Server Members Intent habilitado en el portal de desarrolladores |
| Comandos de prefijo | Message Content Intent habilitado cuando la lectura de contenido sea necesaria |

No concedas Administrador por comodidad. Otorga únicamente permisos que cada módulo necesita y revisa la jerarquía de roles.

## N. Solución de problemas detallada

**El comando no aparece:** escribe `/`, busca el nombre exacto, espera la sincronización global de Discord y reinicia el cliente. Comprueba que Molly esté conectada. No confundas comandos de prefijo con Slash.

**Molly responde que no tienes permisos:** comprueba tu permiso de Discord y los permisos configurados en el comando. Ser administrador del servidor no corrige una jerarquía de roles mal configurada.

**No se publica el embed:** revisa Ver canal, Enviar mensajes e Insertar enlaces. Comprueba que el canal no sea de solo lectura para Molly y que el contenido no supere los límites de Discord.

**El DM de bienvenida no llega:** el miembro puede tener los mensajes directos desactivados o bloquear mensajes de miembros del servidor. Prueba con una cuenta que permita DMs y revisa el estado de privacidad.

**La bienvenida pública no llega:** confirma el canal, modalidad, activación, permisos, plantilla seleccionada y formato del mensaje. Usa la prueba de evento y consulta registros del despliegue si la prueba también falla.

**Un rol no se asigna:** comprueba Administrar roles, jerarquía y que el rol no sea administrado por una integración que impida su asignación.

**AutoMod bloquea mensajes normales:** desactiva temporalmente la regla concreta, revisa las palabras o umbrales y vuelve a activarla con un criterio menos estricto.

**El contador no cambia:** comprueba que el canal exista, que sea del tipo admitido y que Molly pueda administrar canales. Algunas cifras requieren cargar miembros o consultar baneos.

**Los tickets son visibles para todos:** revisa los permisos de la categoría, los sobrescritos del canal, el rol de soporte y el acceso heredado. No publiques información sensible hasta completar la prueba.

**El dashboard no guarda:** comprueba la sesión, el servidor seleccionado, los permisos de administración, la conexión web y el estado del servicio. No compartas cookies, tokens ni capturas con credenciales.

## O. Reglas para administradores y responsables del servidor

1. Configura primero un canal privado de registros.
2. Prueba cada automatización antes de anunciarla.
3. Mantén un registro de qué roles reciben permisos y por qué.
4. Evita mensajes automáticos repetitivos y menciones innecesarias.
5. Publica una explicación de las reglas de moderación para los miembros.
6. Restringe el acceso a tickets, postulaciones y logs.
7. No recolectes información personal que no sea necesaria.
8. Actualiza los embeds y la documentación cuando cambien las funciones.
9. Revisa los resultados de AutoMod y los falsos positivos.
10. Si detectas un error, aporta el nombre del comando, la hora aproximada y el mensaje de error; nunca envíes tokens o contraseñas.

---
**Fin del catálogo extendido.** La lista de comandos puede evolucionar con nuevas versiones. La interfaz Slash de Discord es la referencia final de opciones y campos disponibles.


## Historial: páginas individuales de Molly Servers (función retirada en 0.40.19)

En Dashboard → Servidor → Ficha de Molly Servers se editan únicamente los datos que se muestran en la ventana emergente: descripción, invitación, sitio web, banner, etiquetas, categoría e idioma. Ya no existen controles para personalizar colores, fondos, título o distribución de una página individual. El banner admite enlaces HTTPS directos a imágenes, GIF y vídeos compatibles; si no aparece la vista previa, comprueba que el enlace sea público y directo.

## Sincronización automática de información en Discord

Al iniciar una nueva versión, Molly intenta actualizar las publicaciones existentes en los canales oficiales de documentación e información. Edita únicamente mensajes enviados por Molly; no crea publicaciones nuevas ni modifica mensajes de otros usuarios. La sincronización funciona con PostgreSQL o con almacenamiento local. Si no encuentra un mensaje que pueda editar, o faltan permisos, lo registra en los logs para que pueda corregirse sin duplicar publicaciones.


### Registro de comunidades en Molly Servers

Los administradores pueden registrar su servidor de tres formas: desde el botón «Añadir mi servidor» de `/servers`, desde el dashboard o con el comando `/servers register` dentro de Discord. Para registrarlo desde la web, deben iniciar sesión con Discord y tener permisos para administrar el servidor; Molly también debe estar instalada en él. El comando de Discord requiere el permiso «Administrar servidor». Una vez registrado, la ficha se completa o modifica desde el dashboard.

## 18. Corrección de publicaciones y novedades (0.40.13)

- Se reparó el archivo de novedades de versión para que la web pueda leerlo y mostrar la actualización.
- La sincronización de documentación de Discord ahora actualiza los mensajes existentes, crea las partes que falten y retira únicamente las partes antiguas sobrantes de la documentación de Molly.
- El mensaje informativo se edita si ya existe o se crea si todavía no hay uno.
- La sincronización se ejecuta al iniciar Molly, después de que Discord esté listo. Para publicar, el bot necesita permisos de ver canal, leer historial, enviar mensajes y publicar enlaces según el canal.

## 19. Correcciones de sincronización y páginas públicas (0.40.14)

- La sincronización del canal informativo busca publicaciones en texto y embeds, y selecciona la publicación oficial más reciente para editarla. Esto evita que una publicación antigua quede modificada mientras la más reciente permanece igual.
- La sincronización de documentación reconoce las publicaciones oficiales existentes en texto y embeds para poder actualizarlas.
- La ficha pública de cada servidor usa respuestas sin caché para reflejar los cambios guardados sin esperar al vencimiento de una copia anterior.
- Los diseños «Amplio» y «Minimalista» ahora modifican la presentación de la ficha pública.
- Para que estos cambios lleguen al sitio y a Discord, Render debe desplegar el commit y Molly debe iniciar con la versión nueva. El bot necesita permisos de ver canal, leer historial, enviar mensajes y publicar enlaces.

## 20. Vista previa multimedia y sincronización (0.40.15)

- El editor de Molly Servers muestra una vista previa de la portada con imágenes, GIF animados y vídeos compatibles mediante enlaces HTTPS directos.
- Estas opciones pertenecían al sistema antiguo de páginas individuales y dejaron de estar disponibles en 0.40.19; ahora se utiliza una ventana emergente con información básica.
- El sincronizador de Discord actualiza la publicación informativa oficial más reciente y detecta documentación previa tanto en texto como en embeds.
- Las fichas públicas solicitan datos sin caché y aplican los diseños guardados.
 
## 21. Sincronización persistente (0.40.16)

- Molly intenta sincronizar la guía y el anuncio informativo al iniciar.
- Si falla por permisos, conexión o disponibilidad del canal, reintenta cada 60 segundos hasta completar.
- La documentación combina los IDs guardados con una búsqueda del historial para recuperar publicaciones anteriores.
- El anuncio informativo combina el ID guardado con los mensajes oficiales encontrados y actualiza el más reciente.
- Requisitos: View Channel, Read Message History, Send Messages y Embed Links en ambos canales. Render debe ejecutar la versión nueva y el bot debe estar en línea.

## 22. Corrección crítica del inicio (0.40.17)

- Se agregó la función de carga de documentos de comunidad que faltaba y la definición del estado predeterminado.
- La configuración se recupera desde JSON local antes de inicializar PostgreSQL.
- Si el archivo falta o está dañado, Molly utiliza valores predeterminados y registra una advertencia en lugar de detener el inicio.
 
## 23. Novedades y fichas emergentes (0.40.18)

- La versión publicada se toma de `package.json`; el anuncio de información de Discord, el popup web y las notas de versión utilizan la misma clave de `release-notes.json`.
- Molly Servers abre el detalle de cada comunidad en una ventana emergente dentro del directorio. Ya no se navega a una página individual para consultar una ficha.
- La ventana muestra icono, portada, descripción, miembros, categoría, idioma, etiquetas y enlaces disponibles.
- El botón de invitación permite unirse sin abandonar el directorio; los enlaces externos se abren aparte.
- El anuncio informativo oficial edita la publicación existente y guarda la versión sincronizada.


### Actualización 0.40.19 — Molly Servers

- Las fichas del directorio se consultan en una ventana emergente.
- Se elimina la personalización visual de páginas individuales de servidor.
- El editor se limita a la información básica de cada comunidad y a sus enlaces.


### Actualización 0.40.20 — Moderación ampliada y subida de archivos

- Se incorpora el centro `/mod` con advertencias, historial, limpieza de advertencias, timeout, expulsión, baneo, limpieza de mensajes, modo lento, bloqueo de canales, apodos, roles, registros y consulta de casos.
- Las acciones del centro de moderación comprueban permisos específicos y jerarquía de roles; las advertencias y expedientes se guardan por servidor.
- `/upload-file archivo` reemplaza a `/upload-image` y admite imágenes, GIF, vídeos, documentos y otros adjuntos de hasta 20 MB.
- Los enlaces generados son públicos; no subas archivos privados o con datos personales.
- Las futuras interacciones de comunidad por prefijo y la IA están en planificación y todavía no forman parte de esta versión.



---

## 15. AutoMod avanzado (0.40.22)

El módulo AutoMod guarda una configuración independiente por servidor. Necesitas **Gestionar servidor** para administrarlo.

| Comando | Función |
|---|---|
| `/automod status` | Consulta las reglas y límites activos. |
| `/automod toggle activo:true/false` | Activa o pausa la protección automática. |
| `/automod rule regla:<regla> activo:true/false` | Configura invitaciones, enlaces, menciones, mayúsculas o spam. |
| `/automod limits` | Ajusta máximo de menciones, cantidad de mensajes, ventana de tiempo y timeout. |
| `/automod exempt-channel canal_id:<ID>` | Añade un canal a las excepciones. |
| `/automod exempt-role rol_id:<ID>` | Añade un rol a las excepciones. |\n| `/automod domain dominio:<dominio> permitir:true/false` | Añade o retira dominios permitidos. |\n| `/automod word palabra:<texto> bloquear:true/false` | Añade o retira palabras o frases bloqueadas. |

**Reglas disponibles:** detección de invitaciones de Discord, enlaces no permitidos, exceso de menciones, uso excesivo de mayúsculas y spam/flood. Los mensajes detectados se eliminan; las infracciones repetidas pueden activar un timeout. Las personas con permisos de administración o gestión de mensajes quedan exentas.

**Configuración inicial:** AutoMod comienza desactivado. Actívalo con `/automod toggle activo:true`, revisa los límites y configura las excepciones antes de habilitar reglas estrictas. Los enlaces están desactivados inicialmente para evitar borrar enlaces legítimos.

---

## 16. Interacciones sociales y estadísticas

Molly incluye interacciones sociales mediante `/interact`. Elige una acción y una persona; Molly publica un GIF desde su biblioteca local y registra las estadísticas.

- `/interact accion:<acción> usuario:<persona>`: envía una interacción.
- `/interactions`: consulta las interacciones enviadas, recibidas y el desglose por acción.
- El botón **Corresponder** permite responder a la interacción con la misma acción.
- No se permite interactuar contigo mismo ni con bots.

### Biblioteca local de GIF

Los enlaces se administran en el archivo `interaction-links.json`, dentro de `actions`. Cada acción tiene una lista `links` con enlaces HTTPS directos a GIF. Se pueden añadir varias direcciones por acción; Molly elige una al azar. No se consulta una API externa. Si una acción no tiene enlaces configurados, Molly avisa que todavía no hay GIF disponibles.

### Bodas

- `/wedding propose usuario:<persona>`: envía una propuesta.
- La persona destinataria puede aceptar o rechazar desde los botones del mensaje.
- `/wedding accept` y `/wedding decline`: responden a una propuesta pendiente.
- `/wedding status`: consulta la boda registrada.

Solo la persona destinataria puede responder. No se permiten propuestas a bots, a uno mismo ni propuestas simultáneas que involucren a personas con una boda o propuesta pendiente.
