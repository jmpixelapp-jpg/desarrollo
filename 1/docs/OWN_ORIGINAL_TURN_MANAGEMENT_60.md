# DATA-110 — Gestión de turnos conversacionales en 30 idiomas

**Lote:** `OWN-BASE-TURN-MANAGEMENT-60-2026-12-02`  
**Archivo:** `data/own-language-packs/drafts/own-original-turn-management-60-v0.1.0.jsonl`  
**Cobertura:** 60 borradores originales asistidos por IA, 30 idiomas base, dos actos conversacionales por idioma.

## Contraste pragmático

- `backchannel-listener-continuer`: respuesta breve de quien escucha para señalar seguimiento o atención sin reclamar explícitamente el turno.
- `floor-holding-request`: fórmula de quien está hablando para pedir espacio y terminar la intervención actual antes de ceder el turno.

No se equipara automáticamente un marcador afirmativo con un backchannel: la etiqueta describe la función candidata dentro del contexto definido. Tampoco se afirma que todas las lenguas utilicen partículas, fórmulas de cortesía o patrones prosódicos equivalentes.

## Anotaciones y verificación

Cada fila incluye el enunciado completo (`utteranceSpan`), una expresión candidata que realiza la señal conversacional (`turnCueSpan`), contexto funcional en español, función y efecto sobre la gestión del turno. Los offsets usan UTF-16.

Verificador: `scripts/verify-own-turn-management-60.mjs`.  
Pruebas: `tests/own-turn-management-60.test.mjs`.  
Comando: `npm run verify:turn-management`.

La verificación automatizada exige 60 registros, cobertura 30/30, reparto 30/30, IDs y enunciados únicos, metadatos de procedencia y coincidencia exacta de los spans.

## Corrección de unicidad — 2026-12-02

La primera ejecución de CI detectó que la frase candidata de escucha activa para danés y noruego era idéntica. Se sustituyó la formulación noruega por `Ja, jeg henger med.`, se recalcularon ambos spans de ese registro y se volvió a comprobar el conjunto: 60 registros y 60 enunciados únicos. La prueba de unicidad global se conserva.

## Procedencia y límites

Los enunciados son borradores asistidos por IA redactados específicamente para Motor Literario en cada lengua objetivo, sin copiar textos ni datasets de terceros y sin usar una lengua de origen como texto fuente. Permanecen en estado `candidate`, fuera de paquetes funcionales, sin condición de corpus empírico ni gold.

Las fórmulas de escucha, el grado de directividad, tratamiento, edad, relación social, género gramatical y prosodia requieren revisión competente y regional. La prueba de formato no valida naturalidad pragmática. Derechos y privacidad también pendientes. DATA-110 no aumenta DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.
