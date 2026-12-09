# DATA-221 — entrenamiento autoregresivo con Tatoeba CC0 verificado

**Fecha:** 2026-12-09  
**Área:** 2 — DATA-30 / motor neuronal propio  
**Estado:** workflow actualizado; adquisición y entrenamiento real pendientes de CI.

## Problema

El smoke workflow de modelo autoregresivo entrenaba únicamente con los documentos propios de DATA-77, aunque el entrenador ya aceptaba un feed Tatoeba CC0 externo y privado. La ejecución era útil como baseline, pero no satisfacía la prioridad de incorporar corpus externo autorizado al entrenamiento real.

## Corrección

El workflow `.github/workflows/area2-autoregressive-neural-lm-smoke.yml` ahora:

1. Descarga el export oficial `sentences_CC0.csv` de Tatoeba.
2. Usa el snapshot fijado `2026-12-08` y exige SHA-256 `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`.
3. Exige exactamente 86.954 registros CC0-1.0, 20 idiomas, y ausencia de audio e identificadores de hablantes.
4. Pasa el JSONL preparado y su recibo al entrenador autoregresivo mediante variables de entorno privadas.
5. Comprueba que los 86.954 registros externos se suman a DATA-77 exclusivamente en train, sin alterar calibration/test.
6. Elimina staging, checkpoints e informes privados al terminar.

El entrenador mantiene las particiones DATA-77: development=train, validation=calibration y test=held-out. Tatoeba no se usa para calibración ni evaluación.

## Naturaleza de los datos

- DATA-77: escritos originales del proyecto.
- Tatoeba: frases humanas de terceros, licencia CC0-1.0, entrenamiento auxiliar únicamente.
- No se mezclan con el inventario de escritos originales DATA-30 ni con datos de evaluación.

## Validación y límites

La adquisición anterior de Tatoeba CC0 ya verificó 86.954 frases en 20 idiomas; este cambio hace que el workflow autoregresivo las consuma directamente. La ejecución de CI de esta rama debe confirmar el entrenamiento integrado y sus métricas. No se atribuye cobertura externa a los 30 idiomas: los 10 restantes siguen cubiertos solo por DATA-77 en este feed. No se afirma comprensión narrativa ni elegibilidad para producción.

## Próximos pasos

1. Ejecutar CI y registrar documentos efectivos, OOV, cross-entropy, perplexity y exactitud por idioma/tag.
2. Incorporar Wikisource solo tras validar cada obra, edición y licencia de transcripción; mantener esos ejemplos train-only.
3. Añadir fuentes externas CC0 adicionales para los 10 idiomas no presentes en Tatoeba.
4. Mejorar evaluación externa por obra sin contaminación entre train y test.
