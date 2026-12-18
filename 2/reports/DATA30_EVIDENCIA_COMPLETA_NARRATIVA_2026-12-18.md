# DATA-30 — completitud de evidencia narrativa entre documentos

**Fecha:** 2026-12-18  
**Área:** exclusivamente `2/` (DATA-30)  
**Rama:** `data30/narrative-evidence-completeness-20261218`  
**Estado:** implementado en rama; validación CI pendiente.

## Problema corregido

El evaluador de supervisión narrativa ya medía la clase de respuesta, el texto exacto y la proporción de citas que coincidían con spans revisados. Sin embargo, un modelo podía citar correctamente una sola parte de una pregunta cuya respuesta dependía de varias evidencias repartidas entre capítulos y conservar un `citationSupportRate` del 100 %. Esa cifra no demostraba que hubiese integrado todas las partes necesarias.

## Cambio implementado

En `src/narrative-supervision.ts` se añadieron métricas compatibles con las existentes:

- `evidenceSpanCount`: cantidad total de spans revisados requeridos.
- `evidenceSpansCited`: spans requeridos citados con offsets, documento y revisión exactos.
- `evidenceSpanRecall`: spans requeridos correctamente citados / spans requeridos.
- `evidenceBearingQuestions`: preguntas cuyo gold contiene evidencia.
- `completeEvidenceQuestions` y `completeEvidenceRate`: preguntas con todos los spans requeridos citados / preguntas con evidencia.
- `crossDocumentEvidenceQuestions`: preguntas cuya evidencia requerida procede de más de un documento.
- `completeCrossDocumentEvidenceQuestions` y `crossDocumentEvidenceCompleteness`: preguntas multi-documento con todos los spans requeridos citados / preguntas multi-documento.

Las mismas métricas se calculan en agregado y por idioma, variante exacta y tarea. Se conservan las métricas anteriores para mantener comparabilidad. Las citas siguen validándose contra el texto y la revisión exactos; citas inventadas, duplicadas o fuera de la historia continúan rechazándose.

## Pruebas agregadas

En `tests/narrative-supervision.test.mjs`:
1. Un caso con dos documentos y dos spans requeridos comprueba que citar ambos produce completitud 1,0.
2. El mismo caso con una sola cita produce recall 0,5 y completitud 0,0.
3. El caso con varias preguntas verifica que el porcentaje de citas respaldadas puede ser 1,0 mientras la completitud de evidencia sigue siendo 0,0; evita confundir precisión de las citas con cobertura íntegra.
4. Se comprueba el desglose por idioma, variante y tarea.

## Separación de estados

