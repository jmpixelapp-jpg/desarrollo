# DATA-141 — aceptación de UTF-32LE/BE en el adaptador canónico de Área 2

**Fecha:** 3 de diciembre de 2026  
**Área:** 2 — adaptador canónico TXT/Markdown

## Hallazgo y cambio

El adaptador canónico recibía texto UTF-8, UTF-16LE/BE y Windows-1252, pero rechazaba mapas byte↔UTF-16 de UTF-32LE/BE. Se agregan ambas codificaciones al contrato, incluidos BOM de cuatro bytes.

Los checkpoints UTF-32 se validan a razón de cuatro bytes por scalar Unicode, no por unidad UTF-16. El cálculo procesa solo el tramo nuevo desde el checkpoint anterior y conserva la comprobación de monotonicidad, límites y pares sustitutos. La entrada sin BOM requiere encoding declarado por el lector; Área 2 no lo adivina.

## Pruebas

Se cubren UTF-32LE/BE con y sin BOM mediante \`A😀ñ\`, más rechazos de BOM mal declarado, checkpoint desalineado y checkpoint que divide un par sustituto UTF-16.

\`\`\`bash
npm --prefix 2 run typecheck
npm --prefix 2 run build
node --test 2/tests/canonical-document-adapter.test.mjs
npm --prefix 2 test
\`\`\`

## Límites

El cambio cubre la ruta de modelo canónico TXT/Markdown; no declara compatibilidad UTF-32 para EPUB, DOCX o PDF. No modifica corpus ni abre G-DATA-30/G-EXTRACT-30 o COMPRENSIÓN-30.
