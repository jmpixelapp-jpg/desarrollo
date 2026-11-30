# Relaciones agente–acción–objeto en el DAG — 0.12.20

**Área:** 2 — Inteligencia narrativa  
**Módulo:** `action-relation-candidates`  
**Operación:** `narrative-action-relations`  
**Paquete/adaptador:** 0.12.20  
**Extractor de relaciones:** 0.2.0  
**Handlers nativos:** 0.6.0  
**Registro:** 0.3.0 · **Contrato común:** 1.0.0  
**Estado:** implementación, pruebas y CI validadas sobre 887e37e5df93aafda4d3d55b7f95f5b7a202eb76.

## 1. Propósito

Conectar al runner el productor `discoverNarrativeActionRelationCandidates` que ya existía como API directa. La etapa no introduce un clasificador nuevo: compone evidencia del descubrimiento de objetos/acciones y del descubrimiento de sujetos compartidos.

## 2. DAG

```mermaid
flowchart TD
  S[narrative.document-snapshot-set]
  E[narrative.entity-catalog]
  O[narrative.object-catalog + action lexicon + context markers]
  A[object-event-mentions]
  B[shared-subject-candidates]
  C[action-relation-candidates]
  S --> A
  O --> A
  S --> B
  E --> B
  A -->|narrative.object-event-mention-discoveries| C
  B -->|narrative.shared-subject-discoveries| C
  C --> R[narrative.action-relation-candidates]
```

El planificador añade automáticamente los dos prerequisitos cuando se solicita `action-relation-candidates`. Las dos entradas de discovery deben tener `producedBy` del módulo correspondiente, pertenecer al mismo proyecto y cubrir exactamente cada documento/revisión del plan.

## 3. Entrada versionada de sujetos compartidos

Se conserva el artefacto histórico `narrative.shared-subject-candidates` sin alterar su payload. El handler añade en paralelo `narrative.shared-subject-discoveries`, contrato 1.0.0:

```ts
interface NarrativeSharedSubjectDiscoveriesArtifactPayload {
  contractVersion: "1.0.0";
  documents: Array<{
    documentId: string;
    revision: number;
    discovery: {
      findings: EngineFinding<SharedSubjectCandidate>[];
      status: "complete" | "partial";
      warnings: string[];
      omissions: string[];
      processedAnchors: number;
    };
  }>;
}
```

La envoltura guarda diagnósticos completos que la salida antigua de findings no transportaba.

## 4. Composición de relaciones — extractor 0.2.0

La función compara cada propuesta objeto–acción con los predicados del hallazgo de sujeto compartido. Una pareja solo se alinea cuando:
- el tramo del predicado está contenido en la evidencia del candidato objeto–acción;
- el texto del predicado coincide exactamente con la frase de acción tras normalización NFC y comparación insensible a mayúsculas;
- ambos descubrimientos están ligados al mismo snapshot/revisión.

Cada candidato incluye:
- `agentEntityIds` y `agentSurface`;
- `objectId`, `actionPhrase` y `eventKind`;
- `objectEventCandidateId` y `sharedSubjectFindingId` para trazabilidad;
- spans de agente, acción y objeto en offsets UTF-16;
- explicación y limitaciones.

No se atribuye agente por mera proximidad o por mención en otra oración. La salida siempre permanece `candidate` o `ambiguous`.

## 5. Artefacto de salida

ID: `narrative.action-relation-candidates`, scope documents, contrato 1.0.0. Cada documento incluye el `NarrativeActionRelationDiscoveryResult` (extractorVersion 0.2.0, estado complete/partial, candidatos, warnings, omissions y recuento de propuestas sin sujeto compartido alineable).

## 6. Presupuesto y atomicidad

- Candidatos por defecto: 1.000.
- Máximo: 5.000 por invocación, acumulado entre documentos.
- Si el productor de objetos o sujetos está parcial, la relación no se publica como completa.
- Si la etapa de relaciones trunca un documento o agota el presupuesto antes de los siguientes, devuelve `partial` y `artifacts: []`.
- Las propuestas no alineadas se conservan como warnings/omissions y no generan una relación inventada.

## 7. Pruebas agregadas

- Plan schedulable con ambos productores y enlaces de artefactos; bloqueado si falta un requisito (incluida la entidad para sujetos compartidos).
- Composición real con agente, acción y objeto; IDs de origen y evidencias exactas UTF-16.
- No atribución si el personaje aparece solo en otra oración.
- Ambigüedad propagada desde descubrimientos de objeto–acción repetidos.
- Truncamiento del límite por documento y presupuesto acumulado multidocumento, con supresión del artefacto.
- Registro, mapa runtime, capacidades y versionado.

## 8. Límites y siguiente trabajo

- La coincidencia de predicado no demuestra que el objeto sea argumento directo o indirecto ni resuelve estructura sintáctica completa.
- No resuelve pasiva, sujeto elíptico fuera del productor compartido, discurso referido, citas, metáfora, ironía, modalidad ni alcance contextual completo.
- El inventario finito del productor de sujetos compartidos está limitado a es/pt/en. No se declara cobertura integral de esos idiomas ni de los 30 idiomas objetivo.
- Las relaciones siguen siendo candidatas; no confirman roles semánticos, eventos o canon.
- NAR-007, NAR-008 y NAR-021 permanecen parciales. No hay precisión/recobrado, calibración ni benchmarks de libros reales en esta entrega.


## 9. Validación CI


**Validación final CI:** commit `887e37e5df93aafda4d3d55b7f95f5b7a202eb76`. Área 2→3 [#46505356011](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46505356011), success: typecheck/build, Área 2 562/562, Área 3 1016/1016, E2E 15/15. Matriz global [#46505355867](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46505355867), success: typecheck/build, Área 1 659/659, Área 2 562/562, Área 3 1016/1016, E2E 21/21. No se ejecutó npm localmente.
