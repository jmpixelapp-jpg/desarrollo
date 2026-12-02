# Contexto descriptivo-pronominal interdocumental — COMPRENSIÓN-30

Fecha: 2026-12-02

## API

`buildNarrativeCrossDocumentReferenceContext({ snapshots, descriptive, pronouns, work, continuity, bindings })`

Cruza dos rastros ya existentes:
- `NarrativeDescriptiveReferenceTrailReport`: menciones descriptivas por documento.
- `NarrativePronounDocumentTrailReport`: apariciones longitudinales de candidatos pronominales.

La conexión entre un `entityId` upstream y un grupo de continuidad se declara mediante `{ entityId, continuityGroupId }`. No se empareja por nombre, etiqueta, similitud o proximidad.

## Reglas de integración

- Todos los informes y snapshots deben pertenecer al mismo proyecto y versión de contrato.
- Las evidencias de las menciones descriptivas y apariciones pronominales se validan contra snapshots exactos.
- La mención candidata local debe estar verificada exactamente en el documento del pronombre.
- El grupo enlazado debe incluir el documento y revisión de la mención candidata y de cada aparición descriptiva que se incorpora.
- Las apariciones descriptivas se limitan a documentos distintos del documento del pronombre.
- Se conservan las anotaciones ambiguas.
- Los grupos `reviewed-continuity`, `unlinked` e `identity-conflict` producen estados distintos.

## Límites semánticos

Un grupo de continuidad revisado proporciona contexto documental, no demuestra que el pronombre tenga como antecedente una descripción de otro documento. Las menciones de otros documentos nunca se añaden como antecedentes pronominales nuevos.

Los IDs upstream se enlazan únicamente por binding explícito. No se infiere correferencia, equivalencia semántica entre descripciones, traducción, alias ni identidad. Los resultados permanecen `not-confirmed`; no fusionan personajes ni resuelven pronombres.

## Pruebas

Siete grupos de pruebas sintéticas originales:
1. Cruce mediante binding explícito y grupo revisado.
2. Conservación de menciones descriptivas ambiguas.
3. Diferenciación de grupos no enlazados y conflictivos.
4. Rechazo de bindings ausentes.
5. Rechazo de evidencia que no coincide con el snapshot.
6. Rechazo de grupos que no incluyen el documento de la mención candidata.
7. Rechazo de candidatos sin verificación exacta de su mención.

Los fixtures son generados para pruebas; no son corpus auténtico ni validación humana de los idiomas.

## Validación pendiente

No se han ejecutado build, typecheck ni pruebas. La validación humana de comprensión sigue en 0/30 idiomas.
