# DATA-233 — clasificación observada, preentrenamiento piloto y filtros de derechos

**Fecha:** 2026-12-07  
**Rama:** `work/data30-neural-engine-main-20261206`  
**PR:** https://github.com/jmpixelapp-jpg/desarrollo/pull/395

## 1. Correcciones del motor neuronal

### Clases limitadas a etiquetas realmente observadas

Antes, las cabezas de clasificación se inicializaban con todas las etiquetas del catálogo DATA-30. Eso introducía clases regionales sin ningún ejemplo de entrenamiento y podía hacer parecer que existía supervisión de 97 variantes aunque solo hubiera una fracción.

Ahora:
- `language-recognition` crea clases solo a partir de las etiquetas base observadas en ejemplos de esa tarea.
- `regional-variant` crea clases solo a partir de tags BCP-47 exactos observados en ejemplos de esa tarea.
- La validación exige que la etiqueta de reconocimiento coincida con el idioma base del tag de origen.
- La validación exige que la etiqueta regional coincida con el tag exacto de origen.
- La inferencia rechaza tareas que no están activas en el checkpoint.

Esto evita clases sin supervisión y resultados aparentes para objetivos que no se entrenaron.

### Versión y declaración honesta de objetivos

Versión actual: `0.3.0-dual-classification-heads-experimental`.

La metadata del checkpoint ahora describe correctamente:
- Dos cabezas softmax con entropía cruzada categórica: idioma base y variante regional.
- Siete tareas que todavía comparten el objetivo autoregresivo genérico de tokens: morfología, sintaxis, semántica, contexto, comprensión, generación y traducción.
- Los decodificadores independientes no equivalen a siete funciones de pérdida expertas. No se afirma que las siete tareas tengan ya objetivos expertos ni que el motor sea un Transformer.

## 2. Preentrenamiento conjunto experimental

Se modificó el workflow de nueve objetivos para separar dos etapas:

1. **Piloto experimental:** puede entrenar el modelo compartido cuando los nueve objetivos tienen al menos ejemplos PD/CC0 verificables, usando la cobertura realmente disponible y declarando sus límites.
2. **Puerta de cobertura completa:** se mantiene la auditoría estricta que exige los 30 idiomas base por tarea y evidencia regional exacta. No se puede declarar cobertura total ni liberar un modelo completo mientras esa puerta falle.

El piloto no elimina la puerta de 30 idiomas. Permite obtener evidencia real del entrenamiento compartido mientras continúa la adquisición. Los resultados del piloto deben reportar cobertura por tarea, origen/destino y estado de supervisión.

### Protección del texto fuente

Se eliminó del workflow la copia y publicación del archivo privado `train.jsonl`. El artefacto de CI conserva checkpoint, métricas, auditoría y manifiesto de procedencia, no las filas de texto original. Los corpus y splits se borran en el paso final del workflow incluso si falla.

## 3. Revisión de nuevas fuentes y decisión de derechos

### CoVoST 2 — CC0, pero dependiente de Common Voice

CoVoST 2 declara CC0 para sus datos de traducción y cubre pares inglés ↔ persa, indonesio, tamil y turco. Su formato oficial de preparación, sin embargo, exige unir cada TSV de traducción con `validated.tsv` de Common Voice 4 para recuperar el texto de origen por `path`.

El registro de políticas de DATA-30 prohíbe explícitamente adquirir o utilizar Mozilla Common Voice. Por tanto, **CoVoST no se importa en este momento**, aunque sus TSV de traducción sean CC0: sin el texto de origen autorizado no hay pares completos y no se debe eludir la política del propietario. Se retiró el prototipo de importador antes de descargar cualquier archivo. No se creó corpus ni se inició entrenamiento desde CoVoST.

Fuentes consultadas:
- https://github.com/facebookresearch/covost
- https://github.com/facebookresearch/covost/blob/main/get_covost_splits.py
- https://common-voice.github.io/common-voice-docs/en/datasets/data-rights/

### HPLT v2 — empaquetado CC0 no equivale a derechos CC0 del texto

HPLT indica que licencia el empaquetado bajo CC0, pero también declara que no posee los textos subyacentes, extraídos principalmente de Common Crawl e Internet Archive. La etiqueta de fuente `CC/IA` no acredita por sí sola dominio público ni licencia CC0 de cada documento.

Por ello, HPLT se mantiene como fuente para investigación de metadatos, no como corpus de entrenamiento PD/CC0 hasta que se disponga de derechos verificables por documento y un filtro permitido por la política del proyecto.

Fuente: https://hplt-project.org/datasets/v2.0

