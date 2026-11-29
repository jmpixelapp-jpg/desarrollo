# Bitácora de desarrollo — Área 1

Registro acumulativo. No borrar entradas anteriores.

## Registro inicial — 2026-11-29

Se estableció el espacio de trabajo autónomo con instrucciones, contrato, plan y estado inicial. En ese momento no se acreditaba código funcional dentro de 1/. Se fijó la restricción de modificar únicamente esta carpeta.

## 2026-11-29 — Primera entrega funcional: lectura TXT/Markdown y auditoría

- Objetivo: iniciar la obtención real de información documental sin duplicar lectores de formato ya existentes en el anfitrión.
- Problema: la carpeta solo contenía documentación operativa. El anfitrión mantiene lectores para TXT/Markdown, EPUB, PDF digital y DOCX; el OCR para PDF sin capa digital no se acreditó como local/funcional.
- Decisión: paquete TypeScript/ESM autónomo, sin servicios remotos y sin cambios fuera de 1/.
- Archivos: .gitignore, package.json, tsconfig.json, src/index.ts, src/text-document-reader.ts, src/extraction-integrity-audit.ts, dos suites de pruebas, dos documentos técnicos y los documentos operativos.
- Implementación: lector binario TXT/Markdown; BOM UTF-8/UTF-16LE/BE; UTF-8 estricto; Windows-1252 explícito; rechazo de BOM conflictivo, bytes inválidos y truncamiento; preservación literal de contenido/saltos. Auditoría de evidencia literal, offsets UTF-16, Unicode, jerarquía/ciclos, solapamientos, cobertura y paginación.
- Pruebas de la copia de trabajo: 29 casos aprobados (19 auditoría y 10 lector), typecheck y build correctos. En esta publicación se reutiliza la versión inicial de auditoría con 16 casos y la suite de lector con 10: no se presenta el total local de 29 como ejecución de esta combinación exacta de blobs.
- Entorno local: Node.js 22.16.0, npm 10.9.2, TypeScript global 5.8.3. El package declara TypeScript ^5.9.3; esa versión no se instaló/verificó y no se generó lockfile.
- Límites: no hay streaming, mapas byte↔UTF-16, segmentación, EPUB/PDF/DOCX propios, OCR, columnas ni integración cruzada.
- Compatibilidad: contrato 1.0.0; los offsets de auditoría se expresan en UTF-16. El lector expone formato, codificación, BOM y longitudes; falta mapa byte↔UTF-16.
- Commit de implementación publicado en main: 656b115d56ac47b9c8e3d875e5fae263366c3709 (https://github.com/jmpixelapp-jpg/desarrollo/commit/656b115d56ac47b9c8e3d875e5fae263366c3709).
