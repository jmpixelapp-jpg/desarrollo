> **PRECEDENCIA VIGENTE — 2026-12-06:** este plan contiene registros históricos de RUNTIME-30. Las órdenes antiguas «no iniciar interpretación» o «esperar a DATA-30» no detienen el desarrollo independiente de COMPRENSIÓN-30. Las áreas 1, 2 y 3 trabajan en paralelo; los gates condicionan aceptación e integración dependiente. La autorización transversal de corpus externos está en [PROJECT_PERMISSIONS.md](../PROJECT_PERMISSIONS.md); las allowlists específicas de entrenamiento RUNTIME-30 no se extienden automáticamente a las demás áreas.

> **DIRECTIVA VIGENTE — 2026-12-06:** RUNTIME-30 no tendrá validación humana externa obligatoria. El asistente asume la evaluación lingüística por IA, la revisión adversarial, la corrección y las regresiones en las cinco capas y las variantes. Las menciones posteriores en este plan a revisores humanos, doble revisión, adjudicación, autenticación o aceptación nativa son registros/requisitos históricos de otras rutas y no pueden bloquear RUNTIME-30. La política operativa vigente es [RUNTIME30_AI_EVALUATION_POLICY.md](docs/RUNTIME30_AI_EVALUATION_POLICY.md). Las autorizaciones de corpus no cambian.

> **REGLA MAESTRA VIGENTE — 2026-12-04:** las carpetas 1/ (RUNTIME-30), 2/ (DATA-30) y 3/ (COMPRENSIÓN-30) se desarrollan simultáneamente. Ninguna espera el cierre/gate de otra para desarrollar tareas independientes. El orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30 rige integración y aceptación dependiente, nunca el inicio del trabajo. Los gates solo limitan aceptación e integración que requiera esa entrada. Las instrucciones históricas incompatibles quedan sustituidas. Política completa: [DESARROLLO_PARALELO_3_AREAS.md](../DESARROLLO_PARALELO_3_AREAS.md).

---

