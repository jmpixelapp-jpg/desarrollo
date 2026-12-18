# DATA-211 — Evidencia narrativa por distancia entre capítulos y confianza de anclas

Fecha: 18-12-2026

## Cambio implementado en Área 2

Esta ampliación profundiza el baseline de recuperación narrativa existente, sin reemplazarlo ni presentarlo como comprensión neuronal.

1. **Ponderación según incertidumbre de las anclas.** Las señales `supported`, `candidate` y `ambiguous` ya no reciben el mismo impulso de ranking. El factor relativo de confianza es 1,0, 0,5 y 0,25, respectivamente; el impulso total continúa limitado por el máximo configurado. La traza conserva la fuente y el estado originales. Una ancla candidata o ambigua nunca se convierte por ranking en una correferencia confirmada.
2. **Evaluación explícita de dependencias entre documentos.** Cada pregunta con evidencia se agrupa por la posición de sus documentos en la secuencia narrativa: `single-document`, `adjacent-documents` o `long-range-documents`. Una brecha de dos o más índices de documento identifica evidencia separada por al menos un documento intermedio.
3. **Desglose por tarea y cobertura.** El reporte añade recall@1/3/5 y MRR por tarea, con filas explícitas de cero ejemplos para los 30 idiomas y los 97 tags canónicos del CLI.
4. **Recuperación completa.** Además del recall medio de spans, se mide si todos los fragmentos de evidencia de una pregunta aparecen a la vez en top-1/3/5. Esto evita contar una recuperación parcial como respuesta con soporte completo.
5. **Distancia narrativa doble.** Se distinguen dependencias locales, dependencias separadas por cinco o más oraciones dentro del mismo documento, capítulos adyacentes y capítulos separados por un documento intermedio o más.



La métrica `completeEvidenceQuestionRecallAt5` es especialmente importante: vale 1 solo si **todos** los spans gold de la pregunta se recuperan en top-5; se reporta también de forma separada para las preguntas multidocumento. La distancia `long-range-within-document` se asigna cuando spans de la misma historia están separados por cinco o más posiciones de oración, aunque pertenezcan a un único archivo.

## Validación incluida

Las pruebas automatizadas añaden dos regresiones:

- Para una misma oración, una ancla `supported` debe impulsar más que una `candidate`, y esta más que una `ambiguous`, manteniendo el estado trazable.
- Una colección de historias fixture separa evidencia de capítulos adyacentes y evidencia con un capítulo intermedio; el evaluador debe informar ambas bandas y el desglose por tarea.

Los fixtures son sintéticos y solo prueban comportamiento del software. No se contabilizan como corpus, etiquetas gold, entrenamiento ni rendimiento lingüístico.

## Evaluación reproducible desde JSONL

El evaluador se puede ejecutar con registros de supervisión narrativa revisados. Recibe el dataset completo para comprobar el aislamiento entre particiones, pero mide exclusivamente `test`; las otras particiones no se usan para ordenar candidatos ni calcular puntuaciones.

```bash
npm run evaluate:narrative-evidence-retrieval -- --records /ruta/narrative-reviewed.jsonl --report /ruta/evidence-metrics.json
```

El CLI carga el catálogo canónico DATA-30, fija los 97 tags esperados y genera un reporte privado sin copiar textos de historias. Incluye filas cero para los idiomas, variantes y tareas ausentes, así como listas explícitas de celdas sin evidencia evaluable. La cobertura cuenta preguntas de test con al menos un span de evidencia revisado, no documentos disponibles ni slots nominales. No confundir cero muestras con cero rendimiento.

## Estado de ejecución y límites

- Implementado: sí, en el ranking y el evaluador de Área 2.
- Pruebas añadidas: sí.
- Ejecución local en este entorno: no disponible; el entorno de trabajo no pudo resolver `github.com` para clonar el repositorio. La validación ejecutable pendiente es CI de la rama/PR.
- Corpus humano revisado añadido: ninguno.
- Feed supervisado nuevo: ninguno; el contrato DATA-200/201 sigue siendo la vía válida para etiquetas revisadas.
- Entrenamiento narrativo ejecutado por este cambio: no.
- Checkpoint generado: no.
- Mejora neuronal o comprensión demostrada: no declarada.

