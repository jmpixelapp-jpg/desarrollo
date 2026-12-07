# DATA-30 — Corrección de locale en evaluación free-running

Fecha: 2026-12-07  
Rama: `fix/data30-free-running-target-locale-20261207`

## Defecto observado

La nueva evaluación libre introducida por DATA-249 invocaba `tokenize(generated, targetLanguageTag)` y `tokenize(example.targetText, targetLanguageTag)`, pero esa variable no estaba declarada en el ámbito del bucle. El locale de destino validado sí existía como `targetTag`.

La ejecución de CI de la rama de evaluación detectó el defecto en la prueba held-out:
- Prueba: `evaluates all active objectives on held-out data without updating model parameters`.
- Error: `targetLanguageTag is not defined`.
- El fallo ocurría después del build; no constituye un resultado de entrenamiento.

## Corrección

Se reutiliza `targetTag`, derivado de `example.targetLanguageTag`, tanto para:
1. configurar el locale de destino del decodificador free-running;
2. tokenizar la generación;
3. tokenizar la referencia de evaluación.

Así se mantiene el mismo locale validado en la comparación y se evita depender de una variable inexistente.

## Validación

La prueba held-out ya existente cubre las nueve tareas activas, comprueba que las tareas secuenciales informen métricas free-running, excluye clasificación de esa métrica y verifica que la evaluación no modifique los parámetros del checkpoint.

**Estado al crear este documento:** corrección aplicada; CI posterior pendiente. No se declara PASS hasta observar una ejecución completada.
