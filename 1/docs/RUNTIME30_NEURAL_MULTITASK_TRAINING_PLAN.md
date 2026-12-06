> **Actualización técnica — 2026-12-06:** el repositorio ya contiene un pipeline que entrena el predictor neuronal de siguiente punto de código y, en el mismo proceso de adquisición, ejecuta preentrenamiento autosupervisado de nueve capas especializadas. La capa especializada registra perfiles distributivos candidatos; no son nueve cabezas neuronales ni un encoder compartido. Esta distinción es obligatoria en informes y resultados. El workflow de rama `.github/workflows/runtime30-neural-nine-layer-branch-training.yml` está ejecutándose para validar esa ruta con las 30 fuentes exactas. La ejecución previa #47621199460 (código de `main`) demuestra el predictor neuronal base 30/30, 134.970 ejemplos, una época y evaluación interna de 44.970 ejemplos; no demuestra las nueve capas especializadas del código de esta rama ni un modelo multitarea integrado.

# RUNTIME-30 — plan de entrenamiento neuronal multitarea (nueve capacidades)

**Fecha:** 2026-12-06  
**Estado:** especificación de preparación; NO equivale a implementación de nueve cabezas ni a una ejecución de entrenamiento multitarea.  
**Rama de trabajo:** `work/data30-neural-engine-main-20261206`  
**Objetivo:** evolucionar el baseline neuronal propio hacia un único modelo con encoder compartido y nueve objetivos/cabezas entrenados en el mismo ciclo multitarea.

## 1. Estado técnico comprobado antes de iniciar

El código disponible en `1/src/runtime30-neural-engine.ts` declara schema `runtime30-position-aware-char-context-v4`, versión `0.4.0`, ventana contextual de ocho puntos de código, embeddings de caracteres/idioma/posición y una cabeza softmax para predecir el siguiente punto de código. Es un baseline neuronal propio de predicción ortográfica local. No es un LLM, parser general, traductor ni sistema de comprensión.

