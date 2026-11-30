# Ampliación del workflow editorial: cronología narrativa

**Fecha:** 2026-11-30  
**Área propietaria:** Carpeta 3  
**Operación incorporada:** `narrative-timeline-audit` como fuente explícita de `editorial-analysis-workflow`.

## Objetivo

Permitir que el workflow editorial consolide inversiones entre orden textual y cronología diegética anotada, reutilizando el auditor y el adaptador existentes. No se crea un segundo descubridor temporal ni se deducen fechas.

## Contrato de entrada

Cada fuente debe declararse en `options.sourceRequests` con `sourceId`, `operation: "narrative-timeline-audit"` y `options.events`. Cada evento contiene `assertionId`, `timelineId`, `status`, `chronologyOrder` y evidencia UTF-16 exacta del snapshot actual.

El workflow sigue ejecutando exclusivamente las fuentes enumeradas por el anfitrión. El límite pasa de dos a tres fuentes por solicitud, una por operación, con IDs únicos.

## Flujo

1. Validar la fuente explícita y sus opciones.
2. Ejecutar `auditNarrativeTimeline` sobre el único snapshot resuelto.
3. Propagar como parcial los eventos ambiguos excluidos.
4. Convertir inversiones verificadas con `adaptNarrativeTimelineReportToEditorialFindings`.
5. Agregar los hallazgos conservando procedencia, evidencia, limitaciones y estado.
6. Generar el informe priorizado sin confirmar hallazgos ni modificar el manuscrito.

## Salvaguardas

- Una inversión temporal no se etiqueta como contradicción: puede representar flashback, anticipación, montaje o un dato de origen incorrecto.
- Solo se comparan eventos de la misma línea temporal.
- Los empates no se ordenan artificialmente.
- La evidencia debe coincidir exactamente con proyecto, documento, revisión, offsets y extracto.
- Todos los hallazgos permanecen `candidate/unreviewed`.
- Eventos ambiguos producen estado parcial y omisión explícita.

## Pruebas añadidas

- Integración de una inversión temporal con dos evidencias exactas y salida candidata.
- Conservación del estado parcial cuando se excluye un evento ambiguo.
- Las pruebas se incorporan a `tests/literary-handler-adapters.test.mjs`.

## Validación

La implementación y las pruebas se publicaron en el commit funcional `170f203a92b6f35675e81271601cf0b4a2dc797e`. CI Área 3 #46507619609, Área 2→3 #46507619913 y global #46507619617 finalizaron correctamente sobre el snapshot corregido `3fe28eccd604e2e629a3b2a4d4e3ffb626cf0ba9`. La suite de Área 3 aprobó 1.022/1.022; 2→3 aprobó 562/562 + 1.022/1.022 + E2E 15/15; la matriz global aprobó 662/662 + 562/562 + 1.022/1.022 + E2E 21/21. Typecheck y build de las tres áreas aprobaron.
