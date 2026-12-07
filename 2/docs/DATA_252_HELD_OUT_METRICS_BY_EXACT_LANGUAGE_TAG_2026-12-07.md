# DATA-30 — Métricas held-out por etiqueta lingüística exacta

Fecha: 2026-12-07  
Commit de implementación: `8fb3ef372f17290393626231293a5c55c0b4d857`  
Commit de pruebas: `57149dd3f064f36d2734d768f7a5c1728195e08a`

## Cambio

La evaluación del motor ahora conserva los agregados globales por tarea y añade `metricsBySourceLanguageTag`, agrupando las métricas por etiqueta BCP-47 exacta de origen. Por cada tag y tarea informa:
- número de ejemplos;
- unidades puntuadas;
- pérdida media y accuracy teacher-forced;
- exact match teacher-forced;
- ejemplos y exact match de generación libre cuando corresponde;
- etiquetas de clasificación no observadas.

La evaluación no alimenta el texto de referencia al decodificador libre y no modifica los parámetros del checkpoint.

## Prueba añadida

La prueba held-out verifica por separado:
- `es` y `en` para tareas de idioma base;
- `es-MX` y `en-GB` para la tarea regional;
- ausencia de métricas de generación libre en clasificación.

## Interpretación

Este cambio evita que un agregado multilingüe oculte fallos en una etiqueta regional concreta. No crea cobertura que no exista: un tag ausente en los datos de test no aparece mágicamente en el informe. Los resultados por tag siguen requiriendo muestras suficientes, particiones independientes y anotaciones gold. Las métricas de exact match no miden equivalencia semántica.

## Validación

Cambio y pruebas registrados. La ejecución de CI disparada por estos commits debe completar antes de declarar el nuevo test aprobado.

## Incidencia de CI y corrección

La primera ejecución transversal detectó que el agregado por etiqueta leía `sourceLanguageTag`, mientras que el contrato real de los ejemplos de entrenamiento usa `languageTag`. La prueba held-out reprodujo el problema (acceso a una etiqueta inexistente). Se corrigió el lector para usar `example.languageTag` en el commit `3b5e2ed`. La ejecución nueva de CI está en curso; la corrección no se considera aprobada hasta que termine.
