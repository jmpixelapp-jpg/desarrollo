# DATA-30 — límite de fallback de adquisición Wikisource (2026-12-16)

## Cambio

El entrenador multifuente nativo de Área 2 solo puede omitir Wikisource cuando la solicitud a la fuente falla por HTTP o por un error de transporte transitorio reconocido. La clasificación se encuentra aislada en `scripts/wikisource-optional-source-fallback.mjs`.

La capa de adquisición ya reintenta errores transitorios antes de devolver el error. El clasificador admite respuestas HTTP no satisfactorias (4xx/5xx) y códigos de transporte explícitos como `ECONNRESET`, `ETIMEDOUT`, `EAI_AGAIN` y `UND_ERR_SOCKET`.

## Fallos que ahora detienen la ejecución

No se convierten en advertencias ni permiten entrenar silenciosamente sin Wikisource:

- manifiesto ausente, malformado o incompatible;
- revisión o página distinta del pin aprobado;
- licencia o evidencia de derechos inconsistente;
- redirección fuera del origen HTTPS permitido;
- texto inválido, UTF-8/Unicode, hash o calidad no aceptable;
- catálogo de idioma/variante incoherente;
- admisión vacía o sin documentos únicos autorizados.

La omisión por indisponibilidad de Wikisource sigue siendo posible si otras fuentes admitidas están disponibles. Tatoeba e IndicCorpV2 conservan sus propias validaciones; este cambio no altera sus datos ni su política de entrenamiento.

## Pruebas

`tests/wikisource-optional-source-fallback.test.mjs` verifica HTTP, códigos transitorios, errores de integridad, pins, derechos, calidad y configuración local. La suite del proyecto descubre automáticamente los archivos `.test.mjs`.

## Límites de evidencia

Este cambio es una corrección de control de flujo y seguridad de adquisición. No descarga ni prepara corpus, no aumenta muestras consumidas, no ejecuta entrenamiento y no demuestra mejora neuronal. La validación final depende de los workflows de GitHub Actions de esta rama/PR.
