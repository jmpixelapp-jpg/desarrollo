# Invocación host y artefacto de asignaciones de participantes — base 0.12.9 / endurecimiento 0.12.10–0.12.12

**Paquete:** narrative-intelligence 0.12.12  
**Adaptador público:** 0.12.12  
**Adaptador de asignaciones:** 0.2.2  
**Wire de asignaciones:** 1.0.0  
**Contrato común:** 1.0.0, sin cambios

## 1. Qué resuelve

El adaptador de asignaciones ya normalizaba la salida serializada de `resolveNarrativeDialogueParticipants`, pero el host tenía que invocar el productor y crear a mano el artefacto que recibe el DAG. Esta versión incorpora la composición `invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact`: el host inyecta la función, el adaptador verifica el contexto y genera el artefacto inicial listo para el planificador.

No se duplica la lógica de detección de intervenciones, atribución ni referencias pronominales. La fuente real del resolvedor sigue siendo propiedad del motor anfitrión.

## 2. API nueva

Archivo: `src/dialogue-participant-assignments-adapter.ts`.

Tipos:
- `NarrativeDialogueParticipantProducerContext`: contexto estructural mínimo (projectId, documentId, revision, text).
- `NarrativeDialogueParticipantProducerResult`: salida síncrona con assignments, status y processedInterventions.
- `NarrativeDialogueParticipantProducerInvocationDocument<T>`: snapshot, producerInput y callback resolve.
- `NarrativeDialogueParticipantProducerInvocationInput<T>`: lote de documentos homogéneos.

Función:
- `invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact(input)`: valida el lote completo, invoca cada callback una vez, adapta el resultado usando `adaptNarrativeDialogueParticipantResolution` y devuelve `NarrativeExecutionArtifactInput`.

Ejemplo de uso desde el host (el símbolo del productor se importa en el anfitrión, no desde Área 2):

~~~ts
const participantArtifact = invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact({
  documents: [{
    snapshot,
    producerInput: resolutionInput,
    resolve: resolveNarrativeDialogueParticipants
  }]
});

const plan = createNarrativeExecutionPlan({
  // ...
  availableArtifacts: [...existingArtifacts, participantArtifact],
  availableExternalDependencies: ["narrative-dialogue-participant-resolution"]
});
~~~

El tipo genérico permite que el input completo del resolvedor real —incluidas intervenciones, segmentos y entidades— se pase sin acoplar Área 2 al módulo de origen.

## 3. Orden y garantías

1. Valida que el input superior sea un objeto plano y que la lista de documentos esté dentro de límites.
2. Para todos los documentos, valida snapshot canónico, proyecto común, documentId único, callback y correspondencia exacta de proyecto/documento/revisión. El texto puede ser el snapshot entero o un tramo literal con baseOffset absoluto.
3. Solo cuando todo el lote superó el preflight, invoca cada función una vez.
4. Pasa las salidas al adaptador público de envelope, que conserva las reglas del contrato wire 1.0.0: IDs e intervenciones únicos, estados, participantes, roles, evidencias UTF-16 literales, revisiones, límites y origen `narrator-reported` para las referencias pronominales.
5. Crea un artefacto `narrative.dialogue-participant-assignments` con `projectId`, `documentRevisions` y payload congelados.

Si el resultado upstream está `limit-reached`, el estado se conserva; el handler pronominal produce `partial` y no presenta como completa una muestra truncada.

## 4. Compatibilidad comprobada con la firma del productor

La fuente real `base de datos/Motor-Literario/typescript/src/narrative-dialogue-participant-resolution.ts` se inspeccionó en modo lectura. La función es síncrona y recibe proyecto/documento/revisión/texto, interventions, dialogueSegments, entities, `baseOffset?` y `maxAssignments?`. El productor calcula `evidence.start - baseOffset` para validar localmente, pero conserva los offsets absolutos en la salida.

