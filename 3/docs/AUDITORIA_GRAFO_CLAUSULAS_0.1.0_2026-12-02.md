# Auditoría topológica del grafo de cláusulas — 0.1.0

Fecha: 2026-12-02. Ámbito: `3/`, COMPRENSIÓN-30.

## API
`auditMultilingualClauseGraph({ snapshot, frames, relations })` valida las relaciones mediante la auditoría de cláusulas y construye un grafo dirigido de proposiciones.

## Salidas
Identifica raíces locales, proposiciones inalcanzables desde esas raíces, nodos aislados y componentes fuertemente conexos cíclicos. Conserva los IDs exactos de las relaciones que forman cada ciclo. El cálculo de componentes es iterativo para evitar límites de recursión en documentos extensos. La ordenación de componentes no depende de reglas regionales del entorno.

## Límites
La topología no demuestra coherencia, contradicción, jerarquía discursiva, causalidad ni cronología. Una raíz solo significa que no tiene aristas entrantes en el grafo anotado.

## Pruebas
18 grupos de fixtures originales `synthetic_test`, incluidos ciclos alcanzables y componentes cíclicos independientes, un ciclo de 1.200 nodos y estabilidad ante permutación del orden de relaciones. La ejecución CI de esta revisión está pendiente.
