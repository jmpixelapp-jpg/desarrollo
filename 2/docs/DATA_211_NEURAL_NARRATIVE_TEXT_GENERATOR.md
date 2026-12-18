# DATA-211 — generador neuronal textual condicionado por historia completa

**Fecha:** 18 de diciembre de 2026  
**Área:** exclusivamente `2/` (DATA-30)  
**Estado:** implementación experimental en PR #949; incluye separación de procedencia humana/sintética, balance nominal jerárquico y telemetría explícita de cobertura train-only. La validación CI del último commit permanece pendiente.

## Objetivo

DATA-207 añadió una cabeza neuronal que clasifica el modo de respuesta (`answer`, `abstain`, `contradiction`, `continuation`), pero no genera el texto de la respuesta. DATA-211 añade un primer decodificador neuronal textual dentro de Área 2, consumidor del contrato DATA-200/201. No modifica ni sustituye el motor BPE/Transformer standalone de DATA-30.

## Arquitectura implementada

Archivo: `scripts/train-narrative-answer-generator.mjs`

- Codificador de contexto y pregunta separado, basado en bolsas de n-gramas de caracteres Unicode hasheadas. Cada documento conserva su propio segmento y un bucket de posición; la pregunta usa otro espacio de características.
- Presupuesto acotado y muestreo determinista distribuido por documento, conservando ventanas de principio, zonas intermedias y final cuando la longitud lo permite. Todos los documentos se consideran para construir las características; los textos muy extensos se reducen a ventanas distribuidas, no se conservan token por token dentro del decodificador. Los documentos no se reemplazan por los spans gold.
- Decodificador autorregresivo de caracteres con estado recurrente tanh. La representación del contexto y de la pregunta condiciona cada paso de generación.
- Entrenamiento teacher-forced por carácter, entropía cruzada, SGD, clipping por ejemplo con umbral proporcional al peso nominal y semilla reproducible.
- Vocabulario de salida construido exclusivamente con caracteres de respuestas train. Los caracteres no vistos en train se registran como UNK durante calibration/test.
- Checkpoint seleccionado por `calibration`: primero maximiza similitud de edición normalizada de texto generado; en empate minimiza pérdida teacher-forced. El test se utiliza una sola vez para la evaluación final del resultado seleccionado.

La inferencia `generateNarrativeAnswer(model, { question, contextDocuments })` recibe únicamente la pregunta y los documentos. No recibe `expectedAnswer`, rationale, evidencias gold ni etiqueta de tarea.

## Política de datos

El entrenador valida todo el dataset con el contrato DATA-200:
- El contrato distingue `human-verified` (revisor y fecha) de `synthetic-test` (identificador de fixture, sin atribución humana). El validador comprueba estructura y procedencia declarada, pero no autentica identidad ni corrección semántica.
- El feed DATA-200/201 solo exporta registros `human-verified`; cuenta y excluye fixtures sintéticos.
- El entrenador normal rechaza cualquier dataset `synthetic-test` y prohíbe mezclar registros sintéticos y humanos. Solo las pruebas del componente pueden activar `allowSyntheticFixtures: true`; la CLI no expone ese interruptor.
- Solo se optimizan respuestas de registros `train`.
- `calibration` selecciona la época y `test` permanece fuera de gradientes, vocabulario y selección.
- Preguntas `insufficient` se excluyen del decodificador textual. No se crea una frase ficticia para ellas; la abstención corresponde a DATA-207 y debe evaluarse por separado.
- Las respuestas de tipo contradicción y continuación conservan sus textos objetivo y se reportan por tarea.
- Se impide el truncamiento silencioso de respuestas que superen el límite de caracteres configurado.

Los pesos y el reporte se guardan fuera del repositorio en un directorio privado con permisos restrictivos. El reporte no publica textos fuente ni predicciones textuales; conserva métricas agregadas por idioma, variante y tarea.

## Evaluación incluida

El reporte ofrece:
- ejemplos textuales por partición, idioma, variante y tarea;
- idiomas y variantes ausentes, sin completar celdas vacías;
- tasa de caracteres objetivo desconocidos en cada split;
- coincidencia exacta, similitud de edición normalizada, tasa de error de caracteres y pérdida teacher-forced;
- comparación contra una inicialización aleatoria no entrenada sobre el mismo test retenido (solo diagnóstico pareado, nunca selección), y contra un baseline constante que emite el objetivo textual más frecuente de train;
- época seleccionada, historial de calibración, pasos y telemetría de clipping.

Comando:

