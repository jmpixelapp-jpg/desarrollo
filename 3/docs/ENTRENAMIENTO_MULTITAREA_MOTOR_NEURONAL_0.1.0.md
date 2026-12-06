# Entrenamiento multitarea del motor neuronal COMPRENSIÓN-30

## Alcance

El motor propio `unicode-ngram-mlp-multitask-v1` dispone de ocho cabezas: personajes, memoria narrativa, acontecimientos, diálogos, referencias, temporalidad, causalidad y coherencia. La función `trainNarrativeNeuralEngineAcrossAllTasks` exige que las ocho capacidades estén representadas en el mismo lote y ejecuta una única sesión de entrenamiento multitarea.

## Controles

- Un lote parcial se rechaza antes de entrenar.
- Los ejemplos `synthetic-test` se rechazan por defecto. La opción `allowSyntheticTestData=true` existe exclusivamente para pruebas automatizadas y no constituye autorización para entrenar o publicar un modelo de producto.
- Cada ejemplo sigue sujeto a validación de idioma, variante, licencia, procedencia, finalidad y partición implementada por el motor.
- La evaluación debe usar ejemplos `calibration` o `test` separados del entrenamiento y, para aceptación, gold independiente adjudicado.
- El resultado técnico no se marca como apto para producción ni como comprensión validada.

## Ejecución conjunta completada — 2026-12-06

GitHub Actions run `47646956813` terminó con `success`: compilación TypeScript, entrenamiento y evaluación, y publicación del artefacto. Se entrenaron las ocho cabezas en una sola sesión con 1.940 escritos originales de proyecto DATA-77: 5.152 ejemplos train y 10.368 ejemplos holdout. La pérdida final fue 0.2801797 y la concordancia agregada con etiquetas automáticas fue 0.92197145. Cada tarea tuvo 1.296 ejemplos holdout: character 92.28%, memory 97.45%, event 95.76%, dialogue 86.42%, reference 85.96%, temporal 87.58%, causal 98.07% y coherence 94.06%.

Estas métricas miden concordancia con weak labels generadas por reglas léxicas/estructurales; no son exactitud gold ni prueba de comprensión humana. El reporte conserva `humanAuthored: false`, `goldEvaluation: false` y `productionEligible: false`. El checkpoint y el reporte están en el artefacto de GitHub Actions (no versionado en el repositorio) `15986875908` (run `47646956813`). No se reutilizan los 29 archivos históricos en cuarentena.
