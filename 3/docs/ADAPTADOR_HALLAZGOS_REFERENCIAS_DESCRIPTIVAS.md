# Adaptador de hallazgos para referencias descriptivas ambiguas

**Módulo:** `src/narrative-descriptive-finding-adapter.ts`  
**Versión:** 0.1.0  
**Taxonomía editorial:** 1.1.0  
**Salida:** `EngineFinding<EditorialFindingValue>[]`.

## Responsabilidad

Convierte referencias descriptivas ambiguas, previamente cotejadas con perfiles aprobados por Carpeta 2, en hallazgos editoriales candidatos. No vuelve a extraer descripciones ni aprueba perfiles.

## Política de conversión

- `ambiguous`: produce un hallazgo `candidate/unreviewed` de ambigüedad referencial.
- `candidate` con un único perfil: no se presenta como defecto; se contabiliza como omitido del listado de problemas.
- La evidencia de la mención actual se conserva en `finding.evidence`.
- La evidencia histórica de cada perfil se conserva separadamente en `finding.value.relatedEvidence`, con `relationKind: approved-profile-source`, el ID de revisión y el timestamp de aprobación original.
- Ninguna identidad se confirma ni se promueve automáticamente a `supported`.

## Evidencia multi-documento

La taxonomía 1.1.0 incorpora `createEditorialFindingAcrossSnapshots(primarySnapshot, relatedSnapshots, input)` y conserva `sourceTimestamp` cuando el productor aporta la fecha de aprobación. La fábrica valida cada evidencia relacionada contra el documento y revisión exactos, exige el mismo proyecto, comprueba offsets UTF-16 y extractos literales, limita snapshots/evidencias y rechaza referencias duplicadas.

La fábrica original `createEditorialFinding(snapshot, input)` conserva su semántica estricta de un solo snapshot. La nueva capacidad es aditiva.

## Pruebas

Diez pruebas del adaptador cubren ambigüedad, candidato único, evidencia histórica ausente o alterada, identidad de entidades, contadores, procedencia, parcialidad, determinismo e inmutabilidad. La taxonomía incorpora pruebas adicionales para la fábrica multi-snapshot.
