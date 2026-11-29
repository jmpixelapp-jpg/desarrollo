# Estado y progreso — Área 1: ingesta, lectura y comprensión estructural

Última actualización: 2026-11-29  
Identificador: ingestion | Contrato: 1.0.0 | Paquete: 0.1.0  
Todas las modificaciones se limitan a 1/.

## Misión

Obtener información documental con fidelidad, preservar texto, estructura, procedencia y offsets para las áreas posteriores. Esta área no decide el canon ni realiza análisis literario.

## Auditoría del anfitrión

Se identificaron lectores separados para TXT/Markdown, EPUB, PDF digital y DOCX. No se duplican ni modifican desde esta carpeta. Los PDF sin capa de texto digital requieren OCR; no se ha acreditado todavía un OCR local funcional.

## Capacidades de esta entrega

| Capacidad | Estado | Archivo | Límite pendiente |
|---|---|---|---|
| Paquete TypeScript/ESM | Implementado | package.json, tsconfig.json, src/index.ts | Instalar/verificar TypeScript ^5.9.3 |
| Lector binario TXT/Markdown | Implementado | src/text-document-reader.ts | Sin streaming |
| BOM UTF-8/UTF-16LE/BE | Implementado | text-document-reader.ts | Sin detección heurística heredada |
| Windows-1252 explícito | Implementado | text-document-reader.ts | Requiere conocer codificación |
| Rechazo de bytes malformados/truncados | Implementado | text-document-reader.ts | Sin reparación automática |
| Auditoría de evidencia y offsets UTF-16 | Implementada | src/extraction-integrity-audit.ts | Depende de spans entregados por extractor |
| Jerarquía, ciclos y solapamientos | Implementados | extraction-integrity-audit.ts | Fixtures de formatos reales pendientes |
| Cobertura y huecos | Implementados | extraction-integrity-audit.ts | No demuestra comprensión semántica |
| Saltos de página y presupuestos | Implementados | extraction-integrity-audit.ts | Validación con documentos reales pendiente |
| Pruebas locales | 26 casos en total | tests/ | Ejecutar en CI y con la dependencia declarada |
| EPUB/PDF/DOCX propios | No duplicados | — | Adaptadores de contrato pendientes |
| OCR local | Pendiente | — | Motor local y pruebas reales |
| Modelo canónico de libro/bloques/segmentos | Pendiente | — | Definir bajo contrato 1.0.0 |
| Segmentación lingüística y mapas byte↔UTF-16 | Pendientes | — | Implementar y probar |
| Integración cruzada con áreas 2 y 3 | Pendiente | — | Fixtures de contrato |

## Validación

En el entorno local de desarrollo se ejecutó npm test: typecheck correcto, build correcto y 29/29 pruebas aprobadas (19 de auditoría y 10 de lectura). Entorno: Node.js 22.16.0, npm 10.9.2 y TypeScript global 5.8.3. La dependencia declarada TypeScript ^5.9.3 aún no se instaló ni verificó y no hay lockfile.

Esta publicación incorpora la versión inicial revisada de la auditoría (16 casos) y el lector de texto (10 casos). No se afirma que esa combinación exacta de blobs haya sido ejecutada en el mismo entorno local. La validación local de 29 casos corresponde a la copia de trabajo anterior, antes de ajustar/publicar los blobs definitivos.

## Riesgos y límites

- El lector recibe bytes que entrega la capa de carga; no accede al sistema de archivos.
- Solo admite TXT/Markdown; no declara soportados PDF/EPUB/DOCX.
- UTF-8 estricto es el valor predeterminado. Codificaciones heredadas requieren selección explícita.
- No se emiten mapas de offsets byte↔UTF-16 ni bloques estructurales.
- La auditoría valida los spans recibidos; no descubre pasajes que un extractor nunca representó.
- No hay OCR, reconstrucción espacial, segmentación lingüística ni integración al anfitrión.

## Próximo paso

Implementar segmentación de líneas y bloques TXT/Markdown con offsets UTF-16 absolutos, preservando CRLF/LF y reconociendo párrafos, encabezados, listas, citas y bloques de código sin alterar el manuscrito.
