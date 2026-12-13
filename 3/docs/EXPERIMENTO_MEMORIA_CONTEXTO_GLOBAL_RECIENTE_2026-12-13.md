# COMPRENSIÓN-30 — cobertura global y reciente del contexto previo

**Fecha:** 2026-12-13  
**Rama:** `main`  
**Estado:** cambio implementado; CI y ablación DATA-77 pendientes.

## Problema observado

La memoria weak-label continúa casi sin recall positivo. El código de `sampleNarrativeContextTokens` reserva hasta un tercio de la ventana para el historial, pero toma únicamente los últimos tokens de `priorContext`. En un ejemplo con muchos capítulos, los hechos antiguos quedan excluidos de la entrada de entrenamiento. La inferencia, en cambio, recorre cada capítulo completo y acumula el estado recurrente.

La ablación anterior de clipping no mejoró comprensión: clip=1 redujo macro-F1 positivo de 0,1985 a 0,1269; el control 1000 fue seleccionado. Por eso se mantiene el clipping desactivado en la configuración ordinaria y se investiga el muestreo de memoria, no más umbrales.

## Hipótesis

Conservar una fracción de evidencia de todo el historial previo, además del tramo reciente, puede aumentar la probabilidad de que los ejemplos de entrenamiento incluyan hechos distantes que deben recuperarse entre capítulos. El presupuesto total de tokens no aumenta.

## Cambio implementado

- Estrategia existente `recent-tail-v1`: conserva los últimos tokens previos.
- Nueva estrategia `global-plus-recent-v2`: divide el presupuesto de historial entre un muestreo uniforme del prefijo antiguo y la cola reciente, preservando el orden.
- El texto objetivo mantiene la política actual de muestreo.
- El entrenamiento registra `priorContextSamplingStrategy`; la estrategia es seleccionable por configuración.
- `recent-tail-v1` permanece como default hasta que calibration/test respalden el cambio.
- Versión del checkpoint: 0.7.0. No cambia la arquitectura de inferencia ni se introducen datos.

## Diseño experimental

Dos candidatos con idénticos datos, semilla 3012026, tokenSize 24, hiddenSize 16, maxTokens 96, dos épocas, learning rate 0,025, ponderación de clase 0,5 y clipping 1000. Solo cambia la estrategia de historial.

- Train: 3.686 ejemplos.
- Calibration: 1.496 ejemplos.
- Test: 10.368 ejemplos.
- DATA-77: 1.940 escritos originales; cero ejemplos externos.
- Calibration selecciona el candidato. Cada candidato se evalúa una sola vez en el mismo test; test no participa en selección.
- Se comparan ocho tareas y 776 celdas tarea/idioma/variante, además de 97 pares idioma/variante.

## Validación

- Pruebas de muestreo: la estrategia nueva debe incluir tokens antiguos y recientes sin exceder el presupuesto.
- Prueba de entrenamiento: la estrategia registrada debe alterar los vectores/representaciones y las cabezas entrenadas con continuidad.
- CI Área 3, suite completa, auditoría de procedencia y eliminación del checkpoint privado.
- Todas las métricas son weak-label; no son gold humano ni demuestran comprensión.

## Límites

Esta ablación solo corrige la cobertura del contexto previo. El entrenamiento sigue reiniciando el estado oculto para cada ejemplo, mientras que la inferencia acumula estado capítulo a capítulo. Esa discrepancia permanece como siguiente problema técnico, no se considera resuelta por este cambio.

## Decisión

Conservar `global-plus-recent-v2` solo si calibration la selecciona y test no muestra regresiones importantes en las ocho tareas ni en idiomas/variantes. Si no, mantener `recent-tail-v1` y estudiar entrenamiento con estado recurrente incremental.
