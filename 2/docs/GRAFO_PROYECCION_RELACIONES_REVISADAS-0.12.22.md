# Proyección de grafo para relaciones revisadas — 0.12.22

**ID:** `2-NAR-021-ACTION-RELATION-GRAPH-PROJECTION-01`  
**Módulo DAG:** `action-relation-graph-projection`  
**Operación:** `narrative-action-relation-graph-projection`  
**Módulo:** `0.1.0` · **Paquete:** `0.12.22` · **Handlers:** `0.8.0`  
**Contrato de salida:** `1.0.0` · **Contrato común:** `1.0.0` sin cambios.

## Alcance

Primera proyección documental para un solo tipo de relación: asociaciones agente–acción–objeto aceptadas explícitamente por una revisión humana. No es el grafo unificado NAR-021 ni persiste entre documentos/revisiones.

## Dependencia y procedencia

```text
object-event-mentions ─┐
                      ├─> action-relation-candidates
shared-subject-candidates ┘
                                │
                                ▼
                         action-relation-review
                                │
                                ▼
                    action-relation-graph-projection
```

El planificador exige `action-relation-review` como prerequisito. El handler consume `narrative.action-relation-reviews` solo cuando su productor es `action-relation-review`, el proyecto coincide y el artefacto cubre exactamente las revisiones del plan.

## Contrato de salida

Artefacto: `narrative.action-relation-graph-projections`, scope `documents`, contrato `1.0.0`.

Cada documento incluye nodos `person-reference` y `object-reference` con IDs opacos, además de aristas `reviewed-action-object-association`. Una arista conserva:
- documento/revisión y referencias a nodos;
- frase de acción y tipo de evento;
- candidateId y referencias a candidatos upstream de objeto-evento y sujeto compartido;
- reviewId/reviewerId/reviewedAt;
- evidencias literales de persona y predicado, más el span coocurrente de verbo y objeto;
- limitaciones semánticas.

Los nodos se deduplican por proyecto, clase y referenceId. Los IDs de aristas incluyen proyecto, documento, revisión, sesión de revisión y candidateId para mantener determinismo y separar rondas de revisión.

## Puerta de inclusión

Solo se proyecta un elemento cuando:
1. `reviewStatus = accepted` y decisión exacta `accept`.
2. El finding es `narrative-action-relation`, no ambiguo y `value.status = review-required`.
3. Tiene exactamente un ID de persona candidata.
4. Sus tres evidencias son válidas contra el snapshot vigente y sus superficies coinciden con el finding.
5. Proyecto, documento y revisión coinciden.

Rechazados y pendientes no generan nodos ni aristas. Se conservan sus recuentos y se informa su exclusión. Contadores inconsistentes, decisiones duplicadas, evidencia alterada, revisión obsoleta o un DTO que marque ambiguo como accepted se rechazan.

## Presupuesto y atomicidad

Presupuesto predeterminado: 1.000 aristas; máximo configurable: 5.000 por etapa. Si el número de relaciones aceptadas excede el presupuesto, la etapa devuelve `partial` sin publicar un artefacto de grafo incompleto.

## Límites

- Es una vista de asociaciones revisadas; la arista no confirma agente/paciente sintáctico, argumento directo/indirecto, causalidad, verdad factual ni canon.
- Los nodos no incorporan nombres ni resuelven identidad; solo identificadores de referencia aislados por proyecto.
- No hay persistencia, consolidación intercapítulo, historial de estado, consultas, invalidación ni grafo general.
- No añade soporte multilingüe; conserva los límites de los productores upstream (inventarios cerrados ES/PT/EN).
- reviewerId/reviewedAt continúan caller-attested y no autentican la identidad.

## Pruebas incorporadas

- Proyección positiva de asociación aceptada con spans y metadatos de revisión.
- Exclusión de rejected/pending con contadores/omisiones.
- Determinismo de IDs e aislamiento de proyecto.
- Rechazo de revisiones/documentos obsoletos, contadores manipulados y evidencia alterada.
- Rechazo de DTO de finding ambiguo marcado como aceptado.
- Ejecución DAG con revisión upstream, etapa parcial por presupuesto y planificación blocked si falta la decisión humana.

**Validación CI final:** aprobada en `52f1c6269ec0e69b2ae6f20148f2a096f734e1de`. Área 2→3 [#46514401857](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401857): Área 2 587/587, Área 3 1030/1030, E2E 15/15. Matriz global [#46514401499](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46514401499): Área 1 687/687, Área 2 587/587, Área 3 1030/1030, E2E 21/21. Typecheck/build aprobados, fail 0, skipped 0. NAR-021 permanece parcial.