Desde 0.12.12 el puente acepta el snapshot completo (offset omitido/0) o un tramo literal con baseOffset explícito. Verifica rango seguro, igualdad exacta con `snapshot.text.slice(baseOffset, baseOffset + text.length)` y límites que no dividen pares sustitutos. El proyector vuelve a validar cada evidencia contra el snapshot completo; los offsets wire siguen siendo absolutos. Los arrays mantienen los límites densos de 5.000 intervenciones, 5.000 segmentos y 10.000 entidades; `maxAssignments` continúa entre 1 y 5.000. Se rechazan Promise/thenables.

`src/dialogue-participant-producer-host-contract.ts` añade una comprobación de tipos interna sin importaciones cruzadas; confirma el mínimo estructural del callback, no compila contra el paquete anfitrión.

## 5. Pruebas

`tests/dialogue-participant-assignments-contract.test.mjs` conserva 13 pruebas del contrato wire; `tests/dialogue-participant-assignments-adapter.test.mjs` contiene doce pruebas de invocación host/preflight:
- invocación única y artefacto wire;
- paso del artefacto por planificador, runner y handler pronominal nativo;
- propagación de `limit-reached`;
- rechazo de proyecto/documento/revisión/texto discordantes antes de invocar;
- preflight de lote y aislamiento de proyecto;
- varios documentos del mismo proyecto y mapa de revisiones;
- rechazo de referencias desde `direct-dialogue`/unresolved;
- rechazo de evidencia stale o alterada;
- IDs de asignación/intervención y spans duplicados;
- contador incoherente.

Las doce pruebas de invocación/preflight usan una función productora fixture. Demuestran el contrato de invocación y la ruta interna de Área 2, no la ejecución del módulo real anfitrión.

## 6. Límites pendientes

- Integración real: el host debe pasar `resolveNarrativeDialogueParticipants` verdadero y ejecutar Área 3 sobre el mismo snapshot/revisión. No se importó su fuente desde otra carpeta.
- La workflow 2–3 no compila el paquete anfitrión; modificar ese workflow excede la propiedad de `2/`.
- No hay autenticación criptográfica del callback. El host debe asegurar identidad y versión; el runner aún registra los artefactos iniciales como `producedBy: caller`.
- La ingesta real libro/EPUB desde los productores de Área 1 también requiere un E2E coordinado.

## 7. Validación CI

- [Área 2→3 #46351971146](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46351971146): typecheck/build aprobados, Área 2 446/446, Área 3 716/716 e integración 2→3 8/8.
- [Global 1→2→3 #46351971178](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46351971178): typecheck/build aprobados, Área 1 407/407, Área 2 446/446, Área 3 716/716 e integración cruzada 14/14.

La CI valida el código del puente y el consumo de artefactos; las pruebas de invocación usan un productor fixture. No declarar cerrada la integración con el productor real 1→2→3 hasta que esa función se ejecute en el pipeline propietario.


La versión 0.12.10 mantiene pendiente la prueba integrada que importe el símbolo real del productor; se especifica en `docs/PROPUESTA_INTEGRACION_HOST_PRODUCTOR_REAL-0.12.10.md`.


## 8. Semántica de tramos — adaptador 0.2.2

- Si `baseOffset` no existe, el texto debe coincidir con todo el snapshot.
- Si existe, debe ser un entero seguro no negativo y el texto debe coincidir con el slice literal declarado.
- El inicio y final del tramo no pueden dividir un par sustituto UTF-16.
- El productor recibe evidencia con offsets absolutos y usa baseOffset para validarla dentro del tramo. Sus resultados continúan en coordenadas absolutas.
- El adaptador de envelope revalida el excerpt contra el snapshot íntegro; no cambia texto ni offsets.
- `complete` significa que se procesaron las intervenciones suministradas, no que el detector upstream haya cubierto exhaustivamente el documento. Un conjunto vacío no se interpreta como prueba de ausencia.

La suite incorpora un caso positivo con un carácter astral antes de la evidencia y verifica el offset absoluto en el finding; también rechaza tramos no literales, offsets inseguros, fuera de rango o que dividen pares sustitutos.


**Validación final 0.12.12:** Área 2→3 [#46355939566](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46355939566), success (449/449, 809/809, integración 9/9); CI global [#46355939500](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46355939500), success (Área 1 450/450, Área 2 449/449, Área 3 809/809 e integración 15/15).
