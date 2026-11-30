# Interoperabilidad de diálogo y antecedentes pronominales — 0.12.8

**Paquete:** 0.12.8  
**Wire contract:** 1.0.0  
**Adaptador de proyección:** 0.1.0  
**Handler set:** 0.3.0  
**Contrato común:** 1.0.0, sin cambios

## 1. Del resultado del productor al DAG

Área 2 incorpora `adaptNarrativeDialogueParticipantResolution`. Ya no es necesario que el host copie manualmente cada assignment al envelope. Debe pasar el snapshot exacto y el resultado real del productor:

```ts
const payload = adaptNarrativeDialogueParticipantResolution({
  documents: [{ snapshot, result: participantResolutionResult }]
});
```

Para lotes multi-documento, entrega una entrada por snapshot y resultado. Todos los snapshots del lote deben pertenecer al mismo proyecto; cada documentId debe ser único y la revisión de cada assignment debe coincidir con el snapshot.

El helper no ejecuta `resolveNarrativeDialogueParticipants`, no importa su implementación y no detecta pronombres. Solo valida y proyecta el resultado que el host le proporciona.

## 2. Wire contract 1.0.0

ArtifactId: `narrative.dialogue-participant-assignments`  
Producer ID: `narrative-dialogue-participant-resolution`  
Contract version: `1.0.0`

El envelope conserva, por documento:
- documentId y revision;
- status `complete` o `limit-reached`;
- processedInterventions;
- assignments con id, proyecto, documento, revisión, participantSource, reviewStatus y refs unresolved.

La proyección descarta los detalles de los candidatos nominales de speaker/addressee porque el extractor pronominal de Área 2 no los utiliza. La función comprueba que esas colecciones sean arrays acotados de objetos planos, pero no recalcula nombres ni roles.

## 3. Reglas semánticas

- Solo `participantSource: narrator-reported` puede transportar referencias pronominales de rol.
- `direct-dialogue` y `unresolved` no se usan para inferir un rol a partir de la forma pronominal.
- El rol `speaker`/`addressee` es el que ya entregó el productor.
- Cada referencia debe permanecer `resolutionStatus: unresolved`.
- La evidencia debe coincidir exactamente con el snapshot y revisión, usando offsets UTF-16.
- El handler calcula candidatos nominales anteriores dentro de sus límites; nunca confirma correferencia.

## 4. Atomicidad y límites

Se rechazan documentos/proyectos/revisiones discordantes, IDs o spans repetidos, referencias bajo una fuente no admitida, arrays dispersos, getters, evidence stale/alterada y contadores inconsistentes.

Límites:
- 1.000 documentos.
- 5.000 asignaciones por documento / 50.000 por lote.
- 5.000 referencias por documento / 50.000 por lote.
- 10.000 candidatos por lista de participante/asignación.

Si el productor informa `limit-reached`, el envelope conserva ese estado; el handler responde `partial` sin emitir un artefacto pronominal que parezca completo.

## 5. Procedencia

El helper no autentica el productor. El runner reconfirma el ID de dependencia externa, pero clasifica el artefacto inicial como `producedBy: caller`. El host debe garantizar que el resultado procede del módulo correcto y versionado. Una atestación criptográfica o productor verificable requiere una extensión coordinada posterior.

## 6. Pruebas

Se añaden 14 pruebas de proyección: envelope wire, preservación de limit-reached, identidad multi-documento, filtros de origen, evidencia obsoleta/alterada/fuera de rango, IDs y spans duplicados, estados, contador processedInterventions, límites agregados, getters/arrays sparse e inmutabilidad.

CI de 0.12.8 está pendiente. La versión 0.12.7 anterior había pasado las suites e integración cruzada; esos resultados no acreditan automáticamente esta versión.
