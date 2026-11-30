# Adaptador EPUB al modelo canónico

**Módulo:** `src/canonical-epub-adapter.ts`  
**API pública:** `buildCanonicalEpubImport(input)`  
**Esquema:** `1.0.0` · **Contrato común:** `1.0.0`  
**Estado:** primera integración implementada sobre la salida del lector EPUB anfitrión; la validación local es parcial respecto del paquete completo.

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

## Referencias de origen y páginas

Las referencias del lector que usan offsets globales del texto EPUB se transforman a offsets UTF-16 locales dentro de cada documento derivado. Cada referencia mantiene `archivePath`, índice de spine, `elementId`, tipo de bloque, extracto exacto y offsets de marcado XHTML. El campo `markupOffsetUnit` declara explícitamente UTF-16: esos offsets se miden sobre el marcado fuente del recurso, no sobre el texto reconstruido.

Los saltos de página explícitos mantienen etiqueta, ID, archivo, spine index, offset de texto local y offset de marcado. No se inventan páginas a partir de párrafos o longitud del texto.

Los separadores `\n\n` insertados entre recursos se exponen por separado y no se asignan artificialmente a un capítulo.

## Validaciones

Se validan límites del archivo, texto, número de recursos, referencias y saltos de página; rangos de cada recurso y su texto literal; ausencia de prefijos/sufijos no asignados al spine; separadores inter-recurso; identidad y formato de los snapshots derivados; orden de recursos, referencias y offsets de marcado por recurso; páginas y offsets dentro del recurso correcto; pares sustitutos UTF-16; y consistencia del modelo de libro final.

La forma del snapshot recibido se valida antes de acceder a sus campos internos para que entradas malformadas sean rechazadas sin excepciones accidentales.

## Presupuestos

- EPUB original: 20.000.000 bytes.
- Texto reconstruido: 100.000.000 unidades UTF-16.
- Recursos del spine: 2.000.
- Referencias de origen: 250.000.
- Saltos de página: 100.000.

## Pruebas

La suite del adaptador contiene 26 casos positivos y adversos: composición del spine, orden independiente del array, título evidenciado o metadata-only, offsets globales/locales, páginas, separadores, UTF-8 derivado, identidad y revisiones, texto desalineado, orden de marcado, presupuestos, estructura de snapshot malformada y documentos faltantes.

En el harness local parcial de Node 22.16.0 y TypeScript 5.8.3 se ejecutaron typecheck, build y 90 pruebas combinadas de las unidades presentes (26 EPUB + 20 libro + 22 documento + 22 streaming): todas aprobaron. No representa el checkout íntegro ni valida TypeScript `^5.9.3` o las suites remotas restantes.

## Pendiente

- Integrar salida TOC/nav del lector EPUB cuando exista en su contrato: solo entonces podrán construirse contenedores capítulo/parte/volumen con locator y evidencia.
- Conectar el adaptador a fixtures de EPUB legales/sintéticos de la suite completa.
- Añadir los adaptadores equivalentes de PDF y DOCX, respetando sus referencias espaciales y jerarquías reales.