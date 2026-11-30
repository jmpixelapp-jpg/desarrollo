# Bitácora de desarrollo — Área 1

Registro acumulativo. No borrar entradas anteriores.

## Registro inicial — 2026-11-29

Se estableció el espacio de trabajo autónomo con instrucciones, contrato, plan y estado inicial. En ese momento no se acreditaba código funcional dentro de 1/. Se fijó la restricción de modificar únicamente esta carpeta.

## 2026-11-29 — Primera entrega funcional: lectura TXT/Markdown y auditoría

- Objetivo: iniciar la obtención real de información documental sin duplicar lectores de formato ya existentes en el anfitrión.
- Problema: la carpeta solo contenía documentación operativa. El anfitrión mantiene lectores para TXT/Markdown, EPUB, PDF digital y DOCX; el OCR para PDF sin capa digital no se acreditó como local/funcional.
- Decisión: paquete TypeScript/ESM autónomo, sin servicios remotos y sin cambios fuera de 1/.
- Archivos: .gitignore, package.json, tsconfig.json, src/index.ts, src/text-document-reader.ts, src/extraction-integrity-audit.ts, dos suites de pruebas, dos documentos técnicos y documentos operativos.
- Implementación: lector binario TXT/Markdown; BOM UTF-8/UTF-16LE/BE; UTF-8 estricto; Windows-1252 explícito; rechazo de BOM conflictivo, bytes inválidos y truncamiento; preservación literal de contenido/saltos. Auditoría de evidencia literal, offsets UTF-16, Unicode, jerarquía/ciclos, solapamientos, cobertura y paginación.
- Validación de aquella copia de trabajo: typecheck y build correctos; 29 pruebas aprobadas. Esa ejecución no representa el snapshot exacto publicado.
- Límites: no hay streaming, mapas byte↔UTF-16, segmentación, EPUB/PDF/DOCX propios, OCR, columnas ni integración cruzada.
- Compatibilidad: contrato 1.0.0; offsets de auditoría UTF-16.
- Commit de implementación: 656b115d56ac47b9c8e3d875e5fae263366c3709.
- Commit de documentación: 5deb1a46f41b470d2eb5c238838de6d4e8456dd0.

## 2026-11-29 — Segmentación estructural TXT/Markdown

- Objetivo: convertir el texto leído en bloques documentales referenciables sin alterar el manuscrito.
- Decisión: segmentador conservador autónomo bajo la operación segment-structural-text; no introducir un parser CommonMark completo ni inferir estructura semántica.
- Archivos: src/structural-segmenter.ts, tests/structural-segmenter.test.mjs, docs/STRUCTURAL_SEGMENTER.md; actualización de src/index.ts, src/extraction-integrity-audit.ts, tests/extraction-integrity-audit.test.mjs, estado, plan y bitácora.
- Implementación: párrafos, headings ATX/Setext, listas ordenadas/no ordenadas con offsets de elemento, citas, tablas, cercas de código, separadores temáticos y líneas vacías; conserva LF/CRLF/CR, fragmentos literales y offsets UTF-16 absolutos. Límites duros de texto/líneas/bloques/incidencias. La operación valida exactamente un documentId.
- Pruebas añadidas: 19 casos para clases de bloque, listas sueltas/anidadas/marcadores incompatibles, Unicode, saltos mixtos, reconstrucción, determinismo y presupuestos.
- Validación: una versión aislada anterior pasó 19 pruebas; la implementación final refactorizada y su suite integrada no se han ejecutado todavía en un mismo snapshot. No se declara el paquete completo validado.
- Límites: no es parser CommonMark completo; no procesa inline markup, HTML, footnotes ni árbol semántico completo de listas. No implementa streaming ni mapas byte↔UTF-16.
- Próximo paso: ejecutar typecheck/build y las 45 pruebas del snapshot publicado; instalar/verificar TypeScript ^5.9.3.
- Commit de esta tanda publicado en main: 274fda62abff3ccb8be6644adec32cefce67076e (https://github.com/jmpixelapp-jpg/desarrollo/commit/274fda62abff3ccb8be6644adec32cefce67076e).


## 2026-11-29 — Adopción del objetivo de 30 idiomas y soporte para traducción de libros
- **Objetivo:** preparar Carpeta 1 para la meta transversal de lectura y preservación de libros en 30 idiomas, que alimentará traducción literaria y asistencia de escritura.
- **Decisión:** la responsabilidad de 1 es ingesta fiel, detección/segmentación, Unicode, scripts, RTL, OCR, estructura y procedencia; no traducir ni reinterpretar contenido.
- **Documentación:** se añadió docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md y se actualizaron instrucciones, plan y estado.
- **Implementación funcional:** esta tanda establece alcance y trabajo pendiente; no añade aún lectores ni segmentadores nuevos.
- **Pruebas:** no se añadieron ni ejecutaron pruebas de código en esta tanda documental.
- **Contrato:** se mantiene 1.0.0; cualquier ampliación de EngineLanguage/idioma/variante se presenta como propuesta coordinada, no como cambio unilateral.
- **Límite:** no afirmar soporte de 30 idiomas hasta contar con matriz de formatos, scripts, pruebas y validación real.


## 2026-11-29 — Reorganización del desarrollo integral
- Objetivo: asegurar que las tres carpetas contengan conjuntamente las responsabilidades necesarias, con 30 idiomas y 870 pares direccionales.
- Decisión: adquisición y evidencia en 1; inteligencia narrativa/grafo en 2; análisis literario/escritura/traducción/QA en 3. Se definen DAG, dependencias, caché versionada, presupuestos, auditorías y puertas G0–G6.
- Límites: contrato común 1.0.0 sin cambios; propuesta multilingüe pendiente de acuerdo; sin imports entre carpetas; reutilizar anfitrión mediante adaptadores/fixtures.
- Estado real: cambio documental; no implementa orquestador, OCR, cobertura lingüística completa ni traducción. No se ejecutan pruebas de código en esta tanda.
