# DATA-30 — cabeza neuronal auxiliar de presencia de slots MASSIVE

**Fecha:** 2026-12-12  
**Ámbito:** exclusivamente `2/`  
**Fuente:** MASSIVE 1.1, CC BY 4.0; SHA-256 del archivo fuente `4cba5faa11c71437928e17cb1b9b3d8b8e727e7ea363a3a9a8045e19c0491577`.

## Capacidad implementada y alcance

Se añadió `scripts/train-massive-slot-presence-neural-head.mjs` y se integró en `scripts/train-massive-intent-neural-head.mjs`. Es una cabeza neuronal auxiliar multietiqueta que intenta predecir qué tipos de slot están presentes en un enunciado.

No localiza los límites ni las posiciones de los fragmentos de texto, no es un etiquetador BIO/BILOU de spans y no demuestra comprensión de narraciones ni generación general. Es supervisión semántica auxiliar de presencia de categorías para enunciados cortos de asistente.

## Datos que llegaron realmente al optimizador

La adquisición repetida y verificable produjo 479.109 registros en 29 locales exactos de 28 idiomas base:
- `train`: 333.906 registros; 217.252 contienen al menos un slot; 307.272 etiquetas positivas.
- `validation`: 58.957 registros; 38.836 contienen al menos un slot.
- `test`: 86.246 registros; 55.440 contienen al menos un slot.
- Se derivaron 55 tipos de slot exclusivamente de `train`; no hubo tipos que aparecieran solo fuera de train.

El hash, licencia y número de registros fueron verificados en cada ejecución. El test no se usó para actualizar pesos, seleccionar época o calibrar umbrales. El texto y los identificadores de anotadores se mantienen en staging privado del runner, no en el modelo ni en Git; el workflow elimina el staging tras publicar los artefactos agregados.

## Resultados reales y comparación de iteraciones

### Iteración 1 — fallo de colapso

