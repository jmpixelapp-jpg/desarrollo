# Auditoría de identidad y continuidad entre documentos — COMPRENSIÓN-30

Fecha: 2026-12-02
Ámbito: exclusivamente `3/` (COMPRENSIÓN-30).
Naturaleza: auditoría estática del código y de las pruebas existentes; no se ejecutó CI en esta revisión.

## Estado verificado

Se revisaron:

- `src/narrative-pronoun-antecedent-adapter.ts`
- `src/narrative-document-continuity.ts`
- `src/narrative-pronoun-continuity-context.ts`
- `src/narrative-pronoun-event-context.ts`
- `tests/narrative-pronoun-antecedent-adapter.test.mjs`
- `tests/narrative-document-continuity.test.mjs`
- `tests/narrative-pronoun-continuity-context.test.mjs`

Los controles ya presentes son relevantes: evidencia literal ligada a proyecto/documento/revisión, offsets UTF-16, rechazo de rangos solapados, separación de IDs distintos aunque la forma superficial coincida, exclusión de menciones ambiguas, conservación de candidatos pronominales ambiguos/no resueltos y etiqueta explícita `upstream-id-unverified`. La variación de nombres no se eleva a alias confirmado.

## Hallazgos y límites reales

1. **La continuidad no descubre identidad.** `analyzeNarrativeDocumentContinuity` agrupa por `entityId` recibido. Si el productor asigna el mismo ID a dos personas distintas, la carpeta 3 no puede detectarlo con el contrato actual.
2. **La variación de forma no resuelve alias.** El módulo expone `multiple-forms-unverified`, pero no puede decidir si «Ana» y «Eva» son alias, error de atribución, cambio de nombre o personas distintas.
3. **No hay contradicción biográfica verificable en el contrato.** Las menciones aportan ID, clase, estado y fragmento literal; no aportan afirmaciones estructuradas comparables como edad, parentesco, profesión o atributos persistentes. No se debe inventar una contradicción a partir de nombres o proximidad.
4. **La referencia pronominal sigue sin resolverse.** El adaptador conserva candidatos del productor y marca compatibilidad gramatical como `not-assessed`; el contexto de continuidad añade recurrencia exacta, pero no demuestra que ese personaje sea el antecedente.
5. **El contexto de acontecimiento solo registra co-localización.** No debe interpretarse como rol semántico, agente, paciente ni antecedente.

## Decisión técnica

No se cambia el algoritmo para fingir una capacidad que el contrato no contiene. Tampoco se fusionan entidades por coincidencia de nombre ni se confirman alias por variación superficial.

La próxima ampliación correcta dentro de `3/` es introducir un contrato explícito de **afirmaciones de identidad con evidencia textual** (claim + entidad candidata + fragmento literal + documento/revisión + estado de apoyo/ambigüedad + procedencia), y después un comparador conservador entre afirmaciones de la misma identidad upstream. El comparador deberá:

- comparar solo atributos compatibles y explícitos;
- distinguir contradicción, compatibilidad, ausencia de información y ambigüedad;
- conservar ambos fragmentos y sus offsets exactos;
- no inferir equivalencia de alias;
- no fusionar IDs;
- no convertir ausencia de mención en negación;
- marcar conflicto de atribución como pendiente de revisión, nunca como contradicción confirmada automáticamente.

Antes de implementar el comparador, se debe fijar el vocabulario mínimo de atributos y comprobar que el productor de menciones puede suministrar evidencia de afirmaciones, sin cambiar la responsabilidad de `3/` ni duplicar adquisición de datos.

## Validación y honestidad de métricas

Esta auditoría no ejecuta ni acredita pruebas nuevas. Los tests revisados son fixtures sintéticos originales. No representan corpus humanos ni validación por hablantes. La comprensión humana validada permanece **0/30** hasta que existan evaluaciones lingüísticas humanas documentadas para cada idioma.

## Siguiente tarea

Diseñar y probar el contrato de afirmaciones explícitas de identidad y sus estados de evidencia. Mantener fuera del alcance la resolución automática de alias y la confirmación automática de correferencia.


## Actualización de implementación — 2026-12-02

Se implementó el primer contrato ejecutable en `src/narrative-identity-claim-audit.ts`, se exportó desde `src/index.ts` y se añadieron pruebas en `tests/narrative-identity-claim-audit.test.mjs`. La especificación está en `docs/CONTRATO_AFIRMACIONES_IDENTIDAD_0.1.0.md`.

El comparador valida cada fragmento contra el snapshot exacto, agrupa por identidad y atributo upstream, compara solo afirmaciones apoyadas entre documentos distintos, excluye pares ambiguos y emite `conflict-candidate` con `requires-human-review`. La normalización se limita a NFC, espacios exteriores y minúsculas; no interpreta equivalencia semántica.

**Verificación pendiente:** no se ejecutó `npm test` ni `npm run typecheck` en un entorno de ejecución del repositorio durante esta sesión. GitHub no reportó checks de estado para el commit consultado. Por tanto, la implementación está publicada, pero todavía no se declara CI aprobada.
