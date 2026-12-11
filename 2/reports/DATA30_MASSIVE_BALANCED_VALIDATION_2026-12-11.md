# DATA-30 — MASSIVE 1.1: métricas equilibradas y reentrenamiento (2026-12-11)

## Fuente, licencia y separación de tareas

- Dataset: Amazon MASSIVE 1.1, release fijado `1.1`.
- Descarga oficial: `https://amazon-massive-nlu-dataset.s3.amazonaws.com/amazon-massive-dataset-1.1.tar.gz`.
- Licencia: CC BY 4.0. Atribución conservada: FitzGerald et al. (2023), *MASSIVE: A 1M-Example Multilingual Natural Language Understanding Dataset with 51 Typologically-Diverse Languages*, ACL 2023; Amazon.com Inc. or its affiliates.
- Uso limitado a clasificación auxiliar de intención y supervisión de escenarios/slots. No se convierte en corpus literario, gold narrativo ni corpus propio DATA-30.
- Descarga sin claves API, secretos ni cuenta privada. Se preservan train/validation/test; se excluyen `worker_id` y `judgments`. Los textos quedan en staging privado efímero. El artefacto guarda el clasificador, metadatos, atribución y métricas, no las frases fuente.

## Adquisición y entrenamiento real confirmados

<https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48710889831>

