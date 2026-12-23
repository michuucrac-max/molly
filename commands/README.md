# Catálogo de comandos de Bixie

Esta carpeta contiene la organización editable de los comandos. Cada sección tiene su propio JSON en `sections/`; el manifiesto define el orden y el alcance de cada archivo.

## Archivos

- `manifest.json`: enumera las secciones y sus archivos.
- `sections/*.json`: un archivo por sección del dashboard y por grupo de comandos personales.
- `registry.js`: carga y valida los JSON, comprueba que cada controlador exista y entrega los conjuntos que utiliza el router.
- `../scripts/validate-command-catalog.mjs`: prueba que el catálogo siga coherente con el proyecto.

## Cómo editar

1. Abre únicamente el JSON de la sección que necesitas.
2. Para que un comando abra un panel agrupado, añádelo a `commands.dashboardRoutes`.
3. Para conservarlo como comando individual, añádelo a `commands.standalone`.
4. Los módulos personales se documentan en `commands.personalModules`. La sección Herramientas incluye `/emojis` (catálogo público paginado) y `/emoji-library` (administración de la biblioteca compartida). Para importar varios iconos PNG/APNG/GIF en un lote, el propietario puede adjuntarlos a `b;emoji-library import`.
5. Los comandos independientes de una misma sección también pueden abrir un panel específico. Por ejemplo, `/setwelcome`, `/setbye` y `/setboost` están registrados en `sections/community.json` y abren sus ajustes de Comunidad.
6. Mantén los nombres en minúsculas y no repitas el mismo comando dentro de una misma lista.
7. Reinicia Bixie para que vuelva a cargar el catálogo y sincronice los comandos Slash de Discord.

Los JSON organizan el catálogo y el enrutamiento; no contienen código ejecutable. La lógica de cada función permanece en los controladores JavaScript indicados en `controllers`. Por ejemplo, las reglas de economía se implementan en `economyFeatures.js`, mientras que su sección y sus comandos directos están descritos en `sections/economy.json`. Así un cambio de organización no obliga a editar los módulos de otras funciones.

Para añadir una sección nueva, crea su JSON, regístralo en `manifest.json` y asocia los controladores correspondientes. La validación detendrá el arranque si falta un archivo, un controlador o hay nombres duplicados.

## Invocación de comandos personales

Además del prefijo configurable del servidor (por defecto `b;`; `b!` también se acepta), el router acepta `bix <comando>` o `bixie <comando>` y una mención a Bixie seguida del comando. Ejemplos: `b;afk`, `b!afk`, `bix afk`, `bixie afk`, mención + `afk`, `bix hug @usuario` y `bix abrazar @usuario`. Las respuestas AFK, de regreso y de interacciones sociales quedan excluidas del botón automático `Salir`.

## Selección de animaciones

El selector de GIF mantiene un historial reciente por categoría: evita las dos animaciones anteriores cuando hay tres o más alternativas y alterna cuando solo hay dos. Las categorías con una sola animación necesariamente reutilizan esa animación. La selección se comparte entre interacciones por prefijo, Slash y respuestas a botones.
