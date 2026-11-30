# Propuesta de integración del productor real de participantes — 0.12.10

**Propietaria de la propuesta:** Área 2  
**Cambio permitido en esta carpeta:** ninguno fuera de `2/`  
**Productor auditado en modo lectura:** `base de datos/Motor-Literario/typescript/src/narrative-dialogue-participant-resolution.ts`  
**Consumidor:** `2/src/dialogue-participant-assignments-adapter.ts` y handler `pronoun-antecedents`  
**Contrato wire:** 1.0.0, sin cambios

## 1. Resultado de la auditoría del productor real

La lectura de la fuente del productor confirma esta API:

- `resolveNarrativeDialogueParticipants(input)` es una función **síncrona**.
- La entrada `NarrativeDialogueParticipantResolutionInput` contiene `projectId`, `documentId`, `revision`, `text`, `interventions`, `dialogueSegments`, `entities` y las opciones `baseOffset?` y `maxAssignments?`.
- La salida `NarrativeDialogueParticipantResolutionResult` contiene `assignments`, `status: complete | limit-reached` y `processedInterventions`.
- Límites declarados por el productor: texto 2.000.000 unidades UTF-16; 5.000 intervenciones; 5.000 segmentos de diálogo; 10.000 entidades; 5.000 asignaciones.
- Cada asignación tiene IDs de intervención, clase, proyecto/documento/revisión, segmentos, candidatos de emisor/destinatario, referencias pronominales unresolved, estados y `reviewStatus: candidate`.

La función y sus tipos permanecen en el paquete anfitrión. Esta carpeta no los importa ni modifica.

## 2. Compatibilidad exigida al host

Para invocar el productor desde el puente de Área 2, el host debe construir `producerInput` a partir de **la misma instantánea documental completa**:

1. `producerInput.projectId/documentId/revision/text` deben coincidir exactamente con `snapshot`.
2. `interventions`, `dialogueSegments` y `entities` deben estar preparados para ese mismo proyecto/documento/revisión y usar offsets UTF-16 absolutos sobre `snapshot.text`.
3. `baseOffset` debe omitirse o ser cero. Un `baseOffset` no nulo implica texto de segmento; no es compatible con la igualdad del texto completo ni con la validación de evidencia global del adaptador.
4. `maxAssignments`, si se especifica, debe estar entre 1 y 5.000. Si limita el recorrido, se conserva `limit-reached`.
5. El host importa la función real y la pasa por referencia como `resolve`, sin envolverla en una función asíncrona.

Ejemplo en el pipeline propietario, no ejecutado desde esta carpeta:

~~~ts
const participantArtifact = invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact({
  documents: [{
    snapshot,
    producerInput: {
      projectId: snapshot.projectId,
      documentId: snapshot.documentId,
      revision: snapshot.revision,
      text: snapshot.text,
      interventions,
      dialogueSegments,
      entities
      // baseOffset omitido: evidencia absoluta contra el documento completo
    },
    resolve: resolveNarrativeDialogueParticipants
  }]
});
~~~

## 3. Cambio externo propuesto

**Ruta:** workflow de integración propietario del motor anfitrión, junto con su fixture de integración 1→2→3. La ruta exacta del workflow debe determinarla el dueño del pipeline; no se edita desde Área 2.

**Cambio sugerido:** después de compilar el productor del motor, importar la función y sus tipos reales, crear entradas con `baseOffset = 0`, e inyectar la función al adaptador público de Área 2. Entregar el artefacto devuelto al planificador/runner, ejecutar `pronoun-antecedents`, y pasar los findings resultantes al adaptador existente de Área 3 con el mismo snapshot/revisión.

**Pruebas de aceptación:**
- El test importa e invoca el símbolo real `resolveNarrativeDialogueParticipants`; no usa un productor fixture.
- Comprueba que el callback recibe el mismo objeto `producerInput` ya preparado por el host.
- El envelope tiene el producer ID, wire 1.0.0, documentId/revision y offsets UTF-16 literales.
- Una referencia reportada produce un candidato de Área 2 con `resolutionStatus: not-confirmed`; no se confirma identidad.
- Un resultado `limit-reached` no genera resultados pronominales aparentemente completos.
- Área 3 recibe findings de Área 2 y snapshot/revisión coincidentes.
- Caso negativo: texto/revisión/documento diferentes, `baseOffset > 0`, intervención/segmento/entidad fuera de presupuesto y productor asíncrono.
- CI ejecuta typecheck/build y las tres suites más una prueba integrada 1→2→3.

## 4. Riesgos y decisiones

- **Texto por fragmentos:** pasar un slice con `baseOffset` no nulo al puente actual será rechazado. Para integrar, el host debe resolver con el documento completo o coordinar una futura API de spans/segmentos con traducción explícita de offsets y evidencia. No se debe relajar la validación literal.
- **Presupuesto:** los límites del adaptador se alinean con los del productor. Si estos cambian, actualizar ambas pruebas/contratos mediante coordinación; no subir unilateralmente la capacidad.
- **Sincronía:** el productor auditado es síncrono. Una envoltura `async` devuelve Promise y se rechaza para no serializar accidentalmente una promesa como resultado.
- **Procedencia:** el nombre del productor en el envelope no es una firma criptográfica. El host debe llamar al símbolo importado y controlar el punto de composición; el runner aún registra artefactos iniciales como `producedBy: caller`.
- **Propiedad:** el código, workflow y prueba del productor real pertenecen al anfitrión. No se cambió ningún archivo fuera de `2/`.

## 5. Estado actual

La versión 0.12.10 de Área 2 valida el contexto completo, los offsets, los arrays y los budgets de entrada antes de invocar el callback. Rechaza Promise/thenables. La suite local comprueba estas condiciones con fixtures y un contrato de tipos interno; eso verifica el borde de Área 2, no la importación del productor real. La integración end-to-end del productor real y Área 3 queda pendiente del pipeline propietario.
