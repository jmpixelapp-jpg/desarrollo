# Propuesta: evidencia multi-documento para hallazgos editoriales

**Estado:** implementado de forma aditiva en la taxonomía editorial 1.1.0  
**Área:** Carpeta 3  
**Motivación:** integrar referencias descriptivas cuyo perfil aprobado está respaldado por otra revisión o documento.

## Problema actual

`createEditorialFinding(snapshot, input)` valida que toda evidencia del hallazgo pertenezca al mismo proyecto, documento y revisión del snapshot recibido. Esta garantía es correcta para auditorías locales y evita mezclar offsets de revisiones distintas.

El adaptador de referencias descriptivas de Carpeta 2 devuelve dos clases de evidencia:

1. Evidencia primaria de la mención en el documento/revisión actual.
2. Evidencia histórica del perfil descriptivo aprobado, que puede pertenecer a otro documento o revisión.

No es correcto pasar la evidencia histórica como si perteneciera al snapshot actual ni descartarla. Por eso la conversión se pospuso hasta implementar una fábrica que valide snapshots relacionados; esa fábrica y el adaptador descriptivo ya están implementados en la taxonomía 1.1.0.

## Modelo implementado

Mantener dos grupos explícitos:

- `evidence`: evidencia primaria del documento/revisión auditado, compatible con el contrato actual.
- `relatedEvidence`: evidencias vinculadas a otros documentos/revisiones del mismo proyecto, cada una con su propia identidad y rango UTF-16.

Cada evidencia relacionada debe incluir:

- `projectId`, `documentId`, `revision`.
- `start`, `end`, `excerpt`.
- `relationKind` (por ejemplo, `approved-profile-source`, `previous-revision`, `cross-document-reference`).
- `sourceFindingId` o `sourceProfileId` estable.
- `sourceTimestamp` opcional para preservar fechas de revisión/aprobación.

## Validación requerida

La fábrica `createEditorialFindingAcrossSnapshots(primarySnapshot, relatedSnapshots, input)` implementa estas garantías:

1. Exigir que todas las instantáneas pertenezcan al mismo proyecto.
2. Resolver cada evidencia relacionada contra una instantánea exacta por `documentId + revision`.
3. Validar offsets UTF-16, límites de pares sustitutos y extracto literal.
4. Rechazar revisiones ausentes, snapshots duplicados y evidencia huérfana.
5. Mantener la evidencia primaria separada de la relacionada en el resultado.
6. Aplicar límites de cantidad de snapshots, evidencia y unidades de texto.
7. Mantener `candidate/unreviewed` cuando la relación de identidad todavía no esté confirmada.

## Compatibilidad y migración

- No cambiar la semántica de `createEditorialFinding` ni relajar su validación actual.
- Se introdujo la nueva forma de manera aditiva y versionada: `EDITORIAL_FINDING_TAXONOMY_VERSION = 1.1.0`.
- Mantener los hallazgos locales existentes sin `relatedEvidence` cuando no corresponda.
- Se añadieron pruebas de revisión histórica, snapshot ausente, revisión obsoleta, proyecto cruzado, offsets inválidos, evidencia duplicada y compatibilidad con la fábrica original.
- La interfaz debe mostrar claramente qué evidencia pertenece al documento actual y cuál respalda un perfil o acontecimiento relacionado.

## Consumidores previstos

- Referencias descriptivas vinculadas a perfiles aprobados históricamente.
- Continuidad de personajes entre capítulos/documentos.
- Consecuencias, promesas y pistas que se preparan o resuelven en otro capítulo.
- Coherencia global de libros multi-documento.

## Resultado

La taxonomía 1.1.0 conserva `evidence` primaria y añade `value.relatedEvidence`. La fábrica original sigue validando un único snapshot; la nueva fábrica valida evidencias relacionadas contra snapshots explícitos. El adaptador `narrative-descriptive-finding-adapter.ts` convierte referencias ambiguas a hallazgos editoriales sin perder la procedencia de los perfiles históricos. Los candidatos únicos siguen fuera del listado de defectos.
