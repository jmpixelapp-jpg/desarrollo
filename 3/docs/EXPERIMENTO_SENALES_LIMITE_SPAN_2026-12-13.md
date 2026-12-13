# Experimento COMPRENSIÓN-30 — señales explícitas de límite entre spans

**Fecha:** 2026-12-13  
**Rama:** `research/comprension30-span-boundary-signals-20261213`  
**Base:** PR #776, commit `b9545e3de01dd8478c7dd2d89aaf8ba3f30aeb5b`  
**Estado:** implementación y pruebas de contrato añadidas; CI de Área 3 aprobada; integración transversal y evaluación narrativa pendientes.

## Problema observado

El encoder recurrente conservaba el estado entre spans/capítulos, pero concatenaba sus secuencias de tokens sin introducir una señal estructural de frontera. Por tanto, el modelo recibía el mismo flujo de tokens para dos spans consecutivos y para un texto plano equivalente concatenado, aunque en la narración los spans tienen límites que pueden coincidir con cambios de capítulo, escena o unidad discursiva.

La memoria persistente por sí sola no informa al RNN de que comenzó una nueva unidad narrativa.

## Hipótesis

Introducir un token estructural reservado antes de cada span posterior al primero permite al RNN aprender una transición de estado condicionada por el límite, diferenciando el flujo segmentado de una concatenación textual plana. Esto podría mejorar continuidad y recuperación cuando la segmentación de origen aporta estructura narrativa útil.

La hipótesis no afirma que el marcador represente por sí mismo un capítulo, escena o evento: la semántica de la segmentación depende del contrato de entrada y debe evaluarse por separado.

## Cambio funcional

Se añade `<narrative-span-boundary>` como token reservado y se inserta antes de cada span posterior al primero. El tokenizador conserva ese marcador como una unidad atómica también cuando una obra serializada contiene el marcador explícito, permitiendo comparar la inferencia de una sola secuencia con la inferencia incremental sin perder paridad.

1. entrenamiento recurrente multitarea por obra;
2. reconstrucción de estados al reentrenar las ocho cabezas;
3. inferencia incremental mediante `advanceMemory`;
4. replay de secuencias para BPTT impulsado por pérdida de recuperación;
5. reconstrucción de contexto para calibración y evaluación, procesando los spans originales en orden en vez de aplanarlos en una sola cadena;
6. preflight del presupuesto acumulado de inferencia de toda la obra, contando los centinelas de idioma/variante una vez y cada marcador de frontera, antes de ejecutar los spans.

El primer span conserva los centinelas de idioma/variante sin añadir un límite inicial. Los límites posteriores se incluyen en el conteo de tokens, el presupuesto de operaciones y el horizonte BPTT porque forman parte del flujo recurrente real.

Se incrementa la identidad de arquitectura a v13 para impedir que checkpoints entrenados sin esta señal se interpreten como si la hubieran procesado. Los estados y vectores antiguos deben recodificarse; no se reutilizan como compatibles.

## Archivos modificados

- `3/src/narrative-neural-sequence-engine.ts`
- `3/tests/narrative-neural-memory-retrieval.test.mjs`
- `3/tests/narrative-neural-sequence-engine.test.mjs`

Este documento registra el experimento; no se han incorporado corpus ni textos de terceros.

## Datos y particiones

La nueva prueba utiliza exclusivamente fixtures sintéticos marcados `synthetic-test` y `synthetic-fixture`, con `allowSyntheticTestData=true`, para comprobar el contrato de software. No son entrenamiento de producción, calibración, evaluación narrativa ni evidencia humana gold.

No se han leído ni procesado los 29 archivos históricos en cuarentena. No se ha descargado ni incorporado corpus externo.

## Verificación

Durante la auditoría de paridad se detectó que `buildContinuityContexts` conservaba el contexto previo como texto concatenado y tres rutas (calibración, evaluación weak-label y evaluación holdout) lo pasaban a `advanceMemory` como un único bloque. Se añadió `spansById` y un recorrido común que procesa cada span secuencialmente; así la evaluación recibe los mismos marcadores que entrenamiento e inferencia incremental. Se eliminaron además los buffers concatenados `textsById`/`priorTextsById` que ya no deben alimentar al encoder, evitando duplicar memoria y reduciendo el riesgo de reintroducir accidentalmente el camino aplanado.

Una segunda auditoría detectó que el límite de operaciones se aplicaba individualmente a cada llamada `advanceMemory`; al procesar una obra span por span, una secuencia enorme podía superar el presupuesto total aunque cada capítulo estuviera individualmente bajo el máximo. Se añadió `estimateNarrativeNeuralMemorySpanCost`, que calcula tokens y operaciones sobre la secuencia completa, incluye los dos centinelas iniciales y los marcadores posteriores, y rechaza la obra antes de ejecutar cualquier span si supera `NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS`. La misma estimación se utiliza como preflight en el recorrido de evaluación.

La prueba añadida compara dos ejecuciones sobre el mismo encoder y los mismos textos:

- dos llamadas consecutivas a `advanceMemory`, que representan dos spans de una misma continuidad;
- una llamada con el texto plano concatenado.