Workflow [#48968594396](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48968594396). El código y job terminaron, pero la cabeza predijo cero positivos:
- Validation: macro-F1 = 0; micro-F1 = 0; TP = 0; predicciones positivas = 0.
- Test: macro-F1 = 0; micro-F1 = 0; TP = 0; predicciones positivas = 0; positivos reales = 76.636.
- La exactitud de conjunto cercana a 35,7 % era engañosa: correspondía esencialmente a predecir que ningún slot estaba presente.

No se considera una mejora y queda registrado como fallo experimental.

### Iteración 2 — detección positiva real, precisión insuficiente

Workflow [#48969273480](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48969273480); terminó SUCCESS, publicó el artefacto [16615080802](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48969273480/artifacts/16615080802) y eliminó el staging privado.

Cambios: ponderación positiva por frecuencia negativa/positiva, tope de peso 256, balance raíz-cuadrada separado por locale, tasa de aprendizaje 0,01, selección de checkpoint por binary cross-entropy de validation y umbral común escogido solo con validation.

- Épocas ejecutadas: 10; mejor época: 9.
- Training loss descendió de 0,56567 a 0,36321; binary cross-entropy de validation en el mejor checkpoint: 0,37829.
- Umbral común seleccionado: 0,5.
- Validation: macro-F1 = 0,08076; micro-F1 = 0,11825; TP = 39.786; predicciones positivas = 618.528; positivos reales = 54.404.
- Test reservado: macro-F1 = 0,08185; micro-F1 = 0,11511; precisión micro = 0,06245; recall micro = 0,73405; TP = 56.255; predicciones positivas = 900.772; positivos reales = 76.636.
- `testSetUsedForOptimization = false`.

La iteración 2 supera el colapso de F1 cero y detecta positivos reales, pero su precisión del 6,25 % es demasiado baja y genera muchos falsos positivos. Se considera un resultado experimental medible, no una capacidad satisfactoria ni una mejora general del modelo lingüístico.

### Iteración 3 — calibración independiente por tipo de slot

Se implementó calibración de umbral independiente para cada uno de los 55 tipos. Cada umbral se escoge maximizando F1 de esa etiqueta solo en `validation`, con desempate determinista por precisión y umbral más alto. La calibración calcula las probabilidades de validation en una pasada; no entrena 55 modelos separados. El test queda reservado hasta después de elegir los 55 umbrales.

- Código de calibración por etiqueta: commit `20dd77744694d3c9cc4cfc63a4443a9558c76308`.
- Tests de la selección determinista de umbral: commit `09111f7c42cf5464189cf8a978dbe643f8694f49`.
- Workflow [#48969883038](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48969883038) terminó SUCCESS; publicó el artefacto [16615191800](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48969883038/artifacts/16615191800) y limpió el staging privado.
- Validation: macro-F1 = 0,16691; micro-F1 = 0,21473; TP = 20.837; predicciones positivas = 139.674; positivos reales = 54.404.
- Test reservado: macro-F1 = 0,16673; micro-F1 = 0,21201; precisión micro = 0,14607; recall micro = 0,38646; TP = 29.617; predicciones positivas = 202.753; positivos reales = 76.636; exactitud de conjunto = 0,15727.
- Frente a la iteración 2 con el mismo corpus/hash, macro-F1 subió de 0,08185 a 0,16673 (aprox. +104 %) y micro-F1 de 0,11511 a 0,21201 (aprox. +84 %). La precisión micro aumentó de 0,06245 a 0,14607, mientras el recall disminuyó de 0,73405 a 0,38646: se redujeron predicciones falsas, con una pérdida deliberada de cobertura.
- `testSetUsedForOptimization = false`; los umbrales se eligieron exclusivamente con validation. Esta mejora corresponde a la cabeza auxiliar de presencia de slots, no a una mejora demostrada del modelo autoregresivo general.


## Licencia, privacidad y limitaciones lingüísticas

Atribución: FitzGerald et al. (2023), MASSIVE, ACL 2023; Amazon.com Inc. o sus afiliados; CC BY 4.0. El dataset contiene enunciados cortos de asistente, no textos literarios. Sus 29 locales cubren 28 idiomas base; no cubre checo ni ucraniano y no acredita la cobertura de 30 idiomas ni 97 variantes. Sus métricas no deben presentarse como evidencia de comprensión narrativa ni confundirse con las métricas del modelo lingüístico autoregresivo principal.

## Criterio de aceptación pendiente

Para considerar útil esta cabeza, la próxima ejecución debe publicar el umbral elegido por slot, macro-F1/micro-F1, precisión/recall, TP/FP/FN y resultados por locale/idioma en test independiente. La mejora deberá compararse con la iteración 2 sobre el mismo SHA-256 y no bastará con una compilación o un job en verde.


## Corrección posterior: etiquetas originales de inglés en MASSIVE

La revisión por locale descubrió que `en-US` tenía 2.974 ejemplos en validation y 2.974 en test, pero cero slots positivos en ambas particiones. La documentación oficial de MASSIVE explica que los JSONL originales `en-US` no llevan `slot_method` (ni `judgments`) porque no son una localización; las entidades anotadas sí se conservan en `annot_utt` con marcas como `[time : five am]`.

El importador anterior tomaba únicamente `slot_method` y, cuando faltaba, guardaba `slots: []`. Por tanto, se perdía supervisión original del inglés aunque el texto anotado estuviera presente.

**Corrección implementada en Área 2:**
- `extractMassiveAnnotatedSlots()` extrae las etiquetas de span marcadas en `annot_utt` cuando `slot_method` falta o está vacío y las identifica como `source-original`.
- Un `slot_method` presente pero malformado ahora produce error en lugar de descartar silenciosamente anotaciones.
- Se añadieron pruebas para dos slots de ejemplo en inglés, enunciados sin spans y listas de método malformadas.
- Se añadió al informe de la cabeza de slots cobertura de ejemplos con anotaciones y número de etiquetas positivas por locale y por partición, para no equiparar presencia de documentos con supervisión real.
- Commits: parser `d3c089c7848e3ff338f52a6bda30325831a9a790`; regex corregida `997e4f3968796b6f301c8b20840b7971135a4054`; tests `397c354c2260ff915c233b35d168f1a47b2e22ef`; cobertura por locale/split `7df1e17cb61efe3c2f73c8acfa6c2f291a514c02`.
- La ejecución [#48970663967](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48970663967) ya pasó tests de ingesta, extractor y adquisición con los 29 locales, y estaba ejecutando el entrenamiento real al redactar esta actualización. Todavía no se atribuyen métricas posteriores a la recuperación del inglés.

**Evidencia del esquema oficial:** en MASSIVE 1.1 el ejemplo de `annot_utt` conserva las marcas de slot; la nota del esquema aclara que los archivos `en-US` no contienen `slot_method` ni `judgments`. Esto distingue una particularidad del formato de una ausencia real de anotaciones. Véase el README oficial de [alexa/massive](https://github.com/alexa/massive/blob/main/README.md).
