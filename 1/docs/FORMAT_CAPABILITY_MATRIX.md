# Matriz declarativa de capacidades por formato — ING-001A

**ID estable:** ING-001A  
**Área propietaria:** 1 — Ingesta, lectura y comprensión estructural  
**Versión de matriz:** 1.0.0  
**Contrato común:** 1.0.0  
**API:** `getFormatCapabilityMatrix()`, `getFormatCapability(formatId)`  
**Módulo:** `src/format-capability-matrix.ts`

## 1. Propósito y frontera

La matriz registra qué hace realmente Área 1 con cada formato, qué recibe de un lector anfitrión, qué valida en los adaptadores canónicos y qué continúa pendiente. Es un catálogo declarativo de capacidades; **no es un detector de archivos ni un parser**. Consultarla no abre, inspecciona, decodifica, descomprime ni modifica archivos.

Se mantienen separadas cuatro capas que no deben confundirse:

1. **Reconocimiento:** extensión, MIME y firmas son pistas distintas. Una extensión o MIME declarados no prueban que el contenido sea correcto. La matriz identifica quién es responsable de verificar firmas y si esa comprobación existe en Área 1.
2. **Lectura/extracción:** indica si el paquete de Área 1 lee bytes y produce el contenido o si consume la salida de un lector anfitrión.
3. **Adaptación canónica:** valida identidad/revisión, orden, texto, offsets, metadatos, referencias y sidecars suministrados. Un adaptador consumidor no implica que exista un parser para el archivo original.
4. **Validación de fidelidad:** cubre invariantes y fixtures del contrato; no acredita fidelidad editorial de todos los libros reales ni la cobertura integral del formato.

La matriz es inmutable, serializable, determinista y no añade dependencias runtime.

## 2. Estados de madurez

| Estado | Significado |
|---|---|
| `validated-local-reader` | Hay lector local de Área 1, pruebas y límites para el alcance descrito. No equivale a soporte completo de todas las convenciones del formato. |
| `validated-adapter-consumer` | Hay adaptador canónico validado con fixtures; el parsing/lectura del archivo fuente pertenece al lector anfitrión. |
| `partial-sidecar-pipeline` | Hay contratos/consumidores y planificación parcial, pero faltan productores o motores reales (p. ej. renderer u OCR). |
| `not-implemented` | No hay lector/consumidor de formato que permita declarar soporte. Las firmas citadas son referencias, no detección implementada. |

## 3. Resumen de cobertura

| Formato | Madurez | Quién lee el origen | Qué valida Área 1 | Brecha principal |
|---|---|---|---|---|
| TXT | `validated-local-reader` | Área 1, binario | Decodificación estricta, offsets y segmentación conservadora | Codificaciones heredadas y fidelidad con corpus real |
| Markdown | `validated-local-reader` | Área 1, binario | Texto literal y bloques reconocibles | Front matter, extensiones, HTML y CommonMark/GFM completo |
| EPUB | `validated-adapter-consumer` | Lector anfitrión | Spine, documentos derivados, referencias XHTML, page-breaks y navegación reportada | Parser ZIP/OPF/XHTML y recursos no lineales siguen en el anfitrión |
| PDF digital | `validated-adapter-consumer` | Lector anfitrión | Páginas, geometría, referencias, auxiliares, navegación y outline candidato | Parser PDF y reconstrucción visual completa siguen en el anfitrión |
| PDF escaneado | `partial-sidecar-pipeline` | Lector PDF + rasterizador/backend inyectado | Evidencia OCR, geometría, composición y validación PNG | Renderer real y motor/modelos OCR locales |
| DOCX | `validated-adapter-consumer` | Lector anfitrión | Párrafos, tablas, estilos, referencias, saltos y sidecar auxiliar si se entrega | Parser ZIP/OOXML y producción real de historias auxiliares |
| Imagen raster independiente | `not-implemented` | Ninguno | No hay importador de imagen autónomo | Lectura PNG/JPEG/TIFF como archivo y OCR |
| HTML | `not-implemented` | Ninguno | No hay lector HTML independiente | DOM, recursos, seguridad y locators |
| RTF | `not-implemented` | Ninguno | No hay lector RTF | Grupos, control words, code pages y objetos |
| ODT | `not-implemented` | Ninguno | No hay lector ODT | ODF/ZIP/XML, estilos, notas y recursos |

