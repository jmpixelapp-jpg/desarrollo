# Estado y progreso — Área 1: ingesta, lectura y comprensión estructural

Última actualización: 2026-11-29  
Identificador: ingestion | Contrato: 1.0.0 | Paquete: 0.1.0  
Modificaciones autorizadas: exclusivamente 1/.

## Misión

Obtener información documental con fidelidad, preservando texto, estructura, procedencia y offsets para las áreas posteriores. Esta área no decide el canon ni realiza análisis literario.

## Auditoría del anfitrión

Se identificaron lectores separados para TXT/Markdown, EPUB, PDF digital y DOCX. No se duplican ni modifican desde esta carpeta. Los PDF sin capa de texto digital requieren OCR; no se ha acreditado todavía un OCR local funcional.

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
| EPUB/PDF/DOCX | No duplicados deliberadamente | Lectores existentes del anfitrión | Fixtures de contrato |
| OCR local | Pendiente | — | Motor local con pruebas reales |
| Adaptador EPUB a modelos canónicos | Primera versión integrada sobre lector EPUB existente; validación local parcial | src/canonical-epub-adapter.ts; 26 pruebas | Consumir TOC/nav cuando esté expuesto; fixtures de EPUB y suite integrada; luego PDF/DOCX |
| Composición de libro canónico | Primera versión implementada para múltiples documentos TXT/Markdown; validación local parcial | src/canonical-book-model.ts; 20 pruebas focalizadas | Adaptadores de metadatos EPUB/PDF/DOCX, páginas respaldadas y validar paquete completo |
| Modelo canónico de documento | Primera versión implementada en TXT/Markdown; validación local parcial | src/canonical-document-model.ts; 22 pruebas | Ampliar a libros multiarchivo, capítulos/partes/páginas por fuente y validar suite integrada |
| Mapa byte↔UTF-16 | Implementado en primera versión; validación aislada | src/byte-utf16-offset-map.ts; 12 pruebas focalizadas | Ejecutar suite integrada y fortalecer asociación fuente/revisión |
| Lectura streaming | Implementada en primera versión; harness local parcial validado; paquete completo pendiente | src/text-document-stream-reader.ts; 28 casos en la suite remota | Ejecutar pruebas, medir memoria/latencia y verificar cancelación real de fuentes |
| Modelo canónico completo del libro | Parcial | bloques y spans disponibles | Página/parte/capítulo y relaciones |
| Segmentación lingüística multilingüe | Pendiente | — | Oraciones, diálogo y cláusulas |
| Integración cruzada con áreas 2 y 3 | Pendiente | — | Fixtures de contrato compartidos |

## Verificación

La entrega publicada añade 19 pruebas estructurales, además de las 16 de auditoría y 10 del lector. **La suite del snapshot final combinado no se ha ejecutado todavía. La API streaming y sus 24 casos automatizados se añadieron en el commit `ad543a271998e575f698b5bda491a520a092f0bc`, todavía sin ejecución. El total esperado de la suite es 79 casos y debe confirmarse con el runner. La unidad nueva del mapa y el lector integrado se validaron por separado.** La versión aislada previa del segmentador pasó 19 pruebas en local; no se atribuye ese resultado a la versión final refactorizada y publicada. La validación anterior de 29 casos correspondía a una copia de trabajo previa del lector/auditoría, no a esta combinación.

Validación focalizada de esta tanda: Node.js 22.16.0, TypeScript global 5.8.3, typecheck aislado correcto y 23 pruebas del mapa/lector aprobadas. No se ha ejecutado el test del paquete integrado. Un harness local separado de streaming, no idéntico al árbol remoto completo, pasó typecheck/build y 22 casos focalizados con los cambios de validación, cancelación y detección temprana de BOM. Benchmark parcial: 16 MiB a 73,3 MiB/s y 64 MiB a 91,1 MiB/s; pico RSS observado en el proceso 39,7 MiB, heap muestreado máximo 8,9 MiB. El clon falló por DNS de github.com y el workflow TypeScript existente no incluye rutas 1/**. La dependencia declarada TypeScript ^5.9.3 aún debe instalarse y verificarse; no hay lockfile. El snapshot remoto suma 154 pruebas contabilizadas: 19 estructural + 16 auditoría + 11 lector + 12 mapa + 28 streaming + 22 modelo documental + 20 composición de libro + 26 adaptador EPUB. El conteo se calculó desde los archivos de prueba; la ejecución integrada sigue pendiente.

## Riesgos y límites

- El lector recibe bytes desde la capa de carga; no accede al sistema de archivos.
- TXT/Markdown sí tienen lector autónomo; EPUB/PDF/DOCX siguen siendo adaptaciones pendientes.
- El mapa byte↔UTF-16 tiene una primera implementación compacta. Hay una API de streaming con rangos absolutos, backpressure y cancelación, pendiente de ejecución y validación integrada. El mapa requiere el mismo buffer original y no comprueba igualdad del contenido mediante hash.
- El segmentador clasifica patrones documentales conservadores, no toda la especificación CommonMark.
- Listas anidadas se representan por marcadores y rangos; no se afirma resolver su árbol semántico completo.
- No hay OCR, reconstrucción espacial de columnas ni segmentación lingüística.
- Una reconstrucción exacta garantiza cobertura textual del segmentador, no comprensión del significado.

## Próximo paso

Ejecutar typecheck/build y las 154 pruebas del snapshot exacto del paquete; corregir todas las regresiones antes de declarar esta fase estable. Después incorporar TOC/nav EPUB cuando el lector lo exponga y preparar adaptadores equivalentes para PDF/DOCX con sus locators/páginas reales.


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
