# Adaptador de hallazgos: evolución de motivaciones de personajes

**Versión:** 0.2.0  
**Módulo:** `src/character-motivation-finding-adapter.ts`  
**API:** `adaptCharacterMotivationReportToEditorialFindings({ auditId, snapshot, report })`

## Propósito y frontera

Convierte las transiciones de `auditCharacterMotivationProgression` en hallazgos editoriales. Las identidades y fases de motivación son anotaciones narrativas previas; este adaptador no extrae deseos ni interpreta el pasaje para decidir qué quiere un personaje.

Todos los resultados son `candidate/unreviewed`. No se modifica el manuscrito ni se crean observaciones confirmadas para coherencia global.

## Correspondencias

| Razón | Dominio/categoría | Severidad |
|---|---|---|
| `motivation-challenged` | continuity / character-continuity | info |
| `motivation-changed` | continuity / character-continuity | moderate |
| `motivation-abandoned` | plot / open-thread | info |
| `motivation-fulfilled` | plot / other | info |
| `phase-unclassified` | omission / missing-information | minor |

## Evidencia y procedencia

Cada hallazgo conserva personaje, identidad de motivación, fase anterior y actual, así como ambas evidencias. `createEditorialFinding` valida las dos contra el proyecto, documento, revisión, offsets UTF-16 y extractos del snapshot exacto.

Se omiten razones desconocidas y transiciones malformadas. La colección se limita a 10.000 transiciones.

## Interpretación

Un cambio o desafío puede ser parte del arco deliberado. El abandono de una motivación no demuestra que el objetivo esté olvidado ni que el arco sea incompleto. Una motivación cumplida tampoco garantiza que todas sus consecuencias estén resueltas. Las severidades indican prioridad de revisión y no constituyen confianza probabilística.

## Pruebas y estado

La suite `tests/character-motivation-finding-adapter.test.mjs` cubre cinco correspondencias, categorías y severidades, conservación de fases/IDs, ambas evidencias, semántica no concluyente, entradas malformadas, límites, exclusión de coherencia global, determinismo e inmutabilidad.

La implementación y las pruebas están publicadas; el estado VALIDADA queda condicionado al typecheck, build y CI del snapshot completo.


## Contrato fuente 0.2.0

La auditoría fuente comprueba duplicados de identidad y evidencia antes de excluir referencias ambiguas. El adaptador recibe solo las transiciones producidas tras esa validación y no vuelve a fusionar menciones duplicadas.
