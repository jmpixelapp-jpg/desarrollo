# Adaptador editorial de cronología narrativa

**Módulo:** `src/narrative-timeline-finding-adapter.ts`  
**API:** `adaptNarrativeTimelineReportToEditorialFindings`  
**Versión:** 0.2.0  
**Auditoría fuente:** `auditNarrativeTimeline` 0.4.0

## Propósito y frontera

Convierte inversiones entre el orden de aparición del texto y el orden temporal interno ya anotado por la fuente en hallazgos editoriales candidatos. No extrae fechas, eventos, líneas temporales ni cronología; consume el informe serializado de `auditNarrativeTimeline`.

## Correspondencia

| Señal de origen | Categoría editorial | Severidad | Interpretación prudente |
|---|---|---|---|
| `orderInversions[]` | `continuity/temporal-continuity` | `info` | Dos acontecimientos de una misma línea temporal aparecen en orden textual distinto al orden temporal anotado. |

Cada hallazgo conserva los dos IDs de afirmación, la línea temporal, ambos órdenes y las dos evidencias. Todos permanecen `candidate/unreviewed`, con alcance documental.

## Validación y límites

- `createEditorialFinding` valida proyecto, documento, revisión, offsets UTF-16 y extractos contra el snapshot exacto.
- Se omiten inversiones malformadas, con IDs iguales o excesivamente largos, con posiciones temporales negativas, sin orden temporal estrictamente invertido o sin las dos evidencias. Las omisiones se reflejan como cobertura parcial.
- Se admiten hasta 10.000 inversiones por informe. La auditoría fuente rechaza explícitamente lotes que excedan ese presupuesto; el adaptador no recibe resultados silenciosamente truncados.
- Una inversión puede corresponder a flashback, anticipación, recuerdo, montaje o revelación deliberada.
- No se clasifica como contradicción, error de continuidad ni salto temporal defectuoso.
- Solo se comparan eventos de una misma línea temporal; los empates no se ordenan artificialmente.
- Los eventos ambiguos se excluyen en la auditoría fuente, pero sus IDs de afirmación y rangos de evidencia sí participan en la validación de unicidad del lote. La ambigüedad no permite colisiones de identidad ni evidencia duplicada.
- No se modifica el manuscrito ni se aplican recomendaciones.

## Pruebas

`tests/narrative-timeline-finding-adapter.test.mjs` cubre conversión, categoría/severidad, preservación de metadatos, abstención ante señales malformadas, evidencia de otra revisión, validación de entrada, límite, determinismo, congelación, no mutación e integración con el auditor fuente.


## Integridad del lote con eventos ambiguos (2026-11-30)

La auditoría valida la unicidad de `assertionId` y de los rangos de evidencia dentro de `timelineId` antes de excluir eventos ambiguos del índice inferencial. Así se mantiene la separación entre dos garantías: los eventos ambiguos no generan inversiones ni afectan el conteo de eventos indexados, pero tampoco pueden ocultar colisiones de identidad o evidencia con eventos respaldados.

Se añadieron regresiones para colisión de `assertionId` ambiguo/respaldado y para rango de evidencia compartido entre ambos estados. La auditoría fuente sube a 0.4.0; el adaptador conserva su contrato 0.2.0 porque su API y conversión editorial no cambian.
