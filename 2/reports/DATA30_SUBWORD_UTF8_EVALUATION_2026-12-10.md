# DATA-30 — resultados de evaluación subléxica UTF-8 (2026-12-10)

## Estado

- PR de trabajo: [#687](https://github.com/jmpixelapp-jpg/desarrollo/pull/687), abierto y **sin fusionar**.
- Todos los cuatro archivos cambiados están dentro de `2/`.
- Smoke autoregresivo DATA-77-only: [run 48709304823](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48709304823), **success**.
- Integración Área 2–3: [run 48709304784](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48709304784), **success**. Incluye build/tipo de Área 2, auditoría de corpus y suite completa de pruebas de Área 2.
- La integración transversal de áreas sigue siendo un workflow independiente; no se han modificado las carpetas 1 ni 3.

## Datos y protocolo de comparación

La ejecución de este PR utilizó únicamente los 457 documentos originales DATA-77 disponibles en el smoke. `externalTrainingExamples=0`: **este run no volvió a entrenar con Tatoeba ni Wikisource**. Por tanto, los valores siguientes validan el código de evaluación y los candidatos sobre el corpus propio, no una nueva ronda de entrenamiento externo.

BPE-MLP y Transformer:
- Recibieron los mismos 2.364 objetivos de entrenamiento, con la misma distribución por fuente y por las 97 etiquetas exactas.
- Usaron el mismo tokenizador BPE v0.3.0, 2.048 unidades máximas, 1.533 tokens de carácter, 256 fusiones y 256 tokens de fallback de bytes.
- Usaron contexto de 4 tokens, tres épocas y la misma semilla; el Transformer cambió solo la arquitectura y la tasa de aprendizaje.
- En test, ambos evaluaron los mismos 4.204 objetivos y 7.513 bytes UTF-8. Así, sus métricas BPE-MLP/Transformer sí son comparables entre sí.

## Resultados retenidos

| Métrica de test | BPE-MLP | Transformer causal |
|---|---:|---:|
| Objetivos evaluados | 4.204 | 4.204 |
| Bytes UTF-8 objetivo | 7.513 | 7.513 |
| Cross-entropy por token | 6,1231 | 5,8918 |
| Perplejidad por token | 456,27 | 362,05 |
| Exactitud siguiente token | 11,11 % | 12,63 % |
| Bits por byte UTF-8 | 4,9430 | 4,7563 |

El Transformer logra mejores promedios globales de test en esta ejecución, pero **no pasa la compuerta robusta de calibración**. En calibración, 3 de 97 variantes empeoran más de 0,02 y la peor regresión es 0,5149, frente al límite de 0,25. Las regresiones más altas corresponden a `th` (+0,5149), `ar` (+0,3259) y `zh-CN` (+0,1809; también supera 0,02). Por ello, la selección mantiene `bpe-mlp`. El test retenido no se utiliza para elegir el modelo.

Los macro-promedios de calibración del Transformer fueron menores que los del MLP tanto por idioma como por variante, pero la compuerta por variante prevalece. Ninguno de los candidatos se promueve a producción.

## Diagnóstico de tokenización y baja cobertura

La auditoría de test por etiqueta encontró las tasas de fallback a bytes más altas en:
| Variante | Fallback a bytes |
|---|---:|
| zh-Hant-TW | 51,23 % |
| zh-HK | 49,59 % |
| zh-Hant-HK | 48,52 % |
| zh-TW | 48,47 % |
| zh-Hant | 47,26 % |
| zh | 37,81 % |
| zh-Hans-CN | 36,83 % |
| zh-Hans | 35,60 % |
| zh-CN | 33,97 % |
| ko-KP | 28,29 % |
| ko | 28,04 % |

El fallback conserva la representación íntegra del texto y evita UNK, pero estos porcentajes muestran que el vocabulario subléxico todavía representa de forma menos eficiente varias escrituras CJK. Es prioridad ampliar los datos autorizados de chino, japonés y coreano, y volver a medir por variante; no se debe resolver esta carencia aumentando el tamaño máximo del vocabulario sin evidencia.

En el BPE-MLP retenido, los bits por byte macro del test fueron 5,000 por idioma y 5,112 por variante. Entre las etiquetas evaluadas, `zh-TW`, `zh-HK` y `zh-Hant-HK` estuvieron entre las pérdidas más altas; las etiquetas tamiles `ta-IN`, `ta-SG` y `ta-LK` estuvieron entre las más bajas. Son diagnósticos sobre los pequeños conjuntos de test disponibles, no un ranking de calidad lingüística.

## Qué no se concluye

- No se compara directamente el resultado de caracteres con BPE: el modelo de caracteres evaluó 5.000 posiciones y 8.317 bytes, mientras que los subléxicos evaluaron 4.204 posiciones y 7.513 bytes. Aunque ahora ambos publican bits por byte, aún se necesita alinear exactamente los textos y posiciones para una comparación entre familias.
- El smoke de este PR no empleó corpus externos; no acredita un nuevo entrenamiento con Tatoeba/Wikisource.
- Los 30 idiomas y 97 etiquetas de evaluación no implican 97 corpus regionales independientes ni igual volumen de datos por variante.
- Generar texto y predecir el siguiente token/caracter no demuestra comprensión de documentos, referencias, personajes, eventos o causalidad.
- No hay anotación humana gold ni se certifica fluidez o aptitud de producción.

## Próximos experimentos obligatorios

1. Repetir el entrenamiento con los corpus externos autorizados y los recibos/licencias/hash ya existentes, generando métricas BPE/Transformer por idioma y variante.
2. Crear un benchmark de posiciones objetivo comunes para comparar caracteres, BPE-MLP y Transformer en bits por byte sin cambiar el conjunto de test.
3. Ejecutar una ablación controlada de contexto 4 frente a 8, con muestras, semilla y split idénticos; calibrar y aplicar la misma compuerta de no regresión.
4. Añadir selección de época/early stopping por calibración y comprobar divergencia entre pérdida de entrenamiento y calibración para detectar sobreajuste.
5. Aumentar primero la cobertura CJK real y comprobar si cae el fallback por variante sin perjudicar otras escrituras.
