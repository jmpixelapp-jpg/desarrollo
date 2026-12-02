# DATA-112 — Transiciones de fase del agua en 30 idiomas

**Lote:** `OWN-BASE-PHASE-TRANSITIONS-60-2026-12-02`  
**Archivo:** `data/own-language-packs/drafts/own-original-phase-transitions-60-v0.1.0.jsonl`  
**Cobertura:** 60 borradores originales asistidos por IA, 30 idiomas base, dos transiciones por idioma.

## Fenómenos y contraste

- `freezing-phase-transition`: el agua líquida cambia a hielo sólido.
- `melting-phase-transition`: el hielo sólido cambia a agua líquida.

El escenario común es el agua de un estanque observada durante la noche y la tarde. El lote no describe sensaciones de frío/calor ni fenómenos atmosféricos: representa dos cambios físicos de estado. No se equipara una etiqueta semántica con una categoría verbal o construcción gramatical idéntica en todas las lenguas.

## Anotaciones y verificación

Cada registro contiene spans UTF-16 para la oración completa (`sentenceSpan`), material o estado de origen (`sourceMaterialSpan`), predicado de transición (`transitionPredicateSpan`), estado resultante (`resultStateSpan`), tiempo (`temporalSpan`) y ubicación (`locationSpan`).

Verificador: `scripts/verify-own-phase-transitions-60.mjs`.  
Pruebas: `tests/own-phase-transitions-60.test.mjs`.  
Comando: `npm run verify:phase-transitions`.

El verificador exige 60 filas, cobertura 30/30, una congelación y una fusión por idioma, IDs y oraciones únicas, dirección semántica correcta, metadatos de autoría/procedencia y coincidencia exacta de todos los offsets.

## Procedencia y límites

Los ejemplos son borradores originales asistidos por IA, redactados directamente en cada lengua objetivo para Motor Literario. No se copiaron textos o datasets externos ni se usó un idioma fuente para traducirlos. Permanecen como `candidate`, fuera de paquetes funcionales, no gold y no corpus empírico.

La revisión competente/nativa, regional, cultural, de derechos y privacidad está pendiente. La verificación automatizada no certifica naturalidad ni exactitud científica contextual. DATA-112 no incrementa DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.
