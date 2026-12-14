# DATA-30 — recuperación incremental de Wikisource y reintentos conscientes de 429

**Fecha:** 2026-12-14  
**Ámbito:** cambios exclusivos en `2/`.  
**Estado:** implementación en rama de trabajo; pendiente de CI sobre el commit que incorpora el cambio.

## Cambio operativo

La adquisición de páginas Wikisource ahora conserva un checkpoint privado e independiente por página, después de validar el pin exacto de `pageId/revisionId`, la licencia, el texto mínimo, la deduplicación, la sanitización y el SHA-256. Los checkpoints se escriben de forma atómica en un directorio privado.

Al reanudar, el proceso vuelve a consultar metadata de cada página y vuelve a comprobar los pins y la licencia vigentes. Solo reutiliza un checkpoint si coinciden el idioma/tag, la versión del dataset, los identificadores exactos, los metadatos editoriales, la capa de derechos, el hash del texto y los controles de integridad. Un checkpoint truncado, malformado o incompatible se descarta y la página se descarga nuevamente. Un enlace simbólico o una ruta no regular se rechaza.

Cuando todas las páginas pasan, se genera el `prepared-training.jsonl` final y se elimina el directorio temporal de checkpoints. Si la ejecución se interrumpe antes, los registros completos de páginas anteriores permanecen disponibles para el siguiente intento. El informe distingue páginas reanudadas, descargadas en esta ejecución y checkpoints descartados. La recuperación no equivale a consumo neuronal: ese recuento sigue exigiendo el recibo del optimizador.

## Recuperación del workflow real

Los checkpoints por página ahora se usan también desde el ejecutor de seed que invoca el workflow real. Antes el runner descargaba todos los HTML en una lista en memoria y solo después llamaba al preparador, de modo que una interrupción temprana podía repetir la adquisición completa. Ahora el runner pasa solicitudes HTTPS directamente al preparador y este persiste cada página validada antes de continuar; cada reintento vuelve a validar los pins y la licencia, pero no vuelve a descargar HTML de páginas ya completadas.

El ejecutor de seed usa el mismo transporte con reintentos y `Retry-After`; ya no mantiene toda la adquisición como snapshots en memoria antes de crear el primer checkpoint.

## Transporte

Los reintentos ahora reconocen HTTP 408, 429 y errores 5xx transitorios. Se respeta `Retry-After` cuando es un número de segundos o una fecha HTTP, con un límite máximo de espera de 120 segundos y backoff exponencial acotado como alternativa. Se conservan los controles existentes de HTTPS, redirecciones limitadas al mismo origen, límites de contenido, pins y licencia.

## Validación añadida

- Prueba de que un 429 con `Retry-After: 3` espera el tiempo indicado antes de reintentar.
- Prueba de recuperación: la primera ejecución descarga y valida una página y falla en la segunda; la siguiente revalida metadata para ambas páginas, reutiliza el checkpoint íntegro de la primera y solicita HTML solo para la página incompleta.
- Los tests existentes mantienen los rechazos de cambios de revisión/licencia, redirecciones inseguras, registros regionales sin atestación y contenido inválido.

## Límites

Este cambio mejora tolerancia a interrupciones y respeto al rate limit; no añade textos al corpus por sí solo ni demuestra una mejora de pérdida/perplejidad. Los textos fuente permanecen en staging privado; no se publican en Git. Solo se contabiliza entrenamiento cuando un recibo demuestra muestras realmente consumidas y evaluación reservada completa.
