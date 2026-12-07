# DATA-214 — Puerta de preparación para entrenamiento conjunto de las nueve habilidades

**Estado:** BLOQUEADO PARA ENTRENAMIENTO COMPLETO  
**Área:** exclusivamente DATA-30 (`2/`)  
**Motor objetivo:** `DATA30-SHARED-MULTITASK-NEURAL-ENGINE`  
**Versión observada:** `0.1.0-experimental`  
**Fecha de registro:** 2026-12-06

## 1. Objetivo obligatorio

Entrenar un único motor con parámetros compartidos y actualización multitarea coordinada para estas nueve habilidades:

1. Reconocimiento de idioma.
2. Morfología.
3. Sintaxis.
4. Semántica.
5. Contexto.
6. Comprensión.
7. Generación.
8. Traducción.
9. Identificación y generación de variantes regionales.

El entrenamiento integral solo se considera iniciado cuando las nueve tareas tienen ejemplos admisibles y aparecen activas en el mismo plan de entrenamiento. Entrenar siete tareas no satisface este requisito.

## 2. Estado técnico observado en DATA-210/213

- El motor define las nueve tareas y comparte embeddings, embeddings de tarea, codificador y decodificador.
- El plan de entrenamiento puede equilibrar el número de actualizaciones por tarea activa.
- El preparador de proxies DATA-213 deriva siete objetivos: reconocimiento de idioma, variante regional, generación, contexto, morfología (recuperación de palabra enmascarada), sintaxis (reordenamiento de tokens) y comprensión (cloze).
- Semántica y traducción no reciben ejemplos en el preparador actual.
- Los proxies de morfología, sintaxis y comprensión son tareas débiles de reconstrucción/denoising, no anotaciones lingüísticas expertas.
- Las etiquetas de idioma y variante proceden de metadatos y pueden permitir atajos.
- Los textos de origen son asistidos por IA, no escritos por humanos y no son gold; no sirven como evaluación independiente.
- No se ha confirmado entrenamiento real ni checkpoint de nueve tareas.

## 3. Requisitos de datos por objetivo

| Objetivo | Evidencia mínima exigida antes de habilitarlo |
|---|---|
| Reconocimiento | Ejemplos con idioma/tag verificado y evaluación retenida, equilibrada por fuente y dominio |
| Morfología | Formas y análisis morfológicos validados o tarea contrastiva explícita con alcance limitado y métricas propias |
| Sintaxis | Estructuras/anotaciones sintácticas verificables o tareas estructurales definidas; no equiparar permutación de palabras con comprensión sintáctica |
| Semántica | Pares o ejemplos con relaciones/etiquetas semánticas definidas, procedencia y criterios de adjudicación |
| Contexto | Contextos y continuaciones coherentes, negativos controlados cuando aplique y evaluación de coherencia/discurso |
| Comprensión | Preguntas, respuestas y evidencia textual verificable; cloze solo como objetivo auxiliar, no como prueba suficiente |
| Generación | Texto objetivo separado de la entrada, licencia/procedencia verificable y evaluación retenida de calidad |
| Traducción | Pares paralelos auténticos con idioma de origen y destino, alineación/validación y evaluación por dirección |
| Variante regional | Tag regional exacto verificado y evaluación que evite aprender solamente pistas de fuente o metadatos |

Cada registro de entrenamiento debe conservar: identificador de documento/fuente, hash, idioma y tag exactos, tarea, procedencia, licencia/permiso aplicable, partición y transformaciones efectuadas. No se admiten etiquetas inventadas ni traducciones generadas que se presenten como referencia humana.

## 4. Particiones y prevención de fugas

- Separar por documento y fuente antes de derivar ejemplos.
- Mantener desarrollo, validación y prueba independientes.
- Evitar que fragmentos, paráfrasis o duplicados de un mismo documento aparezcan en particiones distintas.
- Reportar cobertura por los 30 idiomas base y los 97 tags exactos.
- Reportar cobertura por dirección para traducción.
- Mantener la prueba final fuera de selección de hiperparámetros y entrenamiento.
- Evaluar sesgo de fuente, género, longitud y pistas de metadatos.

## 5. Puerta de lanzamiento de las nueve tareas

El lanzamiento integral queda autorizado técnicamente solo cuando todas las condiciones siguientes se cumplan:

- [ ] Nueve tareas presentes y no vacías en el manifiesto.
- [ ] Datos admisibles y trazables para cada tarea.
- [ ] Semántica con objetivos y etiquetas verificables.
- [ ] Traducción con pares paralelos y tags origen/destino verificados.
- [ ] Particiones independientes sin fuga por documento/fuente.
- [ ] Cobertura de idioma/tag declarada; carencias explícitas, sin simular cobertura.
- [ ] Pruebas de validación de esquema, duplicados, procedencia y balance.
- [ ] Plan del motor informa `shared-parameter-multitask` y contiene exactamente las nueve tareas.
- [ ] Actualizaciones por tarea equilibradas y métricas independientes por tarea.
- [ ] Checkpoint privado, hash, configuración, semilla, manifiesto y métricas archivados.
- [ ] Evaluación retenida por tarea, idioma y variante antes de afirmar capacidad.

