# Invocación host y artefacto de asignaciones de participantes — 0.12.9

**Paquete:** narrative-intelligence 0.12.9  
**Adaptador público:** 0.12.9  
**Adaptador de asignaciones:** 0.2.0  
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
2. Para todos los documentos, valida snapshot canónico, proyecto común, documentId único, callback y correspondencia exacta de proyecto/documento/revisión/texto entre snapshot y producerInput.
3. Solo cuando todo el lote superó el preflight, invoca cada función una vez.
4. Pasa las salidas al adaptador público de envelope, que conserva las reglas del contrato wire 1.0.0: IDs e intervenciones únicos, estados, participantes, roles, evidencias UTF-16 literales, revisiones, límites y origen `narrator-reported` para las referencias pronominales.
5. Crea un artefacto `narrative.dialogue-participant-assignments` con `projectId`, `documentRevisions` y payload congelados.

Si el resultado upstream está `limit-reached`, el estado se conserva; el handler pronominal produce `partial` y no presenta como completa una muestra truncada.

## 4. Pruebas

`tests/dialogue-participant-assignments-contract.test.mjs` conserva 13 pruebas del contrato wire; `tests/dialogue-participant-assignments-adapter.test.mjs` contiene las diez pruebas nuevas de invocación host:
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

Las diez pruebas nuevas usan una función productora fixture. Demuestran el contrato de invocación y la ruta interna de Área 2, no la ejecución del módulo real anfitrión.

## 5. Límites pendientes

- Integración real: el host debe pasar `resolveNarrativeDialogueParticipants` verdadero y ejecutar Área 3 sobre el mismo snapshot/revisión. No se importó su fuente desde otra carpeta.
- La workflow 2–3 no compila el paquete anfitrión; modificar ese workflow excede la propiedad de `2/`.
- No hay autenticación criptográfica del callback. El host debe asegurar identidad y versión; el runner aún registra los artefactos iniciales como `producedBy: caller`.
- La ingesta real libro/EPUB desde los productores de Área 1 también requiere un E2E coordinado.

## 6. Validación CI

- [Área 2→3 #46351286471](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46351286471): typecheck/build aprobados, Área 2 444/444, Área 3 696/696 e integración 2→3 8/8.
- [Global 1→2→3 #46351286474](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46351286474): typecheck/build aprobados, Área 1 405/405, Área 2 444/444, Área 3 696/696 e integración cruzada 14/14.

La CI valida el código del puente y el consumo de artefactos; las pruebas de invocación usan un productor fixture. No declarar cerrada la integración con el productor real 1→2→3 hasta que esa función se ejecute en el pipeline propietario.
