# Integración de decisiones, acciones, impactos y conocimiento por acontecimiento

Versión 0.1.0 — 2026-12-02 — COMPRENSIÓN-30

## API
`integrateNarrativeEventCharacterState({ eventChains, epistemicBridge, goalDecisionReports, actionReports, consequenceImpacts })`

## Composición
- Observaciones epistemológicas: enlace por evidencia exacta al nodo de acontecimiento.
- Señales de objetivos/decisiones: cada evidencia de señal se enlaza por coincidencia exacta.
- Revisiones de acciones: cada evidencia se enlaza por coincidencia exacta.
- Impactos entre personajes: se enlazan mediante el `sourceEventId` explícito del impacto, conservando su evidencia propia, que puede corresponder a otro tramo del mismo documento.

Cada faceta conserva IDs, personajes, línea temporal cuando está disponible, clasificación, estado y evidencia.

## Seguridad interpretativa
La co-localización de conocimiento, decisiones y acciones en un acontecimiento no demuestra que una decisión cause aprendizaje ni que el conocimiento cause una acción. Un impacto solo se asocia al evento que su anotación identifica expresamente como `sourceEventId`; no se deduce ese vínculo por proximidad textual. Las señales upstream siguen siendo revisión requerida. No se resuelve identidad entre documentos ni se deduce causalidad adicional.

## Salidas y cobertura
El informe ofrece facetas por evento, IDs de observaciones de conocimiento e impactos, elementos sin enlace y contadores por tipo. Los informes de acciones y objetivos/decisiones solo exponen ciertos elementos en sus salidas; este puente no reconstruye datos que esos informes no proporcionan.

## Pruebas
Ocho grupos con fixtures originales `fixtureOrigin: "synthetic_test"`: composición de cuatro facetas, evidencia sin correspondencia, ausencia de enlace por proximidad, ambigüedad, proyecto incompatible, eventos duplicados, evento fuente inexistente e impactos duplicados. No se han ejecutado.