- Run: `48710889831`, completado el 11-12-2026 con **success** en todos los pasos.
- Artifact: `data30-massive-1.1-aggregate-report`, ID `16485827984`.
- Archivo oficial: 40.251.390 bytes; SHA-256 `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.
- Datos preparados: **479.109 registros**, 355.117.899 bytes de staging privado.
- Splits originales: **333.906 train**, **58.957 validation**, **86.246 test**.
- Cobertura: **29 etiquetas regionales**, **28 idiomas base**, 60 clases de intención. Cada locale tiene 16.521 registros; el test dispone de 2.974 por locale (zh se agrega a 5.948 en nivel de idioma).
- Modelo: `data30-massive-intent-mlp-4`, 4.068.505 bytes, SHA-256 `cf3e3764d55126cc357219aa7de04853b30269d9b458f3218d520951d163f22c`.
- Entrenamiento: 10 épocas; mejor época 10. Corrección posterior elegida en validación: exponente 1. El split test nunca se usó para optimización.
- La limpieza del staging privado terminó en **success**; no quedaron frases fuente publicadas como artefactos.

## Resultados retenidos

| Métrica | Validación | Test independiente |
|---|---:|---:|
| Ejemplos | 58.957 | 86.246 |
| Accuracy global | 42,58 % | 43,44 % |
| Macro-F1 global | 39,05 % | 39,30 % |
| Macro-F1 promedio de locales | 38,62 % | 38,94 % |
| Macro-F1 promedio de idiomas base | 38,62 % | 38,96 % |
| Objetivo equilibrado (media de ambos macro-F1) | 38,62 % | 38,95 % |
| Cross-entropy | 2,2194 | 2,1872 |

El checkpoint se seleccionó con la media de macro-F1 por 29 tags exactos y por 28 idiomas base, dando el mismo peso a ambos grupos. La cross-entropy de validación se usa como desempate; el test permanece fuera de esa elección.

### Test por idioma base

`Accuracy`, `Macro-F1` y `Balanced accuracy` (recall macro entre clases presentes) en porcentaje; `n` es el número de ejemplos de test.

| Idioma | n | Accuracy | Macro-F1 | Balanced accuracy | Tag(s) cubiertos |
|---|---:|---:|---:|---:|---|
| árabe (ar) | 2.974 | 37,49 % | 31,81 % | 31,43 % | ar-SA |
| bengalí (bn) | 2.974 | 40,89 % | 35,69 % | 35,44 % | bn-BD |
| danés (da) | 2.974 | 52,08 % | 48,00 % | 46,76 % | da-DK |
| alemán (de) | 2.974 | 42,80 % | 37,23 % | 38,60 % | de-DE |
| griego (el) | 2.974 | 40,69 % | 34,66 % | 34,15 % | el-GR |
| inglés (en) | 2.974 | 46,84 % | 42,46 % | 41,11 % | en-US |
| español (es) | 2.974 | 44,12 % | 41,24 % | 40,44 % | es-ES |
| persa (fa) | 2.974 | 43,64 % | 37,89 % | 37,65 % | fa-IR |
| francés (fr) | 2.974 | 41,53 % | 37,87 % | 36,49 % | fr-FR |
| hebreo (he) | 2.974 | 41,43 % | 36,67 % | 35,29 % | he-IL |
| hindi (hi) | 2.974 | 38,10 % | 31,87 % | 31,68 % | hi-IN |
| indonesio (id) | 2.974 | 42,91 % | 39,03 % | 39,22 % | id-ID |
| italiano (it) | 2.974 | 47,88 % | 44,59 % | 45,62 % | it-IT |
| japonés (ja) | 2.974 | 43,01 % | 39,77 % | 39,61 % | ja-JP |
| coreano (ko) | 2.974 | 45,29 % | 42,17 % | 41,84 % | ko-KR |
| neerlandés (nl) | 2.974 | 44,52 % | 39,64 % | 38,44 % | nl-NL |
| noruego (no) | 2.974 | 49,87 % | 47,00 % | 46,89 % | nb-NO |
| polaco (pl) | 2.974 | 43,51 % | 40,49 % | 40,81 % | pl-PL |
| portugués (pt) | 2.974 | 48,29 % | 44,01 % | 42,39 % | pt-PT |
| rumano (ro) | 2.974 | 43,95 % | 41,48 % | 40,23 % | ro-RO |
| ruso (ru) | 2.974 | 42,03 % | 37,60 % | 38,29 % | ru-RU |
| sueco (sv) | 2.974 | 48,69 % | 44,33 % | 43,76 % | sv-SE |
| tamil (ta) | 2.974 | 39,04 % | 31,27 % | 31,07 % | ta-IN |
| tailandés (th) | 2.974 | 42,74 % | 37,53 % | 37,86 % | th-TH |
| turco (tr) | 2.974 | 42,74 % | 38,27 % | 37,60 % | tr-TR |
| urdu (ur) | 2.974 | 38,43 % | 32,42 % | 32,47 % | ur-PK |
| vietnamita (vi) | 2.974 | 43,31 % | 37,37 % | 37,49 % | vi-VN |
| chino (zh) | 5.948 | 41,96 % | 38,44 % | 40,36 % | zh-CN, zh-TW |

Los idiomas con menor macro-F1 en test son tamil (31,27 %), árabe (31,81 %), hindi (31,87 %), urdu (32,42 %), griego (34,66 %) y bengalí (35,69 %). Los mejores en esta tarea auxiliar son danés (48,00 %), noruego (47,00 %), italiano (44,59 %), sueco (44,33 %) y portugués (44,01 %). No se debe interpretar este orden como una puntuación de fluidez o comprensión general.

### Métricas por clase y límites de soporte

Se publican precision, recall y F1 por cada clase en cada locale e idioma agregado. En el test, `cooking_query` no tiene ejemplos de soporte; por ello, el macro-F1 calcula las **59 clases presentes**, no 60. En validation, `audio_volume_other` no tiene soporte. Los resultados no inventan soporte para las clases ausentes.

## Cambio técnico de esta iteración

El diagnóstico era que el entrenador seleccionaba la época y la corrección posterior usando macro-F1 global, que no garantiza equilibrio regional.

Se cambió el entrenador para:
1. Calcular precisión macro, recall macro, F1 macro y balanced accuracy por cada locale y cada idioma base.
2. Guardar métricas por clase, con soporte, precisión, recall y F1.
3. Calcular `macroF1ByLocale` y `macroF1ByBaseLanguage`.
4. Seleccionar el checkpoint y la corrección posterior mediante la media con el mismo peso de ambos macro-promedios. La cross-entropy de validación es el desempate.
5. Mantener el test fuera del entrenamiento y de la selección.

La nueva regla seleccionó época 10 y exponente de corrección posterior 1. El SHA-256 del modelo coincide con el experimento de referencia completado previamente el 08-12-2026: no produjo regresión en este reentrenamiento, pero tampoco evidencia una mejora cuantitativa. El cambio aporta selección equilibrada y diagnóstico más completo, no una afirmación de mayor comprensión.

## Límites de cobertura

MASSIVE 1.1 confirma 28 idiomas base y 29 tags, no 30/30 idiomas ni 97/97 variantes. No contiene checo (`cs`) ni ucraniano (`uk`); no se infiere ni fabrica su presencia. Solo existen dos variantes chinas en esta fuente. Tampoco cubre todos los tags regionales del proyecto.

La tarea entrenada es intención/escenario con anotaciones auxiliares, no modelado de lenguaje narrativo. No demuestra comprensión de personajes, referencias, eventos, causalidad o diálogos y no sustituye al LM generativo ni a las ocho cabezas narrativas.

## Validaciones paralelas de la rama

En el HEAD `dd0ded51febcc3ae947b52019de607b8adfa9029` terminaron con éxito:
- MASSIVE 1.1 acquisition + neural training: [48710889831](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48710889831).
- DATA-30 autoregressive LM smoke (DATA-77 only): [48710890104](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48710890104).
- COMPRENSIÓN-30 eight-head DATA-77 baseline: [48710889877](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48710889877).
- Area 2–3 narrative integration: [48710890140](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48710890140).
- Cross-area contract integration: [48710889823](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48710889823).

El smoke generativo y las ocho cabezas de esta lista usan DATA-77 propio, no los datos MASSIVE. Es importante mantener separadas ambas evidencias. La adquisición y entrenamiento MASSIVE son el experimento externo con los conteos y resultados que se detallan arriba.

## Prioridades inmediatas

1. Ampliar fuentes autorizadas para checo y ucraniano, y buscar más ejemplos en tamil, hindi, árabe, urdu y bengalí.
2. Para comprensión narrativa, ejecutar/modernizar el flujo que incorpora los textos Tatoeba CC0 y las obras Wikisource admitidas por licencia por obra; mantener las etiquetas weak-label separadas de gold.
3. Mejorar cobertura y segmentación CJK con texto autorizado adicional; el vocabulario no resuelve por sí solo un déficit de texto.
4. Comparar la arquitectura neural y la calibración con el mismo split y mismo presupuesto; conservar el test sellado.
5. No fusionar ni promover el clasificador como modelo general mientras sus límites de tarea y su rendimiento por idioma no estén claros.
