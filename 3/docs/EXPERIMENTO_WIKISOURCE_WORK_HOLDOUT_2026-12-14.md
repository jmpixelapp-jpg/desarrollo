# Experimento COMPRENSIÓN-30 — Wikisource externo con holdout por obra

**Fecha:** 2026-12-14  
**PR:** #799 — separar evaluación narrativa externa por obra  
**Estado:** primera ejecución externa completada sobre la release inicial de 35 páginas; release ampliada a 45 páginas admitida en revisión, pero su nuevo entrenamiento/evaluación sigue pendiente. No se demuestra mejora neuronal. PR permanece draft.

## Problema

El flujo anterior asignaba todas las obras Wikisource a entrenamiento y verificaba cero ejemplos de evaluación externos. Eso no medía generalización a obras no vistas. Además, el corpus DATA-77 está clasificado como AI-assisted/sintético en el proyecto; este experimento lo excluye completamente del entrenamiento, calibración y evaluación.

## Hipótesis

Entrenar el RNN propio con narraciones reales y licenciadas, divididas por obra completa, puede aportar continuidad de secuencia y evidencia narrativa más representativa que los escritos independientes del corpus de proyecto. Una obra externa retenida para calibración y otras obras retenidas para test permiten seleccionar hiperparámetros sin contaminar la prueba.

## Datos y admisibilidad

- Fuente: manifiesto Wikisource fijado por página/revisión.
- Inventario inicial evaluado: 35 páginas, 30 idiomas base, 33 obras.
- Release ampliada en el manifiesto actual: 45 páginas, 30 idiomas base y 34 obras; 44 transcripciones CC BY-SA 4.0 y una CC BY-SA 3.0, con atribución y share-alike preservados.
- La ampliación bengalí añade diez capítulos ordenados de una misma obra (`বড়দিদি`) y una página independiente de otra obra (`দুর্গেশনন্দিনী`): son dos obras bengalíes, no once. Esto aporta secuencia multicapítulo al train/test según el split por obra, pero todavía no alcanza tres obras independientes en bengalí para train/calibration/test dentro de ese idioma.
- Revisión: evidencia asistida por IA por obra/jurisdicción; no es certificación legal ni revisión humana independiente.
- Privacidad: staging privado, pin/checksum por página, filtro de correo/teléfono y eliminación del texto fuente al terminar.
- No se añaden textos al repositorio. Las anotaciones son weak labels propias, nunca gold humano.

## Particiones

- Agrupar capítulos y fragmentos por identidad de obra.
- Para idiomas con más de una obra, mantener al menos una obra completa en train.
- Retener la obra elegible de mayor longitud para calibration; retener las demás obras elegibles para test.
- No permitir que una obra aparezca en más de un split.
- Los recuentos de la ejecución inicial (30 train, 1 calibration, 2 test) corresponden exclusivamente a la release de 33 obras. Para la release ampliada de 34 obras, usar solo los recuentos del siguiente informe de workflow; no extrapolar los splits anteriores.
- El experimento externo cubre 30 idiomas base y 30 tags exactos disponibles; no se afirma cobertura de 97 variantes regionales.

## Modelo y condiciones

- Motor: RNN neuronal propio de ocho cabezas (character, memory, event, dialogue, reference, temporal, causal, coherence).
- Modo: `COMPRENSION30_EXTERNAL_ONLY=true`; no leer shards ni etiquetas de DATA-77.
- Semilla: 3012026.
- Token size: 24; hidden size: 16; learning rate: 0,025; gradient clip norm: 1000; class-loss exponent: 0,5.
- Dos épocas por perfil candidato; máximo de tokens calculado por el presupuesto de operaciones.
- Si existen ejemplos de continuidad con historial previo, comparar recent-tail-v1 y global-plus-recent-v2 usando únicamente calibration para seleccionar. Después de fijar la selección, evaluar ambos candidatos en el test predefinido y reportar ambas métricas; el test no cambia la selección.

## Evaluación y límites

Registrar ejemplos/obras por split, ejemplos realmente consumidos, grupos de continuidad, ejemplos con contexto previo, soporte positivo por tarea, recall/F2/balanced accuracy y resultados por idioma/variante en test.

Las etiquetas son débiles y se derivan de reglas propias sobre texto real. El test mide concordancia con esas reglas en obras no vistas; no demuestra comprensión humana. La cobertura externa no equivale a 30 idiomas/97 variantes. No declarar mejora frente al baseline DATA-77 porque la distribución de entrenamiento es distinta; primero establecer el baseline externo-only bajo el mismo split.

## Resultados observados — ejecución 49199281863

- Estado del workflow: éxito. Adquisición, derechos, privacidad, particiones, paquete externo, entrenamiento RNN y evaluación completados. Versión del motor en esta ejecución: 0.7.0; la siguiente ejecución incorpora telemetría de diversidad de contexto y versiona el motor como 0.8.0.
- Modo verificado: `AREA2-ADMITTED-EXTERNAL-NARRATIVE-ONLY`; `documentsRead=0`; no se cargó DATA-77 ni hubo ejemplos `project-original`.
- Obras: 30 train, 1 calibration y 2 test. Ejemplos: 2.190 train, 171 calibration y 111 test (2.472 en total).
- Continuidad: 30 grupos de obra; 2.004 ejemplos de entrenamiento con contexto anterior. No se añadieron ventanas débiles adicionales (`weakEvidenceWindowsAdded=0`).
- Cobertura: 30 idiomas base y 30 tags exactos (30,93 % de los 97 tags objetivo). Calibration cubrió 1 idioma; test 2 idiomas (zh y th). No se afirma cobertura de variantes regionales.
- Pérdida final: 0,6630. Accuracy weak-label: train 0,7155; calibration pre-umbral 0,4386; calibration tras ajuste de umbrales 0,7719 (in-sample, no independiente); test 0,5135. El score de selección de calibration fue macro-task positive F2 = 0,8411; tampoco es una evaluación independiente porque se usa para selección y ajuste de umbrales.

