# DATA-209 — Recuperación de evidencia narrativa por capítulos

## Objetivo

Incorporar un primer recuperador reproducible que ordene oraciones candidatas de todos los documentos de una historia usando únicamente la pregunta y el texto fuente. El resultado conserva documento, revisión y offsets UTF-16 exactos para poder inspeccionar la evidencia recuperada.

## Implementación

- Segmentación de oraciones Unicode con `Intl.Segmenter` (Node >=22.13, conforme al runtime declarado en `2/package.json`).
- Ranking léxico de tokens normalizados NFKC y bigramas de caracteres; determinista y sin dependencias externas.
- Recuperación entre capítulos/documentos, con top-K y límite configurable de candidatos por documento.
- Evaluación exclusiva de la partición solicitada (por defecto `test`) con Recall@1, Recall@3, Recall@5 y MRR.
- Desglose por idioma, variante y evidencia explícita/inferida.
- El ranking no consulta `expectedAnswer`, `rationale`, ni los spans gold; estos últimos solo se usan después para calcular métricas.
- Las preguntas sin evidencia anotada no se convierten en negativos y se excluyen de las métricas de recuperación.

## Alcance y límites

Este módulo es un baseline léxico, no un modelo neuronal ni una prueba de comprensión semántica. Puede fallar ante paráfrasis, correferencia, morfología rica, orden libre, escritura sin espacios y referencias implícitas. No genera respuestas ni demuestra cobertura efectiva en los 30 idiomas o 97 variantes. Recall y MRR solo son evidencia válida cuando se ejecutan sobre un conjunto revisado, con historias de test no vistas y suficiente muestra por idioma/variante.

## Pruebas

Las pruebas sintéticas verifican determinismo, aislamiento del texto de respuesta, offsets Unicode, recuperación multicapítulo, límites de candidatos y forma de las métricas. No cuentan como corpus humano ni como resultado de evaluación real.

## Uso desde TypeScript

Importar `retrieveNarrativeEvidence` desde el paquete compilado y pasar el registro narrativo validado, el ID de pregunta y `{ topK: 5 }`. Para medir un dataset separado:

```ts
evaluateNarrativeEvidenceRetrieval(records, { split: "test", topK: 5 });
```

## DATA-210 — Señales de analizadores existentes (extensión del recuperador)

El recuperador admite ahora `anchors` opcionales de tipo `entity-mention`, `pronoun-antecedent` o `event-mention`. Cada ancla debe identificar una revisión y un rango UTF-16 cuyo extracto coincida exactamente con el documento. Las anclas solo elevan de forma acotada el score de la oración que las contiene y se devuelven como trazas (`source`, `status`, offsets y extracto).

Los estados `candidate` y `ambiguous` se conservan; el ranking no convierte un candidato pronominal en correferencia confirmada. Las anclas no son gold, no se extraen de `expectedAnswer` y no sustituyen la anotación humana. Si documento, revisión, offsets o extracto no coinciden, la entrada se rechaza.

Prueba de regresión: una ancla exacta eleva el fragmento correspondiente y conserva el estado de origen; revisiones o extractos incorrectos se rechazan.


## Corrección de denominador de Recall@k (18-12-2026)

`questionCount` incluye todas las preguntas del split para informar cobertura y answerability. Sin embargo, Recall@1/3/5 debe dividirse por `questionWithEvidenceCount`, porque las preguntas sin spans anotados no son ejemplos de recuperación de evidencia. Antes de esta corrección, añadir una pregunta `insufficient-information` reducía artificialmente Recall aunque el ranking no hubiera cambiado. MRR ya utilizaba únicamente preguntas con evidencia. La regresión compara un conjunto base con el mismo conjunto más una pregunta sin evidencia y exige que Recall@k y MRR permanezcan idénticos. Esto corrige la métrica; no implica una mejora del recuperador ni comprensión semántica.


## Muestreo distribuido en documentos largos (18-12-2026)

