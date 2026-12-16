# DATA-30 — límite de fallback de adquisición Wikisource (2026-12-16)

## Cambio

El entrenador multifuente nativo de Área 2 solo puede omitir Wikisource ante indisponibilidad HTTP transitoria o errores de transporte reconocidos. La clasificación está aislada en `scripts/wikisource-optional-source-fallback.mjs`.

Se consideran transitorios HTTP 408, 425, 429 y 5xx. Los estados 400, 401, 403, 404, 405, 410 y 422 no habilitan fallback: pueden señalar configuración/acceso incorrecto o la desaparición de una página/revisión fijada. Los códigos de transporte admitidos incluyen `ECONNRESET`, `ETIMEDOUT`, `EAI_AGAIN` y `UND_ERR_SOCKET`.

## Fallos que detienen la ejecución

No se convierten en advertencias ni permiten entrenar silenciosamente sin Wikisource:

- manifiesto ausente, malformado o incompatible;
- revisión o página distinta del pin aprobado o ya no disponible (incluido HTTP 404);
- errores de autenticación/autorización o solicitud mal formada;
- licencia o evidencia de derechos inconsistente;
- redirección fuera del origen HTTPS permitido;
- texto inválido, UTF-8/Unicode, hash o calidad no aceptable;
- catálogo de idioma/variante incoherente;
- admisión vacía o sin documentos únicos autorizados.

La omisión por indisponibilidad transitoria sigue siendo posible si otras fuentes admitidas están disponibles. Tatoeba e IndicCorpV2 conservan sus propias validaciones.

## Pruebas

`tests/wikisource-optional-source-fallback.test.mjs` cubre estados HTTP transitorios y no transitorios, códigos de transporte, errores de integridad, pins, derechos, calidad y configuración local.

## Límites de evidencia

Esta corrección endurece el control de flujo; no descarga ni prepara corpus, no aumenta muestras consumidas, no ejecuta entrenamiento y no demuestra mejora neuronal. La validación final depende de GitHub Actions.

## Validación de reanudación BPE

CI encontró una prueba existente que solicitaba seis épocas aunque los optimizadores BPE aceptan de una a cuatro por ejecución. La regresión de checkpoint ahora compara entrenamiento ininterrumpido de cuatro épocas con una ejecución reanudada desde la época dos hasta la cuatro. Se preserva la comparación exacta de pesos y pérdidas, sin cambiar el límite operativo del optimizador. Esta corrección es independiente de la política de fallback de Wikisource.
