# Adaptador editorial de objetivos, decisiones y consecuencias

**Módulo:** `src/character-goal-decision-finding-adapter.ts`  
**API:** `adaptCharacterGoalDecisionReportToEditorialFindings`  
**Versión:** 0.3.0  
**Auditoría fuente:** `auditCharacterGoalsDecisionsAndConsequences` 0.3.0

## Propósito y frontera

Adapta las señales del cruce ya existente entre objetivos, decisiones y consecuencias. No vuelve a extraer objetivos ni acciones, no establece causalidad y no decide la intención del personaje. Los tres tipos de elementos y sus relaciones son anotaciones de origen que el adaptador convierte en candidatos editoriales.

## Correspondencias

| Señal fuente | Categoría editorial |
|---|---|
| `decision-conflicts-with-stated-goal` | `continuity/character-continuity` |
| `decision-abandons-stated-goal` | `plot/open-thread` |
| `decision-without-expected-consequence` | `plot/causality` |
| `consequence-without-linked-decision` | `plot/causality` |
| `consequence-linked-to-another-character` | `continuity/character-continuity` |
| `goal-fulfilled-without-linked-outcome` | `plot/causality` |
| `expected-goal-outcome-not-observed` | `plot/open-thread` |
| `decision-consequence-order-inconsistent` | `continuity/temporal-continuity` |
| `goal-link-unresolved` | `plot/missing-information` |
| `goal-outcome-chronology-unordered` | `continuity/temporal-continuity` |

Todas las salidas usan severidad `info`, `status=candidate`, `reviewState=unreviewed` y alcance documental. No se eleva una relación anotada a contradicción o defecto confirmado.

## Evidencia y límites

- Conserva personaje, línea temporal, IDs de objetivo/decisión/consecuencia y cada evidencia suministrada.
- Ordena los IDs de elementos para generar impactos y claves de recurrencia deterministas.
- Exige al menos un ID y una evidencia por señal, con cantidades emparejadas; omite razones desconocidas o señales incompletas.
- `createEditorialFinding` valida cada evidencia contra el proyecto, documento, revisión, offsets UTF-16 y extracto literal del snapshot.
- Acepta hasta 10.000 señales por informe y hasta 10.000 IDs/evidencias por señal.
- Decisiones contrarias o que abandonan un objetivo pueden ser deliberadas, estratégicas, irónicas o expresar evolución interna.
- Los enlaces entre decisiones y consecuencias no prueban causalidad. Un vínculo sin resolver puede reflejar cobertura parcial o elementos ambiguos excluidos.
- Las ausencias de consecuencias u outcomes solo son reportadas por la auditoría fuente bajo las condiciones de cobertura/expectativa que define su contrato.
- No modifica el manuscrito ni confirma canon. Requiere revisión humana y solo debe ejecutarse tras una solicitud explícita del usuario.

## Pruebas

Suite: `tests/character-goal-decision-finding-adapter.test.mjs` (11 pruebas): las nueve razones, mapeos, preservación de IDs/evidencia, señales desconocidas/incompletas, snapshot de otra revisión, validación de entrada, límite de 10.000, determinismo/inmutabilidad y conexión con la auditoría fuente.

La validación CI del snapshot se añadirá a los documentos operativos cuando terminen los workflows.


## Resultados de objetivos y precedencia

La auditoría fuente solo considera resultado válido para un objetivo una consecuencia enlazada con efecto `advances-goal`, del mismo personaje y línea temporal, y con `chronologyOrder` estrictamente posterior al objetivo. Si ambos órdenes empatan, `goal-outcome-chronology-unordered` se convierte en hallazgo informativo de continuidad temporal. No se declara ausencia de resultado en ese caso. Las consecuencias `unknown`, `unrelated`, `blocks-goal` o `changes-goal` no prueban por sí solas que el objetivo se haya cumplido.
