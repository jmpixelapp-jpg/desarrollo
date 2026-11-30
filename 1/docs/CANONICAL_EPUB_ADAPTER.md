# Adaptador EPUB al modelo canónico

**Módulo:** `src/canonical-epub-adapter.ts`  
**API pública:** `buildCanonicalEpubImport(input)`  
**Esquema:** `1.0.0` · **Contrato común:** `1.0.0`  
**Estado:** ING-026 VALIDADA por CI integrada en el alcance del adaptador y los contratos con fixtures serializables. El lector anfitrión aún no emite `source.navigation`; esa integración productiva permanece pendiente.

## Propósito y límite de responsabilidad

El adaptador compone la salida ya decodificada de `readNarrativeEpubFile` con los modelos canónicos TXT/Markdown y el modelo de libro. No abre ZIP, no vuelve a descomprimir, no analiza XML/XHTML y no duplica el lector EPUB existente. Consume `fileName`, metadatos OPF, recursos lineales del spine, texto lineal reconstruido, referencias de origen y saltos de página que el lector anfitrión ya proporciona.

La unidad del spine se conserva como **recurso documental**. No se declara automáticamente que cada recurso XHTML sea un capítulo semántico. La versión actual crea un libro con documentos como hijos ordenados; no inventa contenedores `chapter`, `part` o `volume` cuando el lector no entrega TOC/navegación estructurada.

## Entrada

`buildCanonicalEpubImport` recibe:

- Identidad del proyecto y documento EPUB de origen, revisión y la identidad/revisión del libro canónico.
- `source`: salida del lector EPUB existente, incluidos los recursos lineales del spine y sus offsets en el texto lineal.
- `documents`: un `CanonicalTextDocumentModel` TXT derivado por cada recurso lineal, identificado por `spineIndex`.

Cada snapshot derivado debe conservar exactamente el texto del recurso, usar UTF-8 sin BOM y poseer byteLength/offsetMap acordes con esa representación derivada. El byteLength del EPUB original se mantiene separado de los bytes UTF-8 de cada documento derivado; nunca se confunden ambos espacios de offsets.

## Identidad, orden y composición

El ID derivado es determinista: `<documentId>:spine:<spineIndex>`. El spine index original se conserva aunque existan huecos por recursos `linear="no"` omitidos. El libro usa esos índices como órdenes hermanos explícitos y construye su `readingOrder` en el orden de lectura declarado por el EPUB, no por orden de llegada de arrays.

Se exige exactamente un snapshot por cada recurso lineal entregado. Se rechazan IDs duplicados, revisiones/proyectos distintos, contenido derivado divergente y recursos fuera de orden. Los recursos no lineales se informan como omisiones y hacen que el resultado sea `partial`.

## Títulos y procedencia

El título del recurso conserva dos estados:

- `matched-in-text`: el título coincide con una línea completa del texto extraído; se conserva evidencia literal con offsets UTF-16 locales.
- `metadata-only`: el título procede de metadatos del lector pero no aparece como línea completa. Se mantiene como metadato sin presentarlo como evidencia del texto.

La estructura no infiere que un título sea un capítulo. Los metadatos `href`, `archivePath`, `idref`, `manifestId`, índice del spine y MIME se conservan en el inventario de recursos.

## Navegación normalizada (EPUB3 nav / EPUB2 NCX)

La salida de navegación es opcional en `source.navigation`. Su ausencia significa **not-reported**: el lector no comunicó si el EPUB contiene navegación. El estado explícito `not-present` solo se admite cuando el lector comprobó que no existe un mapa; requiere cero entradas, cero omisiones y ningún `archivePath`. Los estados `complete` y `partial` requieren la ruta canónica del archivo `nav.xhtml` o `toc.ncx`.

Cada entrada conserva `entryId`, `listKind` (`toc`, `page-list` o `landmarks`), `order`, `parentEntryId` opcional, título, href original y un destino tipado:

- `linear-spine`: requiere `archivePath` y `spineIndex`; el adaptador solo lo vincula a un `documentId` cuando ambos coinciden con el recurso lineal ya validado.
- `nonlinear-resource`: conserva la ruta del recurso sin asignarle un documento canónico inexistente en el spine lineal.
- `unresolved`: conserva el href, sin fabricar una ruta ni un documento destino; exige que la navegación se declare `partial`.
- `external`: conserva únicamente URI `http`, `https` o `mailto`; nunca abre ni solicita el destino.

El árbol se valida por IDs únicos, padre existente del mismo tipo de lista, orden hermano único, ausencia de ciclos y profundidad máxima de 128. La salida se aplana en preorden determinista, agrupada como TOC, page-list y landmarks. El presupuesto es de 100.000 entradas. Una navegación parcial propaga `partial` al resultado y al libro.

