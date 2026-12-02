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


## CI confirmada — workflow #46817805097

La ejecución [Cross-area contract integration #46817805097](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46817805097), sobre el commit de corrección `4a4843ebf787874dc804aa51a4b54c5a33a35494`, terminó en **failure global**, pero la carpeta 1 quedó completamente verde: type-check/build PASS y suite **1228/1228 PASS**, incluidas las cuatro pruebas nuevas de esta tanda (tests 890–893). La auditoría de paquetes propios, verificación de muestras base de 30 idiomas, ingesta local y type-check/build de las tres áreas también pasaron; la integración cruzada terminó **23/23 PASS**. El único fallo observado fue externo a esta entrega, en Carpeta 3: `3/tests/narrative-temporal-relation-candidates.test.mjs:639`, donde el caso bengalí (`bn`) esperaba `candidate` y recibió `ambiguous` (test 1407; suite Área 3 1556/1557). No se modificó ni se debe modificar Área 3 desde esta carpeta.

El resultado CI verifica integridad del lote, ejecución del verificador, compilación y regresión automática; no equivale a validación de naturalidad lingüística por hablantes competentes. Los 60 registros siguen como borradores IA `candidate`, con revisión nativa, derechos y privacidad pendientes, sin integración y sin efecto en DATA-30/RUNTIME-30/COMPRENSIÓN-30.
