# ESPECIFICACIÓN Y LISTA DE TRABAJO — ÁREA 1: ADQUISICIÓN
**Propietaria:** lectura de libros, extracción, OCR, estructura, segmentación primaria, idiomas/scripts y evidencia de origen.  
**Estado:** backlog técnico; tareas aún no validadas salvo que se indique mediante evidencia posterior.

## 1. Auditoría antes de programar
- [x] Inspeccionar los contratos públicos y rutas principales de los lectores anfitriones TXT/Markdown, EPUB, DOCX, PDF y ZIP, además de las llamadas del despachador.
- [x] Registrar rutas, SHA de módulos, formatos, estrategia de extracción, límites, estados/errores y superficie de pruebas identificada.
- [x] Crear matriz reutilizar/adaptar/reemplazar/no duplicar con justificación: docs/AUDITORIA_REUTILIZACION_LECTORES_ANFITRION.md.
- [x] Registrar brechas y dependencias sin modificar módulos ajenos: streaming integral, TOC/nav EPUB, historias auxiliares DOCX, OCR PDF y prueba lector→adaptador.

**Alcance del cierre:** auditoría de reutilización y contratos; no es revisión de seguridad exhaustiva de cada línea ni validación de fidelidad con corpus de libros reales. Se respetaron las restricciones de modificar únicamente 1/.

