# DATA-30 — Plan de activación de las nueve tareas
Fecha: 2026-12-06
Rama: `work/data30-neural-engine-main-20261206`

## Objetivo
Entrenar las nueve tareas declaradas por `TASKS` en el mismo motor de parámetros compartidos. El entrenamiento completo solo se habilita cuando cada tarea tenga ejemplos válidos, supervisión verificable, particiones sin fuga y procedencia/licencia comprobadas.

## Estado operativo observado
- Workflow DATA-30: run `47638027343`.
- Job: `146045642965`.
- Las 1.324 pruebas del proyecto finalizaron correctamente.
- El paso combinado de preparación y entrenamiento está `in_progress`.
- El paso aún no permite separar desde el estado de GitHub si el preparador terminó y los pesos ya se están actualizando; se requiere el log o la finalización del paso.
- El corpus propio actual produce siete objetivos proxy. No constituye gold ni demuestra competencia.
- Semántica y traducción siguen excluidas del conjunto actual.

## Matriz de tareas

| Tarea | Fuente/supervisión requerida | Estado |
|---|---|---|
| Reconocimiento de idioma | Etiqueta de idioma verificada, balance por fuente | Proxy disponible; requiere evaluación independiente |
| Morfología | Análisis morfológico anotado (lemas, rasgos, segmentos) | Solo reconstrucción de palabra en corpus proxy; insuficiente |
| Sintaxis | Árboles/dependencias y etiquetas sintácticas verificadas | Solo reordenamiento de tokens proxy; insuficiente |
| Semántica | Relaciones semánticas, sentidos, roles o pares de paráfrasis revisados | Bloqueada |
| Contexto | Ejemplos de contexto/discurso con objetivo verificable | Predicción de oración adyacente proxy; insuficiente |
| Comprensión | Pregunta-respuesta con evidencia textual y respuesta revisada | Cloze proxy; insuficiente |
| Generación | Continuaciones con procedencia y partición por documento | Continuación proxy disponible |
| Traducción | Pares paralelos alineados, revisión/calidad y licencia compatible | Bloqueada |
| Variante regional | Etiqueta exacta con evidencia de variante, fuente equilibrada | Etiqueta metadata proxy; requiere attestación |

## Fuentes públicas a evaluar (no asumir licencia global)
1. **Tatoeba** — https://tatoeba.org/en/downloads  
   La página oficial indica que el conjunto general se publica bajo CC BY 2.0 FR y que solo una parte está disponible bajo CC0 1.0. Para el pipeline CC0 deben descargarse exclusivamente los ficheros CC0 y sus enlaces de traducción; no mezclar el corpus general sin cumplir atribución/licencia. La cobertura de idiomas y pares es desigual y debe medirse antes de habilitar traducción.
2. **Open Multilingual Wordnet (OMW)** — https://omwn.org/  
   Agrega wordnets de múltiples idiomas y declara que sus componentes pueden usarse, modificarse y compartirse; aun así, registrar la licencia y atribución de cada wordnet original. Evaluar sus synsets/glosas/relaciones como candidatos de supervisión semántica, no convertir automáticamente cada enlace en gold sin validación.
3. **Universal Dependencies (UD)** — https://universaldependencies.org/  
   Proporciona treebanks con anotaciones morfológicas y sintácticas para numerosas lenguas. Revisar el README/licencia de cada treebank y la licencia del texto subyacente antes de incorporar cualquier archivo; la licencia no es uniforme por el mero hecho de pertenecer a UD.

## Puertas de calidad obligatorias
- No atribuir licencia CC0 a todo Tatoeba: filtrar por el fichero CC0 y conservar evidencia.
- Mantener por registro: URL, identificador de fuente/documento, hash SHA-256, licencia exacta, evidencia de derechos, idioma/tag, tarea, tipo de supervisión, procedencia de anotación y split.
- Separar train/validation/test por documento y, cuando proceda, por fuente/autor para evitar fuga.
- No derivar traducciones mediante traducción automática y etiquetarlas como gold.
- No usar etiquetas de wordnet como comprensión o razonamiento general sin revisión.
- No rebajar la puerta de lanzamiento de nueve tareas para forzar una ejecución.
- Medir cobertura real por idioma y variante; no duplicar etiquetas de idioma base para fingir cobertura regional.
- Reportar métricas por tarea e idioma, además de baselines y evaluación humana cuando corresponda.

## Secuencia de ejecución
1. Dejar terminar y auditar el run de siete proxies ya iniciado; no interrumpirlo.
2. Adquirir en un workspace privado los subconjuntos autorizados de Tatoeba CC0, OMW y UD, conservando manifiestos de origen/licencia.
3. Normalizar y alinear los ejemplos; construir tareas semánticas y de traducción solo donde haya supervisión comprobable.
4. Ejecutar auditoría de nueve tareas. El auditor actual exige cobertura de los 97 tags de origen y destino por tarea; si una fuente no alcanza esa cobertura, registrar el hueco y continuar adquisición, no inventar ejemplos.
5. Añadir validación/test independientes y pruebas de fuga antes de abrir la puerta de entrenamiento.
6. Lanzar un único entrenamiento multitarea de nueve objetivos sobre parámetros compartidos y verificar checkpoint, métricas por tarea y cobertura.
7. Mantener los artefactos privados; publicar únicamente métricas agregadas y trazabilidad no sensible.

## Definición de éxito
El motor solo se declarará en entrenamiento conjunto de las nueve habilidades cuando el manifiesto de entrenamiento contenga ejemplos válidos para las nueve, la auditoría de procedencia/supervisión/cobertura pase y el proceso de entrenamiento registre actualizaciones de pesos para cada tarea. Un checkpoint o una pérdida descendente no demuestra por sí solo comprensión, semántica o traducción competentes.
