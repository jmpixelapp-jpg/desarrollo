# Experimento de amplitud de compuerta de retención — 2026-12-14

## Motivo
El entrenamiento v0.16.2 sí propagó BPTT entre spans (18.970 token-steps por época), pero la compuerta observada permaneció demasiado cerca del prior 0,8: media 0,79891, mínimo 0,78179 y máximo 0,81370. La distribución se concentró en los bins 0,7–0,8 y 0,8–0,9. Esto demuestra variación numérica, pero no selectividad suficientemente amplia para afirmar que la compuerta aprendió a decidir retención de manera útil.

## Variable aislada
v0.16.3 conserva el prior 0,8, la arquitectura stateful, el BPTT de 192 tokens, la semilla, los ejemplos, las particiones por obra, el tamaño de modelo, la tasa de aprendizaje y el presupuesto. Solo aumenta cuatro veces la escala inicial de las proyecciones de compuerta:
- Proyección token: 0,04 → 0,16.
- Proyección estado previo: 0,0125 → 0,05.
- Se usa una corriente pseudoaleatoria determinista independiente para no alterar la inicialización del encoder ni de las cabezas.
- Se incrementa la versión del artefacto a 0.16.3 y el identificador de arquitectura a v17.

## Criterios de evaluación
1. Confirmar en CI que build, pruebas y entrenamiento externo completo pasan.
2. Comparar en el mismo split por obra la distribución de la compuerta por tarea y variante, sus extremos y dispersión.
3. Comparar ROC-AUC y average precision por tarea únicamente en soportes positivos/negativos comparables; informar tamaños y no ocultar tareas no evaluables.
4. Comparar recall, precisión, F1 y balanced accuracy sin ajustar nada con test.
5. Rechazar si la compuerta se vuelve extrema, inestable o no mejora de forma consistente el ranking/retención.
6. Mantener goldEvaluation=false y productionEligible=false mientras solo existan etiquetas débiles.

## Límites
El cambio es un experimento de inicialización, no evidencia de comprensión. Las etiquetas externas son weak labels. No se promueve checkpoint por una sola ejecución ni se declara generalización a 97 variantes. El corpus y los checkpoints permanecen privados; los artefactos públicos solo contienen métricas agregadas y metadatos permitidos.