La matriz incluye por separado PDF digital y PDF escaneado porque una página sin texto digital legible no se convierte en texto OCR por el mero hecho de que exista un adaptador PDF.

## 4. Firma, extensión y MIME

- TXT/Markdown no tienen una firma binaria fiable de formato. El lector local selecciona el tipo por extensión y trata el BOM como información de codificación, no como prueba de TXT frente a Markdown.
- Un encabezado ZIP genérico (`50 4B 03 04`) no distingue EPUB, DOCX ni ODT. EPUB/ODT requieren validación de sus miembros `mimetype` y estructuras de paquete; DOCX exige validar OPC/OOXML. Área 1 adapta la salida del lector anfitrión y no vuelve a abrir esos contenedores.
- La cabecera PDF `%PDF-` es una pista del contenedor PDF. El adaptador canónico no inspecciona bytes ni sustituye al parser PDF anfitrión.
- `<!doctype html>`, `<html` y `{\\rtf` son pistas textuales, no validaciones implementadas.
- La matriz muestra MIME de referencia. Nunca debe aceptarse un archivo como seguro o correcto solo por el MIME informado.

## 5. Detalle por formato y criterios de fidelidad

### TXT

El lector local acepta `Uint8Array` y extensiones `.txt`. Admite UTF-8/16LE/16BE/32LE/32BE y Windows-1252 explícito. UTF-8 estricto es el fallback; no se adivina otra codificación ni se sustituyen bytes inválidos. El texto, incluidos LF/CRLF/CR y U+FEFF interno, se conserva. El mapa byte↔UTF-16 excluye el BOM inicial del texto y rechaza posiciones dentro de una secuencia codificada o pareja sustituta.

El segmentador puede dividir contenido en párrafos, encabezados, listas, citas, código, tablas simples y separadores temáticos. Sus rangos son UTF-16 y su reconstrucción informa cobertura exacta. No inventa capítulos editoriales.

### Markdown

Utiliza el mismo lector binario de TXT, seguido por un segmentador estructural conservador para `md`. Reconoce encabezados ATX/Setext, listas, blockquotes, fences, tablas delimitadas por tuberías y separadores temáticos. Conserva fuente literal y offsets.

No implementa front matter, parser CommonMark/GFM completo, plugins, resolución semántica de enlaces/referencias, notas al pie ni un DOM completo para HTML embebido. Esas limitaciones no deben ocultarse bajo el rótulo de soporte Markdown.

### EPUB

`buildCanonicalEpubImport` consume la salida del lector EPUB anfitrión. No abre ZIP, no busca `container.xml`, OPF, manifest o spine y no vuelve a resolver hrefs. Comprueba correspondencia de recursos lineales del spine con documentos derivados, identidad/revisión, texto y offsets; preserva referencias XHTML, IDs, page-breaks y navegación si fue reportada. La ausencia del campo de navegación significa `not-reported`, no que el libro carezca de TOC.

Recursos no lineales omitidos, enlaces sin resolver y parcialidad deben permanecer visibles. El adaptador no incorpora imágenes, CSS o fuentes como texto y no crea partes/capítulos por profundidad del TOC.

### PDF digital

`buildCanonicalPdfImport` consume páginas/texto ya extraídos por el lector anfitrión. Mantiene número de página, dimensiones, rotación, rangos UTF-16, referencias espaciales, coordenadas PDF, anotaciones/AcroForm separados, navegación y outline como candidatos. Comprueba reconstrucción de texto, páginas, extractos, geometría y límites.

No ejecuta el parser PDF, no reconstruye columnas RTL/bidi con fidelidad garantizada y no promueve outline a capítulos. PDF cifrado o streams no soportados pueden rechazarse o producir parcialidad según lo que informe el lector.

### PDF escaneado / OCR

El flujo actual dispone de contratos de evidencia OCR, un compositor por página, un planificador de rasterización con backend local inyectado y validación de PNG/zlib/scanlines. La salida conserva página, coordenadas, origen, IDs y offsets; la capa OCR no se mezcla silenciosamente con el texto digital.

