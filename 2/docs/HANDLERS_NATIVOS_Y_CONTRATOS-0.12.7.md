# Handlers nativos y contratos de entrada — 0.12.7

**Área:** 2 — Inteligencia narrativa  
**Paquete/adaptador:** 0.12.7  
**Registro:** 0.2.0  
**Planificador:** 0.2.0  
**Ejecutor:** 0.1.0  
**Conjunto de handlers:** 0.3.0  
**Contrato común:** 1.0.0, sin cambios  
**Estado:** once handlers nativos; 31 pruebas de integración definidas. La suite completa contiene 421 pruebas en 15 archivos; typecheck/build y suites de Áreas 2–3 aprobadas en CI.

## 1. Responsabilidad del conjunto

La API pública mantiene selección explícita:

- `getBuiltInNarrativeHandlerModuleIds()`
- `getBuiltInNarrativeHandlers(requestedModuleIds?)`
- `getUnavailableBuiltInNarrativeHandlerModuleIds()`
- `NARRATIVE_BUILT_IN_HANDLER_SET_VERSION`

El host autoriza módulos, crea el plan, entrega los artefactos de entrada y ejecuta el runner. El conjunto no lee archivos, no busca productores por cuenta propia y no inicia tareas sin una solicitud explícita.

El registro de módulos y el mapa de handlers incorporados contienen actualmente los mismos once IDs. `getUnavailableBuiltInNarrativeHandlerModuleIds()` devuelve una lista vacía.

## 2. Inventario de handlers

| ID | Función conectada | Entradas principales | Artefactos producidos |
|---|---|---|---|
| `canonical-document-adapter` | `adaptCanonicalTextDocument` | Modelos canónicos por documentId | Snapshot set y estructura documental |
| `canonical-book-adapter` | `adaptCanonicalBook` | Modelo de libro y modelos documentales por referencia | Snapshots ordenados y estructura de libro |
| `canonical-epub-import-adapter` | `adaptCanonicalEpubImport` | Envelope canónico de resultado EPUB | Snapshot set de spine, referencias XHTML y page breaks |
| `entity-mentions` | `discoverEntityMentions` | Snapshot y catálogo del mismo proyecto | Menciones nominales candidatas |
| `descriptive-mentions` | `discoverDescriptiveMentionCandidates` | Snapshot y catálogo | Descripciones en aposición |
| `reviewed-descriptive-references` | `discoverReviewedDescriptiveReferences` | Snapshot objetivo, catálogo, perfiles aprobados y snapshots históricos | Coincidencias descriptivas candidatas |
| `pronoun-antecedents` | `discoverPronounAntecedentCandidates` | Snapshot, catálogo y asignaciones de participantes con referencias unresolved | Candidatos de antecedente pronominal |
| `relative-clause-candidates` | `discoverRelativeClauseCandidates` | Snapshot y catálogo | Cláusulas relativas candidatas |
| `shared-subject-candidates` | `discoverSharedSubjectCandidates` | Snapshot y catálogo | Candidatos de sujeto compartido |
| `verbal-ellipsis-candidates` | `discoverVerbalEllipsisCandidates` | Snapshot y catálogo | Gapping preposicional candidato |
| `implicit-subject-candidates` | `discoverImplicitSubjectCandidates` | Snapshot e idioma | Sujetos implícitos y relaciones entre cláusulas |

Todos los hallazgos siguen siendo evidencia/candidatos según el contrato de cada extractor. Un handler no confirma automáticamente identidad, canon, causalidad o correferencia, y no modifica el texto del manuscrito.

## 3. Entrada de perfiles descriptivos revisados

El handler `reviewed-descriptive-references` consume:

- `narrative.document-snapshot-set`: documentos objetivo.
- `narrative.entity-catalog`: catálogo del proyecto.
- `review.reviewed-descriptive-profiles`: perfiles con aprobación humana.
- `narrative.source-snapshots`: instantáneas históricas que validan la procedencia de la etiqueta aprobada.