> **REGLA TRANSVERSAL VIGENTE — 2026-12-04:** las carpetas 1 (RUNTIME-30), 2 (DATA-30) y 3 (COMPRENSIÓN-30) trabajan simultáneamente. Ninguna espera el cierre de otra para desarrollar componentes, pruebas, datos, análisis o documentación independientes. Los gates son criterios separados de aceptación; las dependencias técnicas solo condicionan la integración que realmente las necesita. Los registros históricos de este documento no reactivan reglas secuenciales. Autoridad: [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

# Corrección RUNTIME-30 — clasificación de grafemas emoji (2026-12-04)

- [x] Corregido `LETTER_OR_MARK` en `src/language-segmenter.ts`: ahora exige que el grafema completo esté formado por letras/marcas Unicode; ya no basta con que contenga una marca combinante.
- [x] Añadida regresión de segmentación de bajo nivel: `❤️` queda como `other`, mientras `love` y `e\u0301lan` siguen siendo palabras; se verifican reconstrucción y offsets UTF-16.
- [x] Añadida regresión adicional en la API pública `processLanguageDocument`, cubriendo el mismo caso de extremo a extremo.
- [x] Documentada la corrección en `docs/LANGUAGE_SEGMENTER.md`.
- [x] Verificación local del predicado Unicode: `❤️` y `👩‍🚀` → `other`; `e\u0301` y `love` → `letter`.
- [ ] CI completa de esta revisión: pendiente. La conexión GitHub disponible no ha devuelto ejecuciones `push` para estos commits; no se declara la suite aprobada.

Commits: `401e4f02` (corrección), `e3f951a8` (prueba de segmentador), `09a59f04` (documentación), `21e393e6` (prueba API pública).

---

# PRIORIDAD REASIGNADA — RUNTIME-30 (PREVALECE SOBRE EL HISTORIAL)

La misión vigente de Carpeta 1 es Fase 1: procesar realmente los 30 idiomas en el runtime principal. La producción/adquisición de escritos corresponde a Carpeta 2 y avanza en paralelo con RUNTIME-30; la comprensión corresponde a Carpeta 3 y también avanza en paralelo. La comprensión pertenece a Carpeta 3. Los párrafos históricos de este plan que asignen producción de corpus a Carpeta 1 quedan como antecedentes, no como tarea vigente. Ver [plan operativo](RESPONSABILIDAD_Y_PLAN_FASE_1_RUNTIME_30.md) y [arquitectura maestra](../ARQUITECTURA_PRIORIDADES_Y_REPARTO_30_IDIOMAS.md).

---

# Plan de trabajo — Área 1: ingesta, lectura y comprensión estructural

Última actualización: 2026-11-30  
Identificador: ingestion | Contrato: 1.0.0 | Paquete: 0.1.0  
Modificaciones autorizadas: exclusivamente 1/.

## Misión

Obtener información documental con fidelidad, preservando texto, estructura, procedencia y offsets para las áreas posteriores. Esta área no decide el canon ni realiza análisis literario.

## PRIORIDAD P0 VIGENTE — RUNTIME-30

La tarea principal es integrar y probar capacidades de procesamiento para los 30 idiomas dentro del runtime principal. La adquisición de escritos/corpus pertenece a DATA-30 / Carpeta 2 después de cerrar esta fase. Las instrucciones históricas de AUT-DATA-30 se conservan como referencia futura y no ordenan la siguiente sesión de Área 1.

**Avance integrado validado (2026-12-01):** `tests/runtime-30-integration.test.mjs` contiene dos muestras originales por cada uno de los 30 idiomas base (60 muestras), cada una con grafema/palabra/oración (180 recorridos). CI #4306 aprobó typecheck/build de las tres áreas, Área 1 1112/1112, Área 2 932/932, Área 3 1372/1372 e integración 22/22. Se corrigió una expectativa japonesa para preservar `partially-determined` en vez de imponer LTR. Ver `docs/RUNTIME30_INTEGRATION_TESTS.md`.

**Pendiente:** variantes regionales individuales, pruebas negativas/ambiguas más amplias, calibración lingüística humana, diferencias ICU entre plataformas y operaciones aún no implementadas. No llamar completo a RUNTIME-30 por smoke tests.

**Subavance LNG-003A.1 validado (2026-12-02):** evidencia de subcadena para zh/ja/th y formas aglutinadas ta, con offsets UTF-16 literales y propagación por oración; CI #4348 aprobó Área 1 1114/1114, Área 2 932/932, Área 3 1390/1390 e integración 23/23. No implica detección calibrada ni soporte lingüístico completo. Siguiente paso: ampliar pruebas negativas y contrastes por lengua, evaluar falsos positivos y aumentar cobertura de marcadores con evidencia propia, manteniendo `und` hasta calibración.

## Auditoría del anfitrión

La auditoría de reutilización quedó documentada en docs/AUDITORIA_REUTILIZACION_LECTORES_ANFITRION.md, sobre el snapshot main 864b84ff0aa1edcb0ab3318426c91dc180b728e2. Se inspeccionaron las rutas principales, contratos, límites, errores y pruebas de TXT/Markdown, EPUB, DOCX, PDF y ZIP, además de los adaptadores canónicos de 1/.

**Decisión:** reutilizar los lectores y el contenedor ZIP existentes; adaptar sus salidas mediante los modelos canónicos de 1/; no duplicar parsers ni reemplazar módulos sin una regresión demostrada. La auditoría no es una certificación de seguridad línea por línea ni una prueba de fidelidad con corpus real.

**Brechas abiertas:** el despachador de archivos anfitrión está exportado pero no se observó conectado desde HostEngineApi/LiteraryEngine; no existe evidencia de recorrido lector→adaptador canónico completo; EPUB no expone navegación normalizada; DOCX ya dispone de contrato consumidor para cinco historias auxiliares (ING-027), pero el lector aún no entrega sus historias, IDs ni anclas; PDF escaneado requiere OCR inexistente; la lectura de archivo acumula bytes antes de parsear.


## Capacidades de esta entrega

| Capacidad | Estado | Evidencia | Pendiente |
|---|---|---|---|
| Paquete TypeScript/ESM y API pública | Implementado | package.json, src/index.ts | Verificar instalación de TS ^5.9.3 |
| Lector binario TXT/Markdown | Implementado | src/text-document-reader.ts | Validación integrada y TS ^5.9.3 pendientes |
| BOM UTF-8/UTF-16LE/BE y UTF-8 estricto | Implementado | text-document-reader.ts | No adivina codificación heredada |
| Auditoría de evidencia, offsets y cobertura | Implementada | src/extraction-integrity-audit.ts | Fixtures de extractores reales |
| Segmentación estructural TXT/Markdown | Implementada en primera versión | src/structural-segmenter.ts | Ejecutar suite final e iterar ambigüedades |
| Bloques, listas, tablas, citas, código, headings | Implementados conservadoramente | structural-segmenter.ts | No es parser CommonMark completo |
| Operación segment-structural-text | Incorporada al adaptador | ingestionAdapter / validateIngestionOperationRequest | Integración en el anfitrión |
| Suite estructural | 19 casos añadidos | tests/structural-segmenter.test.mjs | Ejecutar contra snapshot publicado |
| Suite de auditoría | 16 casos | tests/extraction-integrity-audit.test.mjs | Ejecutar en paquete integrado final |
| Suite lector TXT/Markdown | 11 casos | tests/text-document-reader.test.mjs | Ejecutar en paquete integrado final |
| Adaptadores canónicos EPUB/DOCX/PDF | EPUB y DOCX tienen extensiones recientes de sidecar; validación del snapshot ING-027 pendiente | canonical-epub-adapter.ts, canonical-docx-adapter.ts, canonical-docx-auxiliary-adapter.ts y canonical-pdf-adapter.ts | Productores TOC/nav EPUB y auxiliar DOCX en los lectores anfitriones; OCR PDF escaneado |
| OCR local | Parcial: contrato de evidencia, compositor PDF OCR y orquestador de rasterización; no hay renderer/OCR real | `local-ocr-evidence.ts`, `canonical-pdf-ocr-adapter.ts`, `local-pdf-rasterizer.ts` | Renderer PDF local, CropBox/UserUnit, modelos OCR, corpus y calibración |
| Contrato/validador de evidencia OCR local | Primera versión implementada; no realiza reconocimiento | src/local-ocr-evidence.ts; 36 pruebas focalizadas | Rasterizador y motor local real; calibración/corpus y conexión a auditoría PDF |
| Planificador y orquestador de rasterización PDF local | VALIDADO en CI #46503881674: 28/28 pruebas nuevas dentro de Área 1 659/659 | `src/local-pdf-rasterizer.ts`; plan, matriz PDF→raster, SHA y control secuencial por página | Renderer PDF local real, CropBox/UserUnit del lector y corpus de PDFs; rasterización operativa sigue parcial |
| Perfil Unicode granular de OCR (bloque/línea/token) | Implementación y 20/20 pruebas focalizadas validadas; suite de área 1 391/391 aprobada en CI | src/canonical-local-ocr-script-profile.ts; API pública en src/index.ts | Corpus OCR multiescritura y backend real; no identifica idioma ni sustituye OCR |
| Adaptador PDF a modelos canónicos | Primera versión integrada sobre lector PDF existente; validación local parcial | src/canonical-pdf-adapter.ts; 26 pruebas | OCR local, fixtures de layouts difíciles y validar suite integrada |
| Adaptador DOCX a modelos canónicos | Adaptador 1.2.0 implementado con sidecar auxiliar separado; CI del snapshot ING-027 pendiente | src/canonical-docx-adapter.ts, src/canonical-docx-auxiliary-adapter.ts; 42 pruebas focalizadas definidas | El lector anfitrión debe emitir historias/IDs/anclas; ejecutar CI integrada y luego probar con DOCX reales/sintéticos |
| Adaptador EPUB a modelos canónicos | Primera versión integrada sobre lector EPUB existente; validación local parcial | src/canonical-epub-adapter.ts; 26 pruebas | Consumir TOC/nav cuando esté expuesto; fixtures de EPUB y suite integrada; luego PDF/DOCX |
| Composición de libro canónico | Primera versión implementada para múltiples documentos TXT/Markdown; validación local parcial | src/canonical-book-model.ts; 20 pruebas focalizadas | Adaptadores de metadatos EPUB/PDF/DOCX, páginas respaldadas y validar paquete completo |
| Modelo canónico de documento | Primera versión implementada en TXT/Markdown; validación local parcial | src/canonical-document-model.ts; 22 pruebas | Ampliar a libros multiarchivo, capítulos/partes/páginas por fuente y validar suite integrada |
| Mapa byte↔UTF-16 | Implementado en primera versión; validación aislada | src/byte-utf16-offset-map.ts; 12 pruebas focalizadas | Ejecutar suite integrada y fortalecer asociación fuente/revisión |
| Auditoría de grafemas Unicode | Primera versión implementada; validación focalizada aislada | src/unicode-grapheme-audit.ts; 11 pruebas focalizadas | Corpus por escritura, política de versión Unicode/runtime y validación integrada |
| Normalización Unicode reversible | Primera versión parcial; harness aislado con typecheck/build y 16 pruebas | src/reversible-unicode-normalization.ts; tests/reversible-unicode-normalization.test.mjs | Corpus por idioma/escritura, runtime Unicode, restauración verificada contra fuente canónica e integración completa |
| Perfil de escritura y dirección por bloque | Primera versión implementada; harness focalizado con typecheck/build y 17 pruebas | src/unicode-script-profile.ts; tests/unicode-script-profile.test.mjs | Integración por bloque con lectores, corpus por idioma/variante, direcciones parcialmente determinadas para escrituras desconocidas y bidi completo y validación de paquete |
| Perfil runtime lingüístico LNG-002 | Manifiesto declarativo 1.0.0 validado; 30 perfiles base, 16 pruebas incluidas en CI Área 1 466/466 | src/language-runtime-profile.ts; docs/LANGUAGE_RUNTIME_PROFILE.md | Detección de idioma/variante, segmentadores, reglas locale y recursos; readiness permanece metadata-only |
| Perfil agregado desde documento canónico | VALIDADO: 25/25 escenarios en CI #46497860157 (incluidos en Área 1 611/611) | src/canonical-document-script-profile.ts; API pública en src/index.ts | Adaptadores de metadatos espaciales/página y OCR; detector de idioma independiente y corpus gold |
| Perfil agregado desde libro canónico | VALIDADO: 27/27 escenarios en CI #46497860157 (incluidos en Área 1 611/611) | src/canonical-book-script-profile.ts; API pública en src/index.ts | Ampliar perfiles por página/bloque espacial; OCR; detector de idioma independiente y corpus gold |
| Perfil PDF por página, referencias espaciales y sidecars auxiliares | Implementación validada por CI #46467134816; 36 escenarios de LNG-010 incluidos en Área 1 538/538 | src/canonical-pdf-script-profile.ts; src/index.ts; tests/canonical-pdf-script-profile.test.mjs | OCR local; UBA/layout de columnas; detector de idioma independiente |
| Lectura streaming | Lector, benchmark y cursor ING-018 validados por CI; adaptador de rangos ING-019 añadido con 7 pruebas nuevas, CI pendiente | src/text-document-stream-reader.ts; API readTextDocumentStreamFromRangeSource; source readRange/close | Ejecutar CI; validar seek/cierre con almacenamiento real y cancelación cooperativa |
| Reanudación streaming (ING-018) | API implementada; 7 pruebas aprobadas en CI 398/398 | TextDocumentStreamSourceIdentity, TextDocumentStreamResumeCursor, resumeFrom | Integrar con cargador que verifique hash completo y seek real |
| Adaptador de fuente por rangos (ING-019) | Primera implementación; 7 pruebas definidas, CI actual pendiente | readTextDocumentStreamFromRangeSource; TextDocumentStreamRangeSource.readRange/close | Ejecutar CI; probar almacenamiento real, cancelación y cierre de handle |
| Benchmark reproducible de streaming | Implementado y aprobado por CI: ASCII 16/64 MiB, UTF-8 mixto con cortes multibyte y consumidor lento | bench/stream-reader-benchmark.mjs; tests/stream-reader-benchmark.test.mjs; npm run bench | Ampliar a CJK/RTL, corpus editorial, fuentes reales y dispositivos Android/desktop |
| Modelo canónico completo del libro | Parcial | bloques y spans disponibles | Página/parte/capítulo y relaciones |
| Segmentación lingüística | LNG-004A por bloque y LNG-004B por documento canónico validadas por CI | `src/language-segmenter.ts`, `src/canonical-document-language-segmentation.ts` | Corpus gold, detección calibrada, morfología, sintaxis, diálogo y validación por idioma |
| Integración de contratos entre áreas 1/2/3 | Validada por CI #46486001669 (integración 21/21) | Workflow Cross-area contract integration | La importación de archivos del anfitrión hacia modelos canónicos aún no tiene prueba extremo a extremo |

## Verificación

Históricamente se registraron 405 pruebas definidas en diecinueve archivos; ese recuento corresponde a un snapshot anterior y no representa la suite actual: 19 segmentación + 16 auditoría de extracción + 11 lector TXT/Markdown + 12 mapa byte↔UTF-16 + 28 streaming + 22 modelo documental + 20 composición de libro + 25 perfil agregado canónico + 27 perfil agregado de libro + 31 perfil PDF por página/referencia espacial + 26 adaptador EPUB + 23 adaptador DOCX + 26 adaptador PDF + 36 contrato OCR + 11 auditoría de grafemas Unicode + 16 normalización reversible + 17 perfil de escritura/dirección + 20 perfil granular de escritura OCR + 5 benchmark streaming + 7 pruebas de cursor ING-018 + 7 pruebas de adaptador por rangos ING-019. CI #46350636968 aprobó 398/398 antes del adaptador; los siete nuevos casos de rango están pendientes.

El harness local focalizado anterior (139/139) es histórico y no equivale al paquete completo. La CI cruzada final #46349942846, commit de código 922a553e2877b4567e94067d15154eb0cfdbf2be, aprobó typecheck/build de las tres áreas, Área 1 391/391, Área 2 421/421, Área 3 650/650 e integración 14/14. `npm test` incluyó el benchmark ASCII de 16/64 MiB, el escenario UTF-8 mixto adversario y el consumidor lento. Resultados muestreados del runner: ASCII 16 MiB 517,854 ms (30,90 MiB/s), RSS 76.128.256 B y heap 6.529.576 B; ASCII 64 MiB 1.909,666 ms (33,51 MiB/s), RSS 133.746.688 B y heap 9.905.488 B; UTF-8 mixto 16 MiB 126,548 ms, 126,43 MiB/s, 11.534.336 unidades UTF-16 conservadas, RSS 134.139.904 B y heap 8.666.456 B; consumidor lento 1 MiB 64,503 ms (15,50 MiB/s), callback medio 1,065 ms y máximo 1,264 ms. En todos los casos se observó como máximo un fragmento de entrada pendiente, cero al final y rangos contiguos. RSS/heap son muestras de una máquina CI, no límites de memoria garantizados ni benchmarks de extracción real.

## Riesgos y límites

- El lector recibe bytes desde la capa de carga; no accede al sistema de archivos.
- TXT/Markdown tienen lector autónomo y adaptadores EPUB/DOCX/PDF digitales canónicos iniciales. El adaptador PDF no hace OCR: PDFs sin texto digital legible siguen requiriendo OCR local. El lector DOCX declara notas, encabezados, pies y comentarios omitidos y el libro se marca partial.
- El mapa byte↔UTF-16 tiene una primera implementación compacta. Hay una API de streaming con rangos absolutos, backpressure y cancelación, pendiente de ejecución y validación integrada. El mapa requiere el mismo buffer original y no comprueba igualdad del contenido mediante hash.
- El segmentador clasifica patrones documentales conservadores, no toda la especificación CommonMark.
- Listas anidadas se representan por marcadores y rangos; no se afirma resolver su árbol semántico completo.
- No hay OCR, reconstrucción espacial de columnas ni segmentación lingüística.
- Una reconstrucción exacta garantiza cobertura textual del segmentador, no comprensión del significado.

## Próximo paso

El snapshot final de código quedó validado en CI #46349942846: Área 1 391/391, Área 2 421/421, Área 3 650/650 e integración 14/14. El benchmark UTF-8 mixto de 16 MiB, con fragmentos de entrada de 65.535 bytes que dividen secuencias multibyte, conservó 11.534.336 unidades UTF-16 y rangos contiguos. El siguiente paso es ampliar el corpus a CJK/RTL, archivos reales y acceso por rango/reanudación; no extrapolar las mediciones sintéticas a producción.


## Objetivo multilingüe oficial — 30 idiomas

Meta adoptada para esta área: los 30 idiomas y requisitos comunes están definidos en docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md. **Estado actual: no implementado ni validado para los 30 idiomas.** La implementación acreditada actual es un lector inicial TXT/Markdown y segmentación estructural conservadora; no demuestra cobertura de escrituras/segmentación de los 30 idiomas. Detección avanzada, segmentación lingüística, OCR multiescritura y preservación/exportación completa siguen pendientes; los mapas byte↔UTF-16 y el streaming inicial no certifican cobertura multilingüe. La matriz deberá informar cada idioma y formato por separado.


## Reorganización integral — estado
Se adopta `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md` como mapa coordinado de 1/2/3. Esta actualización es documental: no afirma que el orquestador integral ni los 30 idiomas estén implementados. Las capacidades conservan su estado individual hasta superar G0–G6. La cobertura debe demostrarse por idioma, variante, formato y operación.


## 2026-11-29 — Backlog maestro integral
Se incorporó `docs/INVENTARIO_MAESTRO_CAPACIDADES.md` (copia sincronizada en 1/2/3), `docs/MATRIZ_COBERTURA_30_IDIOMAS.md` y `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`. El inventario desglosa adquisición, formatos, OCR, estructura, Unicode, offsets, streaming, perfiles lingüísticos, orquestación, inteligencia narrativa, análisis, escritura, traducción, QA y decisiones abiertas. La documentación define pendientes; no implementa capacidades ni certifica pruebas. Las instrucciones y el plan ahora obligan a consultar estos documentos antes de seleccionar trabajo.


## 2026-11-29 — Mapa reversible byte↔UTF-16

El lector TXT/Markdown adjunta `offsetMap` con checkpoints compactos para UTF-8, UTF-16LE/BE y Windows-1252 explícito. Solo convierte límites válidos de puntos de código; rechaza offsets dentro de secuencias codificadas y pares sustitutos. Se añadieron 12 pruebas del mapa y una prueba de integración en el lector. Resultado focalizado: 23 pruebas aprobadas con Node 22.16.0 y TypeScript global 5.8.3. La suite integrada del paquete (85 pruebas: 19 estructural + 16 auditoría + 11 lector + 12 mapa + 27 streaming) y TypeScript ^5.9.3 continúan sin verificar. Implementación publicada: commit `aea1d284accb4a7730458bf79364364607f11e69`.


## 2026-11-29 — Primera API de lectura incremental

Se añadió `readTextDocumentStream` para consumir `Iterable`/`AsyncIterable` de bytes sin materializar el libro completo. Emite texto con rangos absolutos byte y UTF-16, aplica backpressure esperando cada callback, limita bytes/texto/tamaño de fragmentos y permite cancelar mediante `AbortSignal`. Decodifica BOM UTF-8/UTF-16LE/BE dividido entre fragmentos y Windows-1252 solo cuando se declara. Añadidos 21 casos automatizados, aún no ejecutados. Se mantienen los límites de capacidad en estado IMPLEMENTADA_SIN_VALIDAR hasta ejecutar typecheck/build/tests.


## 2026-11-29 — Corrección de progreso de cancelación

La última revisión ajusta el conteo remoto a 27 casos streaming y 85 pruebas totales. El callback síncrono que termina correctamente se cuenta como entregado aunque active AbortSignal al final; un callback asíncrono pendiente interrumpido por la señal conserva progreso sin completar. El harness local separado ejecutó typecheck, build y 21 casos de streaming, todos aprobados con Node 22.16.0 y TypeScript 5.8.3. Este harness no representa las 85 pruebas del checkout remoto. Commit: `6976c5ff84d6f259d7759c4e95119e3d009edb6e`.


## 2026-11-29 — Primera versión del modelo canónico de documento

Se incorpora un manifiesto serializable por documento TXT/Markdown que une identidad de proyecto/documento/revisión, fuente exacta, offsetMap byte↔UTF-16, árbol de bloques, separadores, ítems de lista, orden de lectura, métricas de reconstrucción, incidencias y procedencia. Los rangos se validan contra extractos, pares sustitutos UTF-16 y números de línea reales (LF/CRLF/CR). Los nodos y colecciones se congelan; los IDs deterministas incluyen projectId y documentId. Los encabezados se preservan como encabezados y no se reinterpretan como capítulos o partes. Los 22 tests propios pasan en harness local TypeScript 5.8.3 / Node 22.16.0; junto con 22 pruebas del harness de streaming: 44/44. Es un harness parcial, no el checkout íntegro ni TypeScript ^5.9.3. La suite remota estimada queda en 108 casos y sigue pendiente su ejecución conjunta.


## 2026-11-29 — Composición canónica de libro multi-documento

Se implementó `buildCanonicalBookModel` para reunir referencias a documentos canónicos TXT/Markdown en un árbol de libro con contenedores volumen/parte/capítulo explícitos. Cada documento puede ubicarse bajo el contenedor indicado y cada hermano requiere orden editorial entero, único y explícito. Los contenedores necesitan procedencia `source-metadata` o `user-declared`, un documento fuente y un locator; cuando añaden rango textual, se valida contra el extracto literal y los límites UTF-16. Se rechazan proyectos mezclados, documentos duplicados, referencias inexistentes, jerarquía no permitida, orden duplicado y modelos documentales incompletos falsamente etiquetados como completos. Se propagan estados parciales y los nodos documentales contienen referencias compactas, no copias del texto. La prueba local del harness parcial quedó en 64/64, incluidos 20 casos nuevos; typecheck/build aprobaron con Node 22.16.0 y TypeScript 5.8.3. No es el checkout íntegro ni valida TypeScript ^5.9.3. El conjunto remoto estimado queda en 128 pruebas, pendiente de ejecución integrada.


## 2026-11-29 — Auditoría de validación del snapshot remoto

- **Snapshot inspeccionado:** rama `main`, commit base observado `e78971f95baa36e4a836d04a04e4d0bf2847c53f`.
- **Paquete:** `1/package.json` define `npm test` como typecheck + build + `node --test tests/*.test.mjs`; declara Node `>=22.13.0` y TypeScript `^5.9.3`.
- **Inventario de pruebas:** 250 casos definidos en doce archivos: segmentación 19; auditoría de extracción 16; lector TXT/Markdown 11; mapa byte↔UTF-16 12; streaming 28; modelo documental 22; libro canónico 20; EPUB 26; DOCX 23; PDF 26; contrato OCR 36; auditoría de grafemas Unicode 11.
- **Brecha de CI:** el workflow raíz `.github/workflows/motor-literario-typescript.yml` no contiene rutas `1/**` y trabaja exclusivamente sobre `base de datos/Motor-Literario/typescript`. Por ello no valida este paquete.
- **Intento de ejecución de esta sesión:** el contenedor dispone de Node 22.16.0, npm 10.9.2 y TypeScript global 5.8.3. La clonación falló porque el entorno no pudo resolver `github.com`; no se pudo instalar la versión declarada ni ejecutar `npm test` sobre el snapshot remoto.
- **Estado resultante:** las 366 pruebas siguen **definidas, no ejecutadas en conjunto**. No se certifican typecheck, build ni regresiones del snapshot remoto. Tampoco se convierte el resultado de harnesses parciales anteriores en resultado del paquete completo.
- **Acción de integración pendiente:** el propietario de la configuración raíz debe incorporar `1/**` al CI y ejecutar el paquete desde `1/`. Esta área no modifica archivos fuera de su carpeta.

La guía reproducible y la propuesta de CI quedan en `docs/VALIDACION_Y_CI_INGESTA.md`.


## 2026-11-29 — Contrato verificable de evidencia OCR local

- **Implementación:** src/local-ocr-evidence.ts expone buildLocalOcrPageEvidence y assessPdfPagesForOcr. Añade un sidecar por página con hashes de PDF/raster/modelo, página original, resolución, DPI, rotación, cajas de bloques/líneas/palabras, texto UTF-16, idioma BCP 47, script ISO 15924, dirección y orden explícito.
- **Confianza:** separa puntuación nativa del motor de confianza calibrada. Un score conserva rango y métrica, sin interpretarse como probabilidad. La confianza calibrada requiere perfil, corpus, método, idioma, muestras y métrica; el módulo conserva la declaración, pero no certifica su validez científica.
- **Integridad:** valida rangos, extractos, pares sustitutos, orden, geometría, hashes, IDs, perfiles, idioma y presupuestos. Las páginas con todas las regiones omitidas se marcan parciales con advertencia. La salida es inmutable sin congelar los objetos de entrada.
- **Duplicados:** comparación solo de línea completa tras NFC/espacios/mayúsculas; marca posible coincidencia con texto digital de la misma página, pero no elimina ni fusiona ninguna salida.
- **Evaluación de OCR:** página sin texto digital requiere inspección de imagen; página con texto digital mantiene cobertura de imágenes desconocida. No se asume que las páginas con texto no necesitan OCR ni que las páginas sin texto son necesariamente escaneos.
- **Archivos:** añadido src/local-ocr-evidence.ts, tests/local-ocr-evidence.test.mjs, docs/LOCAL_OCR_EVIDENCE_MODEL.md; actualizado src/index.ts, estado, plan y backlog técnico.
- **Validación local:** Node 22.16.0 / TypeScript 5.8.3; typecheck, build y 175/175 pruebas combinadas en el harness parcial (36 OCR + 139 anteriores). No representa el paquete íntegro ni verifica TypeScript ^5.9.3.
- **Límite decisivo:** no se ha implementado ni integrado ningún reconocedor OCR ni rasterizador. El contrato exige que el futuro backend demuestre ejecución local; la etiqueta local es metadato y no prueba por sí sola el aislamiento. El snapshot remoto pasa a 239 pruebas definidas, no ejecutadas juntas.


## 2026-11-29 — ING-014: auditoría de límites de grafemas Unicode

- **Implementación:** `auditGraphemeBoundaries` calcula límites Unicode extendidos en offsets UTF-16, asociados a proyecto/documento/revisión. `isGraphemeBoundary` e `isSafeGraphemeRange` permiten detectar cortes de marcas combinantes, emoji ZWJ, banderas y CRLF.
- **Límites:** 4 Mi unidades UTF-16 y 2.000.000 de grafemas por operación; no normaliza ni modifica la fuente; rechaza UTF-16 malformado y no devuelve tabla parcial. Usa `Intl.Segmenter` sin dependencias adicionales.
- **Pruebas focalizadas:** 11/11 aprobadas en harness aislado con Node 22.16.0, ICU 77.1 y TypeScript global 5.8.3. No es la suite completa ni verifica TypeScript `^5.9.3`.
- **Cobertura parcial:** la segmentación depende de ICU/runtime; falta corpus por escritura y política de versionado/reproducción Unicode. No valida por sí sola palabras, oraciones, idioma ni los 30 idiomas.
- **Documentación:** `docs/UNICODE_GRAPHEME_AUDIT.md`; ID `ING-014` en inventario y backlog. La suite estática del área 1 suma 250 casos en doce archivos, no ejecutados conjuntamente.


## 2026-11-29 — ING-015: normalización Unicode reversible

- **Capacidad inicial:** proyección NFC/NFD separada del texto fuente, con tablas emparejadas de límites UTF-16 por grafema. El manuscrito original no se modifica.
- **Correspondencia:** convierte offsets y rangos en ambas direcciones solo cuando los extremos son límites exactos de grafema; rechaza offsets interiores. Comprueba que normalizar grafemas por separado produce exactamente la misma salida que normalizar el texto global; si difiere, devuelve `unavailable` en lugar de mapear de forma ambigua.
- **Persistencia:** se añadió `restoreReversibleNormalizationProjection` para validar esquema, identidad, forma normalizada, cobertura y orden estricto de límites tras JSON; congela la proyección restaurada para búsquedas binarias O(log n). El anfitrión debe asociarla a la revisión fuente correcta; el mapa por sí solo no contiene una copia ni un hash del manuscrito.
- **Límites:** fuente 1 Mi unidades UTF-16; salida 4 Mi; 1.000.000 grafemas; solo NFC/NFD; NFKC/NFKD rechazadas. Uso de Intl.Segmenter sujeto a ICU/runtime.
- **Archivos:** `src/reversible-unicode-normalization.ts`, exportación en `src/index.ts`, `tests/reversible-unicode-normalization.test.mjs`, `docs/REVERSIBLE_UNICODE_NORMALIZATION.md`. Registrado como `ING-015` en inventario y backlog.
- **Pruebas focalizadas:** typecheck y build aislados con TypeScript global 5.8.3; 16/16 pruebas en Node.js 22.16.0. La comprobación se hizo en harness temporal reconstruido a partir de la implementación y sus escenarios; no es un checkout completo del paquete.
- **Estado:** parcial. La suite total del área contiene ahora 266 casos definidos en trece archivos, sin ejecución conjunta. TypeScript `^5.9.3`, CI de `1/**`, corpus por escritura, huella de versión ICU y conexión al gestor de revisiones siguen pendientes. Esta implementación no valida por sí sola ninguno de los 30 idiomas.


## 2026-11-29 — LNG-007: perfil de escritura y dirección por bloque

- **Capacidad:** `profileUnicodeScriptAndDirection` cuenta letras por 13 scripts Unicode/ISO 15924: Latn, Cyrl, Grek, Arab, Hebr, Hani, Hira, Kana, Hang, Deva, Beng, Thai y Taml. Informa escritura única, mixta, no clasificada o sin letras; dirección de letras fuertes LTR/RTL/mixta/neutral; primera dirección fuerte; controles Bidi_Control; conteos y rango UTF-16 del bloque.
- **Separación idioma/escritura:** devuelve siempre `language.tag = "und"`. El alfabeto no decide idioma: no distingue p. ej. español/portugués/inglés en Latin, árabe/urdu/persa en Arabic, ni chino/japonés cuando solo hay Han.
- **Procedencia y seguridad:** exige projectId/documentId/revision/blockId/startUtf16, puede validar longitud total del documento, rechaza pares sustitutos aislados, overflow, rango fuera del documento y bloques mayores de 256 Ki unidades UTF-16. Salida inmutable y serializable.
- **Dirección:** heurística de primera letra reconocida y conteos de scripts fuertes. No implementa Unicode Bidirectional Algorithm completo ni resuelve maquetación vertical; no se usa para reordenar texto.
- **Archivos:** `src/unicode-script-profile.ts`; exportado por `src/index.ts`; pruebas `tests/unicode-script-profile.test.mjs`; documento `docs/UNICODE_SCRIPT_PROFILE.md`; inventario y backlog ING/LNG actualizados; se añadió nota de cobertura parcial a `docs/MATRIZ_COBERTURA_30_IDIOMAS.md`.
- **Validación focalizada:** Node.js 22.16.0 / ICU 77.1 / TypeScript global 5.8.3; `tsc --noEmit`, build y 17/17 pruebas en harness aislado que replica módulo y fixtures. No equivale a `npm test` del paquete completo ni verifica TS `^5.9.3`.
- **Estado lingüístico:** LNG-007 parcial. LANG-02 (detección de idioma/variante/mezcla) permanece PENDIENTE. No se certifica ningún idioma de los 30 por esta implementación.
- **Conteo estático del paquete:** 308 casos en quince archivos; no ejecutados juntos.


## 2026-11-29 — LNG-008: perfil agregado desde el documento canónico

- **Capacidad:** `profileCanonicalDocumentScripts` consume `CanonicalTextDocumentModel` y recorre `structure.readingOrder`. Perfila nodos terminales con su ID, tipo, offsets UTF-16, revisión y fuente literal; omite separadores e incluye ítems de lista una sola vez en lugar de volver a perfilar el contenedor.
- **Resumen:** agrega conteos por escritura, letras no clasificadas, dirección observada, primera dirección fuerte, unidades procesadas y omitidas. Cada bloque conserva su resultado LNG-007. El idioma permanece `und`.
- **Validación:** rechaza versiones inválidas, UTF-16 malformado, IDs/rangos/extractos inconsistentes, nodos duplicados, jerarquía corrupta, nodos no conectados y orden de lectura incompleto o solapado.
- **Límites:** 25.000 bloques predeterminados / 100.000 máximo; 16 Mi unidades UTF-16 por operación; 256 Ki por bloque; 1.000 detalles de omisión antes de resumir el exceso. El modelo recibido no supera 64 Mi unidades UTF-16 ni 1.000.000 de nodos.
- **Archivos:** `src/canonical-document-script-profile.ts`; exportación en `src/index.ts`; `tests/canonical-document-script-profile.test.mjs` (25 pruebas definidas); `docs/CANONICAL_DOCUMENT_SCRIPT_PROFILE.md`; inventario, backlog, matriz, plan y propuesta CI actualizados.
- **Estado de pruebas:** las 25 pruebas nuevas están definidas, **no ejecutadas**. No se ejecutó `npm test` del paquete porque no hay checkout local y el entorno no pudo resolver GitHub para clonarlo. El workflow existente no incluye cambios bajo `1/**`; se documentó la propuesta sin modificar archivos externos.
- **Estado de capacidad:** LNG-008 parcial. El API consume el modelo canónico actual TXT/Markdown; EPUB/DOCX/PDF/OCR todavía requieren adaptadores al mismo contrato. LANG-02 y la cobertura real de los 30 idiomas siguen pendientes.


## 2026-11-29 — LNG-009: perfil agregado desde el libro canónico

- **Capacidad:** `profileCanonicalBookScripts` consume `CanonicalBookModel` más sus documentos canónicos y sigue exclusivamente `structure.readingOrder`. Admite directamente `{ book, documents }` (EPUB/libros multi-documento) y `{ book, document }` (DOCX/PDF).
- **Integridad:** valida raíz, árbol, jerarquía permitida, nodos únicos, preorden, orden de lectura, métricas y correspondencia exacta de proyecto/documento/revisión/raíz/estado/formato/longitud de cada `documentRef`.
- **Agregación:** combina scripts, letras no clasificadas, flujo direccional, primera dirección y alcance de esa señal; separa documentos parciales ya en fuente de perfiles parciales por presupuesto/estructura. El idioma permanece `und`.
- **Presupuestos de libro:** 2.000 documentos predeterminados (100.000 máximo), 25.000 bloques (100.000 máximo), 64 Mi unidades UTF-16 (100 Mi máximo), 500.001 nodos de libro y 10.000 detalles de omisión. Reutiliza el límite interno de 256 Ki por bloque.
- **Archivos:** `src/canonical-book-script-profile.ts`; exportación pública y tipos en `src/index.ts`; `tests/canonical-book-script-profile.test.mjs` (27 casos definidos); `docs/CANONICAL_BOOK_SCRIPT_PROFILE.md`; inventario, backlog y matriz actualizados.
- **Estado de pruebas:** 25 casos nuevos definidos, no ejecutados. No se pudo clonar el checkout actual por fallo DNS al resolver `github.com`; no se declara typecheck/build ni pruebas de esta tanda.
- **Alcance real:** consume texto canónico derivado por adaptadores, pero no sustituye page-breaks, coordenadas ni referencias markup existentes. No produce perfiles por página/área OCR; OCR local real y LANG-02 siguen pendientes.
- **Conteo estático:** 333 pruebas en 16 archivos; no ejecutadas en conjunto.


## 2026-11-29 — LNG-010: perfil de escritura por página y referencia espacial PDF

- **Capacidad:** `profileCanonicalPdfPagesAndSpatialText` consume directamente `CanonicalPdfImportResult`. Perfila el texto completo de cada página y, como capa independiente, cada referencia espacial proporcionada por el lector PDF.
- **No duplica conteos:** scripts, letras y dirección agregados del documento se obtienen solo desde perfiles de página. Los fragmentos de referencias espaciales se conservan como evidencia contextual, no se vuelven a sumar al agregado.
- **Procedencia:** conserva offsets UTF-16 absolutos, página, dimensiones, rotación, estimación de columnas, línea, objeto de contenido, fuente, rectángulo, tamaño de fuente y coordinateSpace. Verifica extractos literales, continuidad de páginas, orden de referencias, rangos y límites.
- **Identidad:** confirma correspondencia entre el documento canónico, el libro PDF y el documentRef; contempla solo la promoción controlada a parcial ya usada por el adaptador cuando el resultado exterior también es parcial.
- **Presupuestos:** 5.000 páginas y 50.000 referencias por defecto; 64 Mi unidades UTF-16 compartidas por página + referencias; máximos 20.000 páginas, 1.000.000 referencias y 100 Mi unidades. Se hereda el máximo de 256 Ki por texto individual.
- **Ámbitos no mezclados:** anotaciones y AcroForm conservan sus offsets locales y se informan como auxiliares no perfilados. El módulo no inventa páginas ni regiones, no resuelve columnas y no realiza OCR.
- **Archivos:** `src/canonical-pdf-script-profile.ts`; API/tipos exportados en `src/index.ts`; `tests/canonical-pdf-script-profile.test.mjs` (31 casos definidos); `docs/CANONICAL_PDF_SCRIPT_PROFILE.md`; inventario, backlog, matriz, estado y plan actualizados.
- **Pruebas:** 31 escenarios definidos para páginas, RTL/mixto, referencias espaciales, offsets Unicode, límites, fuentes parciales, sidecars y corrupción adversarial. No se ejecutaron; typecheck/build y suite integrada siguen pendientes.
- **Estado:** LNG-010 parcial. Solo PDF digital con texto y referencias espaciales del lector; PDF escaneado/OCR, UBA/layout completo, detector de idioma y validación de 30 idiomas siguen pendientes.
- **Conteo estático:** 361 pruebas en diecisiete archivos; no ejecutadas en conjunto.


### Endurecimiento adicional LNG-010 — cobertura y validación profunda

Se integró el validador de `CanonicalTextDocumentModel` antes de procesar páginas, con presupuesto cero de bloques, para detectar estructura, raíz, offsets, cobertura y métricas `covered/uncovered` corruptas. Se endureció el rechazo de shapes con propiedades ausentes y la validación geométrica/UTF-16 de referencias auxiliares.

El resultado publicaba `coverage.auxiliaryContentCoverageComplete` como falso siempre que hubiera sidecars. La nueva implementación perfila anotaciones y AcroForm: devuelve perfiles separados por bloque/referencia, preserva offsets UTF-16 locales (incluidos campos documentales de página 0), expone contadores/cobertura auxiliar y comparte el presupuesto total de trabajo con el texto de páginas/referencias del cuerpo. La suite contiene 36 escenarios y quedó validada por CI #46467134816 (Área 1 538/538, Área 2 495/495, Área 3 887/887, integración 20/20).


## 2026-11-30 — ING-016: perfil Unicode granular de la evidencia OCR

Se incorpora el perfil de escritura/dirección para bloque, línea y token OCR, con offsets UTF-16 absolutos, claims contrastados, presupuestos compartidos y cobertura por granularidad. Se añaden 20 pruebas definidas, aún no ejecutadas. Se conserva language = und: scripts no equivalen a idioma. El contenedor tiene Node 22.16.0, npm 10.9.2 y TypeScript global 5.8.3; la clonación de GitHub falla por DNS, por lo que no se ejecutaron typecheck/build/npm test. ING-016 permanece parcial.


### Validación CI ING-016 — 2026-11-30

- Workflow: Cross-area contract integration.
- Commit probado: ef69af2b70e641b6b0e5b2e18aef29f664976efe.
- Resultado global: **success**. Typecheck/build de las áreas 1, 2 y 3: success.
- Área 1: **386 pass / 0 fail**.
- Área 2: 421 pass / 0 fail.
- Área 3: 622 pass / 0 fail.
- Integración cruzada: 14 pass / 0 fail.
- Run: 46348822073.
- Interpretación: el perfil ING-016, sus 20 casos y el paquete de ingesta quedaron validados en este snapshot. La cobertura integral de OCR sigue parcial: el módulo no incluye rasterizador ni reconocedor local y no detecta idioma/variante.


## Validación integrada actual — 2026-11-30

- **Workflow:** [Cross-area contract integration #46349113256](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349113256).
- **Commit probado:** `2ee131b62ebfcaed7aadc477a8499a9eb4e9161d6`.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Suite Área 1:** **386/386 aprobadas**, 0 fallidas.
- **Integración 1→2→3:** **14/14 aprobadas**.
- El perfil de escritura OCR permanece limitado a scripts Unicode explícitamente reconocidos; un script no incluido se informa como no clasificado, no como idioma.


## Revalidación posterior — 2026-11-30

- Workflow [Cross-area contract integration #46349421147](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349421147), commit de código `745c1cc3130fa555c2d5b9365aed86e6fdaa2df2`.
- Typecheck/build de las tres áreas aprobados.
- Área 1: **390/390** pruebas aprobadas; Área 2: 421/421; Área 3: 639/639.
- Integración real 1→2→3: **14/14** aprobadas.


## Revalidación vigente — 2026-11-30

- Workflow completo [#46350028099](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350028099): typecheck/build 1/2/3 aprobados.
- Área 1: **391/391** pruebas aprobadas; Área 2 421/421; Área 3 650/650.
- Integración 1→2→3: **14/14** aprobadas.


## Benchmark streaming — última revalidación CI #46350028099

- **Commit validado:** 10bacec52ed22527d769f3f687bb73dfa62e3e6e.
- **Resultado:** typecheck/build 1/2/3 aprobados; Área 1 391/391; Área 2 421/421; Área 3 650/650; integración 14/14.
- **ASCII 16 MiB:** 753,229 ms, 21,24 MiB/s, RSS muestreado 75.780.096 B, heap 6.587.664 B.
- **ASCII 64 MiB:** 2.898,836 ms, 22,08 MiB/s, RSS 133.005.312 B, heap 9.587.440 B.
- **UTF-8 mixto 16 MiB:** 199,361 ms, 80,26 MiB/s; se conservaron 11.534.336 unidades UTF-16 con fragmentos de 65.535 bytes; RSS 133.398.528 B, heap 8.460.904 B.
- **Consumidor lento 1 MiB:** 78,393 ms, 12,76 MiB/s; callback medio 1,008 ms, máximo 1,317 ms; RSS 133.398.528 B, heap 7.340.016 B.
- En todos los escenarios: máximo de un fragmento de entrada pendiente, cero pendientes al terminar y rangos byte/UTF-16 contiguos. La variación entre runs confirma que son mediciones puntuales del runner, no compromisos de rendimiento.


## Último snapshot completo — 2026-11-30

- CI [#46350191765](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350191765): typecheck/build 1/2/3 aprobados; Área 1 **391/391**, Área 2 421/421, Área 3 651/651; E2E 1→2→3 **14/14**.


## ING-018 — estado de implementación y validación pendiente

Se añadió cursor serializable ligado a proyecto/documento/revisión, longitud y SHA-256 declarado; almacena codificación/BOM, byte absoluto siguiente, UTF-16 absoluto siguiente e índice de fragmento. Se exporta por src/index.ts y se adjuntan siete pruebas nuevas. La capa de carga debe calcular/verificar el hash y entregar el iterador ya posicionado; el lector valida identidad y estructura, pero no calcula el hash ni firma el cursor. El total estático pasa a 398 casos en 19 archivos. CI del nuevo snapshot pendiente; el último resultado aprobado antes de ING-018 fue 391/391 (#46350028099).


## Snapshot más reciente — 2026-11-30

- CI completo [#46350594161](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46350594161): typecheck/build 1/2/3 aprobados.
- Área 1 **398/398**, Área 2 434/434, Área 3 669/669; E2E 1→2→3 **14/14**.


## ING-019 — estado de implementación y validación

Se añadió readTextDocumentStreamFromRangeSource con interfaz TextDocumentStreamRangeSource: readRange(offset, longitud, signal) y close opcional. El adaptador alimenta el lector incremental desde el byte absoluto de inicio o desde el cursor de ING-018, admite rangos parciales, rechaza lecturas que exceden el rango y comprueba truncamiento mediante longitud/identidad completa. El recurso se cierra una vez tras éxito, fallo o cancelación; también se intenta liberar cuando una validación previa rechaza una fuente cuyo contrato mínimo ya fue aceptado. La identidad se copia antes de la lectura para evitar mutaciones concurrentes.

Nueve pruebas focalizadas cubren rangos parciales, reanudación, truncamiento, rangos sobredimensionados, error de consumidor/origen, cancelación, límites, fallo en validación previa y cierre que lanza undefined. En CI #46351747614, commit e88eaaf12807823a9b5a490562f82759c7f7a67e, typecheck/build de las áreas 1/2/3 aprobados; área 1 407/407, área 2 444/444, área 3 706/706 e integración 14/14. La validación cubre el contrato con fuentes de prueba; la conexión a storage real y su verificación de hash/seek siguen pendientes.


## 2026-11-30 — ING-019: robustez de errores y limpieza de fuentes por rangos

Se corrigió la detección del fallo de `close()` en `readTextDocumentStreamFromRangeSource`: ahora se usa un indicador booleano independiente del valor lanzado. Esto evita que un `throw undefined` o un rechazo de promesa con `undefined` se interprete erróneamente como cierre satisfactorio. El resultado informa `range-source-close-failed` y conserva el progreso alcanzado.

Se añadieron dos regresiones a `tests/text-document-stream-reader.test.mjs`: (1) `readRange` falla y el recurso se cierra exactamente una vez; (2) `close` rechaza con `undefined` y el adaptador informa el error de limpieza con bytes recibidos/consumidos correctos. El inventario estático esperado pasa de 405 a **407 pruebas en 19 archivos**. Validación CI completada en #46351747614: typecheck/build 1/2/3 aprobados; Área 1 407/407, Área 2 444/444, Área 3 706/706 e integración 14/14.


## 2026-11-30 — ING-020: fuente nativa para Blob/File local

Se añadió `createBlobTextDocumentRangeSource(blob, identity)` para conectar archivos locales `Blob`/`File` al adaptador genérico ING-019. La fábrica comprueba que la identidad sea válida y que el tamaño de Blob coincida exactamente con `byteLength`; cada lectura usa `Blob.slice(...).stream()` y materializa solo el rango solicitado, con máximo de 1 MiB. No carga el archivo completo en memoria ni incorpora dependencias externas.

La lectura valida offsets y límites, escucha AbortSignal y cancela el stream del rango al abortar. El método `close` es no-op porque Blob/File no expone un descriptor que requiera liberación; los lectores por rango sí liberan su lock en cada solicitud. No se calcula SHA-256: el cargador debe mantener la identidad/hash verificable.

Se exportó la fábrica desde `src/index.ts` y se agregaron tres pruebas: lectura local con BOM/UTF-8 y bloques acotados, reanudación desde cursor absoluto y rechazo de identidad/offsets inválidos más señal abortada. El total del paquete queda en **410 pruebas aprobadas en 19 archivos**. En CI #46352295987, commit `5e9bbc1fb208922449e97103f6934440fdabe239`, pasaron typecheck/build de las áreas 1/2/3; Área 1 410/410, Área 2 446/446, Área 3 725/725 e integración cruzada 14/14. La fuente Blob/File queda validada con fuentes Blob de prueba; la integración del selector de archivos del host y la verificación SHA-256 externa siguen pendientes.


## 2026-11-30 — ING-021: fuente de rangos para FileHandle Node/Electron

Se implementó `createNodeFileHandleTextDocumentRangeSource(fileHandle, identity, options)` sin importar módulos ni tipos de Node en el paquete. El anfitrión abre el archivo y entrega el descriptor ya abierto; el adaptador valida el resultado de `stat()`, exige archivo regular y tamaño idéntico a `identity.byteLength`, y usa `read(buffer, 0, length, position)` con posición absoluta. Esto no cambia el cursor compartido del descriptor ni abre rutas desde el paquete de ingesta.

Por defecto el adaptador toma propiedad del descriptor y lo cierra al completar o rechazar la operación; `closeOnFinish: false` deja el cierre en manos del anfitrión. Las lecturas cortas son válidas y se continúan en el offset siguiente. El cargador sigue siendo responsable de comprobar el proyecto/documento/revisión y calcular SHA-256 real; esta fábrica no calcula ni verifica el hash.

Se añadieron seis pruebas: archivo temporal real con UTF-8/BOM, reanudación después de cerrar y reabrir, lectura parcial sin saltos de bytes, rechazo de directorios/tamaño distinto con cierre, modo de propiedad del anfitrión y AbortSignal previo a la lectura. Total estático esperado: **416 pruebas en 19 archivos**. En CI #46353080692, commit `936d405cab207071187f445b6ffe734721eed39f`, pasaron typecheck/build 1/2/3, Área 1 416/416, Área 2 446/446, Área 3 746/746 e integración cruzada 14/14.

**Limitación importante:** la API posicional nativa `FileHandle.read` no acepta AbortSignal. Se comprueba la señal antes y después de cada lectura, pero una operación nativa ya pendiente no se puede interrumpir por esta interfaz; el cierre puede esperar a que termine.


### Validación CI de ING-021 — 2026-11-30

El workflow [Cross-area contract integration #46353080692](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46353080692) finalizó en SUCCESS sobre el commit `936d405cab207071187f445b6ffe734721eed39f`. Typecheck/build aprobados en las tres áreas; Área 1 416/416, Área 2 446/446, Área 3 746/746 e integración 14/14. El workflow usa un FileHandle real de Node sobre archivos temporales y mocks controlados para lecturas parciales y propiedad del descriptor. La integración con el selector/cargador del anfitrión y la comprobación SHA-256 de extremo a extremo siguen pendientes.


## 2026-11-30 — ING-022: verificación SHA-256 del descriptor antes de ingesta

Se añadió src/sha256.ts con Sha256, algoritmo incremental propio y sin dependencias. El estado y buffer internos son constantes (bloque de 64 bytes y 8 palabras); la entrada se consume por fragmentos y no se acumula el libro completo para calcular el digest.

Se añadió createVerifiedNodeFileHandleTextDocumentRangeSource. La fábrica calcula SHA-256 del archivo completo por lecturas posicionales del mismo descriptor antes de devolver una fuente. El tamaño de bloque de verificación predeterminado es 256 KiB, configurable hasta 1 MiB, sujeto al máximo de fuente del paquete. Un SHA-256 real que no coincide con la identidad declarada provoca rechazo antes de entregar texto.

También se comparan size, dev, ino, mode, mtimeMs y ctimeMs antes/después de verificar, y alrededor de cada rango posterior. La fuente no es un snapshot inmutable: estas comprobaciones detectan cambios ordinarios, pero no pueden impedir ni demostrar la imposibilidad de una mutación hostil que restaure metadatos. El host debe restringir escrituras concurrentes o usar una copia/snapshot protegido.

La opción closeOnFinish mantiene la semántica de propiedad de ING-021; un fallo de verificación cierra el descriptor por defecto. AbortSignal cancela entre lecturas, no una operación nativa ya pendiente.

Se agregaron seis pruebas de algoritmo SHA-256 y siete pruebas de la fábrica verificada. Total estático esperado: **429 pruebas en 20 archivos**. Typecheck/build/CI del nuevo snapshot pendientes.


## 2026-11-30 — ING-022 validado por CI

La implementación SHA-256 incremental y la fábrica createVerifiedNodeFileHandleTextDocumentRangeSource pasaron la ejecución completa [Cross-area contract integration #46354259322](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46354259322), con commit de tests 7fe01488edf588dfee7b9a21296b059d15ba4775: typecheck/build de las áreas 1, 2 y 3 aprobados; Área 1 429/429, Área 2 446/446, Área 3 778/778 e integración cruzada 14/14. Los benchmarks completaron sus cuatro escenarios con máximo de un fragmento de entrada pendiente y cero al terminar.

La validación prueba el algoritmo mediante vectores y comparación con node:crypto, además de archivos temporales reales en Node. No acredita aún el flujo del selector/cargador de la aplicación anfitriona. Las comprobaciones de metadatos detectan mutaciones ordinarias, pero no sustituyen un snapshot inmutable; el host debe impedir escrituras concurrentes o usar copia protegida.


## 2026-11-30 — ING-022: extensión SHA-256 verificada a Blob/File

Se amplió la verificación de identidad a fuentes web. La nueva fábrica createVerifiedBlobTextDocumentRangeSource calcula el SHA-256 real antes de devolver la fuente por rangos, reutilizando Sha256 de src/sha256.ts. El hash se calcula en porciones de Blob.slice(...).stream(), 256 KiB por defecto y hasta 1 MiB configurable; no materializa el archivo completo con arrayBuffer().

Valida identidad y longitud, comprueba que cada porción se recibió completa, rechaza EOF/truncamiento y compara el digest real con identity.sha256. Admite Blob vacío con su digest correcto. AbortSignal se consulta entre porciones y cancela el lector de la porción activa; no puede interrumpir una lectura de Blob ya pendiente.

Se añadieron cinco pruebas: hash correcto con BOM/UTF-8, hash falso, archivo vacío, tamaño distinto y cancelación/límite de bloque. El total esperado pasa de 429 a **434 pruebas en 20 archivos**. La variante FileHandle sigue validada por CI #46354259322; la ampliación Blob queda pendiente de typecheck/build/CI.


## 2026-11-30 — ING-022: SHA-256 verificado para Blob/File aprobado por CI

La variante web `createVerifiedBlobTextDocumentRangeSource` comparte Sha256 con la variante FileHandle y calcula el digest real por porciones `Blob.slice(...).stream()` (256 KiB por defecto, máximo 1 MiB), antes de entregar la fuente por rangos. No usa `arrayBuffer()` sobre el archivo completo. Se añadieron cinco pruebas: hash correcto BOM/UTF-8, hash falso, Blob vacío, tamaño inconsistente y cancelación/límite.

CI [#46354792749](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46354792749), commit `45f9077cdefdd2b356f1c34525f5351fe0865cf0`: typecheck/build 1/2/3 aprobados; Área 1 **434/434**, Área 2 **447/447**, Área 3 **788/788**, integración **15/15**. Los cuatro benchmarks mantuvieron como máximo un fragmento de entrada pendiente y cero al finalizar.

La validación usa un Blob controlado en pruebas y no sustituye la integración del selector/cargador real de la aplicación anfitriona. Blob/File se trata como contenido inmutable según su API; el host sigue responsable de verificar permisos y elegir la revisión correcta.


## 2026-11-30 — LNG-001: catálogo inicial de 30 idiomas y variantes BCP 47

Se añadió `src/language-catalog.ts` con catálogo inmutable y versionado (`LANGUAGE_CATALOG_VERSION = 1.0.0`) para los 30 idiomas del objetivo del proyecto. Cada entrada declara etiqueta base, nombre en español/nativo, escrituras de referencia, dirección predeterminada y una lista curada de variantes regionales/por script.

`resolveLanguageTag` resuelve etiquetas conocidas sin diferenciar mayúsculas/minúsculas, devuelve la forma canónica registrada y distingue idioma base, variante registrada, idioma no catalogado, variante no registrada y forma de etiqueta fuera del subconjunto admitido. No reduce una variante desconocida al idioma base. `und` y `mul` permanecen como estados especiales. El parser de esta versión acepta el subconjunto `language[-Script][-REGION]`; extensiones, subetiquetas privadas, extlang y variantes más complejas BCP 47 quedan explícitamente pendientes.

Se añadieron 15 pruebas del catálogo y una prueba transversal que resuelve todas las variantes registradas, para **16 casos nuevos**. Total del área 1: **450/450 pruebas aprobadas en 22 archivos** en CI #46355699177; typecheck/build 1/2/3 e integración cruzada 15/15 también aprobaron. El catálogo no detecta idioma, no traduce y no acredita cobertura operativa de ninguno de los 30 idiomas; el perfil de escritura sigue sin inferir el idioma.


## 2026-11-30 — LNG-001 catálogo inicial validado por CI

El catálogo versionado de 30 idiomas y variantes curadas BCP 47 pasó la ejecución [Cross-area contract integration #46355699177](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46355699177), sobre el commit de corrección de test `96ae670e3efebae174948be566f90323714c269a`. Typecheck/build 1/2/3 aprobados; área 1 **450/450**, área 2 **447/447**, área 3 **805/805**, integración cruzada **15/15**.

LNG-001 queda validado como catálogo/registro inicial, no como detección de idioma ni como soporte operativo de los 30 idiomas. El resolver acepta una allowlist curada y el subconjunto `language[-Script][-REGION]`; no pretende implementar todo BCP 47. Variantes no registradas se rechazan sin fallback. `und`/`mul` permanecen diferenciados. Detección calibrada por bloque, variantes inferidas desde el texto, segmentadores específicos, OCR y cobertura de cada operación continúan pendientes.


## 2026-11-30 — LNG-002: perfiles runtime versionados por idioma

Se añadió `src/language-runtime-profile.ts`, con perfiles declarativos versión 1.0.0 para los 30 idiomas base del catálogo LNG-001. Cada perfil conserva los locales registrados, scripts y dirección de referencia, y documenta normalización, segmentación estructural/lingüística, puntuación, transliteración, tipografía, recursos y licencias.

La fuente nunca se muta; NFC/NFD solo se permiten como proyecciones reversibles con mapas UTF-16. Los bloques estructurales TXT/Markdown se identifican como genéricos; palabras, oraciones, cláusulas y diálogo permanecen no implementados. La puntuación se conserva literalmente; transliteración, reglas locale, métricas de fuentes y recursos lingüísticos no se declaran disponibles. Se enumeran necesidades pendientes para CJK/Thai, scripts mixtos y RTL.

Se añadieron 16 pruebas de perfiles, variantes, estados `und`/`mul`, políticas, ausencias explícitas, serialización e inmutabilidad. Total esperado: **466 pruebas en 24 archivos**. Typecheck/build/CI pendientes. LNG-002 queda parcial: el manifiesto está implementado, no los motores lingüísticos que describe.


## 2026-11-30 — Corrección de regresión en validación LNG-002

La CI [#46356736809](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46356736809) completó typecheck/build de las áreas 1, 2 y 3. Las suites de Área 2 (449/449), Área 3 (814/814) y la integración cruzada (15/15) pasaron; Área 1 registró **465/466** por un único falso positivo en `tests/language-runtime-profile.test.mjs`.

**Causa:** la expresión regular `/Map|Set|undefined/` se ejecutaba sobre el JSON serializado y encontraba la subcadena `Map` en la propiedad válida `offsetMapModule`. No se detectó una instancia de Map ni un dato no serializable en los perfiles.

**Corrección aplicada:** la prueba inspecciona recursivamente los valores runtime, sus tipos y prototipos; rechaza instancias Map/Set/Date/RegExp, undefined, funciones, símbolos, bigint y números no finitos. También verifica que la serialización sea determinista y que `JSON.parse(JSON.stringify(profiles))` conserve la estructura.

**Estado:** código de prueba corregido; revalidación pendiente. El número esperado permanece en 466 casos. No se marca LNG-002 como validado hasta que una CI posterior del mismo snapshot apruebe typecheck/build y 466/466.


## 2026-11-30 — Segunda corrección de LNG-002: sintaxis de la prueba

La CI [#46359366260](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46359366260) aprobó typecheck/build de las tres áreas, Área 2 (449/449), Área 3 (814/814) e integración cruzada (15/15). La suite de Área 1 falló antes de ejecutar los tests de LNG-002 porque `language-runtime-profile.test.mjs` contenía un literal de cadena partido por un template literal anidado durante la edición (`SyntaxError: Invalid or unexpected token` en la línea 152).

Se reemplaza el bloque completo por una versión sin interpolaciones ni template literals anidados. La inspección recursiva mantiene las comprobaciones de tipos no serializables, prototipos planos, determinismo y round-trip JSON. Este commit aún necesita una nueva CI; no se considera resuelta la regresión hasta obtener 466/466.


## 2026-11-30 — Saneamiento final de pruebas LNG-002

Historial de revalidación del test de serialización:
- CI #46356736809: 465/466; falso positivo al buscar `/Map|Set|undefined/` en el JSON completo, porque `offsetMapModule` es una propiedad de texto válida.
- CI #46359366260: typecheck/build 1/2/3 aprobados, pero import del test falló por `SyntaxError: Invalid or unexpected token` debido a una cadena partida en una edición generada.
- CI #46359537303: typecheck/build 1/2/3 aprobados, pero Node encontró `SyntaxError: Unexpected token ')'` en la línea 216 por una cola duplicada después de la última prueba original.

Se sanea el archivo sobre la punta actual de `main`: 16 declaraciones `test()`, comprobación recursiva de objetos/valores JSON planos, rechazo de tipos runtime no permitidos, determinismo y round-trip JSON. Se conservan todas las pruebas originales; el número esperado del paquete sigue siendo 466.

**Estado:** corrección publicada; nueva CI pendiente. No marcar LNG-002 como validado hasta tener typecheck/build y 466/466 en un mismo SHA.


## 2026-11-30 — Validación integrada de LNG-002 y estado de áreas

La CI [#46359850663](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46359850663), sobre el commit `62d15dfb9eb74eb49a6533b5d89b229a765ef097`, aprobó typecheck/build de 1/2/3; Área 1 **466/466**, Área 2 **463/463** e integración cruzada **18/18**. La suite de Área 3 terminó **830/835** por cinco fallos dentro de sus adaptadores de hallazgos, no en esta carpeta: cuatro aserciones esperaban que `partial.limitations.length` fuese mayor que `complete.limitations.length`, y una prueba de desarrollo recibió `ReferenceError: convert is not defined`. No se modificó Área 3.

**Resultado propio:** LNG-002 queda validado como manifiesto declarativo e inmutable para los 30 idiomas, con API de listado/resolución y serialización JSON comprobada. Su campo `readiness` sigue siendo `metadata-only`; las detecciones de idioma/variante, la segmentación lingüística CJK/Thai/RTL, las reglas específicas, transliteración, recursos y evaluación por idioma continúan pendientes.

**Siguiente tarea:** LNG-003 — diseñar e implementar detección conservadora de idioma, variante y mezcla por documento/bloque/segmento, con evidencia, calibración y abstención; no convertir script en idioma ni aceptar códigos como prueba de soporte.


## LNG-003A — preclasificador de candidatos lingüísticos

Se añade `src/language-evidence-candidates.ts` y la API pública `collectLanguageEvidenceCandidates(input)`. Reúne compatibilidad de escritura desde el perfil Unicode existente y coincidencias de marcadores léxicos internos. Conserva spans literales y offsets UTF-16 absolutos, límites de texto/tokens/evidencias, salida determinista y candidatos en orden reproducible.

La operación no asigna idioma ni variante: `language.tag` siempre es `und`; los conteos no son probabilidades. La lista inicial contiene marcadores curados para las 30 lenguas sin integrar corpus ni dependencias externas. Estado: parcial hasta validar CI y ampliar cobertura/calibración.


### Revisión inicial de LNG-003A — CI #46361213848

Typecheck/build de 1/2/3 aprobados. Área 1 ejecutó 477 pruebas: 476 aprobadas y una falla en la expectativa del test de marcadores españoles, que esperaba cinco señales distintas donde el inventario curado presente en el módulo produce cuatro para la frase usada. No falló la lógica de offsets, scripts compartidos, límites ni serialización. Área 2 473/473, Área 3 841/841 e integración 18/18 aprobaron. Se ajusta la expectativa a cuatro señales explícitas; el módulo se mantiene sin cambios. La nueva CI debe revalidar 477/477.


### Resultado de validación LNG-003A — 2026-11-30

CI [#46361396493](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46361396493), commit `93bd66c441bd54665d196c2261245285e89acb7c`: typecheck/build 1/2/3 aprobados; Área 1 **477/477**, Área 2 **473/473**, Área 3 **841/841**, integración cruzada **18/18**. Se corrigió una expectativa del fixture (cuatro marcadores españoles presentes, no cinco); el módulo no se modificó en esa corrección.

LNG-003A queda validado como **preclasificador de evidencia**, no como detector. El resultado permanece `und`; los 30 idiomas siguen sin cobertura operativa adicional. Siguiente: LNG-003B, corpus representativo y calibración con métricas/abstención.


## LNG-003B — harness de evaluación de recuperación de candidatos

Se añade `evaluateLanguageCandidateDataset(input)` para medir recall de candidatos y sobreinclusión sobre fixtures gold con derechos revisados. No asigna idioma ni entrena umbrales. Incluye métricas macro/micro, por idioma, mixed/unknown, presupuestos globales y propagación de parcialidad. La validación CI del primer corte queda pendiente.


### LNG-003B — precisión gold y exclusión de unknown (corrección)

Se incorpora precisión de candidatos global y por idioma, además de separar explícitamente los resultados de fixtures unknown. Los denominadores de sobreinclusión se calculan solo sobre fixtures single/mixed con gold completo. La guarda de error del preclasificador se ajusta para mantener tipado estricto. Regresión y CI de esta revisión: pendientes hasta ejecutar sobre el nuevo SHA.


### LNG-003B — propagación de límites por fixture

La suite detectó que los límites declarados en cada fixture no llegaban a LNG-003A, por lo que la prueba de estado parcial devolvía `complete`. La API ahora tipa y reenvía los límites por fixture; las opciones fuera de rango se rechazan. La prueba no se debilitó. Nueva CI pendiente.


### Resultado validado de LNG-003B — 2026-11-30

CI [#46363075309](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46363075309), commit `ed0c0d90ffb5749c068dd866e87f6a6ed11b2f61`: typecheck/build 1/2/3 aprobados; Área 1 **488/488**, Área 2 **473/473**, Área 3 **863/863**, integración **18/18**. El benchmark del lector completó cuatro escenarios (16 MiB ASCII, 64 MiB ASCII, 16 MiB UTF-8 mixto y 1 MiB consumidor lento), todos con rangos contiguos y máximo de un fragmento de entrada pendiente.

LNG-003B se considera **validado como harness de evaluación**: recall, precision de candidatos, métricas por idioma, fixtures mixtos/unknown, presupuestos y propagación de estados. La validación no equivale a calibración de un detector. El próximo trabajo es LNG-003C: corpus autorizado, estratificado por idioma/variante/escritura/formato/género/longitud y evaluación con revisión lingüística competente.


## LNG-003C — evaluación estratificada de candidatos

Siguiente tarea: medir el evaluador por dimensiones para revelar fallos que el promedio general oculta. La entrada acepta formato/género como metadatos de corpus validados; longitud, escritura y dirección se derivan del texto y de LNG-003A. La variante no se infiere. Se exige `null` cuando no hay soporte gold/unknown. Implementación inicial en curso; CI pendiente.


### LNG-003C — robustez de etiquetas genre

Se corrige la normalización whitespace de `genre` y se prueba que etiquetas con espacios repetidos, mayúsculas y espacios exteriores se consolidan determinísticamente. Corrección validada por CI integrada #46364095452.


### Resultado validado de LNG-003C — 2026-11-30

CI [#46364095452](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46364095452), snapshot `81a66c0311618bd2209c96f50f87ae1a447e4e2a`: typecheck/build 1/2/3 aprobados; Área 1 **491/491**, Área 2 **473/473**, Área 3 **864/864**, integración **18/18**. El evaluador estratifica por formato y género declarados, longitud UTF-16, escritura observada y dirección; el género se normaliza de forma determinista. Los benchmarks del lector completaron cuatro escenarios y conservaron un único fragmento pendiente como máximo.

La aprobación valida el cálculo y el contrato del evaluador, no la exactitud lingüística real. Los fixtures son sintéticos. Siguiente: LNG-003D — manifiesto y protocolo de corpus autorizado; no incorporar datos sin verificar derechos, procedencia y privacidad.


### LNG-003C — cierre de API pública

Se incorporan al barrel de Área 1 los cinco tipos nuevos de formato, longitud, dimensión, metadatos de estrato y métricas por estrato. Esto completa la superficie TypeScript del esquema 1.1.0. CI pendiente.


## LNG-003D — manifiesto y verificación de corpus (implementación inicial)

Se crea un manifiesto versionado de metadatos sin texto fuente, con procedencia, revisión de derechos y privacidad, licencia/titular/atribución, clasificación de datos, etiquetas gold revisadas, variantes allowlisted, escrituras/dirección, particiones y SHA-256. Se valida que ningún documento cruce particiones y se rechazan hashes duplicados. La verificación de bytes es incremental por AsyncIterable y acotada por chunks.

El build/typecheck pasó. La primera suite tuvo una falla en el wrapper del fixture mixed/unknown; la entrada incorrecta fue rechazada correctamente. Se corrige el test y se amplían límites agregados/campos inesperados. Revalidación de CI pendiente.


## LNG-003D — evaluación desde texto canónico y particiones sin leakage

La ampliación de esquema 1.1.0 vincula el manifiesto metadata-only con el texto canónico mediante `sourceStartUtf16`, `canonicalTextSha256` y `canonicalTextUtf8ByteLength`. `evaluateLanguageCorpusPartition` recibe una partición explícita y todos sus textos por `recordId`; verifica longitud UTF-16, validez Unicode, bytes UTF-8 y digest, y deriva fixtures para el evaluador existente sin devolver el manuscrito.

La verificación del hash del archivo original sigue siendo una operación separada con `verifyLanguageCorpusDigest`. Un mismo archivo puede aportar varios segmentos dentro del mismo documento/revisión/partición: el digest de archivo se comparte solo bajo esa identidad exacta. Se rechaza reutilizarlo desde otro documento, revisión o partición.

**Correcciones de regresión exigidas antes del cierre:** comparar la versión contra la constante pública 1.1.0; comprobar el error exacto `document-partition-leakage` usando un manifiesto válido como entrada; permitir segmentos múltiples de una misma fuente sin debilitar el rechazo de hashes duplicados entre fuentes.

La CI del primer commit 1.1.0 (#46366119085) completó build/typecheck, área 2, área 3 e integración, pero falló la suite de área 1. La nueva corrección está pendiente de CI; no declarar LNG-003D validado hasta que el nuevo snapshot pase todas las puertas.


### LNG-003D — aislamiento de la prueba SHA-256 canónica

CI #46366544843 aprobó typecheck/build, Área 2 (482/482), Área 3 (868/868) e integración (19/19). Área 1 quedó 512/513. El único caso de fallo pretendía esperar `canonical-text-digest-mismatch`, pero el texto modificado también alteraba la longitud; la validación correcta detuvo primero por `canonical-text-length-mismatch`. Se corrige el fixture conservando igual longitud UTF-16 (reemplazo `moon` → `Mars`), sin cambiar la precedencia del validador. Revalidación CI pendiente.


### Resultado validado de LNG-003D — CI integrada #46366732789

El commit `709bf72a5f753113de00737af7a7ce29b6215278` quedó aprobado: typecheck/build 1/2/3; Área 1 **513/513**; Área 2 **482/482**; Área 3 **868/868**; integración cruzada **19/19**. La ejecución validó el manifiesto 1.1.0, verificación de archivo original y texto canónico, segmentos múltiples dentro de una misma partición y evaluación sobre la partición explícita sin devolver el texto fuente.

Los benchmarks del runner completaron cuatro escenarios: ASCII 16 MiB 15,18 MiB/s; ASCII 64 MiB 16,47 MiB/s; UTF-8 mixto 16 MiB 63,11 MiB/s; consumidor lento 1 MiB 10,37 MiB/s. En todos los escenarios los rangos fueron contiguos y hubo como máximo un fragmento de entrada pendiente, cero al final.

**Estado:** VALIDADO como pipeline de manifiesto/integridad/evaluación con fixtures sintéticos. No se valida exactitud lingüística real. El siguiente prerrequisito es obtener corpus real autorizado, con privacidad revisada y etiquetas gold evaluadas por especialistas; variantes y calibración siguen pendientes.


## LNG-004A — segmentación Unicode/lingüística por locale

Se añade segmentLanguageText(input) con granularidades grafema, palabra y oración mediante Intl.Segmenter del runtime, sin paquetes externos. Word/sentence requieren locale catalogado por LNG-001 y declarado por el llamador. Texto mixto solo se segmenta con languageSpans absolutos, completos y contiguos, validados contra límites de grafema.

La salida conserva texto literal, offsets UTF-16 absolutos, tipo, isWordLike, locales solicitados/resueltos, warnings, presupuestos y omisiones. No detecta idioma ni reduce variantes desconocidas.

**Estado:** implementación y 15 pruebas definidas; CI/typecheck/build pendientes. ICU/CLDR puede variar. No se eleva LANG-03 para ningún idioma; morfología, cláusulas, diálogo y corpus gold quedan pendientes.


### Resultado validado de LNG-004A — CI integrada #46368141247

El commit `58571b9960f345f4256a9fb3065d5cae52112140` pasó typecheck/build para áreas 1/2/3 y todas las suites: Área 1 **528/528**, Área 2 **485/485**, Área 3 **875/875**, integración **20/20**.

La suite valida el segmentador con inglés, chino, japonés, tailandés, árabe con marcas, oraciones y texto mixed declarado; preservación literal/UTF-16, fronteras de grafema, variantes no catalogadas, unknown, límites y parcialidad.

Benchmarks del runner: ASCII 16 MiB 19,06 MiB/s; ASCII 64 MiB 20,62 MiB/s; UTF-8 mixto 16 MiB 79,29 MiB/s; consumidor lento 1 MiB 11,77 MiB/s. Todos completos, rangos contiguos y máximo un fragmento pendiente.

**Estado:** VALIDADO como adaptación contractual del segmentador nativo en el runtime de CI. LANG-03 sigue PARCIAL: no hay corpus gold ni revisión humana por idioma/variante; no se infiere detección, morfología, cláusulas o cobertura productiva de los 30 idiomas.

## ING-023 — Intervalos verificables de encabezados DOCX

Se amplía el adaptador canónico DOCX para conservar el intervalo lineal que el lector anfitrión ya asocia a cada encabezado con estilo. Antes de publicar se valida la correspondencia exacta entre candidatos, párrafos, títulos, nivel, índice, orden y offsets UTF-16; también se valida el registro fallback cuando no hay encabezados. Los rangos nuevos son metadatos de candidato, no capítulos confirmados: el árbol del libro canónico permanece sin nodos chapter automáticos. Cinco pruebas nuevas cubren varios niveles, límite incorrecto, título distinto, candidato omitido y documento sin encabezados. Estado de validación: ING-023 queda VALIDADA para Área 1 por CI #46464335369. Typecheck/build 1/2/3, suite de Área 1, suite de Área 2 e integración real 1→2→3 pasaron; la CI global terminó en failure porque la suite unitaria de Área 3 falló. No se declara la CI global verde.


## 2026-11-30 — LNG-010: perfilado independiente de anotaciones y AcroForm

La implementación de `profileCanonicalPdfPagesAndSpatialText` incorpora el perfilado de sidecars auxiliares sin convertirlos en parte del texto canónico del cuerpo. Cada bloque genera un perfil independiente; cada referencia conserva rango UTF-16 local, tipo, índice, página, objeto y geometría. Los AcroForm documentales sin widget permanecen en página 0. Se definen límites independientes para cantidad de bloques y referencias, pero el consumo de texto comparte el presupuesto UTF-16 global después de páginas y referencias espaciales del cuerpo. Las omisiones identifican si faltó el bloque padre o una referencia concreta.

**Validación CI:** #46467134816, commit `954498d7deb04f7757ca97cf41132cae11c5cf8c`: typecheck/build 1/2/3 correctos; Área 1 538/538, Área 2 495/495, Área 3 887/887 e integración cruzada 20/20. La suite focalizada LNG-010 tiene 36 escenarios incluidos en el resultado de Área 1.


### Resultado parcial de CI para ING-023 — 2026-11-30

En CI #46468704593 (commit `aaec803896dc04d193e104af573f6119f0ed8af8`) la instalación, typecheck y build de Área 1 y Área 2 pasaron. El typecheck/build de Área 3 falló por dos referencias `setupById` no declaradas y una asignación de mapa sin la nueva clave `payoff-linked-setup-outside-thread`. La condición del workflow omitió todas las suites unitarias y la integración. La ampliación DOCX 1.1.0 queda implementada con validación parcial de compilación en Área 1, no validada por pruebas.


## ING-023 — resultado de validación DOCX 1.1.0

CI integrada #46469157319, snapshot `aefcabf18b28d62cf59bfc266952d3821c3515d9`: typecheck/build 1/2/3 aprobados; Área 1 **543/543**, Área 2 **495/495**, Área 3 **890/890**, integración **20/20**. Las cinco nuevas regresiones de cobertura auxiliar pasaron. ING-023 1.1.0 queda VALIDADA. La extracción de texto/IDs/anclas de las historias auxiliares no queda incluida: requiere primero una ampliación de `narrative-docx-ingestion.ts` por su propietario.

## Validación integrada más reciente — CI #46469633686

- **Snapshot:** `5ad3a6a874555890370c23866441323ac7b70029`; workflow [Cross-area contract integration #46469633686](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46469633686), resultado **success**.
- **Typecheck/build:** Áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **543/543**; Área 2 **495/495**; Área 3 **895/895**; integración real **20/20**.
- **Regresiones DOCX:** casos 120–124 (footnotes, endnotes, headers, footers y comments) y caso 125 (cobertura `not-reported`) aprobados.
- **Benchmarks Área 1 en ese runner:** ASCII 16 MiB **15,22 MiB/s**; ASCII 64 MiB **16,41 MiB/s**; UTF-8 mixto 16 MiB **63,79 MiB/s**; consumidor lento 1 MiB **10,64 MiB/s**. Los cuatro finalizaron `complete`, con rangos contiguos, máximo de un bloque pendiente y cero al final. Son cifras del runner, no garantías universales.
- **Resultado:** la extensión DOCX 1.1.0 permanece VALIDADA. La extracción efectiva de historias auxiliares sigue siendo una dependencia distinta del lector anfitrión.


## 2026-11-30 — LNG-004B: segmentación coordinada del documento canónico

Se añade una operación de documento completo sobre el segmentador por locale de LNG-004A. Valida la estructura y las métricas del modelo canónico, recorre el orden editorial, segmenta nodos terminales y expande las listas en sus ítems. Los separadores quedan en un sidecar y no reciben idioma.

Los locales son declarados por el llamador. Las franjas mixed usan offsets UTF-16 absolutos y cubren cada bloque terminal completo, sin cruzar nodos ni separadores; las fronteras se validan contra grafemas.

La salida incorpora segmentos planos con procedencia, registros por bloque, locales resueltos, cobertura y omisiones. Los presupuestos son compartidos y el bloque que excede un límite individual se omite entero. El texto fuente no se modifica.

**Estado:** implementación y 17 pruebas definidas; typecheck/build/CI pendientes. No se promueve la cobertura de LANG-03 ni ningún idioma/par direccional.


## LNG-004B — cierre de validación integrada

CI integrada [Cross-area contract integration #46474538852](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46474538852), snapshot `02afd80360d188e92199dd09a5c68785b3572fc0`, resultado **success**:
- Typecheck/build Áreas 1, 2 y 3: aprobados.
- Pruebas: Área 1 **560/560**, Área 2 **495/495**, Área 3 **908/908**.
- Integración real: **20/20**.
- Benchmarks del runner (mediciones puntuales, no garantías generales): ASCII 16 MiB **19,01 MiB/s**; ASCII 64 MiB **20,55 MiB/s**; UTF-8 mixto 16 MiB **79,29 MiB/s**; consumidor lento 1 MiB **11,68 MiB/s**. Los cuatro finalizaron `complete`, con rangos contiguos, máximo de un bloque de entrada pendiente y cero pendientes al finalizar.

La CI inicial detectó una fixture de prueba de rangos solapados que no modificaba el offset del encabezado (se reasignaba a su mismo comienzo). La fixture se corrigió para desplazar un bloque de párrafo un UTF-16 hacia atrás y reconstruir el extracto coherente, de modo que el rango realmente solape el separador anterior. No se relajó la validación de producción. La reejecución final fue 560/560.


## 2026-11-30 — LNG-003E: evidencia candidata por oración

Se añade una API que divide un bloque por fronteras de oración con `Intl.Segmenter` y aplica LNG-003A por separado a cada tramo. La salida reúne texto literal, offsets UTF-16 absolutos, perfiles de escritura/dirección y candidatos con procedencia por oración. No declara idioma: el estado global permanece `und`.

Los presupuestos se comparten entre oraciones para texto, segmentos, tokens, registros candidatos y evidencia. Las omisiones conservan rango y cantidad. Se informa el locale resuelto por `Intl.Segmenter`; un fallback desde `und` al locale predeterminado del runtime produce `partial`, sin ocultar esa diferencia.

**Archivos previstos en esta tanda:** `src/language-evidence-sentence-segmentation.ts`, `src/index.ts`, `tests/language-evidence-sentence-segmentation.test.mjs`, documentación de evidencia, backlog, inventario, matriz, estado y bitácora.

**Pruebas definidas:** 11 escenarios positivos, negativos, RTL, escritura compartida, UTF-16 con astrales, límites globales, entrada vacía, determinismo, inmutabilidad y fallback de locale.

**Estado al registrar:** IMPLEMENTADA_SIN_VALIDAR. No declarar typecheck/build ni suite aprobados hasta obtener CI del mismo snapshot. Siguiente paso tras validación: evaluar, con corpus legalmente autorizado, la calidad de las señales a nivel de oración; no construir un detector calibrado a partir de estos fixtures sintéticos.


### Revisión CI inicial de LNG-003E — 2026-11-30

La primera CI del commit `1352e33139b0adfb678cfc3901ad4038e51867f7`, workflow #46478345111, completó la instalación y falló en el typecheck de Área 1. TypeScript 5.9.3 no estrechó `LanguageEvidenceResult` al comprobar los dos literales del campo `status` (unión de estados en cada variante). Los accesos posteriores a `metrics`, `warnings`, `writingSystem` y `direction` fueron rechazados por el compilador; por la puerta secuencial del workflow, las suites y la integración se omitieron.

**Corrección:** discriminar la variante de fallo por presencia del campo exclusivo `error` (`"error" in candidateResult`). No se usa cast ni se debilitan los tipos. La nueva ejecución debe volver a validar typecheck/build, suite 1/2/3 e integración cruzada; hasta entonces LNG-003E permanece IMPLEMENTADA_SIN_VALIDAR.


### Segunda CI de LNG-003E — cobertura de advertencia global

Workflow [Cross-area contract integration #46478732751](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46478732751), commit `241d6a1adf52419f1276a36b18f31bff2602d168):
- Typecheck/build de las áreas 1/2/3: aprobados.
- Área 1: **570/571**; falló solo la aserción de que la advertencia por fallback de locale debía estar presente en la lista global `warnings`. El estado de cada oración ya era partial y sus advertencias individuales indicaban el locale de reserva.
- Área 2: **495/495**; Área 3: **937/937**; integración real: **20/20**.
- **Corrección:** añadir también la advertencia del locale predeterminado al resumen global, además de conservar la advertencia por oración. La API sigue marcando partial y exponiendo el locale efectivo.
- **Estado:** pendiente de nueva CI; no elevar a VALIDADA todavía.


### Reanudación de validación integrada — 2026-11-30

La CI [#46479208288](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46479208288), sobre `a9161db89c5ca853d6e7d0d9c36de68f1e405587`, aprobó typecheck/build del Área 1 y se detuvo en el typecheck del Área 2. En ese snapshot, `2/src/narrative-object-events.ts` contenía secuencias literales `\\n` donde debían existir saltos de línea; TypeScript reportó TS1127/TS1131 en las líneas 15 y 92. Las suites y la integración quedaron omitidas por la compuerta de build.

El propietario del Área 2 corrigió el archivo en `39d8e9ff4508bb9dc0f26c3b403f5899bc19ef93`. La versión actual de `main` se verificó sin las secuencias literales. Área 1 no modificó archivos externos. Se registra la corrección y se solicita una nueva ejecución integrada. LNG-003E continúa IMPLEMENTADA_SIN_VALIDAR hasta que se ejecute su suite sobre este nuevo snapshot.



## LNG-003E — validación integrada final — 2026-11-30

CI [Cross-area contract integration #46479959504](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46479959504), ejecutada sobre el commit `cf20659e3ee37cc46f73d20cccc231c417a92b3b`, terminó **SUCCESS**.

- Instalación de dependencias: aprobada.
- Typecheck y build de Áreas 1, 2 y 3: aprobados.
- Área 1: **571/571** pruebas; Área 2: **502/502**; Área 3: **941/941**.
- Integración real Área 2 → Área 3: **20/20**.
- Benchmark de lectura incremental de Área 1: ASCII 16 MiB **15,15 MiB/s**; ASCII 64 MiB **15,72 MiB/s**; UTF-8 mixto 16 MiB **63,45 MiB/s**; consumidor lento 1 MiB **10,29 MiB/s**. Los cuatro escenarios terminaron `complete`, con rangos contiguos, máximo de un bloque de entrada pendiente y cero al finalizar. Son mediciones puntuales del runner, no garantías de rendimiento universales.

**Resultado:** LNG-003E queda **VALIDADA como capacidad técnica del paquete de ingesta** en el runtime de CI: API exportada, tipado, build, 11 pruebas específicas dentro de las 571 de Área 1 y compatibilidad del workflow de integración.

**Límite de alcance:** esta validación no demuestra detección lingüística calibrada. El idioma sigue siendo `und`; LANG-02 y LANG-03 permanecen pendientes/parciales, sin promover ningún idioma del catálogo ni ninguno de los 870 pares direccionales. Se necesitan corpus gold autorizados, evaluación por idioma/variante y revisión humana competente.



## 2026-11-30 — Cierre de auditoría de reutilización de lectores

La auditoría de código, rutas y tests del anfitrión se registra en docs/AUDITORIA_REUTILIZACION_LECTORES_ANFITRION.md. Decisión: reutilizar lectores TXT/Markdown, EPUB, DOCX, PDF y ZIP; no duplicarlos en 1/; mantener los adaptadores canónicos como frontera de validación. Las pruebas de adaptadores de 1/ están incluidas en la suite integrada 571/571, pero ese resultado no acredita un recorrido de importación real desde cada lector anfitrión.

**Siguiente prioridad:** ING-024, fixtures serializables de conformidad lector→adaptador, sin imports entre áreas ni modificaciones del anfitrión. Permanecen pendientes OCR real/local, extracción DOCX auxiliar, navegación EPUB estructurada y parsing integral incremental.


## ING-024 — puente de conformidad a modelos canónicos

Se implementa src/host-reader-canonical-bridge.ts con cuatro operaciones públicas para consumir salidas serializables de TXT/Markdown, EPUB, DOCX y PDF. El puente genera snapshots UTF-8 derivados, usa los adaptadores canónicos ya existentes y mantiene separada la longitud del archivo original del mapa byte↔UTF-16 calculado sobre el texto derivado.

La nueva suite tests/host-reader-canonical-bridge.test.mjs contiene 12 escenarios con fixtures JSON: preservación de texto/UTF-16, spine y referencias EPUB, párrafos/estilos y omitted/not-reported DOCX, páginas/coordenadas/sidecars/navegación PDF y negativos para procedencia o rangos alterados.

**Límite:** esto valida el contrato de entrada de los adaptadores y el puente de Área 1; no ejecuta ni llama a los parsers anfitriones reales, y no prueba aún conexión desde HostEngineApi/LiteraryEngine. OCR y contenido auxiliar DOCX permanecen fuera de alcance. Estado inicial de publicación: IMPLEMENTADO_SIN_VALIDAR. La CI final #46488761943 aprobó typecheck/build, suite 1/2/3 e integración; ING-024 queda VALIDADA en el alcance de puente y contratos con fixtures.


## 2026-11-30 — ING-024 validado por CI integrada

CI [Cross-area contract integration #46488761943](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46488761943), snapshot 502cb77c138f8a42246602ba15395ffbdc0eed93, resultado SUCCESS. Typecheck/build de 1/2/3 aprobados; Área 1 583/583, Área 2 524/524, Área 3 941/941 e integración real 21/21. Los 12 escenarios del puente están incluidos en las 583 pruebas de Área 1.

Benchmarks del runner: ASCII 16 MiB 21,74 MiB/s; ASCII 64 MiB 23,38 MiB/s; UTF-8 mixto 16 MiB 85,85 MiB/s; consumidor lento 1 MiB 12,54 MiB/s. Todos completos, rangos contiguos, máximo un fragmento pendiente y cero al final. No son garantías de rendimiento fuera del runner.

**Estado:** ING-024 VALIDADA para la API/puente y su conformidad con fixtures serializables. No certifica ejecución de los parsers anfitriones ni conexión a HostEngineApi/LiteraryEngine.


## ING-025 — composición de libro para TXT/Markdown

Se extiende el puente ING-024 a la salida de texto. TXT/Markdown ahora puede producir tanto el documento canónico como un modelo de libro de un solo documento, con identidad y revisión independientes, orden 0 y sin inventar capítulos/partes a partir de encabezados. La versión pública del puente sube a 1.1.0.

La suite añade tres casos, para un total de 15. Validada por CI integrada #46490952583 (snapshot bc90378c0b594a0765feeb7267df8991c78ccd3e): typecheck/build 1/2/3, Área 1 586/586, Área 2 534/534, Área 3 943/943 e integración 21/21.


### ING-025 — cierre de validación

ING-025 queda VALIDADA por CI integrada #46490952583. El resultado valida la API de composición y el modelo de libro de un documento. Los encabezados del texto no se elevan automáticamente a capítulos. El mapa byte↔UTF-16 sigue perteneciendo al UTF-8 derivado, no a los bytes fuente.


## ING-026 — navegación EPUB como sidecar verificable

El siguiente incremento cubre la brecha de TOC/nav sin reimplementar ZIP/XHTML/NCX ni inferir estructura editorial. El adaptador ahora acepta un `source.navigation` opcional y conserva TOC, page-list y landmarks como árbol de metadatos con IDs, orden, padres, href y destinos tipados. Los destinos lineales solo se asocian a documentos cuando `archivePath` y `spineIndex` coinciden con el spine ya validado. La navegación parcial propaga parcialidad al libro.

Se endurece el locator del spine: `archivePath` debe ser una entrada ZIP normalizada y `href` debe ser relativo. Se admiten segmentos ascendentes en el href original, porque su resolución depende de la ubicación OPF; la ruta final del ZIP no puede contener segmentos de traversal. No se abren URI externos ni se infieren capítulos por anidación.

**Estado tras validación:** ING-026 VALIDADA en Área 1 por CI integrada #46494697008 (SUCCESS). Type-check/build 1/2/3 aprobados; Área 1 596/596; Área 2 539/539; Área 3 958/958; integración real 21/21. La CI valida el adaptador y sus fixtures serializables, no la emisión real desde el lector anfitrión. El lector todavía no emite `source.navigation`; ese cambio está fuera de alcance y queda especificado en `docs/PROPUESTA_NAVEGACION_EPUB.md`. La propiedad ausente se mantiene como **not-reported**, no como ausencia confirmada.


### ING-026 — cierre de validación CI

CI [Cross-area contract integration #46494697008](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46494697008), snapshot `b23a619d4c0ee359e3ef7e77e6162ea1d324388f`, resultado **SUCCESS**. El snapshot incluye el commit de implementación `92fb88eba72487a9980ba4ab20ae9e653f206785` sin cambios posteriores en los archivos del Área 1.

- Type-check y build de las áreas 1/2/3: aprobados.
- Área 1: **596/596** pruebas aprobadas (adaptador EPUB 35; puente de lector 16).
- Área 2: **539/539** pruebas aprobadas.
- Área 3: **958/958** pruebas aprobadas.
- Integración real entre áreas: **21/21** pruebas aprobadas.
- Cierre: ING-026 VALIDADA para el adaptador EPUB, locators, navegación normalizada y contrato serializable con fixtures.

La validación no demuestra que el lector anfitrión real produzca el sidecar `source.navigation`. La conexión a `nav.xhtml`/NCX queda pendiente de coordinación con el responsable del lector; no se modifica el parser del anfitrión desde Área 1.


## ING-027 — contrato consumidor para historias auxiliares DOCX

Se amplía el adaptador DOCX sin duplicar ZIP ni OOXML. La propiedad opcional `source.auxiliaryStories` permite consumir cinco categorías en un sidecar serializable 1.0.0. Cada categoría distingue extracción completa, parcialidad, ausencia confirmada, omisión conocida y estado no informado. Cada historia conserva ID, orden, parte, relación, texto, bloques con estilos y offsets locales al XML, y anclas tipadas.

Los tipos de ancla son deliberadamente distintos: referencia de cuerpo para notas, rango de cuerpo para comentarios y referencia de sección para encabezados/pies con variante e herencia. Los roles separadores/continuación de notas son metadatos de formato. Ninguno de estos textos se concatena al cuerpo ni desplaza sus offsets.

**Estado tras validación:** ING-027 VALIDADA para el consumidor DOCX por CI integrada #46497860157 (SUCCESS). Type-check/build 1/2/3 aprobados; Área 1 611/611 (DOCX 42/42 y puente 18/18), Área 2 546/546, Área 3 989/989 e integración 21/21. El lector anfitrión aún no emite `source.auxiliaryStories`; su salida sigue limitada a indicadores booleanos de omisión. El alcance y el contrato completo están documentados en `docs/CANONICAL_DOCX_AUXILIARY.md` y `docs/PROPUESTA_DOCX_CONTENIDO_AUXILIAR.md`.


### ING-027 — cierre de validación integrada

CI [Cross-area contract integration #46497860157](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497860157), snapshot \`a0b599141c5cabd15c2db1b3c17ce29f6009280c\`, resultado **SUCCESS**.

- Type-check/build de áreas 1/2/3: aprobados.
- Área 1: **611/611** (adaptador DOCX **42/42**, puente lector **18/18**).
- Área 2: **546/546**.
- Área 3: **989/989**.
- Integración real entre áreas: **21/21**.
- Cierre: ING-027 VALIDADA para el consumidor de historias auxiliares DOCX, sidecar 1.0.0 y resultado canónico 1.2.0 con fixtures.

La CI no ejecuta el parser anfitrión DOCX ni demuestra que ya emita \`source.auxiliaryStories\`. La extracción real desde OOXML queda pendiente de integración por su propietario, sin cambios fuera de \`1/\`.


## LNG-008 y LNG-009 — validación integrada — 2026-11-30

La CI [Cross-area contract integration #46497860157](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46497860157), snapshot a0b599141c5cabd15c2db1b3c17ce29f6009280c, terminó SUCCESS: type-check/build de áreas 1/2/3 aprobados; Área 1 611/611, Área 2 546/546, Área 3 989/989 e integración 21/21.

- **LNG-008:** 25/25 escenarios aprobados. Perfil de escrituras en nodos terminales de documento canónico, offsets UTF-16, orden de lectura, cobertura, parcialidad y presupuestos.
- **LNG-009:** 27/27 escenarios aprobados. Agregación por orden editorial del libro, entradas EPUB/DOCX/PDF, identidad/revisión, presupuestos globales y cobertura parcial.

**Alcance:** ambos hitos quedan VALIDADA como capacidades técnicas de perfilado de escrituras y dirección. No detectan idioma/variante/dialecto, no reemplazan UBA de presentación, no incorporan OCR ni certifican cobertura gold de los 30 idiomas/870 pares.

## 2026-11-30 — ING-028: composición canónica de PDF desde evidencia OCR local

- **Objetivo:** cerrar la frontera entre OCR local por página y los modelos de documento/libro canónicos sin introducir todavía un motor de reconocimiento ni un rasterizador.
- **Módulo:** `src/canonical-pdf-ocr-adapter.ts`; API `buildCanonicalPdfOcrImport`, exportada desde `src/index.ts`.
- **Entrada:** identidad de proyecto/documento/libro y revisiones; SHA-256 declarado y tamaño del PDF; manifiesto consecutivo 1-based con una entrada por página. Cada resultado OCR vuelve a validarse mediante `buildLocalOcrPageEvidence`; las páginas sin resultado requieren omisión tipada con código y motivo.
- **Salida:** documento/libro canónicos; transcript UTF-8 derivado exclusivamente de OCR, páginas con geometría PDF, sidecars íntegros y bases UTF-16 locales→absolutas; separadores `\\n\\n` explícitos; cobertura de páginas completas/parciales/sin texto/omitidas y contadores de bloques/líneas/tokens/revisión.
- **Integridad:** todas las páginas deben pertenecer al mismo proyecto/documento/revisión y PDF. Se validan checksum declarado, número/orden, dimensiones y rotación. No se fusiona la capa digital, no se reordenan escrituras usando geometría y no se convierte píxel↔punto sin transformación verificada. El idioma sigue `und`.
- **Pruebas:** se añadió `tests/canonical-pdf-ocr-adapter.test.mjs` con 20 escenarios positivos, negativos y de límites. Los 20/20 pasaron (tests 251–270) en Área 1, dentro de la suite 631/631 del CI integrado descendiente #46501149828.
- **Documentación:** `docs/CANONICAL_PDF_OCR_ADAPTER.md`, backlog técnico, inventario maestro, estado y bitácora.
- **Límites:** el adaptador consume evidencia; no reconoce imágenes, no rasteriza, no instala ni selecciona motores, no guarda bytes de raster y no recalcula SHA-256 del PDF/raster porque no recibe esos bytes. ING-005 y OCR integral permanecen parciales.

### Validación integrada de ING-028 — CI #46501149828

- Implementación base: commit `ef09c6d6d6e8d4033322f697ecd69ff80b5a64b7`.
- Snapshot de validación: `2ad18ba135ade7e0e4ae2e5b4e5764d5ecca4fa4`, descendiente del commit de ING-028; el código de Área 1 no cambió en la corrección concurrente del área 2.
- Workflow: [Cross-area contract integration #46501149828](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46501149828), **SUCCESS**.
- Typecheck/build 1/2/3: aprobados.
- Área 1: **631/631**; Área 2: **555/555**; Área 3: **1004/1004**; integración real: **21/21**.
- ING-028: **20/20** pruebas focalizadas aprobadas, preservando las páginas/offsets, omisiones, estados, procedencia, Unicode, validación y serialización.
- En la primera ejecución sobre el commit de implementación, Área 2 tuvo 5 fallos (550/555), los mismos cinco reproducidos en el CI del commit padre previo a ING-028 (#46500824220). La corrección de Área 2 se publicó independientemente; no se tocó código de esa carpeta desde Área 1.
- **Cierre:** ING-028 VALIDADA para la composición de evidencia OCR local por página. ING-005 permanece parcial: falta rasterizador y motor de reconocimiento local real.

## 2026-11-30 — ING-029: planificador y orquestador de rasterización PDF local

- **Módulo:** `src/local-pdf-rasterizer.ts`; exportaciones agregadas a `src/index.ts`.
- **APIs:** `buildLocalPdfRasterizationPlan`, `rasterizePdfPagesLocally`, `mapPdfPointToRaster`, `mapPdfRectToRaster`.
- **Plan:** acepta CropBox exacta, rotación 0/90/180/270 y UserUnit; calcula DPI, ancho/alto raster orientado, píxeles, matriz afín PDF→raster, RGBA estimado y pico conservador PDF original+copia+PNG+RGBA.
- **Ejecución:** verifica firma y SHA-256 real del PDF, entrega una copia al backend declarado local, abre una sesión, renderiza una página a la vez, valida PNG (firma/chunks/CRC/IHDR/dimensiones y hash), entrega el buffer a un consumidor local y no conserva los bytes en el reporte.
- **Recursos:** defaults 300 DPI, 16 Mpx/página, 200 Mpx total, 64 MiB PNG/página, 512 MiB PNG total y 256 MiB estimados de pico. Máximos duros documentados; fallos parciales y cancelación explícitos.
- **Pruebas nuevas:** `tests/local-pdf-rasterizer.test.mjs` con 28 escenarios de geometría, rotación, UserUnit, límites, hashes, PNG, secuencialidad, errores, cancelación y cierre. La ejecución CI queda pendiente al publicar.
- **Documentación:** `docs/LOCAL_PDF_RASTERIZER.md` y `docs/PROPUESTA_INTEGRACION_RASTERIZACION_PDF.md`.
- **Límite esencial:** no se implementa renderer PDF ni se dibujan píxeles. El backend se inyecta; las pruebas usan un renderer falso que produce PNG sintético. El lector anfitrión debe exponer CropBox/UserUnit exactos; aún no se conectó.
- **Estado:** capacidad PARCIAL hasta que exista backend local aprobado, geometría real, pruebas con PDFs y mediciones en dispositivos objetivo.

### Validación integrada de ING-029 — CI #46503881674

- Implementación: `5fc602c91ee51c3bccf0de753955f2e8c5db23c4`; corrección de typecheck: `cd653311e37e9946b027fc0f8fc463b16f83c059`.
- Workflow: [Cross-area contract integration #46503881674](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46503881674), **SUCCESS**, snapshot exacto `cd653311e37e9946b027fc0f8fc463b16f83c059`.
- Typecheck/build de 1/2/3: aprobados.
- Área 1: **659/659** (incluye 28/28 escenarios nuevos, tests 482–509).
- Área 2: **555/555**; Área 3: **1012/1012**; integración real: **21/21**.
- Primera ejecución #46503734780 detuvo build por TS2339 en el guard de AbortSignal. Se corrigió el narrowing tipado en un commit aislado y la segunda CI pasó todas las suites. No se ocultó ni se suprimió el fallo.
- **Cierre:** ING-029 VALIDADA como planificador/orquestador de rasterización con renderer local inyectado y controlado. **No** valida un renderer PDF real ni la captura de CropBox/UserUnit. OCR integral y rasterización de producción permanecen PARCIALES.


## 2026-11-30 — ING-030: validación de DEFLATE y scanlines PNG local

- **Brecha:** ING-029 comprobaba firma, IHDR, secuencia/CRC/chunks, dimensiones y SHA-256, pero no inflaba IDAT; una imagen con CRC correcto y datos comprimidos dañados podía superar el control estructural.
- **Cambio:** src/local-pdf-rasterizer.ts amplía la inspección IHDR y ejecuta el decoder local estándar en streaming (ReadableStream + DecompressionStream("deflate")). Se comprueba la longitud exacta de scanlines por color type/bit depth, los filtros 0–4 y las siete pasadas Adam7. Los rangos IDAT se consumen como vistas sin concatenar una segunda copia del PNG.
- **Fallos explícitos:** zlib/Adler-32, DEFLATE, longitud de scanlines y filtros inválidos producen invalid-png-image-data; la ausencia de API estándar produce png-decoder-unavailable. La cancelación durante la lectura marca la página y las restantes como canceladas.
- **Pruebas añadidas:** IDAT dividido; checksum dañado; salida truncada/excedente; filtro inválido; Adam7; escala de grises 1 bit; RGB 16 bits; paleta indexada. Los fixtures conservan CRC PNG válido para aislar fallos del flujo comprimido.
- **Límites:** el decoder no reconstruye ni conserva el bitmap; no valida el contenido visual ni certifica fidelidad del renderer. No se añade dependencia ni se cambia el contrato/versión del artefacto.
- **Estado al preparar publicación:** IMPLEMENTADA_SIN_VALIDAR. Type-check/build y CI integrada deben ejecutarse sobre el mismo snapshot antes de marcar VALIDADA.

### Validación integrada de ING-030 — CI #46506884842

- **Implementación:** `8112f2b20865d56a2fd7e42a693191b5432d88f4`; corrección de tipos: `2234b891200ff7054b9e7632fdbe8080d1e67656`.
- **Workflow:** [Cross-area contract integration #46506884842](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46506884842), **SUCCESS**, snapshot exacto `2234b891200ff7054b9e7632fdbe8080d1e67656`.
- **Typecheck/build 1/2/3:** aprobados.
- **Área 1:** **662/662**; suite local-pdf-rasterizer **31/31**, con tres grupos de pruebas añadidos para DEFLATE/Adler, scanlines/filtros y Adam7/formatos empaquetados.
- **Área 2:** **562/562**; **Área 3:** **1020/1020**; integración real: **21/21**; fallos: **0**.
- **Primera ejecución:** #46506710832 falló en typecheck por TS2345 (definiciones DOM de DecompressionStream/pipeThrough) y TS2322 (nuevos códigos ausentes de la unión de errores). Se ajustó el puente de tipos y se amplió la unión; no se debilitó la validación ni se quitaron pruebas.
- **Cierre:** ING-030 **VALIDADA** para integridad del flujo IDAT/zlib, límites de scanlines, filtros PNG y Adam7. No decodifica los valores de píxel ni prueba un renderer PDF productivo. El OCR integral continúa PARCIAL.


## Continuación — LNG-001 1.1.0 parser BCP 47

El incremento se publicó en commit `61a85e93ec587772c54fcbb5c2a4c24372735832`. La API `parseLanguageTag` reconoce estructura de RFC 5646 (extlangs, script, región, variantes, extensiones, private-use y tags grandfathered) y el resolver conserva la allowlist de 30 bases/variantes, sin fallback. Se agregaron 27 escenarios al archivo `tests/language-catalog.test.mjs`. La CI integrada del snapshot publicado está pendiente; no marcar VALIDADA hasta leer su resultado. El parser no verifica registro IANA/Prefix/Preferred-Value ni implica detección de idioma.


## Resultado de validación LNG-001 1.1.0 — CI #46511898787

- Snapshot de código validado: `8c4e09c59c3ea377033f68e791d9bbfb0abd7027`.
- Workflow: [Cross-area contract integration #46511898787](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46511898787), **SUCCESS**.
- Typecheck/build de áreas 1, 2 y 3: aprobados.
- Área 1: **675/675**; Área 2: **574/574**; Área 3: **1030/1030**; integración real: **21/21**; fallos: **0**.
- Suites focalizadas: `language-catalog.test.mjs` con 27 casos y `language-segmenter.test.mjs` con 16; pasaron extlangs, variantes, extensiones, private-use, grandfathered, duplicados y propagación explícita de motivos.
- Incidencias previas: #46511301539 detectó la suposición de `error` para estados explicativos; #46511566498 mostró dos fallos de expectativa/ruta temprana. Se corrigieron sin eliminar pruebas ni permitir fallback.
- **Cierre:** gramática sintáctica BCP 47 y resolución conservadora del catálogo **VALIDADAS en el alcance descrito**. La pertenencia al registro IANA/Prefix/Preferred-Value, la detección del idioma y la cobertura operativa por variante/idioma siguen pendientes.


## 2026-11-30 — LNG-003F: evidencia candidata de variantes regionales

Se añade un recolector separado para seis tags regionales iniciales (en-US/en-GB, pt-BR/pt-PT y es-ES/es-MX). Conserva spans literales UTF-16, marcadores distintos y ocurrencias, límites de tokens/spans/candidatos y ambigüedad cuando aparecen contrastes opuestos de la misma lengua. El idioma permanece und; no existe asignación de variante, confianza ni umbral. Los tags restantes del catálogo se enumeran como no evaluados. Typecheck/build/tests/CI quedan pendientes al publicar.


## Validación integrada LNG-003F — CI #46514401499

- **Commit de implementación:** `62d88ec1e62bb8b375300146c3882b5f2b2c681b`.
- **Snapshot completo validado:** `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`; el commit concurrente que lo completa modificó solo `2/src/built-in-handlers.ts`, sin alterar `1/`.
- **Workflow:** [Cross-area contract integration #46514401499](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401499), **SUCCESS**.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **687/687**; Área 2 **587/587**; Área 3 **1030/1030**; integración real **21/21**; fallos **0**.
- **LNG-003F:** los **12/12** casos de `tests/language-variant-evidence.test.mjs` pasaron dentro de la suite de Área 1. Se cubrieron marcadores ortográficos ingleses, lexicales portugueses y españoles, ambigüedad, tags no evaluados, offsets, Unicode, límites, parcialidad, determinismo e inmutabilidad.
- **Incidencia previa y separación de áreas:** la primera CI #46514130702 pasó 1/1/3 y la integración, pero falló 4/587 en Área 2: tres pruebas de `action-relation-graph-handler.test.mjs` y una de `extractor-registry.test.mjs`. La corrección quedó en el commit independiente `52f1c6269ec0e69b2ae6f20148f2a096f734e1de` de Área 2; la nueva CI pasó todas las suites. Área 1 no modificó ni sustituyó esos archivos.
- **Cierre de alcance:** LNG-003F queda **VALIDADA como recolector de evidencia candidata** para los seis tags declarados, no como detector ni asignador de variantes. El idioma sigue `und`. La cobertura de las demás variantes, corpus gold por región, métricas de recall/precision, calibración y revisión humana permanecen pendientes.


## 2026-11-30 — LNG-003G: evaluación regional contra corpus gold

Se amplía `evaluateLanguageCorpusPartition` para ejecutar LNG-003F sobre cada registro con variantes gold, después de validar identidad y digest canónico. Se incorporan métricas por tag de recuperación, misses completos, lecturas parciales/no evaluadas, candidatos adicionales del mismo idioma, ambigüedad y presupuesto agregado de tokens. El evaluador no asigna locale ni transforma candidatos en clasificaciones. La cobertura se limita a seis tags; demás variantes quedan explícitamente no evaluadas. Schema de salida 1.1.0. Pruebas y CI del nuevo snapshot pendientes.


## Validación integrada LNG-003G — CI #46516144262

- **Commit validado:** `8288e839283a0f8834b3a77f3d92ba1999365e71`.
- **Workflow:** [Cross-area contract integration #46516144262](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46516144262), resultado **SUCCESS**.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **695/695**; Área 2 **587/587**; Área 3 **1033/1033**; integración real **21/21**; fallos **0**.
- **Cobertura nueva:** los ocho escenarios agregados en `tests/language-corpus-evaluation.test.mjs` quedaron incluidos en la suite de Área 1: recuperación positiva, candidato adicional, ambigüedad, gold fuera de cobertura, ausencia de gold, presupuesto agotado, rechazo de límites y determinismo/privacidad.
- **Cierre técnico:** LNG-003G queda **VALIDADA por CI** para evaluar recuperación de evidencia candidata frente a gold regional, con los límites y seis tags documentados. No es detector ni asignador de variantes, no calibra confianza y no acredita calidad lingüística real.
- **Pendiente lingüístico:** corpus autorizado, gold regional adjudicado, revisión humana y evaluación estratificada. No se promueve ningún idioma de los 30 ni ninguna de las 870 direcciones de traducción.


## Regresión LNG-003G — gold mixto, 2026-11-30

Se añadió un caso donde el registro declara `en-GB` y `es-AR` (idiomas base `en` y `es`). El evaluador mide `en-GB`, informa `es-AR` fuera de cobertura y mantiene registro/global en `partial`. No genera miss para `es-AR`; conserva candidato adicional `en-US` como evidencia, no falso positivo definitivo. `pt-PT` sí está cubierto por el recolector.


## 2026-11-30 — ING-003: UTF-32LE/BE en lectura completa e incremental

Pruebas nuevas para lectura, offsets, BOM, endianess, reanudación y casos inválidos. Validación completada: CI 46518962044, commit b18b9255, SUCCESS; Área 1 710/710, Área 2 587/587, Área 3 1033/1033, integración 21/21, typecheck/build aprobados.


### Validación CI del snapshot UTF-32 — 2026-11-30

- Commit de código y pruebas validado: b18b9255d32296958e56ace582e86d05c5bf2cda.
- Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46518962044 — SUCCESS.
- Typecheck y build: áreas 1, 2 y 3 aprobadas.
- Pruebas: Área 1 710/710; Área 2 587/587; Área 3 1033/1033; integración cruzada 21/21. Fallos: 0.
- Cierre: la ampliación UTF-32LE/BE queda VALIDADA TÉCNICAMENTE en el lector TXT/Markdown completo, mapa byte↔UTF-16, streaming y cursor de reanudación 1.1.0.
- Alcance que sigue parcial: no se valida aquí extracción UTF-32 dentro de EPUB/DOCX/PDF, todas las codificaciones heredadas ni autodetección sin BOM. La ruta sin BOM requiere encoding explícito; sin ello se mantiene UTF-8 estricto.
- Cobertura lingüística: esta validación técnica no acredita idiomas adicionales de los 30 ni pares adicionales de las 870 direcciones de traducción.


## 2026-11-30 — ING-001A: matriz declarativa de capacidades por formato

**Objetivo:** cerrar el inventario técnico pendiente antes de ampliar lectores, separando capacidades reales de contratos consumidores y dependencias del anfitrión.

**Implementación:** `src/format-capability-matrix.ts` con matriz versionada 1.0.0, ID de trabajo ING-001A y diez formatos; API `getFormatCapabilityMatrix` / `getFormatCapability`. La salida es serializable, profundamente inmutable y determinista; el lookup es exacto y no adivina por MIME/extensión.

**Cobertura:** TXT/Markdown (lector binario local), EPUB/DOCX/PDF digital (adaptadores que consumen el lector anfitrión), PDF escaneado (contratos/sidecars/rasterización parcial sin renderer/OCR productivo), imagen raster independiente, HTML, RTF y ODT (no implementados). Por formato se registra firma como hint y propietario de verificación, MIME de referencia, codificación, estructura, metadatos, estados/errores, límites, fidelidad, módulos, documentos y pruebas.

**Decisiones:** un ZIP genérico no se trata como prueba de EPUB/DOCX/ODT; MIME/extensión no acreditan autenticidad; PDF digital y escaneado se separan; el validador PNG del flujo PDF no se interpreta como importador de imágenes. No se implementa parsing nuevo ni se duplican lectores anfitriones.

**Validación:** 35 pruebas de matriz cubren IDs, determinismo, inmutabilidad, búsquedas exactas, ownership, límites, omisiones y brechas. Aprobadas como parte de la suite de Área 1 (745/745) en CI #46521736920; Área 2 587/587, Área 3 1036/1036, integración 21/21 y typecheck/build aprobados.


### Corrección de CI ING-001A — 2026-11-30

Se aisló el fallo de la primera CI: expresión regular mal formada en un test de la matriz (barras literales de la ruta de recursos). Se sustituye por comparación literal con `includes`. El catálogo/typecheck/build ya había compilado; la suite de Área 1 no pudo cargar el archivo de test. Repetir suite y CI sobre el nuevo snapshot.


### Segunda corrección de CI ING-001A — 2026-11-30

Se completó el barrido del archivo de pruebas después de que CI #46521263274 encontrara expresiones regulares adicionales con barras sin escapar. Se reemplazan por comparaciones literales; no se modifica la lógica de la matriz. Nueva CI pendiente.


### Ajuste de expectativas ING-001A — 2026-11-30

Los tests ya se ejecutan; se corrigieron dos comparaciones sensibles a capitalización en las frases de firma TXT y ausencia de detección automática de idioma OCR. Se mantiene el texto de catálogo y se hace la aserción case-insensitive. Revalidar CI.


## Validación técnica ING-001A — CI #46521736920

- **Commit funcional validado:** `12454c404bbd261f179cf080691e9983507faa6d`.
- **Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46521736920 — SUCCESS.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 745/745 (incluye 35 pruebas de la matriz); Área 2 587/587; Área 3 1036/1036; integración real 21/21. Fallos: 0.
- **Cierre:** ING-001A VALIDADA para el inventario declarativo, sus contratos públicos, ownership, límites y estado de madurez.
- **Alcance no promovido:** ING-001 completa sigue PARCIAL; la matriz no inspecciona archivos ni implementa firmas/MIME, parsing de EPUB/DOCX/PDF ni OCR independiente. Esas capacidades requieren ING-002 y sus propios lectores/productores.


## 2026-11-30 — ING-002A: prevalidación binaria superficial y coherencia de formato

**Objetivo:** rechazar contradicciones evidentes y archivos fuera de presupuesto antes de entregar bytes a un lector propietario, sin duplicar parsing o descompresión.

**Implementación:** `src/format-preflight.ts`; API pública `preflightDocumentFormat` y tipos/resultados desde `src/index.ts`; matriz de capacidades ING-001A como referencia de ownership y madurez. Contrato 1.0.0, resultado serializable e inmutable.

**Firmas/hints:** PDF (búsqueda acotada a 1024 bytes), ZIP genérico, PNG, JPEG, TIFF LE/BE, RTF, HTML débil y BOM UTF-8/16/32. TXT/Markdown permanecen extension-only porque no tienen firma binaria fiable. PDF no distingue digital/escaneado. ZIP no autentica EPUB/DOCX/ODT; solo propone candidato y exige validación del paquete.

**Política de coherencia:** extensión/MIME/firma se contrastan separadamente; MIME genérico no autentica; MIME desconocido advierte pero no invalida por sí solo una firma exacta; ZIP con extensión arbitraria se rechaza; firmas relevantes truncadas, nombres con rutas/controles/bidi y límites excedidos se rechazan. Presupuesto de 64 MiB global, con 20.000.000 bytes para contenedores/PDF; el caller puede reducir, nunca ampliar.

**Seguridad explícita:** no abre rutas, no usa red, no copia ni modifica el buffer, no decodifica, no descomprime, no inspecciona cifrado, rutas internas, CRC, expansión, objetos PDF ni XML hostil. El informe marca estos controles como no inspeccionados/no ejecutados. El lector/host debe realizar la validación profunda antes de extraer recursos.

**Pruebas:** 68 casos sintéticos para firmas, prefijos truncados, offset PDF, ZIP genérico/subtipo candidato, MIME/extensión conflicts, BOM, formatos no implementados, límites, rutas/controles/bidi, no exposición de bytes, inmutabilidad y determinismo. Typecheck/build/tests/CI ejecutados y aprobados en workflow #46525379322, commit `30bd9570`: Área 1 813/813, Área 2 604/604, Área 3 1036/1036 e integración 21/21.

**Límite:** ING-002A es solo preflight. ING-002 general continúa parcial hasta que los lectores propietarios implementen y prueben cifrado, traversal interno, ZIP bombs, CRC, límites expandidos, parsing hostil y truncamiento de contenedores.


### Corrección de compilación ING-002A — 2026-11-30

La CI #46524735943 detectó paréntesis de cierre ausente en la condición compuesta de conflicto MIME/firma (TS1005, línea 445). Se agrega el cierre sin alterar la lógica de detección. Repetir CI completa.


### Corrección de typecheck ING-002A — 2026-11-30

Se añadieron `not-found` al union de checks y un objeto `FormatPreflightInput` explícitamente tipado después de validar la entrada. Se eliminaron los casts directos desde `RecordValue` a la interfaz pública. Revalidación CI pendiente.


### Ajuste de semántica MIME y límites ING-002A — 2026-11-30

La CI #46525060505 ejecutó 813 pruebas de Área 1 (809 pasaron, 4 fallaron), y todas las pruebas de áreas 2/3 e integración pasaron. Se detectó una regla MIME redundante que rechazaba `text/plain` para Markdown aunque la ficha de extensión lo admite; se elimina la segunda intersección genérica porque la compatibilidad de extensión ya se comprueba contra su lista MIME propia. Se alinean las expectativas entre `generic` (application/octet-stream para PDF) y `generic-container` (application/zip para EPUB), y se corrige un fixture que fijaba `maxBytes: 1` pero esperaba el límite por defecto. La configuración de caller continúa pudiendo reducir el presupuesto.

Repetir typecheck/build y suites completas en el snapshot corregido.


## Validación técnica ING-002A — CI #46525379322

- **Commit funcional validado:** `30bd9570ce6f4c6b0291bdc81ec5603ff6c3db90`.
- **Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46525379322 — SUCCESS.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 813/813; Área 2 604/604; Área 3 1036/1036; integración real 21/21. Fallos: 0.
- **Cierre:** ING-002A VALIDADA TÉCNICAMENTE para prevalidación superficial de firma/MIME/extensión, contradicciones, truncamiento relevante, nombres/entrada y límites.
- **Alcance que sigue parcial:** ING-002 general no se declara completa. Cifrado, ZIP bombs, traversal interno, CRC, relaciones de expansión, XML/OOXML, estructura PDF y extracción segura permanecen delegados al parser/lector propietario.


## 2026-11-30 — LNG-001B: validación contra IANA Language Subtag Registry

**Objetivo:** cerrar la brecha entre analizar sintaxis RFC 5646 y validar subtags registrados/restricciones Prefix, sin imponer consultas remotas ni ampliar automáticamente la allowlist del proyecto.

**Implementación incorporada:** parser local IANA con File-Date, separadores %%/campos/repeticiones/continuaciones, preservación de campos, límites, SHA-256 y salida inmutable. Validador de language, extlang, script, region, variant, grandfathered y redundant; compara Prefix secuencialmente y expone Preferred-Value como recomendación sin modificar el tag. Extensiones devuelven partial porque requieren registros específicos; private-use no se registra.

**Archivos:** src/language-subtag-registry.ts, src/index.ts, tests/language-subtag-registry.test.mjs, docs/LANGUAGE_SUBTAG_REGISTRY.md, actualización de catálogo/backlog/inventario, estado y bitácora.

**Validación inicial:** CI #46527863972 SUCCESS sobre `cfd3448bf0595ba6f541b9cca1950bbb2aa5f118`; typecheck/build 1/2/3; Área 1 830/830, Área 2 604/604, Área 3 1046/1046 e integración 21/21; fallos 0. Tras esa CI se detectó una discrepancia normativa en Prefix (Extended Filtering), variantes genéricas sin Prefix y cardinalidad extlang; se incorporó la corrección, cuya nueva CI queda pendiente. Benchmark específico no ejecutado. Fixtures sintéticos no sustituyen conformidad contra el snapshot IANA completo ni certifican su autenticidad.


## 2026-11-30 — Cierre LNG-001B

**Commit:** `d858e9682e90b6ac40fe12d595c0813a459bc68f`.  
**CI:** [#46529314792](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46529314792) SUCCESS. Typecheck/build áreas 1/2/3; pruebas Área 1 830/830, Área 2 621/621, Área 3 1046/1046, integración 21/21; cero fallos.

**Correcciones RFC 5646/RFC 4647:** Extended Filtering para Prefix; variantes pueden omitir Prefix o declarar varios; extlang declara exactamente uno; Suppress-Script solo en language/extlang y una vez; Prefix mismatch es warning porque la especificación usa SHOULD. Se agregaron escenarios para subtags intermedios, variante genérica y cardinalidad de Prefix.

**Rendimiento:** benchmark general de streaming en Área 1 pasó sus cuatro escenarios (16/64 MiB ASCII, 16 MiB UTF-8 mixto, consumidor lento). No es benchmark del parser IANA; medir coste/heap de parsear el registro completo queda como siguiente tarea específica.

**Siguiente tramo:** revisar campos/cross-references restantes del snapshot IANA (Scope, Macrolanguage, fechas y Preferred-Value por tipo), conseguir y verificar una muestra/snapshot oficial reproducible sin acoplar red al parser, y ampliar tests con rangos reservados/private-use de script/region. No declarar cobertura operativa de idiomas ni traducción basándose solo en BCP 47.


## 2026-11-30 — LNG-001C: validación de metadatos y referencias IANA

Se implementa una segunda fase semántica sobre el objeto inmutable de LNG-001B. Se comprueban Added/Changed/Deprecated, Scope, Macrolanguage, Suppress-Script, Preferred-Value por tipo, Prefix y unicidad/equivalencia de Description. Las relaciones se resuelven sobre los índices completos del snapshot. Se conserva el parser sin red, sin mutación y con tolerancia a campos futuros. Se añade `tests/language-subtag-registry-metadata.test.mjs`; typecheck/build/CI pendientes.


## Cierre LNG-001C — 2026-11-30

LNG-001C queda VALIDADA TÉCNICAMENTE en CI #46536089437 (SUCCESS) sobre `a256a3e864218b87b1ddfc848c5ecff25dda5a8f`: typecheck/build 1/2/3; Área 1 842/842, Área 2 635/635, Área 3 1054/1054; integración 21/21; cero fallos. Se valida metadata `Added/Changed/Deprecated`, `Scope`, `Macrolanguage`, `Suppress-Script`, `Preferred-Value`, Prefix y reglas de Description en fixtures sintéticos con referencias adelantadas. Próximo tramo: validar el snapshot oficial completo, con hash/procedencia verificados y reporte de registros excepcionales; no se debe confundir esta entrega con soporte operativo de idiomas.


## 2026-11-30 — LNG-001D: verificación de snapshot IANA contra ancla externa

Se incorpora `verifyIanaLanguageSubtagRegistrySnapshot`: valida origen canónico IANA, File-Date, SHA-256 UTF-8 y recordCount contra un ancla de confianza externa; parsea y corre metadata validation antes de devolver `matched`. No hace fetch, no sigue redirecciones y no actualiza archivos. Se documenta que un hash autocalculado no acredita procedencia. Suite `language-subtag-registry-snapshot.test.mjs` con 8 grupos; typecheck/build/CI pendientes.


## Cierre LNG-001D — 2026-11-30

LNG-001D queda VALIDADA TÉCNICAMENTE en [CI #46536733800](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46536733800), SUCCESS sobre `47b2f916034e98ea72d21e7eb63bfe27b05214ed`: typecheck/build 1/2/3; Área 1 850/850, Área 2 635/635, Área 3 1054/1054; integración 21/21; cero fallos. El verificador compara URL canónica, File-Date, SHA-256 UTF-8 y recordCount contra ancla externa, y solo devuelve `matched` si también pasan parser y metadata validation. No autentica por sí mismo el ancla ni la adquisición HTTP; sigue pendiente fijar un manifest real por proceso autenticado y ejecutar auditoría de snapshot oficial completo.


## Revalidación LNG-001C — 2026-11-30

Se corrige el grammar Extended Language Range para permitir subtags posteriores de longitud 1 a 8 conforme a RFC 4647 §2.2; ejemplo incluido `en-u-ca`. La CI #46538259738 quedó SUCCESS sobre `e58ae9a9e28b129ad13c8494921b6d0f4f670aca`: typecheck/build 1/2/3; Área 1 851/851, Área 2 638/638, Área 3 1058/1058; integración 21/21; fallos 0. LNG-001C vuelve a quedar validada técnicamente en ese snapshot.


## 2026-11-30 — LNG-001E: CLI de auditoría local IANA

Se añade CLI que ejecuta el verificador contra archivos locales. Lee snapshot UTF-8 estricto y trust anchor JSON; permite informe JSON en una ruta nueva y establece códigos de salida estables. Sin HTTP ni actualización automática, sin dependencias externas y sin autenticación de firma: la procedencia del ancla sigue siendo del host. Cinco grupos de pruebas; CI pendiente.


## Cierre LNG-001E — 2026-11-30

CLI local `npm run audit:iana` validada en CI #46539262907 (SUCCESS) sobre `7c475508dda4f40d777de2785d6b0953f3f69116`: typecheck/build 1/2/3; Área 1 856/856, Área 2 638/638, Área 3 1061/1061, integración 21/21; cero fallos. La herramienta consume snapshot y trust anchor locales, genera JSON y evita sobrescritura; cinco grupos de pruebas. No autentica firmas ni obtiene datos de red. Falta ejecutar el CLI con el snapshot completo y un manifest autenticado por el proceso de release.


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


## Orden de ejecución histórico — 2026-12-01 (sustituido por AUT-DATA-30)

Este bloque registra la secuencia anterior de inventario LNG-011A, adquisición LNG-011B, corpus/gold LNG-011C y auditoría LNG-011D. Sirve como historia de decisiones, no como instrucción para reiniciar una auditoría en cada sesión. La orden actual está al comienzo de este plan y en docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md: producir contenido nuevo en los idiomas, comenzando por 120 textos (4 × 30 idiomas base), y después ampliar las variantes/familias. El cierre de G-DATA-30 sigue siendo un requisito separado para aprobar/activar los paquetes y habilitar la interpretación de producto.


## LNG-011A — reconocimiento inicial de fuentes, 2026-11-30

Se añade `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md`. El listado oficial de Universal Dependencies 2.19 muestra treebanks para los 30 códigos del objetivo. Esto acredita una ruta candidata para datos anotados de POS/morfología/sintaxis, no un paquete aprobado: cada repositorio debe superar revisión de su `LICENSE`, `README`, fuente textual, tamaño, género, splits, variante y derechos del contenido base. UD es una colección de licencias diferentes y algunas treebanks están limitadas a uso no comercial; la licencia de la anotación puede no cubrir el texto fuente.

Se documentan también CLDR 49 (locale/formatos; cobertura variable), OMW (wordnets; revisar componente y proyecto original), OPUS-100 (paralelo, inglés-céntrico/no balanceado) y Common Voice (voz/transcripción, licencia por dataset y condiciones de privacidad). Ningún recurso se ha descargado ni incorporado durante el reconocimiento inicial.

**Estado real:** 30/30 idiomas con al menos un treebank candidato UD 2.19; 0/30 paquetes propios completos; 0 recursos acreditados con derechos finales aprobados; corpus reales/gold del proyecto no incorporados. G-DATA-30 continúa bloqueada.

**Próximo paso obligatorio — LNG-011A.2:** auditar los repositorios/treebanks concretos y la licencia de sus datos fuente uno por uno, verificar volumen y splits, locales/variantes y cobertura. No iniciar LNG-011B con un recurso no aprobado. Fuentes y tabla por idioma en `docs/INVENTARIO_FUENTES_DATOS_30_IDIOMAS.md`.


## 2026-11-30 — Consolidación documental y próxima acción P0

Se añadió `GUIA_MAESTRA_DOCUMENTACION.md` como índice operativo completo. Debe leerse al inicio de cada sesión y sirve para localizar las especificaciones y evidencias; no reemplaza la prioridad maestra ni el backlog.

**Punto de control vigente:** LNG-011A solo tiene reconocimiento inicial de fuentes. UD 2.19 enumera treebanks candidatos para los 30 idiomas, pero no hay recursos aprobados con derechos definitivos acreditados ni datasets descargados e incorporados. Por ello, paquetes completos permanecen en **0/30**, corpus gold reales aprobados en **0 acreditados** y G-DATA-30 en **BLOQUEADO**.

**Secuencia de trabajo sin saltos:**
1. Completar LNG-011A.2: ficha individual por treebank/dataset y licencia de anotaciones y texto fuente, versión, variante, tamaño, géneros, splits, cobertura y restricciones.
2. Aprobar únicamente recursos con derechos suficientes para el uso previsto y registrar la justificación.
3. Ejecutar LNG-011B: adquisición autorizada, preservación del original, manifiesto, normalización no destructiva, SHA-256 y verificaciones reproducibles.
4. Ejecutar LNG-011C: corpus representativos y gold revisado por idioma/variante, particiones sin fuga y controles de privacidad.
5. Ejecutar LNG-011D y cerrar formalmente G-DATA-30 con evidencia 30/30.
6. Solo entonces habilitar LNG-012 (interpretación correcta por idioma y variante).

Esta actualización es de documentación; no representa ejecución de LNG-011B ni progreso numérico en los paquetes de datos.


## Resultado LNG-011A.2 — revisión documental inicial de licencias, 2026-11-30

Se creó `docs/AUDITORIA_LICENCIAS_UD_30_IDIOMAS.md`, con candidatos por cada uno de los 30 códigos, referencias exactas a README/LICENSE de la release UD 2.19, licencias declaradas, límites de tamaño/género/variantes y bloqueos de procedencia. Los SHA son de metadata README/LICENSE, no de archivos de datos.

**Hallazgos principales:** se seleccionaron candidatos no-NC para la mayoría de los idiomas, pero quedan sin aprobación porque la licencia del treebank no prueba por sí sola que el texto original sea redistribuible. Spanish-AnCora tiene una discrepancia entre el campo CC BY 4.0 y la nota de que hereda GNU del corpus original. Urdu-UDTB es NC-SA 4.0; ALIF es BY-SA 4.0 pero el preview declara 5.000 ejemplos en train; Maḵẖzan declara 6,26M palabras y permite análisis/desarrollo, pero no redistribuir texto bruto. Bengalí (BRU), griego (GUD), turco (GB), tailandés (TDT) y tamil (MWTT) tienen candidatos con cobertura reducida. Norwegian Bokmål y Nynorsk deben seguir separados.

**Política pendiente que no se puede saltar:** comprobar si se autoriza data externa BY/SA como datos separados del runtime o si la restricción de proyecto propio/no terceros exige crear/encargar los corpora con derechos del proyecto. No integrar ningún dataset antes de esa decisión documentada y del permiso del texto fuente.

**Progreso honesto:** 30/30 idiomas con candidatos de datos anotados identificados; 0 recursos con permiso final acreditado para el proyecto; 0 archivos de corpus descargados; 0 checksums de datos; 0/30 paquetes completos. G-DATA-30 BLOQUEADA.

**Siguiente paso histórico de LNG-011A.3 (corte 2026-11-30):** derechos del texto fuente y compatibilidad de licencia. Este punto describe el antiguo flujo de revisión de fuentes y no es la tarea de una nueva sesión; prevalece AUT-DATA-30 y la producción de contenido en los idiomas.


## 2026-11-30 — PROPIO-01 y LNG-011B/CLDR de referencia

Se adopta en Área 1 la política transversal de desarrollo propio `docs/POLITICA_DESARROLLO_PROPIO_SIN_TERCEROS.md`. Todo el software funcional debe ser implementado por el proyecto. No usar programas, paquetes, bibliotecas, frameworks, modelos ni servicios externos como motor funcional. Node/TypeScript/Git/CI son infraestructura de desarrollo según la política, no capacidades propias del producto.

Se adquirieron 30 archivos XML CLDR 49, `root.xml` y LICENSE como referencia externa aislada, con release fijada a commit y manifiesto SHA-256. El contenido no se carga en runtime, no es autoría propia y no completa paquetes lingüísticos. El script de adquisición/verificación es propio, usa solo módulos built-in de Node y no instala dependencias.

**Próximos pasos:** (1) cerrar auditoría OWN-01-01 de imports/dependencias/procesos/workflows; (2) definir schema propio para paquetes por idioma/variante; (3) diseñar corpus originales/encargados con derechos otorgados al proyecto; (4) implementar herramientas propias de captura, anotación, empaquetado y auditoría; (5) completar gold/particiones y G-DATA-30. LNG-012 permanece bloqueada. El conteo continúa 0/30 paquetes completos propios.


## Corrección post-CI — CLDR root SHA-256

La primera CI del snapshot CLDR aprobó build/typecheck y comprobó los 30 archivos de locale. Dos asserts fallaron por el SHA-256 erróneo asignado al archivo fallback `root.xml`; Node informó el digest `7447cc014ec93a1425a2ab51e3d2b5cc48e6865c95350caa0fca36cbebcc93e6`. Se corrige el manifiesto y se vuelve a ejecutar la misma suite antes de declarar la subcapa CLDR validada. Los 30 hashes de los locales permanecen sin cambios.


## 2026-11-30 — CI de corrección del snapshot CLDR 49: éxito

- **Workflow:** [Cross-area contract integration #46548448481](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46548448481).
- **Commit evaluado:** `e8f273639fa345c7f543995ffe7717419f56d734` (manifiesto con el SHA-256 corregido de `root.xml`).
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Área 1:** **866/866** pruebas aprobadas. Incluye 30 XML locale con tamaño, identidad, SPDX y SHA-256; fallback root; LICENSE; imports built-in del script; ejecución CLI `--check` sin red.
- **Área 2:** **666/666** pruebas aprobadas.
- **Área 3:** **1085/1085** pruebas aprobadas.
- **Integración real 1→2→3:** **21/21** aprobadas.
- **Resultado:** workflow SUCCESS. La discrepancia del hash root registrada en la primera ejecución quedó corregida. Los 30 SHA-256 de locale no cambiaron.
- **Límite:** esta CI valida la adquisición/verificación de la subcapa CLDR de referencia. No transforma CLDR en recurso propio, no valida corpus gold ni paquetes lingüísticos completos, y no abre G-DATA-30 (continúa 0/30).


## LNG-011B — pipeline propio de paquetes (2026-11-30)

Se implementa el primer bloque de infraestructura de adquisición propia:
- validador de manifiestos y cobertura por familia/variante en `src/language-data-package.ts`;
- API pública añadida en `src/index.ts`;
- verificación incremental de tamaño y SHA-256 sin cargar el archivo entero en memoria;
- reglas para recursos creados por el equipo o encargados con derechos cedidos al proyecto;
- doble revisión humana, privacidad y adjudicación gold;
- 30 plantillas de manifiesto vacías y registro maestro en `data/own-language-packs/`;
- auditor local de archivos en `scripts/audit-own-language-packages.mjs`;
- pruebas en `tests/language-data-package.test.mjs` y `tests/own-language-package-registry.test.mjs`.

**Estado real:** plantilla 30/30; recursos reales 0; paquetes READY_OFFLINE 0/30. Las plantillas no son datos ni avance de adquisición. El material CLDR 30/30 sigue siendo solo referencia externa; no entra en los paquetes funcionales.

**Siguiente acción:** ejecutar/cerrar CI de la nueva suite; luego realizar adquisición/creación y revisión por familias/variantes. Piloto recomendado: es, zh-Hans/zh-Hant y ar con manejo RTL, pero no promover el piloto a completo hasta cubrir todos los requisitos del paquete y todas las variantes objetivo.


## 2026-11-30 — CI de paquetes propios 30 idiomas: Área 1 validada

- **Workflow:** [Cross-area contract integration #46550627567](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46550627567).
- **Commit evaluado:** `2d7b8d14cb870ffd7bd9619597f9f862db8394ff`.
- **Typecheck/build:** Áreas 1, 2 y 3 aprobaron.
- **Área 1:** **886/886** pruebas, 0 fallos. Incluye el nuevo validador `language-data-package.ts`, las reglas de origen/titularidad/privacidad/revisión/gold, la integridad SHA-256 por streaming, las 30 plantillas, las variantes contra el catálogo y el auditor local. La prueba `el auditor no confunde las plantillas vacías con datos adquiridos y bloquea G-DATA-30` pasó (caso 726 del runner).
- **Auditor:** la suite prueba que las 30 plantillas vacías se clasifican como PENDING; READY_OFFLINE 0/30; G-DATA-30 permanece BLOQUEADA. Ninguna plantilla cuenta como dato real.
- **Área 2:** **688/689** pruebas; falló una prueba de la política de imports estáticos. El log sitúa el problema en `2/tests/own-development-policy.test.mjs:44`: el escáner extrajo el texto `], key:` de `2/src/verbal-ellipsis-candidates.ts` y lo interpretó como si fuera un módulo externo. No se atribuye ese fallo a Área 1 ni se modifica la carpeta 2 desde aquí.
- **Área 3:** **1115/1115** pruebas, 0 fallos.
- **Integración real 1→2→3:** **21/21** pruebas, 0 fallos.
- **Resultado global:** workflow `failure` únicamente por el test de Área 2; las suites de Área 1/3 y la integración cruzada pasaron.
- **Conclusión de Área 1:** el esquema, sus controles y el auditor local quedan validados por CI en este snapshot. **No** significa que se hayan adquirido recursos lingüísticos reales: recursos propios dentro de los paquetes **0**, paquetes READY_OFFLINE **0/30**, G-DATA-30 **BLOQUEADA**.
- **Próximo trabajo:** mantener la propiedad de esta carpeta y comenzar a incorporar corpus/recursos originales o encargados con derechos del proyecto, por idioma y variante, hasta cumplir familias, revisión doble, gold y hashes. No iniciar LNG-012.


## LNG-011B.2 — entrada local segura para recursos propios

**Estado:** implementación añadida; validación CI pendiente al momento de registrar el cambio.

- Crear un CLI de entrada local que reciba un archivo real creado/encargado, no lo descargue ni lo transforme, preserve bytes y calcule SHA-256 incremental.
- Validar identidad de idioma/variante, familia, script, dirección, titularidad del proyecto, cesión, creador, procedencia, privacidad y estado de revisión.
- Proteger paquetes con lock exclusivo, rutas confinadas a `1/`, rechazo de enlaces simbólicos, IDs duplicados y no sobrescritura; actualizar el manifiesto atómicamente.
- Mantener revisión `pending` por defecto; exigir revisión doble/adjudicación para gold. Los contadores de corpus son evidencia declarada y deben auditarse contra documentos reales.
- Añadir tests de bytes exactos, integridad, derechos, variantes, corpus incompleto, duplicados y concurrencia.
- Documentar el proceso en `docs/OWN_LANGUAGE_RESOURCE_INTAKE.md`.

**Criterio de cierre:** typecheck, build y suite de pruebas de Área 1 en CI; el resultado se registra con el run exacto. Esta herramienta no cambia los contadores de adquisición por sí sola. El siguiente hito depende de que existan archivos originales con derechos del proyecto y sean incorporados por idioma/variante.


## LNG-011B.3 — aceptación de corpus a nivel de documento

**Prioridad alta.** Ingresar literatura, diálogo y gold únicamente como JSONL 1.0.0 por documento. Para cada variante: 3 documentos auténticos, 3 fuentes independientes, 2 titulares, 2 géneros y particiones `development`/`validation`/`test` sin reutilizar fuentes. Cada fila requiere texto original en su variante, script presente en el texto, dirección coherente, derechos y privacidad aprobados con referencia verificable, y propietario/proveedor diferenciados.

**Criterio de cierre de esta tarea:** los tests verifican estructura multiescritura para los 30 códigos base y variantes críticas, hashes y copia exacta. Estos tests no equivalen a adquisición. Incorporar archivos verdaderos, revisar contratos y pasar `audit:own-data`. Mantener G-DATA-30 bloqueada hasta completar 14 familias por todas las variantes acordadas.


## LNG-011B.4 — recepción incremental por variante

Para corpora literarios, diálogo y gold, permitir recursos JSONL por una o varias variantes explícitas. `--variant-tags` es obligatorio y solo puede seleccionar tags del manifiesto. El validador exige documentos y particiones completos para cada tag seleccionado, pero no exige que un único archivo cubra todas las variantes de ese idioma. Continuar recibiendo lotes por variante y familia hasta cerrar las 14 × 97 combinaciones objetivo. Ejecutar auditoría global después de cada lote; no marcar paquete completo antes de tiempo.


**Estado de la dependencia de variantes:** Área 3 sincronizó el scope a 97 y añadió la validación específica Bokmål/Nynorsk. No volver a tratar 93 como alcance vigente; la obtención real continúa 0/97.


## LNG-011B.5 — inventario de brechas accionable

Usar el informe de esquema 1.1.0 para seleccionar siguiente adquisición: `missingFamilyVariantPairs` enumera cada familia/tag y `variantCoverage` detalla las 14 familias por variante. La aceptación de lotes nuevos se valida contra esta lista. Mantener el cierre 14 × 97; no confundir presencia con aprobación humana o integridad.


## LNG-011B.5 — tres capas de aceptación del recurso

La auditoría debe distinguir por par idioma/familia/variante: recurso declarado en el manifiesto, archivo íntegro tras SHA-256/byteLength y recurso aprobado por revisión. Un recurso faltante se muestra en `missingFamilyVariantPairs`; uno con bytes no verificados en `unverifiedFamilyVariantPairs`; uno sin revisión aprobada en `unapprovedFamilyVariantPairs`. No contabilizar manifiestos declarativos como adquisición aprobada.


## Estado de auditoría 1.1.0 — CI aprobada

El informe granular pasó CI (#46563430660) con build/typecheck, Área 1 923/923, Área 2 755/755, Área 3 1143/1143 e integración 21/21. Próxima brecha prioritaria: vincular las referencias de derechos/titular de cada documento JSONL a un expediente de cesión real y comprobar alcance de idioma/variante/familia/uso antes de aceptar recursos. No convertir una referencia de cadena en aprobación legal.

## LNG-011B.6 — datos regionales CLDR 49 adquiridos

**Hecho:** 29 XML regionales con contenido incorporados desde el commit CLDR fijado, 6.140.835 bytes, 18 grupos de idioma. Manifiesto: `data/reference/cldr/49/VARIANT_MANIFEST.json`; verificador: `npm --prefix 1 run verify:cldr-variant-reference`; documentación: `docs/CLDR49_VARIANTES_REGIONALES_ADQUIRIDAS.md`.

**Control de alcance:** auditoría de 97 tags: 59 locales con contenido (30 base +29 adicionales), 34 XML solo de identidad y 4 tags sin archivo directo. No contar stubs ni asumir que la etiqueta regional dispone de datos propios cuando el fichero es solo una identidad vacía. Resolver alias/likely-subtags por separado.

**Siguiente ejecución obligatoria:**
1. Consultar CI del commit más reciente y corregir cualquier fallo de typecheck/build/tests; no marcar validado hasta tener run exitoso.
2. Ejecutar `npm --prefix 1 run verify:cldr-reference` y `npm --prefix 1 run verify:cldr-variant-reference` en el entorno local/CI; registrar salida y bytes.
3. Resolver los 4 tags CLDR sin archivo directo y documentar qué 34 locales solo heredan contenido, sin contarlos como datos regionales independientes.
4. Continuar LNG-011A.3: cerrar derechos del texto de cada treebank antes de incorporarlo; los README/licencias de anotación no autorizan automáticamente los textos fuente.
5. Preparar recepción de recursos propios creados/encargados con cesión verificable y revisión humana; cubrir las 14 familias por variante, no solo CLDR.
6. Mantener 0/30 paquetes propios completos y G-DATA-30 bloqueada hasta que los recursos auténticos, derechos, integridad y revisión superen la auditoría. No iniciar LNG-012.

## LNG-011B.7 — datos suplementarios CLDR 49 adquiridos

**Hecho:** 7 archivos suplementarios de referencia, 1.244.989 bytes, del commit CLDR fijado. Incluyen likely-subtags, alias/metadatos, day periods, rasgos gramaticales, sistemas de numeración, plurales y ordinales. Manifiesto `data/reference/cldr/49/SUPPLEMENTAL_MANIFEST.json`, verificador `npm --prefix 1 run verify:cldr-supplemental-reference`, documento `docs/CLDR49_SUPPLEMENTAL_ADQUIRIDOS.md`.

**Siguiente paso inmediato:** revisar reglas exactas de probable subtags, alias y herencia para los 4 nombres sin archivo directo (`zh-CN`, `zh-TW`, `zh-HK`, `no-NO`); registrar mapping y parent chain con evidencia del release fijado. No convertir una referencia heredada en datos regionales independientes.

**Validación:** consultar CI que ejecuta tests de manifiestos/verificadores regionales y suplementarios; registrar resultado exacto. Ejecutar también los dos comandos locales `verify:cldr-variant-reference` y `verify:cldr-supplemental-reference`.

**Después:** ampliar las fuentes de datos autorizadas más allá de CLDR. No descargar treebanks con derechos del texto subyacente pendientes ni tratar la licencia de anotación como permiso del texto. Recibir recursos propios creados/encargados y revisados por personas competentes. Mantener G-DATA-30 bloqueada y LNG-012 sin iniciar.

## LNG-011B.8 — auditoría de alias y herencia implementada

**Implementado:** `scripts/audit-cldr-locale-aliases.mjs`, `tests/cldr-locale-aliases.test.mjs`, comando `npm --prefix 1 run audit:cldr-locale-aliases` y documento `docs/CLDR49_ALIAS_HERENCIA_4_ETIQUETAS.md`.

**Resultado esperado de la auditoría:** zh-CN y zh-TW resuelven a locales CLDR de identidad con herencia; zh-HK resuelve a zh-Hant-HK, con archivo de contenido; no-NO se maximiza a no-Latn-NO y mantiene no como grupo general, sin colapsarse en nb/nn.

**Próximo paso:** confirmar el workflow/CI de la suite que incluye los nuevos tests; corregir fallos antes de marcar validado. Después, ampliar el inventario de locale inheritance para las 97 etiquetas, manteniendo por separado file-exists, identity-only, content-bearing, alias mapping y parent fallback. No sumar una etiqueta a cobertura regional propia por simple resolución o herencia.

A continuación continuar la adquisición de datos de las familias ausentes con rights review del texto fuente y creación/encargo de recursos propios. Mantener 0/30 y G-DATA-30 bloqueada mientras no existan archivos propios autorizados para las 14 familias de cada variante.

## LNG-011B.9 — completar el snapshot suplementario CLDR 49

**Hecho:** el manifiesto suplementario ahora cubre los 20 XML de `common/supplemental/`, 2.231.696 bytes, con SHA-256 individual y licencia global Unicode-3.0. Verificador `npm --prefix 1 run verify:cldr-supplemental-reference`; prueba `tests/cldr-supplemental-reference-data.test.mjs`.

**Próximo paso:** confirmar CI de los cambios de verificador de alias/herencia e inventario suplementario; corregir cualquier fallo y registrar el run exitoso. Mantener separadas las 30 bases, 29 locales regionales con contenido, 5 XML identity-only y 20 XML suplementarios. Los 34 stubs identificados en el árbol fuente no equivalen a cobertura regional autónoma.

Después, continuar la auditoría de derechos de treebanks y la recepción de recursos lingüísticos funcionales creados/encargados con derechos directos al proyecto. No contar CLDR externo como léxico, corpus o gold propios. G-DATA-30 sigue bloqueada.

## LNG-011B.10 — UCD 18.0.0, datos Unicode transversales adquiridos

**Hecho:** 28 archivos oficiales de UCD 18.0.0 incorporados bajo `data/reference/ucd/18.0.0/`, 10.214.045 bytes. Manifiesto por archivo con SHA-256 y Git blob SHA; licencia Unicode License V3 original preservada. Verificación: `npm --prefix 1 run verify:ucd-reference`; prueba `tests/ucd-reference-data.test.mjs`; documentación `docs/UCD18_REFERENCIA_ADQUIRIDA.md`.

**Validación pendiente:** confirmar CI de la suite que incorpora este verificador; corregir cualquier fallo antes de declarar aprobado.

**Próxima brecha real:** avanzar más allá de datos Unicode/CLDR hacia recursos lingüísticos por idioma: léxico, morfología, sintaxis, corpus de narrativa/diálogo y gold. Auditar derechos de texto fuente de treebanks y crear/encargar recursos con cesión verificable. No contar UCD ni CLDR como paquetes propios. Mantener 0/30 y G-DATA-30 bloqueada hasta cumplir las 14 familias × 97 variantes con pruebas reales.

## Ajuste LNG-011B.10 — pruebas UCD de salto de línea

Se añadió `auxiliary/LineBreakTest.txt`: el snapshot UCD de referencia queda en 29 archivos / 13.392.795 bytes. El manifiesto, verificador y test se ajustaron a ese total. La prueba cubre datos de conformidad de línea junto con grafemas, palabras y oraciones.

No registrar `BidiTest.txt` como adquirido: la transferencia completa falló y sigue pendiente. La validación CI del manifiesto de 29 archivos es el siguiente chequeo.


## Continuidad P0 — actualización 2026-12-01

- [x] Añadir tercer lote léxico candidato (32 conceptos × 30 idiomas base) y actualizar 30 manifiestos a 0.0.4.
- [x] Verificar desde GitHub los 30 JSONL: 32 filas cada uno, parseo JSON, SHA-256 y byteLength contra su manifiesto.
- [ ] Ejecutar `npm --prefix 1 run audit:own-data`, typecheck, build y suite completa en un checkout local actualizado.
- [ ] Obtener revisión lingüística humana y derechos/autoría verificables; los borradores AI-assisted permanecen pending.
- [ ] Recibir o encargar corpus originales auténticos, diálogo y gold; no sustituirlos por texto sintético.
- [ ] Completar las 12 familias restantes y las 67 variantes regionales no cubiertas; conservar la separación entre tag base y variantes.
- [ ] Superar G-DATA-30 (30/30 READY_OFFLINE) antes de iniciar LNG-012.

Detalle de la entrega: `docs/OWN_ORIGINAL_LEXICON_EXPANSION_32_V03.md`.

## P0 — contención e integración de léxico candidato (2026-12-01)

- [x] Preservar las 960 filas v0.3.0 en `packages/{code}/drafts/`.
- [x] Restaurar manifiestos a `0.0.3`, tres recursos y 48 filas activas por idioma.
- [x] Añadir índice de 30 hashes y byteLength.
- [x] Añadir verificador Node y prueba dedicada.
- [ ] Coordinar con Área 2 un inventario versionado de recursos y filas, sin valores rígidos.
- [ ] No activar v0.3.0 hasta contar con revisión humana y contrato validado.
- [ ] Resolver con los responsables los fallos CLDR/UCD y `zh-Hans`, sin modificar `2/` ni `3/` desde Área 1.
- [ ] Completar las familias y variantes restantes; G-DATA-30 sigue bloqueada.


## P0 actualizado — 2026-12-01

- [x] Fijar los 30 archivos borrador mediante Git blob SHA-1 del árbol del repositorio y calcular SHA-256 desde Node sobre bytes exactos.
- [x] Añadir verificador y test que prueban el estado no registrado y los 48 léxicos activos por idioma.
- [ ] Resolver contrato dinámico de Área 2 y revisión lingüística humana antes de activar v0.3.0.


## LNG-011B.12 — borrador tipográfico propio para 30 idiomas

- [x] Crear seis muestras originales por idioma base para `punctuation-typography` (180 muestras).
- [x] Mantener los datos fuera de `manifest.resources` hasta resolver revisión y compatibilidad inter-área.
- [x] Añadir índice por idioma, digests, verificador UTF-8/JSONL y prueba negativa de alteración de bytes.
- [ ] Ejecutar typecheck, build, suite completa y `npm --prefix 1 run verify:punctuation-drafts`; registrar CI.
- [ ] Obtener revisión nativa independiente para los 30 idiomas y confirmar formalmente derechos.
- [ ] Extender el trabajo a tags regionales con material independiente/revisado; no inferir cobertura regional desde el tag base.
- [ ] Acordar contrato versionado con Área 2 antes de registrar familias adicionales en manifiestos activos.

El lote es un borrador asistido por IA, no gold ni corpus empírico. No cambia los pares familia × variante aprobados ni G-DATA-30.


### Evidencia CI — LNG-011B.12 (2026-12-01)

La ejecución del commit \`d72fd65bd40637e3573d917f25a077d64a373fdd\` confirmó typecheck/build de las tres áreas y las dos pruebas nuevas del lote tipográfico. El lote se mantiene no registrado hasta revisión y acuerdo del contrato.

Resultado global: Área 1 934/937 por tres fallos CLDR/UCD; Área 2 798/800 por dos errores de sintaxis en tests existentes; Área 3 1180/1180; integración cruzada 21/21. No declarar suite global aprobada. Las pruebas nuevas del lote pasaron, pero la aceptación de calidad lingüística/derechos sigue pendiente y G-DATA-30 no cambia.


### LNG-011B.13 — validación del léxico propio (2026-12-01)

- [x] Añadir contrato JSONL para lexicon y validador por entrada.
- [x] Exigir mínimo de 16 entradas por variante.
- [x] Evitar IDs y conceptos duplicados dentro y entre archivos del paquete.
- [x] Integrar validación en staging y auditoría offline.
- [x] Exigir evidencias de revisión doble por fila antes de aprobar.
- [ ] Confirmar typecheck, build y suite de Área 1 en CI.
- [ ] Ejecutar auditoría completa de los 30 paquetes con el nuevo validador.

Nota histórica de ese corte: no se añadieron datos ni se promovió cobertura; entonces se propuso revisar los 60 recursos léxicos y su validación tipada. Esa acción instrumental queda subordinada a la prioridad actual: añadir contenido lingüístico nuevo en los 30 idiomas y 97 variantes.


### LNG-011B.14 — validar muestras originales de ortografía y Unicode (2026-12-01)

- [x] Definir contrato para seis tipos Unicode por variante.
- [x] Comparar codePoints y codePointCount contra el texto sin normalizarlo.
- [x] Rechazar muestras incompletas, tipos/IDs duplicados y procedencia no propia.
- [x] Integrar validación en staging y auditoría offline.
- [x] Crear pruebas unitarias, staging y comprobación de los 30 paquetes existentes.
- [x] Confirmar typecheck/build y que las pruebas nuevas del validador y staging pasan en CI.
- [x] Registrar evidencia de integridad técnica de los 30 recursos ortográficos (180 muestras; revisión humana sigue pendiente).

No se añadieron datos ni se aprobó contenido. Los 180 ejemplos mantienen revisión nativa pendiente.


**CI verificada (run 46582265331):** typecheck/build correcto; nueva prueba de los 30 paquetes léxicos y nueva prueba de los 30 paquetes Unicode pasan. Área 1 968/971 por tres fallos CLDR/UCD previos; Área 2 855/855; Área 3 1185/1190 por cinco fallos del contrato de idiomas/variantes; integración 21/21. El workflow completo no está verde. Próximo paso dentro de Área 1: resolver y documentar los tres fallos CLDR/UCD sin incorporar datasets al proyecto ni modificar material externo de terceros; después continuar con otras familias propias. G-DATA-30 sigue bloqueada.


### LNG-011B.15 — validador de puntuación/tipografía propia (2026-12-01)

- [x] Definir seis tipos de muestra por variante.
- [x] Validar correspondencia Unicode, scripts, dirección, IDs y tipos únicos.
- [x] Separar aprobación lingüística de confirmación formal de derechos.
- [x] Integrar el contrato en staging y auditoría para futuros recursos JSONL.
- [x] Añadir prueba de las 180 muestras existentes en los 30 idiomas y pruebas de staging.
- [x] Confirmar typecheck/build y que las pruebas nuevas del validador/staging pasan en CI.
- [ ] Mantener el recurso como borrador hasta disponer de revisión nativa y expediente formal de derechos.

No se altera el número de pares activos: el borrador punctuation-typography no está registrado ni cuenta como cobertura.


## CI de punctuation-typography — verificación 2026-12-01

Ejecución: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46583043969 (commit probado 3def0d3bc3aaea34d73e4af4e41b4f14c545b6ae).

Type-check y build de las tres áreas: correctos. La nueva suite de puntuación validó las 180 muestras originales de los 30 idiomas (seis tipos por idioma, SHA-256, revisión lingüística pendiente y derechos pendientes). También pasaron los tests de validación JSONL y las tres pruebas de staging: conservación de bytes, rechazo de aprobación con derechos pendientes y bloqueo de tipos duplicados. El bloque de puntuación no produjo fallos.

Resultado global: Área 1, 987/990 pruebas; las tres fallidas son las comprobaciones CLDR/UCD preexistentes (320, 960, 962). Área 2, 855/855. Área 3, 1185/1190; permanecen cinco fallos de contrato de idioma/variante (595, 600, 601, 602, 617), fuera de este cambio. Integración entre áreas, 21/21. Workflow general: FAILURE; no se declara CI verde.

El borrador de puntuación sigue unregistered-draft y no aumenta cobertura: no se añadió a ningún manifiesto y sus 180 muestras conservan revisión nativa y confirmación formal de derechos pendientes.


### LNG-011B.16 — verificar borradores léxicos v0.3.0 sin promover (2026-12-01)

- [x] Validar 30 borradores con el contrato JSONL léxico compartido.
- [x] Validar 60 recursos léxicos activos con el mismo contrato.
- [x] Rechazar solapamientos de conceptos/IDs entre borrador y paquetes activos.
- [x] Añadir regresión negativa con mutación temporal de un paquete.
- [x] Mantener 960 filas fuera de manifiestos y conservar packageIntegration=false.
- [ ] Confirmar ejecución independiente de npm run verify:lexicon-drafts con build previo en el commit más reciente.
- [ ] Mantener bloqueo de integración hasta que contrato/consumidor de Área 2 acepte nueva versión.

No se han registrado los 960 términos: siguen borradores asistidos por IA y pendientes de revisión nativa.


## Verificación cruzada de léxico v0.3.0 — CI 2026-12-01

Ejecución: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46583625793 (commit probado 2dcef9ca558359839924ccaf901c0814aa13e013).

Type-check/build de las tres áreas: correcto. Área 1: **988/991**; las pruebas nuevas de validación de borradores, los 30 idiomas, el contrato léxico compartido y la mutación negativa de solapamiento pasaron. Tres pruebas ajenas a este cambio siguen fallando en referencias CLDR/UCD (320, 961, 963). Área 2: **855/855**. Área 3: **1185/1190**, con cinco fallos del catálogo de variantes (595, 600, 601, 602, 617). Integración entre áreas: **21/21**. Workflow global: **FAILURE**, no verde.

El verificador confirma 30 archivos de borrador con 32 filas por idioma (960), 60 recursos activos con 48 filas por idioma (1.440), y cero solapamientos de conceptId entre v0.3.0 y el contenido activo. La prueba negativa cambia una copia temporal de un concepto activo a BREAD y confirma que el verificador lo rechaza. v0.3.0 sigue fuera de manifiestos, revisión nativa pendiente; no aumenta la cobertura ni sustituye la integración pendiente con Área 2.


## LNG-011B.17 — preparar y auditar borradores textuales para revisión (2026-12-01)

- [x] Redactar tres tipos de texto original preliminar para cada código base de la lista de 30 idiomas.
- [x] Crear un único JSONL en `drafts/` con IDs estables, idioma/script/dirección declarados y estados explícitos de revisión pendientes.
- [x] Mantener el lote fuera de los manifiestos de runtime y no sumarlo a la cobertura de 14 familias.
- [x] Añadir verificador y pruebas negativas de lote incompleto.
- [x] Documentar alcance y límites en docs, README, prioridad, bitácora y estado.
- [ ] Ejecutar `npm --prefix 1 run verify:original-language-samples` en CI/checkout disponible y registrar SHA-256/byteLength reales.
- [ ] Obtener revisión lingüística competente independiente por idioma y registro de correcciones.
- [ ] Resolver derechos, titularidad/cesión y privacidad con evidencias verificables antes de cualquier promoción.
- [ ] Crear lotes propios de corpus documental por variante con fuentes independientes y particiones sin fuga; estos 90 borradores no satisfacen sus umbrales.
- [ ] Continuar LNG-011B en familias restantes y 97 tags; mantener LNG-012 bloqueada hasta G-DATA-30.

**Resultado aceptado de esta tanda:** colección preliminar de 90 borradores disponibles para revisión; **ningún aumento** de paquetes completos ni de pares de cobertura aprobada.


## LNG-011B.17 — resultado de CI (2026-12-01)

- [x] Typecheck/build de las tres áreas en el workflow 46692796574.
- [x] Tres pruebas nuevas de la colección: aprobadas (casos 808–810).
- [x] Integración real entre áreas: 21/21.
- [ ] Resolver los tres fallos previos de Área 1 en referencias CLDR/UCD; no alterar hashes o conteos sin recuperar y verificar los bytes fuente.
- [ ] Resolver los fallos independientes de las suites de Áreas 2 y 3 en sus carpetas propietarias.
- [ ] Obtener revisión humana competente, cesión/derechos y privacidad para cada borrador antes de cualquier promoción.
- [ ] Obtener documentos auténticos originales por variante con fuentes/titulares independientes, géneros y splits sin fuga.

El workflow global sigue en FAILURE. Resultado de LNG-011B.17: nuevas pruebas aprobadas, calidad lingüística/derechos pendientes y **ningún cambio en G-DATA-30**.


## AUT-DATA-30 / LNG-011B.18 — crear materiales faltantes y cubrir las 67 variantes restantes

- [x] Convertir la instrucción del propietario («cualquier cosa que necesites la creas tu») en regla permanente documentada.
- [x] Crear 67 textos regionales originales, uno por cada variante adicional de los 30 idiomas.
- [x] Cubrir los cuatro tags adicionales del grupo noruego `nb`, `nb-NO`, `nn`, `nn-NO`, conservando `no`/`no-NO` como grupo propio.
- [x] Separar cada borrador de los manifiestos funcionales; mantener revisión nativa/regional, derechos y privacidad pendientes.
- [x] Añadir verificador, pruebas de cobertura y comando npm.
- [ ] Ejecutar CI y registrar resultados exactos.
- [ ] Ampliar de una a múltiples muestras por variante y cubrir las 14 familias.
- [ ] Obtener revisión competente real y expediente de derechos/privacidad; no fabricar fuentes independientes ni aprobaciones.
- [ ] Mantener G-DATA-30 bloqueada hasta la aceptación completa de los 30 paquetes y 97 variantes.

**Salida de esta tanda:** 67/67 variantes regionales adicionales con un texto original candidato. En conjunto con la colección base previa, 97/97 etiquetas tienen una muestra de borrador; no significa 97 variantes completas ni cobertura aprobada.


## Corrección de LNG-011B.18 — umbral Unicode del verificador

- [x] Diagnosticar por CI que `String.length` cuenta unidades UTF-16 y no puntos de código.
- [x] Cambiar el mínimo de muestra a 20 puntos de código con spread Unicode, sin modificar textos ni tags.
- [ ] Repetir CI y exigir 3/3 pruebas nuevas aprobadas.
- [ ] Registrar el resultado CI final en docs y bitácora.


## LNG-011B.19 — suplemento regional de 134 textos

- [x] Crear micro-narrativa original para cada una de las 67 variantes adicionales.
- [x] Crear diálogo original para cada una de las 67 variantes adicionales.
- [x] Validar en la preparación 134 filas, 67 tags, 30 códigos y 67 filas por tipo.
- [x] Mantener autoría asistida/revisión pendiente, fuera de los manifiestos.
- [x] Añadir verificador, pruebas, comando npm y documentación.
- [ ] Ejecutar CI sobre el commit publicado y confirmar 3/3 pruebas del lote.
- [ ] Confirmar también 3/3 pruebas de LNG-011B.18 tras corregir longitud UTF-16 a puntos de código.
- [ ] Continuar las familias faltantes y revisión competente por variante; no presentar esta colección como corpus empírico ni gold.

**Producción preliminar:** 291 textos (90 base + 201 regionales) para 97 etiquetas. **Cobertura aprobada:** sin cambios; G-DATA-30 sigue bloqueada.


## Resultado CI de LNG-011B.18–19

- [x] Typecheck/build de las tres áreas: correctos en CI 46696533948.
- [x] Tres pruebas de LNG-011B.18: pasaron (casos 811–813).
- [x] Tres pruebas de LNG-011B.19: pasaron (casos 814–816).
- [x] Tres pruebas de la colección base: pasaron (casos 808–810).
- [x] Integración real: 21/21.
- [ ] Corregir los tres fallos CLDR/UCD en Área 1, sin cambiar recursos externos ni fijar hashes sin comprobar origen y bytes.
- [ ] Coordinar con Área 2 sus dos fallos del piloto de auditoría de corpus asistido.
- [ ] Coordinar con Área 3 sus cuatro fallos de readiness/report/locale; no editar su carpeta desde Área 1.
- [ ] Continuar adquisición propia de las familias restantes por cada variante.
- [ ] No promover borradores a corpus/gold ni cerrar G-DATA-30 sin todos los requisitos.

Suite Área 1 997/1000; Área 2 887/889; Área 3 1202/1206. Workflow global FAILURE, no verde.


## LNG-011B.20 — ortografía/Unicode para las 67 variantes adicionales

- [x] Crear seis muestras originales por variante regional: 67 × 6 = 402.
- [x] Cubrir los seis tipos establecidos por el contrato de ortografía/Unicode.
- [x] Calcular y registrar codePoints desde la cadena exacta, sin normalizar.
- [x] Crear índice con IDs, tags, escritura/dirección declaradas, byteLength y SHA-256 global/por variante.
- [x] Añadir verificador, pruebas de cobertura, alteración de puntos de código y lote incompleto.
- [x] Mantener el conjunto en drafts, fuera de manifiestos.
- [ ] Ejecutar CI y confirmar los cuatro tests nuevos aprobados.
- [ ] Obtener revisión competente de cada variante y confirmación formal de derechos antes de promover.
- [ ] Continuar con grapheme-segmentation para las 97 variantes; no iniciar interpretación LNG-012.

**Resultado de producción:** 402 muestras regionales nuevas; junto a las 180 muestras base, 582 muestras candidatas para las 97 etiquetas de la familia orthography-unicode. Cobertura aprobada: sin cambios.


## Evidencia CI definitiva — LNG-011B.20

- [x] Type-check/build de las áreas 1, 2 y 3.
- [x] Cuatro pruebas del nuevo lote ortográfico regional aprobadas (casos 819–822).
- [x] Integridad final recalculada tras corregir el espacio final: 402 filas, 67 tags, SHA-256 `b3171c72540f507dea20eec8622078f9736edde8d2433634807220d12ff0a691`, 409.466 bytes.
- [x] Área 2 891/891 e integración cruzada 21/21.
- [ ] Resolver tres fallos de referencias CLDR/UCD en Área 1 sin modificar hashes/contadores sin auditar bytes de origen.
- [ ] Coordinar con Área 3 sus seis fallos de readiness/report/locale; no editar su carpeta desde Área 1.
- [ ] Seguir con `grapheme-segmentation` por las 97 variantes, manteniendo datos candidatos fuera de los manifiestos hasta revisión.
- [ ] Mantener G-DATA-30 bloqueada hasta aprobación completa; no iniciar LNG-012.

Área 1: 1001/1004; Área 3: 1215/1221; workflow general FAILURE. Los cuatro tests nuevos de LNG-011B.20 pasaron, pero CI global no está verde.


## LNG-011B.21 — preparar grapheme-segmentation por variante

- [x] Crear seis sondas candidatas por cada una de las 67 variantes adicionales (402 registros).
- [x] Incluir secuencia básica, combinantes, unidad compleja, puntuación/espacio, emoji ZWJ/bandera y texto mixto.
- [x] Calcular offsets acumulados UTF-16 desde las listas de clusters propuestas.
- [x] Añadir índice por variante, verificador JSONL/hash y cuatro pruebas positivas/negativas.
- [x] Mantener el lote en drafts, con revisión pendiente y sin elevarlo a gold.
- [ ] Ejecutar CI y registrar resultado real de las cuatro pruebas nuevas.
- [ ] Obtener revisión competente independiente de límites complejos antes de cualquier gold.
- [ ] Continuar con word-segmentation por variante; mantener G-DATA-30 bloqueada.


## Resultado CI de LNG-011B.21 — sondas candidatas de grafemas

- [x] Type-check/build de Área 1 y Área 2.
- [x] Cuatro pruebas nuevas aprobadas (casos 443–446).
- [x] Auditoría transversal del corpus asistido 30 idiomas/97 variantes aprobada.
- [x] Datos: 402 filas, 67 tags, SHA-256 `feb1c55337e20a2888457227e1edc7ca081334b037c1912ccfecca19f7da4871`.
- [ ] Resolver tres fallos CLDR/UCD anteriores de Área 1 sin cambiar hashes/conteos sin evidencia de origen.
- [ ] Coordinar con Área 3 cinco errores de tipos por valores posiblemente undefined en `3/src/multilingual-corpus-readiness.ts`; Área 1 no debe modificar esa carpeta.
- [ ] Reejecutar CI cuando Área 3 corrija el build; en esta ejecución se omitieron su suite y la integración.
- [ ] Continuar con word-segmentation en los 97 tags; mantener las fronteras de grafemas como propuestas no gold.
- [ ] Mantener G-DATA-30 bloqueada hasta la aceptación completa.


## 2026-12-01 — LNG-011B.22: captación original por idioma y variante

Se añadió docs/PLAN_CAPTACION_ORIGINAL_30_IDIOMAS.md como procedimiento de recepción de datos propios, con requisitos por variante, corpus original, derechos, privacidad, revisión humana y comandos de staging/auditoría. No cambia la secuencia LNG-011A–D ni G-DATA-30. No se debe presentar una muestra IA como corpus empírico humano; AUT-DATA-30 sí ordena seguir creando contenido original asistido para los idiomas. La recepción de corpus humano y su validación de derechos se mantienen como vía separada. La siguiente acción de producción es añadir contenido nuevo a los archivos de datos, no esperar aportes externos. La siguiente acción de adquisición efectiva es recibir material original humano encargado o creado por el equipo, verificar derechos directos y revisión competente, ingresarlo con stage:own-data y ejecutar audit:own-data. Hasta entonces el conteo empírico sigue 0/30 paquetes completos.


## 2026-12-01 — LNG-011B.23: automatizar el inventario accionable de brechas

Hito histórico de la herramienta LNG-011B.23: se propuso ejecutar plan:own-data para asignar brechas. La matriz es auxiliar; una nueva sesión debe crear contenido nuevo en los idiomas antes de añadir o volver a ejecutar herramientas, conforme a AUT-DATA-30.


## Siguiente tramo P0 — LNG-011B.24

La cobertura de trabajo tiene ahora un baseline léxico de 16 conceptos para las 67 variantes no-base, separado de los 30 recursos activos. Mantenerlo como borrador. Nota histórica de aquel corte: se recomendaba revisión humana por variante y validación de derechos antes de aprobar. Esa condición sigue aplicando a la aprobación, pero no suspende la producción de borradores originales: la próxima sesión debe añadir contenido nuevo a los idiomas conforme a AUT-DATA-30. No contar borradores como corpus empírico ni promoverlos automáticamente.


## Siguiente tramo P0 — LNG-011B.25

La colección de puntuación/tipografía ahora tiene una baseline candidata para 62 variantes no-base. Primero cerrar CI del contraste de hashes/bytes. Después crear seis muestras propias específicas para las cinco variantes Hant/TW/HK que se dejaron fuera por incompatibilidad con la fuente Hans; no traducir ni transcribir automáticamente las muestras simplificadas como si fueran tradicionales. A continuación obtener revisión humana competente por locale y derechos. Mantener todas las baselines no revisadas fuera de los manifiestos activos y G-DATA-30 bloqueada.


## Continuidad P0 — cierre del lote de puntuación/tipografía

La familia ya dispone de un borrador candidato para las 67 variantes no-base: 372 muestras en 62 variantes de escritura compatible y 30 muestras en cinco etiquetas Hant independientes. Cerrar CI de los tests de hash/byte y contrato por variante. Después, revisar cada variante con personas competentes, prestando atención especial a zh-Hant-TW y zh-Hant-HK; documentar derechos y correcciones, no elevar automáticamente estados. Seguir con las familias obligatorias que aún no tienen recurso candidato y con la captación de corpus humanos originales para todas las 97 variantes.


## Continuidad P0 — LNG-011B.27

Se dispone de una baseline candidata de segmentación de palabras en 97 variantes (194 sondas). Cerrar CI del generador y de los offsets UTF-16; después, la revisión humana deberá adjudicar las fronteras por idioma y variante, especialmente en chino, japonés, tailandés y lenguas con clíticos/afijos. No convertir ninguna propuesta en gold por pasar pruebas estructurales. Continuar con sentence-segmentation, morphology, syntax y nombres/transliteración; mantener corpus empíricos y derechos pendientes hasta contar con aportes humanos autorizados.


## Continuidad P0 — tras LNG-011B.27

El lote de 194 sondas de segmentación de palabras ya supera sus cuatro pruebas específicas y reproduce íntegramente el JSONL publicado (SHA-256 validado por CI). Mantenerlo como borrador pendiente de adjudicación nativa. La siguiente familia candidata a desarrollar es `sentence-segmentation` para las 97 variantes, con límites y offsets explícitos; conservar ejemplos como no-gold/no-empíricos y revisar scripts/dirección por idioma. En paralelo, corregir por separado los tres bloqueos CLDR/UCD heredados. No interpretar ni elevar ninguna familia a soporte productivo antes de la revisión humana y del cierre G-DATA-30.


## Continuidad P0 — LNG-011B.28

La familia `sentence-segmentation` tiene ahora una baseline candidata para 97 variantes (194 muestras / 388 spans) con offsets UTF-16 reconstruibles. Cerrar CI de la generación reproducible y las cinco pruebas nuevas. Después, revisión humana por idioma/variante y adjudicación, con atención a abreviaturas, elipsis, diálogo, citas, números y ausencia de terminador en tailandés. Mantener los datos como borrador hasta esa revisión. A continuación abordar morphology, syntax y names/transliteration, manteniendo como prioridad la captación humana autorizada para completar todas las familias y corpus.


## Evidencia y siguiente paso — LNG-011B.28

La generación candidata de `sentence-segmentation` para las 97 variantes supera sus cinco pruebas específicas en CI (workflow 46713702008). El test final ya compara registros JSON independientemente del orden de propiedades y valida los bytes declarados. Mantener las 388 fronteras en estado de propuesta. Hito histórico de LNG-011B.28: construir un protocolo de revisión/adjudicación. El kit técnico ya está publicado. Para nuevas sesiones, no repetir otro kit: producir contenido nuevo de idiomas y familias, manteniendo el estado de revisión pendiente cuando no exista evidencia humana.


## Continuidad P0 — LNG-011B.29

Se dispone de una recepción auditable para obtener correcciones humanas sobre las 194 sondas de segmentación de oraciones: dos revisores independientes por muestra y adjudicación separada de desacuerdos. Cerrar CI de los validadores. Hito histórico de LNG-011B.29: generar el kit de revisión de oraciones y recibir respuestas humanas. El kit ya existe; esta secuencia no debe repetirse como prioridad de una nueva sesión. AUT-DATA-30 ordena producir contenido nuevo en los idiomas; las plantillas no cuentan como contenido.


## Entrega distribuible — LNG-011B.29

El kit vacío de revisión humana está versionado y listo para distribución interna: 194 expedientes, dos slots por muestra, hash del texto y referencias a 97 variantes. Ejecutar `npm --prefix 1 run create:sentence-segmentation-review-kit` lo verifica de forma idempotente. Recibir respuestas en JSONL bajo `1/` y auditar con `npm --prefix 1 run audit:sentence-segmentation-reviews -- --reviews <archivo> [--adjudications <archivo>]`. No registrar nombres ni correos en Git. No contabilizar los slots como revisiones ni los borradores IA como corpus humano. La prioridad sigue siendo obtener material humano original/autorizado y completar los paquetes.


## LNG-011B.32 — kit de revisión doble para word-segmentation (2026-12-01)

- [x] Publicar 194 plantillas y 388 slots vacíos para revisión humana doble.
- [x] Ejecutar las siete pruebas específicas del kit en CI; las siete pasaron.
- [x] Sincronizar el kit de sentence-segmentation con los hashes de su fuente actual.
- [x] Mantener approvedGoldCount=0, packageIntegration=false y G-DATA-30 sin efecto.

**Resultado:** kit técnico publicado; 194 plantillas, 388 slots, cero respuestas humanas y cero gold. Esta tarea queda cerrada como soporte y no vuelve a ser la prioridad operativa.

## DATA-30 — adquisición de escritos (fase posterior, no operativa en Carpeta 1)

La producción y adquisición masiva de escritos se difiere a Carpeta 2 hasta que RUNTIME-30 supere sus criterios de aceptación. La autorización AUT-DATA-30 y los documentos históricos se conservan como especificación para esa fase. En Área 1 solo se crean muestras sintéticas originales cuando son necesarias para probar una capacidad del runtime. No iniciar nuevas tandas de corpus, variantes ni kits de adquisición como sustituto de código, integración y pruebas RUNTIME-30.


## Subavance LNG-003F.1 — escritura china simplificada/tradicional

Se amplió el recolector de evidencia regional de seis a ocho tags evaluados, incorporando `zh-Hans` y `zh-Hant`. Se detectan quince caracteres contrastivos por forma ortográfica dentro de secuencias Han continuas; la señal conserva offsets UTF-16 y no permite inferir país o región. Pruebas nuevas cubren ambas escrituras, texto mixto, ausencia de marcadores y prefijo astral. CI pendiente de confirmación. Siguiente tarea RUNTIME-30: ampliar casos adversariales/negativos por los grupos de escrituras compartidas sin relajar la abstención `und`.


## Prioridad vigente por solicitud del propietario — CONTENIDO-30

La prioridad de trabajo de contenido vuelve a estar activa: producir material sustantivo, original y redactado directamente en los 30 idiomas base, en archivos de datos dentro de `data/own-language-packs/drafts/`. Esta orden explícita del propietario prevalece sobre las entradas históricas que relegaban AUT-DATA-30 a una fase posterior. No sustituirla por sesiones de kits, índices, auditorías o documentación vacía.

**Lote publicado:** 120 textos nuevos (4 × 30), IDs `{code}-004`–`{code}-007`, cuatro clases por idioma; acumulado de los lotes textuales v0.1.0 + v0.2.0: 210 textos, siete por idioma. Ver `docs/OWN_ORIGINAL_LANGUAGE_CONTENT_BATCH_120.md`.

**Siguiente producción:** nuevo lote de contenido directamente en los 30 idiomas, ampliando léxico contextual, ejemplos morfológicos y ejemplos sintácticos anotados como datos candidatos. Mantener por separado los contadores de contenido producido, revisión nativa, derechos/privacidad, corpus empírico, gold, paquetes aprobados y runtime. No declarar como aprobado lo que siga pendiente.

## Hito completado — OWN-MORPH-SYNTAX-120 (2026-12-01)

- [x] Publicar 120 registros originales asistidos: cuatro por cada uno de los 30 idiomas base.
- [x] Cubrir dos clases morfológicas y dos clases sintácticas por idioma.
- [x] Verificar tras publicación JSONL, 30 códigos, 120 IDs únicos, cuatro registros por idioma y offsets UTF-16 de los spans.
- [x] Registrar longitud UTF-8 (149.031 bytes) y SHA-256 (`67e95ca682514d5edd7c9d1507f7642c01a650073693c0d3d6e9fe7f5fbde7ba`).
- [x] Mantener el lote en borradores, sin integración a manifiestos y sin declararlo corpus humano o gold.
- [ ] Obtener revisión competente de hablantes nativos y resolver las correcciones.
- [ ] Crear material original específico para las 67 variantes regionales; no cambiar solo la etiqueta de un texto base.
- [ ] Ampliar paradigmas y construcciones sintácticas en nuevos lotes por idioma.

No se ejecutaron typecheck/build/CI: el hito modificó datos y documentación, no el runtime.

## Hito completado — OWN-REGIONAL-LEXICAL-67 (2026-12-01)

- [x] Añadir un registro léxico contextual original para cada una de las 67 etiquetas adicionales.
- [x] Contrastar la lista de tags con el inventario regional previo: 67/67.
- [x] Verificar JSONL, 67 IDs únicos, tamaño UTF-8 y estados de borrador/no integración.
- [x] Documentar diferencias candidatas, límites y necesidad de revisión nativa.
- [ ] Crear diálogos originales para las 67 variantes.
- [ ] Crear micro-narrativas originales para las 67 variantes.
- [ ] Ampliar paradigmas morfológicos y estructuras sintácticas regionales tras distinguir variantes con evidencia.

No se ejecutaron typecheck/build/CI: el cambio contiene datos y documentación, no código de runtime.

## Hito completado — OWN-REGIONAL-DIALOGUE-NARRATIVE-134

- [x] Crear un diálogo de dos turnos por cada uno de los 67 tags regionales adicionales.
- [x] Crear una micro-narrativa por cada uno de los 67 tags regionales adicionales.
- [x] Verificar 67 filas, tags coincidentes, IDs únicos y 134 unidades textuales.
- [x] Comprobar estados de borrador original, revisión pendiente y no integración.
- [x] Documentar bytes, límites y ruta de continuidad.
- [ ] Crear paradigmas morfológicos candidatos por variante sin inventar diferencias exclusivas.
- [ ] Crear ejemplos sintácticos regionales y anotaciones candidatas.
- [ ] Ampliar los registros de los 30 idiomas base con distintos géneros y registros.

No se ejecutaron typecheck/build/CI: lote de datos y documentación, sin cambios de runtime.

## Hito — OWN-REGIONAL-MORPH-SYNTAX-134 (2026-12-01)

- [x] Crear 134 registros nuevos, dos para cada una de las 67 variantes regionales adicionales.
- [x] Incluir un candidato morfológico y otro sintáctico por tag.
- [x] Verificar JSONL, 67 tags, IDs únicos, familias y offsets UTF-16 desde el archivo publicado.
- [x] Registrar bytes UTF-8, SHA-256, autoría, no integración y revisiones pendientes en ficha técnica.
- [ ] Revisar lingüísticamente los paradigmas y las oraciones con hablantes competentes de cada variedad.
- [ ] Ampliar paradigmas verbales, concordancia, derivación y subordinación para los 30 idiomas base.
- [ ] Añadir más construcciones sintácticas diferenciadas sin afirmar normas regionales no verificadas.

No se ejecutaron typecheck/build/CI: se añadieron datos y documentación, no código de runtime.

## Hito — OWN-BASE-VERB-AND-SYNTAX-60

- [x] Crear un registro verbal y uno sintáctico para cada uno de los 30 idiomas base.
- [x] Representar flexión o recursos analíticos según la lengua.
- [x] Verificar 60 filas, 30 idiomas, IDs únicos y offsets UTF-16 tras publicar.
- [x] Registrar longitud UTF-8 y SHA-256 en ficha técnica.
- [ ] Crear derivación y composición léxica para los 30 idiomas.
- [ ] Añadir subordinación condicional para los 30 idiomas.
- [ ] Ampliar después cláusulas relativas y completivas y revisar con hablantes competentes.

No se ejecutaron typecheck/build/CI: no se modificó código de runtime.

## Hito — OWN-BASE-DERIV-COND-60

- [x] Crear un recurso candidato de derivación/formación de palabras por idioma base.
- [x] Crear una oración condicional anotada por idioma base.
- [x] Verificar 60 filas, 30 idiomas, IDs y offsets UTF-16 después de publicar.
- [x] Registrar bytes y SHA-256 en la ficha del lote.
- [x] Añadir cláusulas relativas y completivas para los 30 idiomas: 60 registros publicados y verificados en OWN-BASE-RELATIVE-COMPLEMENT-60.
- [ ] Crear ejemplos de concordancia, referencia y orden de constituyentes.
- [ ] Revisar formas y anotaciones con hablantes competentes antes de aprobarlas.

No se ejecutaron typecheck/build/CI: el cambio añade datos, no código de runtime.


## Hito — OWN-BASE-RELATIVE-COMPLEMENT-60

- [x] Redactar una cláusula relativa original para cada uno de los 30 idiomas base.
- [x] Redactar un complemento oracional original para cada uno de los 30 idiomas base.
- [x] Anotar cabeza, cláusula relativa, relativizador o ausencia; predicado matriz, complemento y complementizador.
- [x] Verificar publicación, 60 IDs, cobertura 30/30, dos registros por idioma y spans UTF-16.
- [x] Registrar 83336 bytes UTF-8 y SHA-256 `115c1a18aa320ad6889d64ceb993a62691192adbd947631478b5554de25ad62d` en la ficha técnica.
- [ ] Revisar naturalidad, análisis y marcadores con hablantes competentes.
- [ ] Crear el siguiente lote de concordancia nominal/verbal y orden de constituyentes.
- [ ] Mantener los registros fuera de manifiestos hasta cumplir revisión, derechos y privacidad.

No se ejecutaron typecheck/build/CI: esta entrega modifica datos y documentación, no runtime.


## Hito — OWN-BASE-AGREEMENT-ORDER-60

- [x] Crear un patrón de concordancia o invariancia por idioma base.
- [x] Crear un ejemplo de orden de constituyentes por idioma base.
- [x] Separar concordancia visible, parcial e invariancia; no forzar categorías equivalentes.
- [x] Anotar spans UTF-16 y secuencias superficiales.
- [x] Verificar 60 filas, 60 IDs, cobertura 30/30, dos por idioma y orden lineal.
- [x] Registrar 80936 bytes UTF-8 y SHA-256 `b883c3203653515ed40d91839fc17d6e9269e2018c866661a3aaf4189c8a2cc6`.
- [ ] Revisar la naturalidad y el análisis de cada lengua con hablantes competentes.
- [ ] Crear negación e interrogación para los 30 idiomas.
- [ ] Mantener todos estos datos fuera de manifiestos hasta revisión, derechos y privacidad.

No se ejecutaron typecheck/build/CI: esta entrega añade datos y documentación, no código de runtime.


## Hito — OWN-BASE-NEGATION-INTERROGATIVE-60

- [x] Crear un ejemplo negativo para cada uno de los 30 idiomas base.
- [x] Crear una pregunta polar sí/no para cada uno de los 30 idiomas base.
- [x] Anotar alcance y marcadores negativos; estrategias interrogativas y marcadores.
- [x] Representar estrategias afijales, discontinuas, auxiliares, de partícula, orden, entonación y puntuación sin homogeneizarlas.
- [x] Verificar 60 filas, IDs únicos, cobertura 30/30, spans UTF-16 y procedencia.
- [x] Uniformar las notas `analysisNoteEs` en español y volver a verificar el archivo.
- [x] Registrar 82738 bytes UTF-8 y SHA-256 `747c2a929e0583988ad7ae6941487993b11a80b871a7fbcdcb9cef27b5110b81`.
- [ ] Revisar ejemplos y segmentación con hablantes competentes.
- [x] Crear datos de voz/diátesis y modalidad en los 30 idiomas.
- [ ] Mantener borradores fuera de manifiestos hasta revisión, derechos y privacidad.

No se ejecutaron typecheck/build/CI: esta entrega añade datos y documentación, no código de runtime.


## 2026-12-01 — OWN-BASE-VOICE-MODALITY-60

- **Objetivo:** añadir ejemplos originales de voz/diátesis y modalidad para los 30 idiomas base, sin traducir desde una lengua pivote ni usar textos/datasets de terceros.
- **Archivo:** `data/own-language-packs/drafts/own-original-voice-modality-60-v0.1.0.jsonl`.
- **Ficha:** `docs/OWN_ORIGINAL_VOICE_MODALITY_60.md`.
- **Contenido:** 30 construcciones pasivas candidatas y 30 construcciones de obligación/necesidad, dos por idioma; se anotan paciente, agente, partes del predicado, marcadores, expresión modal y alcance.
- **Verificación publicada:** recuperación desde GitHub `main`; 60 JSONL parseables, 60 IDs únicos, 30 idiomas, 30 registros por clase, cero errores en spans UTF-16 o metadatos; 78.839 bytes UTF-8; SHA-256 `0b4ebbbe0608ca5d3642520230228fccbb25b9a25fd3284747065b41b818027b`.
- **Correcciones realizadas antes del cierre:** separar auxiliar/predicado discontinuo en noruego y ajustar la estructura paciente-agente de la muestra pasiva urdu; después se volvió a recuperar y validar el archivo.
- **Commit final de datos:** `782699b9bd1e5b1b8775b39f31cd5b66d5436f1f`. Commit de la ficha: `19d9343ac14ad9f9e615d6392b5c98240ec9c233`.
- **Estado:** borradores originales asistidos; revisión lingüística por hablantes competentes, derechos y privacidad pendientes; no corpus empírico, no gold, no integración en manifiestos.
- **Pruebas:** validación estructural de datos, cobertura, unicidad, offsets, procedencia y SHA-256 ejecutada sobre el archivo publicado. No se ejecutaron typecheck/build/CI porque no se modificó código de runtime.

**Continuidad prioritaria:** producir el siguiente lote de 60 registros: aspecto verbal y referencia temporal, con un ejemplo de cada clase por idioma base.


## Datos externos licenciados — ejecución paralela (2026-12-05)

- [x] Actualizar autorización del propietario a uso externo lícito para entrenamiento y evaluación condicionados por licencia.
- [x] Activar Tatoeba solo para texto CC0 1.0 y CC BY 2.0 FR con validación por sentencia, atribución y trazabilidad.
- [x] Mantener audio excluido y staging privado; publicar solo resultados agregados.
- [x] Exponer comandos de adquisición, auditoría, preparación y entrenamiento n-grama con guardia por allowlist.
- [x] Activar workflow de entrenamiento RUNTIME-30, limitado a 1.000 registros por idioma por defecto.
- [ ] Verificar CI de Área 1 y ejecución del workflow; corregir cualquier bloqueo antes de declarar entrenamiento completado.
- [ ] Medir cobertura y calidad real por idioma; separar perfiles estadísticos de comprensión semántica/narrativa.
- [ ] Adaptar por separado Common Voice, CLDR, UD y otros recursos solo después de auditar sus licencias/condiciones y añadir manifiestos específicos.

**Límite de uso:** Tatoeba contiene oraciones y traducciones, no un corpus narrativo completo; no usar sus conteos como validación de personajes, acontecimientos, causalidad ni comprensión contextual.


### Ejecución de entrenamiento Tatoeba — 2026-12-05

- [x] Suite específica de política y regresión #47452468668: 16/16 verificaciones y 151/151 regresiones PASS.
- [x] Type-check, build, suite completa y benchmarks de la ejecución de entrenamiento superados.
- [ ] Esperar el resumen de adquisición/auditoría/entrenamiento del run #47452468650; no inferir cobertura por el estado `in_progress`.
- [ ] Si la adquisición se completa, auditar licencias, errores, distribución por idioma, hashes y perfil entrenado; documentar métricas agregadas únicamente.


### Diagnóstico del primer lote Tatoeba — 2026-12-05

- [x] Confirmar adquisición de 29.574 registros en los 30 códigos de idioma solicitados.
- [x] Confirmar que el pipeline se detuvo antes de entrenar y limpió el staging privado.
- [x] Hacer que el generador de manifiestos omita Common Voice cuando no tiene permiso específico.
- [x] Añadir resumen seguro de diagnóstico del manifiesto/lector.
- [ ] Validar con run #47453785928/#47453913895 que el manifiesto Tatoeba-only queda listo y el entrenamiento n-grama se ejecuta.
- [ ] Auditar distribución, registros rechazados, licencias y perfiles agregados; no declarar entrenamiento 30/30 hasta confirmar los 30 perfiles.

## RUNTIME-30 — entrega de relaciones gramaticales verificables (2026-12-05)

- [x] Crear reconciliador de morfología y sintaxis con alineación por offsets UTF-16 absolutos.
- [x] Conservar homografías y parses sintácticos alternativos sin elegirlos arbitrariamente.
- [x] Exponer coincidencia, ambigüedad, conflicto y falta de evidencia en el resultado documental.
- [x] Añadir siete pruebas específicas y obtener 7/7 PASS en la suite completa.
- [x] Validar build/typecheck y suite completa Área 1: 2.129/2.129 PASS; matriz Node.js 26 Linux/Windows/macOS: success.
- [x] Validar auditorías de paquetes propios y muestras originales 30 idiomas en el mismo workflow.
- [ ] Confirmar CI del test end-to-end que carga conjuntamente paquetes morfológico y sintáctico verificados en \`processLanguageDocument\`.
- [ ] Ampliar concordancia, casos/rasgos y relaciones entre cláusulas solo sobre paquetes con evidencia lingüística aprobada.
- [ ] Desarrollar desambiguación semántica contextual, idiomatismos y pragmática como capas distintas; no derivarlas solo de UPOS/dependencias.
- [ ] Cerrar validación independiente por hablantes competentes y gold para cada idioma/variante.

## RUNTIME-30 — compatibilidad de rasgos y validación integral (2026-12-05)

- [x] Implementar el cruce UPOS + dependencias sintácticas por offsets UTF-16 exactos.
- [x] Comparar FEATS explícitos en nsubj, amod y det cuando ambos extremos ofrecen evidencia comparable.
- [x] Distinguir consistent, conflict, ambiguous, unverified y not-applicable; no convertir rasgos no marcados en errores.
- [x] Mantener los arcos de dependencia originales sin reescritura ni corrección automática.
- [x] Validar los 30 locales base mediante paquetes sintéticos separados, cargados con comprobación de hashes y revisión del contrato, a través de processLanguageDocument.
- [x] Área 1 #47461955295: build/typecheck y 2.142/2.142 PASS, cero fallos; benchmark, auditoría de paquetes propios y muestras originales PASS.
- [x] Node.js 26: Ubuntu/macOS/Windows 3/3 SUCCESS.
- [x] Regresiones/política #47461955347: 151/151 regresiones y 16/16 verificaciones PASS.
- [ ] Confirmar CI #47462197063 que valida el arreglo del guard self-grep del workflow reference-only.
- [ ] Implementar preservación y exposición de relaciones de cláusula/conector con fuente y spans exactos.
- [ ] Ampliar comprobaciones de concordancia por idioma/variante únicamente con recursos explícitos y revisados.
- [ ] Obtener revisión lingüística independiente y gold para cada idioma/variante; mantener 0/30 y 0/97 hasta completar evidencia.



## RUNTIME-30 — preservación estructural de cláusulas (2026-12-05)

- [x] Preservar relation, construction, clause spans, roles y connector desde la anotación sintáctica verificada.
- [x] Convertir spans a offsets absolutos y revalidarlos contra la oración fuente.
- [x] Rechazar spans cruzados, textos alterados, conectores sin relación/cláusulas y procedencia malformada.
- [x] Exponer clauseEvidence en grammaticalRelationProfiles y versionar runtime a 1.5.0 / 0.6.23.
- [x] Pruebas directas 760–761 y E2E 770; integración 30 idiomas base test 769: PASS.
- [x] Área 1 #47462867490: 2.145/2.145 PASS, benchmarks y auditorías PASS; matriz Node.js 26 3/3.
- [x] Guard reference-only #47462867680: SUCCESS; no corpus externo adquirido.
- [ ] Terminar suite de integración transversal #47462867501; los builds 1/2/3 y los pasos de datos 30 idiomas ya pasaron, la suite final sigue en ejecución.
- [x] Alinear geométricamente los arcos de dependencia con spans de cláusula: misma cláusula, cruce de límite, raíz, solapamiento parcial o fuera de cláusulas anotadas.
- [ ] Obtener validación lingüística humana independiente y gold por idioma/variante; mantener 0/30 y 0/97 hasta que exista evidencia.


## Integración y cierre de cláusulas/dependencias (2026-12-05)

- [x] RUNTIME-30 alineación geométrica entre arcos de dependencia y spans de cláusula.
- [x] Clasificar within-same-clause / crosses-clause-boundary / root-attachment / partial-token-overlap / outside-annotated-clauses.
- [x] El solapamiento parcial emite warning y fuerza estado parcial; arcos y etiquetas originales no se reescriben.
- [x] Área 1 #47464052607: 2.146/2.146 PASS, 0 fallos; matriz Node.js 26 3/3; benchmarks y auditorías PASS.
- [x] Área 3 #47464355552: typecheck/build/suite PASS con LitBank y StorySparkQA bloqueados antes de leer los 29 registros históricos en cuarentena.
- [x] Área 2→3 #47464355519: builds/suites/auditoría e integración productor-consumidor PASS.
- [ ] Integración contractual global de las tres áreas #47464355540, pendiente de ejecución.
- [ ] Ampliar subordinación anidada/discontinua y validación lingüística independiente por idioma/variante.


## RUNTIME-30 — alineación de conectores con tokens (2026-12-05)

- [x] Exponer connectorTokenIds y connectorTokenAlignmentStatus.
- [x] Diferenciar conector de un token, multi-token, fuera de tokens y solapamiento parcial.
- [x] Marcar el perfil parcial cuando un span corta un token; no modificar el texto de origen.
- [ ] Confirmar CI específica de runtime 1.8.0 / 0.6.26 y perfil 1.5.0 / 0.5.0.