No existe todavía un renderer PDF real empaquetado ni un motor/modelo OCR local incorporado. Las pruebas del planificador usan un renderer falso; validar PNG no demuestra que una página PDF se haya renderizado fielmente ni que el OCR reconozca correctamente sus palabras. La confianza del OCR requiere calibración independiente.

### DOCX

`buildCanonicalDocxImport` consume salida de lectura OOXML del anfitrión. Valida párrafos, orden, rangos de texto y marcado, celdas/tablas, estilos, encabezados candidatos y saltos de página. La salida auxiliar opcional mantiene footnotes, endnotes, headers, footers y comments fuera del cuerpo.

El adaptador no abre ZIP ni parsea OOXML. La propiedad opcional `source.auxiliaryStories` solo permite consumir las historias que el lector entregue: `not-reported` no acredita ausencia. La producción real de ese sidecar sigue pendiente del propietario del lector.

### HTML, RTF, ODT e imagen raster independiente

Estos formatos quedan registrados como no implementados. Los hints de firma solo sirven como referencia para una futura etapa de detección. No se deben convertir automáticamente a TXT/Markdown, ni descomprimir/interpretar sus estructuras sin validadores, presupuestos y pruebas adversas propios.

## 6. Límites y errores

Los límites públicos concretos están listados por cada entrada y apuntan al módulo que los impone. Las magnitudes nulas se reservan para límites parametrizados por un backend o expresados por otro contrato; no significan ilimitado. Las capacidades deben propagar `complete`, `partial`, `rejected`, omisiones y razones del lector/adaptador. La matriz no sustituye los validadores de entrada ni la auditoría de integridad.

## 7. Uso de la API

`getFormatCapabilityMatrix()` devuelve la lista versionada en orden estable e inmutable. `getFormatCapability(formatId)` realiza una búsqueda exacta por ID; devuelve `null` ante entradas desconocidas y no hace fallback por extensión o MIME. La matriz no recibe rutas, bytes, MIME de usuario ni objetos File.

IDs disponibles: `txt`, `markdown`, `epub`, `pdf-digital`, `pdf-scanned`, `docx`, `raster-image`, `html`, `rtf`, `odt`.

## 8. Validación y límites de aceptación

Las pruebas comprueban IDs únicos/estables, inmutabilidad profunda, lookup exacto, codificaciones y estructuras declaradas, ownership del lector, separación PDF digital/OCR, brechas de DOCX/EPUB, formatos no implementados, límites enlazados a módulos existentes, y ausencia de promesas de parser o servicios externos. Estas pruebas validan el catálogo y su coherencia con el código inspeccionado; no prueban firmas binarias ni añaden lectores.

**Siguiente dependencia:** después de ING-001A, ING-002 debe implementar un detector binario seguro con extensiones/MIME/signaturas en conflicto, entradas truncadas, contenedores hostiles y límites. Debe consumir esta matriz sin asumir que una extensión o MIME valida el formato.


## Validación técnica ING-001A — CI #46521736920

- **Commit funcional validado:** `12454c404bbd261f179cf080691e9983507faa6d`.
- **Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46521736920 — SUCCESS.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 745/745 (incluye 35 pruebas de la matriz); Área 2 587/587; Área 3 1036/1036; integración real 21/21. Fallos: 0.
- **Cierre:** ING-001A VALIDADA para el inventario declarativo, sus contratos públicos, ownership, límites y estado de madurez.
- **Alcance no promovido:** ING-001 completa sigue PARCIAL; la matriz no inspecciona archivos ni implementa firmas/MIME, parsing de EPUB/DOCX/PDF ni OCR independiente. Esas capacidades requieren ING-002 y sus propios lectores/productores.


### ING-002A — prevalidación superficial

La API `preflightDocumentFormat` compara señales superficiales sin abrir ni descomprimir archivos. El resultado distingue `ready-for-reader`, `requires-container-validation`, `extension-only`, `metadata-only`, `recognized-but-not-implemented` y `rejected`. La CI #46525379322 (commit `30bd9570`) aprobó la integración: Área 1 813/813, Área 2 604/604, Área 3 1036/1036 e integración 21/21. Los controles internos de contenedores y parsers siguen pendientes en ING-002.