La ausencia de una sola tarea bloquea el entrenamiento integral. Se permite realizar pruebas técnicas sintéticas aisladas, pero deben etiquetarse como pruebas del mecanismo y no como entrenamiento lingüístico.

## 6. Autorización de corpus y precedencia vigente

La autorización transversal de `PROJECT_PERMISSIONS.md` y la autorización específica DATA-159 permiten a DATA-30 buscar, adquirir, descargar, almacenar de forma privada, preparar, procesar y utilizar materiales lingüísticos externos para desarrollo, entrenamiento y evaluación cuando los derechos y términos de la fuente concreta cubran la operación. El propietario reafirmó expresamente el 2026-12-06 el uso de textos de Internet y corpus externos de dominio público.

Para esta tanda, el alcance operativo elegido es **dominio público verificable y CC0-1.0**, sin ampliar por inferencia a licencias con atribución, ShareAlike, NC o ND. La revisión debe distinguir obra, edición, traducción, transcripción/OCR y compilación; registrar jurisdicción, evidencia HTTPS, release/revisión exacta, URL, fecha, idioma/tag, SHA-256 y condiciones de acceso. Una obra de dominio público no convierte automáticamente en PD una edición, traducción o transcripción moderna.

La autorización del propietario no libera cuarentenas históricas, no permite eludir autenticación/cuotas ni sustituye derechos de terceros. Las restricciones específicas de RUNTIME-30 y COMPRENSIÓN-30 permanecen en sus respectivas áreas y no se modifican desde DATA-30.

**Bloqueo técnico distinto del permiso:** varios entrypoints heredados de Área 2 siguen protegidos por guards o workflows desactivados. La autorización no los reactiva automáticamente. Deben auditarse y adaptarse dentro de `2/` con manifiestos source-specific, procedencia y privacidad; no se deben eludir guards ni invocar rutas legacy bloqueadas.

## 7. Comando actual y por qué no satisface el objetivo

El script `train:owned-multitask-proxies` prepara y entrena un subconjunto de siete tareas. No debe utilizarse como evidencia de entrenamiento completo de nueve habilidades. La validación del motor debe ejecutarse sin `--allow-task-subset` para exigir las nueve tareas cuando exista un manifiesto completo.

## 8. Registro de estado y próximos pasos

**Estado al registrar este documento:** autorización de uso externo para DATA-30 confirmada; preparación parcial; entrenamiento integral no iniciado; checkpoint integral inexistente. La confirmación de permiso no acredita adquisición ni ejecución.

Próximos pasos:
1. Auditar los guards y workflows de Área 2, separando permiso documental ya concedido de habilitación técnica; adaptar únicamente pipelines source-specific autorizados para PD/CC0.
2. Obtener datos PD/CC0 admisibles que permitan objetivos semánticos verificables y pares paralelos auténticos para traducción; no fabricar gold ni pares.
3. Completar el manifiesto de nueve tareas y las particiones independientes.
4. Añadir pruebas de aceptación para la puerta integral y para la cobertura de 97 tags.
5. Ejecutar el entrenamiento en un runner con capacidad de ejecución, una vez satisfechos los requisitos.
6. Conservar checkpoint, hashes, métricas, logs y evaluación; actualizar esta bitácora con resultados reales.

**Regla de comunicación:** nunca informar “entrenando”, “entrenado” o “habilidad adquirida” sin evidencia de ejecución, checkpoint y evaluación correspondiente.


## Actualización de la puerta estricta — 2026-12-06

Se ha iniciado en paralelo una cadena de preentrenamiento experimental [47723327295](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47723327295), basada en los artefactos reales de Tatoeba, Wikidata, UN Corpus y las dos fuentes bíblicas fijadas. En el último control sigue en espera de siete artefactos de la misma rama y no hay evidencia de que se haya iniciado el entrenamiento.

La puerta de este documento sigue siendo más estricta y no se sustituye por el preflight experimental: exige objetivos específicos y trazables para nueve tareas, cobertura de 97 tags por tarea, train/dev/test sin fuga, evaluación retenida y checkpoint auditable. Los resultados ya adquiridos se registran por fuente y no amplían automáticamente la cobertura. Consulte [DATA30_EXTERNAL_ACQUISITIONS_PROGRESS_2026-12-06.md](DATA30_EXTERNAL_ACQUISITIONS_PROGRESS_2026-12-06.md). Estado de la puerta completa: bloqueada; ninguna de las casillas finales se marca por la sola existencia de artefactos parciales.
