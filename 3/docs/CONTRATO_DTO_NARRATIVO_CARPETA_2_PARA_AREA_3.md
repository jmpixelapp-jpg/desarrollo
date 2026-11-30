# Contrato de datos narrativos requerido para conectar Carpeta 2 → Carpeta 3

**Fecha:** 2026-11-30  
**Propietario de este documento:** Carpeta 3  
**Estado:** especificación de brechas; no modifica el contrato compartido ni impone cambios a Carpeta 2.  
**Objetivo:** definir qué datos ya existen, cuáles no bastan para alimentar las auditorías narrativas y qué campos deberán aportar productores versionados antes de registrar handlers.

## 1. Regla de interoperabilidad

Carpeta 3 consume únicamente DTO JSON producidos por Carpeta 2. No importa sus módulos fuente, no reconstruye entidades/eventos a partir del texto y no interpreta una ausencia de dato como una conclusión narrativa. Todo dato que alimente una auditoría debe conservar:

- `producerArea: "narrative-knowledge"`, versión de contrato y versión del productor.
- `projectId`, conjunto explícito de `documentIds` y revisión de cada documento.
- IDs estables asignados por la fuente, con estado `supported` o `ambiguous` cuando aplique.
- Evidencia literal con `documentId`, `revision`, offsets UTF-16 y `excerpt` exacto.
- Estado de cobertura, advertencias y omisiones del productor.
- Semántica declarada por la fuente; nunca completada por conjetura de Carpeta 3.

La evidencia de un evento siempre pertenece a un snapshot concreto. Los eventos de varios documentos se agrupan por documento para invocar auditores que reciben un solo `snapshot`; no se concatenan capítulos ni se fabrican offsets globales.

## 2. Datos que hoy se han verificado en Carpeta 2

Inspección estática de `2/src`:

| Productor / contrato | Datos disponibles | Uso seguro actual en Carpeta 3 |
|---|---|---|
| `entity-mentions.ts` — `discoverEntityMentions` | Catálogo de entidades, candidatos de identidad, forma coincidente y evidencia textual; estado supported/ambiguous | Adaptador nominal existente y recurrencia de menciones. No expresa afirmaciones ni eventos. |
| `pronoun-antecedents.ts` — `discoverPronounAntecedentCandidates` | Pronombre, rol, candidatos nominales, distancia y estado no confirmado | Adaptador pronominal existente. No confirma correferencia ni conocimiento del personaje. |
| `reviewed-descriptive-references.ts` — `discoverReviewedDescriptiveReferences` | Perfiles aprobados, etiquetas/variantes, reviewId, timestamp y evidencia histórica | Adaptador descriptivo existente. No demuestra identidad de una mención ambigua. |
| `built-in-handlers.ts` | Envolturas de payload de snapshots, catálogos y hallazgos por documento, entre otros | Infraestructura de ejecución/serialización. Un contenedor genérico de findings no sustituye los contratos semánticos de los auditores. |

**Conclusión:** los tres productores conectados actualmente resuelven menciones y candidatos de referencia. No entregan por sí solos una cronología, una afirmación narrativa, una fase de motivación ni una relación causal. No se reutilizarán sus IDs para fingir esas semánticas.

## 3. Brechas por auditoría narrativa prioritaria

### 3.1 `narrative-assertion-recurrence`

Entrada de Carpeta 3: `NarrativeAssertionContextInput`.

Requiere, por cada referencia:
- `assertionId`: identidad estable de una afirmación compartida entre ocurrencias.
- `assertionKind`: `fact | event | idea | question | promise | goal | other`.
- `status`: `supported | ambiguous`.
- `relation`: `initial | repetition | recap | development | contradiction | resolution | unknown`.
- `relatedAssertionId` opcional, si la fuente declara una relación.
- `evidence` verificada contra el snapshot de ese documento.

No basta con repetir `entityId`: una persona mencionada no es una afirmación. Carpeta 2 necesitará un productor de referencias a afirmaciones con identidad transversal y etiquetas explícitas. Si aún no puede declarar una relación, deberá usar `unknown`, no inferirla.

### 3.2 `narrative-relationship-audit`

Entrada: `NarrativeRelationshipAuditInput`, que consume las mismas referencias tipadas de afirmaciones.

