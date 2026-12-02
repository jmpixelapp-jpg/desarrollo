# Contexto de cadenas de referencias entre documentos

Versión 0.1.0 — 2026-12-02 — COMPRENSIÓN-30

## Objetivo
Conectar hallazgos pronominales y descriptivos con relaciones indirectas que ya fueron anotadas y verificadas en sus extremos. Esta capa permite consultar qué documentos y afirmaciones están vinculados a un candidato concreto.

## Implementación
Módulo: `src/narrative-reference-chain-context.ts`

Función pública:
`buildNarrativeReferenceChainContext({ referenceContext, indirectContinuity })`

La integración:
- exige que ambos informes pertenezcan al mismo proyecto y versión;
- enlaza solo cuando coincide exactamente el `entityId` del candidato con un extremo de la relación;
- exige que el documento de ese extremo figure en el contexto pronominal/descriptivo;
- conserva ID de afirmación, anotación, tipo y estado de relación;
- conserva evidencia exacta de ambos extremos y sus estados de continuidad;
- expone los documentos relacionados sin construir inferencias nuevas.

## Estados
- `no-linked-indirect-claims`: no hay afirmaciones que satisfagan ambos criterios de enlace.
- `linked-indirect-claims`: hay relaciones anotadas no ambiguas y sin conflicto de identidad.
- `ambiguous-indirect-claims`: al menos una relación vinculada está anotada como ambigua.
- `identity-conflict-context`: el contexto o cualquiera de los extremos enlazados tiene conflicto de identidad.

## Garantías y límites
La integración no descubre relaciones, no enlaza por similitud de nombres o superficies, no convierte asociación en identidad, correferencia, causalidad o cronología y no resuelve afirmaciones. Todos los resultados permanecen `not-confirmed`. Un documento relacionado solo indica el alcance de una anotación upstream.

## Pruebas
Se añadieron 9 grupos de pruebas con fixtures sintéticos originales. No se han ejecutado en este entorno. No se incorporaron corpus ni textos de terceros.
