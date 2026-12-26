# Portal web de Bixie

La aplicación web está aislada en esta carpeta.

## Estructura

- `portal.js`: API Express, OAuth2 de Discord, sesiones, rutas del dashboard, páginas públicas y entrega de archivos estáticos.
- `public/`: páginas HTML, estilos, scripts, SVG e imágenes del sitio.
- `../pageBuilderFeatures.js`: Bixie Studio; guarda cada colección de proyectos en un canal privado del servidor Discord seleccionado, cifrada y separada por usuario.
- `SETUP.md`: configuración OAuth2, variables de entorno, permisos y despliegue.

## Edición

- Para cambiar texto, estructura o diseño del sitio, edita los archivos dentro de `public/`.
- Para cambiar endpoints, autenticación, sesiones, validaciones o respuestas de la API, edita `portal.js`.
- Bixie Studio (`builder.html`, `builder.js`, `builder.css`) usa `pageBuilderFeatures.js` para almacenar proyectos cifrados en Discord; no uses `getStoredJson` ni `setStoredJson` para los proyectos web.
- Las URLs públicas no cambian: `/`, `/dashboard`, `/help`, `/servers`, entre otras, siguen sirviendo los mismos archivos.
- El punto de entrada del proceso continúa siendo `index.js`; este importa `web/portal.js`.
- Los módulos del bot y sus controladores permanecen fuera de `web/`, por lo que editar la presentación web no modifica la lógica de Discord.

Ejecuta `npm run check:dashboard` y `npm run check:commands` antes de publicar cambios.

## Comandos y medios de interacción

El bot admite el prefijo predeterminado `b;` y el alias rápido `b!`, además de las formas textuales `bix <comando>` y `bixie <comando>`; la invocación anterior `m;` quedó retirada y la mención directa de Bixie seguida del comando. AFK, volver y las interacciones sociales no reciben el botón automático `Salir`.

La selección de GIF se realiza por categoría y evita reutilizar las dos animaciones más recientes mientras exista una alternativa. Si solo hay dos GIF, alterna; si solo hay uno, la repetición es necesaria. El mismo selector se usa desde prefijo, Slash y botones de respuesta.


## Escena oceánica y eventos
La escena se genera desde `public/seasonal.js` y `public/seasonal.css`. El fondo no genera plantas marinas; conserva peces, fauna y eventos aleatorios de ballenas, bancos, mantarrayas, delfines y tortugas. La orientación SVG se valida contra el sentido real del desplazamiento. Ejecuta `npm run check:features` antes de publicar.


## Biblioteca de emojis privados
La gestión vigente se realiza desde `/emoji` o `b;emoji`, con opciones para agregar, editar y eliminar emojis del servidor actual. La antigua biblioteca de emojis privados y sus comandos de consulta y administración están retirados. Al iniciar, el módulo de compatibilidad elimina los emojis cuyos IDs quedaron registrados en esa biblioteca; también busca elementos huérfanos solo cuando puede verificar su nombre de catálogo y que Bixie fue su autor. Los emojis creados con el gestor manual no se almacenan en esa biblioteca y se conservan.
