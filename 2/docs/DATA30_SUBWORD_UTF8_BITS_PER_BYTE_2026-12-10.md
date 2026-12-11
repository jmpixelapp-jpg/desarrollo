# DATA-30 — evaluación subléxica normalizada por bytes UTF-8

**Fecha:** 2026-12-10  
**Ámbito:** exclusivamente carpeta `2/`  
**Estado:** implementación y pruebas añadidas; smoke y suite de Área 2 completados en verde. Resultados completos: `../reports/DATA30_SUBWORD_UTF8_EVALUATION_2026-12-10.md`.

## Problema

La referencia autoregresiva de caracteres ya publicaba `targetUtf8Bytes` y `bitsPerByte`, mientras que los candidatos BPE-MLP y Transformer causal pequeño solo reportaban cross-entropy/perplejidad por token. Esas unidades no se pueden comparar directamente entre tokenizadores distintos.

## Cambio implementado

Los evaluadores de BPE-MLP y Transformer ahora calculan:

```text
bitsPerByte = suma de pérdidas (nats) / (ln(2) × bytes UTF-8 objetivo)
```

El denominador se obtiene del texto que representa el objetivo:
- Token de respaldo `b:xx`: aporta exactamente un byte.
- Token de carácter `c:...` o fusión `m:...`: aporta el tamaño UTF-8 de su representación decodificada.
- Tokens estructurales BOS/EOS/UNK: no representan bytes del texto y aportan cero.

Se conservan, sin sustituirlas, cross-entropy y perplejidad por unidad objetivo, exactitud top-1 y conteo de objetivos desconocidos. Los resultados globales y los grupos por idioma/variante incluyen bytes objetivo y bits por byte; los macro-promedios de los grupos también publican `meanBitsPerByte`.

## Prueba de regresión

Los tests de BPE-MLP y Transformer usan el mismo texto de sondeo multibyte (`A🙂漢`) y fuerzan la evaluación de todos los objetivos, incluido EOS. Comprueban:
1. Que la cantidad de bytes objetivo coincide exactamente con `TextEncoder` sobre el texto original.
2. Que el número de posiciones evaluadas incluye el objetivo EOS.
3. Que la fórmula de bits por byte coincide con la cross-entropy acumulada dividida por bytes UTF-8.
4. Que los grupos por idioma reportan métricas finitas y positivas.

## Interpretación y límites

- La métrica hace comparable la pérdida de caracteres y de subpalabras solo cuando se usan exactamente los mismos textos, particiones, posiciones objetivo y criterios de muestreo.
- No convierte las métricas por token en métricas de comprensión, fluidez ni calidad humana.
- La selección ya existente entre BPE-MLP y Transformer permanece basada en calibración y compuertas de regresión por variante; el test retenido no participa en la selección.
- El modelo de caracteres sigue siendo la referencia. Ningún candidato se promueve automáticamente a producción por añadir esta métrica.

## Validación ejecutada

- Smoke DATA-77-only [48709304823](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48709304823): **success**; generación comprobada en 30 idiomas, calibración y test por 30 idiomas/97 variantes.
- Integración Área 2–3 [48709304784](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48709304784): **success**; build, auditorías y suite de Área 2 en verde.
- La comparación BPE-MLP/Transformer usó 2.364 muestras de entrenamiento comunes y 4.204 objetivos/7.513 bytes UTF-8 en test. Ambos candidatos publican bits por byte y métricas nativas.
- El Transformer fue rechazado por la compuerta de no regresión: su peor regresión en calibración fue 0,5149, superior al máximo admitido de 0,25. Se conserva BPE-MLP como candidato subléxico experimental.
- Esta ejecución fue DATA-77-only: 457 documentos originales y cero muestras externas. No se le atribuye entrenamiento con Tatoeba/Wikisource ni mejora de comprensión.

Las cifras detalladas, el diagnóstico de fallback y las limitaciones están en el reporte enlazado arriba.
