# Auditoría de reutilización de lectores del anfitrión

**Fecha:** 2026-11-30  
**Rama auditada:** main  
**Snapshot de referencia:** 864b84ff0aa1edcb0ab3318426c91dc180b728e2  
**Propietaria del informe:** Área 1 — ingesta  
**Regla de alcance:** lectura del código ajeno solo para auditoría; todas las modificaciones de esta entrega permanecen en 1/.

## 1. Resultado ejecutivo

La lectura del repositorio confirma que el anfitrión ya dispone de rutas funcionales separadas para TXT/Markdown, EPUB, DOCX y PDF digital. También tiene un lector ZIP propio reutilizado por EPUB y DOCX. La decisión correcta no es crear lectores paralelos en Área 1: se deben conservar esos lectores como productores de texto y metadatos, y usar los adaptadores canónicos de 1/ para validar la procedencia, la estructura y los offsets antes de agregar perfiles o segmentación lingüística.

La auditoría identifica, sin embargo, una brecha de integración: existe un despachador de archivos exportado por el paquete anfitrión, pero no se encontró una llamada desde HostEngineApi ni LiteraryEngine. Los adaptadores canónicos de 1/ tienen pruebas amplias con fixtures de las formas de entrada, pero la CI de las tres áreas no demuestra por sí sola un recorrido real que conecte el lector de cada formato con el modelo canónico. La siguiente tarea se registra como ING-024.

**Decisiones:**

- **Reutilizar:** decodificador TXT/Markdown, lector de bytes, lectores EPUB/DOCX/PDF y contenedor ZIP existentes.
- **Adaptar:** usar canonical-epub-adapter, canonical-docx-adapter y canonical-pdf-adapter como validadores y constructores de modelos canónicos de 1/.
- **No reemplazar:** ningún lector actual, porque la auditoría no encontró una causa probada que justifique reescribirlos.
- **No duplicar:** parsing ZIP, OOXML, XHTML o PDF dentro de 1/.
- **Mantener pendiente:** OCR real/local, extracción de auxiliares DOCX, navegación EPUB estructurada, layout PDF completo y lectura integral incremental.

Esta es una auditoría de arquitectura, contratos públicos, rutas principales, límites, fallos y superficie de pruebas. No es una certificación de seguridad línea por línea de todos los parsers ni una prueba de fidelidad con una colección representativa de libros reales.

## 2. Flujo encontrado en el anfitrión

| Etapa | Módulo anfitrión | Responsabilidad observada |
|---|---|---|
| Entrada binaria | narrative-book-ingestion.ts | Valida/lee bytes de archivos, con límite de 20.000.000 bytes. Si existe stream(), consume fragmentos, pero los acumula y recompone un Uint8Array completo antes de decodificar o parsear. |
| TXT/Markdown | narrative-book-ingestion.ts | Detecta extensión, MIME y charset; admite UTF-8, UTF-16LE/BE por BOM y Windows-1252 declarado; decodificación fatal y rechazos explícitos. |
| Despachador | narrative-book-file-ingestion.ts | Selecciona EPUB, DOCX, PDF o texto por extensión, obtiene el texto del lector correspondiente y lo entrega a ingestNarrativeBookText. |
| EPUB | narrative-epub-ingestion.ts | Abre ZIP, valida mimetype/container/OPF/manifest/spine, recorre el spine lineal y devuelve texto por capítulo, referencias XHTML y saltos de página. |
| DOCX | narrative-docx-ingestion.ts | Abre ZIP/OPC, identifica el documento principal, lee estilos y WordprocessingML, reconstruye párrafos/tablas y declara historias auxiliares omitidas. |
| PDF | narrative-pdf-ingestion.ts | Analiza el PDF digital, páginas, fuentes, operadores, referencias espaciales, formularios/anotaciones, navegación y outline; puede devolver lectura parcial o rechazar un PDF sin capa de texto. |
| ZIP | narrative-zip-container.ts | Contenedor ZIP propio, compartido por EPUB y DOCX; valida estructura, rutas, límites, descompresión y CRC-32. |