## 4. CI y validación

Los cambios de código, tests y workflow disparan nuevas ejecuciones de CI. Se registrarán sus IDs y resultados después de que finalicen. No se declara éxito de entrenamiento por el mero hecho de que el workflow haya entrado en cola.

Pruebas añadidas/actualizadas:
- Solo se crean clases observadas.
- Etiquetas de idioma base y variantes deben concordar con el tag de origen.
- No se permite inferencia de tareas ausentes del checkpoint.
- El test de clasificación comprueba dos clases base y dos tags exactos observados, sin crear una tercera clase regional sin ejemplos.

## 5. Próximos pasos paralelos

1. Verificar CI de esta corrección y del nuevo flujo piloto.
2. Ejecutar el primer preentrenamiento compartido experimental de nueve objetivos con datos PD/CC0 disponibles, conservando solo checkpoint y métricas.
3. Añadir evaluaciones independientes por objetivo y cobertura; no usar pérdida de entrenamiento como prueba de comprensión.
4. Desarrollar pérdidas expertas para morfología, sintaxis, semántica, contexto y comprensión.
5. Ampliar fuentes para los idiomas base que faltan, sin violar las exclusiones de derechos.
6. Añadir supervisión paralela de traducción solo desde corpus completos y autorizados que no dependan de fuentes bloqueadas.
7. Mantener la puerta 30/30 por objetivo y la verificación de tags regionales exactos para cualquier afirmación de cobertura completa.


## 6. Evaluación retenida por tarea

Se incorporó `evaluateData30MultiTask(checkpoint, examples, catalog, {split})` y su integración en `trainFromJsonlFile`:
- `--dev-file=...` evalúa el conjunto de desarrollo.
- `--test-file=...` evalúa el conjunto de prueba.
- Para las dos cabezas clasificadoras informa pérdida, exactitud y cantidad de etiquetas no vistas.
- Para las siete tareas autoregresivas informa pérdida token-level teacher-forced, precisión de token y exactitud de secuencia.
- La evaluación no actualiza parámetros y no publica ejemplos ni textos fuente.
- El workflow conjunto exige que el log contenga la marca `HELD_OUT_TEACHER_FORCED_EVALUATION_NOT_PROOF_OF_COMPETENCE`.

Las métricas de teacher forcing no equivalen a calidad de generación libre. Las etiquetas de evaluación no vistas se contabilizan sin fingir que el clasificador puede predecir clases que no observó durante el entrenamiento.

## 7. Adquisición Tatoeba más reciente

Ejecución: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47759645884  
Artifact ID: `16032928173`  
Resultado: SUCCESS, 86.963 oraciones originales CC0, 20/30 idiomas base. Se registraron los conteos por objetivo y split en `2/data/source-manifests/DATA30_SELECTED_PD_CC0_TRAINING_SOURCES_2026-12-06.json`. Diez idiomas base siguen ausentes: `el, fa, id, ko, ro, ta, th, tr, ur, vi`.

## 8. Estado de CI de esta revisión

La ejecución anterior `47759491494` detectó un fixture de prueba que pedía inferencia de una tarea que sí estaba activa. Se corrigió el fixture para comprobar el rechazo de una tarea realmente ausente en un checkpoint de subconjunto. La ejecución estricta [47759809720](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47759809720) terminó SUCCESS: syntax-check correcto, **1.342 tests PASS, 0 FAIL**. El fallo anterior de fixture quedó corregido y no se relajó la validación. La ejecución previa [47759645784](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47759645784) también había pasado con el mismo recuento.


### PleIAs — artefacto más reciente

Ejecución: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47759645852  
Artifact ID: `16034060331`  
El shard fijado volvió a verificarse por revisión y SHA-256: 46.374 filas escaneadas; 18 documentos con derechos individuales aceptados, todos Public Domain y ninguno CC0; idioma alemán. No se generaliza esta muestra a todo PleIAs.

### Estado del entrenamiento conjunto

La validación estricta ya pasó. El workflow de preentrenamiento conjunto se mantiene sujeto a la disponibilidad de los siete artefactos requeridos y a la auditoría de las nueve tareas. Hasta que el workflow finalice y se inspeccionen checkpoint y métricas, no se afirma que el entrenamiento conjunto haya terminado.


Última validación confirmada en commit de actualización de procedencia: `47759809720`, 1.342/1.342 pruebas aprobadas. El preentrenamiento conjunto de nueve objetivos sigue pendiente en [47759809664](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47759809664); no se declara entrenamiento real terminado hasta inspeccionar su checkpoint y métricas de dev/test.
