# DATA-30 — preentrenamiento conjunto de nueve objetivos (2026-12-06)

## Propósito

Construir un único conjunto balanceado y trazable y entrenar un único modelo compartido. Las nueve tareas se intercalan en el mismo plan de entrenamiento; no se crean nueve modelos independientes.

## Fuentes y alcance de supervisión

| Objetivo | Fuente | Estado de supervisión | Alcance y límites |
|---|---|---|---|
| Reconocimiento lingüístico | Corpus original del proyecto; Common Voice CC0 opcional | `machine-derived` / `source-annotated` si se adquiere | Common Voice tiene CC0 verificable, pero el run 47642961798 no descargó datos porque falta `MDC_API_KEY`. |
| Morfología | Wikidata Lexeme CC0; UD 2.19 solo si hay coincidencia PD/CC0 | `source-annotated` cuando haya filas | UD 2.19 encontró dos treebanks PD/CC0 sin correspondencia a los tags actuales; Lexeme CC0 está en adquisición. |
| Sintaxis | UD 2.19; corpus propio para proxies | `machine-derived` actualmente | No se encontró un treebank PD/CC0 de UD 2.19 compatible con los 30 idiomas base. No importar CC BY/SA. |
| Semántica | Wikidata CC0 | `source-annotated` | Predicción de relaciones RDF estructuradas. No equivale a comprensión semántica contextual de oraciones. |
| Contexto | Corpus original del proyecto | `machine-derived` | Predicción de oración adyacente; proxy débil, no anotación discursiva experta. |
| Comprensión | Corpus original del proyecto | `machine-derived` | Recuperación de fragmentos tipo cloze; no es QA ni comprensión gold. |
| Generación | Corpus original del proyecto | `machine-derived` | Continuación autoregresiva de texto observado; preentrenamiento inicial. |
| Traducción | UN Parallel Corpus v1.0 | `source-annotated` | Traducciones manuales alineadas entre seis idiomas oficiales; muestra inicial de 30 direcciones. |
| Variante regional | Corpus original del proyecto | `machine-derived` | Etiqueta exacta de variante procedente de metadatos; requiere corpus regional auténtico y evaluación por tag. |

## Reglas de importación

- Derechos: solo dominio público o CC0 explícito y verificable. CC BY, CC BY-SA, NC/ND, C-UDA, Apache/GPL y licencias ambiguas no se incorporan. Train/dev/test se mantienen separados.
- ONU: solo el subcorpus 6-way de entrenamiento se convierte a pares de traducción. Se muestrean 2.000 filas alineadas y se generan ejemplos para las 30 direcciones entre los seis idiomas. El archivo oficial de test/dev se conserva aparte y no se mezcla con train.
- Wikidata: solo datos estructurados CC0. Los triples se mantienen como relaciones JSON y Lexeme se usa para formas/rasgos morfológicos; no se inventan frases naturales. Los splits se agrupan por entidad/lexema para evitar fuga.
- Corpus propio: el script de proxies registra `machine-derived` y `project-owned-original`; no se presenta como texto humano ni como gold.
- Common Voice: el workflow exige aceptación de términos y secreto `MDC_API_KEY`; no se declara adquirido hasta obtener su artefacto.

## Fuentes CC0 textuales complementarias

Se añadieron tres fuentes MDC CC0 con derechos del contenido explícitos: Finance Sentences North American Spanish (base `es`, locale original `es-US`), Polish Public Domain 20th Century Literature (`pl`) y World Factbook JSON (`en`). El workflow opcional las convierte en pares machine-derived para generación/contexto y relaciones estructuradas para semántica. No se usan como anotaciones expertas. La adquisición está pendiente de `MDC_API_KEY`; si no existe artefacto, el entrenador continúa sin esa fuente y conserva los proxies claramente identificados.

## Balance y entrenamiento

El constructor `2/scripts/build-data30-mixed-nine-task-dataset.mjs` combina las nueve tareas en un JSONL único, limita la muestra a 2.000 ejemplos por tarea proxy/UD, hasta 3.000 para semántica y traducción (para preservar más idiomas/direcciones), 500 en dev/test y hasta 1.000 para semántica, y conserva el perfil de supervisión y procedencia de cada registro.

El workflow `.github/workflows/data30-mixed-nine-objective-training.yml`:
1. espera artefactos exitosos de UD (aunque su subconjunto DATA-30 sea vacío), ONU, Wikidata estructurado y Wikidata Lexeme CC0 de esta rama;
2. incorpora Common Voice CC0 si existe un artefacto válido y prepara los objetivos proxy del corpus propio;
3. construye y audita el conjunto mixto de nueve tareas;
4. ejecuta dos épocas con los nueve objetivos intercalados sobre parámetros compartidos;
5. publica checkpoint, manifiesto, auditoría y log;
6. limpia datos y checkpoints locales del runner.

El checkpoint declara que incluye proxies machine-derived y que la supervisión es mixta. Un entrenamiento completado demuestra que los nueve objetivos actualizaron el modelo, no que las nueve capacidades estén terminadas.

## Estado de ejecución al documentar

- ONU run `47642274267`: adquisición/importación completadas; artefacto con 60.000 pares de traducción.
- UD run `47642693278`: dos treebanks PD/CC0, ninguno mapeable a tags DATA-30; no se importaron ejemplos. La repetición estricta `47642954898` estaba pendiente.
- Common Voice run `47642961798`: no descargó por ausencia de `MDC_API_KEY`.
- Wikidata estructurado `47642435156` y Lexeme `47643029461`: en adquisición, sin artefactos al último chequeo.
- No hay checkpoint conjunto válido publicado en esta actualización.

## Puerta de finalización

El preentrenamiento mixto no sustituye la puerta estricta de nueve tareas. Para declarar DATA-30 terminado se necesitarán anotaciones específicas, cobertura demostrada de los 97 tags por tarea, splits independientes sin fuga, evaluación por habilidad e idioma/variante, y revisión de calidad. No marcar datos `verified` si solo son `source-annotated` o `machine-derived`.
