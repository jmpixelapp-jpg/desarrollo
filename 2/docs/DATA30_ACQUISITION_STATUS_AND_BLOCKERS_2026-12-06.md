# DATA-30 — estado de adquisición, importación y entrenamiento (2026-12-06)

## Sistemas de adquisición e importación

- **Universal Dependencies 2.19** — `2/scripts/acquire-ud-2.19.mjs`. Resuelve el archivo mediante la API oficial DSpace de LINDAT, descarga el release, valida rutas del tar, inventaría README/LICENSE por treebank y cuenta anotaciones CoNLL-U por split. Solo treebanks PD/CC0 y CC BY 4.0 con atribución y CC BY 4.0 se importan, conservando la atribución exigida como `source-annotated` para morfología y sintaxis. El importador reconoce únicamente etiquetas base presentes en el registro DATA-30; no inventa tags regionales. Muestra acotada: hasta 5.000 ejemplos por tarea en train y 1.000 en dev/test.
- **ONU Parallel Corpus v1.0** — `2/scripts/acquire-un-parallel-corpus.mjs` y `2/scripts/import-un-parallel-translation.mjs`. Descarga el subcorpus plenamente alineado de seis idiomas, preserva el test/dev oficial por separado y prepara una muestra determinista de 2.000 filas alineadas para las 30 direcciones de traducción entre ar, zh, en, fr, ru y es.
- **Wikidata CC0** — `2/scripts/acquire-wikidata-cc0.mjs` y `2/scripts/prepare-wikidata-semantic-relations.mjs`. Consulta relaciones estructuradas en 30 códigos base; guarda shards y manifiesto por idioma para reanudar. La adquisición opcional de Lexeme queda desactivada por defecto para reducir presión sobre WDQS. El importador produce ejemplos JSON estructurados de relaciones RDF, no frases inventadas ni supuesta semántica contextual.
- **Corpus propio** — `2/scripts/prepare-owned-multitask-proxies.mjs`. Aporta siete objetivos proxy, explícitamente `machine-derived`, desde texto original del proyecto asistido por IA. No es texto humano ni gold.
- **Mozilla Common Voice Text Language Identification** — `2/scripts/acquire-mozilla-common-voice-lid.py`. Workflow manual con `MDC_API_KEY` y aceptación de condiciones del conjunto; aún no adquirido. Supervisa reconocimiento lingüístico con etiqueta fuente, sin inferir variantes regionales.

## Entrenamiento conjunto de nueve objetivos

Nuevos archivos:
- `2/scripts/build-data30-mixed-nine-task-dataset.mjs`
- `2/scripts/audit-data30-mixed-nine-task-dataset.mjs`
- `2/docs/DATA30_MIXED_NINE_OBJECTIVE_PRETRAINING_2026-12-06.md`
- `.github/workflows/data30-mixed-nine-objective-training.yml`

El workflow espera los artefactos de UD, ONU y Wikidata, prepara los siete objetivos proxy, combina los nueve objetivos en un solo JSONL balanceado y entrena un modelo compartido con las nueve tareas intercaladas. Límites iniciales: 2.000 ejemplos por tarea en train y 500 por tarea en dev/test. El checkpoint registra explícitamente el perfil mixto y la presencia de proxies. Es preentrenamiento inicial, no una certificación de competencia.

## Ejecuciones verificadas

- **UD run `47640471162`** completó descarga e inventario del release. El log registró 402 treebanks y completó la descarga; los conteos iniciales de licencia (3 auto-admisibles, 328 en revisión, 5 sin clasificar y 66 excluidos) fueron posteriormente invalidados por un falso positivo del clasificador y no deben usarse para decidir derechos. El artefacto de inventario fue publicado, pero incluía el archivo de origen completo y superó 1,38 GB; el conector no puede descargarlo por su límite de 512 MB. El workflow posterior ya publica solo el inventario, ejemplos fuente-anotados y evidencia compacta.
- **UD run `47641839390`**: la descarga, importación y auditoría terminaron con éxito técnico y generaron un artefacto compacto de 3,33 MB; sin embargo, una inspección posterior del manifiesto detectó un falso positivo crítico del clasificador de licencias: se habían admitido English-GUM (CC BY-NC-SA 4.0) y Ligurian-GLT (C-UDA 1.0). **Ese artefacto queda invalidado y no debe usarse para entrenar.**
- Se corrigió la prioridad del clasificador: NC/ND se excluyen antes de evaluar PD/CC0; C-UDA y CC BY-SA quedan en revisión; solo PD/CC0 explícitos y CC BY 4.0 con atribución se importan. Se añadió el fallback de nombre de idioma del treebank y una nueva ejecución de adquisición se dispara desde el commit `a72817d09540a68dfa64bd8aae1ce7e4addfdd97`.
- **UD run `47641106870`**: ejecución anterior de entrenamiento morfología/sintaxis; su checkpoint también queda invalidado por la misma clasificación de licencias y no se utilizará.
- **ONU run `47640066044`**: descarga y extracción completadas; el artefacto se publicó correctamente. El workflow nuevo `47641313033` vuelve a adquirir la fuente, importa la muestra de traducción y publica un artefacto compacto; estaba en adquisición al último chequeo.
- **Wikidata run `47640304998`** falló por límite/reintentos de SPARQL. Se redujo el límite a 300 por consulta, se secuenciaron las consultas y se añadió backoff basado en `Retry-After`. El run `47641490233` permaneció sin progreso observable; se creó una ruta v2 con timeout por consulta, 100 resultados por idioma, backoff y Lexeme desactivado por defecto.
- **Entrenamiento mixto de nueve objetivos `47641442393`**: las pruebas del proyecto terminaron correctamente; el job esperaba que las tres fuentes publicaran artefactos válidos.
- El run antiguo de siete proxies `47638027343` seguía en curso al último chequeo. No se usa como prueba de competencia final.

## Derechos y límites de interpretación

- UD: licencia evaluada por treebank; no asumir que los 402 comparten licencia. CC BY 4.0 se admite con atribución explícita; CC BY-SA y C-UDA siguen en revisión; NC/ND se excluyen.
- ONU: los documentos son traducciones manuales alineadas de seis idiomas oficiales; test/dev oficial se mantiene fuera del train.
- Wikidata: datos estructurados CC0; relaciones RDF no equivalen a comprensión contextual.
- Corpus propio: las etiquetas derivadas de metadatos y los objetivos cloze/continuación/contexto siguen siendo proxies.
- Common Voice: necesita aceptación del dataset y secreto `MDC_API_KEY`; no incluir la clave en el repositorio ni en el chat.

## Próximos pasos bloqueantes

1. Completar y verificar los artefactos compactos de ONU, UD y Wikidata, incluidos hashes, conteos y cobertura por idioma.
2. Completar el preentrenamiento conjunto y verificar checkpoint, plan de nueve tareas y pérdidas por tarea.
3. Añadir evaluación independiente en validation/test; no confundir descenso de loss con comprensión real.
4. Obtener supervisión auténtica para contexto, comprensión y variantes regionales en los 97 tags donde corresponda.
5. Mejorar cobertura de reconocimiento con Common Voice y otros recursos con derechos compatibles.
6. Mantener intacta la puerta estricta de finalización: supervisión específica, cobertura 97/97 por tarea, splits sin fuga y evaluación independiente. No cambiar `source-annotated` o `machine-derived` a `verified` sin revisión real.
