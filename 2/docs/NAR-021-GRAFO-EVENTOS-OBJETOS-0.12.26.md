# NAR-021 — Grafo separado de eventos de objetos revisados (0.12.26)

**ID estable:** `2-NAR-021-OBJECT-EVENT-GRAPH-01`  
**Módulo:** `narrative-object-event-graph.ts`  
**Versión de paquete prevista:** 0.12.26  
**Proyección:** contrato 1.0.0 · **Agregación:** contrato 1.0.0  
**Estado:** implementado y validado por CI en SHA `3e67918b95845c32374717546cdd6686ca056cf8` (Área 2 656/656, Área 3 1069/1069, integración 2→3 15/15; matriz global Área 1 856/856, Área 2 656/656, Área 3 1069/1069, E2E 21/21; ambos workflows success, fallos 0, omitidas 0).

## 1. Propósito

El grafo anterior de Área 2 solo representa asociaciones agente–acción–objeto aceptadas por revisión humana. La etapa de eventos de objetos ya producía eventos revisados con cronología y datos de poseedor/ubicación, pero aún no había una proyección de grafo de esa familia.

Esta entrega añade una familia separada que captura eventos confirmados y sus participantes sin cambiar el historial CAS ni los contratos de las relaciones existentes.

## 2. Flujo DAG

`object-event-mentions` → `object-event-review` → `object-event-graph-projection` → `object-event-graph-aggregation`.

La proyección exige `narrative.object-event-reviews` producido por `object-event-review` dentro del mismo run y revisiones idénticas a los snapshots seleccionados. No acepta un artefacto de revisión que el caller presente como si fuera producido por el handler.

La agregación consume solo `narrative.object-event-graph-projections` producido por el módulo de proyección del mismo run. Valida la cobertura exacta del conjunto documental/revisiones; no acepta documentos, revisiones ni procedencias ajenas.

## 3. Modelo

### Nodos

- `object-event`: ID del evento, clase de evento, timelineId, chronologyOrder, documento/revisión, evidencia y reviewId/reviewerId/reviewedAt.
- `object-reference`: ID opaco del objeto.
- `character-reference`: ID opaco de personaje/poseedor.
- `location-reference`: ID opaco del lugar.

El ID del evento incluye proyecto + documento + revisión + eventId. El ID de referencia incluye proyecto + tipo + referenceId. No se deducen alias o identidad semántica.

### Aristas

`object-event-participant` conecta el nodo de evento con el nodo de referencia y conserva uno de estos roles:

- `object`
- `holder`
- `location`
- `from-holder`
- `to-holder`
- `from-location`
- `to-location`

Cada evento debe tener exactamente un rol `object`. La clase del nodo objetivo debe corresponder al rol: character-reference para poseedores y location-reference para ubicaciones.

## 4. Puerta de evidencia y revisión

Solo los eventos con `status=supported` producidos por una decisión explícita `confirmed` se proyectan. `object-event-review` ya impide confirmar candidatos ambiguos y exige `timelineId` y `chronologyOrder`; para transferencias y movimientos exige los roles origen/destino requeridos.

La evidencia de cada evento vuelve a validarse contra el texto exacto de la revisión indicada, con inicio inclusivo/final exclusivo en unidades UTF-16. Un evento obsoleto o una evidencia alterada impide publicar la proyección.

Los rechazados y pendientes no se convierten en nodos. Sus cantidades se conservan como `rejectedCount` y `pendingCount` en el resumen documental. El contrato de revisión actual no separa en su resultado el pendiente ambiguo de otros pendientes; no se interpreta `pendingCount=0` como evidencia de inexistencia narrativa.

Los campos `reviewerId` y `reviewedAt` conservan procedencia declarada, pero siguen siendo caller-attested. Autenticación y autorización quedan a cargo del anfitrión.

## 5. Proyección y agregado

- `narrative.object-event-graph-projections` 1.0.0, scope documents.
- `narrative.object-event-graphs` 1.0.0, scope documents.

El agregado conserva IDs de documento, mapa exacto de revisiones, resumen de revisión, nodos y aristas. Las referencias compartidas se deduplican por proyecto + tipo + ID opaco. Los eventos no se deduplican entre documentos porque conservan documento/revisión y evidencia separados.

## 6. Límites y presupuestos

- Eventos: 1.000 por defecto; 5.000 máximo.
- Documentos: 1.000 máximo.
- Nodos: 50.000 máximo.
- Aristas: 50.000 máximo.

Los límites se aplican a la proyección/agregación completa. Ante exceso se devuelve etapa partial sin publicar un grafo parcial como completo.

`chronologyOrder` solo es una posición numérica dentro de `timelineId`; esta versión no compara documentos ni timelines, no infiere fechas, duración, simultaneidad, intervalos, causalidad ni estados antes/después. El léxico configurado no demuestra cobertura general de eventos o 30 idiomas.

## 7. Separación del historial CAS existente

El grafo e historial actual `narrative.action-relation-graph-history` siguen representando únicamente asociaciones agente–acción–objeto revisadas. Esta familia de eventos aún es efímera y separada. No se adapta el puerto CAS ni se hace persistencia física de estos eventos en 0.12.26.

Antes de consolidar ambos grafos hace falta un sobre transversal versionado con tipos de nodo/arista, procedencias, revisiones y reglas de conflicto/invalidación. NAR-021 permanece parcial.

## 8. Pruebas incorporadas

- `tests/narrative-object-event-graph.test.mjs`: 10 pruebas de proyección, deduplicación, rechazo de estados no confirmados, revisión/procedencia, exactitud UTF-16, agregado multi-documento, enlaces, objetos hostiles y budgets.
- `tests/object-event-graph-handler.test.mjs`: 5 pruebas de planner/handlers/registro, ejecución real del DAG, exclusión de rechazados/pendientes, budget y metadatos.
- `tests/extractor-registry.test.mjs`: 2 pruebas de los dos módulos.
- `tests/execution-planner.test.mjs`: prueba de la cadena y bloqueo por falta de decisiones.

La ejecución CI de typecheck/build, suite completa, 2→3 y matriz global debe registrarse con el SHA final antes de atribuir aprobación a esta entrega.


## 9. Validación CI final — 2026-12-01

SHA de código y pruebas: `3e67918b95845c32374717546cdd6686ca056cf8`.

- [Área 2→3 #46541567563](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46541567563): success; typecheck/build; Área 2 **656/656**, Área 3 **1069/1069**, integración **15/15**; fail 0, skipped 0.
- [Matriz global #46541567686](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46541567686): success; typecheck/build 1–3; Área 1 **856/856**, Área 2 **656/656**, Área 3 **1069/1069**, E2E **21/21**; fail 0, skipped 0.

La validación cubre el código y las pruebas de la familia de eventos, no una implementación productiva de almacenamiento. El grafo sigue separado y efímero hasta definir el sobre transversal y coordinar la persistencia con el anfitrión.