```bash
npm run train:narrative-answer-generator -- --records /ruta/privada/narrative-reviewed.jsonl
```

La salida privada se puede cambiar con `--output` o `DATA30_NARRATIVE_GENERATOR_DIR`.

## Archivos

- `scripts/train-narrative-answer-generator.mjs`
- `tests/narrative-answer-generator.test.mjs`
- `package.json` — comando `train:narrative-answer-generator`
- `README.md` — enlace a esta ficha

Las pruebas usan fixtures con estado contractual `synthetic-test` para verificar la mecánica del decodificador, caracteres Unicode, separación de particiones, aislamiento de test, cobertura por idioma/variante y abstención. El modo sintético es explícito y está aislado del camino normal de entrenamiento. No constituyen respuestas humanas gold ni una medición lingüística del producto.

## Separación de estados y límites

**Implementado:** codificador condicionado, decodificador recurrente, CLI privado, reporte y pruebas.  
**Ejecutado:** las pruebas del componente ejecutarán entrenamiento sobre fixtures sintéticos; eso no es entrenamiento con corpus narrativo humano revisado.  
**Validado:** pendiente de la conclusión CI de este commit.  
**Mejorado mediante evidencia:** no se declara una mejora del motor general hasta disponer de un conjunto narrativo revisado independiente, con suficientes historias por idioma/tag, y una comparación reproducible contra baseline.

Este componente es deliberadamente pequeño: el codificador usa n-gramas hasheadas y no conserva una representación secuencial aprendida de todos los eventos. La similitud de edición y la coincidencia textual no prueban corrección semántica ni coherencia narrativa. La inferencia no genera citas verificadas ni demuestra que la respuesta esté sustentada. No se declara cobertura/competencia completa en 30 idiomas y 97 variantes por tener métricas vacías para los tags sin ejemplos.

DATA-201 documenta que todavía no se han incorporado registros narrativos humanos revisados nuevos. Por tanto, no se declara en esta entrega un entrenamiento real de este decodificador con respuestas gold ni un checkpoint resultante de un dataset real. El próximo hito de aprendizaje requiere recibir y validar registros suficientes, ejecutar este comando en almacenamiento privado, conservar el artefacto y evaluar historias no vistas.


## Corrección de identidad de capítulos en historias largas

La primera versión asignaba a cada documento el namespace `document-(índice módulo 16)`. En historias con más de 16 documentos, esa operación reutilizaba identidades posicionales y podía hacer que capítulos separados compartieran el mismo espacio de características. Se sustituyó por el índice completo del documento (`document-0`, `document-1`, etc.), manteniendo determinismo y el orden recibido.

Se añadió una regresión con 18 capítulos: intercambiar el capítulo 1 y el 17 debe cambiar la representación del contexto. Esto verifica que las posiciones no colisionan al superar el antiguo límite de 16. La corrección conserva el límite de ventanas y no convierte el codificador en un Transformer ni prueba comprensión semántica; únicamente elimina una colisión estructural de entrada.


## Separación contractual entre revisión humana y fixtures sintéticos

El contrato admite dos estados distintos: `human-verified`, que requiere identificador de revisor y fecha, y `synthetic-test`, que requiere un identificador de fixture y no permite fingir un revisor. La auditoría cuenta ambos estados por separado. El feed DATA-200/201 excluye fixtures sintéticos de los ejemplos de entrenamiento. El generador rechaza por defecto cualquier registro sintético y también rechaza mezclas de registros sintéticos y humanos; únicamente las pruebas del módulo habilitan explícitamente `allowSyntheticFixtures`. La CLI de entrenamiento no ofrece ese parámetro. Esta separación evita que los tests de software se contabilicen como supervisión humana o como entrenamiento real del producto.

## Equilibrado jerárquico de muestras y clipping ponderado

El generador asigna el mismo peso nominal agregado a cada idioma base observado en train. Dentro de cada idioma, distribuye esa cuota por igual entre las variantes observadas y, dentro de cada variante, entre sus ejemplos. El reporte expone los recuentos, el peso por ejemplo y el peso nominal total por idioma y variante.

El cálculo usa exclusivamente train: no consulta calibration ni test, no incorpora sus etiquetas a los pesos y no modifica sus métricas. La suma nominal de los pesos es igual al número de ejemplos de train. Los idiomas y variantes ausentes de train no reciben ejemplos ni peso; el mecanismo no crea datos ni permite afirmar cobertura de 30 idiomas o 97 variantes.