**Regla editorial:** la jerarquía del TOC, el texto de sus etiquetas y el nivel de anidación no prueban que un elemento sea parte, volumen o capítulo. El adaptador conserva el mapa como sidecar y no crea contenedores editoriales ni evidencia textual por inferencia.

### Locators y rutas

`archivePath` representa un miembro ZIP ya resuelto y normalizado: relativo, separado con `/`, sin segmentos vacíos, `.`, `..`, barras invertidas, controles ni prefijo de unidad. El `href` original es una URI relativa al OPF; puede incluir `../`, query o fragmento, pero no puede ser absoluto, tener esquema externo en un recurso interno, usar barras invertidas ni controles. Los destinos externos quedan separados y limitados a los esquemas indicados.

El adaptador no vuelve a resolver hrefs, no descomprime ZIP y no decodifica rutas porcentuales. Corresponde al lector anfitrión resolver cada URI contra la ubicación del OPF y entregar el `archivePath` canónico resultante. Las referencias XHTML y los page-breaks se siguen cotejando con el archivo del recurso del spine.

## Referencias de origen y páginas

Las referencias del lector que usan offsets globales del texto EPUB se transforman a offsets UTF-16 locales dentro de cada documento derivado. Cada referencia mantiene `archivePath`, índice de spine, `elementId`, tipo de bloque, extracto exacto y offsets de marcado XHTML. El campo `markupOffsetUnit` declara explícitamente UTF-16: esos offsets se miden sobre el marcado fuente del recurso, no sobre el texto reconstruido.

Los saltos de página explícitos mantienen etiqueta, ID, archivo, spine index, offset de texto local y offset de marcado. No se inventan páginas a partir de párrafos o longitud del texto.

Los separadores `\n\n` insertados entre recursos se exponen por separado y no se asignan artificialmente a un capítulo.

## Validaciones

Se validan límites del archivo, texto, número de recursos, referencias y saltos de página; rutas ZIP canónicas y hrefs relativos; rangos de cada recurso y su texto literal; ausencia de prefijos/sufijos no asignados al spine; separadores inter-recurso; identidad y formato de los snapshots derivados; orden de recursos, referencias y offsets de marcado por recurso; páginas y offsets dentro del recurso correcto; pares sustitutos UTF-16; árbol de navegación, padres, órdenes, ciclos, tipos de destino y correspondencia exacta entre destino lineal, archivo y spine; y consistencia del modelo de libro final.

La forma del snapshot recibido se valida antes de acceder a sus campos internos para que entradas malformadas sean rechazadas sin excepciones accidentales.

## Presupuestos

- EPUB original: 20.000.000 bytes.
- Texto reconstruido: 100.000.000 unidades UTF-16.
- Recursos del spine: 2.000.
- Referencias de origen: 250.000.
- Saltos de página: 100.000.

## Pruebas

La suite del adaptador contiene 35 casos positivos y adversos (26 del adaptador del spine y 9 de ING-026): composición del spine, orden independiente del array, título evidenciado o metadata-only, offsets globales/locales, páginas, separadores, UTF-8 derivado, identidad y revisiones, texto desalineado, orden de marcado, presupuestos, estructura de snapshot malformada y documentos faltantes.

**CI del snapshot que contiene ING-026:** [Cross-area contract integration #46494697008](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46494697008), commit de snapshot `b23a619d4c0ee359e3ef7e77e6162ea1d324388f`, SUCCESS. Type-check/build 1/2/3 aprobados; Área 1 596/596, Área 2 539/539, Área 3 958/958 e integración real 21/21. La suite EPUB de 35 y el puente de 16 escenarios están incluidos en el total del Área 1. La evidencia local histórica Node 22.16.0/TypeScript 5.8.3 corresponde a un snapshot anterior y no se usa para acreditar esta validación.

## Pendiente de integración productiva

- El lector anfitrión aún no entrega `source.navigation`; la propuesta de emisión desde EPUB3 nav / EPUB2 NCX está en `docs/PROPUESTA_NAVEGACION_EPUB.md`. No se modificó el parser anfitrión.
- Ejecutar el adaptador con salidas reales del lector anfitrión y fixtures EPUB sintéticos/legales que incluyan nav XHTML, NCX, destinos no lineales, fragmentos y enlaces no resueltos.
- Conservar la regla de no crear capítulos/partes/volúmenes a partir de profundidad o rótulos del TOC; una futura clasificación editorial necesita semántica explícita y evidencia validada.
- La validación de locators de Área 1 no sustituye la auditoría de rutas y resolución del contenedor ZIP en el lector anfitrión.