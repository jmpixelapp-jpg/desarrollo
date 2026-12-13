# DATA-30 — corrección del formato de títulos del catálogo Common Voice v27

**Fecha:** 2026-12-13  
**Ámbito:** exclusivamente `2/`  
**Estado:** corrección propuesta en PR #771; validación contra el catálogo real pendiente.

## Evidencia del fallo

El recibo previo del descubrimiento examinó 139 filas y excluyó las 139 por `wrongReleaseOrTitle`. El parser solo admitía el prefijo largo `Common Voice Scripted Speech 27.0 - `.

La documentación pública de la API de Mozilla muestra que el campo `name` también puede usar títulos compactos, por ejemplo `CV 22 Greek`. El filtro anterior no reconocía ese formato. Fuentes:
- https://mozilladatacollective.com/api-reference/docs
- https://common-voice.github.io/common-voice-docs/en/datasets/

## Cambio propuesto

- Reconocer el formato largo `Common Voice Scripted Speech 27.0 - ...`.
- Reconocer los formatos compactos `CV 27 ...` y `CV 27.0 ...`.
- Mantener la coincidencia exacta de versión; `CV 26` y `CV 27.1` continúan excluidos.
- Mantener la validación existente de CC0-1.0, tarea ASR, formato MP3, identidad/URL oficial y locale exacto.
- No inferir variantes regionales a partir del título.

## Validación y límites

Se añadieron pruebas unitarias para los dos formatos admitidos y para versiones no admitidas. El workflow de catálogo está configurado para ejecutarse en `push` a `main` o por despacho manual; el resultado de ejecución focalizada contra el catálogo real todavía no existe para este cambio.

El catálogo público es consultable sin autenticación; la API exige autenticación para crear la sesión de descarga. Por ello esta corrección mejora el descubrimiento de metadatos, pero no elimina los requisitos de acceso que Mozilla aplique a la descarga de cada dataset.

**No se declara todavía ningún dataset nuevo adquirido ni ningún aumento de muestras de entrenamiento.**
