# Molly — Manual oficial para Discord

**Manual web interactivo:** https://mitty-stoz.onrender.com/help  
**Dashboard:** https://mitty-stoz.onrender.com/dashboard  
**Sitio:** https://mitty-stoz.onrender.com/  
**Repositorio:** https://github.com/michuucrac-max/molly

Este documento está organizado para los canales de documentación de Discord. Puedes publicarlo en varios mensajes, siguiendo sus secciones. La guía web contiene explicaciones ampliadas, tablas, recorrido del dashboard y ejemplos interactivos que funcionan en el navegador.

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
| `/imageurl archivo` | Sube un adjunto de imagen y devuelve un enlace CDN público. Límite de 7 MB. |
| `/recordatorio` | Consulta cuándo corresponde el siguiente recordatorio de bump. |
| `/bump` | Destaca el servidor en Molly Servers. |
| `/security` | Consulta el estado de seguridad del servidor. |

## 3. Configuración de comunidad

- `/configurar bienvenida`: abre el panel de bienvenida.
- `/community set`: alternativa para configurar canales y mensajes de bienvenida, despedida, boosts y registros.
- `/community thoughts`: programa consejos aleatorios. Requiere canal, intervalo de 30 a 10080 minutos y activación.
- `/community status`: consulta la configuración de comunidad.
- `/community-test evento`: envía una muestra de `welcome`, `welcomeDm`, `goodbye`, `boost` o `logs`.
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

- `/verification setup`: configura un canal CAPTCHA, rol de verificación y roles temporales/finales opcionales. La duración del rol temporal puede ir de 1 a 43200 minutos.
- `/verification disable`: desactiva la verificación.
- `/verification status`: consulta su configuración.
- `/security-config set`: configura canal trampa, acción de honeypot (banear o eliminar), días de historial (0–7), anti-spam, máximo de mensajes (3–20 por ventana de 6 segundos) y timeout (1–1440 minutos).
- `/security-config status`: consulta seguridad.
- `/automod configurar`: activa/desactiva AutoMod y ajusta spam, enlaces, invitaciones, mayúsculas, menciones, palabras bloqueadas separadas por comas y timeout (1–1440 minutos).
- `/automod estado`: consulta AutoMod.
- `/ban usuario [motivo]`: banea a un miembro.
- `/unban usuario_id [motivo]`: retira un baneo.
- `/purge cantidad`: elimina de 1 a 100 mensajes recientes.
- `/purgeall`: limpia hasta 1000 mensajes del canal actual.
- `/autoreact add palabra emoji`: añade una autorreacción.
- `/autoreact remove palabra`: elimina una regla.
- `/autoreact list`: muestra las reglas.
- `/tagrole set rol`: configura el rol automático por etiqueta.
- `/tagrole disable`: desactiva esa asignación.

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

- `/counter crear canal tipo etiqueta [rol]`: crea un contador en un canal de voz. Tipos: miembros, personas, bots, baneados o miembros con un rol.
- `/counter renombrar canal_id etiqueta`: cambia la etiqueta del contador.
- `/counter listar`: muestra contadores.
- `/counter eliminar canal_id`: elimina un contador.
- `/counting configurar canal [inicio]`: configura un canal de texto y un primer número opcional (1–1.000.000).
- `/counting estado`: muestra el conteo actual.
- `/serverstatus`: consulta el estado del servidor.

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
| `/bag` | Abre inventario. |
| `/wordgame` | Desafío de palabras. |
| `/openbox` | Abre una caja disponible. |
| `/work [puesto]` | Trabajo interactivo: Maid, Herrero, Panadero, Jardinero o Mensajero. |
| `/mine` | Minería; requiere pico. |
| `/fish` | Pesca; requiere caña. |
| `/gather` | Recolección; requiere bolsa. |
| `/shop` | Visita la tienda. |
| `/buy objeto` | Compra un objeto de la tienda. |
| `/sell` | Selecciona objetos para vender. |
| `/crime actividad` | Aventura ficticia: Travesura, Paquete misterioso, Acertijo de la bóveda o Misterio del museo. |
| `/daily` | Recompensa diaria de monedas. |
| `/economy-top` | Clasificación de monedas. |
| `/market view` | Consulta el mercado nocturno. |
| `/market channel canal` | Configura el canal de anuncios. |

Herramientas iniciales: pico gastado (180 monedas), caña de sauce (220) y bolsa de explorador (140).

Cooldowns predeterminados: trabajo 15 minutos; minería, pesca y recolección 10 minutos; aventura 30 minutos; recompensa diaria 24 horas. Los valores son los predeterminados del código y pueden cambiar en versiones futuras.

El mercado nocturno puede aparecer entre las 20:00 y las 05:00, hora de Colombia. Si está cerrado, vuelve a consultar más tarde.

## 10. Perfiles y funciones sociales

- `/profile-customize`: personaliza tu perfil público.
- `/molly-customize`: personaliza el perfil de Molly en el servidor.
- `/updates subscribe`: recibe novedades por DM.
- `/updates unsubscribe`: deja de recibirlas.
- `/community-setup`: configura mensajes anónimos, respuestas, museo y roles persistentes.
- `/anonimo mensaje`: publica un mensaje anónimo en el canal configurado (máximo 1800 caracteres).
- `/sugerencia idea`: envía una sugerencia al equipo de Molly (máximo 1800 caracteres).

## 11. Alianzas, roles por reacción y sorteos

**Alianzas:** `/alliance add nombre invitacion [descripcion] [rol]` registra una alianza con enlace HTTPS; `remove nombre` la elimina; `list` muestra las registradas; `announce nombre canal` publica el anuncio.

**Roles por interacción:** `/interactionrole add canal mensaje emoji rol` vincula una reacción con un rol; `remove mensaje emoji` elimina la regla; `list` muestra reglas.

**Sorteos:** `/giveaway start canal premio duracion_minutos [ganadores]` crea un sorteo (1–10080 minutos, 1–10 ganadores); `/giveaway end mensaje_id` lo finaliza manualmente.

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
- Imagen: `m;imageurl`, `m;imagen`, `m;img`.

Economía con prefijo: `balance/bal`, `inventory/inv/bag`, `wordgame/word`, `openbox`, `work`, `mine/minar`, `fish/pescar`, `gather/recolectar`, `shop/tienda`, `buy/comprar`, `sell/vender`, `crime/crimen`, `econ-daily`, `economy/economia`, `market/mercado`, `economy-top/topmoney`.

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
- Los enlaces de `/imageurl` son públicos: no subas archivos privados.

Para explicaciones detalladas, tablas, ejemplos de configuración y laboratorios interactivos consulta el [manual web completo](https://mitty-stoz.onrender.com/help).
