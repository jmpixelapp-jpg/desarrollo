# DATA-203 — Métricas balanceadas para evaluación narrativa

**Estado:** implementado en Área 2; ejecución CI pendiente para este commit.
**Objetivo:** impedir que la exactitud global esconda incapacidad de reconocer clases narrativas minoritarias.

## Problema que corrige

La línea base neuronal DATA-77 mostró accuracy global alta junto con recall positivo de 0 % en memoria y 1,18 % en coherencia. Una métrica agregada puede parecer buena cuando el conjunto está dominado por respuestas de clase mayoritaria. Por eso, la evaluación narrativa ya no se limita a accuracy del tipo de objetivo.

## Métricas añadidas

Para cada grupo global, idioma, variante y tarea, el evaluador ahora informa:

- Matriz de confusión 4×4 para `answer`, `abstain`, `contradiction` y `continuation`.
- Soporte real (gold), número de predicciones, verdaderos positivos, precisión, recall y F1 por clase.
- Macro-F1 calculado sobre las clases con soporte gold en ese grupo.
- Balanced accuracy calculada como promedio del recall de las clases con soporte gold.
- Accuracy simple, conservada para facilitar la comparación, pero no presentada como métrica suficiente.

Las clases sin soporte gold se informan con soporte cero y precisión/recall/F1 nulos; no se inventan ejemplos para ellas. Las clases con soporte gold y ninguna predicción reciben recall cero y F1 cero cuando corresponde.

## Prueba de regresión

Se añadió una evaluación deliberadamente desbalanceada con diez preguntas: una respondible y nueve de información insuficiente. El modelo ficticio de prueba se abstiene en las diez.

El resultado esperado muestra:

- Accuracy simple del tipo de objetivo: **90 %**.
- Recall de la clase `answer`: **0 %**.
- Recall de la clase `abstain`: **100 %**.
- Balanced accuracy: **50 %**.
- Macro-F1 inferior a **50 %**.

Esto es un fixture unitario para comprobar el comportamiento matemático del evaluador; no se incorpora al corpus, no cuenta como dato lingüístico ni como evaluación de un modelo entrenado.

## Alcance y límites

Las métricas se calculan a partir de etiquetas declaradas `human-verified` y citas con offsets exactos. El validador verifica integridad y estructura, no la calidad semántica de la revisión humana. La coincidencia textual exacta no sustituye una adjudicación de equivalencia semántica. Las continuaciones necesitan evaluación de coherencia, consistencia de personajes, causalidad y continuidad temporal por revisores independientes.

No se ejecutó entrenamiento neuronal ni se produjo un checkpoint con esta mejora. El cambio mejora la capacidad de detectar fallos de aprendizaje cuando se conecte el consumidor del feed DATA-201; no afirma que el motor ya haya aprendido.