El límite `maxCandidatesPerDocument` ya no conserva únicamente el prefijo. El recuperador cuenta las oraciones no vacías y selecciona posiciones deterministas distribuidas uniformemente desde el inicio hasta el final; con presupuesto uno selecciona la oración central. Se hace una pasada de conteo y otra de extracción, con memoria auxiliar acotada por el presupuesto de candidatos y sin alterar offsets UTF-16. Esto permite que evidencia tardía participe en el ranking, aunque el muestreo puede omitir oraciones intermedias: sigue siendo un baseline léxico y no garantiza recuperar toda evidencia. Se añadieron regresiones para evidencia al final y presupuesto de un candidato.


## Muestreo híbrido: cobertura documental + relevancia de consulta (18-12-2026)

El presupuesto por documento se divide de forma determinista: aproximadamente la mitad (mínimo uno) se reserva a posiciones distribuidas desde el principio hasta el final; el resto se asigna a las oraciones con mayor puntuación léxica respecto de la pregunta. Los mejores candidatos léxicos se mantienen mediante un min-heap acotado, sin almacenar todas las oraciones ni consultar la respuesta esperada. Los empates favorecen posiciones anteriores. Con presupuesto uno se conserva la selección central de cobertura. Así se reduce el riesgo de perder evidencia central relevante sin abandonar cobertura global. La selección sigue siendo léxica, puede omitir paráfrasis y no demuestra comprensión semántica. Se añadió una regresión con evidencia relevante en la zona central de una historia extensa.


## Índice de anclas por documento y revisión (18-12-2026)

Las anclas validadas se agrupan una sola vez por la clave compuesta `documentId + revision` antes de recorrer los capítulos. Cada documento consulta únicamente su grupo, en lugar de volver a filtrar la lista completa de anclas. La revisión forma parte de la clave para impedir que señales de una versión se mezclen con otra. La asociación con oraciones sigue verificando solapamientos de offsets y conserva el comportamiento de ranking. Una regresión coloca anclas de entidad y de antecedente pronominal en capítulos distintos y comprueba que sus contadores y tipos no se filtren entre documentos.

Esta optimización reduce el trabajo repetido de indexación de O(documentos × anclas) a O(anclas + documentos) para construir y consultar los grupos, aparte del coste real de asociar intervalos con las oraciones seleccionadas. No se presenta como mejora de calidad de recuperación ni comprensión narrativa; falta medir rendimiento con corpus representativos.


## Corrección de ventanas de contexto con presupuestos pequeños (18-12-2026)

El extractor de contexto del generador dividía el presupuesto en hasta cuatro ventanas, pero calculaba su número con `floor(maximum / 256)`. Con presupuestos de 256 a 511 puntos de código se generaba una sola ventana central, por lo que el principio y el final del documento podían desaparecer del contexto. Ahora utiliza hasta cuatro ventanas distribuidas de principio a fin incluso con presupuestos pequeños, reparte entre ellas todo el presupuesto disponible y mantiene ventanas no solapadas. Se añadió una función de inspección y pruebas con presupuestos 4, 64, 255, 256 y 511 para comprobar cobertura de ambos extremos y uso exacto del presupuesto.

La corrección mejora la cobertura posicional del texto entregado al encoder; no garantiza que el modelo entienda las relaciones entre los fragmentos ni que recuerde el orden causal. No se ha medido aún su efecto en generación o métricas de test, y requiere reentrenamiento de los artefactos afectados para evaluar el cambio de entrada.


## Selección de rasgos con cobertura de las cuatro regiones narrativas (18-12-2026)

La extracción de rasgos del encoder ahora evita que el límite global por frecuencia elimine casi todos los rasgos de regiones poco repetitivas. Los n-gramas se agrupan también por cuatro cubos posicionales del documento; la selección reserva rasgos en rotación entre los cuatro cubos y solo después completa la capacidad restante por frecuencia global. Cada rasgo expone `positionBuckets` como traza de las regiones en las que aparece. El identificador y peso que consume el modelo neuronal se mantienen, por lo que la traza adicional no cambia la dimensión del vocabulario ni el contrato de los embeddings.

