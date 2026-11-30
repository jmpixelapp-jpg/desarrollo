# Auditoría de enlaces entre afirmaciones narrativas

**Versión:** 0.2.0  
**Estado:** auditor de integridad referencial implementado; no es un evaluador semántico de trama.

## Propósito

Comprobar los enlaces explícitos entre identidades narrativas proporcionadas por la fuente. Complementa `analyzeNarrativeAssertionRecurrence`: el primer módulo agrupa recurrencias de una identidad; este segundo organiza las relaciones entre identidades distintas.

## Resultado

- `resolvedInInput`: ambos extremos del enlace aparecen como identidades respaldadas dentro del conjunto recibido.
- `targetsOutsideInput`: el destino no aparece en este conjunto. Puede estar en otro documento, capítulo, revisión o fuera del alcance de la consulta; no se etiqueta como elemento inexistente ni abandonado.
- `indexedAssertionIds`: identidades respaldadas que sí aparecen en la entrada.
- `excludedAmbiguousReferences`: cantidad de referencias ambiguas excluidas.

Cada arista conserva identidad de origen, tipo de afirmación, destino, etiqueta relacional y evidencia literal exacta.

## Reglas de integridad

- Evidencia exacta del mismo proyecto, documento y revisión.
- Máximo 10.000 referencias.
- Se excluyen nodos ambiguos y sus enlaces, pero los identificadores opcionales de destino se validan antes de excluirlos; los datos estructuralmente inválidos no se ocultan por marcar la referencia como ambigua.
- Se rechazan enlaces autorreferenciales y aristas duplicadas con la misma evidencia.
- Orden determinista y resultado inmutable.

## Lo que no concluye

Un destino fuera de la entrada no equivale a un cabo suelto. Una relación `contradiction` no demuestra inconsistencia: puede representar cambio temporal, perspectiva, revelación o contradicción real. Una relación `resolution` tampoco prueba que un arco se haya cerrado satisfactoriamente. La interpretación editorial necesita cronología, contexto, alcance del proyecto y revisión de evidencias.

## Integración

La interfaz pública actual de Carpeta 2 no entrega todavía un catálogo de afirmaciones con identidad estable y enlaces semánticos. El auditor queda preparado para recibir ese contrato cuando exista; no se anuncia como capability del adaptador ni como integración de extremo a extremo.
