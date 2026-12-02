# DATA-113 — Evaporación y condensación en 30 idiomas

**Lote:** `OWN-BASE-EVAPORATION-CONDENSATION-60-2026-12-02`  
**Archivo:** `data/own-language-packs/drafts/own-original-evaporation-condensation-60-v0.1.0.jsonl`  
**Cobertura:** 60 borradores originales asistidos por IA, 30 idiomas base, dos transiciones por idioma.

## Fenómenos y contraste

- `evaporation-phase-transition`: el agua líquida de un charco pasa a vapor de agua.
- `condensation-phase-transition`: el vapor de agua sobre una ventana fría se convierte en gotas líquidas.

Este lote complementa DATA-112, que contiene congelación y fusión. No repite esas dos transiciones: incorpora los otros dos procesos del ciclo físico del agua representados aquí. La anotación es semántica; no presupone una categoría verbal, voz ni estructura gramatical universal.

## Anotaciones y verificación

Cada registro contiene spans UTF-16 para la oración completa (`sentenceSpan`), material de origen (`sourceMaterialSpan`), predicado de transición (`transitionPredicateSpan`), estado resultante (`resultStateSpan`), referencia temporal (`temporalSpan`) y ubicación (`locationSpan`).

Verificador: `scripts/verify-own-evaporation-condensation-60.mjs`.  
Pruebas: `tests/own-evaporation-condensation-60.test.mjs`.  
Comando: `npm run verify:evaporation-condensation`.

El verificador exige 60 filas, cobertura 30/30, una evaporación y una condensación por idioma, IDs y oraciones únicas, dirección semántica correcta, procedencia explícita y coincidencia exacta de los seis spans.

## Procedencia y límites

Los enunciados son borradores originales asistidos por IA redactados directamente en cada lengua objetivo para Motor Literario. No se copiaron textos ni datasets de terceros ni se usó una oración fuente para traducirlos. Permanecen como `candidate`, fuera de paquetes funcionales; no son gold ni corpus empírico.

La validación automatizada no certifica naturalidad, precisión científica contextual ni adecuación regional. Revisión competente/nativa, regional, cultural, derechos y privacidad: pendientes. DATA-113 no incrementa DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.
