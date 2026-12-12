# DATA-30 — Entrenamiento auxiliar MASSIVE 1.1 (2026-12-12)

## Ejecución verificable

- Workflow: [DATA-30 — public MASSIVE 1.1 auxiliary acquisition #48995017724](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48995017724).
- Resultado: **SUCCESS**.

**Nota de comparación:** esta ejecución repite el entrenamiento determinista y las métricas ya observadas en el workflow [#48970663967](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48970663967); no se declara una mejora incremental de calidad respecto de ese modelo. El avance nuevo de esta repetición es la conciliación estricta del recibo de 55 umbrales por slot, hash de origen y particiones exactas, seguida de publicación y limpieza correctas.
- Fuente: Amazon MASSIVE 1.1, licencia **CC BY 4.0**.
- Atribución conservada: FitzGerald et al. (2023), MASSIVE, ACL 2023; Amazon.com Inc. or its affiliates; CC BY 4.0.
- SHA-256 del archivo de origen: `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.

## Adquisición y uso real

| Métrica | Resultado |
|---|---:|
| Registros públicos adquiridos y validados | 479.109 |
| Tamaño preparado durante la ejecución | 355.886.332 bytes |
| Locales exactos | 29 |
| Idiomas base | 28 |
| Ejemplos de entrenamiento realmente usados por cabeza | 333.906 |
| Ejemplos de validación | 58.957 |
| Ejemplos de test independiente | 86.246 |

El conteo de 479.109 representa registros del conjunto adquirido; **333.906** es el volumen de entrenamiento que el optimizador consumió. No se confunden filas registradas con ejemplos entrenados. La distribución por idioma/localidad se balanceó dentro de los límites del conjunto fuente. MASSIVE no cubre todos los 30 idiomas ni las 97 variantes de DATA-30; la cobertura de esta ejecución es exactamente 28 idiomas base y 29 locales.

## Cabeza neuronal de clasificación de intenciones

La primera cabeza se entrenó con el split train y se midió en validation y test separados.

| Indicador | Resultado |
|---|---:|
| Exactitud validation | 42,5751 % |
| Exactitud test | 43,4385 % |
| Macro-F1 test | 0,393017 |
| Entropía cruzada test | 2,187241 |
| Idiomas base evaluados | 28 |

## Cabeza neuronal de presencia de tipos de slot

Se entrenó una segunda cabeza MLP multietiqueta para predecir cuáles de los **55 tipos de slot** están presentes en cada expresión. Usó los mismos 333.906 ejemplos de train; 225.011 contenían al menos un slot y sumaron 318.246 etiquetas positivas.

Los 55 umbrales se seleccionaron exclusivamente con validation y se conciliaron entre el informe y el artefacto del modelo. El test permaneció fuera de entrenamiento, selección de época y calibración.

| Métrica | Validation | Test independiente |
|---|---:|---:|
| Ejemplos | 58.957 | 86.246 |
| Macro-F1 | 0,174980 | 0,172835 |
| Micro-F1 | 0,244104 | 0,241455 |
| Micro-precision | 0,182319 | 0,178134 |
| Micro-recall | 0,369230 | 0,374624 |
| Exactitud de conjunto | 0,158539 | 0,165874 |
| Binary cross-entropy | 0,375586 | 0,375806 |

La diferencia moderada entre validation y test no sustituye una evaluación de generalización fuera de distribución; ambos splits pertenecen a la misma fuente y su protocolo de partición.

### Idiomas que requieren refuerzo

Los grupos de menor macro-F1 en la cabeza de presencia de slots incluyen:

| Idioma base / locale | Ejemplos test | Macro-F1 test |
|---|---:|---:|
| Tamil / ta-IN | 2.974 | 0,12847 |
| Hindi / hi-IN | 2.974 | 0,13043 |
| Bengalí / bn-BD | 2.974 | 0,13650 |
| Japonés / ja-JP | 2.974 | 0,14141 |
| Hebreo / grupo base `he` | 2.974 | 0,14181 |

Estos resultados señalan dónde conviene priorizar supervisión adicional. No demuestran cobertura de variantes regionales fuera de las 29 etiquetas exactas suministradas por MASSIVE.

## Integridad, privacidad y límites de la tarea

- El hash SHA-256 del dataset se conserva en los recibos y modelos.
- El modelo y los informes no almacenan las expresiones originales ni identificadores de trabajadores.
- `testSetUsedForOptimization=false`; las métricas de test son independientes de ajuste y calibración.
- El workflow subió el artefacto agregado [data30-massive-1.1-aggregate-report](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48995017724/artifacts/16624559739) y eliminó el texto de origen y el staging privado.
- La cabeza de slot detecta presencia de tipos; **no** localiza límites de span ni extrae valores. Ambas cabezas son supervisión auxiliar, no un modelo de generación literaria ni una demostración de comprensión narrativa.
- La ejecución anterior falló después del entrenamiento porque un validador esperaba un array mientras el esquema real publica un mapa de umbrales. Se corrigió el validador y el fixture para conciliar `slot → umbral` en informe y modelo; esta ejecución posterior pasó la validación, publicó los artefactos y eliminó el staging.

## Próximo trabajo útil

El paso de mayor impacto es mejorar precision y macro-F1 de la cabeza de slot, especialmente en los idiomas débiles, sin alterar el test ni seleccionar hiperparámetros con sus resultados. Para aumentar cobertura de DATA-30, MASSIVE no debe contabilizarse como texto de preentrenamiento ni extrapolarse a los 30 idiomas/97 variantes; su función autorizada es supervisión auxiliar de intenciones y slots.