## Próxima integración técnica

Usar estos desgloses como diagnósticos para seleccionar negativos difíciles de entrenamiento del recuperador neuronal: errores por tarea, distancia narrativa e interpretación de evidencia. La optimización solo debe consumir registros `train` revisados; `calibration` selecciona configuración y `test` permanece reservado para evaluación final. La limitación del baseline léxico se mantiene explícita hasta que un modelo entrenado supere la comparación independiente en historias no vistas.

## Evidencia de CI relacionada

La validación de la primera revisión del código DATA-211 se completó en el workflow [Area 2-3 narrative integration](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50314232690), incluyendo compilación, suite de pruebas de Área 2, suite de Área 3 y pruebas de integración 2→3. El commit validado fue `0cd9c382ff35b3b33dbc0a78d90327610d29ffdd`, anterior al añadido posterior del CLI y las filas de cobertura cero; esa extensión posterior requiere su propio CI. La ejecución paralela del baseline DATA-77 se documenta por separado en [el informe diagnóstico](../reports/DATA211_CI_AND_DATA77_DIAGNOSTIC_2026-12-18.md) y no debe atribuirse como mejora causada por DATA-211.



## Corrección DATA-212 — límite de candidatos sin sesgo al inicio

La primera implementación detenía la segmentación al alcanzar `maxCandidatesPerDocument`. En documentos que superaban ese límite, el recuperador solo podía considerar el prefijo y podía perder evidencia situada en capítulos o párrafos finales.

DATA-212 sustituye ese corte por un muestreo determinista y uniformemente espaciado sobre el documento completo cuando se supera el límite. Se conservan el primer y el último segmento (si el límite permite al menos dos), sin consultar spans gold, respuestas esperadas ni particiones de evaluación para elegir posiciones. Para un límite de un único candidato se selecciona el segmento central. El límite de memoria/candidatos por documento se mantiene.

Se añadió una regresión que fuerza un límite de dos candidatos en una historia de cuatro oraciones y exige que la oración final siga siendo elegible. Esta prueba demuestra cobertura posicional del muestreo, no comprensión semántica ni mejora medida en corpus real. El cambio requiere CI propio en esta rama antes de considerarse validado.


## Corrección DATA-213 — presupuesto de memoria del muestreo

La corrección DATA-212 preservaba los extremos del documento, pero primero acumulaba todos los objetos de oración y solo después reducía la lista. Eso mantenía un pico de memoria proporcional al tamaño completo del documento y debilitaba el propósito del límite.

DATA-213 cuenta los segmentos en una primera pasada iterativa y selecciona sus índices de forma determinista; en una segunda pasada materializa únicamente los segmentos seleccionados. La colección de candidatos retenidos queda limitada por `maxCandidatesPerDocument` por documento, sin construir una matriz intermedia con todas las oraciones. La segmentación recorre el texto dos veces, por lo que reduce memoria retenida a cambio de trabajo adicional de CPU.

Se añadió una prueba para el presupuesto mínimo de un candidato, que debe seleccionar la oración central y conservar offsets exactos. Junto con la regresión DATA-212, cubre selección del extremo final y el caso límite de una sola plaza. Son pruebas sintéticas del algoritmo; todavía no hay medición de memoria, latencia ni mejora en un corpus narrativo multilingüe real.


## Optimización DATA-214 — índice de anclas por documento/revisión

La recuperación agrupaba las anclas con un `filter` sobre la lista completa para cada documento. En relatos divididos en muchos documentos, el coste de esa partición crecía como documentos × anclas aunque la mayoría de las anclas perteneciera a otros capítulos.

