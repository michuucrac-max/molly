# Molly

**Versión actual: 0.40.21**

Molly es un bot de Discord acompañado por un sitio web y un dashboard de administración. Integra comandos Slash y de prefijo, herramientas de comunidad, un centro de moderación ampliado y acceso comunitario mediante Discord OAuth2, automatizaciones, economía, perfiles, formularios, tickets y un directorio de servidores con fichas emergentes.

## Documentación oficial

- **Manual web completo:** https://mitty-stoz.onrender.com/help
- **Dashboard:** https://mitty-stoz.onrender.com/dashboard
- **Sitio web:** https://mitty-stoz.onrender.com/
- **Guía para Discord (Markdown):** [docs/DISCORD_GUIDE.md](docs/DISCORD_GUIDE.md)
- **Repositorio:** https://github.com/michuucrac-max/molly

El manual web explica el catálogo vigente, el recorrido del dashboard, eventos, permisos, placeholders, ejemplos y pruebas locales. La guía de Discord contiene el resumen de comandos, los cambios de nombres de la versión 0.40.0 y ejemplos listos para los canales de documentación.

## Primeros pasos

1. Invita Molly al servidor con los permisos necesarios.
2. Inicia sesión en el dashboard con Discord.
3. Selecciona un servidor que puedas administrar y donde Molly esté instalada.
4. Configura cada módulo por separado.
5. Guarda los cambios y utiliza las pruebas disponibles.
6. Consulta el manual cuando necesites detalles de comandos, variables o solución de problemas.

## Comandos

- Los comandos Slash se ejecutan desde el menú de Discord al escribir `/`.
- El prefijo predeterminado de los comandos de texto es `m;`.
- `/prefix` consulta o cambia el prefijo; `reset` restaura `m;`.
- La configuración general se centraliza en `/dashboard`; las pruebas de eventos están agrupadas en `/community test`.
- Comandos descriptivos actuales: `/upload-image`, `/bump-reminder`, `/tag-role`, `/server-info`, `/inventory`, `/adventure`, `/coin-daily` y `/coin-leaderboard`.
- Las opciones vigentes de cada comando aparecen en el cliente de Discord.

## Desarrollo y documentación

La documentación debe mantenerse sincronizada con los comandos registrados y los módulos del proyecto. Antes de documentar una opción nueva, verifica su implementación y sus permisos en el código.

No compartas tokens, credenciales, cookies ni claves de entorno en reportes o canales públicos.


## Versión 0.40.22

- AutoMod configurable por servidor: invitaciones, enlaces, menciones, mayúsculas y spam/flood, con umbrales y excepciones.
- Interacciones sociales con estadísticas, botón para corresponder y catálogo local `interaction-links.json`.
- Sistema de bodas con propuestas y respuestas.
- Guía oficial actualizada en `docs/DISCORD_GUIDE.md` y manual web en `/help`.

La biblioteca `interaction-links.json` contiene listas por acción. Añade enlaces HTTPS directos a GIF en cada arreglo `links`; no se usa un proveedor de GIF externo.
