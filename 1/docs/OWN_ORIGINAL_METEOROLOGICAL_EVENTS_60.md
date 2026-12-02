# DATA-111 — Eventos meteorológicos en 30 idiomas

**Lote:** `OWN-BASE-METEOROLOGICAL-EVENTS-60-2026-12-02`  
**Archivo:** `data/own-language-packs/drafts/own-original-meteorological-events-60-v0.1.0.jsonl`  
**Cobertura:** 60 borradores originales asistidos por IA, 30 idiomas base, dos fenómenos por idioma.

## Fenómenos y contraste

- `precipitation-event`: una expresión candidata que representa lluvia en un momento y lugar.
- `strong-wind-event`: una expresión candidata que representa viento fuerte en un momento y lugar.

Estos ejemplos amplían los marcos de eventos más allá de participantes humanos y acciones intencionales. La anotación distingue la expresión meteorológica, el predicado superficial, el marco temporal y el lugar. No se presupone que las 30 lenguas tengan una construcción meteorológica impersonal, un sujeto expletivo, una concordancia o un orden sintáctico común.

## Anotaciones y verificación

Cada registro incluye `sentenceSpan`, `weatherCueSpan`, `predicateSpan`, `temporalSpan` y `locationSpan`, con offsets UTF-16.

Verificador: `scripts/verify-own-meteorological-events-60.mjs`.  
Pruebas: `tests/own-meteorological-events-60.test.mjs`.  
Comando: `npm run verify:meteorological-events`.

El verificador comprueba 60 filas, cobertura 30/30, distribución 30/30, IDs y oraciones únicas, metadatos de procedencia, roles semánticos y coincidencia exacta de los spans UTF-16.

## Procedencia y límites

Los ejemplos se redactaron como borradores originales asistidos por IA directamente en cada lengua objetivo. No se copiaron textos ni datasets de terceros ni se usó una oración de origen para traducirla. Permanecen en estado `candidate`, fuera de paquetes funcionales, no gold y no empíricos.

La verificación estructural no certifica naturalidad, variedad, registro, frecuencia ni análisis gramatical. Revisión competente/nativa, regional, cultural, derechos y privacidad: pendientes. DATA-111 no incrementa DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.
