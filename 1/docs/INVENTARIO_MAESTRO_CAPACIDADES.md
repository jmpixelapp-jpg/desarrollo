# INVENTARIO MAESTRO DE CARACTERÍSTICAS Y TRABAJO PENDIENTE
**Documento rector compartido por las áreas 1, 2 y 3.**  
**Estado:** especificación maestra en construcción; no certifica implementación.  
**Versión:** 1.0.0 · **Rama objetivo:** main.

> Este inventario es la lista de alcance del programa final. Cada capacidad tiene identificador estable, área propietaria y entregables verificables. «Pendiente de auditoría» significa que todavía no se ha demostrado exhaustivamente si existe código reutilizable. No se debe duplicar un módulo antes de inspeccionar su implementación, exports, consumidores y pruebas.

## 1. Qué significa cerrar una tarea
Una tarea solo pasa a **implementada y validada** cuando: (a) existe implementación dentro del área dueña; (b) contrato y límites documentados; (c) pruebas positivas, negativas, ambiguas, adversariales, de regresión y de límites; (d) typecheck/build/tests ejecutados sobre el mismo snapshot; (e) evidencia y procedencia verificadas; (f) integración probada cuando corresponda; (g) estado actualizado con commit y resultados. Documentación escrita o código sin ejecutar no equivale a terminado.

Estados permitidos: **PENDIENTE**, **AUDITORÍA**, **DISEÑO**, **IMPLEMENTACIÓN**, **PARCIAL**, **IMPLEMENTADA_SIN_VALIDAR**, **VALIDADA**, **BLOQUEADA**, **NO_APLICA**. No marcar VALIDADA por inferencia.

## 2. Reglas invariables del producto
- Las operaciones especializadas ocurren solo por solicitud explícita del usuario; cargar un libro permite únicamente preparación indispensable.
- El manuscrito fuente es inmutable. Correcciones, reescrituras y traducciones producen artefactos derivados; aplicar/reemplazar texto requiere autorización.
- No inventar evidencia, hechos, identidades, causalidad, páginas, relaciones ni equivalencias. Distinguir explícito, inferido, candidato, ambiguo, desconocido, contradictorio y no buscado.
- Cada dato conserva proyecto, documento, revisión, localización, evidencia literal, offsets UTF-16, procedencia, versión de extractor/recursos y confianza calibrada.
- Aislamiento estricto entre proyectos; límites de memoria, tiempo, tamaño, concurrencia y resultados; cancelación y recuperación.
- Runtime de producto TypeScript/JavaScript puro; sin servicios remotos obligatorios bajo las restricciones actuales. La selección de motor generativo local/instalable requiere evaluación de viabilidad, licencias, recursos y rendimiento.
- No imports de código entre 1/, 2/ y 3/. Integración por contratos/adaptadores versionados, fixtures y serialización.
- Los módulos anfitriones se inspeccionan para reutilización; nunca se copian/duplican a ciegas. Las modificaciones permanecen en la carpeta propietaria.

## 3. Reparto de propiedad
| Área | Propiedad exclusiva | Entrega principal |
|---|---|---|
| 1 | Bytes, formatos, decodificación, OCR, estructura editorial, detección de idioma/script, segmentación primaria, offsets y cobertura de adquisición | Libro canónico fiel + auditoría de ingesta |
| 2 | Obtención de información narrativa, menciones, entidades, coreferencia, acciones/eventos, diálogo, relaciones, estados, tiempo, causalidad, conocimiento y grafo | Grafo narrativo versionado + auditoría de extracción |
| 3 | Análisis lingüístico/literario, calidad, estilo, estructura literaria, continuidad, cabos sueltos, operaciones de escritura, traducción y QA editorial | Diagnósticos, propuestas y artefactos derivados + informes |
| Coordinación compartida | Contrato común, adaptadores, perfiles lingüísticos, orquestación de punta a punta, presupuestos y pruebas de integración | Flujo reproducible con reporte completo |

## 4. Inventario maestro de capacidades

