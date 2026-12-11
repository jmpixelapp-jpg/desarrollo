# DATA-30 — auditoría MOT v1.11 con listado tar en flujo

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado:** implementación y pruebas añadidas; adquisición externa completa pendiente de CI en main.

## Problema técnico

El auditor MOT ejecutaba `tar -tzf` y `tar -tvzf` mediante `spawnSync`, acumulando ambos listados completos en memoria con un límite de salida de 256 MiB. MOT contiene millones de documentos JSON; aunque el archivo comprimido pase sus pins SHA-256, un listado suficientemente grande puede exceder el buffer y hacer que el corpus sea rechazado antes de inspeccionar artículos.

Ese rechazo era opcional y no interrumpía Tatoeba/Wikisource, pero impedía aprovechar los nueve assets MOT de CC BY 4.0 y su contenido VOA de dominio público cuando el listado excedía los límites de proceso.

## Cambio implementado

- Sustituye la doble captura de listados en memoria por un único `tar -tvzf` procesado línea a línea.
- Conserva solamente contadores agregados; no guarda nombres de archivos, texto ni metadatos de artículos en el informe público.
- Valida el tipo de miembro, tamaño y ruta segura de cada entrada durante el flujo.
- Sigue rechazando enlaces simbólicos, hardlinks, dispositivos, rutas absolutas, traversal y archivos que superen el límite de 10 GB descomprimidos. Permite la entrada raíz convencional `./` únicamente cuando `tar` la declara directorio; una entrada raíz como archivo sigue prohibida.
- Añade una comparación explícita entre la ruta del listado simple y la ruta extraída del listado verbose en la función de validación reutilizable. El flujo en producción usa la ruta del listado verbose validada directamente.
- Mantiene intactos los nueve pins de tamaño/SHA-256, el staging privado, el filtrado de artículos, el idioma ISO-639-3 exacto, URLs HTTPS, la atribución CC BY 4.0 y la separación train-only.

## Seguridad y límites

La salida continua de `tar` no se almacena en un array. El proceso tiene un límite de diez minutos, acumula como máximo 8 KiB de stderr y aborta ante una ruta desmesurada o una entrada no permitida. El límite de tamaño descomprimido se aplica incrementalmente a los archivos regulares.

No se rebaja ninguna compuerta de derechos o integridad para conseguir más datos. Si el archivo contiene un enlace, una ruta insegura, un tamaño excesivo o un artículo no válido, continúa siendo rechazado.

## Validación requerida

- Pruebas unitarias: parseo de línea verbose, tipos permitidos, rechazo de enlaces/rutas inseguras y conciliación de la ruta con el listado. Una prueba de integración crea un `.tgz` real con `tar` y comprueba el listado en flujo, incluidos el directorio raíz y nombres con espacios.
- Suite de Área 2 e integración aprobadas.
- Ejecución del workflow externo en main: los nueve archivos deben pasar los pins y controles, producir artículos elegibles en los nueve idiomas, al menos 32 documentos únicos por idioma y recibir muestras reales del optimizador BPE y del modelo de caracteres.
- Hasta que esa ejecución termine, el número de documentos MOT admitidos y consumidos sigue siendo **cero**.

La modificación elimina un posible límite de memoria del auditor; no demuestra por sí sola que MOT ya haya sido incorporado ni que haya mejorado las métricas del modelo.
