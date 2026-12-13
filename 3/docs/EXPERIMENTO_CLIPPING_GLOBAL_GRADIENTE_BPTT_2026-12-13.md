# COMPRENSIÓN-30 — clipping global de gradiente en BPTT

**Fecha:** 2026-12-13  
**Rama de desarrollo:** `main`  
**Estado:** ablación controlada completada; clip=1 rechazado por regresión y control=1000 conservado como comportamiento predeterminado.

## Problema observado

El RNN Elman entrena ocho cabezas con BPTT y ponderación inversa de clases. La ponderación por clase puede alcanzar una relación de hasta 50:1 y cada actualización acumula gradientes de la cabeza y de toda la secuencia recurrente. El entrenador no limitaba la norma conjunta, por lo que un ejemplo minoritario de alto peso podía producir una actualización desproporcionada y degradar la representación compartida entre tareas.

El baseline del 2026-12-11 mostró memoria F1=0 y causalidad F1=7,8 en etiquetas débiles; la evidencia no demuestra que la norma del gradiente sea la causa, pero sí justifica instrumentar y controlar la estabilidad del optimizador antes de nuevas ablaciones de pesos.

## Hipótesis

Un clipping L2 global por paso, aplicado conjuntamente a gradientes de las ocho cabezas, embeddings de entrada, matriz recurrente y bias, limitará actualizaciones extremas sin cambiar datos, etiquetas, particiones, muestreo ni arquitectura de inferencia. Esto puede reducir interferencia entre tareas y hacer más estable el aprendizaje de señales escasas.

No se presupone una mejora de comprensión: el resultado se decidirá con el mismo test y los mismos parámetros de entrenamiento.

## Cambio implementado

- Nuevo parámetro `gradientClipNorm`, validado en (0, 1000]; el valor predeterminado vuelve a 1000 para conservar el comportamiento sin recorte observado en el baseline.
- Cálculo de una única norma L2 sobre todos los gradientes del ejemplo.
- Escalado conjunto por `min(1, clipNorm / norm)` antes de actualizar cualquier parámetro.
- Se retrasa la actualización de la cabeza hasta completar BPTT para mantener una sola instantánea de parámetros durante el cálculo del gradiente.
- Telemetría: clipping norm, pasos recortados, media y máximo de la norma previa al clipping.
- Informe reproducible con factor experimental, valores 1/1000, semilla, particiones, split de selección y confirmación de que test no interviene en la selección.
- Versión de checkpoint RNN 0.6.0 para distinguir el procedimiento de entrenamiento.
- La primera ejecución con clip 5 completó build, suite y entrenamiento DATA-77, pero no fue una ablación controlada: el perfil elegido aplicó exponentes de clase distintos a cuatro tareas y la memoria siguió sin recuperar positivos. No se atribuye ese resultado al clipping.
- La ablación comparó clip 1 frente a control 1000 con semilla, pesos de clase, datos, particiones, tamaño, learning rate y épocas idénticos. Calibration eligió el control 1000; ambos se evaluaron una vez en el mismo test, sin seleccionar por test.

## Archivos

- `3/src/narrative-neural-sequence-engine.ts`
- `3/tests/narrative-neural-sequence-engine.test.mjs`
- `3/scripts/train-narrative-neural-multitask.mjs`

## Diseño de validación

1. CI completo de Área 3.
2. Entrenamiento DATA-77 con las mismas particiones train/calibration/test, semilla 3012026, 2 épocas por candidato, tokenSize 24, hiddenSize 16, learningRate 0,025 y classLossWeightExponent 0,5.
3. Comparación controlada: global L2 clip=1 frente a control clip=1000; el resto de parámetros y datos son idénticos.
4. Calibration selecciona el candidato; cada candidato se evalúa una vez en el mismo test y se informa precision, recall, F1, F2 y lift por las ocho tareas y por combinación exacta tarea/idioma/variante.
5. Examinar idiomas y variantes disponibles; no aceptar mejora agregada si oculta regresiones.
6. Test no participa en selección ni ajuste. Esta ejecución es una ablación weak-label; no sustituye gold humano.

## Datos y derechos

No se añaden, descargan ni procesan datos. Se conservan DATA-77 y sus particiones existentes. Los fixtures sintéticos solo verifican el mecanismo de clipping; no se cuentan como corpus ni evaluación de comprensión. No se accede a los 29 registros históricos en cuarentena.

## Resultado y decisión

Workflow #2814 completó 3.065 pruebas, entrenamiento, evaluación, auditoría de procedencia y limpieza privada. DATA-77: 3.686 train, 1.496 calibration, 10.368 test, sin datos externos.

| Tarea | F1 positivo clip=1 | F1 positivo control=1000 |
|---|---:|---:|
| Personajes | 0,1091 | 0,1538 |
| Memoria | 0,0364 | 0,0000 |
| Acontecimientos | 0,0541 | 0,1818 |
| Diálogo | 0,2134 | 0,2013 |
| Referencias | 0,4288 | 0,5181 |
| Temporalidad | 0,1262 | 0,2518 |
| Causalidad | 0,0476 | 0,0782 |
| Coherencia | 0,0000 | 0,2027 |
| **Macro** | **0,1269** | **0,1985** |

Clip=1 recortó 1.038/7.372 pasos; control=1000 recortó 0. La norma máxima fue 38,58 y 20,39 respectivamente. El macro-F1 cayó 7,15 puntos con clip=1 y seis de ocho tareas empeoraron. Memoria mejoró apenas a F1=0,0364, sin recuperar una capacidad útil. Calibration seleccionó control=1000.

**Decisión:** rechazar clip=1 como configuración predeterminada. Mantener el mecanismo opcional y su telemetría para nuevas pruebas, pero restaurar 1000 como valor predeterminado, equivalente a no clipping para las normas observadas. No promover el checkpoint ni declarar mejora neuronal. Todas las métricas son weak-label, no gold humano.

El reporte cubrió 776 celdas tarea/idioma/variante y 97 pares idioma/variante. La ausencia de gold humano sigue siendo una limitación.
En esas 776 celdas, clip=1 obtuvo F1 positivo mayor en 69, menor en 175 e igual en 532; en los 97 pares idioma/variante, la exactitud fue mayor en 70, menor en 24 e igual en 3. La regresión no fue uniforme, por lo que se conservan los desgloses en el artefacto agregado.
