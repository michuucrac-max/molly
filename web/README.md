# Portal web de Molly

La aplicación web está aislada en esta carpeta.

## Estructura

- `portal.js`: API Express, OAuth2 de Discord, sesiones, rutas del dashboard, páginas públicas y entrega de archivos estáticos.
- `public/`: páginas HTML, estilos, scripts, SVG e imágenes del sitio.
- `SETUP.md`: configuración OAuth2, variables de entorno, permisos y despliegue.

## Edición

- Para cambiar texto, estructura o diseño del sitio, edita los archivos dentro de `public/`.
- Para cambiar endpoints, autenticación, sesiones, validaciones o respuestas de la API, edita `portal.js`.
- Las URLs públicas no cambian: `/`, `/dashboard`, `/help`, `/servers`, entre otras, siguen sirviendo los mismos archivos.
- El punto de entrada del proceso continúa siendo `index.js`; este importa `web/portal.js`.
- Los módulos del bot y sus controladores permanecen fuera de `web/`, por lo que editar la presentación web no modifica la lógica de Discord.

Ejecuta `npm run check:dashboard` y `npm run check:commands` antes de publicar cambios.
