# Propuesta: evidencia multi-documento para hallazgos editoriales

**Estado:** diseño pendiente de aprobación e implementación  
**Área:** Carpeta 3  
**Motivación:** integrar referencias descriptivas cuyo perfil aprobado está respaldado por otra revisión o documento.

## Problema actual

`createEditorialFinding(snapshot, input)` valida que toda evidencia del hallazgo pertenezca al mismo proyecto, documento y revisión del snapshot recibido. Esta garantía es correcta para auditorías locales y evita mezclar offsets de revisiones distintas.

El adaptador de referencias descriptivas de Carpeta 2 devuelve dos clases de evidencia:

1. Evidencia primaria de la mención en el documento/revisión actual.
2. Evidencia histórica del perfil descriptivo aprobado, que puede pertenecer a otro documento o revisión.

No es correcto pasar la evidencia histórica como si perteneciera al snapshot actual. Tampoco es correcto descartarla o convertirla en una cita textual sin procedencia verificable. Por eso no se crea todavía un adaptador que convierta esas referencias en `EngineFinding` ordinarios.

## Modelo propuesto

Mantener dos grupos explícitos:

- `evidence`: evidencia primaria del documento/revisión auditado, compatible con el contrato actual.
- `relatedEvidence`: evidencias vinculadas a otros documentos/revisiones del mismo proyecto, cada una con su propia identidad y rango UTF-16.

Cada evidencia relacionada debe incluir:

- `projectId`, `documentId`, `revision`.
- `start`, `end`, `excerpt`.
- `relationKind` (por ejemplo, `approved-profile-source`, `previous-revision`, `cross-document-reference`).
- `sourceFindingId` o `sourceProfileId` estable.

## Validación requerida

Una fábrica nueva, por ejemplo `createEditorialFindingAcrossSnapshots(primarySnapshot, relatedSnapshots, input)`, debe:

1. Exigir que todas las instantáneas pertenezcan al mismo proyecto.
2. Resolver cada evidencia relacionada contra una instantánea exacta por `documentId + revision`.
3. Validar offsets UTF-16, límites de pares sustitutos y extracto literal.
4. Rechazar revisiones ausentes, snapshots duplicados y evidencia huérfana.
5. Mantener la evidencia primaria separada de la relacionada en el resultado.
6. Aplicar límites de cantidad de snapshots, evidencia y unidades de texto.
7. Mantener `candidate/unreviewed` cuando la relación de identidad todavía no esté confirmada.

## Compatibilidad y migración

- No cambiar la semántica de `createEditorialFinding` ni relajar su validación actual.
- Introducir la nueva forma de manera aditiva y versionada.
- Mantener los hallazgos locales existentes sin `relatedEvidence` cuando no corresponda.
- Añadir pruebas de revisión histórica, libro multi-documento, revisión obsoleta, proyecto cruzado, offsets inválidos, evidencia duplicada y referencias ambiguas.
- La interfaz debe mostrar claramente qué evidencia pertenece al documento actual y cuál respalda un perfil o acontecimiento relacionado.

## Consumidores previstos

- Referencias descriptivas vinculadas a perfiles aprobados históricamente.
- Continuidad de personajes entre capítulos/documentos.
- Consecuencias, promesas y pistas que se preparan o resuelven en otro capítulo.
- Coherencia global de libros multi-documento.

## Decisión pendiente

No implementar este cambio solo para desbloquear referencias descriptivas. Primero debe acordarse el contrato común de evidencia y su versión. Hasta entonces, el adaptador de referencias descriptivas conserva sus dos evidencias y estados en su propio resultado tipado, sin convertirlos en un hallazgo que pierda procedencia.
