# Entrenamiento multitarea del motor neuronal COMPRENSIÓN-30

## Alcance

El motor propio `unicode-ngram-mlp-multitask-v1` dispone de siete cabezas: personajes, acontecimientos, diálogos, referencias, temporalidad, causalidad y coherencia. La función `trainNarrativeNeuralEngineAcrossAllTasks` exige que las siete capacidades estén representadas en el mismo lote y ejecuta una única sesión de entrenamiento multitarea.

## Controles

- Un lote parcial se rechaza antes de entrenar.
- Los ejemplos `synthetic-test` se rechazan por defecto. La opción `allowSyntheticTestData=true` existe exclusivamente para pruebas automatizadas y no constituye autorización para entrenar o publicar un modelo de producto.
- Cada ejemplo sigue sujeto a validación de idioma, variante, licencia, procedencia, finalidad y partición implementada por el motor.
- La evaluación debe usar ejemplos `calibration` o `test` separados del entrenamiento y, para aceptación, gold independiente adjudicado.
- El resultado técnico no se marca como apto para producción ni como comprensión validada.

## Estado de ejecución

La suite automatizada verifica el contrato de entrenamiento simultáneo con fixtures sintéticos identificados como tales. Esto comprueba la ruta de código, no entrena un modelo de producto. El entrenamiento con datos reales queda pendiente de lotes de Área 2 admitidos para las operaciones concretas y de cobertura suficiente para las siete tareas. No se reutilizan los 29 archivos históricos en cuarentena.