DATA-214 construye una sola vez un índice por identificador de documento y revisión, y consulta el grupo correspondiente al procesar cada capítulo. Esto reduce la fase de partición de O(D×A) a O(D+A), donde D es el número de documentos y A el número de anclas; la búsqueda de solapamientos con oraciones conserva su recorrido ordenado existente. La clave incluye revisión para impedir mezclar referencias a distintas versiones.

La suite ya contiene casos de relatos con varios capítulos, offsets y anclas verificables; la ejecución CI del nuevo HEAD debe confirmar que permanecen verdes. No se presenta una mejora de latencia medida: aún no se ha añadido un benchmark reproducible.


## DATA-215 — calibración de confianza del modo de respuesta

El clasificador neuronal experimental de modo narrativo producía probabilidades softmax sin calibración posterior. Se añade un ajuste escalar de temperatura en una búsqueda determinista sobre escala logarítmica, minimizando entropía cruzada **solo en la partición `calibration`**. El valor se serializa con los pesos y se aplica en inferencia; modelos anteriores sin ese campo conservan temperatura 1.0.

El reporte conserva métricas de calibración antes/después y métricas finales de test con la temperatura ajustada. La prueba modifica las etiquetas de `test` y comprueba que la temperatura seleccionada no cambia, protegiendo el aislamiento del conjunto final. La temperatura no cambia el orden de clases ni el argmax: calibra la confianza, no corrige por sí sola los errores de clasificación ni aumenta el recall positivo. La métrica por idioma/variante sigue siendo una medida del baseline, no evidencia de comprensión narrativa.

No se ha ejecutado el entrenamiento sobre un corpus nuevo ni se han publicado pesos/checkpoints; los artefactos de entrenamiento continúan guardándose fuera del repositorio. La validación CI del nuevo HEAD queda pendiente.


## DATA-216 — umbral selectivo de respuesta calibrado

La temperatura de DATA-215 calibra la escala de probabilidades, pero no cambia el argmax: por tanto, no corrige por sí sola el sesgo de abstención. DATA-216 añade una política binaria para la clase `answer`: en la partición `calibration` busca el umbral que maximiza el recall de respuestas sujeto a una precisión mínima configurable (por defecto 0,80). La búsqueda usa las probabilidades ya ajustadas por la temperatura y nunca consulta `test`.

En inferencia, si `P(answer)` supera el umbral se emite `answer`; si no, la decisión se toma entre `abstain`, `contradiction` y `continuation`. Si ningún umbral alcanza la precisión mínima, se guarda `null` y se conserva el argmax original. El reporte distingue métricas con argmax, temperatura y política selectiva; registra split, umbral, precisión, recall, falsos positivos y cobertura del punto operativo.

La prueba modifica etiquetas del conjunto `test` y exige que no cambien ni la temperatura ni el umbral. La precisión mínima es una decisión de riesgo, no una garantía universal: con calibración pequeña o desbalanceada puede no existir un punto operativo viable. Debe revisarse la precisión/recall observada en test, por idioma y variante, antes de usar la política. Esta mejora solo cambia la selección del modo de respuesta; no genera el contenido de la respuesta ni demuestra comprensión narrativa.


Los desgloses `testByLanguage` y `testByVariant` aplican la misma temperatura y el mismo umbral seleccionados en `calibration`; no mezclan resultados de argmax sin calibrar con el resultado de la política operativa. Cada grupo conserva matriz de confusión y métricas por clase, para hacer visible si el punto operativo global perjudica una lengua o variante concreta.


## DATA-217 — precisión mínima configurable y auditoría de calibración por grupo

La precisión mínima del umbral `answer` ya no queda fijada únicamente en el código. `trainNarrativeResponseModeHead` acepta `minimumAnswerPrecision` (por defecto 0,80), valida el rango estricto (0, 1] y registra el valor en `configuration`. El CLI admite `--minimum-answer-precision`; el cambio no permite leer ni configurar decisiones desde la partición `test`.

