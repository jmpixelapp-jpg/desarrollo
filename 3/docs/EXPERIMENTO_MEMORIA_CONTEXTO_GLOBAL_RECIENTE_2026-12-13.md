# COMPRENSIÓN-30 — cobertura global y reciente del contexto previo

**Fecha:** 2026-12-13  
**Rama:** `main`  
**Estado:** estrategia implementada y cubierta por pruebas unitarias; workflow #2832 completó el baseline, pero DATA-77 no es apto para la ablación porque no contiene metadatos de continuidad. No se ejecutó una comparación de modelos.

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

## Elegibilidad de datos y decisión experimental

La función `annotateArea2OriginalWriting` produce ocho ejemplos por escrito con un `workId` por documento, pero no añade `continuityId`, `sequenceIndex` ni `sequenceOffset`. Por tanto, `buildContinuityContexts` no recibe historial previo en DATA-77 y ambas estrategias producirían la misma entrada. Ejecutar dos candidatos aquí sería un experimento inválido.

El primer run #2829 ejecutó por error ambos candidatos antes de añadir la comprobación de elegibilidad. Sus métricas de test fueron exactamente idénticas en las ocho tareas, confirmando que DATA-77 no aportó historial previo a ninguna entrada; esa ejecución no constituye una comparación válida. El script ahora cuenta ejemplos con continuidad y ejemplos que realmente tienen un fragmento previo. En workflow #2832 encontró 0/3.686 ejemplos con continuidad y 0 con historial previo; entrenó un solo baseline `recent-tail-v1` y marcó la ablación como `not-applicable-no-prior-context`. Solo habilitará dos candidatos cuando train contenga continuidad real.

- DATA-77: 1.940 escritos originales, 3.686 train, 1.496 calibration, 10.368 test, cero ejemplos externos.
- No se crean ni se incorporan capítulos sintéticos. Los tests de unidad solo verifican la selección de tokens; no constituyen entrenamiento ni evaluación narrativa.
- Workflow #2832: 3.066/3.066 pruebas aprobadas; entrenamiento, auditoría de procedencia, publicación agregada y limpieza privada completados. RNN 0.7.0 conservó exactamente el baseline F1 weak-label anterior (memoria 0, causalidad 0,0782); no hay mejora de comprensión.
- Cuando haya un paquete real de secuencias con derechos comprobados y metadatos de continuidad, calibration seleccionará y ambos candidatos se evaluarán una vez en el mismo test.

## Validación

- Pruebas de muestreo: la estrategia nueva debe incluir tokens antiguos y recientes sin exceder el presupuesto.
- Prueba de entrenamiento: la estrategia registrada debe alterar los vectores/representaciones y las cabezas entrenadas con continuidad.
- CI Área 3, suite completa, auditoría de procedencia y eliminación del checkpoint privado.
- Todas las métricas son weak-label; no son gold humano ni demuestran comprensión.

## Límites

Esta ablación solo corrige la cobertura del contexto previo. El entrenamiento sigue reiniciando el estado oculto para cada ejemplo, mientras que la inferencia acumula estado capítulo a capítulo. Esa discrepancia permanece como siguiente problema técnico, no se considera resuelta por este cambio.

## Inventario de datos de continuidad disponible en main

Se revisaron metadatos, sin descargar ni procesar textos fuente adicionales:

- DATA-95: 97 microcrónicas independientes, una por tag; no son capítulos de una obra.
- DATA-105: 97 relatos independientes, uno por tag; tampoco constituyen secuencias.
- LitBank: muestra licenciada CC BY 4.0 y obra subyacente revisada para Brasil/EE. UU., pero solo incluye el capítulo 1 de una obra; no satisface el requisito de secuencias multicapítulo.
- Manifiesto Wikisource de intake: 35 páginas y 35 títulos/obras, sin `workId`, `chapterOrder` ni metadatos de continuidad. El catálogo de pins declara `trainingAuthorized=false`, `sourceTextDownloaded=false` y revisión pendiente de licencia por página; no es admisible para entrenamiento.
- El parser DATA-207 aparece documentado en otra rama, no en main; no se importa ni se usa.

El entrenador externo existente exige al menos dos fragmentos ordenados por obra en train, calibration y test, además de diversidad entre obras. No se relajan esos requisitos ni se infiere continuidad a partir de títulos parecidos.

## Decisión

Conservar `recent-tail-v1` como default. `global-plus-recent-v2` queda disponible como estrategia experimental, no como mejora demostrada. No se promueve ningún checkpoint. El siguiente paso es localizar o admitir legalmente secuencias narrativas reales con capítulos y procedencia verificable; sin ellas, investigar el estado recurrente incremental solo con pruebas de software y sin afirmar aprendizaje de memoria.
