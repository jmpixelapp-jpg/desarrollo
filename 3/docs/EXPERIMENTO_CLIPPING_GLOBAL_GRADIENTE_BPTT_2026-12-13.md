# COMPRENSIÓN-30 — clipping global de gradiente en BPTT

**Fecha:** 2026-12-13  
**Rama de desarrollo:** `main`  
**Estado:** cambio implementado; validación CI y entrenamiento comparativo pendientes.

## Problema observado

El RNN Elman entrena ocho cabezas con BPTT y ponderación inversa de clases. La ponderación por clase puede alcanzar una relación de hasta 50:1 y cada actualización acumula gradientes de la cabeza y de toda la secuencia recurrente. El entrenador no limitaba la norma conjunta, por lo que un ejemplo minoritario de alto peso podía producir una actualización desproporcionada y degradar la representación compartida entre tareas.

El baseline del 2026-12-11 mostró memoria F1=0 y causalidad F1=7,8 en etiquetas débiles; la evidencia no demuestra que la norma del gradiente sea la causa, pero sí justifica instrumentar y controlar la estabilidad del optimizador antes de nuevas ablaciones de pesos.

## Hipótesis

Un clipping L2 global por paso, aplicado conjuntamente a gradientes de las ocho cabezas, embeddings de entrada, matriz recurrente y bias, limitará actualizaciones extremas sin cambiar datos, etiquetas, particiones, muestreo ni arquitectura de inferencia. Esto puede reducir interferencia entre tareas y hacer más estable el aprendizaje de señales escasas.

No se presupone una mejora de comprensión: el resultado se decidirá con el mismo test y los mismos parámetros de entrenamiento.

## Cambio implementado

- Nuevo parámetro `gradientClipNorm`, por defecto 5 y validado en (0, 1000].
- Cálculo de una única norma L2 sobre todos los gradientes del ejemplo.
- Escalado conjunto por `min(1, clipNorm / norm)` antes de actualizar cualquier parámetro.
- Se retrasa la actualización de la cabeza hasta completar BPTT para mantener una sola instantánea de parámetros durante el cálculo del gradiente.
- Telemetría: clipping norm, pasos recortados, media y máximo de la norma previa al clipping.
- Versión de checkpoint RNN 0.6.0 para distinguir el procedimiento de entrenamiento.

## Archivos

- `3/src/narrative-neural-sequence-engine.ts`
- `3/tests/narrative-neural-sequence-engine.test.mjs`
- `3/scripts/train-narrative-neural-multitask.mjs`

## Diseño de validación

1. CI completo de Área 3.
2. Entrenamiento DATA-77 con el workflow existente, que conserva las particiones train/calibration/test, semilla 3012026, dos candidatos y selección solo mediante calibration.
3. Comparar los informes por tarea en el mismo test: precision, recall, F1, F2, falsos positivos, falsos negativos y lift frente a prevalencia.
4. Examinar las ocho tareas y los 30 idiomas/97 variantes presentes; no aceptar mejora agregada si oculta regresiones.
5. Comparar telemetría de norma y frecuencia de clipping entre candidatos. Si el clipping nunca se activa, la hipótesis queda sin soporte práctico.
6. No ajustar hiperparámetros usando test. Las métricas automáticas siguen siendo weak-label; no sustituyen gold humano.

## Datos y derechos

No se añaden, descargan ni procesan datos. Se conservan DATA-77 y sus particiones existentes. Los fixtures sintéticos solo verifican el mecanismo de clipping; no se cuentan como corpus ni evaluación de comprensión. No se accede a los 29 registros históricos en cuarentena.

## Decisión provisional

Cambio listo para CI y experimento reproducible. Conservar solo si el entrenamiento es estable y no presenta regresiones relevantes. Si el clipping no se activa o empeora el test, revertir o investigar el origen de los gradientes.