La regresión usa un documento largo con cuatro regiones de contenido distinto, presupuesto de contexto 256 y solo ocho rasgos; exige que la selección final conserve representación de las cuatro regiones. Esta medida protege diversidad posicional en la bolsa de rasgos, pero no preserva orden fino, relaciones entre personajes, causalidad ni semántica. La arquitectura sigue siendo un encoder de rasgos hashed y un decodificador RNN de caracteres; no se afirma que esta modificación por sí sola mejore la calidad de respuestas. Suite, benchmark y reentrenamiento quedan pendientes.


## Reserva de rasgos por documento y capítulo (18-12-2026)

La selección de rasgos se refinó para que la cobertura de cuatro regiones no sea solo global. Cada documento de contexto mantiene cuatro grupos posicionales independientes. Antes de la selección round-robin de regiones, el extractor reserva el rasgo mejor puntuado disponible de cada documento mientras exista capacidad. Después alterna entre pares documento/región y completa el cupo por frecuencia global. Los rasgos exponen `documentIndexes` además de `positionBuckets`, permitiendo inspeccionar si la bolsa final retuvo contribuciones de cada capítulo.

La regresión usa dos capítulos extensos con contenido distinto y solo ocho rasgos; exige que ambos documentos estén representados. Esto mitiga que un capítulo largo o repetitivo monopolice el presupuesto de características. No reconstruye por sí mismo cronología, estados de personajes, causalidad ni correferencias: la representación continúa siendo una bolsa de rasgos hashed agregada, sin memoria explícita de acontecimientos. Suite, benchmark y entrenamiento permanecen pendientes.


## Puente de eventos revisados hacia recuperación narrativa (18-12-2026)

Se añade `createNarrativeEvidenceAnchorsFromObjectEventGraphs` para convertir nodos de evento de proyecciones de grafo de objetos narrativos en anclas `event-mention` del recuperador. Conserva proyecto, documento, revisión, offsets UTF-16 y extracto; no sintetiza spans ni convierte candidatos externos en hechos. La salida se pasa después a `retrieveNarrativeEvidence`, cuyo validador comprueba que cada ancla coincide literalmente con el snapshot del registro antes de que pueda influir en el ranking. Solo el estado `supported` puede aportar `anchorBoost` según la política existente.

El adaptador recibe cada snapshot, la proyección y sus metadatos de revisión, e invoca internamente `validateNarrativeObjectEventGraphProjection` antes de emitir anclas. Rechaza proyectos ajenos y más de una proyección para el mismo documento/revisión. Esta validación estructural y de procedencia no autentica criptográficamente la identidad del revisor ni sustituye un proceso externo de identidad humana. Se añade regresión para la conversión, la traza en el candidato y el rechazo de revisión/extracto inconsistentes. La prueba usa un grafo sintético: no es una anotación humana ni una medición de mejora de recuperación. Sigue pendiente ejecutar typecheck, build, suite, CI y benchmark con corpus revisado; no se declara comprensión semántica.


**Ajuste de deduplicación:** si varios nodos de evento comparten exactamente documento, revisión y span, el adaptador emite una sola ancla para evitar que una misma evidencia reciba impulsos repetidos en el ranking. La regresión cubre este caso.

**Aislamiento de proyecto:** el adaptador exige `expectedProjectId` explícito y rechaza proyecciones de otro proyecto antes de crear anclas. Esto evita que identificadores de documento/revisión coincidentes permitan mezclar grafos de proyectos distintos. La regresión cubre el rechazo de proyecto ajeno.


### Validación integral obligatoria del grafo

La API del adaptador ya no acepta grafos sueltos: cada entrada contiene `snapshot`, `projection`, `reviewId`, `reviewerId` y `reviewedAt`. Se ejecuta `validateNarrativeObjectEventGraphProjection` internamente, que verifica la coincidencia de proyecto/documento/revisión, evidencia exacta UTF-16, identidad de nodos/aristas, consistencia de relaciones, contadores y que todos los eventos estén confirmados sin ambigüedades, advertencias ni omisiones. El proyecto esperado es un argumento obligatorio. No se permiten dos proyecciones para el mismo documento/revisión en una llamada. Esto garantiza coherencia de los metadatos declarados, no autenticidad criptográfica del revisor.


