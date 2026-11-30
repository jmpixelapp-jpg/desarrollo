# Revisión humana de relaciones agente–acción–objeto — 0.12.21

**ID:** `2-NAR-007-ACTION-RELATION-REVIEW-DAG-01`  
**Módulo:** `action-relation-review`  
**Operación:** `narrative-action-relation-review`  
**Versión de módulo:** `0.1.0` · **Paquete:** `0.12.21` · **Handlers:** `0.7.0`  
**Registro:** `0.3.0` · **Contrato compartido:** `1.0.0`

## Propósito

Añadir una decisión humana explícita después de la etapa `action-relation-candidates`. El descubrimiento upstream alinea una mención de agente, un predicado compartido y una propuesta de acción sobre objeto; no demuestra por sí mismo sintaxis completa ni roles semánticos. Esta etapa mantiene esa separación.

## DAG y procedencia

```text
object-event-mentions ─┐
                      ├─> action-relation-candidates
shared-subject-candidates ┘
                                │
                                ▼ (artefacto producido en la misma ejecución)
                         action-relation-review
                                ▲
                                │
                 decisiones versionadas del caller
```

El planificador añade `action-relation-candidates` como prerequisito. El handler de revisión exige que el artefacto `narrative.action-relation-candidates` declare `producedBy=action-relation-candidates`, pertenezca al mismo proyecto y cubra exactamente las revisiones del plan. Un artefacto de descubrimiento suministrado por el caller no reemplaza la ejecución del productor.

## Contrato de decisiones

Artefacto: `narrative.action-relation-review-decisions`  
Versión: `1.0.0` · Alcance: `documents` · Productor: `caller`.

El payload contiene `reviewId`, `reviewerId`, `reviewedAt` con zona horaria y una fila por cada `documentId`/`revision`. Cada decisión contiene exactamente:
- `candidateId`: ID del finding creado por el descubrimiento upstream.
- `outcome`: `accept` o `reject`.

Se rechazan filas/documentos desconocidos o duplicados, revisiones obsoletas, fechas inválidas, campos extra, decisiones repetidas, IDs inexistentes y valores fuera de límites. Un arreglo `decisions` vacío es válido: todas las propuestas continúan pendientes.

## Contrato de resultados

Artefacto: `narrative.action-relation-reviews`  
Versión: `1.0.0` · Alcance: `documents` · Productor: `action-relation-review`.

Cada documento conserva sus decisiones y una lista de hallazgos con el candidato original, la decisión y estado `accepted`, `rejected` o `pending`. Incluye recuentos `acceptedCount`, `rejectedCount`, `pendingCount` y `ambiguousPendingCount`. No reescribe `finding.status`, `value.status` ni los spans originales.

## Puerta de aceptación

Una decisión `accept` solo puede aprobar un finding que cumpla simultáneamente:
1. `finding.status = candidate`.
2. `value.status = review-required`.
3. Exactamente un `agentEntityId`.
4. Tres evidencias (agente, predicado, objeto/evento) válidas contra el snapshot vigente.
5. El ID de finding debe pertenecer al artefacto producido en esta ejecución.

Las propuestas ambiguas pueden ser rechazadas o quedar pendientes, pero nunca aceptadas. Una propuesta con varios agentes también queda fuera de la aceptación automática de esta etapa.

## Atomicidad y límites de recursos

El handler aplica un presupuesto predeterminado de 1.000 decisiones y máximo de 5.000 por ejecución. Si el descubrimiento upstream es parcial o el presupuesto de decisiones se excede, la etapa devuelve `partial` y no publica un artefacto de revisión completo. El runner valida el tamaño JSON final, el alcance documental y los recursos globales.

## Seguridad, confianza y semántica

- `reviewerId` y `reviewedAt` son caller-attested; no prueban identidad, autenticación ni firma. El host debe autenticar al revisor antes de emitir el artefacto.
- `accepted` significa que el caller registra una aceptación humana de la propuesta narrativa como relación. No equivale a identificar un agente/paciente sintáctico, sujeto semántico, objeto directo/indirecto, causa, verdad factual ni canon.
- No se deduce un agente por proximidad textual.
- No hay persistencia nueva fuera del sistema de artefactos del runner.
- Los hallazgos siguen preservando evidencia literal; no se normalizan offsets ni se modifica el texto fuente.

## Pruebas incorporadas

- Aceptación de propuesta unívoca, manteniendo el finding original.
- Rechazo y pendientes independientes.
- Prohibición de aceptar relaciones ambiguas.
- IDs obsoletos, duplicados, campos inesperados y decisiones malformadas.
- Descubrimiento parcial y spans que no coinciden con el snapshot.
- Evidencia UTF-16 con un carácter suplementario previo al tramo.
- Integración planificador/runner, salida producida por el handler y bloqueo cuando falta el artefacto de decisiones.
- Auditoría de descriptor y ruta runtime `runner-only`.

**Validación automatizada:** aprobada en el SHA `6b1f1a0789ce5c46cb2326ed31ccad150b833a07`. Área 2→3 [#46509840151](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46509840151), success: build/typecheck, Área 2 574/574, Área 3 1022/1022, integración 15/15. Matriz global [#46509840114](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46509840114), success: build/typecheck de las tres áreas, Área 1 662/662, Área 2 574/574, Área 3 1022/1022, integración 21/21. Los fallos iniciales de tipado y fixtures se describen en `BITACORA_DE_DESARROLLO.md`. Ediciones concurrentes posteriores de `3/` generaron fallos en tests de esa área; no se modificó `3/` en este trabajo.

## Rerun de CI tras el cierre documental — 0.12.21

El commit documental `18b624023977c87b06f197aa0b97bdae36b834b4` volvió a ejecutar ambas matrices sin cambiar código de producción:

- Área 2→3 [#46510694375](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46510694375): **success**; typecheck/build aprobado; Área 2 **574/574**, Área 3 **1027/1027**, integración **15/15**, fail 0 y skipped 0.
- Matriz global 1→2→3 [#46510694371](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46510694371): **success**; typecheck/build de las tres áreas; Área 1 **662/662**, Área 2 **574/574**, Área 3 **1027/1027**, integración global **21/21**, fail 0 y skipped 0.
- SHA sometido a estas ejecuciones: `18b624023977c87b06f197aa0b97bdae36b834b4`. Es un commit documental sobre el mismo código validado en `6b1f1a0789ce5c46cb2326ed31ccad150b833a07`.
- Los fallos transitorios registrados en las ejecuciones intermedias de Área 3 (#465099… y #465101…) no se reprodujeron en esta repetición. El código y las pruebas de `3/` no fueron modificados por el commit documental; no se atribuye aquella variabilidad al módulo de revisión de Área 2.

