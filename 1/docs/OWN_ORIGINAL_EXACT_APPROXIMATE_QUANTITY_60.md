# DATA-108 — Cantidad numérica exacta y aproximada en 30 idiomas

**Lote:** OWN-BASE-EXACT-APPROXIMATE-QUANTITY-60-2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-exact-approximate-quantity-60-v0.1.0.jsonl`  
**Cobertura:** 60 borradores originales asistidos por IA, 30 idiomas, dos ejemplos por idioma.

## Contraste semántico

- `exact-numerical-quantity`: el hablante presenta como exacto el número de entidades contadas.
- `approximate-numerical-quantity`: el hablante presenta ese número como una estimación.

El par mantiene el referente y el numeral siete, con una pista de exactitud o aproximación. Las pistas no ocupan necesariamente la misma posición respecto del numeral en todas las lenguas. En algunas construcciones pueden aparecer antes, después o en una estructura distinta; el lote registra la expresión superficial elegida, no una supuesta categoría morfológica universal.

## Anotaciones y validación

Cada fila incluye `sentenceSpan`, `quantityCueSpan`, `numeralSpan` y `countedNounSpan`, todos con offsets UTF-16. Verificador: `scripts/verify-own-exact-approximate-quantity-60.mjs`; pruebas: `tests/own-exact-approximate-quantity-60.test.mjs`; comando: `npm run verify:exact-approximate-quantity`.

El verificador comprueba 60 filas, cobertura de los 30 códigos, reparto 30/30, IDs y frases únicas, procedencia, políticas de revisión, metadatos y coincidencia exacta de cada span con el segmento UTF-16.

## Auditoría correctiva de integridad — 2026-12-02

Se detectaron tres campos residuales copiados de una plantilla ajena a este lote: `participantGroupSpan`, `predicateSpan` y `aspectCueSpan`. Se eliminaron de las 60 filas porque no describían la cantidad cuantificada. Los cuatro spans pertinentes (oración, pista cuantitativa, numeral y nombre contado) se comprobaron de nuevo y no presentan discrepancias UTF-16. El verificador ahora rechaza la reintroducción de esos campos heredados.

## Procedencia y límites

Contenido redactado originalmente por IA directamente en las lenguas objetivo; no se copiaron datasets ni textos de terceros. Estado `candidate`, `packageIntegration=false`, `not-empirical-corpus` y `not-gold`. La revisión por hablantes nativos, variantes regionales, adecuación cultural, derechos y privacidad sigue pendiente. La validación de formato no demuestra naturalidad lingüística ni validez empírica.