### A. Adquisición y lectura — responsable 1
- [~] **ING-001 Inventario de formatos:** matriz declarativa 1.0.0 en `src/format-capability-matrix.ts` / `docs/FORMAT_CAPABILITY_MATRIX.md`, con diez clases (TXT, Markdown, EPUB, PDF digital, PDF escaneado/OCR, DOCX, imagen raster, HTML, RTF y ODT). Distingue lector binario de Área 1, adaptador consumidor del lector anfitrión, sidecar OCR parcial y formatos no implementados; registra hints de firma/MIME, codificación, estructura, metadatos, errores, límites, fidelidad y brechas. **ING-001A VALIDADA** por CI #46521736920 (commit `12454c40`, SUCCESS; Área 1 745/745, Área 2 587/587, Área 3 1036/1036, integración 21/21; typecheck/build aprobados). ING-001 completa sigue parcial y pendiente de detección binaria ING-002, parsers/lectores y fixtures reales.
- [~] **ING-002 Detección de archivo y seguridad:** ING-002A añade prevalidación binaria superficial de extensión/MIME/firma, contradicciones, prefijos truncados y tamaño (`src/format-preflight.ts`, `docs/FORMAT_PREFLIGHT.md`, 68 pruebas preparadas). No inspecciona/descomprime ZIP ni valida cifrado, traversal interno, CRC, ratios de expansión o contenido PDF/OOXML. Esos controles permanecen pendientes en los parsers/lectores propietarios. **ING-002A VALIDADA** por CI #46525379322 (commit `30bd9570`, SUCCESS; Área 1 813/813, Área 2 604/604, Área 3 1036/1036, integración 21/21; typecheck/build aprobados).
- [ ] **ING-003 Decodificación:** UTF-8/UTF-16/UTF-32 y codificaciones heredadas justificadas; BOM, errores, sustituciones y reporte de pérdida.
- [ ] **ING-004 Extracción fiel:** texto, orden, jerarquía, estilos, notas, referencias, tablas, imágenes, pies, encabezados, listas, enlaces, metadatos y anexos.
- [ ] **ING-005 OCR:** páginas/imágenes, detección de orientación, columnas, zonas, escritura, idioma, coordenadas, confianza, alternativas y corrección humana; conservar imagen y salida OCR.
- [ ] **ING-006 Reconstrucción editorial:** libro/parte/volumen/capítulo/escena/página/bloque/párrafo/línea/nota/tabla/figura/segmento, orden de lectura y relaciones.
- [ ] **ING-007 Segmentación primaria:** bloques, párrafos, oraciones, diálogo, cláusulas y unidades específicas de escritura; CJK, tailandés, RTL, texto mixto y poesía.
- [ ] **ING-008 Detección lingüística:** idioma/variante/script por documento, capítulo, bloque y segmento; confianza, mezcla, citas y estado und/mul.
- [ ] **ING-009 Unicode y offsets:** grafemas, marcas combinantes, normalización reversible, índices UTF-16, mapas byte↔UTF-16 y coordenadas fuente.
- [ ] **ING-010 Streaming y libros extensos:** lectura incremental, backpressure, cancelación, recuperación, memoria acotada y acceso por rango.
- [ ] **ING-011 Auditoría de cobertura:** bytes/páginas/elementos/bloques esperados vs leídos, duplicados, omitidos, ilegibles, OCR dudoso y razones.
- [ ] **ING-012 Libro canónico:** esquema versionado, IDs estables, orden, estructura, procedencia, revisiones y serialización.
- [ ] **ING-013 Adaptador de ingesta:** contrato público para 2 y 3, compatibilidad, errores tipados y fixtures de todos los formatos.
- [~] **ING-014 Auditoría de límites de grafemas:** tabla compacta de offsets UTF-16 para grafemas extendidos, validación de rangos seguros y rechazo de UTF-16 malformado. Responsable: área 1. Dependencias: ING-003 e ING-009. Aceptación inicial: casos de combinantes, emoji ZWJ, banderas, CRLF, RTL/mixto, límites e identidad de revisión; aceptación completa pendiente de corpus por escritura y de política de versión Unicode/runtime. Implementación: `src/unicode-grapheme-audit.ts`; pruebas: `tests/unicode-grapheme-audit.test.mjs` (11 casos focalizados).
- [~] **ING-018 Reanudación incremental con cursor ligado a fuente:** emitir un checkpoint JSON versionado por fragmento con identidad de proyecto/documento/revisión, byteLength y SHA-256 declarado, offsets absolutos byte/UTF-16, índice, codificación y BOM; permitir reanudar sin releer el BOM ni mezclar revisiones. Responsable: área 1. Dependencias: ING-009, ING-010 y contrato de identidad. Implementación: `src/text-document-stream-reader.ts`; API en `src/index.ts`. El lector valida metadatos y cursor, pero no calcula el hash ni firma el checkpoint: el cargador debe verificar el archivo completo y posicionar el origen en `nextByteOffset`.
- [~] **ING-019 Adaptador de fuente de lectura por rangos:** integrar una fuente de almacenamiento con `readRange(offset, maxLength, signal)` y `close`, alimentando el lector streaming con rangos absolutos y permitiendo iniciar desde un cursor ING-018. Debe aceptar rangos parciales, rechazar rangos sobredimensionados, detectar truncamiento y cerrar el recurso tras éxito/error/cancelación, incluido fallo de validación previa después de aceptar la fuente. Responsable: área 1. Dependencias: ING-010 e ING-018. Implementación: `readTextDocumentStreamFromRangeSource` en `src/text-document-stream-reader.ts`, exportada desde `src/index.ts`. Nueve pruebas ejecutadas y aprobadas en CI #46351747614; Área 1 407/407. El storage real y la verificación de hash/seek del host siguen pendientes. No implementa storage de disco ni calcula SHA-256: el host proporciona `readRange` y verifica hash/revisión. Si `close` lanza `undefined`, el error no debe confundirse con cierre exitoso.
- [~] **ING-020 Fuente nativa Blob/File local:** adaptar Blob/File del navegador o WebView a TextDocumentStreamRangeSource con `Blob.slice(...).stream()` por rangos, límite de 1 MiB, cancelación mediante AbortSignal y validación `size === identity.byteLength`. No materializar el archivo completo ni incorporar dependencias externas. Responsable: área 1. Dependencias: ING-018/019. Implementación: `createBlobTextDocumentRangeSource` en `src/text-document-stream-reader.ts`, exportada desde `src/index.ts`. Tres pruebas ejecutadas y aprobadas en CI #46352295987; Área 1 410/410. La fábrica valida Blob controlado, no la integración del selector de archivos del host. El cargador sigue verificando SHA-256/revisión; esto no sustituye un FileHandle de Node/Electron.
- [~] **ING-021 Adaptador nativo Node.js/Electron FileHandle:** integrar un descriptor abierto del anfitrión mediante `stat()` y lecturas posicionales `read(buffer, offset, length, position)`, sin importar Node ni abrir rutas desde el paquete. Verificar archivo regular y `size === identity.byteLength`, aceptar lecturas cortas, limitar rangos a 1 MiB, permitir reanudación ING-018 y administrar propiedad con `closeOnFinish` (true por defecto; false deja el cierre al host). Dependencias: ING-018/019. Implementación: `createNodeFileHandleTextDocumentRangeSource` en `src/text-document-stream-reader.ts`, exportada por `src/index.ts`. Seis pruebas ejecutadas y aprobadas en CI #46353080692; Área 1 416/416. La integración con el selector/permiso del anfitrión y la verificación SHA-256 end-to-end siguen pendientes. El cargador calcula/verifica SHA-256 y revisión. AbortSignal solo se comprueba antes/después de la lectura; no cancela I/O nativo ya pendiente.
- [~] **ING-022 Verificación SHA-256 incremental de fuentes locales:** SHA-256 propio incremental sin terceros y fábricas verificadas para FileHandle Node/Electron y Blob/File web. Comparar digest real con identidad antes de entregar la fuente por rangos. FileHandle usa lectura posicional y contrasta size/dev/ino/mode/mtimeMs/ctimeMs antes/después del hash y alrededor de cada rango; Blob/File recorre Blob.slice(...).stream() por porciones completas. Memoria acotada (256 KiB por defecto, 1 MiB máximo). Mantener closeOnFinish para descriptor, cancelación entre operaciones y error explícito ante hash incorrecto/truncamiento. Dependencias: ING-018/019/020/021. Implementación: src/sha256.ts, createVerifiedNodeFileHandleTextDocumentRangeSource y createVerifiedBlobTextDocumentRangeSource en src/text-document-stream-reader.ts, exportadas desde src/index.ts. La variante FileHandle tiene seis pruebas SHA-256 y siete de integración aprobadas por CI #46354259322; la variante Blob/File añade cinco pruebas aprobadas por CI #46354792749. Área 1 434/434. Los metadatos del FileHandle no convierten el descriptor en snapshot inmutable; el host debe restringir escrituras concurrentes.
- [~] **ING-016 Perfil Unicode granular de OCR local:** analizar escritura/dirección por bloque, línea y token sobre evidencia OCR canónica, conservando offsets UTF-16 absolutos, procedencia, geometría y cobertura independiente; contrastar claims del backend sin reemplazar el texto. Responsable: área 1. Dependencias: ING-005, ING-009, LNG-007 y contrato de evidencia OCR. Aceptación inicial: Latin/Arabic/RTL/mixto/escritura no clasificada, offsets en líneas posteriores, claims consistentes/conflictivos, límites por granularidad, parcialidad, entrada corrupta e inmutabilidad. Implementación en src/canonical-local-ocr-script-profile.ts; API pública en src/index.ts; 20 pruebas ejecutadas y aprobadas como parte del CI cruzado (área 1: 386/386, run 46348822073). La capacidad sigue PARCIAL en cuanto al OCR completo: no identifica idioma ni implementa rasterizador/reconocedor OCR.
- [x] **ING-028 Composición canónica de resultados OCR locales de PDF:** convertir un manifiesto con una entrada explícita por página en documento/libro canónico, revalidar cada sidecar OCR, mantener PDF/proyecto/documento/revisión/geometría coherentes, conservar texto/bloques/líneas/tokens y separar páginas sin texto de páginas omitidas con código/razón; crear offsets UTF-16 absolutos y bases por página sin mezclar la capa digital. Responsable: área 1. Dependencias: ING-005, ING-012, ING-016 y contrato de evidencia OCR local. Implementación: `src/canonical-pdf-ocr-adapter.ts`; API `buildCanonicalPdfOcrImport` exportada desde `src/index.ts`; pruebas focalizadas en `tests/canonical-pdf-ocr-adapter.test.mjs`. Alcance de cierre: consumidor/compositor validado por CI; no incluye rasterizador, reconocedor OCR, almacenamiento de imagen ni calibración lingüística. 20/20 pruebas focalizadas aprobadas; incluida en Área 1 631/631 y CI integrada #46501149828 (SUCCESS; snapshot descendiente 2ad18ba135ade7e0e4ae2e5b4e5764d5ecca4fa4).
- [x] **ING-029 Planificación/orquestación de rasterización PDF local:** prevalidar geometría CropBox/Rotate/UserUnit, matriz PDF→raster, DPI, píxeles, bytes y memoria; verificar SHA-256 del PDF y PNG, secuencia/CRC/chunks/dimensiones, cancelación, fallos parciales y entrega secuencial de una página. Responsable: área 1. Dependencias: ING-005, ING-028 y geometría exacta del lector PDF. Implementación: `src/local-pdf-rasterizer.ts`; API `buildLocalPdfRasterizationPlan`, `rasterizePdfPagesLocally`, `mapPdfPointToRaster` y `mapPdfRectToRaster`; pruebas: `tests/local-pdf-rasterizer.test.mjs` (28/28 aprobadas en CI integrada #46503881674; Área 1 659/659). Cierre VALIDADO solo para planificación/orquestación/contrato de backend local inyectado: no hay aún renderer PDF que dibuje imágenes ni CropBox/UserUnit expuestos por el lector anfitrión. La rasterización física sigue PARCIAL: las pruebas usan renderer falso, no un backend PDF real.
- [x] **ING-030 Validación de imagen raster PNG local — VALIDADA:** descomprime el flujo zlib/DEFLATE de los chunks IDAT en streaming; comprueba integridad zlib, longitud exacta de scanlines según color type/bit depth, filtros 0–4 y las siete pasadas Adam7. Rechaza salida truncada/excedente, checksum corrupto y decoder no disponible. Responsable: área 1. Implementación en src/local-pdf-rasterizer.ts; suite focalizada 31/31; CI integrada #46506884842 SUCCESS: typecheck/build 1/2/3, Área 1 662/662, Área 2 562/562, Área 3 1020/1020 e integración real 21/21. No reconstruye píxeles ni demuestra fidelidad visual del renderer PDF.
- [~] **ING-015 Normalización Unicode reversible:** proyección canónica NFC/NFD separada del manuscrito y mapas emparejados de límites UTF-16 por grafema en ambas direcciones; restauración de mapas JSON validada contra el snapshot fuente original de la misma revisión. Responsable: área 1. Dependencias: ING-003, ING-009, ING-014. Aceptación inicial: composición/descomposición, offsets exactos, rechazo de offsets interiores, comprobación per-grafema frente a normalización global, límites de recursos y rehidratación segura; aceptación completa pendiente de corpus por idioma/escritura y política Unicode/runtime. No usa NFKC/NFKD ni altera fuente. Implementación: `src/reversible-unicode-normalization.ts`; pruebas: `tests/reversible-unicode-normalization.test.mjs` (16 casos focalizados).

### B. Adquisición lingüística y recursos — responsable 1 (coordinación 2/3)
- [~] **LNG-001 Catálogo de 30 idiomas y parser BCP 47 — SINTAXIS VALIDADA:** `src/language-catalog.ts` exporta `parseLanguageTag`, `resolveLanguageTag` y `listLanguageCatalog`; conserva la allowlist de 30 bases/variantes, sin fallback. Parser de extlangs/script/región/variants/extensions/private-use/grandfathered, orden y duplicados: CI #46511898787 SUCCESS; Área 1 675/675, Área 2 574/574, Área 3 1030/1030, integración 21/21; typecheck/build 1/2/3 aprobados. Snapshot de código `8c4e09c59c3ea377033f68e791d9bbfb0abd7027`. Este parser se limita a sintaxis; LNG-001B añade comprobación IANA/Prefix independiente. Preferred-Value sigue siendo informativo; detección y cobertura operativa permanecen parciales.
- [x] **LNG-001B Validación BCP 47 contra IANA Language Subtag Registry — VALIDADA TÉCNICAMENTE EN CI:** parser local e inmutable de snapshot con File-Date, SHA-256 UTF-8 exacto, límites, Unicode, campos repetidos/continuaciones y rangos reservados `qaa..qtz`, `Qaaa..Qabx`, `QM..QZ`, `XA..XZ`; membership language/extlang/script/region/variant/grandfathered/redundant; Prefix con Extended Filtering RFC 4647, variantes con Prefix opcional/múltiple y extlang con exactamente uno; mismatch Prefix es advertencia (SHOULD), no invalidez automática. Estados valid/partial/deprecated/invalid. Suite base de 19 grupos. CI final #46536733800 SUCCESS sobre `47b2f916034e98ea72d21e7eb63bfe27b05214ed`: typecheck/build 1/2/3, Área 1 850/850, Área 2 635/635, Área 3 1054/1054 e integración 21/21; fallos 0. No descarga ni autentica el snapshot por sí solo; extensiones/private-use semánticos fuera de alcance; no aplica Preferred-Value ni detecta idioma ni habilita variantes operativas. Fixtures sintéticos: auditoría exhaustiva del snapshot IANA oficial queda pendiente.
- [~] **LNG-002 Perfiles runtime versionados por idioma:** `src/language-runtime-profile.ts` crea 30 perfiles inmutables (versión 1.0.0) derivados del catálogo LNG-001; API `listLanguageRuntimeProfiles`/`resolveLanguageRuntimeProfile` exportada desde `src/index.ts`. Declara preservación de fuente y proyecciones NFC/NFD reversibles, bloques estructurales TXT/Markdown genéricos, segmentación lingüística pendiente, puntuación literal, transliteración no implementada, tipografía referencial y ausencia actual de recursos/licencias. Identifica requisitos pendientes CJK/Thai, mezcla de escritura y RTL. 16 pruebas nuevas definidas; CI pendiente. Estado PARCIAL: perfil declarativo, no motores lingüísticos activos.
- [ ] **LNG-003 Detección de idioma/variante/mezcla** con calibración, umbrales y abstención.
- [ ] **LNG-004 Segmentadores específicos** para espacios, chino, japonés, tailandés, escrituras RTL y textos mixtos.
- [ ] **LNG-005 Pruebas Unicode** para grafemas, combinantes, emojis, ligaduras, números, signos, bidi y offsets.
- [ ] **LNG-006 Registro de recursos** con fuente, versión, licencia, checksum, cobertura, mantenimiento y sustitución.
- [~] **LNG-007 Perfil de escritura y dirección por bloque:** conteo explícito de scripts Unicode (ISO 15924), letras no clasificadas, mezcla LTR/RTL, dirección no clasificable/parcial y primera dirección fuerte; idioma permanece `und` porque escritura no identifica idioma. Responsable: área 1. Dependencias: ING-003, ING-009, ING-014. Aceptación inicial: 13 scripts usados por el catálogo de 30 idiomas, texto mixto, neutral, procedencia y límites. Pendiente de corpus por idioma/variante y validación integrada. Implementación: `src/unicode-script-profile.ts`; exportación pública en `src/index.ts`; pruebas focalizadas: `tests/unicode-script-profile.test.mjs` (17 casos). Resultado: 17/17 en harness aislado Node 22.16.0 / ICU 77.1 / TypeScript 5.8.3; suite integrada y TS ^5.9.3 pendientes.
- [x] **LNG-008 Perfil integrado de escritura por documento canónico — VALIDADA:** perfila nodos terminales del CanonicalTextDocumentModel según readingOrder, ítems de listas una sola vez, offsets UTF-16 e identidad/revisión; agrega escritura/dirección y omisiones bajo presupuesto, sin inferir idiomas. Implementación/exportación: src/canonical-document-script-profile.ts; documento docs/CANONICAL_DOCUMENT_SCRIPT_PROFILE.md; 25/25 escenarios aprobados en CI #46497860157 (Área 1 611/611). Corpus gold, detector de idioma y cobertura de 30 idiomas siguen pendientes.
- [x] **LNG-009 Perfil de escrituras a nivel de libro canónico — VALIDADA:** agrega LNG-008 en orden editorial del CanonicalBookModel; acepta documents[] (EPUB/libros compuestos) y document (DOCX/PDF); valida IDs/revisiones/raíces/estados y mezcla de scripts; comparte presupuestos globales y registra omisiones/parcialidad. Idioma permanece und. Implementación/exportación: src/canonical-book-script-profile.ts; documentación docs/CANONICAL_BOOK_SCRIPT_PROFILE.md; 27/27 escenarios aprobados en CI #46497860157 (Área 1 611/611). No produce perfiles espaciales/página ni OCR; no valida detección lingüística.
- [~] **LNG-010 Perfil Unicode por página, referencia espacial y contenido auxiliar PDF:** perfila texto de página y referencias espaciales del cuerpo en una capa, y anotaciones/AcroForm en sidecars independientes. Los perfiles auxiliares conservan tipo, índice, página (0 para AcroForm sin widget), offsets UTF-16 locales y referencias geométricas del lector; nunca se mezclan con offsets/cuantificaciones del cuerpo. Contadores/cobertura auxiliares separados, límites específicos por bloque/referencia y presupuesto de texto compartido con páginas/referencias del cuerpo; omisiones tipadas. Valida identidad, árbol libro/documento, rangos, extractos, geometría y UTF-16. No realiza OCR, UBA completo ni detección de idioma. Responsable: área 1. Dependencias: LNG-007, LNG-009, ING-012 y adaptador PDF. Implementación: `src/canonical-pdf-script-profile.ts`; exportación pública en `src/index.ts`; documentación `docs/CANONICAL_PDF_SCRIPT_PROFILE.md`; 36 escenarios validados en CI #46467134816: Área 1 538/538, Área 2 495/495, Área 3 887/887 e integración 20/20.

### C. Inteligencia narrativa — responsable 2
- [ ] **NAR-001 Inventario funcional de extractores existentes:** inspeccionar código, exports, consumidores, dependencias, costes, pruebas, limitaciones y duplicaciones.
- [ ] **NAR-002 Registro de módulos/capacidades:** ID, versión, operación, entradas, salidas, idiomas, recursos, dependencias, coste, límites, caché, determinismo, cancelación y evidencia.
- [ ] **NAR-003 Menciones:** nombres, alias, descripciones, pronombres, nominales, implícitos, vocativos, entidades genéricas y candidatos.
- [ ] **NAR-004 Resolución de entidades:** identidad, alias, variantes, títulos, transliteraciones, nombres ambiguos y separación de homónimos.
- [ ] **NAR-005 Coreferencia:** pronominal, nominal, descriptiva, elíptica, entre escenas/capítulos y multilíngüe; candidatos y abstención.
- [ ] **NAR-006 Personajes y atributos:** identidad, apariencia, edad/tiempo, personalidad expresada, capacidades, objetivos, relaciones, estados y cambios.
- [ ] **NAR-007 Acciones y participantes:** agente, paciente, instrumento, beneficiario, lugar, tiempo, modalidad, negación y aspecto.
- [ ] **NAR-008 Eventos y escenas:** evento, subevento, límites, participantes, estado inicial/final, consecuencias y evidencia.
- [ ] **NAR-009 Diálogo y hablantes:** turnos, atribución de hablante, destinatario, discurso directo/indirecto, pensamiento, narrador y ambigüedad.
- [ ] **NAR-010 Relaciones:** familiares, sociales, afectivas, profesionales, antagonismo, alianza, jerarquía, dependencia y cambios temporales.
- [ ] **NAR-011 Tiempo:** fechas, duraciones, edades, secuencia, simultaneidad, flashback, anticipación, calendario, zonas y cronología incierta.
- [ ] **NAR-012 Lugares y geografía:** lugares, contención, trayectos, orientación, distancias explícitas y cambios de ubicación.
- [ ] **NAR-013 Objetos y posesiones:** identidad, atributos, ubicación, tenencia, transferencias, destrucción, pérdida y reaparición.
- [ ] **NAR-014 Estados y continuidad:** físico, emocional expresado, conocimiento, ubicación, posesión, identidad pública/oculta y cambios.
- [ ] **NAR-015 Conocimiento narrativo:** quién sabe/ignora/cree/sospecha qué y cuándo; fuente, secreto, revelación y contradicción de conocimiento.
- [ ] **NAR-016 Intenciones y motivaciones:** objetivos declarados, inferencias, obstáculos, decisiones y grado de evidencia; no atribuir estados internos sin soporte.
- [ ] **NAR-017 Promesas y preguntas:** misterios, pistas, anticipaciones, expectativas, compromisos, deudas, amenazas y resoluciones.
- [ ] **NAR-018 Causalidad:** causa/efecto, condición, propósito, consecuencia, coincidencia y causalidad solo hipotética.
- [ ] **NAR-019 Ideas y temas:** conceptos recurrentes, símbolos candidatos, motivos, paralelos y evolución semántica.
- [ ] **NAR-020 Contradicciones:** contradicción explícita, aparente, temporal, perspectiva, narrador no fiable y explicación alternativa.
- [ ] **NAR-021 Grafo unificado:** nodos, aristas, eventos, estados, intervalos, evidencia, versiones, candidatos, conflictos y decisiones humanas.
- [ ] **NAR-022 Equivalencia interlingüística:** IDs persistentes, alias y transliteración con evidencia; no fusionar por similitud.
- [ ] **NAR-023 Adaptador narrativo:** resultados consumibles por 3 sin imports cruzados.
- [ ] **NAR-024 Auditoría de extracción:** qué buscó cada módulo, cobertura, omisiones, abstenciones, fallos y causas.

### D. Orquestación y ejecución — coordinación 1/2/3; 2 lidera el registro narrativo
- [ ] **ORQ-001 Catálogo de operaciones** solicitado por usuario, permisos y prerrequisitos.
- [ ] **ORQ-002 Planificador DAG** con dependencias obligatorias/opcionales, detección de ciclos y planificación incremental.
- [ ] **ORQ-003 Ejecutor** con cola, concurrencia, prioridades, cancelación, timeout, retry seguro y recuperación.
- [ ] **ORQ-004 Presupuesto global** de tiempo, memoria, bytes, páginas, tokens, OCR, modelo, hallazgos y concurrencia.
- [ ] **ORQ-005 Caché** aislada por proyecto y clave por documento/revisión/perfil/versión/recursos/parámetros; invalidación descendente.
- [ ] **ORQ-006 Resultados parciales** con estados completed/partial/skipped/failed/cancelled y motivo estructurado.
- [ ] **ORQ-007 Procedencia y evidencia** preservadas a través de todos los adaptadores.
- [ ] **ORQ-008 Consolidación** sin borrar candidatos, conflictos, resultados especializados ni decisiones humanas.
- [ ] **ORQ-009 Informe de ejecución**: pedido, módulos ejecutados/no, dependencias, coste, cobertura, errores y razones.
- [ ] **ORQ-010 Observabilidad** logs estructurados, métricas, diagnósticos, reproducibilidad y redacción segura.
- [ ] **ORQ-011 Aislamiento y seguridad** por proyecto, archivos, modelos, recursos y permisos.
- [ ] **ORQ-012 Integración host** con anfitrión sin editarlo fuera de la carpeta autorizada; registrar propuestas externas.

### E. Análisis lingüístico y literario — responsable 3
- [ ] **LIT-001 Ortografía** por idioma/variante, nombres propios, préstamos y falsos positivos.
- [ ] **LIT-002 Puntuación y tipografía** por idioma/script.
- [ ] **LIT-003 Gramática y morfología:** concordancia, flexión, tiempos, casos, género, número, persona y partículas.
- [ ] **LIT-004 Sintaxis:** dependencias, orden, cláusulas, elipsis, ambigüedad y construcciones idiomáticas.
- [ ] **LIT-005 Léxico y semántica:** selección de palabras, colocaciones, homónimos, polisemia y contexto.
- [ ] **LIT-006 Redacción:** frases confusas, fragmentos, redundancia, repetición, muletillas, transiciones y claridad.
- [ ] **LIT-007 Estilo y voz:** tono, registro, cadencia, ritmo, longitud, densidad, consistencia y voz autoral.
- [ ] **LIT-008 Diálogo:** naturalidad, atribución, voces diferenciadas, puntuación y consistencia de personaje.
- [ ] **LIT-009 Estructura:** libro, partes, capítulos, escenas, arcos, progresión, tensión, clímax y resolución.
- [ ] **LIT-010 Continuidad:** personajes, atributos, objetos, lugares, estados, vestuario, tiempo y hechos.
- [ ] **LIT-011 Trama y causalidad:** objetivos, conflictos, obstáculos, decisiones, consecuencias y plausibilidad.
- [ ] **LIT-012 Cabos sueltos:** promesas, pistas, preguntas, subtramas, personajes/objetos introducidos; distinguir intencionalmente abierto.
- [ ] **LIT-013 Transiciones y ritmo:** saltos, escenas inconexas, exposición, repetición y distribución de información.
- [ ] **LIT-014 Omisiones narrativas:** información necesaria que parece faltar; diferenciar sospecha y prueba.
- [ ] **LIT-015 Informes priorizados:** gravedad, confianza, alcance, evidencia navegable, explicación y alternativas.
- [ ] **LIT-016 Sugerencias:** diagnóstico y propuesta separados; cambios aplicados solo con autorización.
- [ ] **LIT-017 Géneros y formas:** novela, cuento, ensayo, poesía, teatro, guion, no ficción y formatos híbridos; especificar métricas por género.
- [ ] **LIT-018 Adaptadores** para analizadores anfitriones reutilizables, sin duplicar.

### F. Escritura asistida — responsable 3
- [ ] **WRT-001 Ideación y exploración** a petición: premisas, temas, personajes y escenarios.
- [ ] **WRT-002 Planificación**: estructura, capítulos, escenas, arcos y cronología.
- [ ] **WRT-003 Redacción y continuación** en idioma/variante/registro elegidos, con contexto y límites explícitos.
- [ ] **WRT-004 Reescritura controlada** por objetivo (claridad, tono, ritmo, voz, concisión) y comparación antes/después.
- [ ] **WRT-005 Corrección explicada** con alternativas y evidencia.
- [ ] **WRT-006 Preservación de voz** y preferencias por proyecto.
- [ ] **WRT-007 Revisión de coherencia** contra canon y grafo, con advertencias de conflicto.
- [ ] **WRT-008 Flujo de aceptación**: propuesta, comparación, selección, aprobación y exportación separadas.
- [ ] **WRT-009 Escritura multilingüe** con evaluación específica para los 30 idiomas/variantes.
- [ ] **WRT-010 Artefactos derivados/versiones** y reversibilidad sin modificar fuente.

### G. Traducción literaria — responsable 3; entradas 1 y 2
- [ ] **TRD-001 Especificación del motor generativo**: opciones locales/instalables, memoria/CPU/GPU, latencia, cuantización, licencia, seguridad y calidad.
- [ ] **TRD-002 Adaptador de inferencia** intercambiable, versionado, sin servicio remoto obligatorio.
- [ ] **TRD-003 Solicitud de traducción**: libro, origen, destino/variante, estilo, política de nombres y autorización.
- [ ] **TRD-004 Contexto global**: personajes, relaciones, cronología, secretos, objetos, glosario, voz y hechos.
- [ ] **TRD-005 Traducción segmentada con contexto** y coordinación de coherencia a nivel de libro.
- [ ] **TRD-006 Glosario/memoria terminológica** por proyecto, idioma, variante, personaje y obra.
- [ ] **TRD-007 Alineación fuente-destino** por bloque, párrafo, oración y nota con trazabilidad.
- [ ] **TRD-008 Conservación literaria** de sentido, intención, voz, tono, ritmo, humor, metáforas y referencias.
- [ ] **TRD-009 Conservación editorial** de capítulos, orden, notas, tablas, imágenes, citas, encabezados y pies.
- [ ] **TRD-010 QA de traducción**: omisiones, adiciones, alucinaciones, segmentos no traducidos, sentido, nombres, terminología, formato y continuidad.
- [ ] **TRD-011 Revisión humana** y gestión de ambigüedades/alternativas.
- [ ] **TRD-012 Regeneración selectiva** sin invalidar decisiones aprobadas.
- [ ] **TRD-013 Exportación** de artefacto separado + informe de cobertura/decisiones/limitaciones.
- [ ] **TRD-014 Validación de 870 direcciones** individual; no extrapolar resultados.
- [ ] **TRD-015 Derechos y licencias** de modelos, corpus, diccionarios y datos de evaluación.

### H. Pruebas, seguridad y calidad transversal — responsabilidad compartida
- [ ] **QA-001 Fixtures de contratos** compartidos y versionados.
- [ ] **QA-002 Pruebas unitarias** de cada módulo y caso límite.
- [ ] **QA-003 Pruebas de integración** 1→2→3 y operación de extremo a extremo.
- [ ] **QA-004 Regresión** de resultados, offsets, estructura, grafos y traducciones.
- [ ] **QA-005 Corpus de evaluación** con derechos claros, datos representativos y particiones sin contaminación.
- [ ] **QA-006 Evaluación humana experta** lingüística, narrativa y bilingüe.
- [ ] **QA-007 Rendimiento** libros extensos, memoria, CPU/GPU, latencia y degradación.
- [ ] **QA-008 Robustez** archivos corruptos, OCR malo, texto adversarial, ambigüedad y límites.
- [ ] **QA-009 Seguridad** aislamiento, path traversal, ZIP bomb, prompt injection en documentos, fuga entre proyectos y datos sensibles.
- [ ] **QA-010 Matrices de cobertura** formatos, idiomas, variantes, operaciones, modelos y direcciones.
- [ ] **QA-011 Informe de confianza** calibración, abstención, falsos positivos/negativos y limitaciones.
- [ ] **QA-012 Reproducibilidad** versiones, seeds cuando aplique, hashes, recursos y configuración.

## 5. Dependencias y orden obligatorio
1. **A — Inventario real:** auditoría de código anfitrión y paquetes 1/2/3; no duplicación.
2. **B — Contratos y evidencia:** cerrar modelo canónico, tipos, offsets, estados, adaptadores y versionado.
3. **C — Adquisición fiable:** formatos, OCR, estructura, Unicode, cobertura.
4. **D — Perfiles lingüísticos:** perfiles, recursos, segmentación y pruebas por idioma.
5. **E — Extracción narrativa:** adquisición validada → menciones/referencias → entidades/eventos/relaciones/estados/tiempo → grafo.
6. **F — Orquestación:** registro, DAG, caché, presupuestos, cancelación, resultados parciales e informe.
7. **G — Operaciones literarias:** análisis, continuidad, escritura y traducción bajo solicitud.
8. **H — Motor generativo:** evaluación de opciones y selección documentada antes de producción.
9. **I — Validación total:** 30 idiomas, 870 pares, formatos, libros completos y pruebas humanas.
10. **J — Integración y entrega:** aceptación de extremo a extremo, documentación operativa y límites conocidos.

## 6. Registro de decisiones aún abiertas (no inventar una respuesta)
- **DEC-001 Motor generativo:** candidatos locales/instalables, requisitos de hardware, modelos, licencias, calidad y tamaño. Responsable 3; consultar restricciones del anfitrión. Estado PENDIENTE.
- **DEC-002 Formatos adicionales:** priorización más allá de TXT/MD/EPUB/PDF/DOCX. Responsable 1. PENDIENTE.
- **DEC-003 Política OCR:** motores, idiomas, recursos y hardware; responsable 1. PENDIENTE.
- **DEC-004 Recursos lingüísticos:** diccionarios, analizadores, corpus y licencias por idioma; responsables 1/2/3 según uso. PENDIENTE.
- **DEC-005 Contrato común v2:** cambios multilingües/alineación; acuerdo tripartito requerido. El contrato v1.0.0 permanece vigente hasta aprobación. PENDIENTE.
- **DEC-006 Umbrales de confianza y métricas:** definir por tarea/idioma/género con evaluación; no usar umbral universal. PENDIENTE.
- **DEC-007 Runtime de modelos:** consumo de recursos, disponibilidad offline, instalación y actualización; PENDIENTE.
- **DEC-008 Exportaciones editoriales:** formatos de salida y preservación de maquetación por formato; responsable 1/3. PENDIENTE.

## 7. Condición para decir «el diseño está completo»
Cada requisito de este inventario debe tener: ID; área propietaria; submódulos; entradas/salidas; estrategia de obtención/algoritmo o alternativa investigable; dependencias; errores/ambigüedades; presupuesto; evidencia/procedencia; pruebas/fixtures; criterio de aceptación; estado; referencia a implementación. Toda incertidumbre debe figurar como decisión abierta con responsable y método de resolución. El diseño solo se considera cerrado cuando no haya capacidades huérfanas ni requisitos sin destino. Este inventario será ampliado al descubrir módulos existentes o requisitos adicionales; no se congela artificialmente.

## 8. Ubicación y mantenimiento
Este documento debe mantenerse idéntico en:
- `1/docs/INVENTARIO_MAESTRO_CAPACIDADES.md`
- `2/docs/INVENTARIO_MAESTRO_CAPACIDADES.md`
- `3/docs/INVENTARIO_MAESTRO_CAPACIDADES.md`

Las especificaciones propietarias y los registros de avance viven en el área dueña. Cualquier cambio transversal debe sincronizarse en las tres copias en el mismo ciclo de trabajo, sin tocar `CONTRATO_INTEGRACION.md` unilateralmente.


### LNG-003A — preclasificación de evidencia lingüística por bloque

- Responsable: Área 1. Dependencias: LNG-001, LNG-002 y LNG-007.
- Implementación: src/language-evidence-candidates.ts; API pública collectLanguageEvidenceCandidates.
- Estado: VALIDADA como preclasificación de evidencia, CI #46361396493; Área 1 477/477.
- Entrega: compatibilidad de escritura, marcadores léxicos curados, spans literales, offsets UTF-16 absolutos, presupuestos y estados partial/rejected.
- Criterio de seguridad: no asigna idioma, variante, score ni confianza; mantiene und. Escrituras compartidas conservan candidatos simultáneos.
- No cubre: detector calibrado, mezcla por segmento, citas, nombres, variantes regionales, morfología ni segmentación CJK/Thai. Para eso se requiere LNG-003B con corpus y evaluación.


### LNG-004B — orquestación por documento canónico (Área 1)

Se implementa la capa `segmentCanonicalDocumentLanguage` que compone LNG-004A sobre el modelo canónico. Valida el árbol documental, recorre nodos terminales en `readingOrder`, expande listas en ítems y excluye separadores de la asignación de locale. Conserva procedencia y offsets UTF-16 absolutos, cobertura, presupuestos y omisiones.

Los locales y franjas mixed se declaran por el llamador. Las franjas cubren por completo cada bloque terminal; no cruzan nodos ni separadores y respetan fronteras de grafema.

**Estado:** VALIDADA por CI #46474538852; Área 1 560/560, typecheck/build de las tres áreas e integración 20/20 aprobados. No implica detección de idioma, corpus gold ni promoción de LANG-03 o de las 30 fichas/870 pares. Esta actualización se registra en la copia propietaria de Área 1; la sincronización con las copias de las áreas 2/3 queda pendiente de coordinación y no se realiza unilateralmente.


### LNG-003E — evidencia lingüística candidata por oración (Área 1)

- Responsable: Área 1. Dependencias: LNG-001, LNG-003A y segmentación nativa LNG-004A.
- Implementación: `src/language-evidence-sentence-segmentation.ts`; API pública `collectLanguageEvidenceBySentence`.
- Entrega: segmentación de un bloque en oraciones; evidencias candidatas por oración; perfiles de escritura/dirección, spans literales y offsets UTF-16 absolutos; presupuestos agregados y omisiones tipadas.
- Seguridad: conserva `und`; nunca convierte candidatos en idioma, variante, score o confianza; escrituras compartidas no se colapsan.
- Runtime: solicita locale `und`; si ICU/CLDR resuelve al locale predeterminado del dispositivo, declara estado parcial y expone la resolución efectiva.
- Pruebas: 11 escenarios añadidos en `tests/language-evidence-sentence-segmentation.test.mjs`.
- Estado al registrar: IMPLEMENTADA_SIN_VALIDAR; typecheck/build/suite/CI del snapshot actual pendientes.
- No cubre: identificación de cambios de idioma dentro de una oración, variantes, citas, entidades, morfología, detector calibrado ni corpus gold. No promueve LANG-02, LANG-03 ni la validación de idiomas/pares.



#### LNG-003E — cierre de validación

**Estado:** VALIDADA como capacidad técnica de Área 1 en CI integrada #46479959504: typecheck/build 1/2/3 aprobados; Área 1 571/571, Área 2 502/502, Área 3 941/941 e integración real 20/20. Los 11 escenarios propios pasaron.

El alcance validado es la recolección de evidencia candidata por oración, preservación literal/UTF-16, perfiles de escritura/dirección, límites agregados, omisiones y salida parcial cuando el locale del runtime sustituye `und`. El idioma permanece indeterminado. No valida LANG-02/03 ni promueve idiomas/pares; falta corpus gold y evaluación humana.



## Auditoría de reutilización de lectores anfitriones — 2026-11-30 (Área 1)

La inspección de contratos, rutas y límites está registrada en docs/AUDITORIA_REUTILIZACION_LECTORES_ANFITRION.md. La decisión es reutilizar los lectores existentes de TXT/Markdown, EPUB, DOCX, PDF y el contenedor ZIP, y adaptar sus resultados con los modelos canónicos de Área 1. No se justifica reemplazar ni duplicar los parsers actuales.

El área dispone de adaptadores canónicos EPUB/DOCX/PDF. EPUB tiene 35 escenarios y DOCX amplía su suite a 42 casos con ING-027; el puente lector pasa a 18 escenarios. La CI integrada #46494697008 validó el snapshot anterior con Área 1 596/596; la extensión DOCX 1.2.0 aún espera la CI de su propio snapshot. El contrato de OCR local tiene 36 escenarios y valida evidencia recibida, pero no realiza reconocimiento ni rasterización. Estas pruebas certifican adaptadores/contratos, no la ejecución real de los lectores anfitriones.

**Brechas de adquisición:** recorrido lector→adaptador canónico sin prueba extremo a extremo; el adaptador EPUB conserva TOC/nav como sidecar, pero el lector aún no emite `source.navigation`; el adaptador DOCX consume y valida un sidecar `source.auxiliaryStories` (ING-027), pero el lector anfitrión todavía solo informa banderas de omisión y no entrega historias reales; PDF sin capa digital requiere OCR inexistente; lectura host de archivos acumula bytes antes de parsear. La CI de cada adaptador valida el consumidor y fixtures serializables, no una extracción real desde los lectores.

Esta anotación pertenece a la copia del inventario en 1/. La sincronización con las copias compartidas de 2/ y 3/ requiere coordinación y no se realiza unilateralmente.


## ING-024 — puente de conformidad lector→adaptador canónico (Área 1)

- **Módulo:** src/host-reader-canonical-bridge.ts; exportado en src/index.ts.
- **Operaciones:** salida serializable TXT/Markdown, EPUB, DOCX y PDF digital hacia adaptadores canónicos.
- **Preservación:** texto literal, identidad/revisión, offsets UTF-16 sobre texto lineal, rutas/IDs de origen, spine, estilos, referencias por párrafo, páginas/geometría, sidecars auxiliares, enlaces y outline según el formato.
- **Mapa byte↔UTF-16:** solo para la representación UTF-8 derivada; no afirma equivalencia con bytes originales o markup del contenedor.
- **Cobertura de pruebas:** 12 fixtures JSON round-trip con casos positivos/negativos; CI #46488761943 aprobó 583/583 pruebas de Área 1, 524/524 de Área 2, 941/941 de Área 3 e integración 21/21.
- **Límite:** no ejecuta parsers anfitriones ni demuestra conexión a HostEngineApi/LiteraryEngine; no implementa OCR, navegación adicional EPUB ni extracción de historias DOCX. Mantener estas capacidades separadas y pendientes.


**Cierre ING-024:** VALIDADA como puente de contrato en CI integrada #46488761943, commit 502cb77c138f8a42246602ba15395ffbdc0eed93. El typecheck/build de las tres áreas y todas las suites pasaron. No promueve OCR, extracción auxiliar DOCX, lectura streaming integral ni ejecución de parsers anfitriones.


## ING-025 — libro canónico TXT/Markdown

El puente host-reader-canonical-bridge ahora compone libro canónico también para TXT/Markdown mediante buildCanonicalTextBookFromHostReaderOutput. La salida contiene un único documento hoja en orden 0 y no infiere capítulos/partes de encabezados. Acepta título explícito o conserva el nombre base del archivo. Versión del puente 1.1.0. Tres pruebas añadidas. VALIDADA en CI #46490952583: Área 1 586/586, Área 2 534/534, Área 3 943/943 e integración 21/21.


**Cierre ING-025:** VALIDADA en CI integrada #46490952583. TXT/Markdown dispone de documento y libro canónicos con una sola hoja documental y orden 0. No se infieren capítulos ni se confunden bytes originales con el mapa del texto UTF-8 derivado.


## ING-026 — navegación EPUB normalizada (Área 1)

- **Estado:** VALIDADA por CI integrada #46494697008, snapshot `b23a619d4c0ee359e3ef7e77e6162ea1d324388f` (SUCCESS).
- **Implementación:** `src/canonical-epub-adapter.ts`; tipos públicos exportados desde `src/index.ts`; contrato opcional `source.navigation`.
- **Listas conservadas:** TOC, page-list y landmarks; IDs estables, orden hermano, relaciones padre-hijo, títulos y href fuente.
- **Destinos:** recurso lineal verificado contra `archivePath + spineIndex`, recurso no lineal, no resuelto o URI externo restringido a http/https/mailto. No se abre ni solicita ningún destino externo.
- **Integridad:** 100.000 entradas máximo, profundidad 128, IDs únicos, padres del mismo tipo, órdenes únicos por grupo hermano, sin ciclos/huérfanos, locators ZIP relativos normalizados, href de recurso relativo y propagación de estado parcial.
- **No inferencia:** los niveles/etiquetas del TOC no crean automáticamente capítulos, partes ni volúmenes.
- **Pruebas:** adaptador EPUB 35/35 (9 escenarios añadidos); puente de lector 16/16 (1 escenario añadido); suite total Área 1 596/596.
- **CI integrada:** type-check/build 1/2/3 aprobados; Área 1 596/596, Área 2 539/539, Área 3 958/958 e integración real 21/21.
- **Límite:** el lector anfitrión no emite todavía `source.navigation`. La propuesta de productor está en `docs/PROPUESTA_NAVEGACION_EPUB.md`. No se alteró el parser propietario ni se importó código desde otras áreas.

Este inventario es la copia propietaria de Área 1; las copias rectoras de 2/3 no se sincronizan unilateralmente.


## ING-027 — sidecar de contenido auxiliar DOCX (Área 1)

- **Estado de Área 1:** VALIDADA por CI integrada #46497860157 para el consumidor, sidecar y contratos con fixtures.
- **Entrada:** `source.auxiliaryStories` opcional, sidecar 1.0.0, con footnotes, endnotes, headers, footers y comments.
- **Resultado:** adaptador DOCX 1.2.0, con `auxiliaryContent` separado del cuerpo y `auxiliaryCoverage` por categoría. Si la propiedad no existe, continúa la salida 1.1.0.
- **Evidencia preservada:** IDs y orden, rutas de partes, relación OPC, texto/bloques/estilos, offsets UTF-16 locales al XML auxiliar, anclas a cuerpo o sección, variantes e herencia.
- **Validación:** roles de separadores de nota, celdas/tablas, rangos de comentarios entre párrafos, estados extraído/parcial/ausente/omitido/no informado, coherencia con booleanos heredados, límites y rechazos adversos.
- **Pruebas:** adaptador DOCX 42/42; puente lector 18/18; CI integrada: Área 1 611/611, Área 2 546/546, Área 3 989/989 e integración 21/21; type-check/build 1/2/3 aprobados.
- **Límite:** no reabre DOCX/ZIP/OOXML. El lector anfitrión todavía no emite el sidecar; su extracción real es una dependencia del propietario del lector, y no se modifica desde Área 1.


**Cierre ING-027:** VALIDADA por CI [#46497860157](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497860157), snapshot \`a0b599141c5cabd15c2db1b3c17ce29f6009280c\`, SUCCESS. Valida el consumidor y el contrato con fixtures serializables. El lector anfitrión todavía no emite \`source.auxiliaryStories\`; la extracción real sigue pendiente de su propietario.


### LNG-003F — evidencia candidata de variantes regionales (Área 1)

- **Implementación:** `src/language-variant-evidence.ts`; API pública `collectLanguageVariantEvidenceCandidates`.
- **Alcance inicial:** marcadores ortográficos/lexicales curados para en-US/en-GB, pt-BR/pt-PT y es-ES/es-MX.
- **Entrega:** spans literales UTF-16, contadores, presupuestos, parcialidad, ambigüedad de tags de la misma lengua y listado explícito de variantes no evaluadas.
- **Seguridad:** idioma siempre `und`; no decide variante ni produce score/confianza. Un marcador puede provenir de cita, diálogo, ejemplo o contenido sobre otra región.
- **Estado:** **VALIDADA como recolector de evidencia candidata** por CI #46514401499 (snapshot `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`): typecheck/build 1/2/3, Área 1 687/687 (incluye 12/12 LNG-003F), Área 2 587/587, Área 3 1030/1030 e integración 21/21. No es detector ni asignador. Gold revisado por variante, tags restantes y métricas representativas siguen pendientes.


### LNG-003G — evaluación de evidencia regional con corpus gold (Área 1)

- **Implementación:** `src/language-corpus-evaluation.ts`; la API existente `evaluateLanguageCorpusPartition` incorpora `variantAnalysis` y acepta un presupuesto regional agregado.
- **Entrada:** manifiestos previamente validados y texto canónico cuyo UTF-16, UTF-8 y SHA-256 coinciden. Se mantiene el aislamiento por partición.
- **Métricas:** recuperación de candidatos por variante gold, misses solo en scans completos, parcialidad, omisiones, candidatos extra del mismo idioma, ambigüedad y consumo de tokens.
- **Límites:** seis tags; no cubre el resto del catálogo. No asigna idioma/variante ni confianza, no entrena marcadores y no mide exactitud de clasificación. Sin gold devuelve `not-evaluated` y recall `null`.
- **Estado de implementación:** IMPLEMENTADA_SIN_VALIDAR hasta typecheck/build/tests/CI del snapshot exacto. La validez lingüística requiere corpus autorizado y adjudicación humana; esta implementación solo aporta el arnés de métricas.


## Validación integrada LNG-003G — CI #46516144262

- **Commit validado:** `8288e839283a0f8834b3a77f3d92ba1999365e71`.
- **Workflow:** [Cross-area contract integration #46516144262](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46516144262), resultado **SUCCESS**.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **695/695**; Área 2 **587/587**; Área 3 **1033/1033**; integración real **21/21**; fallos **0**.
- **Cobertura nueva:** los ocho escenarios agregados en `tests/language-corpus-evaluation.test.mjs` quedaron incluidos en la suite de Área 1: recuperación positiva, candidato adicional, ambigüedad, gold fuera de cobertura, ausencia de gold, presupuesto agotado, rechazo de límites y determinismo/privacidad.
- **Cierre técnico:** LNG-003G queda **VALIDADA por CI** para evaluar recuperación de evidencia candidata frente a gold regional, con los límites y seis tags documentados. No es detector ni asignador de variantes, no calibra confianza y no acredita calidad lingüística real.
- **Pendiente lingüístico:** corpus autorizado, gold regional adjudicado, revisión humana y evaluación estratificada. No se promueve ningún idioma de los 30 ni ninguna de las 870 direcciones de traducción.


### LNG-003G — prueba de gold mixto (regresión)

Se añadió una regresión para un registro multilingüe con gold `en-GB` + `es-AR`: `en-GB` está cubierto y `es-AR` queda fuera de los seis tags del recolector. El caso confirma estado partial, recuperación gold `en-GB`, cero misses para `es-AR` no evaluado y candidato adicional `en-US` separado. `pt-PT` sí está cubierto.


**Límite del manifiesto:** `goldVariantTags` permite como máximo una etiqueta por idioma base en un registro. La prueba mixta utiliza bases distintas (`en` y `es`), no dos locales de inglés en la misma fila.


### ING-003 — ampliación UTF-32LE/BE en TXT/Markdown (2026-11-30)

Se implementa soporte UTF-32LE/BE en lectura binaria completa, mapa byte↔UTF-16 y streaming por chunks. Los BOM de cuatro bytes se reconocen antes que el prefijo compartido UTF-16LE; sin BOM solo se acepta mediante codificación declarada. Se rechazan scalars sustitutos, fuera de rango y grupos truncados. El cursor streaming sube a 1.1.0 y valida alineación de offsets UTF-32. La capacidad ING-003 continúa parcial: esta entrega amplía el lector TXT/Markdown, no implementa todas las codificaciones heredadas ni valida extracción de formatos contenedores.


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


## Validación técnica ING-002A — CI #46525379322

- **Commit funcional validado:** `30bd9570ce6f4c6b0291bdc81ec5603ff6c3db90`.
- **Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46525379322 — SUCCESS.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 813/813; Área 2 604/604; Área 3 1036/1036; integración real 21/21. Fallos: 0.
- **Cierre:** ING-002A VALIDADA TÉCNICAMENTE para prevalidación superficial de firma/MIME/extensión, contradicciones, truncamiento relevante, nombres/entrada y límites.
- **Alcance que sigue parcial:** ING-002 general no se declara completa. Cifrado, ZIP bombs, traversal interno, CRC, relaciones de expansión, XML/OOXML, estructura PDF y extracción segura permanecen delegados al parser/lector propietario.


- [x] **LNG-001C Metadatos y referencias IANA — VALIDADA TÉCNICAMENTE EN CI tras corrección RFC 4647 §2.2:** API de segunda fase para Added/Changed/Deprecated, Scope, Macrolanguage, Suppress-Script, Preferred-Value, Prefix y reglas de Description; resolución de referencias adelantadas sobre índices completos; tolerancia a campos futuros; suite propia ampliada a 11 grupos; Extended Language Range admite subtags singleton conforme a RFC 4647 §2.2. CI #46538259738 SUCCESS sobre `e58ae9a9e28b129ad13c8494921b6d0f4f670aca`: typecheck/build 1/2/3, Área 1 851/851, Área 2 638/638, Área 3 1058/1058, integración 21/21, cero fallos. CI #46536089437 SUCCESS sobre `a256a3e864218b87b1ddfc848c5ecff25dda5a8f`: typecheck/build 1/2/3, Área 1 842/842, Área 2 635/635, Área 3 1054/1054, integración 21/21, cero fallos. Fixtures sintéticos: no equivale a validación exhaustiva o autenticación del snapshot oficial; queda pendiente ingestión verificable del registro completo.


- [x] **LNG-001D Verificación de snapshot IANA contra ancla externa — VALIDADA TÉCNICAMENTE EN CI:** `verifyIanaLanguageSubtagRegistrySnapshot` compara URL oficial, File-Date, SHA-256 UTF-8 exacto y recordCount con un ancla externa protegida por el host; encadena parser LNG-001B y metadata LNG-001C; devuelve matched/mismatch/rejected y solo expone la instancia cuando hay match. No hace red ni autentica por sí sola el ancla. 8 grupos nuevos. CI #46536733800 SUCCESS sobre `47b2f916034e98ea72d21e7eb63bfe27b05214ed`: typecheck/build 1/2/3; Área 1 850/850, Área 2 635/635, Área 3 1054/1054; integración 21/21; fallos 0. Sigue pendiente fijar un manifest real autenticado y auditar el snapshot oficial completo.


- [x] **LNG-001E CLI local de auditoría IANA — VALIDADA TÉCNICAMENTE EN CI:** `npm run audit:iana` recibe snapshot UTF-8 estricto y ancla JSON externa, genera informe JSON y códigos de salida; no red, sin dependencias externas y no sobrescribe entradas. Cinco grupos de pruebas Node built-in. CI #46539262907 SUCCESS sobre `7c475508dda4f40d777de2785d6b0953f3f69116`: typecheck/build 1/2/3, Área 1 856/856, Área 2 638/638, Área 3 1061/1061, integración 21/21; cero fallos. No autentica firmas ni adquiere el snapshot: el host autentica el ancla. Auditoría con snapshot oficial completo y manifiesto autenticado pendiente.


- [x] **LNG-001F Fixture IANA completo y auditoría offline — VALIDADA TÉCNICAMENTE EN CI #46542746088:** snapshot fechado 2026-11-18, pin SHA-256 y CLI integrado; 9.298 registros auditados, siete categorías, cinco scopes, cero errores y 27 advertencias tipificadas (23 deprecated sin reemplazo y cuatro designaciones regionales privadas). Área 1 861/861, Área 2 656/656, Área 3 1075/1075, integración 21/21; typecheck/build aprobados. El pin es de conformidad del fixture, no ancla autenticada de producción. No promueve detección lingüística ni soporte operativo de los 30 idiomas.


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


## Prioridad P0 — LNG-011: adquisición de datos para los 30 idiomas

- [ ] **LNG-011 — Adquisición verificable de datos lingüísticos para los 30 idiomas (P0, bloqueante):** responsable principal área 1. 0/30 paquetes completos acreditados al 2026-12-01. Subtareas: LNG-011A inventario de fuentes/licencias/brechas; LNG-011B adquisición local, normalización no destructiva, hashes y empaquetado; LNG-011C corpus reales/gold, derechos/privacidad y particiones sin fuga; LNG-011D auditoría de todos los paquetes y cierre G-DATA-30. Cada idioma debe incluir datos ortográficos/Unicode, segmentación, léxico, morfología, sintaxis, puntuación/tipografía, variantes, transliteración y corpus/gold según la matriz. Aceptación: 30/30 paquetes versionados, autorizados, íntegros, locales/offline, cobertura documentada y CI reproducible. No contar catálogo BCP 47, perfiles metadata-only, `Intl.Segmenter`, marcadores léxicos pequeños ni fixtures sintéticos como datos adquiridos. **Bloquea LNG-012 y cualquier nueva prioridad de interpretación hasta G-DATA-30.** Especificación: `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`.

**Estado de la capacidad al 2026-12-01:** 0/30 paquetes completos acreditados. Los identificadores y los perfiles LNG-002 son metadata-only. El corpus manifest no contiene corpora reales; las pruebas existentes usan fixtures sintéticos. La interpretación lingüística de todos los idiomas queda pospuesta hasta el cierre formal de G-DATA-30. Fuente única de criterios y lista: `docs/PRIORIDAD_MAESTRA_DATOS_30_IDIOMAS.md`.


### LNG-011A — primer reconocimiento de fuentes

Se confirma que la release UD 2.19 enumera treebanks para los 30 idiomas del objetivo; ver el inventario de repositorios concretos y variantes en `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md`. **Esto no es 30/30 adquisición**: los repositorios, licencias, textos de origen, tamaños, géneros y splits todavía deben verificarse; hay treebanks no comerciales y restricciones de texto subyacente. CLDR 49, OMW, OPUS-100 y Common Voice se registran como candidatos parciales, no como recursos ya incorporados.

**Progreso:** LNG-011A parcialmente completada; LNG-011A.2 (revisión por recurso/licencia) pendiente; LNG-011B/D no iniciadas. Paquetes completos 0/30, recursos con derechos de uso aprobados 0 acreditados, corpus gold reales no incorporados. G-DATA-30 bloquea la fase LNG-012.


### LNG-011A.2 — auditoría documental de licencias y procedencia

Se creó `docs/AUDITORIA_LICENCIAS_UD_30_IDIOMAS.md`: README/LICENSE y hashes metadata por candidatos UD 2.19, variante, género, volumen conocido y limitaciones. La cobertura de catálogo candidata es 30/30, pero 0/30 paquetes están completos, 0 recursos tienen aprobación final de derechos y 0 archivos de corpus se han descargado. El treebank license no acredita los derechos del texto original. Próximo paso obligatorio LNG-011A.3: resolver regla de data propia/terceros y derechos por fuente, antes de adquisición LNG-011B.
