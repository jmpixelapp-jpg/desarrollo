# DATA-107 — Aspecto progresivo y habitual en 30 idiomas

**Lote:** OWN-BASE-ASPECT-PROGRESSIVE-HABITUAL-60-2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-aspect-progressive-habitual-60-v0.1.0.jsonl`  
**Cobertura:** 60 borradores originales IA, 30 por cada lectura, dos por idioma base.

## Contraste

- `progressive-event-reading`: evento presentado como en curso en el momento de referencia (Lina está leyendo ahora).
- `habitual-event-reading`: evento recurrente o característico (Lina lee cada tarde).

Cada par mantiene personaje, actividad y ubicación. Se anotan participante, predicado y pista aspectual/temporal candidata con offsets UTF-16. La pista no presupone que cada idioma tenga una categoría progresiva gramatical idéntica: puede expresarse mediante morfología, auxiliar, partícula, adverbio o contexto. La oposición entre lectura en curso y hábito debe revisarse por variedad.

## Integridad y verificación

Verificador `scripts/verify-own-aspect-progressive-habitual-60.mjs`; pruebas `tests/own-aspect-progressive-habitual-60.test.mjs`; comando `npm run verify:aspect-progressive-habitual`. Se validan 60 filas, 30 idiomas, balance 30/30, unicidad, procedencia, controles de no integración y cuatro spans UTF-16 por fila. Las pruebas negativas alteran spans y duplican IDs para confirmar que el verificador los rechaza.

## Procedencia y límites

Borradores originales asistidos por IA, redactados directamente en cada idioma objetivo, sin copiar datasets ni textos de terceros. `candidate`, `packageIntegration=false`; no son corpus empírico ni gold. Revisión nativa, regional, cultural, derechos y privacidad pendientes. La validación automatizada no certifica naturalidad ni adecuación tipológica.
