# Grafo integrado de contexto de acontecimientos — COMPRENSIÓN-30

Fecha: 2026-12-02

## Implementación

Se añadió `src/narrative-event-context-graph.ts`, exportado desde `src/index.ts`.

API: `buildNarrativeEventContextGraph`.

Integra dos salidas existentes:

- Relaciones temporales locales propuestas por `identifyNarrativeTemporalRelationCandidates`.
- Enlaces de entidades a acontecimientos producidos por `linkNarrativeEventEntities`.

Cada nodo de acontecimiento conserva su evidencia textual, entidades co-aparecidas y relaciones temporales entrantes/salientes. Los IDs alternativos de referencia se mantienen como candidatos sin fabricar evidencia para ellos.

## Reglas de seguridad semántica

- Una relación temporal conserva su clase original: `after`, `before`, `sequence-unspecified`, `simultaneous` o `unresolved`.
- Se valida que la señal temporal esté literalmente dentro de la evidencia del acontecimiento actual.
- Se valida que la referencia y el acontecimiento actual pertenezcan al mismo snapshot documental.
- Se validan IDs únicos y coherencia exacta de evidencias cuando un eventId aparece en más de una fuente.
- Las menciones de entidades deben estar contenidas literalmente en la evidencia del acontecimiento.
- Los enlaces de entidades siguen siendo exclusivamente coapariciones en la misma oración; `semanticRole` permanece `not-assessed`.
- La salida no infiere causalidad, agencia, paciente, intención, consecuencias ni orden cronológico absoluto.
- La ausencia de nodos o enlaces no demuestra ausencia narrativa.

## Pruebas

Se añadieron cuatro grupos en `tests/narrative-event-context-graph.test.mjs`:

1. Construcción de nodos, dirección temporal y coaparición.
2. Conservación de referencias temporales ambiguas.
3. Rechazo de evidencias de snapshots distintos y menciones fuera del acontecimiento.
4. Rechazo de asignaciones de rol semántico no sustentadas.

Los fixtures son sintéticos y estructurales; no son frases de corpus, anotaciones gold ni validación humana de comprensión.

## Estado de validación

No se ejecutaron `npm test` ni `npm run typecheck` durante esta actualización. Los commits deben considerarse publicados pero no verificados por CI mientras no existan checks. La validación humana de los 30 idiomas permanece en **0/30**.

## Siguiente paso

Conectar este grafo con los informes de consecuencias narrativas ya existentes, preservando la diferencia entre precedencia temporal, coaparición y causalidad. Solo una relación causal explícita y sustentada podrá representarse como tal; no se inferirá a partir del orden temporal.