El reporte añade `calibrationByLanguage` y `calibrationByVariant`, aplicando la misma temperatura y el mismo umbral global a cada grupo observado en calibración. Junto con `testByLanguage` y `testByVariant`, esto permite comparar el punto operativo seleccionado con el comportamiento por grupo y descubrir disparidades. No se crean umbrales específicos para grupos con muestras pequeñas: eso sobreajustaría calibraciones escasas. Los grupos ausentes no se interpretan como rendimiento cero.

La prueba cubre un valor configurable, el rechazo de valores fuera de rango y la existencia de métricas por idioma/variante en calibración. Esta ampliación hace visible el riesgo de un umbral global, pero no garantiza precisión mínima en cada idioma ni variante: la restricción se optimiza en el conjunto de calibración agregado. El umbral debe rechazarse para producción si los grupos relevantes no tienen soporte suficiente o muestran errores inaceptables.


## DATA-218 — validación estricta de metadatos del checkpoint

El adaptador de inferencia ahora distingue un modelo antiguo que no contiene metadatos de calibración (temperatura 1, sin umbral, comportamiento compatible) de un modelo nuevo cuyos metadatos sí están presentes pero son inválidos. Rechaza temperatura no positiva/no finita, umbral `answer` fuera de [0, 1] y precisión mínima serializada fuera de (0, 1]. Esto evita que un checkpoint corrupto o editado silenciosamente fuerce respuestas o altere la política de decisión. Se añadieron regresiones para los tres campos. La validación estructural de pesos ya existente permanece.

 
## DATA-219 — barrido lineal-logarítmico del umbral calibrado

El ajuste del umbral de respuesta evaluaba cada umbral recorriendo de nuevo todas las filas de calibración y ejecutando otra vez el pase neuronal. Con N ejemplos, la búsqueda podía requerir O(N²) inferencias. DATA-219 calcula una sola probabilidad por ejemplo, ordena las puntuaciones una vez y barre los umbrales únicos de mayor a menor, incorporando cada fila una sola vez. El coste pasa a O(N log N) por la ordenación y O(N) por el barrido, con memoria O(N).

Las puntuaciones empatadas se incorporan juntas mediante la misma condición probability >= threshold; se conserva la política de desempate (máximo recall, luego precisión y finalmente umbral más alto), el suelo de precisión y el comportamiento cuando ningún umbral cumple. La prueba nueva comprueba consistencia de contadores, recall, precisión y empates repetidos. El cambio no modifica datos, etiquetas, pesos ni el conjunto de test: solo optimiza el ajuste sobre calibration.

La reducción de complejidad se deriva del algoritmo; no se presenta como benchmark de latencia medido. La ejecución de CI para el nuevo commit sigue siendo necesaria.

 
## DATA-220 — shortlist global acotada para relatos multidocumento

La recuperación conservaba todos los candidatos de todos los documentos en una lista global y solo aplicaba `topK` al final. En relatos con muchos capítulos, el límite por documento todavía permitía acumular hasta 500 × el presupuesto por documento. DATA-220 conserva únicamente los mejores `topK` de cada documento y los fusiona con la shortlist global, truncando de nuevo a `topK`. Ningún candidato fuera del top-K local de un documento puede pertenecer al top-K global, por lo que la selección exacta y el desempate determinista se preservan.

El recuento total de candidatos se mantiene por separado y sigue incluyendo todas las oraciones admitidas por los límites por documento. La memoria de la lista global pasa de O(total de candidatos de todos los documentos) a O(topK); durante el procesamiento se mantiene además el presupuesto local de un documento. Se añade una regresión con doce documentos que comprueba el total de 36 candidatos, el retorno de solo dos resultados ordenados y la integridad de offsets frente a cada texto fuente.

La cota describe las listas de candidatos retenidas; no implica que la segmentación de dos pasadas ni el almacenamiento de los documentos de entrada sean constantes. No se declara benchmark de corpus real ni mejora de comprensión semántica.

 
## DATA-221 — ledger de continuidad de personajes entre capítulos