Los gradientes por ejemplo ya incorporan su peso nominal. Por eso el umbral de clipping también se escala por ese mismo peso: se conserva el factor de clipping que tendría el gradiente sin ponderar. Un umbral fijo después de ponderar podía saturar las muestras de mayor peso y reducir la diferencia que el balance pretendía introducir. La norma absoluta del gradiente actualizado puede crecer con el peso, mientras que la norma equivalente sin ponderar sigue limitada por el umbral configurado.

La regresión usa un train sintético deliberadamente desbalanceado: añade español de México con el doble de ejemplos que español de España y verifica que ambas variantes reciben el mismo peso nominal total. Chino y árabe permiten comprobar que la cuota total por idioma también se conserva. Otra prueba verifica la proporcionalidad del umbral de clipping.

**Límite de evidencia:** estas pruebas verifican la aritmética del balance y la política de clipping, no una mejora de calidad ni aprendizaje lingüístico. Los fixtures son sintéticos; se necesita supervisión humana revisada y evaluación independiente para medir el efecto real.


## Cobertura efectiva del conjunto de entrenamiento

El bloque `trainingBalance.coverage` informa por separado el universo objetivo y lo realmente presente en ejemplos elegibles de `train`: 30 idiomas base, tags regionales del catálogo esperado (hasta 97), proporciones de cobertura, listas explícitas de faltantes y recuentos por idioma/tag. No usa ejemplos de `calibration` ni de `test`. En la CLI, el catálogo esperado procede del catálogo de objetivos de Área 2; las pruebas pueden inyectar un catálogo reducido para comprobar huecos controlados. Una regresión incorpora un tag adicional solo en `test` y confirma que no se contabiliza como observado en `train`.

Esta telemetría evita que el balance nominal dé una falsa impresión de cobertura: igualar pesos entre tres idiomas observados no significa entrenar los otros 27, y la cuota entre variantes solo existe para tags con ejemplos. Los tags ausentes permanecen enumerados con cero ejemplos y no se generan datos artificiales para cubrirlos.


## Telemetría homogénea por partición y resumen de CLI

La cobertura de `dataset.coverageBySplit` ahora expone denominadores y proporciones explícitas para los 30 idiomas y el catálogo de variantes esperado en cada una de las tres particiones (`train`, `calibration`, `test`). Los recuentos de idioma, variante y tarea se construyen en una sola pasada por las filas de cada partición; los tags objetivo ausentes conservan recuento cero y aparecen en `missingVariants`. La salida breve de CLI también muestra la cobertura train y sus faltantes, mientras que `report.json` conserva el detalle completo.

Las regresiones comprueban que una variante incluida exclusivamente en `test` aparece en la cobertura de test, permanece con cero ejemplos en train y no reduce artificialmente la lista de faltantes del entrenamiento. La cobertura de calibración y test es descriptiva: no interviene en pesos, vocabulario ni gradientes.

**Alcance:** esta mejora hace explícita y menos costosa la telemetría; no añade textos, no cambia los datos entrenados y no demuestra calidad lingüística ni comprensión narrativa.


## Prioridades separadas: adquisición de train y evaluación retenida

El informe `report:neural-training-gaps` mantiene la matriz completa, pero ahora publica dos rankings independientes por locale exacto: `trainAcquisitionPriority` para faltantes de entrenamiento y `heldOutEvaluationPriority` para faltantes de calibración/prueba. El primero solo lee celdas `train`; el segundo solo agrega `calibration` y `test`. Cada entrada conserva el detalle por split, los huecos de ejemplos y los slots de obras independientes requeridas.

Los déficits se agregan por celdas tarea/etiqueta. Por tanto, los slots faltantes no representan un recuento de documentos únicos: un mismo trabajo puede contribuir a más de una tarea. El informe no promueve ni mueve registros entre particiones y sigue excluyendo texto, IDs, URLs y hashes de sus salidas agregadas.

La prueba de regresión verifica que un déficit de `train` altera el ranking de adquisición sin alterar la prioridad retenida, y que calibración/prueba permanecen desglosadas.


La salida compacta de CLI presenta además los diez primeros locales de cada ranking: adquisición train y evaluación retenida. Para el segundo incluye los déficits de calibración y test por separado. El JSON completo conserva los 97 locales y todas las celdas de soporte.


## Precisión de límites y fixture regional