Los workflows históricos consultados (#47617808857, #47618690814 y #47621199460) ejecutaron el job llamado **“Acquire, train and verify the 30-language private profile”** y finalizaron correctamente. Sus logs corresponden al perfil estadístico privado y no demuestran entrenamiento simultáneo de las nueve capacidades neuronales. No reutilizar esos resultados como evidencia de la nueva fase.

## 2. Las nueve capacidades objetivo

Todas comparten el mismo encoder multilingüe y se optimizan dentro de un único entrenamiento multitarea. Las cabezas pueden tener pérdidas y máscaras independientes; no se entrenan nueve modelos aislados.

1. **Identificación de idioma:** idioma base y, cuando haya evidencia explícita, variante/tag regional exacto.
2. **Morfología:** segmentación morfológica y rasgos gramaticales con etiquetas trazables.
3. **Sintaxis:** constituyentes/dependencias, funciones y relaciones entre unidades.
4. **Semántica:** entidades, sentidos candidatos, roles semánticos y relaciones.
5. **Contexto y discurso:** correferencia, continuidad temática, referencias y dependencias entre oraciones.
6. **Comprensión:** recuperación de evidencia, preguntas sobre el texto, inferencias justificadas y abstención ante evidencia insuficiente.
7. **Generación:** continuación y producción condicionada por idioma, registro, género y restricciones.
8. **Traducción:** correspondencia/alineación entre segmentos y generación condicionada entre idiomas.
9. **Variación regional:** rasgos ortográficos, léxicos y gramaticales asociados a tags exactos; nunca inferir una variante solo por el idioma base.

## 3. Arquitectura multitarea propuesta

- Segmentador/tokenizer propio con tratamiento Unicode y soporte explícito de escrituras no separadas por espacios; preservar offsets y reversibilidad.
- Encoder compartido de contexto, con embeddings de token/subtoken, posición y etiqueta lingüística; ampliar contexto por etapas y medir memoria/latencia.
- Nueve cabezas tipadas, una por capacidad, con salidas y máscaras independientes.
- Objetivos autosupervisados comunes: predicción de spans/tokens enmascarados, continuación, orden de segmentos y consistencia contextual, solo donde la transformación conserve el texto fuente y su procedencia.
- Objetivos supervisados o silver: solo cuando exista etiqueta verificable. Las etiquetas heurísticas o generadas automáticamente se marcan como `silver`, con método y versión; nunca se llaman gold.
- Muestreador balanceado por tarea, idioma y tag. Ningún idioma con más volumen debe dominar el gradiente compartido.
- Pérdida total: suma ponderada de pérdidas por tarea disponibles en cada lote; normalización por cantidad de etiquetas válidas y registro de cada componente. No computar una pérdida para una tarea si el lote carece de señales válidas.
- Evaluación por idioma/tag/tarea, además de evaluación global; preservar métricas individuales para evitar que una media oculte fallos.

## 4. Datos y límites de autorización

Para el **entrenamiento neuronal de RUNTIME-30**, la autorización específica vigente `OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06` limita el entrenamiento externo a las **30 entradas exactas** de `1/data/external-corpus/authorized-literature-sources-v1.json`, con comprobación individual de obra, jurisdicción, edición, licencia e integridad. No añadir Tatoeba, Common Voice, Universal Dependencies, LitBank, StorySparkQA, otros corpus, modelos/pesos/APIs ni código de terceros a este pipeline sin nueva autorización versionada.

La autorización transversal DATA-159 permite usos externos más amplios dentro de DATA-30, pero no amplía por sí sola esta allowlist específica de RUNTIME-30. Mantener corpus externos, originales propios y datos sintéticos separados y con finalidades explícitas.

**Brecha de supervisión:** las 30 obras literarias autorizadas no proporcionan automáticamente anotaciones gold de morfología, árboles sintácticos, roles semánticos, correferencia, comprensión o traducción paralela. La metadata de idioma puede supervisar identificación; el texto permite objetivos autosupervisados de lenguaje/generación. Las demás capacidades requieren anotaciones permitidas, etiquetas silver auditadas o tareas auxiliares claramente delimitadas. No declarar que una cabeza aprendió competencia funcional solo por haber participado en el ciclo.

## 5. Preparación del conjunto de entrenamiento

1. Verificar allowlist exacta, derechos por obra, manifiesto, hashes, idioma/tag y ausencia de duplicados/fuga entre particiones.
2. Adquirir en privado y preparar texto en memoria o staging restringido; no versionar texto, OCR, extractos ni datos personales.
3. Normalizar Unicode sin alterar el original; guardar offsets de transformaciones y límites de secuencia.
4. Dividir por documento/fuente, no por fragmentos aleatorios del mismo documento. Mantener train/validation/test sin solapamiento documental.
5. Medir volumen y distribución por cada idioma y cada tag exacto. Un tag sin datos explícitos se marca como no cubierto; no se rellena copiando el idioma base.
6. Construir ejemplos por tarea y registrar conteos válidos, descartados, origen de etiquetas y motivos de exclusión.
7. Auditar fuga, memorization/regurgitación y datos fuente antes y después de entrenar.

## 6. Ejecución multitarea y criterio de finalización

El entrenamiento real se inicia solo después de que existan: arquitectura y cabezas implementadas; loader de tareas; ejemplos válidos por objetivo; configuración reproducible; runner con recursos suficientes; y pruebas de seguridad/licencia.

Cada corrida registra modelo/schema, commit, semilla, fuentes y hashes, particiones, tokenizer, tamaño de contexto, parámetros, pesos de pérdida, ejemplos por tarea/idioma/tag, pérdidas por época y tarea, métricas de validación, memoria, duración y tamaño del checkpoint. Checkpoints privados, cifrados/restringidos y no publicados automáticamente.

Criterios mínimos:
- pérdida finita y descenso verificable por objetivo activo;
- mejora frente a baseline en conjuntos de validación separados por documento;
- resultados desglosados por los 30 idiomas y los 97 tags, indicando explícitamente los no cubiertos;
- pruebas adversariales de negación, ambigüedad, mezcla de idiomas, variantes, contexto largo, traducción y abstención;
- evaluación de memorización/regurgitación y limpieza de temporales;
- inferencia integrada y regresiones aprobadas.

Un ciclo que solo actualiza el encoder con el objetivo de siguiente carácter no satisface este plan. Un ciclo que actualiza nueve cabezas sin señales reales para ellas tampoco satisface el plan.

## 7. Orden de trabajo simultáneo

Avanzar en paralelo en: (A) segmentador/contexto/encoder; (B) diseño e implementación de las nueve cabezas; (C) adquisición y preparación de los datos autorizados; (D) construcción/auditoría de ejemplos por tarea; (E) trainer multitarea, checkpoint e inferencia; (F) evaluación y regresiones; (G) integración con los motores estadístico y lingüístico especializado. Los gates de aceptación son independientes: no detener trabajo técnico que no dependa de una entrada ausente.

## 8. Próximo paso verificable

Inspeccionar y extender el modelo `runtime30-neural-engine.ts` mediante cambios pequeños y pruebas unitarias: primero separar encoder, vocabulario/segmentador y cabezas; después añadir el muestreador multitarea y el registro de pérdidas por objetivo; finalmente implementar las cabezas con datos válidos y preparar un workflow privado de entrenamiento. Antes de ejecutar una corrida de nueve tareas, el workflow debe comprobar automáticamente que cada tarea activa tiene ejemplos y que las fuentes cumplen la allowlist. Si falta supervisión, informar la brecha y no fabricar resultados.

## Nota operativa de concurrencia — 2026-12-06

La ejecución #47636616050 está activa. Precisión importante del código actual: las fases **no** optimizan todavía un único modelo multitarea de forma concurrente. El script ejecuta primero el predictor neuronal de siguiente punto de código (una época), evalúa su holdout interno y después llama a `trainRuntime30SpecialistCorpusProfiles` para las nueve capas especializadas en una sola pasada autosupervisada distributiva. Por tanto, “en el mismo workflow” significa una misma ejecución orquestada, no entrenamiento simultáneo de nueve cabezas neuronales con encoder compartido. No presentar este run como cumplimiento de la arquitectura multitarea objetivo.

**Siguiente implementación necesaria:** introducir encoder/tokenizador compartido y nueve cabezas tipadas con pérdidas independientes en un bucle de optimización conjunto; admitir por lote únicamente tareas con señales verificables; registrar loss/ejemplos por cabeza, balance por idioma/tag y evaluación independiente. Las señales que no estén presentes en el corpus se mantienen como no entrenadas/abstención: no inventar anotaciones ni convertir perfiles distributivos en etiquetas gold. El baseline actual debe conservarse como referencia comparativa y no reemplazarse hasta que el modelo conjunto supere pruebas reproducibles.