El despachador preserva, fuera del texto lineal, referencias de origen, saltos de página, contenido auxiliar PDF, enlaces y outline. Las referencias y saltos reciben el desplazamiento base indicado por el llamador. El texto principal sí pasa al ingestor narrativo común. Los auxiliares PDF no se mezclan en el manuscrito lineal.

En los módulos inspeccionados, el paquete anfitrión no contiene una dependencia runtime dedicada a parsear EPUB/DOCX/PDF: implementa esos lectores en TypeScript/JavaScript y usa APIs estándar como TextDecoder, ReadableStream y DecompressionStream. No se propone incorporar una biblioteca externa.

La función ingestNarrativeBookFile está exportada por el barrel del paquete anfitrión. No se observó una llamada a ella desde host-api.ts ni engine.ts en el snapshot auditado. Por tanto, su existencia no demuestra que la interfaz de producto ya tenga conectada la importación de archivos.

## 3. Matriz por formato y decisión de reutilización

| Formato | Capacidad del anfitrión verificada en el código | Adaptación disponible en 1/ | Decisión y brecha pendiente |
|---|---|---|---|
| TXT | Lectura con UTF-8 estricto, BOM UTF-8/UTF-16LE/BE y Windows-1252 declarado; comprueba extensión/MIME, vacío, bytes inválidos y NUL. El límite comprimido/de entrada es 20 MB. | text-document-reader.ts, structural-segmenter.ts, canonical-document-model.ts y auditorías de offsets/integridad. | Reutilizar decodificación del anfitrión como fuente; no repetirla. La segmentación Markdown de 1/ es conservadora y no es un parser CommonMark completo. La lectura host acumula los bytes antes de producir el texto; no es streaming extremo a extremo. |
| Markdown | Se decodifica como texto UTF-8/UTF-16 o Windows-1252 explícito y se entrega al ingestor común. El módulo host no expone un árbol Markdown rico en el contrato de salida. | structural-segmenter.ts y canonical-document-model.ts reconstruyen bloques, listas, citas, tablas y fences conservadoramente. | Adaptar el texto literal, no asumir front matter, HTML, footnotes o semántica completa de CommonMark. Añadir fixtures para las construcciones faltantes antes de ampliar el parser. |
| EPUB | Valida mimetype inicial sin compresión, container.xml, rootfile OPF, manifest, spine, rutas internas y recursos lineales. Conserva capítulos, referencias de archivo/spine/XHTML y pagebreaks. Cuenta elementos no lineales omitidos. | canonical-epub-adapter.ts crea documentos canónicos por capítulo/spine, conserva referencias y pagebreaks y marca partial si faltan recursos no lineales. | Reutilizar lector y ZIP. La salida pública inspeccionada no expone un árbol de navegación/TOC normalizado ni payloads de imágenes, CSS o fuentes. Los recursos no lineales se omiten y deben permanecer visibles en el estado parcial. |
| DOCX | Lee el documento principal WordprocessingML, estilos, títulos candidatos, párrafos, tabuladores, tablas, relaciones internas y saltos explícitos. Expone cinco indicadores de omisión: footnotes, endnotes, headers, footers y comments. | canonical-docx-adapter.ts valida párrafos/referencias OOXML, rangos, pagebreaks y candidatos de encabezado. Esquema 1.1.0: auxiliaryCoverage diferencia omitted de not-reported. | Reutilizar lector y adaptar los indicadores sin interpretar not-reported como ausencia. La extracción efectiva del contenido de notas, encabezados, pies y comentarios sigue pendiente del lector anfitrión; el adaptador no inventa ese texto. Los candidatos de estilo no crean capítulos canónicos automáticamente. |
| PDF digital | Lector propio por páginas; decodificación de fuentes y ToUnicode, object streams/Flate, XObjects, texto con coordenadas, sidecars de anotaciones/AcroForm, navegación y outline. Los streams no soportados generan advertencias/partial; los PDF cifrados se rechazan. | canonical-pdf-adapter.ts valida páginas, referencias espaciales, auxiliares con offsets locales, navegación y outline como candidatos. | Reutilizar el lector digital y mantener auxiliares fuera del cuerpo. La ordenación RTL, la rotación y la estimación de columnas son aproximadas; no equivalen a un algoritmo bidi ni a reconstrucción editorial completa. Un PDF sin texto digital legible requiere OCR y hoy no se procesa. |
| PDF escaneado / imagen | El lector PDF digital rechaza un documento sin capa de texto legible y declara que requiere OCR. No se observó un rasterizador ni un motor OCR local integrado en la ruta revisada. | local-ocr-evidence.ts valida evidencia OCR recibida; canonical-local-ocr-script-profile.ts perfila los scripts reportados por el backend. | No afirmar OCR disponible. Faltan rasterización local, motor/modelos, checksums, instalación, pruebas por escritura y comparación calibrada contra verdad de referencia. |

