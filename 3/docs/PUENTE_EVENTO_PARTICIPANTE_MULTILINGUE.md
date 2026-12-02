# Puente multilingüe de acontecimiento a participante

**Versión:** 0.2.0  
**Módulo:** `src/multilingual-event-participant-bridge.ts`  
**Área:** 3 / COMPRENSIÓN-30.

## Propósito

Cruzar enlaces previos de coocurrencia acontecimiento–entidad con relaciones explícitas entidad–dependencia. El enlace se limita a la misma entidad y al mismo span literal de mención. La coocurrencia sigue siendo candidata y no prueba que la entidad desempeñe un papel semántico en el acontecimiento.

## Cambio de contrato

La función `bridgeMultilingualEventsToParticipants` ahora exige `snapshot: DocumentSnapshot`. El snapshot debe coincidir en proyecto, documento y revisión con el informe de dependencias. Se elevó el contrato de 0.1.0 a 0.2.0.

## Validación

- Valida identidad canónica del snapshot y su correspondencia con el informe de dependencias.
- Contrasta `eventEvidence`, `mentionEvidence` y `participant mentionEvidence` contra `snapshot.text.slice(start, end)`.
- Rechaza evidencia fuera de límites, de otra revisión o con excerpt falsificado aunque tenga la longitud correcta.
- Valida IDs, campos de rol, estado de expresión, `evidenceMatch` y procedencia de cada enlace de dependencia antes del emparejamiento.
- Solo enlaza una coincidencia única por entidad y evidencia exacta; coincidencias múltiples permanecen sin asignar.
- Conserva por separado función sintáctica, voz y rol semántico anotado. No infiere agencia, causalidad ni correferencia.

## Pruebas añadidas

Los fixtures sintéticos cubren coincidencia exacta, ambigüedad, relaciones no emparejadas, snapshots discordantes, evidencia de otro documento, menciones fuera del evento, excerpts falsificados, procedencia ausente, IDs no canónicos y DTOs de dependencia mal formados.

**Ejecución:** pruebas añadidas, todavía no ejecutadas en este entorno. No se declara build, typecheck ni CI aprobados.

## Límites

La validación acredita que los spans coinciden literalmente con el snapshot suministrado; no demuestra que las etiquetas sintácticas o semánticas sean lingüísticamente correctas. Los fixtures sintéticos no constituyen corpus humano ni validación de cobertura para los 30 idiomas.


## Identidad del informe de eventos

El puente también exige que los metadatos de proyecto, documento y revisión del informe evento–entidad coincidan con el snapshot y con el informe de dependencias. Antes se validaban los spans de evidencia, pero no esa identidad declarada del informe completo. Se añadieron pruebas para documento y revisión discordantes.


## Procedencia de la mención evento–entidad

Se detectó que el enlace narrativo evento–entidad no transportaba la procedencia de la anotación de mención, y el puente evento–participante solo conservaba la procedencia de dependencias. Ahora `NarrativeEventEntityMention` exige `annotationOrigin` (`human-authored` o `synthetic-test`), el enlace lo conserva y el puente combina esa fuente con las procedencias de dependencia. Se versionaron los contratos afectados: enlace narrativo 0.3.0, puente evento–participante 0.3.0 y concordancia evento–marco 0.3.0. Se añadieron regresiones para propagación, rechazo de procedencia ausente y mezcla humano/sintético. Esto documenta la procedencia declarada; no verifica de forma independiente quién creó las anotaciones.


## Propagación de procedencia al grafo de contexto narrativo

La auditoría de consumidores detectó que `narrative-event-context-graph.ts` seguía exigiendo `NarrativeEventEntityLinkReport` 0.2.0 tras la actualización del productor a 0.3.0, y descartaba `annotationOrigin` al construir participantes. Se actualizó el consumidor a 0.3.0; ahora valida y conserva el origen en cada participante y expone contadores separados de coapariciones sintéticas y humanas. Se añadieron regresiones para mezcla de procedencias y rechazo de informes antiguos o enlaces sin origen. El contador refleja la procedencia declarada, no una verificación independiente de autoría.


## Procedencia conservada en la integración de consecuencias

