# Síntesis de continuidad narrativa del proyecto

`narrative-project-continuity-synthesis.ts` reúne cuatro informes ya auditados: cronología global, vínculos de conocimiento con eventos, vínculos de facetas de estado de personajes con eventos y coherencia epistemológica global.

El resultado mantiene los informes originales, comprueba que todos pertenezcan al mismo proyecto y que los vínculos apunten a eventos y relaciones existentes. Calcula indicadores conjuntos y genera una cola de revisión para ciclos temporales, entradas sin evento, facetas sin correspondencia y señales epistemológicas.

No crea relaciones nuevas ni interpreta una relación temporal como causalidad. Las señales no comparables permanecen separadas de las que requieren revisión.


## Integración de consecuencias de personajes

La síntesis acepta opcionalmente `NarrativeEventConsequenceBridgeReport`. Comprueba que cada evento del puente exista en el índice cronológico y conserve el mismo documento; rechaza eventos duplicados e identificadores de impacto ausentes o repetidos. Los impactos se conservan en el informe y sus IDs alimentan `character-consequence-review`. Se calculan eventos con impactos, impactos totales y anotaciones ambiguas. Esta integración no interpreta una consecuencia como causalidad probada ni como atribución semántica confirmada.


## Integración de evolución de identidad entre documentos

La síntesis acepta opcionalmente `NarrativeCrossDocumentCharacterEvolutionReport`. Para cada faceta con `timelineId`, exige correspondencia exacta en el puente cronológico de estados mediante `continuityGroupId`, `timelineId`, `eventId`, tipo, `itemIds`, documento y revisión. Comprueba además que cada evento y documento existan en la cronología global. Cuenta grupos, facetas, correspondencias y facetas ambiguas o pendientes de revisión. No resuelve identidades ni crea correspondencias por nombre o proximidad.


## Contraste de referencias indirectas e identidad de personajes

La síntesis acepta opcionalmente `NarrativeReferenceChainContextReport`. Conserva los contextos y las afirmaciones originales, valida que sigan en estado `not-confirmed` y que mantengan evidencia emparejada. Cuando también se aporta evolución interdocumental, contrasta el `relatedEndpoint.scopedCharacterId` con los miembros de grupos revisados mediante igualdad exacta. Cuenta afirmaciones enlazadas, coincidentes con un grupo, con conflicto de identidad y sin grupo correspondiente. Las afirmaciones permanecen en `reference-chain-identity-review`; no se compara `entityId` como si fuera un ID de personaje, no se resuelve correferencia y no se cambia el estado de identidad.
