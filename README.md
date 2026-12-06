# Molly

Molly es un bot de Discord con dashboard web para administración de comunidades, moderación, automatizaciones, perfiles, tickets, formularios, economía y herramientas sociales.

## Documentación oficial

La guía principal está publicada en **[Molly · Documentación oficial](https://mitty-stoz.onrender.com/help)**.

Incluye:
- Guía de comandos Slash y comandos con prefijo.
- Uso del dashboard y configuración de módulos.
- Placeholders disponibles, explicación y ejemplos.
- Vista previa interactiva local de plantillas.
- Bienvenidas, despedidas, boosts, logs, bump y Chat Revival.
- Economía, XP, moderación, seguridad, tickets y formularios.
- Permisos, intents y solución de problemas.

## Primeros pasos

1. Invita Molly al servidor con los permisos estrictamente necesarios.
2. Abre `/dashboard` o visita [el panel web](https://mitty-stoz.onrender.com/dashboard).
3. Configura canales, roles y módulos.
4. Utiliza las funciones de prueba antes de activar automatizaciones.
5. Consulta el [manual oficial](https://mitty-stoz.onrender.com/help) para ver ejemplos y variables.

## Comandos

- Los comandos Slash se ejecutan desde el menú de Discord escribiendo `/`.
- Los comandos de texto usan el prefijo del servidor, que por defecto es `m;`.
- `/prefix` consulta o cambia el prefijo. `/prefix nuevo` establece uno y `/prefix reset` restaura `m;`.
- Las opciones exactas de cada comando se muestran en Discord al seleccionarlo.

## Placeholders

Los mensajes compatibles admiten variables entre llaves, por ejemplo `{server}`, `{member}`, `{username}`, `{memberCount}`, `{channel}`, `{date}` y `{time}`. También existen variables específicas para rangos, tickets y alianzas. La disponibilidad depende del evento y del módulo. La documentación web contiene la tabla completa y una vista previa de ejemplo.

## Pruebas y soporte

Utiliza las pruebas del dashboard para validar mensajes de bienvenida, DM, despedida, boost y registros. Si algo falla, revisa permisos, configuración del evento, intents del portal de Discord y registros del alojamiento. Nunca compartas tokens, claves ni credenciales en reportes.

## Enlaces

- [Sitio web](https://mitty-stoz.onrender.com/)
- [Documentación](https://mitty-stoz.onrender.com/help)
- [Dashboard](https://mitty-stoz.onrender.com/dashboard)
- [Repositorio](https://github.com/michuucrac-max/molly)

La documentación se mantiene junto al código del proyecto y debe revisarse cuando se incorporen o modifiquen comandos.