### 3.1 Contenedor ZIP reutilizado

El módulo ZIP aplica límites declarados: 20.000 entradas, 120 MB descomprimidos en total, 30 MB por entrada y relación de expansión máxima 250. Rechaza rutas absolutas/ascendentes, duplicados, entradas cifradas, métodos distintos de STORE/DEFLATE, ZIP64 y archivos multidisco. Comprueba coherencia entre directorio central y cabecera local, longitud y CRC-32. DEFLATE requiere DecompressionStream en el runtime.

Esto reduce riesgos comunes de paquetes hostiles, pero el lector completo sigue limitado por el tamaño del archivo de entrada y por la acumulación de sus bytes en memoria. No se debe describir como un lector ZIP aleatorio o de flujo completo.

### 3.2 Límites de recursos observados

- Entrada de archivos del anfitrión: 20.000.000 bytes.
- ZIP: 20.000 entradas, 120.000.000 bytes totales, 30.000.000 por entrada, ratio 250.
- EPUB: 2.000 recursos de spine, 250.000 bloques, 100.000 pagebreaks y 100.000.000 unidades UTF-16 de texto.
- DOCX: 250.000 párrafos, 100.000.000 unidades UTF-16 y 100.000 pagebreaks.
- PDF: 500.000 objetos, 20.000 páginas, 50.000.000 bytes por stream, 180.000.000 bytes decodificados totales, 1.000.000 de fragmentos de texto, 5.000.000 de operadores, 100.000 anotaciones y 500.000 invocaciones de formularios XObject.

Los límites son protecciones de cada lector, no presupuesto global compartido entre lectura, reconstrucción, perfiles lingüísticos y análisis posterior.

## 4. Contraste con los adaptadores y pruebas de Área 1

| Módulo de Área 1 | Pruebas declaradas | Resultado y alcance |
|---|---:|---|
| canonical-epub-adapter.ts | 26 | Incluidas en la suite Área 1 571/571 de CI #46486001669. Validan contrato, referencias, offsets, orden, separadores y parcialidad con fixtures del adaptador. |
| canonical-docx-adapter.ts | 28 | Incluidas en 571/571. Validan párrafos, cobertura de referencias, offsets, headings candidatos, pagebreaks y cinco estados de cobertura auxiliar. |
| canonical-pdf-adapter.ts | 26 | Incluidas en 571/571. Validan páginas, coordenadas, referencias, sidecars, enlaces, outline, límites y partial. |
| local-ocr-evidence.ts | 36 | Incluidas en 571/571. Validan contrato/procedencia/evidencia OCR recibida; no ejecutan reconocimiento. |
| canonical-local-ocr-script-profile.ts | 20 | Incluidas en 571/571. Perfilan claims de escritura a niveles de bloque/línea/token; no añaden un backend OCR. |
| text-document-reader.ts | 11 | Incluidas en 571/571. Lector autónomo de Área 1 para texto binario y codificaciones explícitas. |
| structural-segmenter.ts | 19 | Incluidas en 571/571. Segmentación conservadora, no parser CommonMark completo. |

Los tests del paquete anfitrión identificados por declaración en sus archivos suman 77 casos: narrative-book-ingestion (33), narrative-book-file-ingestion (3), EPUB (7), DOCX (6) y PDF (28). Este recuento indica cobertura escrita, no ejecución en la CI de Área 1. El workflow #46486001669 construye y prueba las carpetas 1/2/3; no ejecuta el paquete alojado en base de datos/Motor-Literario/typescript.

