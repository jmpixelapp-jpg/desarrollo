# DATA-87 — cuatro candidatos léxicos chinos derivados del corpus propio

**Área:** 2 — adquisición de unidades de texto  
**Módulo:** `src/source-text-units.ts`  
**Versión:** 0.6.4  
**Estado:** implementación, regresión, preparación integral y CI confirmadas. Run [46887072437](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46887072437), HEAD probado `983957604949ddc069980a0f54df9e3cc6b2f520`: Área 1 **1.737/1.737**, Área 2 **1.061/1.061**, Área 3 **2.243/2.243** e integración **23/23**, todo en success.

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

La preparación integrada confirmó el efecto en los 1.940 escritos completos (0 parciales): chino `zh` conserva 18.657 grafemas y reduce los desconocidos de **15.460 a 15.252** (−208; densidad **828,64 → 817,49 por 1.000**). La cantidad de tramos aumenta de **2.252 a 2.288** (+36), porque algunas secuencias largas se fragmentan alrededor de los términos reconocidos. En el total global, los grafemas desconocidos bajan de **24.830 a 24.622** (densidad **48,08 → 47,68 por 1.000**), mientras los tramos aumentan de **3.930 a 3.966** y las unidades de texto de **183.867 a 184.007**. Se informan ambas direcciones del cambio; no se presenta el aumento de tramos como una reducción.

## Límites

Los escritos son originales asistidos por IA y no son corpus humano ni gold. La recurrencia y presencia en holdout interno solo indican repetición dentro de este conjunto pequeño; no certifican cobertura general, exactitud léxica, variante regional, comprensión ni naturalidad. No se eleva ningún gate G-DATA-30, G-EXTRACT-30 o RUNTIME-30.

