# DATA-87 — cuatro candidatos léxicos chinos derivados del corpus propio

**Área:** 2 — adquisición de unidades de texto  
**Módulo:** `src/source-text-units.ts`  
**Versión:** 0.6.4  
**Estado:** implementación y regresión incorporadas; validación integrada pendiente.

## Fuente y partición

Se analizaron los 180 documentos chinos (`zh`) de los 15 shards del corpus original DATA-77. No se importaron diccionarios, textos ni recursos externos. La partición determinista FNV-1a de `documentId` mantiene `hash % 5 === 0` como holdout interno; los otros documentos forman el conjunto de selección.

Se exigieron candidatos Han de 2–6 grafemas, recurrencia en al menos tres documentos de entrenamiento, al menos cuatro apariciones en entrenamiento y presencia en documentos reservados. Se evitó elegir fragmentos de un carácter o expresiones de baja recurrencia.

## Candidatos incorporados

| Término | Documentos | Docs train | Docs holdout | Apariciones train | Apariciones holdout |
|---|---:|---:|---:|---:|---:|
| `下午` | 18 | 14 | 4 | 20 | 4 |
| `维修` | 13 | 12 | 1 | 14 | 1 |
| `上午` | 22 | 18 | 4 | 23 | 6 |
| `確認` | 29 | 26 | 3 | 31 | 5 |

`维修` aparece en tags simplificados como `zh-CN` y `zh-Hans-CN`; `確認` aparece en tags tradicionales como `zh-Hant`, `zh-HK` y `zh-TW`. El código comparte un léxico provisional del idioma base `zh`; estas apariciones no constituyen modelos separados ni validación de cada variante regional.

## Cambio funcional

- Se añaden `下午`, `维修`, `上午` y `確認` a `PROVISIONAL_WORDS.zh`.
- Se sube `SOURCE_TEXT_UNITS_VERSION` de 0.6.3 a 0.6.4.
- La nueva regresión comprueba que los cuatro términos se reconozcan como `internal-provisional-lexicon`, que no se pierda ni reordene ningún carácter y que el fixture concreto no deje tramos sin resolver.
- Las secuencias desconocidas fuera de estas coincidencias siguen preservándose; no se aplica una división automática por caracteres.

## Simulación previa y métrica correcta

En una simulación sobre los 180 documentos usando el mismo matcher, añadir los cuatro términos aumenta la cantidad de tramos desconocidos en **36** porque algunos tramos extensos quedan divididos alrededor de coincidencias reconocidas. Sin embargo, reduce en **208 grafemas** el contenido que permanece sin reconocer (de 15.460 a 15.252). Por eso no se debe medir esta mejora solo por la cantidad de tramos: DATA-86 conserva y expone ambas señales, además del número de puntos de código.

Estas cifras son una simulación previa; el recuento aceptado será el de la preparación integrada y CI del commit.

## Límites

Los escritos son originales asistidos por IA y no son corpus humano ni gold. La recurrencia y presencia en holdout interno solo indican repetición dentro de este conjunto pequeño; no certifican cobertura general, exactitud léxica, variante regional, comprensión ni naturalidad. No se eleva ningún gate G-DATA-30, G-EXTRACT-30 o RUNTIME-30.