### Soporte positivo del test por tarea

| Tarea | Ejemplos | Positivos | Recall positivo |
|---|---:|---:|---:|
| Character | 8 | 0 | No evaluable |
| Memory | 16 | 4 | 0,000 |
| Event | 4 | 0 | No evaluable |
| Dialogue | 18 | 4 | 1,000 |
| Reference | 18 | 3 | 1,000 |
| Temporal | 5 | 0 | No evaluable |
| Causal | 37 | 14 | 0,786 |
| Coherence | 5 | 0 | No evaluable |

Recall perfecto en Dialogue/Reference se apoya en solo 4/3 positivos. Memory falla en los cuatro positivos disponibles. Character, Event, Temporal y Coherence no tienen positivos en test y no pueden considerarse validadas. Solo Causal alcanza el mínimo operativo de cinco positivos; Memory, Dialogue y Reference quedan por debajo y sus recalls son inestables. Ninguna de las ocho tareas puede declararse validada de forma suficiente con este test. Accuracy por idioma: zh 0,4727 (55 ejemplos), th 0,5536 (56 ejemplos).

La calibración cubrió un solo idioma, mientras el test cubrió zh y th. En memoria, el ajuste de calibration recuperó 11/12 positivos (recall 0,917), pero en test recuperó 0/4 (recall 0); el umbral calibrado no se transfirió a los idiomas retenidos. Por tanto, los umbrales por tarea aprendidos en calibration se transfirieron a idiomas ausentes de esa partición; el resultado mide también esa transferencia, pero no constituye calibración específica para zh/th. La nueva telemetría `thresholdTransfer` registra explícitamente este desajuste sin permitir ajustar umbrales con test. Para obtener train, calibration y test por obra dentro de cada idioma se necesitan al menos tres obras independientes y licenciadas por idioma (90 como mínimo para 30 idiomas), antes de aspirar a una evaluación 30/97 equilibrada.

### Ablación de contexto

`recent-tail-v1` y `global-plus-recent-v2` obtuvieron exactamente las mismas métricas de calibración, test y estadísticas de optimización. `recent-tail-v1` fue seleccionado por empate; no hay evidencia de mejora por cobertura global. La ejecución siguiente incorpora telemetría de diversidad real de tokens para determinar si las dos estrategias alimentan secuencias distintas al RNN. También registra tareas con menos de cinco positivos en test como soporte insuficiente, sin convertirlas en validación.

## Decisión

La adquisición, los derechos, la privacidad, el aislamiento por obra y el entrenamiento externo-only quedaron validados. Sin embargo, la evidencia weak-label es parcial y no demuestra mejor comprensión narrativa. No integrar ni anunciar una mejora neuronal demostrada. Mantener la PR en draft.

Siguiente paso técnico:
1. Medir la diversidad efectiva de tokens entre las dos estrategias de contexto; si es cero, corregir la representación/ventana antes de repetir la ablación.
2. Ampliar obras reales licenciadas para obtener positivos de test en las ocho tareas y más idiomas, sin seleccionar datos usando el test actual.
3. Investigar Memory: recall 0/4 en la prueba externa; priorizar recuperación de personajes/hechos y cambios de estado a través de fragmentos.
4. Repetir comparación con particiones fijas, calibración independiente y el mismo test, reportando weak-label por separado de gold humano.


## Release ampliada pendiente de evaluación — 2026-12-14

El manifiesto actual fija la release `2026-12-14-bn-borodidi-45-pages-30-languages-34-works` (schema 1.1.0). La revisión de derechos por obra está registrada como asistida por IA; no equivale a certificación jurídica independiente. La ampliación contiene diez capítulos consecutivos de `বড়দিদি` (una sola obra) y una página de `দুর্গেশনন্দিনী` (segunda obra bengalí). No se deben contar capítulos como obras independientes ni repartir capítulos de una misma obra entre train/calibration/test.

La ejecución de entrenamiento activa durante la actualización de esta nota utiliza una revisión anterior del manifiesto y no constituye evaluación de esta release ampliada. El nuevo workflow sobre el HEAD actual quedó cancelado/pendiente por concurrencia con esa ejecución anterior; se necesita una ejecución completa sobre la release 45/34 antes de publicar métricas nuevas. La suite Area 3 del HEAD `7d2c9f1` sí completó 3.073 pruebas con cero fallos. El test integral de Área 2 también reportó una inconsistencia ajena a este motor: diez capítulos bengalíes ya admitidos siguen apareciendo en la cola metadata-only de candidatos pendientes. No se ha relajado esa salvaguarda ni se ha alterado la carpeta 2 desde Área 3.
