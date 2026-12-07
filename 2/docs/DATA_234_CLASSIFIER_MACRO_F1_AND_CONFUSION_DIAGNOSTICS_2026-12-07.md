# DATA-234 — Diagnósticos por clase en evaluación retenida del motor DATA-30

Fecha: 2026-12-07  
Rama: `work/data30-neural-engine-main-20261206`

## Cambio implementado

Se amplió `evaluateData30MultiTask` para las dos cabezas de clasificación:

- `language-recognition`
- `regional-variant`

La evaluación ahora registra una matriz de confusión con etiquetas explícitas y conteos `[real][predicha]`, además de macro-F1. El cálculo de macro-F1 da el mismo peso a cada clase observada por el clasificador, evitando que una clase mayoritaria oculte fallos en clases minoritarias.

Las etiquetas no observadas durante entrenamiento continúan contabilizándose en `unseenLabels` y no se convierten artificialmente en clases evaluables. La matriz solo contiene clases que realmente forman parte de la cabeza entrenada.

## Pruebas añadidas

El test de evaluación retenida verifica:

1. macro-F1 finito en ambas tareas clasificadoras;
2. correspondencia exacta entre etiquetas de la matriz y catálogo de clases del checkpoint;
3. dimensiones cuadradas de la matriz;
4. conservación del total de ejemplos puntuados;
5. ausencia de mutación del checkpoint durante la evaluación.

## Interpretación

Estas métricas permiten detectar confusiones entre idiomas base y variantes regionales que una exactitud agregada podría esconder. No demuestran competencia nativa, comprensión semántica ni generalización a etiquetas no vistas. Las otras siete tareas mantienen sus métricas token-level teacher-forced y requieren evaluaciones específicas adicionales.

## Evidencia y estado

- Cambio de motor: commit `e5ca1cb62898c40712a6af73c48c4085512e55a2`.
- Pruebas nuevas: commit `e5e734af6a5a920ffda4856addea6765c702933d`.
- Validación estricta ejecutada sobre el commit `e5e734af6a5a920ffda4856addea6765c702933d`: SUCCESS, TypeScript build correcto, syntax-check correcto, **1.342 tests PASS, 0 FAIL**. Run: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47760524842.
- El entrenamiento conjunto seguía pendiente sin trabajos asignados en la última consulta. No se declara entrenamiento ni checkpoint resultante.

## Próximos pasos

1. Confirmar que la nueva validación estricta pasa con las pruebas añadidas.
2. Inspeccionar la asignación de runner y los estados de las adquisiciones pendientes.
3. Ejecutar el entrenamiento conjunto cuando estén disponibles y auditadas todas las fuentes requeridas.
4. Añadir evaluación libre de generación y métricas expertas para morfología, sintaxis, semántica, contexto, comprensión y traducción.
5. Mantener separadas las cifras de cobertura de idioma base, tags regionales y calidad de tarea.
