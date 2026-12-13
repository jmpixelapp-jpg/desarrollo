# Experimento COMPRENSIÓN-30 — clase no contestable en recuperación

**Fecha:** 2026-12-13  
**Rama:** research/comprension30-unanswerable-retrieval-v2-20261213  
**Componente:** NarrativeMemoryRetrievalEngine  
**Versión objetivo:** 0.9.0  
**Estado:** experimental; validación de aprendizaje bloqueada por ausencia de datos humanos admisibles.

## Problema e hipótesis

La recuperación anterior exigía exactamente un candidato gold por consulta. Eso impide representar supervisadamente que ninguno de los hechos previos candidatos responde a una pregunta. La hipótesis de esta rama es añadir una clase nula entrenable y diferenciada de la abstención por baja confianza.

## Cambio de software

- Añade `answerable=false` para consultas sin candidato gold.
- Añade `noAnswerWeights` y la clase nula a logits, pérdida, entrenamiento, calibración, inferencia y gradientes.
- Propaga el campo por el adaptador recurrente.
- Expone métricas específicas de detección no contestable.
- Cambia la versión del artefacto a 0.9.0; artefactos 0.8.0 no son compatibles.

## Política de datos y validación

No se añadirán fixtures, ejemplos, etiquetas ni corpus sintéticos. Se retiraron de esta rama las dos pruebas nuevas que entrenaban/evaluaban la clase nula con datos construidos y la prueba del adaptador que generaba una narración artificial. Las pruebas preexistentes del archivo permanecen sin ampliación.

No se ha ejecutado una evaluación de aprendizaje válida de la nueva clase. La compilación/type-check puede verificar compatibilidad de tipos, pero no demuestra que el optimizador aprenda a detectar ausencia de evidencia. Los resultados sintéticos comunicados en una iteración anterior quedan expresamente descartados como evidencia y no deben usarse para justificar rendimiento.

## Criterio para desbloquear la validación

Se requieren ejemplos narrativos originales autorizados para entrenamiento y consultas humanas adjudicadas, con dos revisiones independientes y una adjudicación registrada. Deben incluir:
- preguntas contestables;
- hechos ausentes del contexto candidato;
- evidencia insuficiente o ambigua;
- contradicciones no resueltas.

Las particiones train/calibration/test deben estar separadas por obra canónica, sin traducciones o ediciones de una misma obra cruzando particiones. La evaluación debe informar precisión/recall de no-answer, cobertura, calibración y regresión de ranking en las ocho tareas, desglosadas por idioma y variante. No se relajarán las puertas de derechos, privacidad, procedencia ni adjudicación.

## Limitaciones

- La cabeza de recuperación cambia; el encoder recurrente no se modifica.
- No existe evidencia de mejora en comprensión humana ni de generalización multilingüe.
- El artefacto 0.8.0 no se puede cargar como 0.9.0.
- La clase nula solo puede aprender una frontera útil con supervisión representativa y válida.

## Decisión

Mantener la implementación como investigación no validada. No integrar ni presentar métricas de rendimiento hasta superar la validación humana descrita.
