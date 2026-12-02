# Puente auditado entre acontecimientos, causalidad y consecuencias — COMPRENSIÓN-30

Fecha: 2026-12-02

## Implementación

Se añadió `src/narrative-event-consequence-bridge.ts`, exportado desde `src/index.ts`.

API: `bridgeNarrativeEventsAndConsequences`.

Recibe:
- Un grafo de acontecimientos con evidencias y coapariciones.
- La entrada explícita de auditoría causal.
- La entrada explícita de auditoría de impactos entre personajes.

El puente ejecuta `auditNarrativeCausality` y `auditCharacterConsequencePropagation` antes de integrar los resultados. Después cruza los eventId y exige que las evidencias de cada acontecimiento causal coincidan exactamente con las del nodo del grafo. Los impactos también deben apuntar a un acontecimiento existente en el grafo y en la entrada causal del mismo snapshot.

## Distinciones que conserva

- `causes`, `contributes-to`, `enables` y `prevents` se mantienen como relaciones causales explícitamente anotadas.
- `correlates-with` se contabiliza por separado; nunca se suma como causalidad.
- Los vínculos ambiguos permanecen ambiguos.
- Los impactos entre personajes conservan tipo, dirección, evidencia, parentImpactIds y estado.
- Las cadenas de impactos proceden del auditor de propagación; no se derivan del orden temporal ni de la coaparición.
- Los eventos de otros documentos pueden permanecer en el grafo, pero solo se cruzan los que coinciden con el snapshot auditado.

## Controles

- Proyecto común entre los tres insumos.
- Snapshot causal y snapshot de impactos idénticos en proyecto, documento, revisión y texto.
- Unicidad de eventId en el grafo y en la entrada causal, y de linkId incluso para vínculos ambiguos.
- Coincidencia exacta de evidencia entre cada evento causal y su nodo.
- Existencia de ambos extremos de cada vínculo causal.
- Existencia de cada sourceEventId de impacto en el grafo y la entrada causal.
- IDs de impacto únicos y evidencias validadas por el auditor upstream.

## Pruebas

Se añadió `tests/narrative-event-consequence-bridge.test.mjs` con cuatro grupos:
1. Unión de vínculos causales e impactos a los eventos.
2. Separación de correlación y causalidad.
3. Conservación de anotaciones ambiguas.
4. Rechazo de eventId/evidencia discordantes y snapshots incompatibles.

Los fixtures son sintéticos. No representan datos humanos, anotaciones gold ni validación lingüística real.

## Límites y estado

El puente no descubre causalidad, personajes, consecuencias ni cadenas. Solo conecta anotaciones explícitas previamente auditadas. El orden temporal, la coaparición y la causalidad permanecen como familias de evidencia distintas. No se infieren intenciones, motivaciones ni efectos implícitos.

No se ejecutaron `npm test` ni `npm run typecheck` durante esta actualización. No hay checks de CI reportados en los commits consultados. La validación humana permanece en **0/30 idiomas**.