## 2. Formatos y adquisición
- [~] **ING-001A — matriz declarativa de capacidades por formato:** registro versionado e inmutable para TXT, Markdown, EPUB, PDF digital, PDF escaneado/OCR, DOCX, imagen raster, HTML, RTF y ODT; separa extensión/MIME/firma, ownership del lector, codificación, estructura, metadatos, omisiones, límites y pruebas. Implementación en `src/format-capability-matrix.ts` y documentación `docs/FORMAT_CAPABILITY_MATRIX.md`; **ING-001A VALIDADA** por CI #46521736920 (commit `12454c40`, SUCCESS; Área 1 745/745, Área 2 587/587, Área 3 1036/1036, integración 21/21; typecheck/build aprobados). ING-001 general sigue PARCIAL porque la matriz no inspecciona archivos ni implementa detection o parsers adicionales.
- [~] TXT: lector binario estricto para UTF-8/UTF-16LE/BE/UTF-32LE/BE y Windows-1252 explícito; BOM, saltos LF/CRLF, texto vacío, límites, bytes inválidos y mapas byte↔UTF-16. Esta entrega amplía UTF-32 en lectura completa e incremental y en el cursor de reanudación 1.1.0. Quedan pendientes la matriz de codificaciones heredadas justificadas, formatos de front matter y fixtures de texto real por plataforma.
- [ ] Markdown: front matter, encabezados, listas, tablas, citas, bloques, enlaces, notas, HTML embebido y fences.
- [ ] EPUB: contenedor, OPF, spine, navegación, XHTML, CSS, imágenes, notas, fuentes y orden.
- [ ] PDF digital: texto por bloque, coordenadas, columnas, encabezados/pies, orden de lectura, ligaduras, tablas, notas y páginas.
- [ ] PDF escaneado/imágenes: OCR, orientación, deskew, segmentación de página, columnas, zonas, idioma/script, confianza y revisión.
- [ ] DOCX: OOXML, párrafos, runs, estilos, tablas, notas, comentarios, encabezados/pies, secciones, imágenes, hipervínculos y campos.
- [ ] Formatos adicionales: evaluar HTML/RTF/ODT y otros por demanda; registrar decisión y coste antes de incorporarlos.
- [~] **ING-002A — prevalidación binaria superficial:** sonda local `preflightDocumentFormat` que contrasta extensión/MIME/firma para PDF, ZIP genérico, PNG/JPEG/TIFF, RTF, HTML y BOM de texto; detecta contradicciones, firmas truncadas relevantes y límites, sin abrir rutas, decodificar ni descomprimir. Implementación `src/format-preflight.ts`, API en `src/index.ts`, documentación `docs/FORMAT_PREFLIGHT.md` y 68 pruebas en `tests/format-preflight.test.mjs`. **Estado: VALIDADA_TECNICAMENTE_EN_CI** en commit `30bd9570` (CI #46525379322, SUCCESS; Área 1 813/813, Área 2 604/604, Área 3 1036/1036, integración 21/21; typecheck/build aprobados). Cifrado, ZIP bombs, rutas internas, CRC, expansión y estructura siguen delegados al parser/lector propietario.

## 3. Libro canónico y fidelidad
- [ ] Especificar modelo versionado libro/volumen/parte/capítulo/escena/página/bloque/párrafo/línea/nota/tabla/figura/imagen/segmento.
- [ ] Definir IDs estables, orden editorial y orden de lectura; conservar fuente original y transformaciones.
- [ ] Conservar estilos/semántica/atributos relevantes y elementos no textuales.
- [ ] Mapear cada bloque a origen: archivo, página, coordenadas, ruta DOM/XML, bloque, bytes y offsets.
- [ ] Definir reconstrucción/exportación sin prometer fidelidad no probada.
- [ ] Implementar detección de omisiones, duplicaciones, solapamientos, bloques huérfanos y pérdida de orden.

## 4. Texto, offsets y streaming
- [ ] Definir offsets UTF-16 inclusivo/exclusivo, conversión byte↔UTF-16, CRLF/LF, BOM, normalización y grafemas.
- [ ] Implementar mapas reversibles o declarar explícitamente los casos no reversibles.
- [x] **ING-030 — validación zlib/DEFLATE de PNG raster local (VALIDADA):** inspecciona y descomprime IDAT en streaming; comprueba integridad zlib, longitud exacta de scanlines/filtros para color type, profundidad y Adam7; rechaza checksum, tamaño o filtro inválido y decoder no disponible. Suite focalizada 31/31; CI #46506884842 SUCCESS: typecheck/build 1/2/3, Área 1 662/662, Área 2 562/562, Área 3 1020/1020 e integración real 21/21. No reconstruye píxeles ni certifica fidelidad visual del renderer PDF.
- [~] **ING-014:** auditar límites de grafemas Unicode y validar rangos UTF-16 sin cortar secuencias combinantes, emoji ZWJ, banderas o CRLF. El primer módulo usa `Intl.Segmenter`; falta corpus por escritura y fijar/reproducir versión de datos Unicode.
- [~] **ING-015:** normalización canónica NFC/NFD como proyección separada con mapa UTF-16 emparejado por grafemas, conversión de rangos exactos en ambos sentidos y restauración tras JSON que exige la instantánea fuente exacta y revalida ambas tablas de grafemas. Rechazar offsets interiores y discrepancias entre normalización por grafema y global; no usar NFKC/NFKD. Faltan corpus por escritura, metadatos/fingerprint Unicode e integración con el anfitrión.
- [ ] Procesamiento incremental, backpressure, límites, cancelación y recuperación.
- [ ] Evitar cargar libros completos innecesariamente; soportar acceso por capítulo/rango.
- [ ] Probar astrales, combinantes, emoji, ligaduras, RTL, bidi y texto mixto.

## 5. Idiomas y segmentación primaria
- [~] **LNG-001 Catálogo de 30 idiomas y parser BCP 47 1.1.0 — parser sintáctico VALIDADO:** mantiene las 30 bases/variantes allowlisted y añade `parseLanguageTag` con estructura RFC 5646. `resolveLanguageTag` no hace fallback; conserva el tag completo cuando no está catalogado y separa private-use-only/grandfathered. CI #46511898787 SUCCESS en snapshot `8c4e09c59c3ea377033f68e791d9bbfb0abd7027`: typecheck/build 1/2/3, Área 1 675/675, Área 2 574/574, Área 3 1030/1030 e integración 21/21. No valida pertenencia IANA, Prefix/Preferred-Value, semántica de extensiones, detección de idioma ni soporte operativo.
- [~] **LNG-007:** construir perfil Unicode por bloque (ISO 15924), escritura única/mixta/no clasificada, dirección fuerte LTR/RTL/mixta/neutral y estados parciales/no clasificados cuando el script no está soportado y trazabilidad UTF-16. La escritura no debe convertirse en idioma; el resultado lingüístico será `und` hasta que un detector independiente tenga evidencia y calibración. Primera versión en `src/unicode-script-profile.ts`, exportada desde `src/index.ts`, con 17 pruebas focalizadas aprobadas en harness aislado; falta ejecutar paquete completo, TS ^5.9.3 y corpus por idioma/variante.
- [x] **LNG-008:** perfil agregado por documento canónico sobre nodos terminales del orden de lectura, ítems de listas sin duplicación, offsets UTF-16 y procedencia por nodo; resume escritura/dirección y omisiones explícitas sin inferir idioma. Implementado y exportado en src/canonical-document-script-profile.ts; valida cobertura raíz/contenedores, huecos, raíz primera, preorden, árbol y presupuestos. 25/25 escenarios aprobados en CI #46497860157 (Área 1 611/611). Estado VALIDADA para perfil técnico de escrituras; no detector de idioma ni corpus gold.
- [x] **LNG-009:** agrega perfiles de escritura por libro canónico en orden editorial, consumiendo modelos EPUB/DOCX/PDF sin reextraer archivos; presupuestos globales, revisiones/raíces/procedencia y mezcla de scripts conocidos/no clasificados. Implementado y exportado en src/canonical-book-script-profile.ts. 27/27 escenarios aprobados en CI #46497860157 (Área 1 611/611). Estado VALIDADA para agregación técnica de escrituras; no detecta idioma, no produce perfiles por página ni OCR.
- [~] **LNG-010:** perfilar por separado texto de página, referencias espaciales del cuerpo y sidecars de anotaciones/AcroForm. El auxiliar se devuelve en `auxiliaryContent[]` y `auxiliaryReferences[]` con rangos UTF-16 locales, procedencia/geometría del lector y `pageNumber: 0` para AcroForm documental sin widget. Conteos del cuerpo solo desde páginas; métricas y cobertura auxiliar separadas. Límites específicos por bloque/referencia y presupuesto UTF-16 compartido; omisiones tipadas. Implementación y 36 escenarios validados por CI integrada #46467134816 (Área 1 538/538; áreas 2/3 495/495 y 887/887; integración 20/20). No realiza OCR, UBA completo ni detección de idioma.
- [x] **LNG-003A — preclasificación de evidencia/candidatos:** compatibilidad de escritura y marcadores léxicos curados, spans literales/UTF-16, límites y abstención `und`; CI #46361396493: Área 1 477/477 y build/typecheck 1/2/3 aprobados. No es detector calibrado. Pendiente LNG-003B: corpus, métricas, umbrales, variantes y mezcla.
- [ ] Segmentación por idioma/script: CJK, tailandés, RTL y alfabetos con puntuación/diacríticos.
- [ ] Conservar originales exactos; normalización temporal con mapa reversible.
- [ ] Definir pruebas de segmentación y OCR por idioma/script, con cobertura y limitaciones.

## 6. OCR y recursos
- [~] Contrato versionado de evidencia OCR por página/bloque/línea/palabra, coordenadas raster, offset UTF-16 y procedencia PDF/raster/modelo implementado en src/local-ocr-evidence.ts (36 pruebas).
- [~] Separación de score bruto y confianza calibrada con perfil de calibración, corpus, idioma, método, muestra y métrica; la calibración aún debe demostrarse con corpus independientes.
- [~] Política de omisiones, revisión humana y comparación conservadora con texto digital implementada; nunca elimina texto OCR por duplicación probable.
- [ ] Comparar motores OCR compatibles con ejecución local/instalable, hardware, idiomas, escrituras, precisión, velocidad, memoria y licencia; no incorporar proveedor hasta comprobar compatibilidad con privacidad y restricciones del proyecto.
- [ ] Implementar rasterización local con límites de píxeles/bytes/memoria, orientación, resolución y checksum.
- [x] **ING-029 — planificación y orquestación de rasterización PDF local:** cálculo de DPI/píxeles/memoria y transformación exacta CropBox→raster para rotaciones 0/90/180/270 y UserUnit; validación de PDF/Png SHA-256, chunks/CRC/dimensiones; backend local inyectado, sesión con cierre, una página por vez, consumidor secuencial, cancelación, estado parcial y límites de bytes/píxeles/memoria. Módulo/API: `src/local-pdf-rasterizer.ts`; pruebas: `tests/local-pdf-rasterizer.test.mjs` (28/28 aprobadas; CI #46503881674, Área 1 659/659, Área 2 555/555, Área 3 1012/1012, integración 21/21). Validado para el contrato y orquestador; renderer local real y salida del CropBox/UserUnit exactos del lector anfitrión siguen pendientes. El plan no implementa parsing PDF ni generación de píxeles y no certifica el flujo DEFLATE PNG.
- [ ] Integrar un motor de reconocimiento local real con modelos versionados, checksums, instalación/actualización y cobertura por idioma/script.
- [ ] Probar escaneos degradados, inclinación, columnas, tipografías, tablas, RTL, escrituras CJK/tailandés y páginas mixtas con verdad de referencia.
- [x] **ING-028 — composición canónica de OCR local por página:** consumir exclusivamente sidecars `LocalOcrPageInput` aceptados por el validador existente; exigir una entrada por página del PDF y comprobar identidad, revisión, checksum declarado y geometría; construir libro/documento canónicos con offsets UTF-16 absolutos, separadores de página explícitos, coordenadas raster intactas, cobertura y omisiones tipadas. El transcript se mantiene separado de la capa digital y el idioma queda `und`. Módulo/API: `src/canonical-pdf-ocr-adapter.ts`, `buildCanonicalPdfOcrImport`; pruebas: `tests/canonical-pdf-ocr-adapter.test.mjs`. No rasteriza ni reconoce imágenes, no vuelve a calcular hashes sin bytes y no conserva el binario de las imágenes raster. Validación: 20/20 pruebas; Área 1 631/631, Área 2 555/555, Área 3 1004/1004 e integración 21/21; typecheck/build de 1/2/3 aprobados en CI #46501149828 (SUCCESS, SHA 2ad18ba135ade7e0e4ae2e5b4e5764d5ecca4fa4).

## 7. Adaptador, errores e informe
- [ ] Contrato de entrada/salida y errores tipados por formato.
- [ ] Estados completed/partial/skipped/failed/cancelled con razón y cobertura.
- [ ] Reporte de páginas/bytes/bloques procesados, omitidos, ilegibles, dudosos, duplicados y truncamientos.
- [ ] Fixtures versionados para áreas 2 y 3.
- [ ] Pruebas de aislamiento de proyectos y límites de recursos.

## 8. Criterios de aceptación de área
- [ ] Ningún bloque de fuente desaparece silenciosamente: todo está extraído, preservado, marcado no traducible o reportado omitido con razón.
- [ ] Todo texto extraído tiene procedencia y offsets válidos o limitación explícita.
- [ ] Orden/estructura comparados con la fuente mediante fixtures de cada formato.
- [ ] Lectura cancelable, incremental y con límites demostrados.
- [ ] Cada idioma/script soportado tiene fixtures propios.
- [ ] Adaptador integrado y validado con 2 y 3.
- [ ] Actualizar estado, bitácora, pruebas y commit con resultados reales.


## ING-016 — Perfil granular de escritura sobre evidencia OCR

**Estado:** PARCIAL; implementación inicial añadida, 20 pruebas definidas y validación integrada pendiente.

- Entrada: CanonicalLocalOcrPageEvidence del contrato OCR local existente. No incorpora rasterizador ni motor de reconocimiento.
- Salida: perfiles de escritura/dirección independientes para bloque, línea y token; claims del backend contrastados y cobertura por nivel.
- Integridad: offsets UTF-16 absolutos dentro del texto de página, extractos exactos, pertenencia token/línea, geometría raster, IDs, orden, calibraciones y contadores reconciliados.
- Límites: bloques, líneas, tokens y unidades UTF-16 compartidas; omisiones explícitas; parcialidad propagada.
- Idioma: se mantiene und; no satisface LANG-02 ni marca validado ningún idioma del catálogo.
- Pruebas: tests/canonical-local-ocr-script-profile.test.mjs (20 casos ejecutados y aprobados dentro de la suite de 386/386 pruebas del área 1 en CI cruzada, run 46348822073). El estado continúa PARCIAL respecto a OCR integral porque falta backend/rasterizador y corpus de validación multiescritura.


## ING-018 — Reanudación incremental con cursor ligado a fuente

**Estado:** IMPLEMENTACIÓN y pruebas validadas; CI #46351747614 aprobada (Área 1 407/407).

- Entrada: identidad estable del origen (proyecto/documento/revisión/longitud/SHA-256 declarado), cursor JSON versionado y AsyncIterable/Iterable posicionado en el offset indicado.
- Salida: cursor en cada fragmento aceptado, con offset byte absoluto, offset UTF-16 absoluto, índice de fragmento, codificación y BOM.
- Validación: identidad exacta al reanudar, versión y estructura, rangos, longitud, hash declarado, codificación y metadatos BOM; comprobar que el flujo reanudado termina en la longitud completa declarada.
- Semántica: no releer ni volver a emitir el BOM; el consumidor persiste el cursor solo después de confirmar los efectos del fragmento; progress/result conservan offsets globales.
- Límite: el lector no calcula el SHA-256 ni verifica criptográficamente el cursor. La capa de carga debe calcular y asociar la huella real con la misma revisión, y entregar el iterador desde nextByteOffset.
- Pruebas: 7 escenarios nuevos en tests/text-document-stream-reader.test.mjs; typecheck/build y suite de Área 1 aprobados en CI #46351747614.


## ING-019 — Adaptador de fuente de lectura aleatoria

**Estado:** IMPLEMENTACIÓN inicial ampliada; nueve pruebas ejecutadas y aprobadas en CI #46351747614 (Área 1 407/407); la integración con almacenamiento real sigue pendiente.

- Entrada: fuente con identidad completa declarada y método readRange(offset, maxLength, signal), opcional close().
- Salida: mismo contrato de resultado streaming, offsets absolutos globales, codificación/BOM y cursor ING-018.
- Límites: longitud/rangos, máximo de chunk de entrada del lector, bytes restantes; rechaza lecturas de más longitud y flujo truncado.
- Recursos: invoca close una vez después de éxito, fallo, cancelación o error del consumidor; las validaciones previas que aceptan la fuente también intentan liberarla. readRange debe cooperar con AbortSignal; close puede cancelar/desregistrar el handle.
- Errores: un fallo de readRange se conserva como error de origen; un fallo de close usa un indicador independiente del valor lanzado, por lo que también detecta throw/reject undefined. El error de cierre prevalece y conserva el progreso conocido.
- Identidad: el adaptador copia la identidad; no calcula SHA-256. El cargador debe verificar archivo/revisión/longitud y posicionar el seek.
- Pruebas: nueve casos sobre rangos parciales, BOM/UTF-8, reanudación, truncamiento, oversized range, error de consumidor/origen, cancelación, límites y cierre que lanza undefined. CI #46351747614 aprobada (Área 1 407/407).


## ING-020 — Fuente nativa Blob/File para archivos locales

**Estado:** IMPLEMENTACIÓN inicial y pruebas validadas por CI #46352295987 (Área 1 410/410).

- Entrada: Blob o File local y TextDocumentStreamSourceIdentity de la revisión completa.
- Salida: TextDocumentStreamRangeSource compatible con readTextDocumentStreamFromRangeSource.
- Integridad: validar identidad y coincidencia exacta entre Blob.size y identity.byteLength; el cargador verifica SHA-256/revisión y el adaptador no recalcula la huella.
- Lectura: Blob.slice(start, end).stream() por rangos; no materializar el archivo completo; límite por petición heredado del lector (máximo 1 MiB).
- Cancelación: AbortSignal cancela el ReadableStreamDefaultReader de la porción activa y libera el lock en finally.
- Cierre: close no-op por ausencia de descriptor persistente en Blob/File; no sustituye la fuente FileHandle que el host pueda necesitar en Node/Electron.
- Pruebas: BOM/UTF-8, reanudación desde cursor serializado, longitud/identidad/rango inválidos y señal abortada. Tres casos ejecutados y aprobados; total del área 1: 410/410 pruebas en 19 archivos.


## ING-021 — Adaptador de FileHandle nativo Node.js/Electron

**Estado:** IMPLEMENTACIÓN y seis pruebas validadas en CI #46353080692 (Área 1 416/416).

- Entrada: descriptor abierto por el anfitrión con `stat()`, `read(buffer, offset, length, position)` y `close()`, más identidad completa verificada por la capa de carga.
- Salida: `TextDocumentStreamRangeSource` compatible con `readTextDocumentStreamFromRangeSource`.
- Seguridad de origen: `stat().isFile()` debe ser true y `stat().size` debe coincidir exactamente con `identity.byteLength`; no se aceptan directorios ni tamaños no enteros seguros.
- Lectura: lectura posicional absoluta, acotada a 1 MiB, sin alterar el offset compartido del FileHandle; respuestas cortas se aceptan y continúan desde el siguiente byte.
- Propiedad: `closeOnFinish` por defecto true transfiere propiedad y cierra tras éxito/error/cancelación/rechazo de validación. false deja el descriptor abierto para el anfitrión, que debe cerrarlo manualmente.
- Integridad: el adaptador valida formato de SHA-256 declarado pero no calcula/verifica el contenido; el cargador verifica hash, proyecto, documento y revisión.
- Cancelación: AbortSignal se consulta antes y después de `read`; la llamada nativa en curso no admite cancelación por señal. El cierre puede esperar a su terminación.
- Portabilidad: no usa `node:fs`, tipos de Node ni apertura de rutas en el paquete; el host entrega un descriptor ya abierto.
- Pruebas: archivo temporal real, reanudación tras reabrir, lectura parcial, no regular/tamaño distinto, propiedad explícita del anfitrión y señal abortada antes de leer. Seis casos ejecutados y aprobados; total Área 1 416/416 pruebas en 19 archivos.


## ING-022 — Verificación SHA-256 incremental del FileHandle

**Estado:** variantes FileHandle y Blob/File implementadas y validadas por CI #46354259322 y #46354792749; Área 1 434/434.

- API de algoritmo: Sha256 incremental propio en src/sha256.ts; update(Uint8Array), digest() y digestHex(). Sin dependencia externa y sin materializar el archivo completo.
- API de fuente: createVerifiedNodeFileHandleTextDocumentRangeSource(fileHandle, identity, options). Calcula la huella del archivo antes de entregar una fuente por rangos.
- Lectura de verificación: offsets posicionales desde cero hasta identity.byteLength; admite lecturas cortas rellenando el rango sin saltar bytes. Bloque predeterminado 256 KiB, rango máximo 1 MiB.
- Validación de identidad: exige archivo regular y longitud exacta; compara SHA-256 real con la identidad declarada antes de permitir readRange.
- Estabilidad: compara size/dev/ino/mode/mtimeMs/ctimeMs antes y después del hash, al preparar la fuente y alrededor de cada rango. Mutaciones visibles se rechazan.
- Propiedad: closeOnFinish: true por defecto cierra en fallo de verificación y al finalizar la ingesta; false conserva propiedad del anfitrión.
- Cancelación: la señal se consulta entre lecturas. Un FileHandle.read ya pendiente no se interrumpe.
- Pruebas: SHA-256 vacío/abc, fronteras de 64 bytes, trozos unitarios, entrada larga no alineada, millón de letras a, digest inmutable; más hash correcto, hash falso, lecturas cortas, EOF prematuro, cambios de metadatos durante/después y señal previa. Total ejecutado y aprobado: 429 pruebas en 20 archivos.
- Seguridad: los metadatos detectan cambios ordinarios, no sustituyen snapshot inmutable ni previenen escritura hostil con restauración de timestamps. El host debe restringir escritores concurrentes.


### ING-022 — extensión de fuente Blob/File verificada

- API: createVerifiedBlobTextDocumentRangeSource(blob, identity, options), reutiliza Sha256.
- Entrada: Blob o File local del navegador/WebView, identidad completa con SHA-256 declarado.
- Verificación: consume Blob.slice(...).stream() por porciones de 256 KiB por defecto (máximo 1 MiB), calcula el digest real y lo compara antes de devolver TextDocumentStreamRangeSource.
- Integridad: tamaño exacto, recepción completa por porción, EOF, digest, Blob vacío; no usa arrayBuffer() del archivo completo.
- Cancelación: AbortSignal entre porciones; no interrumpe una lectura Blob pendiente.
- Pruebas: hash válido/incorrecto, Blob vacío, tamaño inconsistente y señal abortada/tamaño de bloque inválido. Cinco casos; total esperado Área 1 434 pruebas en 20 archivos. CI pendiente.


### LNG-001 — contrato del catálogo lingüístico

- API pública: `listLanguageCatalog()`, `resolveLanguageTag(input)` y `LANGUAGE_CATALOG_VERSION`.
- Base: exactamente 30 etiquetas de idioma del objetivo del proyecto, nombres en español/nativos, escrituras ISO 15924 de referencia, dirección predeterminada y variantes regionales/por script registradas.
- Canonicalización: comparación sin distinguir mayúsculas/minúsculas; la salida retorna la etiqueta registrada. No inventar aliases ni reducir variantes desconocidas a la base.
- Estados: `catalogued`, `unsupported-language`, `unsupported-variant`, `unsupported-tag-shape`, `undetermined` (`und`) y `multiple-languages` (`mul`).
- Gramática aceptada en v1: `language[-Script][-REGION]`. No afirma compatibilidad BCP 47 completa; extensiones, private-use, extlang y subetiquetas de variante requieren decisión y fixtures propios.
- Limitación semántica: scripts y dirección son metadatos de referencia; no detectan idioma ni variante del texto y no validan soporte de ninguna operación.
- Pruebas: 15 escenarios de catálogo más una comprobación de todas las variantes; 16 casos nuevos, 450/22 esperados en el área.


## LNG-002 — Perfiles runtime versionados por idioma

**Estado:** manifiesto declarativo implementado; 16 pruebas; suite integrada pendiente de revalidación tras corregir falsos positivos y dos incidencias de sintaxis del test. No habilita capacidades lingüísticas específicas.

- API: `listLanguageRuntimeProfiles()` y `resolveLanguageRuntimeProfile(input)` en `src/language-runtime-profile.ts`, exportadas desde `src/index.ts`.
- Cobertura: 30 perfiles base, versión 1.0.0, heredan locales, scripts y dirección de LNG-001. Las variantes resuelven al perfil base sin perder su etiqueta solicitada.
- Normalización: fuente inmutable; proyecciones NFC/NFD reversibles y mapas UTF-16 genéricos. Reglas específicas por idioma pendientes.
- Segmentación: bloques estructurales genéricos TXT/Markdown disponibles; palabras, oraciones, cláusulas y diálogo no implementados. Se declaran requisitos pendientes para CJK/Thai, mezcla de escrituras y RTL.
- Puntuación: preservación literal; no se aplican sustituciones por locale.
- Transliteración: no implementada; no se declaran esquemas ni reversibilidad.
- Tipografía: scripts/dirección de referencia; line breaking no validado; métricas de fuentes al host; orden visual bidi no implementado.
- Recursos/licencias: no hay recursos lingüísticos registrados. Su futura incorporación exige fuente, versión, checksum, licencia, cobertura y pruebas.
- Pruebas: 16 casos LNG-002; CI #46359850663 aprobó typecheck/build 1/2/3 y Área 1 466/466. La aserción inspecciona tipos runtime reales y round-trip JSON, no subcadenas del JSON. Estado: manifiesto declarativo validado; motores lingüísticos no implementados.


## LNG-003B — evaluación de recuperación de candidatos

- **Estado:** VALIDADO como harness por CI #46363075309, commit `ed0c0d90ffb5749c068dd866e87f6a6ed11b2f61`; Área 1 488/488, typecheck/build 1/2/3 e integración cruzada 18/18 aprobados.
- **Entrega:** evaluador reproducible para datasets etiquetados con derechos revisados; recall y candidate precision micro/macro y por idioma, mezcla, unknown, sobreinclusión y presupuestos.
- **Precisión gold:** se calcula solo en fixtures single/mixed cuya lista gold declara el conjunto completo. Los fixtures unknown no se convierten en negativos artificiales y se reportan por separado.
- **Límite:** valida el cálculo de métricas sobre fixtures suministrados; no demuestra exactitud de detección real sin corpus representativo, revisión experta y análisis estratificado. No asigna idioma, calibra confianza ni activa umbrales.
- **Aceptación cubierta:** casos positivos/negativos/mixtos/unknown, métricas por idioma, exclusión de unknown de denominadores gold, datos inválidos, derechos/procedencia declarados, presupuestos globales y por fixture, propagación efectiva de partial, determinismo e inmutabilidad.


## LNG-003C — diagnóstico estratificado del preclasificador

- **Responsable:** Área 1.
- **Dependencia:** LNG-003A y LNG-003B.
- **Entrega:** métricas por formato/género declarados y por longitud UTF-16, escritura observada y dirección; soporte, recall/precision gold y presión en unknown.
- **Reglas:** no inferir formato/género; validar etiquetas declaradas; unknown queda fuera de gold; variante fuera de alcance mientras LNG-003A no la evalúe.
- **Aceptación:** grupos reproducibles/ordenados; valores nulos sin soporte; cobertura de límites de longitud; mixed/unknown; entradas inválidas; determinismo; serialización e inmutabilidad.
- **Estado:** VALIDADO en CI integrada #46364095452 (snapshot `81a66c0311618bd2209c96f50f87ae1a447e4e2a`): typecheck/build 1/2/3, Área 1 491/491, Área 2 473/473, Área 3 864/864 e integración 18/18 aprobados.


## LNG-003D — manifiesto y evaluación de corpus autorizado

- **Responsable:** Área 1.
- **Dependencias:** LNG-003A/B/C, lector canónico y verificación SHA-256 incremental.
- **Estado:** pipeline metadata-only 1.1.0 VALIDADO en CI integrada #46366732789: typecheck/build 1/2/3; Área 1 513/513, Área 2 482/482, Área 3 868/868 e integración 19/19. Corpus real y gold revisado externamente pendientes.
- **Manifiesto:** procedencia, derechos, privacidad, revisión gold doble, partición, etiquetas base/variantes, escritura/dirección, longitud y digest del archivo original y del texto canónico, offset absoluto UTF-16.
- **Evaluación:** `evaluateLanguageCorpusPartition` verifica los textos canónicos suministrados explícitamente en memoria y ejecuta solo development, validation o test; no devuelve texto fuente. El archivo original se verifica por separado mediante `verifyLanguageCorpusDigest`.
- **Integridad y leakage:** un documento no puede cruzar particiones. Varios segmentos pueden compartir el digest del archivo original solo cuando documento, revisión, partición y byteLength coinciden; no se admite reutilizarlo entre fuentes/revisiones. El texto canónico conserva digest individual.
- **Privacidad/derechos:** no se incorpora texto al manifiesto ni se descargan corpora; las referencias de revisión son declarativas y requieren comprobación humana externa. No se procesan manuscritos de usuarios como gold por defecto.
- **Aceptación:** esquema estricto; hashes y offsets válidos; segmentos múltiples; errores específicos de partición; texto canónico íntegro; UTF-16 válido; límites; resultado sin texto; determinismo, inmutabilidad, pruebas negativas y CI integrada.
- **Límite:** esto valida el pipeline/contrato del corpus, no la representatividad de datos, exactitud del detector, calibración ni soporte lingüístico real. Las variantes gold aún no se evalúan por LNG-003A.


## LNG-004A — segmentador nativo controlado por locale

- **Responsable:** Área 1. **Dependencias:** LNG-001, ING-009 e ING-014.
- **Estado:** IMPLEMENTADO Y VALIDADO en CI #46368141247; typecheck/build 1/2/3 y suites Área 1 528/528, Área 2 485/485, Área 3 875/875 e integración 20/20.
- **Entrega:** API `segmentLanguageText` para grafemas/palabras/oraciones; Intl.Segmenter, locale explícito, franjas mixed completas y offsets UTF-16 absolutos.
- **Protecciones:** no detectar idioma por escritura ni usar locale del sistema; rechazar variantes desconocidas; validar franjas contra límites de grafema; preservar reconstrucción literal; partial y nextStartUtf16 ante presupuesto.
- **Pruebas:** inglés, zh, ja, th, ar, sentence, mixed, offsets, grafemas, ZWJ/combinantes, entradas inválidas, límites e inmutabilidad; 15 escenarios nuevos aprobados en la suite integrada.
- **Límite:** la API y su comportamiento de integración están validados en el runtime de CI, pero ICU/CLDR puede variar y no equivale a evaluación gold/humana ni a cobertura lingüística productiva.
- **Pendiente:** corpus autorizado y gold humano por idioma/variante; morfología, cláusulas y diálogo quedan fuera de este incremento.

## ING-023 — Validación y preservación de intervalos de encabezado DOCX

- **Responsable:** Área 1. **Dependencias:** ING-006, ING-012 y el lector DOCX existente.
- **Estado:** VALIDADA para Área 1 en CI integrada #46464335369 (snapshot `24bde48eb997cff97b7c670ef72bf6b5be531ff1`). Typecheck/build 1/2/3, suites de Área 1 y Área 2 e integración real cruzada aprobaron. El workflow global quedó en `failure` por el paso de pruebas unitarias de Área 3; por tanto, no se declara verde la CI global.
- **Entrada:** `CanonicalDocxTextSource.chapters` junto a párrafos, niveles de encabezado y referencias de origen entregados por el lector. No se vuelve a abrir OOXML ni se duplican reglas de estilos.
- **Validación:** comprobar correspondencia uno-a-uno entre cada párrafo con `headingLevel` y su candidato; título literal; índice/orden; `headingParagraphIndex`; inicio UTF-16; fin en el comienzo del siguiente encabezado (o final del texto); límites de pares sustitutos; y registro fallback único cuando no existen encabezados.
- **Salida:** cada `CanonicalDocxHeadingCandidate` conserva el rango exacto del párrafo y el intervalo lineal que el lector asocia al encabezado, mediante `readerSpanStartUtf16` y `readerSpanEndUtf16`.
- **Restricción epistemológica:** los intervalos siguen siendo candidatos respaldados por estilos. No crean nodos `chapter`, no afirman jerarquía semántica y no modifican el manuscrito.
- **Aceptación:** positivos con varios niveles, documentos sin encabezados, intervalos ausentes, solapados o desplazados, títulos/índices inconsistentes, UTF-16 y preservación de salida inmutable.


## ING-023 — cobertura auxiliar DOCX explícita (esquema 1.1.0)

El adaptador conserva los cinco booleanos `omitted` por compatibilidad y publica `auxiliaryCoverage` con estado independiente para notas al pie, notas finales, encabezados, pies y comentarios. `omitted` significa que el lector declaró omisión; `not-reported` significa solamente que no la declaró. No se interpreta como ausencia de contenido ni como extracción.

Las cinco regresiones aisladas, el caso combinado y el caso sin omisiones fueron aprobados en CI #46469157319. El adaptador queda VALIDADO; la extracción efectiva de historias auxiliares queda como dependencia del lector anfitrión, documentada en `docs/PROPUESTA_DOCX_CONTENIDO_AUXILIAR.md`.


## Validación integrada más reciente — CI #46469633686

- **Snapshot:** `5ad3a6a874555890370c23866441323ac7b70029`; workflow [Cross-area contract integration #46469633686](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46469633686), resultado **success**.
- **Typecheck/build:** Áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **543/543**; Área 2 **495/495**; Área 3 **895/895**; integración real **20/20**.
- **Regresiones DOCX:** casos 120–124 (footnotes, endnotes, headers, footers y comments) y caso 125 (cobertura `not-reported`) aprobados.
- **Benchmarks Área 1 en ese runner:** ASCII 16 MiB **15,22 MiB/s**; ASCII 64 MiB **16,41 MiB/s**; UTF-8 mixto 16 MiB **63,79 MiB/s**; consumidor lento 1 MiB **10,64 MiB/s**. Los cuatro finalizaron `complete`, con rangos contiguos, máximo de un bloque pendiente y cero al final. Son cifras del runner, no garantías universales.
- **Resultado:** la extensión DOCX 1.1.0 permanece VALIDADA. La extracción efectiva de historias auxiliares sigue siendo una dependencia distinta del lector anfitrión.


## LNG-004B — orquestación lingüística por documento canónico

- Responsable: Área 1. Dependencias: LNG-001, LNG-004A, ING-009 e ING-012.
- Módulo/API: `src/canonical-document-language-segmentation.ts`; `segmentCanonicalDocumentLanguage(input)`.
- Entrada: modelo canónico, granularidad y locale explícito o franjas mixed UTF-16 declaradas.
- Recorrido: nodos terminales por `readingOrder`; ítems de lista una sola vez; separadores preservados por separado.
- Franjas: ordenadas, sin solapamientos, cobertura completa por bloque; no pueden atravesar bloques, etiquetar separadores ni cortar grafemas.
- Salida: segmentos globales con procedencia por bloque, offsets absolutos, locales, estados, cobertura y omisiones.
- Límites: 25.000 bloques/16 Mi UTF-16/100.000 segmentos por defecto; máximos 100.000/64 Mi/500.000; 1 Mi por bloque y 250.000 franjas.
- Idioma: no se detecta ni se usa locale del sistema; `mul` exige franjas declaradas.
- Pruebas: 17 escenarios focalizados; typecheck/build/CI pendientes.
- Límite: no promueve LANG-03, cobertura de las 30 lenguas/870 pares ni análisis morfológico/sintáctico.


## LNG-004B — resultado validado

CI integrada [Cross-area contract integration #46474538852](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46474538852), snapshot `02afd80360d188e92199dd09a5c68785b3572fc0`, resultado **success**:
- Typecheck/build Áreas 1, 2 y 3: aprobados.
- Pruebas: Área 1 **560/560**, Área 2 **495/495**, Área 3 **908/908**.
- Integración real: **20/20**.
- Benchmarks del runner (mediciones puntuales, no garantías generales): ASCII 16 MiB **19,01 MiB/s**; ASCII 64 MiB **20,55 MiB/s**; UTF-8 mixto 16 MiB **79,29 MiB/s**; consumidor lento 1 MiB **11,68 MiB/s**. Los cuatro finalizaron `complete`, con rangos contiguos, máximo de un bloque de entrada pendiente y cero pendientes al finalizar.

La validación técnica no incluye detector de idioma, corpus gold, calibración por variante, revisión humana ni soporte productivo de los 30 idiomas/870 pares. ICU/CLDR continúa siendo dependiente del runtime anfitrión.


## LNG-003E — evidencia candidata lingüística por oración

**Responsable:** Área 1. **Dependencias:** LNG-001, LNG-003A y LNG-004A (frontera de oración nativa); complementa LNG-003B/C y LNG-003D, no las sustituye.

- API: `collectLanguageEvidenceBySentence(input)`, exportada desde `src/index.ts`.
- Entrada: identidad proyecto/documento/revisión/bloque, offset UTF-16 absoluto, texto literal y límites explícitos.
- Segmentación: `Intl.Segmenter` con granularidad `sentence`; solicita `und` y expone el locale realmente resuelto. Un locale de fallback del runtime obliga a estado `partial`.
- Evidencia: ejecuta LNG-003A independientemente en cada oración; preserva spans literales y offsets UTF-16 absolutos. Las escrituras y direcciones se calculan por oración.
- Abstención: la etiqueta global de idioma permanece `und`; no se emite idioma/variante, score ni confianza por oración. Los candidatos pueden ser simultáneos cuando la escritura es compartida.
- Presupuestos agregados: 256 Ki UTF-16, 512 oraciones, 16.384 tokens, 8.192 registros de candidatos y 8.192 spans de evidencia por defecto, con máximos declarados en la API. Las omisiones contienen rango, cantidad y motivo.
- Robustez: valida identidad/offsets mediante el perfil Unicode existente; rechaza UTF-16 malformado, límites desconocidos y presupuestos fuera de rango; salida inmutable y serializable.
- Pruebas definidas: 11 escenarios para idiomas en oraciones distintas, RTL/escrituras compartidas, reconstrucción/offsets con caracteres astrales, presupuestos, vacío, entradas inválidas, determinismo y fallback de locale.
- Estado inicial de publicación: IMPLEMENTADA_SIN_VALIDAR hasta obtener typecheck, build, suite y CI sobre el snapshot exacto.
- No cubre: detector calibrado, cambio de idioma dentro de una oración, citas, entidades/nombres, variantes regionales, evaluación humana ni cobertura productiva de 30 idiomas/870 pares.



### LNG-003E — validación integrada final

CI [#46479959504](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46479959504), snapshot `cf20659e3ee37cc46f73d20cccc231c417a92b3b`: SUCCESS. Typecheck/build de las tres áreas aprobado; Área 1 **571/571**, Área 2 **502/502**, Área 3 **941/941**, integración real **20/20**. Los 11 escenarios de LNG-003E pasaron dentro de Área 1.

**Estado:** VALIDADA para implementación, API pública, procedencia/offsets, límites y compatibilidad técnica integrada. No es un detector de idioma y no promueve LANG-02/LANG-03 ni la validación de los 30 idiomas/870 pares. La evaluación lingüística requiere corpus gold legal y revisión humana por idioma/variante.



## ING-024 — puente de conformidad lector→adaptador canónico

<badge color="success">VALIDADA</badge>

- **Responsable:** Área 1.
- **Implementación:** src/host-reader-canonical-bridge.ts; API pública en src/index.ts.
- **APIs:** buildCanonicalTextDocumentFromHostReaderOutput, buildCanonicalEpubImportFromHostReader, buildCanonicalDocxImportFromHostReader y buildCanonicalPdfImportFromHostReader.
- **Entradas:** objetos serializables con la forma pública de los lectores anfitriones; se reciben texto y metadatos ya leídos. No se vuelve a abrir archivo, ZIP, XHTML, OOXML, PDF ni enlaces.
- **Conversión:** crea un snapshot UTF-8 derivado y un mapa byte↔UTF-16 sobre esos bytes derivados; después ejecuta segmentación estructural y modelo canónico. Los metadatos de tamaño del archivo original permanecen separados.
- **Alcance del offset map:** el mapa no representa bytes originales ni offsets de markup. Los offsets textuales UTF-16 conservan la secuencia lineal, y los adaptadores mantienen locators originales (spine/XHTML, ruta OOXML, página/coordenadas, sidecars).
- **Parcialidad:** los estados de omisión EPUB y DOCX y el estado parcial/advertencias PDF se conservan mediante los adaptadores existentes. No se inventa contenido auxiliar.
- **Pruebas:** 12 escenarios en tests/host-reader-canonical-bridge.test.mjs, todos aprobados.
- **CI:** Cross-area contract integration #46488761943, commit 502cb77c138f8a42246602ba15395ffbdc0eed93, SUCCESS. Typecheck/build 1/2/3 aprobados; Área 1 583/583, Área 2 524/524, Área 3 941/941 e integración real 21/21.
- **Benchmarks del runner:** ASCII 16 MiB 21,74 MiB/s; ASCII 64 MiB 23,38 MiB/s; UTF-8 mixto 16 MiB 85,85 MiB/s; consumidor lento 1 MiB 12,54 MiB/s. Todos completos, rangos contiguos, máximo 1 fragmento pendiente y cero al finalizar. Son mediciones puntuales del runner.
- **Regla de arquitectura:** sin imports desde base de datos/Motor-Literario/typescript, ni de 2/3; no se modifica el anfitrión. Las pruebas usan fixtures serializables y no ejecutan los parsers anfitriones.
- **No cubre:** OCR, extracción auxiliar DOCX, navegación EPUB adicional, fidelidad con archivos reales ni un puente runtime dentro de HostEngineApi/LiteraryEngine. La prueba del contrato lector→adaptador es válida, pero no acredita la ruta del selector de archivos ni la ejecución de parsers del anfitrión.


## ING-025 — libro canónico para salida TXT/Markdown

<badge color="success">VALIDADA</badge>

- **Responsable:** Área 1.
- **Dependencia:** ING-024 y canonical-book-model.
- **API:** buildCanonicalTextBookFromHostReaderOutput, exportada desde src/index.ts.
- **Entrada:** identidad de proyecto/documento/revisión y libro/libro-revisión, título opcional y objeto serializable de salida TXT/Markdown del lector anfitrión.
- **Salida:** un documento canónico UTF-8 derivado más un libro canónico que referencia ese documento en el orden editorial 0.
- **Estructura conservadora:** sin contenedores ni capítulos inferidos. Los encabezados TXT/Markdown permanecen como nodos de estructura documental, no como capítulos editoriales confirmados.
- **Procedencia:** tamaño de bytes original separado de byteLength del snapshot UTF-8; el mapa byte↔UTF-16 solo describe el snapshot derivado.
- **Aceptación:** identidad/revisiones coherentes, libro y documento del mismo proyecto, un documento en readingOrder, documento hoja sin contenedores, título explícito o metadata del nombre de archivo, JSON round-trip, inmutabilidad y rechazo de identidades/títulos inválidos.
- **Pruebas:** tres escenarios nuevos; la suite host-reader-canonical-bridge suma 15 escenarios.
- **CI:** [Cross-area contract integration #46490952583](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490952583), snapshot bc90378c0b594a0765feeb7267df8991c78ccd3e, SUCCESS. Typecheck/build 1/2/3 aprobados; Área 1 586/586, Área 2 534/534, Área 3 943/943 e integración real 21/21.
- **No cubre:** inferir capítulos a partir de headings, TOC, auxiliares o contenido de otros formatos; el selector/importador anfitrión sigue fuera del alcance.


## ING-026 — navegación EPUB normalizada y validación de locators

**Responsable:** Área 1.  
**Estado:** VALIDADA por CI integrada para type-check/build, suite del Área 1 y contrato con fixtures serializables. No certifica la emisión de navegación por el lector anfitrión real.  
**Dependencia externa:** el lector anfitrión debe emitir `source.navigation`; la propuesta está en `docs/PROPUESTA_NAVEGACION_EPUB.md`.

- Añade `CanonicalEpubNavigationSource` y salida `CanonicalEpubNavigationResult`, con listas `toc`, `page-list` y `landmarks`.
- Preserva IDs, orden, jerarquía padre-hijo, título y href original. Valida unicidad, padres, órdenes hermanos, ciclos y profundidad máxima 128.
- Verifica destinos lineales contra el par `archivePath + spineIndex` del spine importado; conserva recursos no lineales sin inventar documentos; etiqueta destinos no resueltos y propaga parcialidad.
- Diferencia propiedad omitida (**not-reported**) de estado explícito `not-present`.
- No abre enlaces externos ni construye contenedores editoriales a partir del nivel del TOC. Solo conserva URI `http`, `https` y `mailto` como metadatos.
- Endurece validación de locators: `archivePath` debe ser una ruta ZIP relativa normalizada; el href interno debe ser relativo y no usar esquemas ni separadores de plataforma. Se admiten segmentos `../` en el href fuente porque su resolución depende del directorio OPF; nunca se trasladan sin resolver a `archivePath`.
- **Pruebas añadidas:** 9 escenarios en `tests/canonical-epub-adapter.test.mjs` (suite 35) y 1 escenario de paso por el puente en `tests/host-reader-canonical-bridge.test.mjs` (suite 16).
- **No cubre:** parsing real de `nav.xhtml`/NCX ni emisión desde el lector anfitrión; no cambia el esquema común 1.0.0, el modelo de libro ni otros directorios.

**Validación:** [Cross-area contract integration #46494697008](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46494697008), snapshot `b23a619d4c0ee359e3ef7e77e6162ea1d324388f`, SUCCESS. Type-check/build 1/2/3 aprobados; Área 1 596/596 (35 casos del adaptador EPUB y 16 del puente incluidos), Área 2 539/539, Área 3 958/958 e integración real 21/21.

**Límite de cierre:** ING-026 queda VALIDADA para el contrato del adaptador Área 1 con fixtures. La integración productiva no queda certificada: el lector anfitrión todavía no emite `source.navigation` y no se modificó su parser.


## ING-027 — contrato consumidor de historias auxiliares DOCX (Área 1)

**Responsable:** Área 1. **Dependencia externa:** lector anfitrión DOCX.  
**Objetivo:** conservar notas al pie/finales, encabezados, pies y comentarios como sidecar versionado, sin reabrir ZIP/OOXML ni añadirlos al texto del cuerpo.

- **Entrada:** \`source.auxiliaryStories\` opcional, versión 1.0.0, con exactamente cinco categorías. Cada categoría declara \`extracted\`, \`partial\`, \`not-present\`, \`omitted\` o \`not-reported\`, \`omittedCount\` y sus historias.
- **Historias:** ID original, orden único, \`archivePath\` interno normalizado, \`relationshipId\` opcional, estado \`extracted\`/\`unresolved\`, texto literal, bloques con offsets locales a su XML y anclas tipadas. Las notas admiten roles de separador/continuación como metadatos; no se convierten en texto autoral.
- **Anclas:** notas → \`body-reference\`; comentarios → \`body-range\` que puede cruzar párrafos; encabezados/pies → \`section-reference\` con variante \`default\`/\`first\`/\`even\` y herencia \`direct\`/\`inherited\`.
- **Resultado:** \`auxiliaryContent\` separado del cuerpo, ligado a sourceDocumentId/bodyDocumentId/revisión. Schema 1.2.0 solo si existe el sidecar; sin él se conserva 1.1.0. \`auxiliaryCoverage\` refleja el estado por categoría y la parcialidad se propaga al resultado/libro.
- **Compatibilidad:** los cinco booleanos \`omitted*\` se mantienen y deben coincidir con \`omittedCount > 0\`. Ausencia de sidecar/not-reported nunca prueba ausencia del contenido.
- **Límites:** 100.000 historias, 250.000 bloques, 250.000 anclas, 16 Mi UTF-16 por historia, 64 Mi unidades UTF-16 y 128 MiB UTF-8 agregados.
- **Seguridad:** paths ZIP relativos normalizados; claves desconocidas, traversal, backslash, controles, IDs/órdenes duplicados, offsets fuera de rango, extractos alterados, gaps inesperados, UTF-16 malformado y anclas incompatibles se rechazan.
- **Pruebas:** 13 escenarios nuevos del adaptador DOCX (42 totales) y 2 del puente (18 totales), todos aprobados. CI #46497860157 SUCCESS: type-check/build 1/2/3; Área 1 611/611, Área 2 546/546, Área 3 989/989 e integración real 21/21.
- **Límite:** Área 1 valida el sidecar; no extrae XML ni prueba todavía que \`narrative-docx-ingestion.ts\` lo emita. Su productor debe implementarse por el propietario del lector, fuera de esta carpeta.

**Cierre del consumidor:** ING-027 VALIDADA por CI #46497860157 para el contrato serializable, adaptador DOCX 1.2.0, las 42 pruebas DOCX, las 18 del puente y la suite integrada. **Pendiente independiente:** pruebas del productor del lector real para notas, headers/footers y comentarios; la CI no ejecuta ese parser ni acredita que emita `source.auxiliaryStories`.


## ING-030 — Validación del flujo de imagen PNG local

**Estado final:** VALIDADA por CI integrada #46506884842 en el snapshot 2234b891200ff7054b9e7632fdbe8080d1e67656. La nota histórica de publicación inicial queda registrada en la bitácora.

- **Objetivo:** cerrar la brecha explícita de ING-029: un PNG con chunks y CRC coherentes podía contener un zlib/DEFLATE inválido o una secuencia de scanlines imposible.
- **Implementación:** inspección IHDR extendida para conservar bit depth, color type e interlace; rangos IDAT sin copia; descompresión incremental con ReadableStream + DecompressionStream("deflate"); longitud exacta de salida y filtros 0–4; cálculo de las siete pasadas Adam7.
- **Seguridad:** el flujo se consume antes de enviar el artefacto al consumidor; el presupuesto de bytes codificados se comprueba antes de descomprimir; no se acumula un bitmap completo. Si el decoder no existe, el resultado es explícitamente fallido.
- **Pruebas añadidas:** IDAT fragmentado, Adler-32 alterado, datos truncados/excedentes, filtro fuera de rango, Adam7, grayscale 1-bit, RGB 16-bit y paleta indexada.
- **Límite:** no se reconstruyen píxeles ni se verifica fidelidad visual; continúa pendiente un renderer PDF real aprobado y el metadato CropBox/UserUnit del lector anfitrión.


## Validación integrada de ING-030 — CI #46506884842

- **Snapshot validado:** `2234b891200ff7054b9e7632fdbe8080d1e67656`.
- **Workflow:** [Cross-area contract integration #46506884842](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46506884842), resultado **SUCCESS**.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **662/662**; Área 2 **562/562**; Área 3 **1020/1020**; integración real entre áreas **21/21**; fallos **0**.
- **Suite focalizada:** `tests/local-pdf-rasterizer.test.mjs` **31/31** (28 existentes + 3 grupos nuevos de validación IDAT/scanlines).
- **Incidencia de la primera ejecución:** CI #46506710832 detectó TS2345 en la conexión tipada de `DecompressionStream` con `pipeThrough` y TS2322 por los dos códigos de error nuevos ausentes de la unión pública. Se corrigió el límite de tipos y se añadieron ambos literales; no se eliminaron ni relajaron aserciones. La segunda ejecución sobre el snapshot indicado pasó todas las puertas.
- **Cierre:** ING-030 queda **VALIDADA** para descompresión zlib/DEFLATE local, integridad del flujo, longitud/filtros de scanlines, formatos empaquetados y Adam7. No reconstruye valores de píxel ni certifica fidelidad visual del renderer. La disponibilidad de las API estándar se comprueba y la salida falla de forma explícita si no existe decoder.


## LNG-003F — evidencia candidata de variantes regionales

- **Responsable:** Área 1. **Dependencias:** LNG-001, ING-009, LNG-003A/B/D.
- **Entrega:** recolector de marcadores ortográficos y léxicos para seis tags iniciales: en-US/en-GB, pt-BR/pt-PT y es-ES/es-MX.
- **Salida:** evidencia literal con offsets UTF-16, tipo de marcador, contadores, presupuestos, omisiones, estado parcial y ambigüedad dentro de la misma lengua.
- **Seguridad:** no asigna idioma/variante, score ni confianza; el idioma permanece und y se exponen las variantes del catálogo aún no evaluadas.
- **Validación técnica:** CI #46514401499 SUCCESS, snapshot `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`; typecheck/build 1/2/3, Área 1 687/687 (12 escenarios LNG-003F), Área 2 587/587, Área 3 1030/1030 e integración 21/21.
- **Pendiente de aceptación lingüística:** corpus gold autorizado y adjudicado por variante, estratificado por región/formato/género/longitud/texto mixto; recall/precision por tag, calibración y revisión humana. No asigna locale.


## LNG-003G — evaluación de evidencia de variantes contra corpus gold

- **Responsable:** Área 1. **Dependencias:** LNG-003D, LNG-003F.
- **Entrega:** integrar el recolector de LNG-003F al evaluador de particiones de corpus después de verificar SHA-256/longitudes del texto canónico.
- **Métricas:** recuperación gold por tag, ejemplos recuperados/perdidos/parciales/no evaluados, candidatos adicionales dentro del idioma anotado, ambigüedad y presupuesto agregado.
- **Seguridad:** no mide clasificación final ni precisión de asignación; no produce idioma, variante, score, confianza o umbral. Los candidatos adicionales pueden provenir de citas, diálogo o contenido sobre otra región.
- **Cobertura explícita:** seis tags iniciales. Los tags gold restantes y registros limitados quedan como no evaluados; los scans parciales no se contabilizan como misses.
- **Aceptación técnica:** typecheck/build, suite completa, tests de recuperación, ausencia, ambigüedad, no cobertura, límites, privacidad, determinismo e integración CI sobre snapshot exacto.
- **Aceptación lingüística pendiente:** corpus legalmente utilizable y gold regional adjudicado; revisar recall/errores por región, formato, género, longitud y texto mixto. LNG-003G no valida soporte de los 30 idiomas ni las 870 direcciones de traducción.


## Validación integrada LNG-003G — CI #46516144262

- **Commit validado:** `8288e839283a0f8834b3a77f3d92ba1999365e71`.
- **Workflow:** [Cross-area contract integration #46516144262](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46516144262), resultado **SUCCESS**.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **695/695**; Área 2 **587/587**; Área 3 **1033/1033**; integración real **21/21**; fallos **0**.
- **Cobertura nueva:** los ocho escenarios agregados en `tests/language-corpus-evaluation.test.mjs` quedaron incluidos en la suite de Área 1: recuperación positiva, candidato adicional, ambigüedad, gold fuera de cobertura, ausencia de gold, presupuesto agotado, rechazo de límites y determinismo/privacidad.
- **Cierre técnico:** LNG-003G queda **VALIDADA por CI** para evaluar recuperación de evidencia candidata frente a gold regional, con los límites y seis tags documentados. No es detector ni asignador de variantes, no calibra confianza y no acredita calidad lingüística real.
- **Pendiente lingüístico:** corpus autorizado, gold regional adjudicado, revisión humana y evaluación estratificada. No se promueve ningún idioma de los 30 ni ninguna de las 870 direcciones de traducción.


### LNG-003G — gold mixto cubierto/no cubierto

La recuperación del subconjunto evaluado se puede medir aunque un registro incluya otras variantes gold fuera del alcance, siempre que la lectura sea completa. El registro y el análisis permanecen partial; las variantes fuera del alcance nunca se convierten en misses. La regresión vigente usa `en-GB + es-AR` (bases distintas), con `en-US` como candidato adicional. Revalidada por CI 46518962044.


La aceptación del gold mixto respeta la regla del manifiesto: una variante por base por registro; el fixture de regresión cruza en-GB y es-AR (bases distintas). La etiqueta es-AR permanece no evaluada porque no forma parte de los seis tags del recolector; pt-PT sí está cubierto. Dos variantes en-GB/en-CA en una sola fila no forman una entrada de manifiesto válida.


## ING-003 — UTF-32LE/BE en lectura completa, mapa y streaming

- Se amplían `TextDocumentEncoding` y `OffsetMapEncoding` con UTF-32LE/BE. La detección de BOM de cuatro bytes tiene precedencia sobre UTF-16; sin BOM se exige declaración explícita.
- El decodificador valida scalar Unicode (rechaza D800–DFFF y valores mayores a 10FFFF), grupos truncados y límites de presupuesto; no sustituye ni normaliza.
- El mapa byte↔UTF-16 representa cada scalar UTF-32 con cuatro bytes y una o dos unidades UTF-16. Rechaza cualquier byte interior y el offset UTF-16 dentro de pares sustitutos.
- El streaming conserva la misma semántica en fragmentos byte a byte, límites de chunk, backpressure y cancelación. El cursor de reanudación sube a 1.1.0 e incluye BOM de cuatro bytes y alineación UTF-32.
- **Estado al publicar:** IMPLEMENTADA_SIN_VALIDAR; typecheck/build/suite y CI integrada pendientes. No se anuncia validación antes de ejecutar el snapshot publicado.


### Validación CI del snapshot UTF-32 — 2026-11-30

- Commit de código y pruebas validado: b18b9255d32296958e56ace582e86d05c5bf2cda.
- Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46518962044 — SUCCESS.
- Typecheck y build: áreas 1, 2 y 3 aprobadas.
- Pruebas: Área 1 710/710; Área 2 587/587; Área 3 1033/1033; integración cruzada 21/21. Fallos: 0.
- Cierre: la ampliación UTF-32LE/BE queda VALIDADA TÉCNICAMENTE en el lector TXT/Markdown completo, mapa byte↔UTF-16, streaming y cursor de reanudación 1.1.0.
- Alcance que sigue parcial: no se valida aquí extracción UTF-32 dentro de EPUB/DOCX/PDF, todas las codificaciones heredadas ni autodetección sin BOM. La ruta sin BOM requiere encoding explícito; sin ello se mantiene UTF-8 estricto.
- Cobertura lingüística: esta validación técnica no acredita idiomas adicionales de los 30 ni pares adicionales de las 870 direcciones de traducción.


## Validación técnica ING-001A — CI #46521736920

- **Commit funcional validado:** `12454c404bbd261f179cf080691e9983507faa6d`.
- **Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46521736920 — SUCCESS.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 745/745 (incluye 35 pruebas de la matriz); Área 2 587/587; Área 3 1036/1036; integración real 21/21. Fallos: 0.
- **Cierre:** ING-001A VALIDADA para el inventario declarativo, sus contratos públicos, ownership, límites y estado de madurez.
- **Alcance no promovido:** ING-001 completa sigue PARCIAL; la matriz no inspecciona archivos ni implementa firmas/MIME, parsing de EPUB/DOCX/PDF ni OCR independiente. Esas capacidades requieren ING-002 y sus propios lectores/productores.


### Alcance residual de ING-002

ING-002A no cierra ING-002 completa. Quedan pruebas y controles en el lector propietario: directorio central ZIP, CRC, cifrado, traversal en miembros internos, relación comprimido/expandido, profundidad/entradas, XML/OOXML hostil, objetos/streams PDF, truncamiento de contenedores y presupuestos de extracción. La sonda no es antivirus ni validador de contenido.


## Validación técnica ING-002A — CI #46525379322

- **Commit funcional validado:** `30bd9570ce6f4c6b0291bdc81ec5603ff6c3db90`.
- **Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46525379322 — SUCCESS.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 813/813; Área 2 604/604; Área 3 1036/1036; integración real 21/21. Fallos: 0.
- **Cierre:** ING-002A VALIDADA TÉCNICAMENTE para prevalidación superficial de firma/MIME/extensión, contradicciones, truncamiento relevante, nombres/entrada y límites.
- **Alcance que sigue parcial:** ING-002 general no se declara completa. Cifrado, ZIP bombs, traversal interno, CRC, relaciones de expansión, XML/OOXML, estructura PDF y extracción segura permanecen delegados al parser/lector propietario.


## LNG-001B — validación del registro IANA y restricciones Prefix

- Responsable: Área 1. Dependencias: LNG-001 1.1.0, parseLanguageTag y SHA-256 incremental local.
- Estado: **VALIDADA TÉCNICAMENTE EN CI** sobre commit `d858e9682e90b6ac40fe12d595c0813a459bc68f`, workflow #46529314792 SUCCESS: typecheck/build 1/2/3, Área 1 830/830, Área 2 621/621, Área 3 1046/1046, integración 21/21, fallos 0.
- Entrega: parser local IANA con File-Date, registros versionados, campos repetibles/continuaciones, índices inmutables y SHA-256; validación de language/extlang/script/region/variant/grandfathered/redundant y coincidencia Prefix.
- Seguridad: sin descarga ni red obligatoria; límite 16 Mi UTF-16, 100.000 registros, 128 campos por registro, 8.192 unidades por valor y 16.384 por línea; rechaza ASCII inválido, fechas/duplicados y estructuras incompletas.
- Estados: valid/partial/deprecated/invalid. Las extensiones son partial porque requieren sus registros propios; private-use se reconoce gramaticalmente, pero no se certifica; Preferred-Value solo se informa, no reescribe.
- Pruebas: 17 grupos específicos cubren formato, límites, continuaciones, duplicados, membership, Prefix, deprecación, private-use/extensiones, instancias falsas, inmutabilidad y determinismo, incluyendo Extended Filtering, variante sin Prefix, cardinalidad de Prefix extlang y Suppress-Script en extlang. CI #46529314792 confirmó typecheck/build y suites integradas verdes.
- Límite: no descarga, autentica ni actualiza el snapshot; no procesa semántica de extensiones, no aplica Preferred-Value ni detecta idioma. No se han auditado todos los campos/cross-references del registro ni ejecutado benchmark específico. Los fixtures sintéticos no equivalen a conformidad exhaustiva con el registro completo. La validación no convierte una etiqueta IANA válida en capacidad de lectura/traducción ni modifica la allowlist de LNG-001.


## LNG-001C — validación semántica de metadatos IANA

API pública: \`validateIanaLanguageSubtagRegistryMetadata(registry)\`. Es una segunda fase, separada del parser estructural LNG-001B. Solo acepta la instancia inmutable producida por \`parseIanaLanguageSubtagRegistry\`; no descarga, modifica ni reescribe el snapshot.

**Campos y reglas comprobados (RFC 5646 §3.1.2–§3.1.11):**
- \`Added\` es obligatorio. \`Added\`, \`Changed\` y \`Deprecated\` deben ser fechas calendario reales y no posteriores a \`File-Date\`. Una fecha \`Deprecated\` puede anteceder a \`Added\` en registros históricos.
- \`Scope\` solo aparece en language/extlang y acepta macrolanguage, collection, special o private-use. Su ausencia significa individual; no se acepta el literal \`individual\`.
- \`Macrolanguage\` solo aparece en language/extlang, debe ser un código de idioma primario y resolver a un registro language del mismo snapshot.
- \`Suppress-Script\` solo aparece en language/extlang, debe ser un script de cuatro letras correctamente escrito y resolver a un registro script del snapshot.
- \`Preferred-Value\` tiene forma dependiente del tipo: language usa idioma primario; script/region/variant usan subtag del mismo tipo; extlang/grandfathered/redundant usan extended language range. Todo registro extlang necesita Preferred-Value idéntico a Subtag y su correspondiente registro language; todo Preferred-Value no-extlang necesita Deprecated. Las referencias simples se resuelven contra el registro completo.
- \`Prefix\` se verifica por sintaxis y contra los componentes registrados, con cardinalidad exactamente uno para extlang y opcional/múltiple para variant.
- Las descripciones son únicas dentro de un registro; las coincidencias entre registros del mismo tipo solo se admiten conforme a la regla de equivalencia/deprecación de RFC 5646 §3.1.5.
- Los campos futuros desconocidos se conservan e ignoran, conforme a RFC 5646 §3.1.2.

La salida incluye estado valid/invalid, SHA-256/File-Date, cantidad de registros, recuento normalizado de Scope para language/extlang e issues por registro/campo. No sustituye la comprobación de procedencia/autenticidad del snapshot ni la validación del contenido lingüístico.

**Pruebas:** \`tests/language-subtag-registry-metadata.test.mjs\` usa una fixture sintética basada en entradas oficiales del registro con File-Date 2026-11-18 y referencias adelantadas. Cubre Scope, fechas, Macrolanguage, Suppress-Script, Preferred-Value, extlang, descripciones duplicadas, campos futuros y objetos falsificados. La conformidad con el registro oficial completo se mantiene como tarea de CI/release independiente.

**Referencias normativas:** RFC 5646 §§3.1.2–3.1.11 y el registro IANA con File-Date 2026-11-18.


## Cierre técnico LNG-001C — CI #46536089437

**Estado:** VALIDADA TÉCNICAMENTE EN CI para el alcance implementado.

**Commit de código y pruebas:** \`0698abdd6662032c47b0a2c42e495f3eeb3722ae\` (API, exports, 10 grupos de pruebas, documentación inicial); corrección de typing: \`a98f3b8216b0a778574aba3a56a1bf6711cfaa6a\`; ajustes finales de tests: \`a256a3e864218b87b1ddfc848c5ecff25dda5a8f\`.

**Workflow:** [Cross-area contract integration #46536089437](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46536089437) — **SUCCESS**, ejecutado sobre \`a256a3e864218b87b1ddfc848c5ecff25dda5a8f\`.

- Typecheck y build: áreas 1, 2 y 3 aprobadas.
- Área 1: **842/842**; Área 2: **635/635**; Área 3: **1054/1054**.
- Integración real entre áreas: **21/21**.
- Fallos: **0**.
- Los 10 grupos nuevos de \`language-subtag-registry-metadata.test.mjs\` pasan dentro de la suite de Área 1.

**Límites explícitos:** los tests usan fixtures sintéticas, no una validación exhaustiva de las 49.334 líneas del snapshot oficial. No se ha autenticado ni fijado criptográficamente el origen del registro descargado, no se ha implementado autoactualización, ni se ha auditado cada campo y referencia de cada registro oficial. La validación no implementa detección de idioma, extracción lingüística, traducción ni cobertura operativa de 30 idiomas/870 direcciones. El benchmark de esta ejecución es el benchmark general del lector streaming y no mide el parser IANA.

**Próxima tarea:** ingestión controlada de un snapshot IANA oficial con hash/procedencia verificables, validación en modo auditoría del snapshot completo y reporte de excepciones por registro, sin que el parser adquiera acceso de red.


## LNG-001D — verificación contra un ancla confiable de snapshot

API pública: \`verifyIanaLanguageSubtagRegistrySnapshot(registryText, trustAnchor)\`. Comprueba el contenido recibido contra una referencia de confianza externa que fija URL canónica de IANA, File-Date, SHA-256 y cantidad total de registros. Después ejecuta LNG-001B y LNG-001C; solo devuelve estado \`matched\` y la instancia reutilizable del registro cuando coinciden todos los valores y la validación semántica es válida.

Estados:
- \`matched\`: texto parseable, File-Date/SHA-256/count coinciden exactamente con el ancla y metadata validation resulta válida.
- \`mismatch\`: el contenido parsea, pero File-Date, SHA-256 o recordCount no coinciden.
- \`rejected\`: ancla malformada/no oficial, estructura inválida o metadatos semánticamente inválidos.

**Límite de seguridad esencial:** el hash solo demuestra igualdad con el ancla recibida. El host debe obtener ese ancla desde configuración confiable, una versión firmada o un canal autenticado independiente. Calcular un hash del mismo texto no autentica su procedencia. La biblioteca no realiza HTTP, no sigue redirecciones, no descarga ni actualiza el snapshot y no confía en un \`sourceUrl\` arbitrario.

**Pruebas:** \`tests/language-subtag-registry-snapshot.test.mjs\` contiene 8 grupos con SHA-256 independiente vía Node crypto, igualdad, bytes alterados, File-Date/count distintos, origen no admitido, ancla inválida, parser rechazado y metadata inválida. CI pendiente.


## Cierre técnico LNG-001D — CI #46536733800

**Estado:** VALIDADA TÉCNICAMENTE EN CI para la comparación contra un ancla externa.

**Workflow:** [Cross-area contract integration #46536733800](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46536733800) — **SUCCESS**, sobre commit \`47b2f916034e98ea72d21e7eb63bfe27b05214ed\`.

- Typecheck y build de áreas 1, 2 y 3: aprobados.
- Área 1: **850/850**; Área 2: **635/635**; Área 3: **1054/1054**.
- Integración real: **21/21**; fallos: **0**.
- Ocho grupos nuevos de \`language-subtag-registry-snapshot.test.mjs\` aprobados.

**Qué demuestra:** que el texto recibido coincide exactamente con un ancla externa en URL canónica, File-Date, SHA-256 UTF-8 y recordCount; que parser y validador de metadatos aceptan el snapshot; y que solo se expone la instancia reutilizable cuando todo coincide.

**Qué no demuestra:** no descarga ni verifica la conexión HTTP, la cadena TLS, los redirects ni la firma del ancla. La autenticidad depende de que el host proteja el ancla mediante configuración de build confiable, manifiesto firmado o canal autenticado independiente. No se ha fijado todavía un SHA oficial dentro del repositorio ni se ha procesado la copia oficial completa como fixture de conformidad. El benchmark de CI es el del lector streaming, no del verificador IANA.

**Siguiente tramo:** adquirir y fijar mediante proceso externo autenticado un manifest real para la versión oficial, ejecutar un audit completo sobre todos los registros y conservar el informe de excepciones; no introducir acceso de red dentro de esta API.


### Corrección de conformidad pendiente — Preferred-Value extended range

Se detectó que el regex de Extended Language Range limitaba los subtags posteriores a dos caracteres. RFC 4647 §2.2 permite 1–8 alfanuméricos y wildcard; se ajusta para aceptar singleton en tags completos. Prueba añadida: `en-u-ca`. La validación CI del cambio está pendiente; el éxito anterior no se atribuye a esta corrección.


## Revalidación LNG-001C — RFC 4647 §2.2

Se corrigió \`isIanaExtendedLanguageRange\`: los subtags posteriores al primer guion aceptan de 1 a 8 caracteres alfanuméricos o wildcard, no de 2 a 8. La regla corresponde a RFC 4647 §2.2 y cubre singleton como \`u\` y \`x\` en valores completos de registros \`grandfathered\`/\`redundant\`. Se añadió prueba sintética con \`Tag: en-u-ca\` y \`Preferred-Value: en-u-ca\`.

**CI:** [#46538259738](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46538259738) — **SUCCESS**, commit \`e58ae9a9e28b129ad13c8494921b6d0f4f670aca\`. Typecheck/build de áreas 1/2/3 aprobados; Área 1 **851/851**, Área 2 **638/638**, Área 3 **1058/1058**, integración **21/21**, fallos 0.

La corrección mantiene el resto de los límites: el verificador de snapshot no descarga ni autentica el ancla; fixtures sintéticos no son auditoría exhaustiva de las 49.334 líneas del registro oficial.


## LNG-001E — CLI local de auditoría de snapshots

Se incorpora \`scripts/audit-iana-language-subtag-registry.mjs\` y el comando \`npm run audit:iana\`. La herramienta lee un snapshot UTF-8 local y un JSON de ancla externa, invoca \`verifyIanaLanguageSubtagRegistrySnapshot\` y emite un informe JSON sin incluir el contenido del registro.

Uso:

\`\`\`sh
npm run audit:iana -- ./data/language-subtag-registry.txt ./trust/iana-trust-anchor.json --report ./reports/iana-audit.json
\`\`\`

Formato del ancla (valores ilustrativos; no copiar el hash de ejemplo):

\`\`\`json
{
  "sourceUrl": "https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry",
  "fileDate": "YYYY-MM-DD",
  "sha256": "<64 hexadecimales>",
  "recordCount": 1
}
\`\`\`

El comando distingue éxito \`0\`, mismatch \`2\`, rechazo \`3\`, uso incorrecto \`64\`, JSON de ancla inválido \`65\`, archivo de entrada no disponible \`66\` y fallo al escribir informe \`73\`. El informe opcional se crea sin sobrescribir un archivo existente.

**Seguridad y procedencia:** la CLI no hace HTTP, no descarga ni actualiza el registro y rechaza UTF-8 inválido. No valida firmas digitales del manifiesto: el archivo de ancla debe llegar al host por configuración confiable, firma/canal autenticado o release controlada. Calcular un SHA del mismo snapshot no demuestra autenticidad. La herramienta ejecuta una validación completa en memoria y puede requerir memoria proporcional al límite del parser (16 Mi UTF-16 + objetos indexados); no es un streaming parser.

**Pruebas:** \`tests/language-subtag-registry-audit-cli.test.mjs\` contiene 5 grupos con Node built-ins únicamente. Estado de CI pendiente.


## Cierre LNG-001E — CI #46539262907

**Estado:** VALIDADA TÉCNICAMENTE EN CI.

**Commit funcional:** \`7c475508dda4f40d777de2785d6b0953f3f69116\`.  
**Workflow:** [Cross-area contract integration #46539262907](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46539262907) — **SUCCESS**.

- Typecheck/build de áreas 1, 2 y 3: aprobados.
- Área 1: **856/856**; Área 2: **638/638**; Área 3: **1061/1061**.
- Integración cruzada: **21/21**; fallos: **0**.
- Los cinco grupos de \`language-subtag-registry-audit-cli.test.mjs\` están incluidos en la suite de Área 1.

La CLI lee snapshot y ancla locales, valida UTF-8 estricto, ejecuta LNG-001D, emite informe JSON y puede escribirlo en una ruta nueva. No hace HTTP, no descarga, no actualiza ni verifica firmas. La herramienta no autentica la procedencia del ancla; esa obligación sigue en el proceso anfitrión. Aún no se ha ejecutado sobre una copia completa del snapshot IANA oficial con un manifest firmado.


## LNG-001F — auditoría íntegra del snapshot IANA 2026-11-18

Se añade un fixture completo congelado del Language Subtag Registry y una prueba offline que ejecuta el CLI real. La prueba exige coincidencia de File-Date, SHA-256 UTF-8, tamaño binario, total de registros, desglose de siete tipos, conteos Scope y cero incidencias de validación semántica. Los datos IANA se usan bajo CC0 1.0; el fixture no incorpora código ni dependencias de terceros y no forma parte del runtime.

**Procedencia:** el texto se materializó desde una copia espejo inmutable que declara origen IANA sin modificaciones; se contrastaron cabecera, registros de control y cierre contra el endpoint canónico en vivo. Esta corroboración no equivale a una firma digital ni autentica criptográficamente la adquisición. El pin versionado es un ancla de conformidad del test, no un manifiesto autenticado de producción.

**Archivos:** `fixtures/iana/2026-11-18/language-subtag-registry.txt`, `trust-anchor.json`, `SOURCE.md`, `tests/language-subtag-registry-official-snapshot.test.mjs`; el informe de la CLI incorpora `recordTypeCounts`.

**Cobertura esperada:** 9.298 registros — language 8.276, extlang 258, script 225, region 305, variant 141, grandfathered 26, redundant 67. Scope: individual 8.349, macrolanguage 63, collection 117, special 4, private-use 1. Bytes UTF-8: 732.254. SHA-256: `8ac4e58567593c96e9e6d66e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b`.

**Estado inicial:** IMPLEMENTADA_SIN_VALIDAR. La CI debe demostrar parseo y validación de todos los registros antes de promover LNG-001F.


## LNG-001F — clasificación explícita de advertencias del snapshot oficial

La primera auditoría completa permitió parsear los 9.298 registros, pero el validador detectó colisiones históricas de `Description`. La revisión de RFC 5646 §§3.1.5–3.1.6 distingue las colisiones de alias con sustitución de los registros deprecated que declaran expresamente que no tienen `Preferred-Value`: estos últimos no tienen mapeo de reemplazo y el motor no debe inventarlo. Además, las designaciones `AA`, `ZZ`, `QM..QZ` y `XA..XZ` comparten intencionalmente la descripción `Private use`, al estar reservadas para uso privado como regiones.

La API separa ahora:
- `valid`: cero errores y cero advertencias.
- `valid-with-warnings`: cero errores; todas las excepciones permanecen listadas y tipificadas.
- `invalid`: al menos un error estructural o de metadatos.

El informe conserva `issueCount` e incorpora `errorCount` y `warningCount`. El verificador de snapshot puede devolver `matched` si la huella/fecha/recuento coinciden y el validador queda en `valid` o `valid-with-warnings`; nunca acepta `invalid`.

**Advertencias conocidas en File-Date 2026-11-18:** 23 registros de idioma deprecated sin `Preferred-Value` que comparten descripción con el código vigente (agp, baz, bjq, daf, djl, duj, gji, kpp, kxu, lno, nbf, nlr, rmr, sap, sdm, sul, wgw, wiw, wit, wya, yen, yiy, zua); y cuatro designaciones regionales de uso privado (AA, ZZ, QM..QZ, XA..XZ). Total esperado: 27 advertencias, cero errores. No se generan sustituciones automáticas para los 23 idiomas sin Preferred-Value. Las colisiones con dos códigos activos o con Preferred-Value incompatibles siguen siendo errores.

**Pruebas:** se incorporan escenarios sintéticos para la advertencia por ausencia explícita de reemplazo, las cuatro regiones privadas y una colisión real de Preferred-Value que continúa siendo error. La prueba del snapshot completo exige 9.298 registros, las siete categorías, conteos Scope, 23+4 advertencias y cero errores. Typecheck/build y CI integrada del snapshot actualizado: pendientes hasta el resultado del commit más reciente.

**Interpretación:** `valid-with-warnings` no equivale a afirmar conformidad normativa perfecta de cada dato editorial del registro. Significa que la estructura y las reglas bloqueantes implementadas pasan, mientras las excepciones del origen permanecen visibles, reproducibles y sin canonización inventada.

## Cierre LNG-001F — snapshot IANA completo auditado en CI

**Estado:** VALIDADA TÉCNICAMENTE EN CI para el snapshot fijado 2026-11-18.

**Commit de test:** c92b741cb63deab47d4570d15b5fb8a6803b29ed.
**Workflow:** [#46542746088](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46542746088) — SUCCESS, sobre el snapshot documental 37e8043e837e015f13931cdabf2a294d985e85ee.

- Typecheck/build de áreas 1, 2 y 3: aprobados.
- Área 1: 861/861; Área 2: 656/656; Área 3: 1075/1075.
- Integración real: 21/21; fallos: 0.
- El CLI se ejecutó sobre el fixture íntegro y confirmó File-Date 2026-11-18, SHA-256 8ac4e58567593c96e9e6d66e2017dbb8d3953dbcb42fe32ecd3b3fccdfdaba7b, 732.254 bytes UTF-8 y 9.298 registros.
- La auditoría de metadatos registró 0 errores y 27 advertencias: 23 registros de idioma deprecated sin Preferred-Value (no hay sustitución automática) y cuatro designaciones regionales reservadas para uso privado. Estado valid-with-warnings, verificación matched y contadores errorCount/warningCount en la CLI. Las colisiones de Preferred-Value incompatibles siguen siendo errores.
- Se añadieron regresiones para Preferred-Value de tipo variant (heploc -> alalc97), deprecated sin reemplazo, regiones privadas y colisiones incompatibles.

**Límite de confianza:** el test prueba igualdad con el pin del fixture; no autentica por firma la adquisición del snapshot ni convierte ese pin en trust anchor de producción. El host deberá obtener el snapshot por HTTPS con TLS validado y proteger su manifiesto mediante firma/configuración confiable. La validación no promueve detector de idioma, segmentadores específicos ni cobertura operativa de los 30 idiomas/870 direcciones.


## PRIORIDAD P0 — LNG-011: adquisición completa de datos para los 30 idiomas

- [ ] **LNG-011 — Adquisición verificable de datos lingüísticos para los 30 idiomas (P0, bloqueante):** responsable principal área 1. 0/30 paquetes completos acreditados al 2026-12-01. Subtareas: LNG-011A inventario de fuentes/licencias/brechas; LNG-011B adquisición local, normalización no destructiva, hashes y empaquetado; LNG-011C corpus reales/gold, derechos/privacidad y particiones sin fuga; LNG-011D auditoría de todos los paquetes y cierre G-DATA-30. Cada idioma debe incluir datos ortográficos/Unicode, segmentación, léxico, morfología, sintaxis, puntuación/tipografía, variantes, transliteración y corpus/gold según la matriz. Aceptación: 30/30 paquetes versionados, autorizados, íntegros, locales/offline, cobertura documentada y CI reproducible. No contar catálogo BCP 47, perfiles metadata-only, `Intl.Segmenter`, marcadores léxicos pequeños ni fixtures sintéticos como datos adquiridos. **Bloquea LNG-012 y cualquier nueva prioridad de interpretación hasta G-DATA-30.** Especificación: `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`.

**Subtareas con orden fijo:** LNG-011A inventario de fuentes/licencias/variantes; LNG-011B adquisición local, integridad, normalización y empaquetado; LNG-011C corpus autorizados y gold con revisión independiente; LNG-011D auditoría completa de 30/30 y cierre G-DATA-30.

**Dependencias y restricciones:** respetar derechos, privacidad, atribución, checksum, versiones, variantes y uso offline. No añadir código/dependencias de terceros ni servicios remotos obligatorios. Los datos externos solo se incorporan si los derechos permiten el uso previsto; de otro modo debe crearse/adquirirse una alternativa autorizada. No modificar fuentes de manuscritos ni incluir obras protegidas sin permiso.

**Bloqueo:** LNG-012 (interpretación correcta de datos de los 30 idiomas) no se prioriza ni declara iniciada hasta que G-DATA-30 esté cerrada. El catálogo, recursos de prueba sintéticos, pequeños marcadores, perfiles `metadata-only` y aceptación de locale por ICU no satisfacen el gate. Criterios detallados: `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`.


### LNG-011A — reconocimiento de fuentes 30 idiomas

Se publica `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md`: UD 2.19 lista treebanks para los 30 códigos; se registra su inventario por idioma, pero cada repositorio requiere auditoría de licencia, procedencia del texto, volumen, género, variantes y train/dev/test. CLDR 49, OMW, OPUS-100 y Common Voice son candidatos complementarios con alcances diferentes. La mera existencia de un treebank no autoriza incorporar su contenido.

**Estado:** LNG-011A PARCIAL; siguiente LNG-011A.2: auditoría legal y técnica por treebank/locale/dataset. LNG-011B aún no inicia. 0/30 paquetes completos; 0 recursos externos aprobados para incorporación al proyecto. La puerta G-DATA-30 sigue bloqueando interpretación.


### LNG-011A.2 — auditoría de fuentes/rights por árbol de datos

La revisión de la release UD 2.19 tiene candidatos para 30 códigos y está documentada en `docs/AUDITORIA_LICENCIAS_UD_30_IDIOMAS.md` con los hashes de README/LICENSE, licencias declaradas, origen/variantes y gaps. El siguiente gate LNG-011A.3 exige verificar la licencia del texto de origen y resolver compatibilidad BY/SA/NC/redistribución con el producto. No se acepta la licencia de la anotación como evidencia de permiso del texto fuente. No se descargan corpus hasta completar esa revisión. Estado: 0/30 paquetes de datos adquiridos.
