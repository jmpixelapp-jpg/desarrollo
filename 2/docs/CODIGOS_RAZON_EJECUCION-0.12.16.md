# Códigos estructurados de razón — Área 2, 0.12.16

**Paquete:** 0.12.16  
**Runner:** 0.3.0  
**Informe de ejecución wire:** 1.0.0 (campos opcionales compatibles)  
**Contrato común:** 1.0.0, sin cambios  
**Área propietaria:** 2 — Inteligencia narrativa

## Objetivo

Permitir que los consumidores clasifiquen causas de resultados parciales/no completos sin analizar textos localizados ni depender del wording de una excepción. Los textos explicativos siguen presentes en error, warnings y omissions.

## API

El módulo execution-runner exporta NARRATIVE_EXECUTION_REASON_CODES y el tipo NarrativeExecutionReasonCode. NarrativeStageExecutionResult y NarrativeExecutionRun exponen reasonCodes como arrays opcionales de códigos estables.

El runner 0.3.0 siempre publica los arrays, incluidos arrays vacíos en resultados completos. Los tipos son opcionales para que lectores y consumidores sigan admitiendo informes wire 1.0.0 generados antes de 0.12.16.

## Catálogo estable

| Código | Significado |
|---|---|
| plan-stage-blocked | El plan no pudo programar la etapa por prerrequisitos/artefactos/dependencias ausentes o ambiguos. |
| cancellation-probe-failed | El callback del caller para consultar cancelación lanzó una excepción o devolvió un valor no booleano. |
| global-deadline-exceeded | El presupuesto global de duración venció antes o durante la etapa. |
| caller-cancellation-requested | El caller solicitó cancelar; las salidas de la etapa se descartan. |
| prerequisite-stage-incomplete | Una etapa requerida no acabó con estado completed. |
| planned-input-artifact-missing | El plan declaró una entrada cuyo payload no estaba disponible en el store al despachar la etapa. |
| handler-unavailable | No se proporcionó un handler explícito para el módulo planificado. |
| monotonic-clock-invalid | El reloj monotónico del caller devolvió un valor no válido o retrocedió. |
| handler-threw | La invocación del handler terminó con excepción. |
| handler-result-invalid | La respuesta del handler no respeta la forma/campos o estado admitidos. |
| handler-output-invalid | Uno o más artefactos de salida fueron rechazados por identidad, ámbito, revisión, presupuesto, duplicación o contrato. |
| handler-diagnostics-invalid | Los warnings/omissions no respetan el contrato o el parcial no explica su parcialidad. |
| handler-reported-partial | El handler declaró partial; sus artefactos no se publican ni se propagan. |
| handler-exceeded-duration-budget | El handler terminó después del máximo; sus salidas se descartan. |
| plan-modules-omitted | El plan omitió módulos por el límite solicitado de etapas. |

## Agregación y orden

- Cada etapa contiene cero o más códigos, como array congelado.
- La ejecución contiene la unión de códigos de etapa y causas del plan (por ahora, plan-modules-omitted).
- El agregado es único y mantiene el orden de primera aparición: causa del plan primero, luego recorrido de etapas en orden de ejecución y códigos de cada etapa en su orden declarado.
- El código no contiene IDs de documentos, texto de usuario, nombres de entidades, fragmentos ni mensajes de excepción. Esas explicaciones permanecen en los campos existentes.
- Un estado completed puede tener diagnósticos informativos, pero no adquiere por ello una causa de fallo. Los códigos describen motivos del estado/omisión, no severidad editorial.

## Compatibilidad

No se cambia el contrato de informe wire 1.0.0 ni el contrato común. reasonCodes es opcional para leer informes antiguos; el serializer conserva la ausencia del campo en un objeto legacy. Si un informe incluye reasonCodes a nivel de ejecución y de etapa, el validador exige que la lista agregada cubra todos los códigos de sus etapas. Se rechazan códigos desconocidos, repetidos y resúmenes inconsistentes.

## Límites no resueltos

ORQ-006 permanece parcial: el runner todavía no produce una etapa sintética con estado skipped para cada módulo omitido; registra la causa agregada plan-modules-omitted y las omisiones textuales. No se implementan reanudación, retry ni recuperación tras reinicio. La señal de cancelación es cooperativa; no interrumpe código bloqueante que no invoque shouldStop().

## Validación

**Aprobada** en el commit `12be7fe5d4124b027843cc86c21738963dc82035`:
- [CI Área 2→3 #46365886940](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46365886940): typecheck/build, Área 2 483/483, Área 3 868/868, integración 13/13.
- [CI global #46365886964](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46365886964): typecheck/build de las tres áreas, Área 1 506/506, Área 2 483/483, Área 3 868/868, integración 19/19.
- Una primera ejecución detectó exportaciones ausentes del runner (TS2724); la corrección quedó incluida antes de las ejecuciones aprobadas.
