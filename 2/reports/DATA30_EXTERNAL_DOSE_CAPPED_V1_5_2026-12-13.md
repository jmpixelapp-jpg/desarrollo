# DATA-30 — candidato v1.5 de dosis externa reducida

Fecha: 2026-12-13  
Rama: `data30/external-dose-capped-v1-4`  
PR: [#773](https://github.com/jmpixelapp-jpg/desarrollo/pull/773)

## Motivo

El experimento v1.4 con techo de 256 muestras externas por idioma consumió 4.200 muestras externas y no superó la puerta de calibración robusta: 26/97 variantes regresaron (26,80%), la peor regresión fue 0,26308 y el delta macro de exactitud fue -0,02119. El candidato robusto de referencia v0.7 consumió 1.202 muestras externas.

Evidencia detallada: [DATA30_EXTERNAL_DOSE_V1_4_REJECTION_2026-12-13.md](./DATA30_EXTERNAL_DOSE_V1_4_REJECTION_2026-12-13.md).

## Cambio implementado

Se agregó `family-balanced-external-feed-external-ceiling-v1.5` a `2/scripts/train-neural-character-language-model.mjs`:
- mismo seed, arquitectura, learning rate, épocas y presupuesto total de 3.200 muestras por idioma;
- techo de 64 muestras licenciadas externas por idioma base;
- cuota restante cubierta por datos originales del proyecto disponibles;
- conserva el sampler v7, que aplica el techo a toda la familia externa combinada, no por variante ni por ID de fuente.

Se agregó una prueba en `2/tests/neural-character-language-model.test.mjs` que usa inglés y francés con dos variantes cada uno, varias fuentes y verifica 64 muestras externas + 136 originales por idioma. La prueba de v7 existente sigue verificando rechazo de límites inválidos.

## Estado de validación

El código y la prueba están comprometidos en la rama del PR. El resultado de la prueba en CI y la evaluación real de v1.5 todavía están pendientes. No se declara mejora, no se selecciona v1.5 y no se modifica el modelo de referencia hasta que una ejecución sobre el head actual produzca recibo de consumo, calibración completa 30/97 y held-out.

## Criterio de aceptación

El v1.5 solo podrá sustituir v0.7 si:
1. el recibo demuestra el techo externo de 64 por idioma base y la cuota original de relleno;
2. mantiene las 30 lenguas y 97 variantes evaluadas;
3. pasa el mismo gate robusto (máximo 20% de variantes con regresión superior a 0,02; ninguna regresión individual superior a 0,25; regresión del peor decil no superior a 0,1; delta macro de exactitud no inferior a -0,01);
4. mejora o mantiene la evaluación held-out sin seleccionar con el conjunto test.

El entrenamiento externo es train-only; calibration y test siguen separados. Los textos privados no se publican.
