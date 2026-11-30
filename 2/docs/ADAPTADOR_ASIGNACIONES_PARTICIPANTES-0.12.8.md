# Adaptador de asignaciones de participantes de diálogo — 0.12.8

**Paquete/adaptador:** 0.12.8  
**Adaptador de proyección:** 0.1.0  
**Wire contract:** 1.0.0  
**Contrato común:** 1.0.0, sin cambios  
**Estado:** implementación y 14 pruebas unitarias declaradas; CI del paquete 0.12.8 pendiente.

## 1. Propósito

La capa upstream `resolveNarrativeDialogueParticipants` devuelve un resultado por documento. Antes, el host debía copiar manualmente los campos del resultado a `narrative.dialogue-participant-assignments`. Esta duplicación hacía fácil mezclar revisiones, omitir el estado de truncamiento o alterar offsets al construir el envelope.

Se añade la API pública:

`adaptNarrativeDialogueParticipantResolution(input)`

El adaptador recibe el snapshot exacto y el resultado serializable del productor por documento. Valida los campos que necesita el puente, reduce la salida a un envelope versionado y conserva los estados de límite. No ejecuta el productor, no vuelve a detectar intervenciones, hablantes, destinatarios ni pronombres, y no decide correferencia.

## 2. Uso en el host

El host ejecuta su productor de participantes y entrega el resultado real a esta función:

```ts
const participantPayload = adaptNarrativeDialogueParticipantResolution({
  documents: [{
    snapshot: currentDocumentSnapshot,
    result: producerResult
  }]
});

const initialArtifact = {
  artifactId: "narrative.dialogue-participant-assignments",
  projectId: currentDocumentSnapshot.projectId,
  documentRevisions: {
    [currentDocumentSnapshot.documentId]: currentDocumentSnapshot.revision
  },
  payload: participantPayload
};
```

Para varios documentos, añade una entrada `{ snapshot, result }` por documento. El adaptador conserva el orden de entrada y exige documentIds únicos y un solo projectId en el lote.

El resultado de `resolveNarrativeDialogueParticipants` se pasa como `unknown` en la frontera para validar la forma real del payload, no como un objeto ya afirmado por el tipo local del host.

## 3. Contrato de salida

El envelope emitido tiene esta forma:

```ts
{
  producer: "narrative-dialogue-participant-resolution",
  contractVersion: "1.0.0",
  documents: [{
    documentId: string,
    revision: number,
    status: "complete" | "limit-reached",
    processedInterventions: number,
    assignments: [{
      id: string,
      projectId: string,
      documentId: string,
      revision: number,
      participantSource:
        | "direct-dialogue"
        | "narrator-reported"
        | "unresolved",
      reviewStatus: "candidate",
      unresolvedPronounReferences: [{
        role: "speaker" | "addressee",
        pronoun: string,
        evidence: {
          documentId: string,
          revision: number,
          start: number,
          end: number,
          excerpt: string
        },
        resolutionStatus: "unresolved"
      }]
    }]
  }]
}
```

Los detalles de candidatos a hablante/destinatario, verbos de habla e intervenciones no se copian al envelope: el consumidor pronominal de Área 2 no los necesita. El adaptador comprueba que las colecciones de esos candidatos sean listas acotadas de objetos planos, pero no interpreta sus campos descartados.

## 4. Validaciones

### Identidad y cobertura
- Snapshot válido según el contrato de Área 2.
- Uno y solo un resultado por documentId.
- DocumentIds únicos.
- Todos los snapshots del lote pertenecen al mismo proyecto.
- Cada asignación corresponde al projectId, documentId y revision del snapshot.
- IDs de asignación e IDs de intervención únicos por documento.

### Resultado del productor
- Objeto plano con los campos `assignments`, `status` y `processedInterventions`.
- `status` solo puede ser `complete` o `limit-reached`.
- `processedInterventions` debe ser entero no negativo y coincidir con el número de asignaciones devueltas.
- Cada asignación contiene la estructura esperada por el contrato inspeccionado.
- `reviewStatus` debe ser `candidate`.
- `participantSource` se limita a `direct-dialogue`, `narrator-reported` o `unresolved`.

### Referencias pronominales
- Solo se acepta `unresolvedPronounReferences` bajo asignaciones `narrator-reported`.
- Rol limitado a `speaker`/ `addressee`.
- Estado exactamente `unresolved`.
- Evidencia ligada al mismo documento/revisión.
- Offsets UTF-16 enteros, dentro de los límites, y excerpt igual al slice literal del snapshot.
- No se aceptan spans repetidos entre asignaciones.

### Límites agregados
- Máximo 1.000 snapshots por llamada.
- Máximo 5.000 asignaciones por documento.
- Máximo 50.000 asignaciones en el lote.
- Máximo 5.000 referencias pronominales por documento.
- Máximo 50.000 referencias pronominales en el lote.
- Máximo 10.000 candidatos por colección de hablante/destinatario y asignación.

Los límites globales se acumulan a través de todos los documentos/asignaciones; no se reinician por intervención.

## 5. Semántica de origen

El productor puede detectar referencias dentro de asignaciones de origen distinto:

- `narrator-reported`: las referencias unresolved pueden pasar a la resolución de antecedentes.
- `direct-dialogue`: no se usan pronombres de la intervención para inferir el participante de la narración.
- `unresolved`: el origen no es suficientemente claro; no se le atribuye un rol.

El adaptador conserva los tres valores de `participantSource`; el handler de Área 2 vuelve a exigir que las referencias no resueltas pertenezcan exclusivamente a `narrator-reported`.

## 6. Atomicidad y estados

El envelope conserva `status: limit-reached`. El handler de Área 2 lo traduce a resultado parcial y no publica un artefacto pronominal completo. Un input incoherente, una revisión obsoleta, un span duplicado o un límite absoluto excedido se rechaza antes de crear el artefacto.

El adaptador no altera el resultado del productor ni el snapshot. La salida es un nuevo objeto serializable, con listas y registros congelados.

## 7. Procedencia y límites

El adaptador no importa código de otras carpetas y no llama a `resolveNarrativeDialogueParticipants`; esa ejecución sigue siendo responsabilidad del host. El host debe conservar la identidad y versión del proceso productor y suministrar su resultado real.

El runner actual reconfirma `narrative-dialogue-participant-resolution`, pero registra los artefactos iniciales como `producedBy: "caller"`. Por tanto, el contrato de envelope y la verificación de evidencia no constituyen atestación criptográfica del productor. Para autenticarlo habrá que coordinar una ampliación del contrato/runner o una atestación verificable en el host.

## 8. Pruebas

`tests/dialogue-participant-assignments-adapter.test.mjs` contiene **14 pruebas** para:
- proyección del resultado al envelope wire 1.0.0;
- preservación de `limit-reached`;
- aislamiento de proyectos/documentos/revisiones;
- exclusión de roles provenientes de `direct-dialogue` y `unresolved`;
- evidencia stale, alterada, vacía o fuera de límites;
- IDs/span duplicados;
- estados y campos no admitidos;
- contador processedInterventions;
- límites agregados entre asignaciones y snapshots;
- arrays dispersos/getters;
- inmutabilidad de entradas.

**La suite completa de 0.12.8 aún requiere ejecución CI.** La última versión previamente validada fue 0.12.7; sus resultados no se presentan como validación de esta nueva versión.
