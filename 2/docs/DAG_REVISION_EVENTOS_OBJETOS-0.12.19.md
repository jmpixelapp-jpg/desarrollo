# Revisión explícita de eventos objeto–acción en el DAG — 0.12.19

**Área:** 2 — Inteligencia narrativa  
**Módulo:** `object-event-review`  
**Operación:** `narrative-object-event-review`  
**Paquete/adaptador:** 0.12.19  
**Handlers nativos:** 0.5.0  
**Registro:** 0.3.0 · **Contrato común:** 1.0.0  
**Estado:** implementación, pruebas y CI validadas sobre 2ad18ba135ade7e0e4ae2e5b4e5764d5ecca4fa4.

## 1. Objetivo

La etapa integra la revisión explícita que ya existía como función/proveedor aislado. No inventa candidatos ni acepta una colección de propuestas fabricada por el caller. La revisión debe consumir el descubrimiento producido por `object-event-mentions` dentro de la misma ejecución del runner.

## 2. DAG y entradas

`object-event-review` declara:
- `executionPrerequisites: ["object-event-mentions"]`;
- `narrative.document-snapshot-set` (scope documents);
- `narrative.object-event-mention-discoveries` (scope documents; provider obligatorio `object-event-mentions`);
- `narrative.object-event-review-decisions` (scope documents; caller-supplied).

El planificador agrega la etapa de descubrimiento aunque el caller solicite únicamente la etapa de revisión. El artefacto de decisiones no genera una arista a un extractor, sino una entrada explícita del caller; no se inventa un módulo de identidad.

## 3. Contrato de decisiones — 1.0.0

Artifact ID: `narrative.object-event-review-decisions`.

Payload:
```ts
interface NarrativeObjectEventReviewDecisionsArtifactPayload {
  contractVersion: "1.0.0";
  reviewId: string;
  reviewerId: string;
  reviewedAt: string; // ISO-8601 con zona horaria
  documents: Array<{
    documentId: string;
    revision: number;
    decisions: NarrativeObjectEventReviewDecision[];
  }>;
}
```

Cada documento del plan debe aparecer exactamente una vez, incluso con `decisions: []`. La revisión exige documentId y revision exactos. IDs repetidos/desconocidos, propiedades extra, enums inválidos, timestamps inválidos, fechas sin zona e índices cronológicos negativos se rechazan. Presupuesto: 5.000 decisiones acumuladas, con arrays densos y límites de strings.

Decisión:
- `candidateId` obligatorio, ligado al discovery de esta ejecución;
- `outcome` = `confirmed` o `rejected`;
- confirmación: `timelineId` y `chronologyOrder` explícitos;
- campos de roles opcionales, salvo reglas del evento: transferencia exige poseedores origen/destino distintos; movimiento exige ubicaciones origen/destino distintas.

## 4. Política de salida

Artifact ID: `narrative.object-event-reviews`, scope documents, contract 1.0.0.

Incluye reviewId/reviewerId/reviewedAt, documento/revisión, decisiones de ese documento y el resultado de `reviewNarrativeObjectEventMentions` (lote validado, confirmed/rejected/pending counts e IDs pendientes/rechazados, estado/warnings/omissions del descubrimiento).

- Lista vacía: todos los candidatos permanecen pendientes; batch de eventos vacío.
- `rejected`: se mantiene la decisión y no entra al batch supported.
- `confirmed`: solo puede promover un candidato `review-required`, nunca uno `ambiguous`.
- Candidato desconocido, duplicado o de revisión vieja: etapa failed, no artifact.
- Descubrimiento previo `partial` o presupuesto de decisiones excedido: etapa partial, no artifact.
- El handler no modifica el manuscrito ni altera el canon del proyecto.

## 5. Procedencia y frontera de confianza

El runner comprueba dos datos distintos:
1. `narrative.object-event-mention-discoveries.producedBy === "object-event-mentions"`: evidencia de que la etapa de descubrimiento lo produjo en esta ejecución.
2. `narrative.object-event-review-decisions.producedBy === "caller"`: las decisiones se entregan como entrada explícita del solicitante.

El artefacto conserva `reviewId`, `reviewerId` y `reviewedAt`, pero esos valores son **caller-attested**. No demuestran que la persona exista, esté autenticada, tenga permiso o haya pulsado una interfaz de revisión. El paquete no posee credenciales ni autentica identidades. La capa anfitriona debe autenticar y autorizar la sesión y solo después emitir este artefacto; esto no se simula dentro de Área 2.

El proveedor directo `narrative-object-event-review` sigue disponible por compatibilidad. Su existencia no reemplaza ni se confunde con la etapa DAG.

## 6. Pruebas de aceptación agregadas

- Plan schedulable cuando están snapshot, tres catálogos de descubrimiento y decisiones; blocked al faltar el artefacto de decisiones.
- El plan incluye `object-event-mentions` como predecesor y enlaza su artefacto al consumidor.
- Confirmación explícita no ambigua, batch supported y evidencia UTF-16 exacta.
- Lista vacía y decisión rechazada mantienen candidates pendientes/rechazados.
- CandidateId obsoleto/desconocido y revisión documental vieja se rechazan.
- Candidate ambiguous no se promueve.
- Un discovery aportado por el caller no sustituye al producido por el mismo runner.
- Timestamp de revisor inválido falla.
- Presupuesto de decisiones excedido devuelve partial sin artifact.
- Mapa runtime clasifica la operación como provider + runner.

Las pruebas existentes de `narrative-object-event-mentions.test.mjs` siguen cubriendo reglas directas del validador compartido: cronología obligatoria, extremos para transfer/move, integridad de evidencia y parcialidad del discovery.

## 7. Límites y siguiente trabajo

- `reviewerId` y `reviewedAt` no están autenticados. Hace falta un mecanismo del host, fuera de este paquete.
- Confirmar una decisión demuestra que se entregó una decisión válida, no la verdad del evento en el mundo narrativo.
- El descubrimiento sigue siendo coocurrencia léxica por catálogo/lexicon/markers; no es parser sintáctico ni clasificador semántico integral.
- No se declaran precisión/recobrado, calibración ni cobertura lingüística. La matriz de 30 idiomas/870 pares continúa pendiente.
- `narrative-action-relations` se incorporó posteriormente como módulo DAG independiente en el paquete 0.12.20; la ficha de esa etapa es `DAG_RELACIONES_AGENTE_ACCION_OBJETO-0.12.20.md`.
- No hay benchmarks sobre libros reales en esta entrega.


## 8. Validación CI

Commit validado: `2ad18ba135ade7e0e4ae2e5b4e5764d5ecca4fa4`.

- Área 2→3 [#46501149709](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46501149709), success: typecheck/build, Área 2 555/555, Área 3 1004/1004, E2E 15/15.
- Matriz global 1→2→3 [#46501149828](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46501149828), success: typecheck/build, Área 1 631/631, Área 2 555/555, Área 3 1004/1004, E2E 21/21.
