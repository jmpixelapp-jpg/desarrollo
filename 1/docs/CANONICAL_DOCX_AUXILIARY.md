# Contrato auxiliar DOCX normalizado — Área 1

**Versión del sidecar:** 1.0.0  
**Versión del adaptador canónico:** 1.2.0 cuando se proporciona el sidecar; 1.1.0 se conserva cuando la propiedad no está presente.  
**Contrato común:** 1.0.0 (sin cambios).  
**Estado:** consumidor/validador implementado y VALIDADO en Área 1 por CI #46497860157; emisión desde el lector anfitrión pendiente.

## 1. Límite de responsabilidad

El adaptador no reabre DOCX, ZIP, relaciones ni OOXML. Consume \`source.auxiliaryStories\`, una salida serializable que debe producir el lector propietario. Este contrato conserva las historias extraídas y comprueba sus offsets y anclas; no convierte notas, encabezados, pies o comentarios en texto del cuerpo.

La propiedad es opcional para mantener compatibilidad con las salidas anteriores. Su ausencia significa **no informado**; no significa que el documento no tenga contenido auxiliar. No se permite declarar \`not-present\` sin que el lector haya comprobado esa ausencia.

## 2. Categorías y estados

El objeto \`categories\` debe declarar exactamente las cinco claves: \`footnotes\`, \`endnotes\`, \`headers\`, \`footers\` y \`comments\`. Cada categoría aporta \`status\`, \`omittedCount\` y \`stories\`.

| Estado | Significado verificable | Requisitos |
|---|---|---|
| \`extracted\` | El lector extrajo todas las historias de la categoría | Una o más historias, todas \`extracted\`, cero omisiones |
| \`partial\` | Se conservaron datos, pero hay historias sin ancla o historias omitidas | Una o más historias y al menos una sin resolver o una omisión |
| \`not-present\` | El lector inspeccionó la categoría y confirmó que no existe | Cero historias y cero omisiones |
| \`omitted\` | El lector detectó contenido, pero no entregó ninguna historia | Cero historias y \`omittedCount\` mayor que cero |
| \`not-reported\` | El lector no informó el resultado de la inspección | Cero historias y cero omisiones; no prueba ausencia |

\`omittedCount\` es el número exacto de historias conocidas que el lector omitió. Cada historia tiene \`status: extracted\` o \`status: unresolved\`. Una historia \`unresolved\` conserva su ID, parte, texto y bloques si pudo extraerlos, pero declara \`unresolvedReason\` y no finge un ancla verificada. Si una categoría contiene historias omitidas o sin resolver, debe declararse \`partial\`.

Los cinco booleanos existentes (\`omittedFootnotes\`, etc.) se mantienen por compatibilidad. Cuando se proporciona el sidecar, cada booleano debe coincidir exactamente con \`omittedCount > 0\` de su categoría.

## 3. Historia auxiliar y bloques

Cada historia contiene ID original, orden único por categoría, \`archivePath\` interno ya resuelto, \`relationshipId\` opcional, estado, texto literal, bloques, anclas y metadatos disponibles (autor, iniciales y fecha). Las claves desconocidas se rechazan.

Cada bloque es \`paragraph\` o \`table-cell\`. Conserva \`styleId\`/\`styleName\`, extracto y rangos UTF-16. \`startUtf16\`/\`endUtf16\` se miden sobre \`story.text\`; \`markupStartUtf16\`/\`markupEndUtf16\` se miden sobre el XML de \`archivePath\`. Son dos espacios de offsets independientes. Los bloques deben cubrir todo el texto, sin gaps salvo el separador exacto \`\\n\\n\`. En bloques de tabla se exigen tableIndex/rowIndex/cellIndex.

Las notas al pie/finales admiten \`role\` opcional \`separator\`, \`continuation-separator\` o \`continuation-notice\`; esas entradas de formato pueden carecer de ancla y nunca se presentan como notas autorales.

## 4. Anclas

Las posiciones del cuerpo conservan paragraphIndex, textOffsetUtf16 absoluto en el texto del cuerpo y markupOffsetUtf16 en word/document.xml. Ambas deben estar dentro del párrafo indicado y no pueden cortar pares sustitutos UTF-16.

| Categoría | Ancla | Datos |
|---|---|---|
| footnotes/endnotes | \`body-reference\` | Punto donde el cuerpo referencia el ID de la nota |
| comments | \`body-range\` | Posición inicial/final; puede cruzar párrafos |
| headers/footers | \`section-reference\` | sectionIndex, variante default/first/even, herencia direct/inherited |

Una historia de encabezado/pie reutilizada por varias secciones se conserva una sola vez con varias referencias; no se duplica su texto por sección. No se asignan números de página físicos.

## 5. Salida y compatibilidad

Con sidecar válido, el resultado incluye \`auxiliaryContent\` con schema 1.0.0, sourceDocumentId, bodyDocumentId, revision, readerVersion opcional y las cinco categorías. La versión del adaptador pasa a 1.2.0. Sin sidecar se mantiene salida 1.1.0 y el comportamiento previo de los booleanos.

El texto auxiliar no se añade a document.text, no altera offsets, no cambia referencias del cuerpo ni crea capítulos/documentos. \`partial\`/\`omitted\` propaga estado parcial al resultado y al libro. \`not-reported\` se conserva y advierte, pero no se transforma en not-present.

## 6. Límites y seguridad

- 100.000 historias agregadas y por categoría.
- 250.000 bloques y 250.000 anclas agregados.
- 16 Mi UTF-16 por historia; 64 Mi unidades UTF-16 y 128 MiB UTF-8 agregados.
- Rutas internas de hasta 2.048 caracteres; relativas, normalizadas, sin traversal, barras inversas, controles ni prefijo de unidad.
- Rechazo de IDs/órdenes duplicados, estados contradictorios, claves desconocidas, extractos alterados, gaps inesperados, UTF-16 malformado, offsets fuera de rango y anclas de categoría incorrecta.
- No se abren relaciones externas, se realizan peticiones, se reescribe el archivo ni se modifica el manuscrito.

## 7. Pruebas y límite de integración

Las pruebas del adaptador cubren las cinco categorías, notas especiales, celdas/tablas, herencia de encabezados, comentarios entre párrafos, estados de cobertura, anclas fuera de rango, path traversal, IDs/órdenes duplicados, bloques y extractos alterados, UTF-16 inválido, coherencia con indicadores heredados, orden determinista y serialización. El puente verifica el paso JSON y el rechazo de rutas adulteradas.

Estas pruebas validan el contrato consumidor de Área 1. No ejecutan readNarrativeDocxFile ni demuestran que el lector anfitrión extraiga las historias. Su emisión desde el lector propietario permanece pendiente y se coordina mediante PROPUESTA_DOCX_CONTENIDO_AUXILIAR.md.


## Validación CI del consumidor ING-027

[Cross-area contract integration #46497860157](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497860157), snapshot de implementación \`a0b599141c5cabd15c2db1b3c17ce29f6009280c\`, SUCCESS. Type-check/build 1/2/3 aprobados; Área 1 611/611, Área 2 546/546, Área 3 989/989 e integración 21/21. La suite DOCX quedó 42/42 y el puente 18/18.

El cierre valida el consumidor, el sidecar serializable y sus invariantes con fixtures. No certifica la extracción real de relaciones/partes OOXML ni la emisión de \`source.auxiliaryStories\` desde \`readNarrativeDocxFile\`.