Se incorpora `buildNarrativeCharacterMemory`, que agrupa menciones por un `characterId` propuesto por anotación/resolución previa y conserva su procedencia por documento, revisión y offsets exactos. La memoria resume menciones respaldadas y candidatas, capítulos donde aparecen y menciones ambiguas no asignadas. Para pronombres exige un antecedente propuesto y comprueba que exista antes en el orden documental; también rechaza enlaces con identidades incompatibles.

Este componente no resuelve correferencias automáticamente ni decide que dos menciones sean la misma persona. No inventa identidad: consume hipótesis externas, valida su integridad y mantiene separadas las menciones ambiguas. La salida declara explícitamente `annotated-identity-ledger-not-automatic-coreference`. Las pruebas cubren continuidad entre dos capítulos, candidatos, pronombres, ambigüedad, offsets/revisiones obsoletos, IDs duplicados y enlaces contradictorios.

La memoria se reconstruye desde el registro y las menciones suministradas; todavía no es persistencia entre sesiones ni memoria aprendida por la red neuronal. No se ha ejecutado entrenamiento ni se afirma comprensión narrativa demostrada.

 
## DATA-222 — estado narrativo, relaciones y grafo causal

Se añade `buildNarrativeWorldState`, que integra la memoria de personajes DATA-221 con anotaciones explícitas de relaciones y acontecimientos. Las relaciones conservan sujeto, predicado, objeto, estado de confianza y span de evidencia. Los acontecimientos conservan participantes, índice de secuencia, documento/revisión, span fuente y eventos causales propuestos.

El constructor valida que todos los personajes existan en la memoria de la misma historia, que las evidencias coincidan exactamente con la revisión y offsets del documento, que los identificadores sean únicos y que las referencias causales apunten a eventos existentes. El grafo causal se valida mediante ordenación topológica y se rechazan ciclos. La cronología se ordena por `sequenceIndex`, no por suposición lingüística.

Límite: esto es infraestructura para anotaciones estructuradas, no extracción automática de relaciones, orden temporal ni causalidad por el motor. Los índices de secuencia y enlaces causales deben venir de supervisión fiable; el constructor no los infiere. Las pruebas sintéticas cubren orden, procedencia, participantes inválidos, referencias ausentes y ciclos. No se incorporan corpus ni entrenamiento nuevo.

 
## DATA-223 — auditoría de contradicciones explícitas entre relaciones

El estado narrativo añade una auditoría de pares de relaciones que comparten sujeto, objeto y predicado normalizado, pero declaran polaridades explícitas opuestas (`positive` / `negative`). Cada coincidencia conserva los dos identificadores y los dos spans documentales exactos. La normalización del predicado aplica NFKC, minúsculas Unicode y compactación de espacios. Las relaciones sin polaridad no generan contradicciones; polaridades no admitidas se rechazan.

La salida usa el estado `candidate-contradiction-not-semantic-proof`: dos anotaciones opuestas son un conflicto que requiere revisión, no una demostración de contradicción semántica. No compara paráfrasis, no infiere negación desde el texto y no descubre contradicciones implícitas. Para evitar expansión combinatoria, el lote falla explícitamente si supera 100000 pares, en lugar de truncar silenciosamente resultados. La ordenación topológica del grafo causal también sustituye el desplazamiento repetido de la cola por un cursor lineal.

Pruebas añadidas: polaridades opuestas con normalización de espacios, exclusión de relaciones con polaridad ausente, rechazo de polaridad inválida y límite de pares. No hay nuevo corpus ni entrenamiento neuronal en este cambio.

## DATA-224 — evidencia de marcadores contextuales y pista local de polaridad

El extractor de menciones de eventos ahora conserva, para cada marcador contextual configurado que aparece antes de la acción dentro de la ventana/cláusula local existente, el tipo, la frase configurada, los offsets UTF-16 y el extracto exacto. Añade `localPolarityHint`: `negated` cuando hay un marcador de negación; `uncertain` cuando hay otros marcadores contextuales; y `unmarked` cuando no aparece ninguno.

