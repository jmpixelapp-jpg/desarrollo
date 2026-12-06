# DATA-30 — preentrenamiento conjunto de nueve objetivos (2026-12-06)

## Propósito

Construir un único conjunto balanceado y trazable y entrenar un único modelo compartido. Las nueve tareas se intercalan en el mismo plan de entrenamiento; no se crean nueve modelos independientes.

## Fuentes y alcance de supervisión

| Objetivo | Fuente | Estado de supervisión | Alcance y límites |
|---|---|---|---|
| Reconocimiento lingüístico | Corpus original del proyecto | `machine-derived` | Etiquetas de idioma base tomadas de metadatos; proxy inicial, no prueba independiente. Common Voice queda como mejora pendiente. |
| Morfología | Universal Dependencies 2.19 | `source-annotated` | Solo treebanks PD/CC0 y CC BY 4.0 con atribución y etiquetas de idioma base reconocidas. CoNLL-U: FORM, LEMMA, UPOS, XPOS, FEATS. |
| Sintaxis | Universal Dependencies 2.19 | `source-annotated` | Solo treebanks PD/CC0 y CC BY 4.0 con atribución; CoNLL-U: ID, HEAD, DEPREL, DEPS. |
| Semántica | Wikidata CC0 | `source-annotated` | Predicción de relaciones RDF estructuradas. No equivale a comprensión semántica contextual de oraciones. |
| Contexto | Corpus original del proyecto | `machine-derived` | Predicción de oración adyacente; proxy débil, no anotación discursiva experta. |
| Comprensión | Corpus original del proyecto | `machine-derived` | Recuperación de fragmentos tipo cloze; no es QA ni comprensión gold. |
| Generación | Corpus original del proyecto | `machine-derived` | Continuación autoregresiva de texto observado; preentrenamiento inicial. |
| Traducción | UN Parallel Corpus v1.0 | `source-annotated` | Traducciones manuales alineadas entre seis idiomas oficiales; muestra inicial de 30 direcciones. |
| Variante regional | Corpus original del proyecto | `machine-derived` | Etiqueta exacta de variante procedente de metadatos; requiere corpus regional auténtico y evaluación por tag. |

## Reglas de importación

- UD: solo clasificación automática PD/CC0; licencias con atribución/ShareAlike pendientes de revisión y NC/ND excluidas. Train/dev/test se mantienen separados. Muestra acotada por tarea y split para el entrenamiento CPU inicial.
- ONU: solo el subcorpus 6-way de entrenamiento se convierte a pares de traducción. Se muestrean 2.000 filas alineadas y se generan ejemplos para las 30 direcciones entre los seis idiomas. El archivo oficial de test/dev se conserva aparte y no se mezcla con train.
- Wikidata: solo datos estructurados CC0. Se transforman triples en entradas/salidas JSON estructuradas, nunca en frases naturales inventadas. El split se agrupa por entidad para evitar fuga.
- Corpus propio: el script de proxies registra `machine-derived` y `project-owned-original`; no se presenta como texto humano ni como gold.
- Common Voice: el workflow exige aceptación de términos y secreto `MDC_API_KEY`; no se declara adquirido hasta obtener su artefacto.

## Balance y entrenamiento

El constructor `2/scripts/build-data30-mixed-nine-task-dataset.mjs` combina las nueve tareas en un JSONL único, limita la muestra a 2.000 ejemplos por tarea proxy/UD, hasta 3.000 para semántica y traducción (para preservar más idiomas/direcciones), 500 en dev/test y hasta 1.000 para semántica, y conserva el perfil de supervisión y procedencia de cada registro.

El workflow `.github/workflows/data30-mixed-nine-objective-training.yml`:
1. espera artefactos exitosos de UD, ONU y Wikidata de esta rama;
2. prepara los siete objetivos proxy del corpus propio;
3. construye y audita el conjunto mixto de nueve tareas;
4. ejecuta dos épocas con los nueve objetivos intercalados sobre parámetros compartidos;
5. publica checkpoint, manifiesto, auditoría y log;
6. limpia datos y checkpoints locales del runner.

El checkpoint declara que incluye proxies machine-derived y que la supervisión es mixta. Un entrenamiento completado demuestra que los nueve objetivos actualizaron el modelo, no que las nueve capacidades estén terminadas.

## Estado de ejecución al documentar

- UD run `47641106870`: descarga, importación y auditoría source-annotated completadas; entrenamiento inicial de morfología/sintaxis en curso.
- UD run `47641579248`: nueva ejecución acotada a 5.000 ejemplos por tarea de train y dos épocas, pendiente de runner.
- ONU run `47641313033`: adquisición/extracción en curso; después importará el muestreo alineado.
- Wikidata run `47641490233`: adquisición incremental en curso con menor límite por consulta y backoff ante rate limiting.
- Entrenamiento conjunto de nueve objetivos `47641442393`: pruebas del proyecto completadas; esperando que las tres adquisiciones publiquen artefactos válidos.

## Puerta de finalización

El preentrenamiento mixto no sustituye la puerta estricta de nueve tareas. Para declarar DATA-30 terminado se necesitarán anotaciones específicas, cobertura demostrada de los 97 tags por tarea, splits independientes sin fuga, evaluación por habilidad e idioma/variante, y revisión de calidad. No marcar datos `verified` si solo son `source-annotated` o `machine-derived`.
