# DATA-30 — resiliencia de descargas Wikisource ante límites temporales

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Estado:** cambio implementado en rama de trabajo; validación CI pendiente.

## Problema observado

La adquisición fijada de Wikisource usa páginas y revisiones exactas. El diagnóstico de la ejecución del 14 de diciembre registró respuestas HTTP 429, y el reintento anterior usaba esperas lineales fijas. Además, el cliente de adquisición fijada hacía las solicitudes mediante un proceso `curl` síncrono, mientras que el preparador ya disponía de una política de reintento HTTP dentro del proceso.

## Cambio realizado

- El descargador fijado reutiliza `fetchWikisourceResponse` y mantiene el HTTPS de origen, las redirecciones limitadas al mismo host, los pins exactos de página/revisión, la validación de licencia y los límites de bytes.
- Las respuestas 429, 500, 502, 503 y 504 respetan `Retry-After` tanto en segundos como en fecha HTTP.
- Cuando el servidor no publica `Retry-After`, se usa backoff exponencial.
- La espera indicada por el servidor queda limitada a 180 segundos por intento; la descarga aplica un timeout nuevo de 90 segundos a cada solicitud y permite cinco intentos.
- Los errores temporales de red y timeout son reintentables. Un desajuste de pageId, revisionId, título o licencia no se transforma en un éxito ni se omite.
- El runner admite ahora un cliente de descarga asíncrono, conservando los clientes síncronos usados por pruebas existentes.

## Pruebas incorporadas

- Retry-After numérico, con tope de espera.
- Backoff exponencial cuando una respuesta 503 no incluye Retry-After.
- Retry-After en formato HTTP-date, usando reloj inyectado.
- La prueba de adquisición fijada ejecuta su cliente HTTP de prueba de forma asíncrona.

## Qué no demuestra ni resuelve esta tanda

Este cambio mejora la recuperación ante limitación temporal; no añade obras, no aumenta la cobertura de variantes y no acredita que el texto descargado haya entrado al optimizador. Si Wikisource sigue devolviendo un error permanente después de los reintentos, la adquisición fijada sigue fallando cerrada. El workflow raíz también exige el manifiesto completo antes de entrenar; permitir continuar con Wikisource parcial aunque una página permanezca bloqueada requeriría modificar ese workflow, que está fuera de `2/` y se deja intacto por la instrucción de alcance.

Los corpus Tatoeba CC0, IndicCorpV2 y las otras fuentes conservan sus validaciones y no se atribuye a este cambio un incremento de calidad neuronal. La evidencia de entrenamiento debe continuar identificando por separado documentos adquiridos, documentos preparados y muestras realmente consumidas por el optimizador.

## Próxima comprobación

CI debe ejecutar las nuevas pruebas y el workflow de adquisición/entrenamiento externo. Solo se actualizará el estado de adquisición con el número de páginas preparadas y el recibo real del optimizador que publique esa ejecución.
