# OWN-BASE-VOCATIVE-DIRECT-QUOTATION-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-vocative-direct-quotation-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base × 2 fenómenos = 60 registros.

## Contenido

- 30 ejemplos de **vocativo y tratamiento directo** (`vocative-direct-address`): se identifica el destinatario al que el hablante dirige una instrucción o petición. Se conservan estrategias distintas cuando son pertinentes, como partícula vocativa, título honorífico, caso vocativo o nombre en posición de llamada.
- 30 ejemplos de **cita directa** (`direct-speech-quotation`): se separan el hablante/fuente, el predicado introductor y el contenido citado literalmente. No se confunde con el discurso indirecto que ya aparece en otros lotes.

Idiomas: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no, ta. Dos oraciones independientes por cada idioma; los textos se redactaron directamente en la lengua objetivo para este lote y no se tradujeron desde una plantilla común.

## Integridad y anotación

Cada fila incluye metadatos de autoría/procedencia, estado `candidate`, etiqueta de idioma base, dirección de escritura, oración completa y offsets UTF-16. Los vocativos incluyen `vocativeSpan` y `directivePredicateSpan`; las citas incluyen `speakerSpan`, `reportingPredicateSpan` y `quotationSpan`.

Prevalidación de generación: **60 registros**, **30/30 idiomas**, **60 IDs únicos**, **60 oraciones únicas** y **0 spans incorrectos** en los 210 rangos comprobados (3 spans × 30 vocativos más 4 × 30 citas).

## Verificación automatizada

- Verificador: `scripts/verify-own-vocative-direct-quotation-60.mjs`.
- Pruebas: `tests/own-vocative-direct-quotation-60.test.mjs`.
- Comando: `npm run verify:vocative-direct-quotation`.

La validación estructural no demuestra naturalidad, adecuación regional, equivalencia pragmática ni calidad lingüística humana. Son borradores originales asistidos por IA; revisión nativa/regional, derechos y privacidad siguen pendientes. No son corpus empírico, datos gold ni recursos aprobados y no se integran a paquetes.
