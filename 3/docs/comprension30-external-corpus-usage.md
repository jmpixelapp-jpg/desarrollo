# COMPRENSIÓN-30: uso de corpus externos

## Separación obligatoria de objetivos

Los textos externos admitidos por Área 2 pueden alimentar el objetivo lingüístico autoregresivo (predicción de caracteres/tokens) cuando la obra concreta tenga derechos de entrenamiento verificados y el paquete supere DATA-148. Esto no convierte automáticamente el texto en supervisión semántica.

Las etiquetas narrativas externas actuales son heurísticas léxicas débiles. Por defecto, el entrenamiento de las ocho cabezas semánticas **las excluye** mediante `capExternalNarrativeWeakExamplesToProjectSupport`. La política predeterminada se informa como `external-weak-labels-excluded-from-semantic-classifier-v1`; el informe conserva los recuentos de ejemplos admitidos y excluidos. Los splits externos de evaluación/calibración, si existieran, se preservan, nunca se incorporan al entrenamiento.

El parámetro `allowWeakLabels: true` solo existe para experimentos diagnósticos controlados y no debe activarse en entrenamientos de referencia ni en publicaciones de calidad. Un límite cuantitativo no transforma una etiqueta heurística en gold.

## Fuentes y derechos

- La admisión se decide por obra y por versión exacta, no por el nombre general de una colección.
- Se verifican titular, licencia, derechos de texto e imagen por separado, privacidad, atribución, procedencia, hash y permiso explícito de entrenamiento.
- El manifiesto y el paquete de adquisición permanecen en staging privado; no se publican textos ni checkpoints privados.
- Los recursos externos consultados como referencia técnica no se importan como corpus.

## Qué significa el resultado

El entrenamiento lingüístico externo mide modelado de secuencias; las ocho tareas narrativas requieren evaluación semántica independiente. Las etiquetas débiles de Área 2 no cuentan como anotación humana, no habilitan `goldEvaluation` y no habilitan producción. La evidencia de comprensión exige historias completas anotadas por humanos, separación por obra y métricas por clase/tarea en test independiente.