Exige que la secuencia segmentada produzca dos spans, que la inferencia incremental coincida exactamente con la obra serializada que contiene el mismo marcador reservado y que ambas difieran del texto aplanado sin frontera. Esto conserva la verificación de que los centinelas de idioma/variante se aplican una sola vez y detecta que la señal estructural participa en la inferencia.

**Verificado en HEAD `202e291473e4964cd0a1e637b7f9ff77bdc50666`:**

- Área 3: SUCCESS; typecheck/build y 3.114 pruebas, 3.110 PASS, 0 FAIL y 4 omitidas (workflow `49095408236`).
- Integración Área 2–3: SUCCESS (workflow `49095408132`).
- Integración transversal Áreas 1–2–3: SUCCESS (workflow `49095408141`); compilación independiente de las tres áreas, auditorías de paquetes lingüísticos, suites de Área 1 (2.445/2.445), Área 2 (1.489/1.489), Área 3 (3.110 PASS, 0 FAIL, 4 omitidas) y 34/34 pruebas de integración real.

El primer intento previo había detectado dos contratos obsoletos; no se relajaron las pruebas y se corrigieron sus expectativas para la nueva señal de frontera. La prueba posterior verifica que la secuencia serializada con marcador y la lectura incremental producen exactamente el mismo estado, mientras que el texto aplanado sin marcador produce otro estado.

**Pendiente:** realizar ablación con datos admisibles y particiones por obra; evaluar en secuencias humanas/licenciadas y gold independiente; medir resultados por tarea, idioma y variante. La CI valida el software y los contratos, no demuestra mejora de comprensión.

## Métricas y límites

No hay métricas anteriores/posteriores de comprensión narrativa porque no hay un conjunto longitudinal independiente y adjudicado disponible para este experimento. No se ha entrenado un checkpoint de producción. No se afirma una mejora neuronal demostrada.

La prueba de estado distinto solo valida el contrato de representación; no demuestra que el marcador mejore precisión, recall, F1, causalidad, temporalidad, memoria de personajes ni generalización entre idiomas/variantes. Una prueba adicional valida el cálculo de coste de dos spans y que el límite acumulado rechaza dos spans individualmente válidos cuya suma excede el presupuesto. Esto es una garantía de seguridad/coste, no una métrica de comprensión.

## Criterio de decisión

- **Conservar provisionalmente** si typecheck, tests y CI pasan y el replay BPTT coincide con la secuencia de inferencia.
- **No declarar mejora de comprensión** hasta una ablación controlada con obras humanas/licenciadas admisibles, gold independiente, misma semilla/particiones y resultados por tarea e idioma/variante.
- **Siguiente paso:** ejecutar auditoría de paridad de secuencia completa (train → adapter → joint BPTT → post-update re-encoding) y después la ablación segmentado frente a aplanado sobre datos elegibles, sin usar test para ajustar.

## Procedencia y derechos

No se introducen nuevos datos. Los fixtures se limitan a pruebas de software. Cualquier futura fuente externa requiere revisión individual de licencia, titularidad, finalidad, privacidad, procedencia, release y hash según `3/docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`. Los 29 archivos históricos en cuarentena permanecen bloqueados.


## Extensión de evaluación: distancia de evidencia (2026-12-13)

Se añade `NarrativeMemoryRetrievalEngine.evaluateByEvidenceDistance`. Agrupa consultas por distancia entre `querySequenceIndex` y el índice del hecho gold (`1–4`, `5–8`, `9–16`, `17–32`, `33+`) y mantiene las consultas no contestables en un grupo separado. Para cada estrato reutiliza las métricas completas existentes de recuperación, calibración, cobertura y abstención. La distancia se expresa en unidades de `sequenceIndex` suministradas por la fuente; no se interpreta como tokens, palabras ni tiempo transcurrido. La función no modifica puntuaciones ni parámetros del modelo: hace visible si la recuperación empeora con la distancia y evita ocultar los casos sin respuesta dentro de una métrica de hechos contestables. El diagnóstico queda integrado en `rebuildNarrativeMemoryRetrievalAfterEncoderUpdate`, por lo que cada reconstrucción post-BPTT devuelve tanto las métricas agregadas como los estratos por distancia; no depende de una llamada manual separada.

La prueba usa únicamente fixtures sintéticos: verifica límites de estrato, distancia media, separación de no-contestables y rechazo de consultas duplicadas. Es un contrato de evaluación, no evidencia de mejora de memoria ni un resultado sobre narraciones humanas. La prueba y su integración en el informe estándar post-BPTT pasaron CI en HEAD `7feca566841f5440ee5b0a7af84cd48bb690ec0b`: Área 3, 3.115 pruebas (3.111 PASS, 0 FAIL, 4 omitidas); Área 2–3, 1.489/1.489 pruebas de Área 2, 3.115 de Área 3 y 19/19 integraciones reales; integración transversal, 9/9 pruebas de contrato y 34/34 integraciones reales, además de las suites de Área 1 y Área 2. La verificación de distancia usa fixtures sintéticos y valida únicamente la medición y el informe.
