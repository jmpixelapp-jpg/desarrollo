# DATA-30 — piloto de supervisión narrativa controlada

Este directorio introduce historias completas con preguntas y respuestas estructuradas para ejercitar contratos de evidencia narrativa: personajes, referencias, orden temporal, causalidad, integración de acontecimientos y abstención ante información ausente.

## Estado y límites

- Clase: fixtures sintéticos originales del proyecto, escritos para probar el contrato.
- Licencia declarada: CC0-1.0 para el contenido original de este piloto.
- Idiomas/variantes presentes: español (es-ES, es-MX) e inglés (en-GB, en-US).
- Particiones: train, calibration y test por historia completa; ninguna historia se reutiliza entre particiones.
- Calidad: controlada por construcción y validación de referencias; no es anotación humana gold.
- Entrenamiento: el piloto no se incorpora automáticamente al optimizador ni modifica el corpus principal.
- Evaluación: auditar el dataset comprueba su integridad, no mide la comprensión de un modelo.

## Esquema

Cada línea JSONL representa una historia e incluye storyId, language, variant, split, narrative, paragraphs, events, questions y provenance. Los eventos tienen orden secuencial, actor, acción y párrafos de evidencia. Las preguntas declaran tarea, respuesta o abstención, estado epistémico, párrafos probatorios y eventos requeridos.

answerability distingue supported, insufficient y contradicted. Una pregunta insufficient debe usar answer=null; una respuesta supported necesita evidencia localizable. Las etiquetas inferred no se convierten en hechos explícitos.

## Validación

Desde 2/:

    node scripts/audit-narrative-supervision.mjs
    node --test tests/audit-narrative-supervision.test.mjs

El informe declara humanGold=false, modelTrainingExecuted=false y modelComprehensionDemonstrated=false.

## Siguiente paso técnico

Ampliar el contrato a más idiomas y variantes con historias originales revisadas por idioma; incorporar un adaptador que convierta únicamente ejemplos aprobados a lotes de entrenamiento narrativo; y medir el modelo con historias independientes no vistas. Este piloto no cuenta como cobertura 30/97 ni como aprendizaje demostrado.
