# DATA-30 — piloto de supervisión narrativa controlada

Este directorio introduce historias completas con preguntas y respuestas estructuradas para ejercitar contratos de evidencia narrativa: personajes, referencias, orden temporal, causalidad, integración de acontecimientos y abstención ante información ausente.

## Estado y límites

- Clase: fixtures sintéticos originales del proyecto, escritos para probar el contrato.
- Licencia declarada: CC0-1.0 para el contenido original de este piloto.
- Idiomas/variantes presentes: español (es-ES, es-MX) e inglés (en-GB, en-US).
- Particiones: train, calibration y test por historia completa; ninguna historia se reutiliza entre particiones.
- Calidad: controlada por construcción y validación de referencias; no es anotación humana gold.
- Entrenamiento: las preguntas de la partición train se serializan como ejemplos autoregresivos y se incorporan al feed de entrenamiento de los dos optimizadores del motor DATA-30. No modifican el inventario del corpus original.
- Calibración y test: sus historias se excluyen del adaptador de entrenamiento. El piloto todavía no constituye un benchmark gold humano ni una evaluación de comprensión narrativa.
- Evidencia: el adaptador valida IDs únicos de historias, párrafos, eventos y preguntas; cronología contigua; evidencia de párrafos por evento; y referencias internas por pregunta antes de emitir ejemplos. Cada ejemplo conserva un hash de la historia de origen. El informe privado registra los ejemplos y las muestras realmente consumidas por cada optimizador, separados del corpus original y de las fuentes externas.

## Esquema

Cada línea JSONL representa una historia e incluye storyId, language, variant, split, narrative, paragraphs, events, questions y provenance. Los eventos tienen orden secuencial, actor, acción y párrafos de evidencia. Las preguntas declaran tarea, respuesta o abstención, estado epistémico, párrafos probatorios y eventos requeridos.

answerability distingue supported, insufficient y contradicted. Una pregunta insufficient debe usar answer=null; una respuesta supported necesita evidencia localizable. Las etiquetas inferred no se convierten en hechos explícitos.

## Validación

Desde 2/:

    node scripts/audit-narrative-supervision.mjs
    node --test tests/audit-narrative-supervision.test.mjs

El auditor declara humanGold=false y no mide aprendizaje. La ejecución `npm run train:data30-neural-motor` incorpora únicamente las preguntas train; el informe privado debe demostrar consumo por ambos optimizadores. No equivale a comprensión demostrada.

## Siguiente paso técnico

Ampliar el contrato a más idiomas y variantes con historias originales revisadas por idioma; añadir memoria narrativa de personajes y acontecimientos; y crear un evaluador de preguntas con evidencia sobre historias independientes no vistas. Este piloto no cuenta como cobertura 30/97 ni como gold humano. Su inclusión en el entrenamiento se registra como supervisión auxiliar controlada, no como aumento del corpus original.