La auditoría del siguiente consumidor encontró que `narrative-event-consequence-bridge.ts` aceptaba cualquier versión del grafo de contexto y omitía por completo `participants` al producir sus nodos de consecuencia. Eso cortaba la trazabilidad de entidades justo al integrar causalidad e impactos. El contrato del puente pasa a 0.2.0, exige `NarrativeEventContextGraphReport` 0.2.0, registra `eventGraphVersion` y conserva la lista de participantes, incluidos sus `annotationOrigin`. Se añadieron regresiones para rechazo del grafo antiguo y conservación de procedencia sintética. La procedencia sigue siendo declarativa, no una auditoría independiente de autoría.


## Integridad documental del impacto en el puente de estado de personaje

La revisión del consumidor `narrative-event-character-state-bridge.ts` encontró que un impacto podía declarar un `sourceEventId` válido y, aun así, aportar evidencia de otro documento o revisión del mismo proyecto. El puente lo asociaba al evento únicamente por ID, creando una unión documental no sustentada. Ahora exige que la evidencia del impacto pertenezca al mismo `documentId` y `revision` del evento de origen; offsets distintos siguen permitidos porque el impacto puede citar otro tramo del mismo documento. El contrato del puente pasa a 0.2.0 y se añadieron pruebas negativas para documento y revisión discordantes. Sin snapshot textual en esta interfaz, el puente no puede verificar aquí que el excerpt coincida con el texto fuente; esa validación debe permanecer en la auditoría upstream.


## Identidad de las entradas en comparaciones epistemológicas

La auditoría de `narrative-event-epistemic-bridge.ts` encontró que un checkpoint de trayectoria se vinculaba a eventos mediante `leftEvidence` y `rightEvidence`, pero copiaba `leftEntryId` y `rightEntryId` sin comprobar que esos IDs identificaran las entradas de evolución que contenían exactamente esas evidencias. También faltaba comprobar que ambas entradas pertenecieran al `knowledgeId` y `timelineId` del hallazgo. Ahora cada checkpoint debe resolver dos entradas existentes, cotejar sus evidencias completas y confirmar conocimiento y línea temporal antes de crear la comparación. El contrato del puente pasa a 0.2.0. Se añadieron regresiones para IDs inexistentes, evidencia intercambiada e identidad de conocimiento/línea temporal discordante. Los checkpoints cuyos spans no enlazan a eventos siguen sin convertirse en comparaciones, pero ya no pueden atribuirse a entradas arbitrarias.


## Validación estructural de las pistas de evolución epistemológica

La revisión de `narrative-epistemic-trajectories.ts` detectó que consumía informes sin comprobar sus versiones y aceptaba entradas cuyas identidades podían contradecir la pista contenedora (dominio, grupo, conocimiento o línea temporal). Tampoco impedía `entryId` repetidos entre pistas ni verificaba que el personaje acotado perteneciera al grupo de continuidad. El auditor ahora exige los contratos 0.1.0 de evolución y continuidad, valida IDs únicos, coherencia pista–entrada, pertenencia del personaje al grupo, formato de evidencia y órdenes no negativos antes de comparar. La salida se versiona como 0.2.0. Se añadieron pruebas para identidad de pista contradictoria, IDs repetidos y versiones no admitidas. La validación estructural no sustituye el cotejo con snapshots, que corresponde al productor de evolución.


## Integridad de identidad en el productor de evolución

La auditoría de `narrative-character-knowledge-evolution.ts` encontró que aceptaba registros de personaje cuyo `scopedCharacterId` no correspondía a `documentId`, `revision` y `sourceCharacterId`. También podía aceptar el mismo personaje como miembro de varios grupos de continuidad, haciendo posible duplicar o atribuir una trayectoria a grupos incompatibles. El productor ahora exige versiones 0.1.0 de contexto y continuidad, verifica la identidad documental compuesta de cada personaje, valida estados y miembros de grupos, exige que cada miembro exista en el contexto y pertenezca a un solo grupo, y comprueba que cada binding apunte a esa única membresía. Se añadieron pruebas sintéticas para metadatos discordantes, membresía duplicada, miembros inexistentes y versión incompatible.


## Desambiguación de IDs entre conocimiento y memoria

