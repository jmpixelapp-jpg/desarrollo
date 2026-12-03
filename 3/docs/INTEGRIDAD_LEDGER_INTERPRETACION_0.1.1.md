# Integridad de composición del ledger de interpretación (0.1.1)

Área: COMPRENSIÓN-30 (`3/`). Fecha: 2026-12-03.

## Cambio ejecutable

`buildMultilingualDocumentInterpretationLedger` ahora contrasta los informes de entrada con sus colecciones fuente antes de ensamblar el documento:

- menciones de entidad: total, entidades distintas, procedencia humana/sintética e IDs de mención únicos;
- marcos proposicionales: número de proposiciones, pares de operadores y proposiciones con operadores;
- participantes de eventos: total y procedencia humana/sintética;
- concordancias: total, etiquetas coincidentes y etiquetas diferentes;
- grafo de cláusulas: IDs de relación únicos.

Los contadores faltantes, negativos, no enteros o inconsistentes invalidan la composición. Los IDs repetidos de menciones y relaciones tampoco pasan al ledger.

## Pruebas

Se añaden seis pruebas sintéticas de rechazo para discrepancias de contadores, duplicación de menciones, contadores de operadores, participantes, concordancias e IDs de relaciones. Las pruebas verifican la frontera del ledger; no demuestran interpretación lingüística ni calidad del corpus.

## Límites

El ledger continúa componiendo anotaciones explícitas. No genera interpretaciones, no rellena huecos, no infiere correferencia, causalidad, agencia o alcance semántico. Los fixtures sintéticos no equivalen a evaluación humana ni a validación de los 30 idiomas.
## Cobertura de anotación por proposición

Cada proposición del ledger expone ahora `annotationCoverage` con siete canales independientes: marco predicativo, menciones de entidad, participantes de evento, relaciones de cláusula, concordancias de participantes, pares de operadores y pistas individuales de operadores. `missingAnnotationChannels` enumera los canales ausentes para esa proposición.

La cobertura es descriptiva: un canal ausente significa que no hay una anotación disponible en los informes recibidos, no que el fenómeno no exista en el texto. El ledger no completa automáticamente esos huecos. Se añaden dos pruebas sintéticas para comprobar tanto la ausencia explícita como la presencia de canales.

## Resumen de cobertura documental

Además de la cobertura individual por proposición, el ledger ofrece `coverage`: total de proposiciones, proposiciones con todos los canales presentes, proposiciones con canales pendientes y número de proposiciones cubiertas por cada canal. Los valores son recuentos descriptivos de anotaciones disponibles, no puntuaciones de comprensión ni medidas de corrección semántica.

Una proposición solo se considera completa respecto de estos siete canales cuando los siete contienen anotación. La ausencia se conserva como pendiente de evidencia; no se interpreta como negación del fenómeno. Se añadieron pruebas sintéticas para el resumen agregado y el caso completo.

## Cola ejecutable de tareas de anotación

Se incorpora `buildMultilingualAnnotationCompletionQueue(ledger)`. La función transforma cada canal pendiente de cada proposición en una tarea determinista con ID estable, proposición, span de contexto, canal solicitado y estado `annotation-needed`. Devuelve totales globales y por canal, y rechaza IDs de proposición vacíos o duplicados y canales desconocidos o repetidos.

La cola sirve para dirigir el trabajo de anotación y revisión. No afirma que la entidad, relación, participante u operador exista: únicamente señala que ese canal no aparece en los informes fuente. El span identifica el contexto proposicional, no una evidencia específica ya descubierta para el canal. El anotador debe localizar y registrar esa evidencia antes de dar la tarea por resuelta.

Se añaden pruebas sintéticas para la generación determinista, la cola vacía cuando todos los canales están cubiertos y el rechazo de proposiciones duplicadas.

## Seguimiento de evidencia presentada

Se incorpora `reconcileMultilingualAnnotationSubmissions(queue, receipts)` para vincular recibos de anotación con las tareas generadas por la cobertura. Cada recibo identifica la tarea, un ID de anotación, la referencia del anotador y un span de evidencia. La función comprueba que la tarea exista, que el ID de anotación sea único y que el span coincida literalmente con un fragmento UTF-16 del contexto proposicional.

El resultado distingue tareas `annotation-needed` de tareas `evidence-submitted-awaiting-review`, e informa cuántos recibos y referencias de anotador se han presentado. Una presentación no cierra la tarea ni se considera validada o adjudicada. El informe no persiste datos y no sustituye revisión humana.

Se añaden pruebas sintéticas para recibos válidos, spans fuera del contexto, tareas desconocidas e IDs de anotación duplicados.

### Trazabilidad de cada recibo

El informe de progreso conserva ahora, por tarea, cada `annotationId`, la referencia del anotador y el span UTF-16 presentado. Los recibos se ordenan por `annotationId` para que la salida sea determinista. Esto permite rastrear la evidencia presentada en revisiones posteriores sin volver a reconstruirla a partir de contadores agregados.

La conservación del recibo no implica aceptación, independencia entre anotadores, validez semántica ni adjudicación. El estado sigue siendo `evidence-submitted-awaiting-review` hasta que un proceso humano independiente registre una decisión.

### Precisión de offsets

Tanto el span de contexto de la tarea como cada evidencia recibida deben usar offsets UTF-16 enteros seguros, con inicio no negativo, final posterior al inicio y longitud idéntica a la cantidad de unidades UTF-16 del fragmento. Se rechazan offsets fraccionarios y contextos cuyo span no corresponda a la longitud del excerpt. Las pruebas cubren ambos casos.

## Integridad de métricas del grafo de cláusulas

La validación del ledger contrasta también los contadores del grafo de cláusulas con las colecciones fuente: proposiciones, relaciones, raíces, nodos inaccesibles, nodos aislados, componentes cíclicos y proposiciones únicas incluidas en ciclos. Se rechazan métricas inconsistentes e IDs duplicados en el inventario de nodos, raíces y subconjuntos. Esta comprobación evita publicar resúmenes estructurales que contradigan las filas del grafo.

Se incorporan tres regresiones sintéticas: contador de raíces inconsistente, IDs de proposición repetidos y subrecuento de proposiciones en ciclos. Estas pruebas verifican integridad de datos, no la corrección lingüística de las relaciones anotadas.
