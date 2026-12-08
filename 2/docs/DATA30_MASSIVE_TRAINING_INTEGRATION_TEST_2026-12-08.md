# DATA-30 — prueba integral del entrenador MASSIVE 1.1

**Fecha:** 2026-12-08  
**Área:** exclusivamente `2/`  
**Rama de trabajo:** `feature/data30-massive-training-integration-test-20261208`  
**PR:** https://github.com/jmpixelapp-jpg/desarrollo/pull/548

## Cambio implementado

Se amplió `tests/train-massive-intent-neural-head.test.mjs` con una prueba de integración que ejecuta `trainMassiveIntentHead` de extremo a extremo usando un fixture temporal y aislado:

- 29 locales exactos del catálogo MASSIVE.
- Dos clases de intención por locale.
- Particiones independientes `train`, `validation` y `test`.
- Un ciclo de entrenamiento determinista con semilla fija.
- Verificación de los artefactos de modelo e informe, conteos por partición, cobertura de 29 locales y ausencia de utterances dentro del modelo serializado.
- Limpieza recursiva del directorio temporal incluso si la prueba falla.

El fixture es sintético y existe únicamente para probar el software. No se contabiliza como corpus externo, escritura humana, gold ni entrenamiento real.

## Separación de datos y evaluación

La prueba verifica que el entrenador recibe ejemplos de las tres particiones y reporta sus métricas por separado; el código del entrenador selecciona checkpoints y calibra únicamente con validation, y deja test fuera de la optimización. El informe debe conservar `testSetUsedForOptimization: false`.

## Evidencia operativa previa

La ejecución pública MASSIVE #47988652508 terminó SUCCESS y verificó la adquisición/preparación de 479.109 registros, 29 locales y 28 idiomas base (CC BY 4.0). La inspección de sus pasos muestra que esa ejecución concreta terminó después de adquirir y verificar staging: no incluyó el paso de entrenamiento. Por ello no se reutiliza esa ejecución como evidencia de entrenamiento neuronal.

El workflow actual de DATA-30 contiene los pasos explícitos de prueba del entrenador y entrenamiento con el split train, con validación y test separados. La PR #548 se abrió para activar esa ruta mediante CI y añadir una prueba de regresión integral. **La prueba y el nuevo entrenamiento real quedan pendientes del resultado CI de esta PR**; no se declaran exitosos antes de observarlo.

## Próximos pasos

1. Obtener resultado de CI para PR #548 y corregir cualquier fallo real.
2. Confirmar que el workflow descarga MASSIVE y ejecuta el entrenamiento auxiliar en la misma ejecución.
3. Registrar métricas reales de validation/test y compararlas con el baseline mayoritario; no aceptar el modelo solo porque finalice el entrenamiento.
4. Continuar la adquisición de fuentes independientes para los dos idiomas base aún no cubiertos por MASSIVE (checo y ucraniano), además de ampliar variantes únicamente con evidencia exacta.
5. Mantener MASSIVE como supervisión auxiliar de intención/escenario/slots; no convertir esas etiquetas en supervisión de las ocho tareas narrativas.
