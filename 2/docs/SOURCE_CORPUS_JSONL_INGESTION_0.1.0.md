# DATA-11 — Extractor propio de recursos JSONL corpus 0.1.0

**API:** `ingestSourceCorpusJsonlResource(input)`  
**Código:** `src/source-corpus-jsonl-ingestion.ts`  
**Paquete:** 0.12.38

Consume metadatos de un recurso staged por Área 1, los bytes originales `Uint8Array` y su texto JSONL decodificado. Comprueba SHA-256/byteLength de bytes exactos, confirma que el texto UTF-8 corresponde a los mismos bytes y valida documento por documento: schemaVersion 1.0.0, ID, variante objetivo, escritura, dirección, texto Unicode bien formado, género, fuente/titular del proyecto, origen original monolingüe, titularidad author-owned, privacidad, partición y metadatos específicos de diálogo/gold. Rechaza recursos encargados, con permiso/licencia externa o cualquier contenido de terceros.

Rechaza IDs duplicados y textos duplicados por variante tras una vista de comparación temporal NFKC + saltos de línea canónicos + colapso de espacios. La vista se usa solo para cotejo; el texto fuente no se reescribe y SHA-256/byteLength de los bytes originales y el hash de cada texto original se conservan en los recibos. El cotejo distingue mayúsculas/minúsculas. También rechaza fuentes con particiones cruzadas y cambios de titular de una fuente. Calcula SHA-256 de cada texto; procesa el snapshot con el observador propio de superficie y devuelve recibos sin texto. Métricas por variante: documentos, fuentes, titulares, géneros, particiones, 14 familias, documentos completos/parciales y brechas.

No autentica expedientes o identidades ni eleva un recurso `pending` a aprobado. Un `observed` describe extracción estructural y no calidad lingüística. No modifica `G-DATA-30` ni `G-EXTRACT-30`.

## Controles adicionales de preparación — 2026-12-05

- Los bytes del JSONL deben representar exactamente el texto UTF-8 recibido; se rechaza cualquier discrepancia entre SHA-256/byteLength del recurso, los bytes y la cadena decodificada.
- Se rechaza BOM UTF-8 al inicio del JSONL, secuencias de bytes UTF-8 inválidas que solo pueden decodificarse mediante U+FFFD y sustitutos Unicode aislados dentro de los textos.
- Se detectan duplicados por variante tras NFKC, saltos de línea canónicos y colapso de espacios. Esta vista es temporal: el original firmado y sus hashes no se reescriben.
- Las regresiones correspondientes están en `tests/source-corpus-jsonl-ingestion.test.mjs`.
