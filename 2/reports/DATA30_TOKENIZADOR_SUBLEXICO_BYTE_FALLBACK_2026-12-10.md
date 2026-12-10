# DATA-30 — tokenizador subléxico integrado al pipeline (2026-12-10)

## Implementación

Se añadió `scripts/multilingual-subword-tokenizer.mjs`, un tokenizador experimental multilingüe de subpalabras basado en caracteres Unicode con respaldo UTF-8 de 256 bytes:

- Construye alfabeto de caracteres Unicode frecuentes.
- Aprende fusiones deterministas de pares frecuentes para obtener unidades subléxicas.
- Codifica cualquier carácter no visto mediante bytes UTF-8, sin pérdida.
- Decodifica conservando exactamente el texto original.
- Registra documentos, idiomas, variantes, caracteres, bytes y fusiones utilizadas.

## Integración al entrenamiento real

`scripts/train-neural-character-language-model.mjs` ahora entrena el tokenizador usando exclusivamente documentos `train`. Para evitar que las fuentes más voluminosas dominen el tokenizador, limita la muestra a 48 documentos por par exacto idioma/variante y recorre locales en orden determinista.

Configuración inicial: vocabulario máximo 2.048, hasta 256 fusiones y frecuencia mínima 3.

El pipeline evalúa el tokenizador por separado en calibración y test reservado, agrupando por idioma y variante:
- caracteres y tokens;
- tokens por carácter;
- proporción de tokens de respaldo byte;
- fallos de round-trip.

El artefacto del tokenizador se guarda en el directorio privado de resultados como `data30-multilingual-subword-tokenizer.json`; el informe agrega sus métricas. Los textos de corpus no se publican.

## Pruebas

Se añadieron pruebas para seis escrituras distintas, emoji no visto, respaldo byte y round-trip exacto. La prueba está incluida en el descubrimiento recursivo de tests de carpeta 2.

## Límites

Este avance valida la tokenización y su integración de adquisición/preparación/evaluación. El LM autoregresivo de referencia continúa entrenándose con su vocabulario de caracteres; todavía no se afirma que el tokenizador subléxico mejore la pérdida del modelo. El siguiente experimento debe entrenar un modelo con esta representación y compararlo con el baseline bajo las mismas particiones, datos y presupuesto.