El resumen de `trainingBalance` explicita que el balance observado no implica cobertura de 30 idiomas ni de 97 variantes: solo se ponderan idiomas y tags con ejemplos elegibles en `train`. La regresión regional contiene tres ejemplos base `es-ES` y seis adicionales `es-MX`, por lo que el total español esperado en `train` es nueve; la cuota nominal por variante sigue siendo igual, aunque los recuentos sean 3 frente a 6. La prueba se ajusta a ese fixture real sin modificar el algoritmo ni incorporar ejemplos a `calibration` o `test`.


## Presupuesto de contexto equilibrado entre capítulos

Cuando el texto total supera el límite de contexto, la extracción de rasgos ya no reparte el presupuesto estrictamente en proporción a la longitud de cada documento. Primero reserva una cuota inicial igual para cada capítulo/documento; después distribuye la capacidad no utilizada proporcionalmente entre los documentos que todavía tienen texto disponible. Así, un capítulo corto que contiene una pista narrativa no queda reducido a una fracción mínima solo porque otro capítulo sea mucho más largo.

El informe de extracción identifica la política `equal-document-floor-then-proportional-unused-capacity`, el presupuesto asignado y cuántos documentos fueron truncados. La prueba de regresión usa un capítulo de 1.000 puntos de código y otro de 100 con un máximo de 500: asigna 400 y 100, respectivamente; con tres documentos (1.000, 100, 100) y máximo 600, asigna 400, 100 y 100.

**Límite:** esto mejora la cobertura estructural de capítulos bajo una ventana acotada; no identifica por sí solo los capítulos con evidencia correcta ni demuestra mejor comprensión. La validación de calidad requiere respuestas revisadas y comparación en test independiente.


## Compatibilidad de artefactos

El cambio de asignación de contexto cambia la representación de entrada y eleva la arquitectura del generador de `hashed-unicode-context-query-encoder-character-rnn-v1` a `...-v2`. Los artefactos entrenados con v1 no deben presentarse como si hubieran sido entrenados con el nuevo presupuesto de capítulos; hay que volver a entrenarlos antes de comparar o desplegar inferencia con v2. La versión de arquitectura forma parte del artefacto para hacer visible esta diferencia.


## Trazabilidad léxica de la respuesta generada

La inferencia ahora adjunta el campo evidenceVerification a cada salida. El verificador busca la respuesta completa, normalizada a NFC, como subcadena literal de cada documento de contexto y devuelve los documentos coincidentes, revisión, fragmento y offsets en puntos de código Unicode sobre el texto NFC. Si no encuentra la respuesta completa, devuelve no-exact-match y una lista de evidencia vacía: no inventa citas ni presenta coincidencias parciales como respaldo.

Esta comprobación es deliberadamente conservadora. Una coincidencia literal mejora la trazabilidad de origen, pero **no demuestra** que el fragmento implique la respuesta, que la relación causal sea correcta ni que la respuesta conteste la pregunta. Una paráfrasis correcta puede quedar sin coincidencia; una frase citada literalmente puede ser irrelevante. La salida debe interpretarse como señal de soporte léxico, no como verificación semántica.

Las regresiones cubren coincidencia en español, offsets Unicode en un documento chino, revisión/procedencia del documento y rechazo explícito de respuestas sin coincidencia. La inferencia sigue sin aceptar respuestas gold, spans de supervisión ni racionales.


## Cobertura literal por segmentos de respuesta

El verificador conserva el indicador estricto `exactMatch` para la respuesta completa y añade `segmentCoverage`, `matchedSegmentCount`, `segmentCount`, `segmentEvidence` y `unmatchedSegments`. Los segmentos se separan únicamente por puntuación explícita seguida de espacio, puntuación de cierre CJK o saltos de párrafo. Cada segmento se busca literalmente, normalizado a NFC, en los documentos de contexto y sus offsets siguen expresándose en puntos de código Unicode.

Una respuesta de dos frases con solo una frase presente puede obtener cobertura 0,5, pero continúa con `exactMatch: false` y `status: no-exact-match`. Así se evita que el respaldo parcial se convierta en respaldo total. La segmentación es heurística de puntuación y no una segmentación lingüística completa.

**Límite:** ni una coincidencia completa ni una cobertura alta demuestran implicación, relevancia para la pregunta o causalidad. Los valores son métricas de trazabilidad léxica; no sustituyen evaluación semántica independiente.


## Distribución y frecuencia de evidencia literal

Cada segmento conserva un localizador por documento coincidente e informa `occurrenceCount`, que cuenta todas las apariciones literales (incluidas las solapadas) dentro del texto NFC de ese documento. La respuesta también expone `evidenceDocumentCount`, `contextDocumentCount` y `evidenceDocumentCoverage`: proporción de documentos de contexto donde aparece al menos un segmento de la respuesta. Esto permite observar si el soporte léxico está concentrado en un capítulo o distribuido entre varios, sin multiplicar innecesariamente los fragmentos devueltos.