Esta etiqueta es deliberadamente una pista local, no una decisión sobre el alcance sintáctico de la negación. Por ejemplo, `no` puede afectar otra proposición o formar parte de una estructura más compleja. Los candidatos con cualquier marcador contextual siguen siendo ambiguos y no pueden promoverse automáticamente a eventos confirmados. El límite de marcadores configurados queda validado en 2000 entradas.

Pruebas añadidas para offsets exactos del marcador, distinción negación/modalidad, ausencia de marcadores anteriores y rechazo de lotes que exceden el límite. El mecanismo sigue dependiendo de marcadores proporcionados por configuración; no hay cobertura lingüística automática acreditada para los 30 idiomas ni análisis neuronal del alcance.

## DATA-225 — propagación y validación de polaridad en relaciones de acción

La salida de `discoverNarrativeActionRelationCandidates` ya no descarta los marcadores contextuales calculados en la mención de evento: conserva `contextFlags`, los spans exactos de `contextEvidence` y `localPolarityHint`. Así la pista de negación/modo acompaña al candidato cuando se vinculan sujeto, predicado y objeto, en vez de perderse en el paso intermedio.

El módulo de revisión valida que cada marcador coincida con el texto fuente, que los offsets sean válidos, que los flags correspondan a los marcadores y que la pista de polaridad sea coherente. Los lotes antiguos sin metadatos contextuales siguen siendo aceptables como artefactos previos; si un artefacto nuevo incluye estos metadatos, exige el conjunto completo. La revisión no cambia la polaridad ni eleva el candidato ambiguo a confirmado.

Pruebas añadidas para propagación desde extracción de evento a relación y conservación/validación al pasar por revisión. No se amplía la cobertura de marcadores ni se demuestra alcance sintáctico.


## DATA-226 — índice de predicados para vinculación de relaciones

La vinculación entre propuestas objeto–acción y predicados de sujeto compartido deja de recorrer la lista completa de predicados para cada candidato. Durante la validación se construye un índice por clave Unicode de búsqueda del predicado; cada acción calcula su clave una vez y consulta únicamente el grupo equivalente, conservando después la condición de span exacto dentro de la evidencia de objeto. Se mantienen todos los hallazgos coincidentes, su orden de entrada y los controles de truncamiento existentes.

La complejidad de búsqueda pasa de comparar cada candidato de objeto con todos los predicados a construir el índice una vez y revisar solo el bucket de la misma clave, más las coincidencias encontradas. Esto es una mejora algorítmica, no un benchmark medido. Una regresión comprueba que no se pierdan coincidencias múltiples y que los spans sigan siendo exactos. El módulo continúa siendo un vinculador de propuestas léxicas; no añade parsing sintáctico, resolución de roles ni comprensión narrativa automática.

## DATA-227 — restauración de compilación estricta en estado narrativo

La CI del PR #961 detectó errores de TypeScript bajo `strict` y `noUncheckedIndexedAccess`: indexación de grupos de polaridad sin una unión discriminada estable, acceso potencialmente indefinido al ordenar pares de relaciones, callbacks sin tipos explícitos y un mapeo contextual con parámetro implícito `any`. Se reescribió `narrative-world-state.ts` con tipos explícitos para las colecciones, callbacks y evidencias, ramas de polaridad positivas/negativas separadas y comprobaciones de existencia antes de consumir elementos ordenados. El mapeo de evidencia contextual también declara su forma de dato.

La modificación conserva el contrato funcional: las contradicciones siguen siendo pares candidatos de anotaciones explícitas, la cronología y causalidad siguen procediendo de entradas anotadas y el grafo rechaza ciclos. No se añade extracción semántica ni se cambia el alcance de negación. Los dos workflows de integración deben ejecutarse de nuevo contra el nuevo HEAD; esta corrección no se considera validada hasta que TypeScript, compilación y pruebas terminen correctamente.
