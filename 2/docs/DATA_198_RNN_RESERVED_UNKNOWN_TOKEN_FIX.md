# DATA-198 — corrección del vocabulario reservado del RNN

**Área:** 2 — DATA-30 / motor neuronal propio  
**Estado:** corrección y regresión comprometidas en la rama apilada del PR #516; ejecución CI pendiente.

## Hallazgo

El entrenador BPE/RNN construía el vocabulario recurrente con `<bos>`, `<eos>` y después las piezas BPE. Sin embargo, `neural-recurrent-language-model.ts` valida obligatoriamente los tres primeros índices como `<bos>`, `<eos>` y `<unk>`. Por ello, el flujo de entrenamiento recurrente podía fallar en la validación del vocabulario antes de entrenar.

## Corrección

El entrenador ahora construye el vocabulario como `<bos>`, `<eos>`, `<unk>` y después las piezas BPE. El mapa de tokens ya asignaba los tokens desconocidos al ID 2, que ahora corresponde realmente a `<unk>`.

## Regresión añadida

Se añadió una prueba de integración del entrenador que crea registros Common Voice CC0 preparados de prueba, construye el plan por tag y ejecuta `trainNeuralModelsFromPreparedRecords`. Verifica:

- Los tres tokens reservados están en el orden exigido.
- Se crea un modelo recurrente.
- Se producen métricas de entrenamiento y holdout con tokens evaluados.
- El modelo declara que el ciclo de entrenamiento terminó.

Los registros de la prueba son fixtures sintéticos de test; no son corpus descargados ni resultados de entrenamiento con datos externos reales.

## Límites

La corrección permite que el recorrido de entrenamiento llegue al RNN si los datos preparados y sus atestaciones son válidos. No demuestra calidad lingüística, comprensión, razonamiento ni cobertura 30/97. El estado de ejecución queda pendiente de GitHub Actions.

## Próximos pasos

1. Ejecutar CI de la rama actual y revisar la prueba nueva.
2. Corregir cualquier fallo adicional del pipeline antes de una adquisición real.
3. Ejecutar adquisición Common Voice únicamente con `MDC_API_KEY` y términos aceptados, respetando el máximo de siete paquetes diarios.
4. Preparar datos en staging privado, verificar hashes y ejecutar el entrenador; conservar únicamente informes agregados en CI.