La suite de Área 1 está validada en el snapshot de integración más reciente revisado: 571/571, typecheck/build de las tres áreas aprobados e integración real 21/21. Los cuatro escenarios streaming del runner terminaron completos, con rangos contiguos, máximo de un fragmento de entrada pendiente y cero al final. Rendimientos observados en ese runner: ASCII 16 MiB 30,20 MiB/s; ASCII 64 MiB 32,60 MiB/s; UTF-8 mixto 16 MiB 124,06 MiB/s; consumidor lento 1 MiB 15,47 MiB/s. Son mediciones puntuales, no garantías de rendimiento en Android, Electron o dispositivos de usuario.

**Límite de interpretación:** la CI valida los adaptadores de 1/ y las rutas de integración presentes en el workflow. No demuestra que los cuatro lectores del anfitrión estén conectados de extremo a extremo con los modelos canónicos ni que todos los formatos reales conserven su contenido completo.

## 5. Decisión de reutilización / adaptación / reemplazo

| Decisión | Componentes | Motivo |
|---|---|---|
| REUTILIZAR | readNarrativeBookFileBytes, readNarrativeBookFile, readNarrativeEpubFile, readNarrativeDocxFile, readNarrativePdfFile, NarrativeZipContainer | Ya resuelven decodificación/formato, validación de contenedor y extracción específica. Reescribirlos duplicaría lógica y aumentaría divergencia. |
| ADAPTAR | canonical-epub-adapter, canonical-docx-adapter, canonical-pdf-adapter, canonical-document-model, canonical-book-model | Separan la extracción del modelo canónico y validan referencias, texto, offsets, orden, sidecars y parcialidad. |
| REUTILIZAR COMO CONTRATO, NO COMO MOTOR | local-ocr-evidence y canonical-local-ocr-script-profile | Reciben/validan evidencia OCR; no reconocen imágenes ni rasterizan páginas. |
| NO REEMPLAZAR | Los lectores del anfitrión | No hay evidencia de regresión que justifique reemplazo; las limitaciones se registran y se elevan a tareas específicas. |
| NO INCORPORAR | Parser ZIP/EPUB/DOCX/PDF de terceros, OCR remoto o servicio obligatorio | No es necesario para la capa de contratos y contradice las restricciones actuales de privacidad/independencia. Una incorporación local futura exige evaluación separada y aprobación. |

## 6. Brechas priorizadas

1. **ING-024 — conformidad del puente lector→adaptador canónico.** Crear fixtures serializables con las formas exactas de salida de cada lector y probar, sin imports entre áreas, que los adaptadores de 1/ reciben texto, documentos derivados, referencias y omisiones coherentes. No llamar a estas pruebas “lectura real” cuando usen fixtures.
2. **DOCX auxiliar.** El lector debe extraer contenido/IDs/anclas/procedencia de notas al pie, notas finales, encabezados, pies y comentarios; el adaptador de 1/ ya preserva la semántica de omisión y cobertura.
3. **EPUB navegación y elementos no lineales.** Exponer TOC/nav y referencias a notas/recursos con procedencia y límites; mantener estado partial mientras queden omisiones.
4. **PDF escaneado.** Diseñar rasterizador y OCR local como módulos separados con presupuesto de píxeles/memoria, versiones/checksums/licencias y evidencia por página/bloque/línea/palabra. No insertar un motor hasta evaluación de privacidad y corpus.
5. **Lectura realmente incremental.** Evitar que la ruta de archivos acumule el contenedor completo antes de parsear. Diseñar acceso por rangos/streams, cancelación, backpressure y recuperación sin confundir el benchmark del lector de texto de 1/ con parsing incremental EPUB/PDF.
6. **Fidelidad con fixtures variados.** Incorporar libros sintéticos adversarios y documentos de prueba permitidos para columnas, tablas, saltos, ligaduras, fuentes no mapeadas, RTL, documentos largos, enlaces, imágenes, notas, estructuras dañadas y elementos duplicados.

## 7. ING-024 — criterios de aceptación propuestos para la siguiente tanda

