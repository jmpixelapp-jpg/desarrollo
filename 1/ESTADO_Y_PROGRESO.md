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
| Lector binario TXT/Markdown | Implementado | src/text-document-reader.ts | Streaming y mapas byte↔UTF-16 |
| BOM UTF-8/UTF-16LE/BE y UTF-8 estricto | Implementado | text-document-reader.ts | No adivina codificación heredada |
| Auditoría de evidencia, offsets y cobertura | Implementada | src/extraction-integrity-audit.ts | Fixtures de extractores reales |
| Segmentación estructural TXT/Markdown | Implementada en primera versión | src/structural-segmenter.ts | Ejecutar suite final e iterar ambigüedades |
| Bloques, listas, tablas, citas, código, headings | Implementados conservadoramente | structural-segmenter.ts | No es parser CommonMark completo |
| Operación segment-structural-text | Incorporada al adaptador | ingestionAdapter / validateIngestionOperationRequest | Integración en el anfitrión |
| Suite estructural | 19 casos añadidos | tests/structural-segmenter.test.mjs | Ejecutar contra snapshot publicado |
| Suite de auditoría | 16 casos | tests/extraction-integrity-audit.test.mjs | Ejecutar en paquete integrado final |
| Suite lector TXT/Markdown | 10 casos | tests/text-document-reader.test.mjs | Ejecutar en paquete integrado final |
| EPUB/PDF/DOCX | No duplicados deliberadamente | Lectores existentes del anfitrión | Fixtures de contrato |
| OCR local | Pendiente | — | Motor local con pruebas reales |
| Mapas de offsets byte↔UTF-16 y streaming | Pendientes | — | Próxima etapa técnica |
| Modelo canónico completo del libro | Parcial | bloques y spans disponibles | Página/parte/capítulo y relaciones |
| Segmentación lingüística multilingüe | Pendiente | — | Oraciones, diálogo y cláusulas |
| Integración cruzada con áreas 2 y 3 | Pendiente | — | Fixtures de contrato compartidos |

## Verificación

La entrega publicada añade 19 pruebas estructurales, además de las 16 de auditoría y 10 del lector. **La suite del snapshot final combinado no se ha ejecutado todavía.** La versión aislada previa del segmentador pasó 19 pruebas en local; no se atribuye ese resultado a la versión final refactorizada y publicada. La validación anterior de 29 casos correspondía a una copia de trabajo previa del lector/auditoría, no a esta combinación.

El entorno usado en las validaciones locales anteriores fue Node.js 22.16.0, npm 10.9.2 y TypeScript global 5.8.3. La dependencia declarada TypeScript ^5.9.3 aún debe instalarse y verificarse; no hay lockfile.

## Riesgos y límites

- El lector recibe bytes desde la capa de carga; no accede al sistema de archivos.
- TXT/Markdown sí tienen lector autónomo; EPUB/PDF/DOCX siguen siendo adaptaciones pendientes.
- No se emiten todavía mapas byte↔UTF-16 ni procesamiento streaming.
- El segmentador clasifica patrones documentales conservadores, no toda la especificación CommonMark.
- Listas anidadas se representan por marcadores y rangos; no se afirma resolver su árbol semántico completo.
- No hay OCR, reconstrucción espacial de columnas ni segmentación lingüística.
- Una reconstrucción exacta garantiza cobertura textual del segmentador, no comprensión del significado.

## Próximo paso

Ejecutar typecheck/build y las 45 pruebas del snapshot exacto del paquete; corregir todas las regresiones antes de declarar esta fase estable. Después implementar streaming y mapas reversibles byte↔UTF-16 para preservar referencias desde bytes originales hasta texto y bloques.


## Objetivo multilingüe oficial — 30 idiomas

Meta adoptada para esta área: los 30 idiomas y requisitos comunes están definidos en docs/OBJETIVO_30_IDIOMAS_Y_TRADUCCION.md. **Estado actual: no implementado ni validado para los 30 idiomas.** La implementación acreditada actual es un lector inicial TXT/Markdown y segmentación estructural conservadora; no demuestra cobertura de escrituras/segmentación de los 30 idiomas. Detección avanzada, segmentación lingüística, OCR multiescritura, mapas byte↔UTF-16 y preservación/exportación completa siguen pendientes. La matriz deberá informar cada idioma y formato por separado.


## Reorganización integral — estado
Se adopta `docs/ARQUITECTURA_DESARROLLO_INTEGRAL.md` como mapa coordinado de 1/2/3. Esta actualización es documental: no afirma que el orquestador integral ni los 30 idiomas estén implementados. Las capacidades conservan su estado individual hasta superar G0–G6. La cobertura debe demostrarse por idioma, variante, formato y operación.


## 2026-11-29 — Backlog maestro integral
Se incorporó `docs/INVENTARIO_MAESTRO_CAPACIDADES.md` (copia sincronizada en 1/2/3), `docs/MATRIZ_COBERTURA_30_IDIOMAS.md` y `docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md`. El inventario desglosa adquisición, formatos, OCR, estructura, Unicode, offsets, streaming, perfiles lingüísticos, orquestación, inteligencia narrativa, análisis, escritura, traducción, QA y decisiones abiertas. La documentación define pendientes; no implementa capacidades ni certifica pruebas. Las instrucciones y el plan ahora obligan a consultar estos documentos antes de seleccionar trabajo.
