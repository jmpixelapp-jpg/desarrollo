# DATA-201 — Alimentación supervisada de comprensión narrativa

**Estado:** productor de feed, comando CLI, evaluador independiente y pruebas implementados. La revisión `55f97bd4b190c2713ff5d99134ebedf44274ef2e` superó compilación, suites de Área 2/3 y las dos integraciones de GitHub Actions. No se ha declarado ningún nuevo corpus narrativo humano revisado ni se afirma entrenamiento del motor a partir de este feed.

## Qué produce

El módulo narrative-supervision.ts transforma registros revisados en ejemplos estructurados para un consumidor neuronal:

- Mantiene juntos todos los documentos/capítulos de la historia para permitir preguntas que dependen de información distante.
- Conserva idioma base, etiqueta regional, tarea, pregunta, respuesta objetivo y fragmentos de evidencia con offsets y revisión.
- Conserva procedencia, licencia, revisor y fecha de revisión.
- Convierte la abstención en el objetivo explícito [INSUFFICIENT_INFORMATION].
- Mantiene contradicciones como una clase objetivo diferente de respuesta afirmativa.\n- Distingue continuaciones narrativas con el objetivo continuation, separado de las respuestas factuales, para entrenar y evaluar generación condicionada por capítulos previos.

## Separación estricta

Solo los registros train se convierten en ejemplos. Los registros calibration y test se cuentan en el reporte, pero no aparecen en la salida JSONL. Antes de preparar el feed, el validador de dataset rechaza IDs de historia/documento repetidos y contenido documental duplicado tras normalización. Cada evidencia debe coincidir exactamente con el texto y la revisión de su documento.

La revisión debe estar declarada como human-verified, con identificador y fecha. El validador comprueba estructura y trazabilidad; no certifica por sí solo que la anotación humana sea semánticamente correcta. Los borradores sintéticos o automáticos no se deben promover a gold.

## Uso

Desde la carpeta 2/, después de instalar dependencias:

    npm run prepare:narrative-supervision-feed -- --input ruta/records.jsonl --output ruta/train.jsonl --report ruta/report.json

Cada línea del archivo de entrada es un registro NarrativeSupervisionRecord completo. La salida contiene una línea por pregunta de historias train. Los archivos de salida se crean con permisos de usuario 0600 y el reporte solo contiene conteos, particiones y cobertura documental, no el texto de las historias.

## Esquema de salida

Cada ejemplo incluye storyId, language, variantTag, task, question, contextDocuments[], target, evidence[] y provenance. La tarea story-continuation produce target.kind=continuation; no se mezcla con target.kind=answer. El contexto no se reduce a los fragmentos de evidencia: el consumidor recibe la historia completa y puede aprender relaciones entre capítulos.

## Integración pendiente

DATA-30 entrega el feed versionado y trazable dentro de 2/. El consumidor que convierta estos ejemplos en lotes y objetivos de optimización del motor neuronal pertenece a la integración downstream de COMPRENSIÓN-30. No se modifica 3/ en esta entrega. La dependencia pendiente es conectar un consumidor que acepte este esquema, registre los ejemplos realmente consumidos y compare métricas por idioma/variante sobre historias no vistas.

## Evaluación independiente de historias reservadas

Después de que un consumidor neuronal produzca sus respuestas, el evaluador puede ejecutarse con un JSONL de registros `test` y otro JSONL con exactamente una predicción por pregunta:

    npm run evaluate:narrative-supervision -- --records ruta/test.jsonl --predictions ruta/predictions.jsonl --report ruta/metrics.json

El evaluador rechaza particiones distintas de `test`, predicciones omitidas o duplicadas, citas fuera de la historia, offsets incorrectos y revisiones que no coinciden. Carga el registro canónico de objetivos DATA-30 y devuelve las 30 filas base y las 97 variantes, incluso las que tienen cero preguntas, con recuentos de cobertura y listas explícitas de idiomas/tags ausentes. El reporte desglosa resultados por idioma, variante y tarea. Registra exactitud del tipo de objetivo (respuesta, abstención, contradicción o continuación), matriz de confusión, precisión/recall/F1 por clase, macro-F1 y balanced accuracy, además de coincidencia textual estricta, cobertura de citas y soporte exacto de citas. Las métricas balanceadas impiden que una clase mayoritaria oculte que el modelo no reconoce respuestas, memoria o continuaciones positivas.

La coincidencia textual normalizada no equivale a equivalencia semántica. Para generación narrativa, la coincidencia exacta no mide por sí sola coherencia, creatividad ni consistencia causal; esos criterios requieren adjudicación humana independiente o un protocolo de evaluación semántica validado. El reporte no incluye el texto de las historias y se guarda con permisos 0600.
 
## Estado de datos y entrenamiento

No se añadieron registros revisados a 2/data/ en esta entrega porque no existe una nueva revisión humana verificable que autorice su promoción. El comando queda listo para consumir tales registros cuando se incorporen con sus licencias y evidencias. El preparador carga el registro canónico DATA-30 y valida las etiquetas de variante contra las 97 tags aprobadas. El reporte incluye las 30 filas de idioma y las 97 filas de variante, incluso cuando el recuento de ejemplos train es cero; declara celdas observadas, ausentes y la cobertura medida por ejemplos. También cuenta los ejemplos por tarea, además de los registros excluidos por partición. Los recuentos no prueban calidad ni comprensión; sirven para identificar celdas sin datos supervisados. La creación del feed no equivale a entrenamiento; el entrenamiento y la mejora solo se declararán después de una ejecución reproducible y de una comparación independiente.