**Límite:** la distribución documental y la frecuencia son propiedades de coincidencia textual. No miden si los documentos son pertinentes, si la frase responde a la pregunta ni si la relación entre capítulos es causal o semánticamente válida. La búsqueda cuenta coincidencias literales NFC; no reconoce paráfrasis.


## Regresiones de offsets Unicode y coincidencias solapadas

Las pruebas de evidencia ahora incluyen coincidencias solapadas (por ejemplo, `ana` dentro de `banana`), texto con un carácter suplementario antes de la evidencia y texto descompuesto en Unicode que debe coincidir tras normalización NFC. Los offsets se verifican en puntos de código del documento NFC: un emoji inicial ocupa un punto de código, aunque utilice dos unidades UTF-16; la secuencia acentuada descompuesta se compara como su forma NFC.

Estas pruebas fijan el contrato de offsets normalizados y el recuento de apariciones, sin afirmar que las formas ortográficas equivalentes o paráfrasis se reconozcan más allá de NFC.


## Huellas SHA-256 de respuesta y documentos de evidencia

El verificador calcula `answerSha256` sobre la respuesta normalizada NFC y, para cada localizador, `excerptSha256` sobre el segmento literal y `documentSha256` sobre el documento completo normalizado NFC. Los hashes usan SHA-256 sobre UTF-8, se calculan sin incluir el texto completo en los metadatos de evidencia y permiten comprobar si el snapshot documental cambió entre auditorías. El hash de documento se calcula una sola vez por documento y llamada al verificador.

Las pruebas verifican formato hexadecimal de 64 caracteres, estabilidad ante cambios de número de revisión cuando el texto es idéntico y cambio de hash al modificar el contenido. La revisión sigue siendo metadato independiente del hash.

**Límite:** un hash identifica bytes normalizados; no autentica autoría, licencia, identidad del revisor ni veracidad del texto. Tampoco demuestra que el fragmento respalde semánticamente la respuesta. Para reconstruir el snapshot se necesita conservar el documento original y su procedencia fuera del hash.


## Política conservadora de anclas en recuperación narrativa

El recuperador distingue hallazgos `supported`, `candidate` y `ambiguous`. Solo las anclas con estado `supported` aportan `anchorBoost` al score de una oración. Los hallazgos candidatos o ambiguos siguen incluidos en `matchedAnchors` para trazabilidad, pero no pueden elevar la posición de una oración ni reforzarse a sí mismos en el ranking.

Cada candidato expone `supportedAnchorCount` y `unconfirmedAnchorCount`, para que los consumidores puedan distinguir evidencia estructural respaldada de hallazgos aún no confirmados. La etiqueta `supported` sigue siendo una afirmación del analizador productor y no equivale a gold humano ni a prueba de correferencia o semántica.

La regresión compara las puntuaciones sin anclas con las puntuaciones al adjuntar por separado un ancla `candidate` y una `ambiguous`: deben permanecer idénticas. También verifica que una ancla `supported` sí aporta el impulso configurado. Esta política reduce la posibilidad de que una hipótesis estructural débil sesgue la recuperación; no mejora por sí sola la calidad lingüística del analizador que produce las anclas.


## Métricas de recuperación por tarea y answerability

El evaluador de recuperación ahora informa por separado `questionCount` (todas las preguntas del split seleccionado), `questionWithEvidenceCount` (preguntas con evidencia localizable) y `questionWithoutEvidenceCount` (preguntas sin spans de evidencia). También publica `answerabilityCounts` para `answerable`, `insufficient` y `contradictory`, y desglosa Recall@5/MRR por tarea en `byTask`, además de idioma y variante.

Las preguntas sin evidencia —incluidas las de información insuficiente— cuentan en cobertura y answerability, pero no se introducen como fallos de recuperación de spans ni contaminan el denominador de Recall@k/MRR. Las preguntas contradictorias con spans permanecen en el subconjunto con evidencia y sus métricas se pueden analizar por tarea y answerability.

La prueba añade una pregunta insuficiente a un relato de test y comprueba que el total pasa a dos, una tiene evidencia, una no la tiene, y el recall se mantiene calculado sobre la única pregunta con evidencia. Esto evita ocultar preguntas de abstención al informar cobertura, sin atribuir al recuperador una capacidad de decidir answerability que esta métrica no evalúa.
