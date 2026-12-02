# Trazabilidad documental de candidatos pronominales — COMPRENSIÓN-30

Fecha: 2026-12-02

## Objetivo

La continuidad documental ya agrupaba menciones por `entityId` upstream entre documentos. El nuevo módulo `src/narrative-pronoun-document-trail.ts` hace visible esa secuencia desde cada candidato pronominal local, sin convertir las menciones de otros documentos en antecedentes automáticos.

## API

`buildNarrativePronounDocumentTrails({ continuity, references })`

Por candidato devuelve:

- `candidateMentionVerified`: indica si la mención nominal del candidato coincide exactamente con una aparición del informe de continuidad (proyecto, documento, revisión, offsets y fragmento).
- `occurrences`: apariciones ordenadas por el orden documental recibido.
- `relationToCandidateDocument`: `earlier-document`, `same-document` o `later-document`.
- contadores de apariciones y documentos distintos, además del estado de identidad upstream no verificada.

Se validan IDs duplicados, evidencia y rangos, pertenencia al proyecto, coherencia de revisiones y la correspondencia entre documento y orden.

## Lo que no hace

- No añade candidatos procedentes de otros documentos.
- No enlaza un pronombre actual con una mención de otro documento.
- No resuelve alias, nombres alternativos ni identidad de personajes.
- No interpreta cronología a partir del contenido ni de fechas.
- No confirma correferencia ni selecciona un antecedente.

El rastro es contexto longitudinal para revisión. Todas las salidas mantienen `resolutionStatus: not-confirmed`.

## Pruebas

Se añadió `tests/narrative-pronoun-document-trail.test.mjs` con fixtures sintéticos originales:
- historial con documentos anteriores, actual y posteriores;
- ejecución estructural repetida para los 30 códigos de idioma;
- rechazo de proyecto ajeno y de `findingId` duplicado;
- ausencia de historial cuando la evidencia candidata no coincide exactamente.

Los marcadores del test no son frases, pronombres reales, anotaciones lingüísticas ni datos humanos. La cobertura de 30 códigos comprueba preservación estructural, no comprensión lingüística.

## Estado de validación

No se ejecutaron `npm test` ni `npm run typecheck` durante esta actualización. CI no se considera aprobado sin un resultado verificable. La validación semántica humana permanece en **0/30 idiomas**.
