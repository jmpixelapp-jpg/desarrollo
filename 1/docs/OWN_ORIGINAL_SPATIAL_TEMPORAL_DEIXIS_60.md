# OWN-BASE-SPATIAL-TEMPORAL-DEIXIS-60 — 30 idiomas

**Fecha:** 2026-12-02  
**Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-original-spatial-temporal-deixis-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), fuera de paquetes activos.

## Contenido

60 oraciones originales, dos por cada idioma base:

- **30 casos de deixis espacial:** contraste proximal/distal desde la ubicación del hablante. Se anotan las expresiones demostrativas y sus spans.
- **30 casos de deixis temporal:** referencias al pasado, presente y futuro relativas al momento de enunciación. Se anotan marcadores temporales, no solo flexión verbal.

Idiomas: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta.

## Contrato y verificación

Cada fila incluye versión/lote/ID, idioma y tag base, escritura ISO 15924, dirección, familia, tipo, centro deíctico, oración, span de oración, marcadores, spans UTF-16 e interpretación candidata en español. La autoría se marca como `assistant-authored-original-draft`, escrita directamente en la lengua objetivo, con `translatedFrom: null`, `externalTextCopied: false` y `no-third-party-dataset-used`.

- 60 filas JSONL; 30/30 idiomas; exactamente dos filas por idioma.
- 30 casos espaciales y 30 temporales.
- IDs y oraciones únicos.
- Spans de oración y marcadores reconstruibles con `String.slice` usando índices UTF-16.
- Escritura/dirección cotejadas con el catálogo, incluidos árabe, persa, hebreo y urdu RTL.

Verificador: `scripts/verify-own-spatial-temporal-deixis-60.mjs`  
Pruebas: `tests/own-spatial-temporal-deixis-60.test.mjs`  
Comando: `npm run verify:spatial-temporal-deixis`

La validación estructural no certifica naturalidad, gramática, variante ni interpretación cultural. Se requiere revisión por hablantes competentes de cada idioma.

## Límites

Revisión nativa, derechos y privacidad pendientes. No es corpus humano/empírico, no es gold, no es recurso aprobado y no está integrado en manifiestos. Este lote incrementa únicamente CONTENIDO-30; no modifica DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.
