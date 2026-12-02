# Índice global de contexto de historia — COMPRENSIÓN-30

Fecha: 2026-12-02

## Implementación

Se añadió `src/narrative-storyline-context.ts`, exportado desde `src/index.ts`.

API: `buildNarrativeStorylineContext`.

Entradas:
- `NarrativeEventContextGraphReport`: eventos, coapariciones y relaciones temporales candidatas.
- `NarrativeEventConsequenceBridgeReport`: vínculos causales e impactos de personajes ya auditados.

Salida:
- Nodos de evento con IDs de conexiones entrantes/salientes.
- Índice de entidades/personajes que coaparecen en eventos.
- Relaciones temporales en una colección independiente.
- Relaciones causales en otra colección independiente.
- Impactos entre personajes con su evidencia, estado y enlaces parentales.

## Separaciones semánticas obligatorias

1. Temporalidad: conserva el tipo de relación y su estado candidato/ambiguo.
2. Causalidad: solo llega desde el puente de anotaciones explícitas auditadas.
3. Correlación: se conserva como tipo separado y no cuenta como causa.
4. Coaparición: solo registra presencia conjunta en evidencia; no asigna agente, paciente ni función.
5. Impacto: conserva dirección fuente/destino y clase upstream, sin inferir intención o consecuencias implícitas.
6. Identidad: los IDs de personaje se etiquetan como upstream no verificados.

El módulo valida proyecto, unicidad de eventId/linkId/impactId, existencia de extremos y coincidencia exacta de evidencia de eventos entre el grafo y el puente. También comprueba que las evidencias temporales, causales y de impacto pertenezcan al proyecto.

## Pruebas

Se añadió `tests/narrative-storyline-context.test.mjs` con cinco grupos:
- Ensamblaje de conexiones temporales y causales sin confundirlas.
- Índice de personajes y extremos de impactos.
- Conservación de temporalidad e impactos ambiguos.
- Rechazo de extremos inexistentes y evidencia discordante.
- Rechazo de identificadores duplicados.

Los fixtures son datos sintéticos estructurales, no ejemplos lingüísticos naturales ni anotaciones gold.

## Estado de validación

No se ejecutaron `npm test` ni `npm run typecheck` durante esta actualización. No se afirma que compile ni que las pruebas pasen. La validación humana de comprensión sigue en **0/30 idiomas**.

## Próximo paso

Extender el índice a varios documentos/snapshots de una misma obra. Esa capa deberá exigir procedencia explícita de cada documento y evitar mezclar revisiones distintas como si fueran una única cronología.
