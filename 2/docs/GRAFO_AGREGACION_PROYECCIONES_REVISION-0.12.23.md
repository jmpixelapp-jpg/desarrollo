# Agregación de proyecciones de relaciones revisadas — 0.12.23

**ID:** 2-NAR-021-ACTION-RELATION-GRAPH-AGGREGATION-01  
**Módulo DAG:** action-relation-graph-aggregation  
**Operación:** narrative-action-relation-graph-aggregation  
**Paquete:** 0.12.23 · **Registro:** 0.4.0 · **Handlers:** 0.9.0

## Objetivo

Crear una vista de grafo conjunta para un conjunto explícito de documentos y revisiones actuales a partir de las proyecciones revisadas. No crea una historia persistente de todo el proyecto ni interpreta de nuevo el texto. La única fuente aceptada son las proyecciones producidas por la etapa anterior en la misma ejecución.

## Cadena DAG

    object-event-mentions + shared-subject-candidates
                        |
                        v
              action-relation-candidates
                        |
                        v
                 action-relation-review
                        |
                        v
            action-relation-graph-projection
                        |
                        v
           action-relation-graph-aggregation
                        |
                        v
              narrative.action-relation-graphs

La etapa final exige narrative.action-relation-graph-projections con producedBy = action-relation-graph-projection. Comprueba el proyecto y que documentRevisions cubra exactamente el conjunto de snapshots del plan, sin documentos extra ni omitidos.

## Contrato de salida

- Artifact ID: narrative.action-relation-graphs.
- Contrato: 1.0.0.
- Scope: documents, con mapa exacto documentRevisions.
- documents[]: resumen por documento/revisión, metadatos de revisión, aceptados/rechazados/pendientes y omisiones.
- nodes[]: referencias opacas person-reference y object-reference.
- edges[]: asociaciones reviewed-action-object-association originales con documento/revisión, frase de acción, clase de evento, IDs de candidatos upstream, datos de revisión y spans literales.

## Identidad estructural y no fusión semántica

Una referencia se deduplica con la tupla (projectId, kind, referenceId). Por diseño:

- Dos documentos con la misma referencia de personaje del mismo proyecto comparten el mismo nodo persona.
- Dos documentos con la misma referencia de objeto comparten el mismo nodo objeto.
- Un nodo persona y un nodo objeto nunca se mezclan aunque sus referenceId textuales coincidan.
- IDs distintos no se fusionan por nombres parecidos, alias, transliteración o similitud.
- Las aristas de dos capítulos siguen siendo distintas; la agregación no elimina repeticiones ni afirma que las relaciones ocurran simultáneamente.

## Validación defensiva

Se comprueba:
1. Proyecto único y documentos seleccionados sin duplicados.
2. Snapshots completos y revisiones exactas para todo documentIds.
3. Artefacto de proyecciones con contrato 1.0.0, metadatos de revisión coherentes y un registro por documento.
4. IDs deterministas y únicos de nodo/arista; referencias de cada arista a nodos locales existentes del tipo correcto.
5. Aristas pertenecientes al documento/revisión esperados y metadatos de revisión iguales al sobre.
6. Evidencias de persona, acción y evento-objeto con spans UTF-16 vigentes que se vuelven a validar contra el snapshot original del documento.
7. Tipos de evento del catálogo admitido, contadores coherentes, ausencia de nodos aislados y listas estructurales densas.

## Presupuestos y atomicidad

| Recurso | Predeterminado | Máximo |
|---|---:|---:|
| Documentos | 1.000 | 1.000 |
| Aristas | 1.000 | 5.000 |
| Nodos | 2.000 | 10.000 |

La superación de cualquiera de los límites genera un error de presupuesto explícito que el handler convierte en estado partial, sin publicar narrative.action-relation-graphs. No se presenta un agregado truncado como un grafo completo.

## Pruebas

- Agregación de dos capítulos con referencias compartidas y aristas independientes.
- Distinto ID de objeto, y separación de tipos persona/objeto con igualdad textual de IDs.
- Exclusión y contabilidad de revisiones rejected/pending.
- Determinismo, conservación de offsets/revisiones y validación exacta de excerpts.
- Proyecto equivocado, revisión obsoleta, documentos faltantes/duplicados y metadatos inconsistentes.
- Evidencia alterada, nodo no referenciado, contadores inválidos e IDs incompatibles.
- Límites de aristas/nodos y supresión atómica de artefacto en el runner.
- Orden y prerequisitos DAG, descriptor de registro, capabilities del adapter y mapa runtime.

## Límites y trabajo pendiente

No hay persistencia, almacenamiento, consulta indexada, historial multi-revisión, cálculo de diffs ni invalidación incremental automatizada. El agregado cubre solo las asociaciones revisadas que ya produce el detector agente–acción–objeto. No crea eventos generales, estados, relaciones sociales, conocimiento de personajes, tiempo, causalidad, contradicciones o canon. El reviewerId sigue siendo caller-attested; no es una identidad autenticada. Tampoco se amplían perfiles lingüísticos ni se afirman métricas de precisión/recobrado.

**Validación CI:** aprobada sobre `42668c3c9b5b9120171d492e0467151bdaf86283` (2026-11-30): Área 2 604/604, Área 3 1036/1036 e integración 2→3 15/15; matriz global Área 1 745/745, Área 2 604/604, Área 3 1036/1036 y E2E 21/21. Typecheck/build aprobados, cero fallos y cero omitidas. [CI 2→3](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46523658075) · [CI global](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46523658072).

## Incidencias de validación y correcciones

1. La primera suite detectó que la evidencia especializada de evento-objeto incluye `projectId`; se conservó el dato y se valida que coincida con el proyecto del snapshot.
2. Se alinearon las expectativas de pruebas con el handler set 0.9.0, el registro 0.4.0, el paquete 0.12.23, la lista de handlers, las capabilities y los contratos de entrada.
3. Se ajustaron fixtures para distinguir proyección cruzada, documento duplicado y cobertura incompleta; la comparación de revisiones normaliza el prototipo del mapa sin modificar el artefacto defensivo.
4. La suite final completa pasó en el SHA registrado arriba. Los fallos intermedios no se consideran validación y quedan resumidos en la bitácora.
