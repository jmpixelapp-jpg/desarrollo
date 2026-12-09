# DATA-194 — Aceleración segura de adquisición Wikisource

**Fecha:** 2026-12-09  
**Área:** 2 — DATA-30  
**Estado:** cambio aplicado; la validación automatizada debe confirmar el siguiente ciclo.

## Problema

La adquisición fijada de 35 obras ejecutaba dos peticiones HTTPS por obra y esperaba tres segundos entre peticiones. El retardo fijo podía sumar aproximadamente 204 segundos de espera deliberada, además del tiempo de red, antes de preparar los documentos.

## Corrección

Se redujo el intervalo predeterminado a un segundo entre peticiones. Se mantienen:
- Descarga HTTPS desde el dominio Wikisource correspondiente al idioma.
- Pines exactos de pageId y revisionId, título y licencia antes de aceptar cada texto.
- Reintentos y límites de tiempo/tamaño de curl.
- Snapshot privado en el runner; el informe agregado no contiene textos.
- Validación de las 35 obras, 30 idiomas, atribución y uso train-only.

El intervalo es configurable mediante la opción interna `delayMs`; las pruebas que inyectan su propio intervalo conservan su comportamiento.

## Efecto esperado y límites

Para 35 páginas, la espera fija se reduce aproximadamente de 204 a 68 segundos (ahorro esperado cercano a 136 segundos), sin contar latencia de red ni reintentos. No se omite ninguna obra ni validación. El cambio solo acelera adquisiciones futuras; no modifica una ejecución que ya esté en curso.

## Verificación pendiente

La suite `2/tests/run-wikisource-pinned-public-seed.test.mjs` debe pasar y el siguiente entrenamiento debe confirmar la adquisición de 35/35 páginas y el consumo efectivo de muestras Wikisource. No se declara entrenamiento completado por el mero cambio del intervalo.


## DATA-195 — descarga concurrente por edición (2026-12-09)

Se eliminó el cuello de botella de procesar las 35 páginas de forma globalmente secuencial. El ejecutor agrupa por edición Wikisource y descarga hasta seis ediciones distintas en paralelo; dentro de cada servidor mantiene la secuencia metadatos → validación de pageId/revisionId/licencia → HTML de revisión, con el intervalo de cortesía configurable de un segundo. El cliente curl ahora es asíncrono para que la concurrencia sea real y tiene un límite de proceso de 200 segundos. No se omiten páginas, pins, reintentos, atribución, separación train-only ni staging privado. La regresión usa dos ediciones y comprueba concurrencia efectiva, orden de validación y salida agregada sin texto fuente. El ahorro exacto depende de latencia y reintentos; se medirá en el siguiente workflow, no se presume.