La revisión detectó que el productor de evolución hacía únicos los `eventId` por dominio (`knowledge` y `memory`) en lugar de hacerlo globalmente. Eso permitía que una anotación de conocimiento y otra de memoria compartieran el mismo identificador, aunque los recuerdos admiten `sourceEventId` para referirse a un acontecimiento original. Ahora `eventId` debe ser único en ambos dominios y se rechaza una referencia de memoria cuyo `sourceEventId` sea su propio `eventId`. No se exige que todo `sourceEventId` encuentre una entrada en estos dos lotes: puede identificar un acontecimiento narrativo externo a los eventos de conocimiento/memoria suministrados. Se añadieron dos pruebas sintéticas de colisión y autorreferencia.


## Orden temporal de referencias a acontecimientos de origen de recuerdos

El productor de evolución ahora coteja referencias `sourceEventId` que resuelven dentro del mismo lote: cuando el evento de origen y el recuerdo comparten `timelineId`, el `chronologyOrder` del origen debe ser estrictamente anterior al del recuerdo. Las referencias externas o pertenecientes a otra línea temporal se conservan sin inferir su orden. Se añadieron pruebas para inversión temporal, referencia previa válida y referencia externa no resuelta. Esta regla no confunde el orden editorial entre documentos con la cronología narrativa: solo compara `chronologyOrder` dentro de una misma línea temporal.
- Tests, typecheck y build no ejecutados; CI no confirmada.


## Referencias cronológicas y registros ambiguos

Se corrigió el cotejo temporal de `sourceEventId`: la regla de precedencia estricta solo se aplica si tanto el acontecimiento de origen como el recuerdo están marcados `supported` y comparten `timelineId`. Si cualquiera de los dos está `ambiguous`, se conserva la referencia y su estado, sin rechazar el conjunto por una cronología no confirmada. Se añadieron dos pruebas sintéticas para ambos sentidos de ambigüedad. Las reglas anteriores para referencias resueltas y respaldadas se mantienen.
- Tests, typecheck y build no ejecutados; CI no confirmada.


## Aislamiento de recuerdos en conflictos de identidad

Se corrigió la clave de consolidación de `narrative-character-knowledge-evolution.ts`: cuando un grupo tiene estado `identity-conflict`, los recuerdos (`domain: memory`) se particionan por `scopedCharacterId`, incluso si coinciden `memoryId` y `timelineId`. Así no se fusionan recuerdos de personajes cuya identidad está expresamente en conflicto. Los grupos `reviewed-continuity` conservan la consolidación interdocumental. Se añadieron dos pruebas sintéticas: aislamiento de dos personajes en conflicto y conservación de continuidad revisada. El ajuste no afirma que los recuerdos sean distintos en significado; solo evita atribuirlos a una misma pista sin identidad resuelta.
- Tests, typecheck y build no ejecutados; CI no confirmada.


## Referencias de recuerdos a acontecimientos de otros personajes

Se añadió una regresión que enlaza mediante `sourceEventId` un recuerdo atribuido a Bea con un acontecimiento atribuido a Ana. El productor conserva `sourceCharacterId` del recuerdo como Bea y el `sourceEventId` como referencia explícita, pero mantiene separadas las pistas de conocimiento y memoria y sus grupos de continuidad. La referencia identifica el acontecimiento mencionado como origen; no prueba que ambos personajes compartieran la experiencia, que fueran testigos, ni que sus identidades sean la misma. La prueba usa datos sintéticos y no añade inferencias de co-presencia o perspectiva.
- Tests, typecheck y build no ejecutados; CI no confirmada.


## Procedencia declarada de recuerdos comunicados y documentales

Se añadió `sourceId` opcional a los eventos de memoria para conservar la referencia explícita a quien comunica un recuerdo (`told-by-other`) o al documento de origen (`document`). El campo se valida como identificador no vacío, se propaga desde `CharacterMemoryEventInput` a las entradas de evolución y se conserva en los elementos de revisión del auditor. `sourceId` es distinto de `sourceEventId`: el primero identifica la fuente comunicadora/documental declarada; el segundo identifica el acontecimiento al que el recuerdo se refiere. No se exige `sourceId` cuando la fuente no está identificada y su presencia no autentica existencia, consulta ni fiabilidad. Se añadieron pruebas sintéticas de propagación para una persona y un documento, además de una revisión de memoria.
- Tests, typecheck y build no ejecutados; CI no confirmada.