El perfil no se considera válido por el simple hecho de incluir un texto. El extractor comprueba estado de aprobación, identificador de revisión, fecha/evidencia y correspondencia literal con el snapshot histórico suministrado. El handler agrupa los hallazgos por documento; si cualquier documento del lote queda parcial, no propaga una salida parcial como si fuese el resultado completo.

El handler no crea perfiles, no aprueba descripciones ni asume que una coincidencia posterior sea un atributo verdadero. Cada coincidencia nueva sigue siendo candidata.

## 4. Entrada pronominal desde asignaciones de participantes

### 4.1 Productor y límite de responsabilidad

La fuente auditada es el resultado de `resolveNarrativeDialogueParticipants`, cuya asignación declara:

- `participantSource`: `direct-dialogue`, `narrator-reported` o `unresolved`.
- `reviewStatus: candidate`.
- `unresolvedPronounReferences`: referencias con rol `speaker`/`addressee`, forma pronominal, evidencia textual y `resolutionStatus: unresolved`.

El paquete de Área 2 no importa la fuente TypeScript del productor. Recibe un envelope JSON serializable adaptado por el host. Tampoco reinterpreta o infiere el rol de una referencia: usa el valor que el productor ya registró.

**Filtro semántico deliberado:** solo se aceptan referencias dentro de asignaciones `participantSource: narrator-reported`. Las asignaciones `direct-dialogue` y `unresolved` no entregan referencias al extractor de antecedentes en esta etapa. Así se evita usar la mera presencia de un personaje en un diálogo como prueba de que es el hablante o destinatario de un pronombre.

### 4.2 ID, productor y versión del payload

Artefacto requerido:

`narrative.dialogue-participant-assignments`

Productor declarado:

`narrative-dialogue-participant-resolution`

Versión del contrato wire local:

`NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_CONTRACT_VERSION = "1.0.0"`

Forma serializable aceptada:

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

La versión 1.0.0 versiona este envelope de integración de Área 2. No afirma una versión ejecutable del módulo productor externo. La versión del producto y la identidad del productor deben gestionarse mediante la integración del host.

### 4.3 Validaciones de frontera

El handler valida antes de ejecutar `discoverPronounAntecedentCandidates`:

1. Objeto plano, claves exactas, ausencia de propiedades no admitidas y arrays densos.
2. Productor y versión de contrato exactos.
3. Cobertura exacta de los documentos solicitados.
4. Revisión declarada del documento igual a la del snapshot de esta ejecución.
5. `processedInterventions` entero no negativo y exactamente igual al número de asignaciones recibidas.
6. IDs de asignación únicos.
7. Proyecto, documento y revisión iguales al contexto.
8. `reviewStatus: candidate` y origen dentro del enum.
9. Referencias permitidas solo cuando `participantSource: narrator-reported`.
10. Rol `speaker` o `addressee`, `resolutionStatus: unresolved`, forma textual acotada.
11. Evidencia ligada al mismo documentId/revision, enteros UTF-16 dentro de límites y `excerpt === snapshot.text.slice(start, end)`.
12. Ningún span pronominal repetido entre asignaciones.
13. El total de referencias de todo el documento no puede superar `MAX_PRONOUN_REFERENCES`; el límite se acumula entre asignaciones y no se reinicia por intervención. Una regresión distribuye 5.001 spans entre dos asignaciones y exige el rechazo del envelope.

El extractor vuelve a comprobar que la forma pronominal esté admitida para el idioma del snapshot y que el span coincida con el texto. La compatibilidad gramatical continúa `not-assessed`.

### 4.4 Dependencia DAG y atomicidad

El registro declara la dependencia externa:

`narrative-dialogue-participant-resolution`

Y el planificador reconoce:

`narrative.dialogue-participant-assignments: documents`

El plan queda bloqueado si falta el artefacto o la dependencia. El runner reconfirma la dependencia al iniciar la ejecución.

Si el documento del proveedor llega con `status: limit-reached`, si supera el presupuesto de referencias o si el extractor no puede evaluar todas las referencias dentro del límite de valoraciones, el handler devuelve `partial` y no publica un artefacto pronominal que parezca completo. Se propaga la señal de omisión, no una selección arbitraria.

### 4.5 Procedencia: limitación explícita del runner

