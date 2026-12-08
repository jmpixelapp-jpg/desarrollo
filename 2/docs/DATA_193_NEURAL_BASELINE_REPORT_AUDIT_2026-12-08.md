# DATA-193 — auditor reproducible del informe baseline neuronal

**Fecha:** 2026-12-08  
**Área:** 2 — DATA-30  
**Estado:** código y prueba añadidos a `main`; validación CI pendiente de completar.

## Objetivo

Evitar que los informes agregados del entrenamiento RNN se interpreten como prueba de comprensión o como autorización de producción cuando solo miden acuerdo con etiquetas débiles. El auditor valida estructura, métricas, cobertura declarada, procedencia de etiquetas y salvaguardas de evaluación.

## Cambios incorporados

- `scripts/audit-neural-baseline-report.mjs`: validador determinista del informe `reports/comprension30-rnn-multitask-baseline-2026-12-08.json`.
- `tests/audit-neural-baseline-report.test.mjs`: pruebas de conciliación 30/97, ocho tareas, positivos débiles y rechazo de métricas/campos inválidos.
- `package.json`: comando `npm run audit:neural-baseline`.

El test se descubre automáticamente porque `scripts/run-project-tests.mjs` recoge los archivos `*.test.mjs` de `tests/` que no estén en su lista de retirados.

## Reglas que ahora se comprueban

1. Identidad, versión y arquitectura esperada del informe.
2. Conteos positivos y particiones no vacías.
3. Métricas finitas dentro de [0, 1].
4. Presencia de las ocho cabezas y conteos positivos weak-label válidos.
5. Cobertura declarada de 30 idiomas y 97 variantes en train, calibración y evaluación.
6. Separación por documento, evaluación única del test y ausencia de publicación del checkpoint.
7. Rechazo explícito de cualquier informe que convierta weak labels en gold humano o declare elegibilidad de producción.

El resultado del auditor puede ser válido como informe, pero eso no cambia `goldEvaluation=false` ni `productionEligible=false`. Los avisos de baja cantidad de positivos señalan trabajo de datos pendiente; no generan etiquetas nuevas.

## Evidencia del baseline que motivó el control

El informe DATA-192 registra macro-F1 0,4682 y balanced accuracy 0,5004. Solo hay 16 positivos weak-label para memory y 5 para causal. La cobertura de 30/97 representa presencia de ejemplos, no dominio lingüístico demostrado.

## Validación y límites

- Se añadieron cinco pruebas automatizadas para el auditor.
- La ejecución local no se declara: la modificación se realizó mediante GitHub y la validación de integración debe completarse en Actions.
- Los workflows disparados por commits intermedios fueron cancelados al llegar commits posteriores; el workflow de integración de la cabeza actual debe confirmar el resultado.
- Este cambio audita evidencia; no modifica pesos, no vuelve a entrenar y no mejora por sí mismo la capacidad del modelo.

## Próximo paso

Usar el diagnóstico por tarea para priorizar adquisición/anotación derivada con evidencia rastreable, especialmente memory y causal. Mantener anotaciones asistidas por IA separadas de etiquetas humanas y de gold; volver a entrenar únicamente con particiones por obra y evaluar con métricas por tarea e idioma-variante.
