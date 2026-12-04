# DATA-140 — límites de puntuación griega y hebrea en adquisición

**Área:** 2 — adquisición de datos originales  
**Fecha:** 3 de diciembre de 2026

## Corrección funcional

El clasificador de unidades textuales reconoce puntuación específica de idioma:

- Griego: ano teleia (U+0387).
- Hebreo: paseq (U+05C0) y sof pasuq (U+05C3).
- Hebreo: maqaf (U+05BE) se conserva como conector interno del compuesto cuando está entre elementos contiguos.

La clasificación es consciente del idioma declarado, mantiene spans UTF-16 y reconstruye literalmente el texto. No cambia los perfiles de origen ni normaliza los diacríticos. La versión del extractor de unidades se incrementa a 0.8.0.

## Pruebas

Se añaden regresiones integradas para griego y hebreo, y no-regresiones de puntuación árabe/urdu/persa. Cada caso comprueba que la concatenación de superficies reconstruye la entrada original y que cada span coincide con text.slice(start,end).

Comandos:
\`\`\`bash
npm --prefix 2 run typecheck
npm --prefix 2 run build
node --test 2/tests/source-text-units.test.mjs
npm --prefix 2 test
\`\`\`

## Límites

Los cambios corrigen segmentación ortográfica, no crean lemas ni gold. No certifican naturalidad nativa, dialecto, morfología ni comprensión semántica. No modifican corpus o fuentes externas y no cambian G-DATA-30/G-EXTRACT-30 ni desbloquean COMPRENSIÓN-30.