La dependencia externa se reconfirma por nombre, pero el runner actual registra los artefactos iniciales con `producedBy: "caller"`. No incluye atestación criptográfica ni identidad verificable del proceso productor. Por tanto:

- la evidencia sí queda validada contra el proyecto/documento/revisión/offsets del snapshot;
- la versión del envelope sí se comprueba;
- la referencia no queda autenticada criptográficamente como salida del módulo externo.

La integración del host debe garantizar el origen del artefacto y, en una etapa posterior, acordar un descriptor de productor/versionado verificable. No se presenta esta frontera como autenticación ya implementada.

### 4.6 Salida pronominal

El handler llama a `discoverPronounAntecedentCandidates` y genera:

`narrative.pronoun-antecedent-candidates`

Los estados `single-candidate`, `ambiguous` y `unresolved` no equivalen a correferencia confirmada. Se conserva `resolutionStatus: not-confirmed`; no se elige el candidato más cercano como identidad verdadera ni se calcula concordancia de género/número/persona que el catálogo no soporte.

## 5. Versiones e inventario

| Componente | Versión |
|---|---:|
| Paquete/adaptador | 0.12.7 |
| Extractor registry | 0.2.0 |
| Execution planner | 0.2.0 |
| Execution runner | 0.1.0 |
| Built-in handler set | 0.3.0 |
| Participant assignment wire contract | 1.0.0 |
| Contrato común | 1.0.0 |

Once módulos registrados disponen de handler incorporado. La lista de módulos no disponibles queda vacía.

## 6. Pruebas y verificación

- `tests/built-in-handlers.test.mjs`: **31 declaraciones**.
- `tests/execution-planner.test.mjs`: 25 declaraciones.
- `tests/extractor-registry.test.mjs`: 10 declaraciones.
- Suite de Área 2: **421 pruebas en 15 archivos** en el árbol actual de `tests/`.

**Validación runtime aprobada:** el workflow [Area 2-3 narrative integration #46349155608](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46349155608), ejecutado en el commit `3a14436425d3d53a7d61c85f855b96c2f8057af1`, completó instalación, typecheck y build para Áreas 2 y 3, suite de Área 2 (421/421), suite de Área 3 (628/628) e integración Área 2→Área 3 (8/8). El árbol actual de Área 2 no cambió en código/pruebas respecto de ese commit; los cambios posteriores al commit validado fueron documentales; el workflow volvió a pasar sobre el nuevo commit.

La ejecución global [Cross-area contract integration #46348698675](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46348698675) completó typecheck/build de las tres áreas, las suites de Áreas 2 y 3, y la integración cruzada. El job global quedó en failure porque falló la suite de Área 1; la suite de Área 2 y la integración cruzada concluyeron success.

Los workflows actuales filtran las rutas `2/**`: `.github/workflows/area-2-3-integration.yml` cubre Áreas 2/3 y `.github/workflows/areas-1-2-3-integration.yml` cubre las áreas 1/2/3.

**Límite de la validación:** la integración 2→3 ya pasa, pero todavía falta una prueba end-to-end que ejecute el productor real `resolveNarrativeDialogueParticipants`, proyecte su resultado al envelope wire 1.0.0 y use el mismo snapshot/revisión en Área 2 y Área 3. La dependencia se reconfirma por nombre, pero el runner conserva los artefactos iniciales como `producedBy: caller`; no autentica criptográficamente la identidad del productor. La ruta libro/EPUB desde productor real de Área 1 a los adaptadores de Área 2 también queda pendiente.

## 7. Próxima validación

1. Ejecutar end-to-end `resolveNarrativeDialogueParticipants` → envelope wire 1.0.0 → handler pronominal de Área 2 → adaptador de Área 3, manteniendo el mismo snapshot y revisión.
2. Añadir identidad/versionado verificable del productor al límite del host; no presentar la dependencia nominal actual como autenticación.
3. Ejecutar integración de libro/EPUB desde productores reales de Área 1 a adaptadores de Área 2.
4. Mantener los estados de revisión, ambigüedades y evidencia; no convertir candidatos en canon.