### Conservación de cronología en los candidatos recuperados

Las anclas derivadas de eventos conservan una lista `events` con `eventId`, `timelineId`, `chronologyOrder`, `eventKind`, `reviewId`, `reviewerId` y `reviewedAt`. Si varios eventos comparten el mismo span, se mantiene una sola ancla para el ranking, pero se conservan todos los eventos asociados ordenados por línea temporal, orden cronológico e ID. `matchedAnchors` expone esa lista al consumidor, permitiendo reconstruir qué eventos respaldan el fragmento sin multiplicar el impulso de ranking. Esto conserva orden declarado en los datos revisados; no infiere por sí solo causalidad ni orden global entre capítulos.

La validación de anclas también comprueba que cada referencia de evento conserve un `eventId` único por span, timeline no vacío, `chronologyOrder` entero, tipo de evento admitido y metadatos de revisión ISO 8601 con zona horaria. Así, los metadatos no se degradan silenciosamente al serializar/recibir las anclas.

El límite de eventos retenidos por una misma ancla es 5.000, alineado con el máximo de eventos admitido por una proyección de grafo. La deduplicación reduce los impulsos de ranking, no elimina eventos de la memoria recuperable.

Las referencias de evento se clonan y congelan al validar anclas, incluidos los objetos y el array anidado; la salida del recuperador no conserva referencias mutables hacia metadatos de procedencia aportados por el caller.


## DATA-30 — reconstrucción conservadora del estado de objetos entre capítulos

Se incorpora `buildNarrativeObjectStateTimelines` en `src/narrative-object-state-timeline.ts`. Recibe lotes de eventos explícitos por snapshot y valida cada lote mediante `validateNarrativeObjectEventBatch`. Agrupa por `objectId + timelineId`, ordena por `chronologyOrder` y reconstruye solo los atributos respaldados por eventos revisados: existencia (desconocida/presente/perdida/destruida), condición (desconocida/dañada/reparada), poseedor y ubicación.

Las transiciones explícitas admitidas son introducción/hallazgo, transferencia, movimiento, pérdida, daño, reparación y destrucción; uso y tipo desconocido no alteran el estado. Una transferencia cuyo poseedor de origen contradice el estado conocido, un movimiento desde una ubicación distinta, una introducción duplicada o un evento posterior a destrucción se registra como conflicto y no se aplica. Los eventos ambiguos tampoco cambian el estado. Dos o más eventos del mismo objeto y timeline con idéntico `chronologyOrder` se marcan como conflicto de orden y ninguno de ellos se aplica; no se desempata por nombre de archivo o ID.

La salida incluye estado anterior/posterior por evento, evidencia de origen, estado final y contadores de eventos aplicados, ambiguos y conflictivos. Se imponen límites de 1.000 documentos y 100.000 eventos por reconstrucción. La API exige un `projectId` único y rechaza snapshots de otros proyectos o revisiones repetidas del mismo documento.

**Alcance:** esta es una reproducción determinista de eventos de objetos explícitos y revisados; no extrae eventos desde prosa, no resuelve identidades de personajes, no infiere causas y no prueba comprensión narrativa general. Los identificadores de personaje son claves de referencia aportadas por la anotación, no entidades reconciliadas entre alias.

La regresión adicional confirma que un objeto marcado como destruido no puede volver a estado presente por un evento posterior de hallazgo: el evento posterior queda como conflicto y el estado destruido se conserva.

## DATA-30 — incertidumbre explícita en memoria de estado

La instantánea de estado de objeto expone ahora `uncertainFields` (existence, condition, holder, location). Un evento ambiguo marca como inciertos los atributos que podría modificar sin borrar el último valor confirmado; por ello, un valor retenido no debe interpretarse como actual/correcto mientras su campo esté marcado. Los conflictos por transferencia/movimiento marcan incierto el poseedor/ubicación, los empates cronológicos marcan los campos afectados por cada evento y las contradicciones de existencia marcan existencia. Un evento posterior explícito y compatible puede resolver la incertidumbre de los campos que actualiza. Las comprobaciones de origen no rechazan una transición solo por diferir del último valor retenido cuando ese campo ya está incierto. Así se evita convertir una anotación ambigua en certeza falsa y se permite recuperación posterior con evidencia confirmada.

