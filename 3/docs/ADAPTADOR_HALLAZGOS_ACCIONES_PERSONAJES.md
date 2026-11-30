# Adaptador de hallazgos: acciones y motivaciones de personajes

**Versión:** 0.1.0  
**Módulo:** `src/character-action-finding-adapter.ts`  
**API:** `adaptCharacterActionReportToEditorialFindings({ auditId, snapshot, report })`

## Propósito y frontera

Convierte los elementos `reviewItems` de `auditCharacterActionsAgainstMotivations` en hallazgos editoriales. Consume etiquetas de acción, motivación y consecuencia ya anotadas; no extrae acciones, no interpreta el texto de nuevo y no deduce causalidad.

Todos los hallazgos son `candidate/unreviewed`. El adaptador no modifica el manuscrito ni eleva resultados a coherencia global confirmada.

## Correspondencias

| Señal | Dominio/categoría | Severidad |
|---|---|---|
| `action-conflicts-with-motivation` | continuity / character-continuity | moderate |
| `action-abandons-motivation` | plot / open-thread | info |
| `consequence-link-unclassified` | plot / causality | minor |
| `motivation-link-unclassified` | plot / missing-information | minor |

## Evidencia y procedencia

Cada hallazgo conserva personaje, acción, motivación y consecuencia cuando estén presentes, además de la relación anotada con la motivación/consecuencia. `createEditorialFinding` valida que la evidencia pertenezca al snapshot exacto y que el extracto coincida con los offsets UTF-16.

Se omiten razones desconocidas, registros malformados e identificadores inválidos. Se limita la colección a 10.000 elementos.

## Criterios editoriales

Una acción contraria a una motivación puede ser sacrificio, coacción, engaño o transformación. El abandono de una motivación no demuestra un cabo suelto. Una relación causal sin clasificar es una carencia de anotación, no evidencia de que la acción haya causado la consecuencia. La severidad es una prioridad inicial de revisión, no una probabilidad ni un juicio definitivo.

## Pruebas y estado

La suite `tests/character-action-finding-adapter.test.mjs` cubre las cuatro correspondencias, preservación de IDs/evidencia, interpretación no concluyente, entradas desconocidas/malformadas, límites, revisión de snapshot, exclusión de candidatos de coherencia global, determinismo e inmutabilidad.

El estado VALIDADA queda condicionado a typecheck, build y ejecución de la suite en CI sobre el mismo snapshot.


## Compatibilidad con auditoría fuente 0.2.0

La fuente exige unicidad de la combinación `characterId/actionId` en todas las referencias, incluidas las ambiguas que se excluyen de revisión. El adaptador no vuelve a resolver identidades ni fusiona referencias duplicadas.
