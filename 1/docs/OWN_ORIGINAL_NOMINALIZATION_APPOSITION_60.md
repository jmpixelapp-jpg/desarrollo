# OWN-BASE-NOMINALIZATION-APPOSITION-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-nominalization-apposition-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base × 2 fenómenos = 60 registros.

## Contenido incorporado

- **30 nominalizaciones eventivas** (`event-nominalization`): un evento o proceso se expresa mediante un constituyente nominal, por ejemplo la restauración de un mapa, en vez de una cláusula finita equivalente.
- **30 aposiciones explicativas** (`appositive-identification`): un sintagma nominal aclara la identidad o función del referente (por ejemplo, nombre propio + función archivística).

Los 30 códigos base son: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta. Hay exactamente dos registros por idioma. Las muestras se redactaron por separado en cada lengua objetivo; no se usó una plantilla de traducción ni se copió texto externo.

## Integridad y anotación

Cada fila incluye metadatos de autoría original asistida, estado `candidate`, idioma/etiqueta base, sistema de escritura, dirección, oración completa y offsets UTF-16. Cada registro incluye `sentenceSpan` y un único span de fenómeno: `nominalizationSpan` o `appositiveSpan`.

Prevalidación de generación: **60 registros**, **30/30 idiomas**, **60 IDs únicos**, **60 oraciones únicas** y **120 spans UTF-16** (oración + fenómeno por registro), verificados por subcadena exacta mediante `String.prototype.slice`.

## Verificación automatizada

- Verificador: `scripts/verify-own-nominalization-apposition-60.mjs`.
- Pruebas: `tests/own-nominalization-apposition-60.test.mjs`.
- Comando: `npm run verify:nominalization-apposition`.

La suite añade cuatro pruebas: cobertura y totales, corrupción de offset en nominalización, corrupción de offset en aposición e ID duplicado. El test runner del área descubre automáticamente `tests/*.test.mjs`.

## Estado y límites

Son borradores originales asistidos por IA, no corpus empírico humano, no datos `gold`, no recursos aprobados y no están integrados en manifiestos o paquetes (`packageIntegration=false`). Requieren revisión por hablantes competentes de cada idioma/variante, adjudicación, validación de derechos y revisión de privacidad. Las comprobaciones automatizadas demuestran integridad estructural, no naturalidad, adecuación pragmática ni análisis sintáctico certificado.

No se incrementan DATA-30, RUNTIME-30 ni COMPRENSIÓN-30 por esta tanda; únicamente se amplía CONTENIDO-30.