## DATA-30 — memoria de acciones por personaje entre capítulos

Se incorpora `buildNarrativeCharacterActionTimelines` en `src/narrative-character-action-timeline.ts`. Consume proyecciones del grafo de relaciones acción-objeto ya agregadas y validadas por `aggregateNarrativeActionRelationGraphProjections`; solo utiliza aristas aceptadas mediante revisión humana. Resuelve las referencias tipadas de personaje y objeto y conserva frase de acción, clase de evento, evidencia de persona/acción/objeto, documento, revisión y metadatos de revisión.

El caller debe aportar exactamente una asignación `edgeId + timelineId + chronologyOrder` por cada arista aceptada. `chronologyOrder` es un orden global explícito dentro de la línea temporal; no se deriva de nombres de capítulo, revisiones, orden de arrays ni orden de grafo. Si dos acciones del mismo personaje y timeline comparten orden, ambas quedan como `ambiguous-order`. Se agrupa por referencia estable de personaje y timeline, no por superficie textual del nombre.

La salida es un historial de acciones asociadas a objetos, no un estado mental ni una biografía del personaje. No resuelve alias, no extrae nuevas acciones de prosa, no infiere relaciones interpersonales ni causalidad. Prueba focalizada: `npm run test:narrative-character-action-timeline` (pendiente de ejecución en CI).

La asignación de timeline también exige identificadores canónicos sin espacios exteriores y órdenes enteros no negativos. La prueba focalizada cubre estas dos validaciones adicionales.

### Consulta de memoria de acciones por personaje

La función `queryNarrativeCharacterActions(result, query)` permite recuperar asociaciones revisadas por referencia estable de personaje, y filtrar opcionalmente por timeline, objeto y tipos de evento. Excluye por defecto las entradas con orden cronológico ambiguo; informa cuántas excluyó. El llamante puede incluirlas explícitamente. `limit` acota las entradas devueltas y la respuesta diferencia coincidencias de elementos omitidos por límite. La consulta no resuelve identidad ni alias, ni infiere causas o hechos no presentes en las aristas aceptadas.

La consulta valida también la versión de contrato, la identidad estable de cada timeline y la correspondencia entre las entradas y su personaje/línea temporal contenedora; rechaza resultados manipulados o incoherentes antes de devolver coincidencias.

### Consulta de estado de objetos con incertidumbre explícita

Se incorpora `queryNarrativeObjectState(result, query)` para recuperar una única línea temporal por `objectId + timelineId`. Devuelve el estado final, la certeza global, los campos inciertos y los eventos revisados. Puede exigir certeza para campos concretos sin ocultar el estado ni convertir incertidumbre en un valor supuesto. Permite omitir los eventos cuando solo se necesita el snapshot. Rechaza versiones de contrato, estados y eventos inconsistentes; devuelve `null` si la combinación objeto/línea temporal no existe. La consulta no infiere identidad de personajes ni causalidad.

La consulta de acciones valida y contabiliza la memoria completa, no solo las timelines que coinciden con el filtro, para impedir que datos ajenos al personaje consultado eludan los límites o la validación. También verifica tipos de evento y revisiones documentales antes de devolver resultados.

La consulta de estado también valida unicidad de IDs de evento, revisión documental, tipo de evento y snapshots `before/after` de cada transición. Una transición con estado internamente imposible (por ejemplo, poseedor marcado como conocido pero sin identificador) se rechaza antes de devolver el historial.

La clasificación de certeza no confunde ausencia de contradicción con conocimiento completo: los campos explícitamente inciertos y los campos con valor `unknown`/sin poseedor o ubicación conocidos se consideran no resueltos. `requireCertainFields` solo se satisface cuando cada campo solicitado tiene un valor conocido y no está marcado incierto. El resultado puede ser globalmente incierto y, a la vez, satisfacer una exigencia limitada a un campo que sí está confirmado.
