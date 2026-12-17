# DATA-30 — piloto de supervisión narrativa controlada

Este directorio introduce historias completas con preguntas y respuestas estructuradas para ejercitar contratos de evidencia narrativa: personajes, referencias, orden temporal, causalidad, integración de acontecimientos y abstención ante información ausente.

## Estado y límites

- Clase: fixtures sintéticos originales del proyecto, escritos para probar el contrato.
- Licencia declarada: CC0-1.0 para el contenido original de este piloto.
- Idiomas/variantes presentes: español (es-ES, es-MX) e inglés (en-GB, en-US).
- Particiones: train, calibration y test por historia completa; ninguna historia se reutiliza entre particiones.
- Calidad: controlada por construcción y validación de referencias; no es anotación humana gold.
- Entrenamiento: las preguntas de la partición train se serializan como ejemplos autoregresivos y se incorporan al feed de entrenamiento de los dos optimizadores del motor DATA-30. No modifican el inventario del corpus original.
- Calibración y test: sus historias se excluyen del adaptador de entrenamiento. `evaluate-narrative-heldout.mjs` prepara preguntas de test por historia y puntúa coincidencia exacta, abstención, errores de answerability (respuestas no sustentadas y abstenciones falsas) y solapamiento de párrafos citados; exige predicciones completas, referencias de evidencia sin duplicados y rechaza solapamiento con IDs de entrenamiento. Es una métrica reproducible de referencia, no evaluación semántica gold ni demostración de comprensión general.
- Evidencia y memoria: el adaptador construye un índice determinista de eventos, actores y párrafos con hashes; adjunta sus referencias a cada ejemplo que llega a los optimizadores. `narrative-evidence-memory.mjs` recupera anotaciones explícitas, sin inventar causalidad ni resolver identidades no anotadas. Las pruebas comprueban orden, procedencia, referencias y abstención. El informe privado registra los ejemplos y las muestras realmente consumidas por cada optimizador, separados del corpus original y de las fuentes externas.

## Esquema

Cada línea JSONL representa una historia e incluye storyId, language, variant, split, narrative, paragraphs, events, questions y provenance. Los eventos tienen orden secuencial, actor, acción y párrafos de evidencia. Las preguntas declaran tarea, respuesta o abstención, estado epistémico, párrafos probatorios y eventos requeridos.

answerability distingue supported, insufficient y contradicted. Una pregunta insufficient debe usar answer=null. Una pregunta contradicted también queda sin respuesta, declara epistemicStatus=inferred y cita al menos dos párrafos; el adaptador genera un objetivo de abstención distinto del desconocimiento. La historia train contiene ahora dos anotaciones incompatibles sobre la ubicación de la llave durante el martes y la respuesta supervisada permanece sin resolver. Una respuesta supported necesita evidencia localizable. Las etiquetas inferred no se convierten en hechos explícitos.

## Validación

Desde 2/:

    node scripts/audit-narrative-supervision.mjs
    node --test tests/audit-narrative-supervision.test.mjs

Para evaluar predicciones sobre el conjunto held-out, prepara un JSON con objetos `id`, `answer` y `evidenceParagraphIds` y ejecuta:

    npm run evaluate:narrative-heldout -- --dataset data/narrative-supervision/pilot.jsonl --predictions /ruta/privada/predictions.json --split test --training-story-ids narrative-pilot-es-001

El comando puntúa coincidencia exacta normalizada, abstención, exactitud de answerability (métrica v2), respuestas no sustentadas, abstenciones falsas y abstenciones ante contradicciones anotadas y solapamiento de párrafos; rechaza citas duplicadas. No interpreta paráfrasis ni sustituye la revisión semántica independiente.

El auditor declara humanGold=false y no mide aprendizaje. La ejecución `npm run train:data30-neural-motor` incorpora únicamente las preguntas train; el informe privado debe demostrar consumo por ambos optimizadores. No equivale a comprensión demostrada.

## Siguiente paso técnico

Ampliar las historias y anotaciones a idiomas y variantes de baja cobertura; elevar el evaluador desde coincidencia exacta a evaluación semántica con adjudicación independiente, y añadir casos de causalidad, referencias, contradicciones y relaciones de largo alcance. La memoria actual es un índice de evidencia, no un motor de inferencia. Este piloto no cuenta como cobertura 30/97 ni como gold humano. Su inclusión en el entrenamiento se registra como supervisión auxiliar controlada, no como aumento del corpus original.