**Implementado:** código y pruebas nuevas en esta rama.  
**Ejecutado:** build y pruebas de GitHub Actions ejecutadas sobre el commit `de3212e0d30e508738aa59c6fe89eee513dc929f`; no se ejecutó entrenamiento neuronal DATA-30 en esta tanda.  
**Validado:** el workflow [Area 2-3 narrative integration #50265727296](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50265727296) terminó `success`. El build independiente de `2/` pasó; la suite de `2/` registró **3.078 aprobadas, 0 fallidas**; la integración real `2 → 3` registró **19 aprobadas, 0 fallidas**.  
**Mejorado mediante evidencia:** las pruebas verifican que una pregunta con dos spans en dos documentos obtiene completitud 1,0 al citar ambos y 0,0 al citar solo uno. Esto valida el nuevo cálculo, no una mejora del modelo aprendido.

El workflow transversal [Cross-area contract integration #50265727261](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50265727261) seguía en ejecución al actualizar este informe; no se incluye como aprobado.

## Datos y entrenamiento

No se añadió corpus, no se modificaron licencias ni manifiestos y no se incorporaron datos al optimizador. No hay nuevos checkpoints ni métricas de aprendizaje en esta tanda. El siguiente avance tras CI es aplicar este evaluador a predicciones retenidas independientes, con datos gold ya revisados, y comparar respuestas parciales frente a respuestas que integren evidencias de varios capítulos.

## Límites

La completitud se calcula contra los spans revisados suministrados por cada anotación. No certifica que la anotación contenga toda la evidencia relevante ni que una inferencia sea verdadera. Tampoco mide por sí sola equivalencia semántica, calidad de continuación o comprensión general en los 30 idiomas y 97 variantes.

## Validación posterior — CI del commit 14df640

Las ejecuciones [Área 2→3 #50272176914](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50272176914) y [transversal #50272177041](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50272177041) finalizaron en success. Se completaron la suite de 2/, las auditorías de corpus de calidad y QA 30/97, las suites de 3/ y las integraciones reales 2→3 y transversales. Estos resultados validan el código y los contratos en CI; no representan entrenamiento narrativo con respuestas humanas gold.

## Incremento inicial de entrenamiento — balance nominal por idioma base (sustituido)

El generador ahora calcula pesos de muestra inversamente proporcionales al número de respuestas del idioma base en train. La suma nominal de pesos de cada idioma observado queda igual, para que un idioma con más ejemplos no domine automáticamente el objetivo de entrenamiento. El reporte expone los recuentos y pesos por idioma. La corrección no crea ejemplos para idiomas ausentes ni equilibra todavía variantes dentro de cada idioma.

Se añadió una regresión con un train sintético intencionalmente desbalanceado (6 ejemplos en español y 3 en chino y árabe): comprueba que los tres idiomas reciben el mismo peso nominal agregado. El fixture solo valida la aritmética; no mide calidad ni aprendizaje lingüístico. El clipping por ejemplo puede cambiar las magnitudes efectivas del gradiente.

Este incremento fue sustituido por el balance jerárquico idioma→variante descrito a continuación. Su estado de CI no valida los cambios posteriores.


## Incremento siguiente — balance jerárquico de variantes y clipping

La ponderación de train se amplió: primero asigna el mismo peso nominal a cada idioma base observado; después reparte la cuota de cada idioma por igual entre sus variantes observadas y entre los ejemplos de cada tag. La prueba añade un segundo tag español (es-MX) con el doble de ejemplos que es-ES y verifica cuotas nominales iguales entre ambas variantes, sin consultar calibration ni test.

Se corrigió además el clipping: el umbral por ejemplo escala con el mismo peso aplicado al gradiente. Un límite fijo después de ponderar podía saturar los ejemplos con más peso y neutralizar parcialmente el balance. La prueba valida la proporcionalidad del umbral; esto no sustituye una comparación experimental con respuestas humanas revisadas.

**Validación de este incremento:** pendiente de CI del commit nuevo. No se declara una mejora de calidad narrativa ni cobertura 30/97.


## Incremento siguiente — visibilidad explícita de huecos en train

Se amplió `trainingBalance.coverage` para informar los 30 idiomas objetivo, los tags del catálogo esperado (la CLI carga el catálogo de Área 2, con hasta 97 variantes), cobertura porcentual, listas de idiomas/variantes ausentes y recuentos por código. Todo se calcula únicamente con ejemplos elegibles de `train`; no consulta etiquetas de `calibration` ni `test`. Los tags ausentes se muestran con cero ejemplos, sin fabricar datos.

Se corrigió además una aserción obsoleta que todavía esperaba el identificador de la política anterior. La prueba de variantes usa ahora un catálogo esperado de cinco tags, cuatro presentes y uno ausente, y comprueba que el informe refleja 3/30 idiomas y 4/5 variantes (fixture sintético de software, no cobertura real del corpus).

**Validación de este incremento:** pendiente de CI del commit más reciente. No se declara mejora de calidad narrativa ni cobertura real del modelo.


La prueba de aislamiento añade `es-AR` únicamente al split `test`, manteniendo el catálogo esperado de seis tags. El reporte de `train` conserva cuatro tags observados y marca `es-AR` y `fr-FR` como faltantes (cero ejemplos), aunque `es-AR` exista en el conjunto retenido. Así se comprueba que la cobertura del entrenamiento no se infla con variantes vistas solo fuera de `train`.


## Incremento — cobertura explícita de train, calibration y test

Se amplió el resumen de cobertura de cada partición para informar el denominador objetivo, idiomas observados, proporción de cobertura, variantes objetivo, variantes observadas, proporción y faltantes, además de recuentos por idioma, tag y tarea. Los recuentos se construyen en una sola pasada por los ejemplos de la partición, evitando recorrer todas las filas una vez por cada idioma, variante y tarea. La salida breve de CLI muestra ahora también la cobertura train y sus listas de faltantes; el detalle completo permanece en el reporte JSON privado.

Las pruebas verifican que una variante que aparece solo en test se cuenta en test, sigue con cero ejemplos en train y continúa apareciendo como faltante del entrenamiento. La cobertura de calibration y test es descriptiva y no participa en el balance ni en los gradientes.

**Interpretación:** esta tanda mejora la observabilidad y el coste del cálculo. No incorpora corpus, no cambia la cantidad de ejemplos entrenados y no demuestra comprensión narrativa ni competencia en 30 idiomas/97 variantes.


## Incremento — prioridades separadas para adquisición y evaluación retenida

El informe de cobertura neural ahora publica `trainAcquisitionPriority` y `heldOutEvaluationPriority` por idioma-variante exacta. El primer ranking considera exclusivamente faltantes de `train`; el segundo considera exclusivamente `calibration` y `test` y conserva sus subtotales separados. Esto evita que una buena cobertura retenida oculte faltantes de entrenamiento, y evita que la adquisición para train se interprete como cobertura de evaluación.

Los faltantes de ejemplos y de obras independientes se suman por celdas tarea/etiqueta; son slots de soporte, no recuentos de documentos únicos. No se transfieren ejemplos entre splits. Se añadió una regresión que cambia el ranking train sin cambiar el ranking held-out.

**Alcance:** mejora de priorización y trazabilidad agregada. No se incorporan documentos nuevos ni se declaran métricas de aprendizaje.


## Corrección de regresiones de CI — 2026-12-18

La ejecución de CI del HEAD `fa02cc866f65a8aca274dbefa4860b30c5a74bae` completó compilación independiente de `2/`, auditoría de unión de corpus externo, auditoría de intake y calidad, compilación de `3/`, suite de `3/` e integración real `2→3`; sin embargo, la suite de `2/` terminó con 2 fallos entre 3.078 pruebas. La primera regresión esperaba una frase de limitación anterior; el informe ahora expresa de forma explícita que el balance observado no implica cobertura de 30 idiomas ni 97 variantes. La segunda esperaba seis ejemplos españoles en el fixture regional, aunque el fixture contiene tres ejemplos `es-ES` y seis `es-MX` (nueve en total). Se corrigieron las expectativas y la documentación, sin cambiar la ponderación, el dataset, ni las particiones. La repetición de CI debe confirmar esta corrección; no se anticipa su resultado.


## Incremento — presupuesto de contexto equilibrado entre documentos

Se sustituyó el reparto puramente proporcional del presupuesto de puntos de código por una asignación con cuota inicial igual por documento y redistribución proporcional de la capacidad restante. La finalidad es evitar que capítulos cortos con pistas narrativas queden casi excluidos cuando se combinan con documentos mucho más extensos. El extractor ahora expone la política, el presupuesto asignado, la cantidad de documentos y el número de documentos truncados, sin publicar el texto fuente ni identificadores de documentos.

Se añadieron regresiones para presupuestos de 500 puntos de código entre documentos de 1.000/100 (resultado 400/100) y 600 entre 1.000/100/100 (resultado 400/100/100), además del rechazo de presupuestos incapaces de reservar un punto de código por documento.

**Alcance y validación:** cambio de extracción de rasgos y contrato, no de corpus ni de particiones. Debe pasar la CI del HEAD nuevo. No se afirma mejora de generación hasta comparar métricas de test con un entrenamiento real de la misma supervisión.


## Diagnóstico de la ejecución DATA-77 observada en CI — run 50276844720

Se descargó y examinó el artefacto agregado de la ejecución DATA-77 del HEAD `e59d876` (anterior al cambio v2 del generador de Área 2). El informe registra 1.940 escritos originales del proyecto, 457 documentos train, 187 calibration y 1.296 test; 7.304 ejemplos train, 3.352 calibration y 18.296 test; ocho tareas y cero ejemplos externos. El reporte registra cobertura nominal de 30/30 idiomas y 97/97 variantes en ese conjunto, pero la evaluación está etiquetada como diagnóstico de desarrollo, no como holdout final independiente, y usa etiquetas débiles, no gold humano.

En las ocho tareas, el promedio macro de recall positivo fue 17,63%, la macro-F1 fue 50,34% y la balanced accuracy macro fue 51,76%. El recall positivo fue especialmente bajo en memoria (0%), coherencia (1,18%), evento (5,06%), carácter (7,35%) y temporal (7,35%). En recuperación de memoria, el cambio conjunto elevó la balanced accuracy de test de 48,40% a 56,94% y el recall de no-respuesta de 47,87% a 93,09%, pero redujo el recall de consultas respondibles de 48,92% a 20,80% y la exactitud de consulta de 45,12% a 37,26%. Por tanto, no se interpreta como mejora global: hay un trade-off de abstención que debe corregirse.

Este informe aporta un punto de partida verificable para priorizar supervisión positiva y calibración de consultas respondibles. No prueba comprensión narrativa semántica, no sustituye evaluación humana y no mide el nuevo generador v2 de Área 2. El entrenamiento DATA-77 usa escritos originales del proyecto, sin corpus externo en esa ejecución.


## Incremento — trazabilidad léxica de la respuesta generada

Se añadió a la inferencia del generador narrativo el campo evidenceVerification. El verificador busca la respuesta completa en forma literal sobre el texto NFC de cada documento y devuelve coincidencias con índice documental, ID/revisión disponibles, fragmento y offsets en puntos de código Unicode. Si no existe coincidencia exacta, el estado es no-exact-match y la lista queda vacía; no se fabrican citas ni se elevan coincidencias parciales a evidencia.

La prueba cubre un fragmento español, un fragmento chino con offsets Unicode, metadatos de documento y una respuesta no presente. Esto permite distinguir una salida con procedencia textual rastreable de otra sin coincidencia textual.

**Límite fundamental:** la coincidencia literal no demuestra implicación semántica, causalidad ni corrección de la respuesta; las paráfrasis pueden no coincidir y una cita literal puede ser irrelevante. No se afirma comprensión narrativa ni mejora de calidad por este cambio. La validación semántica requiere anotaciones humanas independientes y métricas de precisión de evidencia.


## Incremento — cobertura literal por segmentos de respuesta

El verificador mantiene la coincidencia exacta de la respuesta completa como condición separada y ahora calcula cobertura literal por segmentos de puntuación/párrafo. Devuelve segmentos coincidentes, segmentos sin coincidencia, recuentos y fracción de cobertura. La regresión comprueba una respuesta de dos frases con solo una presente: cobertura 0,5, pero estado global `no-exact-match`. También verifica cobertura completa en chino.

La segmentación es una heurística de puntuación, no un analizador de oraciones universal. La cobertura mide trazabilidad literal y no demuestra implicación semántica, relevancia ni causalidad.



## Incremento — frecuencia y distribución documental de evidencia

El verificador conserva un localizador por documento y ahora cuenta todas las apariciones literales de cada segmento dentro de ese documento mediante `occurrenceCount`. Añade además `evidenceDocumentCount`, `contextDocumentCount` y `evidenceDocumentCoverage`, calculados a partir de los documentos que contienen al menos un segmento coincidente. La métrica permite distinguir evidencia concentrada en un capítulo de evidencia textual distribuida entre capítulos.

La regresión incluye una frase localizada en dos documentos, un tercer documento sin coincidencia y un término repetido tres veces. Se cuentan también coincidencias solapadas; el desplazamiento publicado sigue siendo el de la primera aparición por documento y usa puntos de código sobre texto NFC.

**Límite:** frecuencia y distribución documental no equivalen a relevancia, implicación, causalidad ni corrección narrativa. No se ha incorporado un corpus nuevo ni se ha ejecutado entrenamiento nuevo con este cambio.



## Regresión adicional — offsets Unicode y apariciones solapadas

Se añadieron casos para el recuento solapado de `ana` en `banana` (dos apariciones), un emoji suplementario previo al fragmento y un acento descompuesto que coincide con la respuesta NFC. Se verifican offsets en puntos de código, no unidades UTF-16, y se conserva la normalización NFC.

**Límite:** son pruebas del contrato de localización y conteo literal normalizado, no evaluación semántica ni ampliación del corpus.



## Repetibilidad del entrenamiento DATA-77 — dos ejecuciones consecutivas

Se completaron con éxito dos ejecuciones DATA-77 del mismo estado de código, runs #50280183362 (HEAD `11cf648`) y #50280617835 (HEAD `609a024`). Se descargaron y compararon sus informes agregados JSON: los dos archivos contienen exactamente los mismos campos y valores. Esto confirma repetibilidad del resultado reportado bajo la configuración/semilla de estas ejecuciones; no equivale a una evaluación humana ni prueba mejora de capacidad.

| Indicador | Resultado repetido |
|---|---:|
| Escritos originales leídos | 1.940 |
| Documentos train / calibration / test | 457 / 187 / 1.296 |
| Ejemplos train / calibration / test | 7.304 / 3.352 / 18.296 |
| Ejemplos externos consumidos | 0 |
| Cobertura nominal reportada | 30/30 idiomas; 97/97 variantes |
| Recall positivo macro (8 tareas, etiquetas débiles) | 17,63% |
| Macro-F1 | 50,34% |
| Balanced accuracy macro | 51,76% |

Recall positivo por tarea: character 7,35% (68 positivos); memory 0% (85); event 5,06% (158); dialogue 36,46% (373); reference 61,87% (716); temporal 7,35% (313); causal 21,74% (115); coherence 1,18% (169). La alta exactitud global de algunas tareas está dominada por la clase negativa y no debe interpretarse como detección sólida de señales positivas.

En recuperación de memoria (789 consultas test), la comparación pareada baseline→actual mantiene balanced accuracy 48,40%→56,94% y recall de no-respuesta 47,87%→93,09%, pero recall de consultas respondibles cae 48,92%→20,80%; exactitud de consulta cae 45,12%→37,26% y MRR 94,93%→93,93%. La mejora de abstención no es una mejora global: debe recuperarse sensibilidad a consultas respondibles sin perder control de falsas respuestas.

**Validez:** `evaluationStatus=development-diagnostic-not-final-independent-holdout`, `goldEvaluation=false`, `productionEligible=false`; la supervisión es débil, generada por reglas léxicas/estructurales versionadas. La cobertura 30/30 y 97/97 describe representación de los tags objetivo en el dataset, no paridad de calidad ni rendimiento por variante. No se consumió corpus externo. Runs #50280183362 y #50280617835 publicaron informes agregados; no se publicaron textos fuente ni checkpoints.



## Huellas criptográficas de trazabilidad narrativa

El verificador incorpora `answerSha256` (respuesta NFC), `excerptSha256` (segmento literal NFC) y `documentSha256` (documento completo NFC), calculados con SHA-256 sobre UTF-8. Se calculan los hashes documentales una vez por documento en cada llamada. Las regresiones verifican formato de digest, estabilidad para el mismo texto aunque cambie el campo de revisión y variación cuando cambia el contenido.

Esto permite detectar cambios de snapshot sin copiar los textos al reporte de evidencia. No autentica procedencia ni autoría y no prueba implicación o corrección narrativa. La procedencia verificable sigue dependiendo de los metadatos y registros del corpus.



## Tercera repetición DATA-77 — informe JSON idéntico

La ejecución #50281153449, sobre HEAD `bd24a0d`, también terminó SUCCESS: build y suite completa de COMPRENSIÓN-30, entrenamiento de ocho cabezas, verificación de procedencia, publicación de métricas agregadas y eliminación del checkpoint privado completados. Se descargó su artefacto de informe y se comparó el JSON descomprimido con los artefactos de #50280183362 y #50280617835: los tres bytes JSON tienen el mismo SHA-256 `e1dbb282b7526635b25803ce43dc05989b38d931802e71b43a7a92fff9d4afa4`. Por tanto, el resultado de DATA-77 es reproducible en tres ejecuciones. El digest del ZIP no se usa para esta comparación porque incluye metadatos del archivo comprimido.

La repetición confirma reproducibilidad, no progreso de calidad: se mantienen las métricas y limitaciones descritas arriba (etiquetas débiles, cero datos externos, sin evaluación gold humana y no elegible para producción). Esta ejecución no valida los cambios posteriores de trazabilidad SHA-256 del generador narrativo, que requieren CI en el HEAD nuevo.


## Recuperación narrativa: anclas no confirmadas fuera del impulso de ranking

Se endureció la política de recuperación: solo anclas `supported` suman al score. Las anclas `candidate` y `ambiguous` se conservan como metadatos trazables, pero no alteran la puntuación. Los candidatos informan `supportedAnchorCount` y `unconfirmedAnchorCount`. Pruebas de regresión comparan scores con y sin cada tipo de ancla y confirman que los dos estados no confirmados no cambian el ranking, mientras que `supported` sí aplica el impulso configurado.

Esto es una mejora de seguridad/calibración del recuperador, no una mejora demostrada de recall o comprensión. La calidad de la etiqueta `supported` depende del analizador que la produce y no es automáticamente gold humano.


## Evaluación narrativa: cobertura de preguntas y métricas por tarea

Se amplió el informe del recuperador con total de preguntas del split, preguntas con/sin evidencia, conteos por answerability y métricas Recall@5/MRR por tarea. Las preguntas sin evidencia ya no desaparecen silenciosamente del reporte, pero tampoco se cuentan como fallos de localización de spans: el denominador de Recall@k y MRR sigue limitado a preguntas con evidencia. Se añadió una regresión con pregunta `insufficient-information` que verifica la separación.

No se declara una mejora de precisión, recall o comprensión a partir de esta instrumentación. El resultado mejora la observabilidad del conjunto de evaluación y permite detectar si la cobertura de abstención está ausente o desbalanceada.
