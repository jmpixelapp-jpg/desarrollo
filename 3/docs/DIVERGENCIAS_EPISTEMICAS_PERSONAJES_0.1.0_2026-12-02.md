# Divergencias epistemológicas entre personajes

Versión 0.1.0 — 2026-12-02 — COMPRENSIÓN-30

## API
`auditNarrativeEpistemicDivergence(input)` compara las últimas anotaciones por personaje para un mismo `knowledgeId` y `timelineId`, usando orden editorial explícito y continuidad de identidad declarada.

## Resultados
- `epistemic-classification-differs`: difieren etiquetas como fact, rumor, suspicion o deception.
- `event-stance-differs`: difiere el tipo de evento anotado.
- `ambiguous-observation`: una observación es ambigua o tiene empate temporal.
- `identity-conflict`: alguno de los grupos está en conflicto.
Solo los dos primeros generan `review-required`; ambigüedad y conflicto quedan `not-comparable`.

## Salvaguardas
Los IDs compartidos son decisión de anotación, no equivalencia semántica inferida. Solo se compara la última observación según orden editorial declarado. Las diferencias no prueban una contradicción factual ni identifican quién tiene razón. La ausencia de evento no prueba desconocimiento. Evidencia exacta revalidada contra snapshot.

## Pruebas
Siete grupos con textos sintéticos originales; no se incorpora corpus ni contenido de terceros.

## Limitaciones
No analiza lenguaje libre, no autentica anotaciones ni revisores y no constituye validación humana de comprensión en los 30 idiomas. Build, typecheck y ejecución de pruebas pendientes.