- Crear fixtures JSON dentro de 1/ que representen salidas del contrato de TXT/Markdown, EPUB, DOCX y PDF, incluidos los campos opcionales y casos partial.
- Construir/validar modelos canónicos desde esas formas, sin importar código del anfitrión ni de las carpetas 2/3.
- Comprobar extractos literales, rutas/IDs de origen, offsets UTF-16, separación cuerpo/auxiliares, orden, pagebreaks y semántica omitted/not-reported.
- Añadir negativos para referencias huérfanas, rangos desplazados, documentos/revisiones ajenos, omisiones ocultas, texto cambiado y presupuestos excedidos.
- La salida completa solo se permite cuando la entrada declara cobertura suficiente; omisiones conocidas deben producir partial con razón.
- Actualizar el informe por formato sin afirmar que se ejecutó el lector real desde el paquete autónomo.
- Ejecutar typecheck, build, pruebas completas y CI integrada en el snapshot final.

## 8. Trazabilidad de código auditado

Snapshot de referencia: main en 864b84ff0aa1edcb0ab3318426c91dc180b728e2. SHA de los módulos anfitriones leídos:

| Ruta | SHA del blob |
|---|---|
| base de datos/Motor-Literario/typescript/src/narrative-book-ingestion.ts | fed787a150d122d4c7defb293d8c7583a09a905d |
| base de datos/Motor-Literario/typescript/src/narrative-book-file-ingestion.ts | 881abf6aede4944108d381b1cce311b802534b8c |
| base de datos/Motor-Literario/typescript/src/narrative-epub-ingestion.ts | a34ab595bcfd49cc799fd5819e25b5d7f44976f4 |
| base de datos/Motor-Literario/typescript/src/narrative-docx-ingestion.ts | 4583ff977f7985f732e99d88f1fc860f8364f193 |
| base de datos/Motor-Literario/typescript/src/narrative-pdf-ingestion.ts | 19834c062f8a0d1f8ee1411af2dda34e6c6fb8bf |
| base de datos/Motor-Literario/typescript/src/narrative-zip-container.ts | 5ae7a69a4b96ef4bd9bda0ddf5cad4062b7b847f |

No se modificó ningún archivo de esas rutas ni de las carpetas 2/, 3/, base de datos/ o raíz. La auditoría se conserva exclusivamente en 1/.


## 9. ING-024 implementado — límite de validación

El puente de Área 1 se implementa en src/host-reader-canonical-bridge.ts y se exporta en el barrel público. Las funciones consumen objetos con las formas serializables de las salidas de TXT/Markdown, EPUB, DOCX y PDF digital; crean snapshots de texto UTF-8 derivados y ejecutan los adaptadores canónicos existentes. La suite asociada está en tests/host-reader-canonical-bridge.test.mjs (12 escenarios).

La decisión esencial se mantiene: el mapa byte↔UTF-16 corresponde únicamente al texto UTF-8 derivado y no se declara como mapa de bytes del archivo original, XML/XHTML o PDF. El tamaño del contenedor original se conserva por separado; los adaptadores preservan sus referencias fuente, sidecars y estados parciales.

**Qué demuestra:** conformidad estructural de las formas de salida reproducidas por fixtures JSON, integridad de offsets de texto, referencias, metadatos y rechazos de entradas inconsistentes.

**Qué no demuestra:** ejecución del parser anfitrión real; conexión desde ingestNarrativeBookFile hasta HostEngineApi/LiteraryEngine; fidelidad sobre libros reales; OCR; extracción real de contenido auxiliar DOCX. No se importó ni modificó código de las carpetas del anfitrión, 2/ o 3/.


### Validación de ING-024 — CI #46488761943

El commit 502cb77c138f8a42246602ba15395ffbdc0eed93 pasó typecheck/build de las áreas 1/2/3, Área 1 583/583, Área 2 524/524, Área 3 941/941 e integración 21/21. Los 12 casos de conformidad del puente pasaron en la suite de Área 1.

La validación cierra el adaptador de salida serializable y sus invariantes con fixtures. No cambia la conclusión de que el parser host real no se ejecutó desde ese test ni de que la importación no está conectada todavía al ciclo HostEngineApi/LiteraryEngine.
