# COMPRENSIÓN-30 — aislamiento de memoria recurrente por obra

**Fecha:** 2026-12-11  
**Área:** 3 — COMPRENSIÓN-30  
**Estado:** corrección implementada en rama experimental; type-check, suite y reentrenamiento aún pendientes.

## Hallazgo

El estado recurrente del RNN validaba versión del checkpoint, idioma y variante, pero no la identidad de la obra. El adaptador documental aceptaba `previousState` sin una clave estable de continuidad. Por tanto, un consumidor podía reutilizar accidentalmente el estado oculto de una narración en otra narración del mismo idioma y variante, mezclando recuerdos y entidades.

Esto no era una mejora de memoria: era un riesgo de contaminación interdocumental que podía producir atribuciones incorrectas y falsas continuidades.

## Corrección

- El estado de memoria admite `continuityId`, una clave estable de obra.
- Un estado solo puede avanzarse si el siguiente capítulo proporciona exactamente la misma clave.
- Un estado sin clave queda limitado a una inferencia documental aislada y no puede continuarse.
- El adaptador documental exige `continuityId` explícito cuando recibe `previousState`.
- El adaptador añade el `projectId` al ámbito de continuidad para impedir reutilización accidental entre proyectos.
- El ámbito no se infiere del idioma, variante ni `documentId`; el identificador debe representar la obra, no el capítulo.

## Regresiones añadidas

1. La misma obra puede continuar entre capítulos.
2. Una clave distinta es rechazada.
3. Un estado sin ámbito no puede convertirse posteriormente en memoria persistente.
4. La reutilización de estado entre proyectos es rechazada aunque la clave de obra coincida.
5. El adaptador rechaza `previousState` cuando falta `continuityId`.

## Alcance y límites

Esta corrección protege la identidad de la memoria durante inferencia; no modifica los pesos ni demuestra que el RNN haya aprendido recuerdos correctos. Tampoco mejora por sí sola recall, precisión o causalidad.

El baseline DATA-77 del 11 de diciembre sigue siendo el último entrenamiento medido: RNN v0.5.0, 3.686 ejemplos train, 1.496 calibration y 10.368 test. Sus resultados son weak-label y no gold. La ejecución del workflow externo asociada al PR anterior terminó CANCELLED antes de producir evidencia de entrenamiento; no se atribuye ningún resultado a ese intento.

## Evidencia CI (2026-12-11)

- Área 3 workflow #8601 (run 48835837227): TypeScript PASS y suite completa PASS, 3.066/3.066 pruebas; incluye los dos tests nuevos de ámbito de memoria y las regresiones actualizadas.
- DATA-77 baseline workflow #2442 (run 48835837048): suite completa PASS; entrenamiento neuronal en curso. Aún no se ha publicado checkpoint ni informe de métricas.
- Workflow externo #624 (run 48835837224): build/test de Áreas 2 y 3 en curso; el gate de derechos, adquisición y entrenamiento train-only aún no se han ejecutado.
- La primera ejecución sobre el commit anterior falló en tres pruebas que aún continuaban estados sin ámbito; se actualizaron los fixtures para pasar continuidad explícita. La reejecución actual ya pasó la suite completa.

## Aceptación pendiente

- CI de Área 3 debe aprobar type-check, build y suite completa.
- La evaluación debe confirmar que los estados de una misma obra continúan y los estados de otras obras/proyectos se rechazan.
- El siguiente entrenamiento comparativo debe incluir ejemplos train-only con continuidad entre capítulos, conservar calibration/test por obra y medir las ocho tareas sobre exactamente el mismo holdout.
- Mantener `goldEvaluation=false` y `productionEligible=false` mientras la supervisión siga siendo débil.

**No se declara mejora neuronal ni mejora de comprensión hasta completar entrenamiento y evaluación independiente comparable.**
