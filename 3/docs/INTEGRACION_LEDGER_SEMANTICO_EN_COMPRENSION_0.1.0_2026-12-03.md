# Integración del ledger semántico en la comprensión completa (3 de diciembre de 2026)

## Objetivo

Componer anotaciones semánticas ya producidas y auditadas dentro de la respuesta de comprensión de cada documento y del informe de proyecto, sin generar predicciones ni completar campos ausentes.

## Contrato de documento

`understandMultilingualDocument(snapshot, { semanticAnnotations })` acepta un bundle explícito con los cinco informes:

- `clauseGraph`
- `entities`
- `propositionFrames`
- `eventParticipants`
- `concordance`

El bundle se entrega completo. `buildMultilingualDocumentInterpretationLedger` valida que todos los informes pertenezcan exactamente al mismo `projectId`, `documentId` y `revision`; verifica colecciones, contadores, identificadores, spans UTF-16 y consistencia de proposiciones antes de construir el ledger.

Cuando el bundle no se suministra, no se crea ledger. Si se suministra pero sus datos no cuadran, la operación falla en lugar de ocultar o reemplazar el informe.

La respuesta incorpora:

- `interpretationLedger`, con proposiciones, marcos, menciones, participantes, relaciones de cláusula, concordancias, cobertura y huecos.
- Contadores de proposiciones, entidades, menciones, participantes, concordancias, operadores y proposiciones completas/incompletas.
- `interpretationStatus = audited-annotation-ledger-composed-review-pending` solo cuando el ledger fue construido; de lo contrario conserva `surface-evidence-collected-semantic-resolution-pending`.

## Contrato de proyecto y adaptadores

Cada entrada de `understandMultilingualProject` puede incluir `semanticAnnotations`. El informe del proyecto agrega los contadores sin mezclar identidades ni spans entre capítulos.

El handler de un documento acepta `request.options.semanticAnnotations`. El handler batch acepta `request.options.semanticAnnotationsByDocument`, un mapa indexado exclusivamente por los `documentIds` solicitados. La respuesta `byLanguage` añade el número de documentos anotados, proposiciones, entidades, participantes, concordancias, operadores y proposiciones completas/con canales pendientes.

Las claves de un mapa batch que no correspondan a documentos solicitados se rechazan. Cada bundle se valida contra el snapshot de su propio capítulo.

## Regresiones añadidas

- Incorpora un ledger sintético válido al resultado de documento completo y comprueba sus canales.
- Mantiene ausente el ledger cuando no se entregan anotaciones.
- Rechaza un bundle cuya revisión no coincide con el snapshot.
- Agrega ledgers de un capítulo y conserva otro capítulo sin bundle.
- Rechaza contadores inconsistentes y nodos de grafo de otro documento.
- Verifica canales presentes y ausentes sin rellenarlos.
- Verifica la entrega de bundles por handlers simple y batch y rechaza claves batch no solicitadas.

Los fixtures son sintéticos: prueban composición, trazabilidad y contratos, no exactitud lingüística ni adjudicación humana.

## Cola de tareas para completar anotaciones

Cuando existe `interpretationLedger`, el informe del documento añade `annotationCompletionQueue`. La cola se genera exclusivamente desde los canales que el ledger declara ausentes y conserva cada tarea ligada al `projectId`, `documentId`, `revision` y span contextual de su proposición.

Cada tarea usa estado `annotation-needed` y motivo `channel-not-present-in-source-reports`. Sus canales son menciones de entidades, participantes de eventos, relaciones de cláusula, concordancia de participantes, pares de operadores y pistas de operadores. El identificador de tarea es determinista por proposición/canal.

La respuesta de documento añade `counts.annotationCompletionTasks`. El informe de proyecto agrega el total y los totales por canal. El adaptador batch agrega las mismas medidas por idioma en `byLanguage.annotationCompletionTasks` y `byLanguage.annotationTasksByChannel`.

Una tarea solo pide que se revise y anote ese canal; no afirma que el fenómeno exista. El span entregado es contexto de proposición, no evidencia específica de la anotación. La cola no modifica el ledger, no crea etiquetas y no sustituye revisión humana ni un proceso de adjudicación.

## Límites de interpretación

El ledger es una composición de informes upstream. No descubre entidades, participantes o relaciones, no resuelve correferencia, no determina verdad ni causalidad, y no convierte etiquetas distintas en error. La cobertura incompleta identifica canales pendientes; no es evidencia de ausencia semántica. Recibos y etiquetas de origen no acreditan por sí solos independencia, competencia o aprobación de los anotadores.

La integración técnica y sus tests no demuestran comprensión humana validada ni aprobación lingüística de los 30 idiomas o de las 97 variantes regionales.


## Integridad Unicode de evidencias de anotación

La validación de evidencias del ledger y de los recibos de anotación exige que el texto fuente y cada fragmento sean UTF-16 bien formados. Los offsets de inicio y fin también deben coincidir con límites de puntos de código: no se acepta una anotación que capture únicamente la unidad sustituta alta o baja de un emoji u otro carácter suplementario. Se conserva el convenio UTF-16 del proyecto; esto no impone límites de grafema y no reemplaza la revisión de la evidencia semántica.
