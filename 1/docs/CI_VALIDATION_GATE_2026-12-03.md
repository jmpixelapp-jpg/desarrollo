# Registro de validación de Área 1 — 2026-12-03

Este registro pertenece al commit de ejecución solicitado en `main`.

## Cambios que deben verificarse

1. Runtime multilingüe RUNTIME-30 y normalización/segmentación Unicode existentes.
2. Catálogo UD de cinco variantes (`zh-Hant`, `zh-Hans`, `ja-JP`, `vi-VN`, `th-TH`), con cinco perfiles privados y cuatro bases lingüísticas.
3. Separación train/dev/test, hashes reproducibles, cero texto literal en los perfiles UD y retención exclusivamente temporal en el runner.
4. Importador Common Voice 27.0 que procesa exclusivamente `train.tsv` desde TAR.GZ, incluido el manejo de rutas PAX; audio, validación/test, IDs de hablante, rutas de clips y demografía no se conservan.
5. Suites de regresión del importador, del extractor de archivos y la integración transversal.

## Condiciones para marcar éxito

- No reportar adquisición UD si el workflow no entrega las cinco variantes, sus hashes recalculados y cero reconstrucciones incorrectas.
- No reportar Common Voice adquirido sin un archivo real proporcionado por el titular, con licencia y paquete verificados.
- No marcar RUNTIME-30 aceptado o completo solo por aprobar pruebas técnicas; la revisión gold humana y la paridad multiplataforma siguen siendo puertas separadas.

Este archivo es registro documental y disparador de verificación. No contiene corpus, perfiles ni información sensible.

### Verificación de Common Voice TAR.GZ

El commit de integración de CI añadió la prueba de rutas PAX extendidas al comando `verify:common-voice-archive` y al lote `verify:common-voice-import`. Los filtros de Área 1 Common Voice incluyen ahora `1/docs/**`, el extractor TAR.GZ y ambas pruebas de extracción. Esta revisión debe comprobarse en el workflow posterior a este commit; la documentación por sí sola no cuenta como resultado aprobado.
