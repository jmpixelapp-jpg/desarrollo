# NAR-021 — Historial append-only del grafo narrativo

**Versión del paquete:** 0.12.24  
**Contrato de historial:** 1.0.0  
**Estado:** implementación 0.12.24 validada por CI; el puerto transaccional complementario 0.12.25 está documentado en `NAR-021-HISTORIAL-PERSISTENCIA-PUERTO-0.12.25.md`.

## 1. Propósito y frontera

El agregado `narrative.action-relation-graphs` de 0.12.23 representaba las relaciones agente–acción–objeto aprobadas para un conjunto exacto de revisiones documentales, pero no conservaba versiones anteriores. Este módulo añade una transición pura que incorpora ese agregado a un historial serializable de proyecto.

No escribe archivos, IndexedDB, SQLite ni bases de datos, no llama a servicios remotos y no mantiene estado global. El anfitrión aporta el historial vigente y decide dónde guardarlo.

## 2. Contratos y artefactos

| Artefacto | Scope | Productor | Uso |
|---|---|---|---|
| `narrative.action-relation-graph-history-state` | project | caller | Estado vigente o estado vacío inicial |
| `narrative.action-relation-graphs` | documents | `action-relation-graph-aggregation` | Grafo agregado de la ejecución actual |
| `narrative.action-relation-graph-history` | project | `action-relation-graph-history` | Estado serializable siguiente |

La etapa depende de la agregación del mismo DAG. El grafo debe proceder del handler de agregación ejecutado en ese run; el estado debe proceder de `caller` y pertenecer al proyecto exacto.

La primera ejecución debe entregar `createEmptyNarrativeActionRelationGraphHistory({projectId})`. Las siguientes entregan el estado devuelto y persistido por la ejecución anterior.

## 3. Forma del estado

Cada estado contiene `contractVersion=1.0.0`, `projectId`, `lastSequence` y una lista de entradas inmutables numeradas desde 1. Cada entrada conserva `snapshotId`, `previousSnapshotId`, el mapa de revisiones, el grafo íntegro y los deltas por documento.

Los IDs son `graph-history-{sequence}`, únicos dentro del espacio de nombres de un proyecto.

## 4. Semántica de los deltas

Cada delta contiene documento, revisión anterior (o `null`), revisión nueva, clase de cambio y IDs de aristas/nodos añadidos, retirados y retenidos.

- `initial`: primera aparición del documento.
- `revision-advanced`: la revisión textual suministrada es mayor.
- `review-updated`: la revisión textual es igual, pero la vista revisada cambió.
- `unchanged`: no cambió la vista del documento.

Se compara cada documento con su última entrada histórica que lo incluya. Que un documento no aparezca en una selección posterior no se interpreta como borrado ni genera tombstone. No se calculan diferencias semánticas del texto.

## 5. Idempotencia, orden y seguridad

Un grafo estructuralmente idéntico a cualquier snapshot ya registrado no crea otra secuencia. Se rechazan proyectos mezclados, revisiones regresivas, cadenas de secuencia rotas, deltas manipulados, referencias a nodos inexistentes o de tipo incorrecto, evidencia de otra revisión y extractos cuyas longitudes no coinciden con offsets UTF-16.

Se valida la estructura de evidencia histórica, pero no se puede cotejar otra vez con el manuscrito original sin que el host proporcione el snapshot textual histórico. El adaptador de almacenamiento debe garantizar integridad, acceso y autenticidad del estado cargado.

## 6. Presupuestos acumulados

| Recurso | Default | Máximo |
|---|---:|---:|
| Snapshots | 100 | 500 |
| Aristas | 25.000 | 100.000 |
| Nodos | 25.000 | 50.000 |
| Resúmenes documentales | 5.000 | 10.000 |

Superar un presupuesto arroja `NarrativeActionRelationGraphHistoryBudgetError`. El handler devuelve `partial` y no publica un historial truncado. No se realiza poda ni compactación automática.

## 7. Persistencia transaccional del host

1. Leer el estado de proyecto y su `lastSequence`.
2. Entregarlo como `narrative.action-relation-graph-history-state`.
3. Ejecutar la etapa y recibir `narrative.action-relation-graph-history`.
4. Guardar el nuevo estado en una transacción que solo se confirme si el `lastSequence` almacenado sigue siendo el valor leído.
5. Ante conflicto, recargar el estado vigente y volver a planificar/ejecutar; nunca sobrescribir ciegamente una actualización concurrente.

El módulo no implementa esta persistencia porque el acceso al almacén pertenece al anfitrión.

## 8. Fuera de alcance

No añade otros tipos de eventos/estados/relaciones, roles sintácticos, causalidad, temporalidad narrativa completa, contradicciones, identidad semántica, alias, conocimiento, canon, interfaz de usuario ni evaluación de precisión/recobrado. Tampoco declara soporte lingüístico nuevo.

## 9. Pruebas

`tests/narrative-action-relation-graph-history.test.mjs` cubre secuencias, idempotencia, deltas, cambios de revisión, omisión de documentos en una selección posterior, mezcla de proyecto, regresión, manipulación, offsets/evidencia y budgets. `tests/action-relation-graph-history-handler.test.mjs` cubre DAG, procedencia same-run y bloqueo al faltar el estado del caller.

Los resultados de typecheck/build/suites/CI se registrarán cuando finalice el pipeline del commit; no se declaran aprobados antes de recibirlos.


## Extensión 0.12.25

La versión 0.12.25 añade `NarrativeActionRelationGraphHistoryStoragePort` para que el anfitrión cargue y persista este estado con CAS. El módulo de historial 0.12.24 sigue siendo la transformación inmutable; el nuevo puerto añade orquestación de load/retry/commit, pero no implementa un backend físico. Ver `NAR-021-HISTORIAL-PERSISTENCIA-PUERTO-0.12.25.md`.
