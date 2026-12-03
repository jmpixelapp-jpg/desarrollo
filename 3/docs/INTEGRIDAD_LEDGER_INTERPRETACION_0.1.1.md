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
