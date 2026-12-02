# DATA-109 — Transferencia y recepción desde dos perspectivas en 30 idiomas

**Lote:** `OWN-BASE-TRANSFER-RECEIPT-60-2026-12-02`  
**Archivo:** `data/own-language-packs/drafts/own-original-transfer-receipt-60-v0.1.0.jsonl`  
**Cobertura declarada:** 60 borradores originales asistidos por IA, 30 idiomas base, dos registros por idioma.

## Fenómeno representado

Cada par describe un mismo evento de entrega de una carta sellada en una estación:

- `transfer-event`: perspectiva de entrega, con agente, tema transferido y destinatario.
- `receipt-event`: perspectiva de recepción, con receptor, tema recibido y origen.

El par permite contrastar cómo cada idioma expresa la transferencia y la recepción, sin imponer que las lenguas compartan el mismo orden, caso, preposición, posposición o forma verbal. Las expresiones anotadas son spans superficiales candidatos y no una ontología morfosintáctica definitiva.

## Anotaciones y controles

Todas las filas incluyen `sentenceSpan`, `predicateSpan`, `themeSpan` y `locationSpan`. Las filas de transferencia añaden `actorSpan` y `recipientSpan`; las de recepción añaden `receiverSpan` y `sourceSpan`. Los offsets son UTF-16 y se calculan sobre cada frase escrita.

Verificador: `scripts/verify-own-transfer-receipt-60.mjs`.  
Pruebas: `tests/own-transfer-receipt-60.test.mjs`.  
Comando: `npm run verify:transfer-receipt`.

El verificador exige 60 filas, 30 códigos base, 30 pares, IDs y oraciones únicas, un escenario compartido por pareja, roles compatibles con cada perspectiva, procedencia declarada y coincidencia exacta de todos los spans UTF-16.

## Procedencia y límites

Las frases son borradores originales asistidos por IA, redactados para Motor Literario directamente en cada idioma objetivo. No se copiaron textos ni datasets de terceros y no se usó una traducción de origen como entrada. Se marcan `candidate`, `packageIntegration=false`, `not-gold` y `not-empirical-corpus`.

La verificación automatizada demuestra integridad del formato, distribución y offsets, **no** naturalidad nativa, adecuación regional, exactitud de caso/rol, frecuencia ni validez empírica. Revisión de hablantes competentes, pragmática regional, cultura, derechos y privacidad: pendientes. El lote no incrementa DATA-30, RUNTIME-30 ni COMPRENSIÓN-30, y no se integra en paquetes funcionales.
