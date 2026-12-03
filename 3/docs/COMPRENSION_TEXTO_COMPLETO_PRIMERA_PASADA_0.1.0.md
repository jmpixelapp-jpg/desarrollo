# Primera pasada integrada desde el escrito completo

**Módulo:** \`multilingual-document-understanding.ts\`  
**Versión:** 0.1.0  
**Estado:** implementación de primera pasada; no certifica comprensión semántica final.

## Entrada y salida

\`understandMultilingualDocument(snapshot)\` recibe un único \`DocumentSnapshot\` original y conserva proyecto, documento, revisión, idioma y offsets UTF-16. Ejecuta en una sola operación:

- integridad Unicode y estilos de salto de línea;
- el motor narrativo de 30 idiomas `analyzeNarrativeSignals`, que añade candidatos de evento/diálogo, temporalidad, negación, condición, modalidad, pregunta y referencias pronominales con evidencia;
- segmentación ortográfica;
- hipótesis de límites de fragmentos;
- candidatos de conectores, negación, modalidad y formas verbales;
- candidatos de diálogo delimitado por comillas;
- unidades con señales verbales como candidatos de evento.

La salida consolida conteos, evidencias y estado de cada flujo. Se exporta desde \`src/index.ts\`.

## Restricciones semánticas deliberadas

No se asigna hablante a una cita, no se confirma un evento por encontrar una forma verbal, ni se convierte un conector causal en una relación causa-efecto. Tampoco se inventan personajes, antecedentes pronominales, agentes o cronologías. Las salidas son candidatas con evidencia literal y se abstienen donde el analizador no puede resolver el significado.

## Validación

Las pruebas cubren los 30 códigos de idioma configurados, offset UTF-16 con caracteres suplementarios, español, chino y japonés, citas emparejadas y no emparejadas, límites de tamaño y la no promoción de señales superficiales a hechos semánticos.

## Límite de aceptación

Este módulo reduce la fragmentación del pipeline y crea una entrada ejecutable desde texto completo; no demuestra todavía comprensión completa ni precisión nativa en 30 idiomas. La aceptación final requiere corpus elegible, evaluación por idioma/fenómeno y resolución semántica validada.

## Integración en el motor snapshot-first

La primera pasada está registrada como operación \`multilingual-document-understanding\` en el dispatcher y en el registro snapshot-first. El host entrega un único \`DocumentSnapshot\`; la operación devuelve el informe integrado, mantiene el idioma/revisión y permite cancelación cooperativa antes del análisis. Esto vuelve invocable la ruta desde el ejecutor del producto sin declarar resueltas las ambigüedades semánticas.

## Ampliaciones posteriores de la pasada integrada

La operación ahora incluye también:

- atribución dialogal como candidato a partir de inventarios de verbos de habla para los 30 códigos base, sin resolver automáticamente al hablante;
- inventarios pronominales/referenciales para los 30 códigos base, con contexto y antecedente sin resolver;
- reutilización de las mismas unidades segmentadas para reducir trabajo duplicado entre analizadores;
- asociación lineal de candidatos verbales con unidades ordenadas por offsets;
- ejecución por lote desde CLI para varios capítulos, con agregados por idioma y reportes independientes por documento.

El comando \`npm run document:understand --\` recibe un snapshot, un array de snapshots o un objeto \`snapshots\`/\`documents\`. La salida conserva los informes individuales y no mezcla entidades ni coreferencias entre capítulos.

Estas ampliaciones siguen siendo **candidatos de superficie**. Los inventarios léxicos, fixtures sintéticos y éxitos de build/CI no equivalen a interpretación semántica validada ni a calidad nativa en 30 idiomas.

## Operación snapshot-first por capítulos

La operación pública \`multilingual-document-understanding-batch\` conecta el análisis de varios capítulos al ejecutor del producto. El host debe solicitar una lista explícita y ordenada de \`documentIds\`; el handler exige el mismo número y orden de snapshots resueltos, un único proyecto y revisión de identidad por documento. Rechaza IDs repetidos, documentos no solicitados o contextos incompletos.

La respuesta conserva cada informe individual y agrega métricas por idioma. Comprueba cancelación entre documentos. La agregación no une personajes, referencias, eventos ni antecedentes entre capítulos; la continuidad interdocumental necesita su workflow y evidencia propios.

Las pruebas del motor cubren dos capítulos de idiomas diferentes, orden y duplicados, y una ejecución de un documento por cada uno de los 30 códigos base. Esto verifica la ruta técnica del motor y no acredita semántica nativa ni evaluación gold.


El informe integrado publica `narrativeSignals` con señales, oraciones y candidatos de evento. Los estados `candidate`, `ambiguous`, `hypothetical`, `modal` y `question` se conservan; una señal léxica no confirma un hecho, actor, causa ni cronología. El límite de texto del motor narrativo se alineó a 2.000.000 unidades UTF-16 con el presupuesto del documento completo.


El resultado integrado también incluye `temporalRelations`, construido a partir de eventos candidatos y marcadores temporales explícitos. Propone relaciones locales (`before`, `after`, secuencia no especificada o simultaneidad) y conserva selección de referente `unique`/`ambiguous`; las relaciones siguen siendo candidatas, no cronología absoluta ni causalidad.

## Unión de menciones de entidades de Carpeta 2

La operación snapshot-first de documento completo consume opcionalmente el DTO explícito \`entityMentionDiscovery\` del productor \`narrative-knowledge\` de Carpeta 2. Reutiliza \`adaptNarrativeEntityMentions\` y \`analyzeNarrativeEntityRecurrence\`: no vuelve a descubrir entidades, conserva los IDs de origen, valida cada evidencia contra la revisión exacta del documento y excluye menciones ambiguas de la recurrencia soportada.

La respuesta añade \`upstreamEntityMentions\` cuando el DTO está presente. Si el productor declara estado \`partial\`, el resultado del executor también es parcial y propaga advertencias/omisiones. Si no hay DTO, el análisis superficial sigue funcionando sin inventar identidades.

## Antecedentes pronominales explícitos de Carpeta 2

La operación snapshot-first también acepta el DTO de Área 2 mediante \`options.pronounAntecedentDiscovery\` y lo normaliza con \`adaptNarrativePronounAntecedents\`. Conserva el rol (hablante/destinatario), forma pronominal, entidades candidatas y evidencia exacta; mantiene los estados single-candidate, ambiguous y unresolved como candidatos y siempre \`resolutionStatus=not-confirmed\`. Evidencia con proyecto/documento/revisión incorrectos se rechaza. Si el productor declara cobertura parcial, la ejecución completa también se devuelve como partial con sus warnings y omissions.

## Candidatos de hablante y contexto pronominal de diálogo

Cuando existe un DTO de menciones de Carpeta 2, el adaptador expone \`supportedMentions\` validadas aunque una entidad aparezca una sola vez. El motor usa estas menciones, señales de habla y citas del documento para proponer \`dialogueSpeakerCandidates\`. Las menciones upstream ambiguas quedan excluidas de la asignación de hablante.

Cuando además se entrega \`options.pronounAntecedentDiscovery\`, el informe compara candidatos de antecedente con candidatos de hablante dentro de la misma cita mediante \`dialogueReferenceContext\`. La concordancia es solo contexto corroborante: \`resolutionStatus\` sigue siendo \`not-confirmed\`. Discrepancias, múltiples candidatos y ausencia de evidencia se mantienen visibles, y cada span debe coincidir con la revisión exacta.

## DTOs por capítulo y recurrencia por ID de origen en modo batch

La operación \`multilingual-document-understanding-batch\` acepta opcionalmente dos mapas en \`request.options\`, indexados por los \`documentIds\` explícitos:

- \`entityMentionDiscoveriesByDocument\`: DTO de menciones de entidades de Carpeta 2 por capítulo.
- \`pronounAntecedentDiscoveriesByDocument\`: DTO de antecedentes pronominales por capítulo.

El handler rechaza claves que no correspondan a documentos solicitados, valida cada DTO contra el snapshot exacto, propaga estado parcial, y añade en el informe de cada capítulo recurrencias, candidatos de hablante y contexto pronominal cuando existe evidencia suficiente. Las menciones ambiguas no se usan para atribución de hablante.

El agregado \`entityIdRecurrence\` agrupa únicamente menciones \`supported\` con idéntico \`entityKind/entityId\` upstream observadas en más de un documento. Cada grupo conserva documento, revisión y evidencia literal. La etiqueta \`same-upstream-entity-id-observed-not-identity-adjudicated\` es deliberada: confirma que el productor repitió un ID, no que el sistema haya adjudicado de manera independiente identidad narrativa. Nunca se fusiona por parecido de nombres, pronombres o proximidad textual.

## Continuidad explícita de objetos por capítulo

El análisis snapshot-first y el batch aceptan opcionalmente \`narrativeObjectEventBatch\` / \`objectEventBatchesByDocument\` del productor de Área 2. Cada sobre debe coincidir exactamente con proyecto, documento, revisión y contrato \`0.1.0\`. Se ejecuta el auditor de continuidad de objetos ya existente en Área 3, sin volver a descubrir eventos desde el texto.

Se publican eventos indexados, objetos indexados, hallazgos de revisión y exclusiones de eventos ambiguos o sin orden. Un caso como “objeto usado mientras estaba perdido” se conserva como hallazgo editorial candidato con las evidencias recibidas. No se infiere posesión, ubicación, pérdida, recuperación ni causalidad a partir de una coincidencia léxica; el lote upstream debe declarar los eventos y su orden.