Requiere extremos de relación identificados y `relatedAssertionId` declarado. El auditor solo verifica integridad referencial dentro del conjunto recibido; no decide si una contradicción/resolución es verdadera. Puede conectarse junto con 3.1 cuando exista el mismo DTO validado, sin crear una segunda representación de relaciones.

### 3.3 `narrative-timeline-audit`

Entrada: `NarrativeTimelineInput`.

Requiere:
- `assertionId` estable.
- `timelineId` estable para separar cronologías.
- `status` supported/ambiguous.
- `chronologyOrder` entero declarado por la fuente, distinto del orden de aparición.
- Evidencia exacta de cada evento.

No se derivará `chronologyOrder` de la posición del párrafo ni de una fecha textual sin una resolución explícita de Carpeta 2. Flashbacks, anticipaciones y cronologías paralelas deben seguir siendo posibles.

### 3.4 `character-motivation-audit`

Entrada: `CharacterMotivationAuditInput`.

Requiere:
- `characterId` resuelto por Carpeta 2.
- `motivationId` estable para seguir la misma motivación.
- `status` supported/ambiguous.
- `phase`: `initial | reaffirmed | challenged | changed | abandoned | fulfilled | unknown`.
- Evidencia exacta de cada referencia.

Una meta detectada no equivale automáticamente a motivación. La fase debe ser una anotación explícita; si no puede determinarse se usa `unknown`. No se infiere abandono o cumplimiento por ausencia de menciones.

## 4. Forma propuesta del sobre de transporte

El siguiente esquema es una propuesta conceptual de payload JSON, no una implementación ni un contrato ya aceptado por Carpeta 2:

```ts
interface NarrativeKnowledgeEnvelopeV1 {
  producerArea: "narrative-knowledge";
  contractVersion: "1.0.0";
  producer: { name: string; version: string };
  projectId: string;
  documentIds: readonly string[];
  coverage: readonly {
    documentId: string;
    revision: number;
    status: "complete" | "partial";
    warnings: readonly string[];
    omissions: readonly string[];
  }[];
  payload: {
    assertions?: readonly NarrativeAssertionReferenceDto[];
    timelineEvents?: readonly NarrativeTimelineEventDto[];
    motivations?: readonly CharacterMotivationReferenceDto[];
  };
}
```

Cada colección debe tener su propio límite, validación de IDs únicos según su semántica y evidencia ligada a documento/revisión. Los tipos concretos se alinearán con los contratos públicos de Carpeta 3; este documento no cambia sus interfaces.

## 5. Reglas para la futura conexión

1. El anfitrión obtiene snapshots y DTOs desde los productores reales de Carpeta 2 y los serializa/deserializa como JSON antes del límite de paquete.
2. El handler comprueba que `projectId`, `documentIds`, revisiones y evidencias coinciden con los snapshots resueltos.
3. Para cada operación se seleccionan solo documentos expresamente solicitados; si un auditor recibe un único snapshot, se ejecuta por documento o se rechaza una solicitud ambigua según el contrato, nunca se mezclan offsets.
4. Se conserva el estado parcial upstream; warnings/omissions no desaparecen.
5. DTO inválido, evidencia manipulada, productor/versiones desconocidos o datos obligatorios ausentes producen fallo cerrado; no se invoca el auditor.
6. Las auditorías siguen siendo de solo lectura. Hallazgos/sugerencias no modifican el manuscrito.
7. No se habilitan operaciones nuevas en `createSnapshotLiteraryHandlerRegistry` hasta contar con productor real, adaptador, pruebas de serialización y casos negativos.

## 6. Próximo trabajo

- Acordar con Carpeta 2 el productor de afirmaciones y referencias estables; después conectar recurrencia y relaciones sobre el mismo DTO.
- Acordar el productor de cronología con orden de presentación y orden temporal separados.
- Acordar las anotaciones de motivación/acción/conocimiento/memoria y su procedencia explícita.
- Añadir pruebas E2E que llamen a productores reales de Carpeta 2, serialicen el DTO y lo entreguen al adaptador de Carpeta 3.
- Mantener los handlers ausentes hasta superar esas pruebas. No declarar las 27 operaciones conectadas por el mero hecho de que existan auditores exportados.
