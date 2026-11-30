# Auditoría de continuidad de objetos narrativos

**Versión:** 0.2.1  
**Estado:** auditor consumidor de eventos explícitos; productor upstream e integración operativa pendientes.

## Objetivo

Revisar la continuidad de objetos identificados de forma estable a lo largo de una línea temporal. La auditoría puede señalar el uso de un objeto después de una pérdida o destrucción declarada, y una reaparición posterior a su destrucción. Estas señales son candidatos de revisión editorial, nunca contradicciones confirmadas.

## Contrato de entrada

Cada evento requiere `eventId`, `objectId`, `timelineId`, `chronologyOrder`, estado `supported/ambiguous`, tipo de evento y evidencia exacta del snapshot. Puede incluir `locationId` y `holderCharacterId`.

Eventos admitidos: introduced, used, moved, transferred, lost, found, damaged, repaired, destroyed, unknown.

La identidad del objeto y el orden temporal los aporta la fuente narrativa. Solo se comparan eventos del mismo objeto y línea temporal. La posición textual no sustituye la cronología.

## Señales de revisión

- `object-used-while-lost`: el objeto se usa después de una pérdida explícita y antes de un evento `found`.
- `object-used-after-destruction`: el objeto se usa después de una destrucción explícita.
- `object-found-after-destruction`: aparece una recuperación/reaparición después de la destrucción.

Un evento `found` restablece la disponibilidad después de una pérdida. Después de `destroyed`, un `found` genera una señal de revisión pero **no** restablece la disponibilidad: encontrar restos o una reaparición no demuestra que el objeto vuelva a funcionar. Solo un evento explícito `repaired` restablece la disponibilidad tras destrucción. Por ello, un uso posterior a `destroyed` continúa señalado hasta que exista reparación registrada.

## Validación y límites

Valida IDs, enumeraciones, orden ordinal seguro, snapshot, offsets UTF-16, límites de pares sustitutos, extractos exactos, duplicados y un máximo de 10.000 eventos. Excluye eventos ambiguos y eventos empatados en cronología. Devuelve un informe determinista e inmutable.

Aunque ubicación y poseedor se aceptan en la entrada, esta versión no verifica transferencias ni deduce quién tiene el objeto. Tampoco extrae objetos del manuscrito ni resuelve coreferencias: esos datos pertenecen a las fuentes de las carpetas anteriores. No modifica el manuscrito.

## Integración pendiente

Carpeta 2 debe proporcionar un productor tipado de eventos de objetos, identidades estables, estados y cronología con evidencia. Hasta entonces, este módulo es un consumidor preparado y no una capability conectada de extremo a extremo.


## Conversión al informe editorial común

El adaptador `narrative-object-finding-adapter.ts` convierte cada señal válida de `reviewItems` a `EngineFinding<EditorialFindingValue>`, con dominio `continuity`, categoría `object-continuity`, gravedad informativa y estado `candidate/unreviewed`. Conserva las dos evidencias (evento previo y evento posterior), una clave de recurrencia estable y una recomendación cautelosa según el tipo de señal.

La salida del adaptador puede incorporarse como fuente al lote común mediante `createEditorialFindingBatch`, aportando `findings`, `warnings`, `omissions` y `limitations` sin traducir nuevamente la taxonomía. Si el auditor fuente excluyó eventos ambiguos o con empate cronológico, el adaptador marca la cobertura como parcial. Señales con evidencias que no coinciden exactamente con el snapshot se omiten y quedan contabilizadas.

El adaptador no recalcula cronología, no modifica la gravedad de origen más allá de clasificar estas señales como informativas, no declara contradicciones y no edita el manuscrito.


## Regla de estado endurecida en 0.2.0

- `lost → found → used`: no genera señal de uso mientras perdido.
- `destroyed → found → used`: genera señal de reaparición y también mantiene el uso posterior a destrucción como candidato.
- `destroyed → repaired → used`: la reparación explícita restablece disponibilidad; la reaparición previa sigue siendo revisable.

La auditoría no interpreta `found` como reparación ni infiere que un objeto recuperado esté intacto.

## Auditoría de arquitectura para custodia y ubicación — 2026-11-30

### Resultado de la inspección de contratos

Se inspeccionaron el contrato compartido de Carpeta 2 (2/src/contracts.ts), el contrato local de Carpeta 3 (3/src/contracts.ts), la taxonomía editorial y el auditor de objetos. El contrato genérico compartido solo define snapshots, evidencias, hallazgos y operaciones; no define objetos narrativos, eventos de custodia, poseedores ni ubicaciones. En el inventario de 2/src no se encontró un productor tipado específico de eventos de objetos; el único archivo del inventario con nombre relacionado directamente con entidades fue entity-mentions.ts, que no constituye por sí mismo una cronología de custodia.

Por tanto, no se implementa todavía una auditoría que afirme detectar robos, transferencias imposibles o presencia simultánea. Los campos opcionales holderCharacterId y locationId del auditor actual son observaciones puntuales y no prueban quién entregó/recibió un objeto ni de dónde/a dónde se trasladó.

### Contrato upstream mínimo propuesto (pendiente de Carpeta 2)

Cada evento de custodia o ubicación deberá incluir:

- Identidad estable: eventId, objectId, timelineId y chronologyOrder.
- Estado de evidencia: supported o ambiguous, con referencia exacta al snapshot y offsets UTF-16.
- Tipo explícito: introduced, used, moved, transferred, lost, found, damaged, repaired, destroyed o unknown.
- Para transferencias: fromHolderCharacterId y toHolderCharacterId; ambos son necesarios para comprobar continuidad de custodia. Si el texto solo identifica al nuevo poseedor, no se debe inferir al anterior.
- Para movimientos: fromLocationId y toLocationId; ambos son necesarios para validar un desplazamiento. Una mención aislada de lugar no demuestra el trayecto.
- Para estados puntuales: holderCharacterId y/o locationId, solo cuando la fuente los respalde explícitamente.
- Opcionalmente, eventGroupId para agrupar en un mismo acto una transferencia y un cambio de ubicación sin fusionar sus evidencias.

### Reglas que deberá aplicar el futuro consumidor

1. No equiparar mención, posesión, propiedad, uso y ubicación: son relaciones distintas.
2. No declarar robo por cambio de poseedor: exigir evidencia del poseedor anterior y del receptor, o clasificar el caso como insuficiente.
3. No declarar transferencia válida si falta uno de los extremos; registrar cobertura parcial.
4. No declarar contradicción por dos ubicaciones simultáneas si la cronología empata, hay líneas temporales distintas, narrador no fiable, recuerdos, copias o múltiples ejemplares no descartados.
5. Detectar conflictos de custodia solo dentro del mismo objectId y timelineId, y únicamente con eventos soportados y orden temporal inequívoco.
6. Mantener cada hallazgo como candidate/unreviewed, con evidencias de ambos eventos y explicación de hipótesis alternativas.
7. Nunca editar el manuscrito ni completar datos ausentes por inferencia silenciosa.

### Separación de responsabilidades

- Carpeta 2: resolver menciones, identidades de objetos, roles de participantes, acciones y eventos narrativos; producir el contrato tipado con procedencia y evidencia.
- Carpeta 3: consumir ese contrato y evaluar continuidad/custodia/ubicación; convertir señales justificadas al informe editorial común.
- Carpeta 1: conservar texto fuente, estructura y offsets; no interpretar custodia narrativa.

Puerta de implementación: la auditoría de custodia queda bloqueada hasta que Carpeta 2 publique el contrato upstream y fixtures reales. Este bloqueo evita fabricar datos, duplicar extracción o generar falsos positivos.
## Consumo del contrato de eventos de Carpeta 2 — 2026-11-30

Carpeta 2 publicó el contrato versionado 0.1.0 en `2/src/narrative-object-events.ts`. Valida lotes explícitos con evidencia que incluye projectId, documento, revisión, offsets UTF-16 y fragmento literal. Las transferencias requieren poseedor origen/destino y los movimientos requieren ubicación origen/destino; el módulo no extrae semántica.

Carpeta 3 incorpora `narrative-object-event-batch-adapter.ts`, que comprueba versión del contrato e identidad del snapshot antes de delegar al auditor 0.2.0. El adaptador no resuelve entidades ni recalcula eventos. Las pruebas verifican la señal de uso después de pérdida, el rechazo de sobres de otro contrato/proyecto/revisión y la conservación de eventos ambiguos.

Estado real: contrato validador y adaptador consumidor implementados; productor semántico de eventos en Carpeta 2 y flujo E2E desde texto hasta evento siguen pendientes. No se debe llamar a esto extracción end-to-end.
### Salida editorial compuesta

La función `auditNarrativeObjectEventBatchToEditorialFindings` combina el adaptador de lote, el auditor 0.2.0 y el adaptador editorial existente. El resultado devuelve el informe de continuidad y los hallazgos editoriales del mismo snapshot. Las señales mantienen estado `candidate/unreviewed` y ambas evidencias. La prueba unitaria confirma el recorrido completo desde el lote validado hasta el hallazgo, pero no sustituye una prueba E2E con extractor semántico real de Carpeta 2.

## Corrección 0.2.1 — precedencia de destrucción sobre pérdida

Una vez registrado un evento `destroyed`, un evento posterior `lost` no degrada el estado de indisponibilidad. La destrucción permanece como causa activa hasta que un evento explícito `repaired` la restablezca. Así se evita que la secuencia `destroyed → lost → found → used` se interprete como una recuperación ordinaria: `found` sigue generando revisión y `used` continúa vinculado a la destrucción original.

La secuencia `lost → found → used` conserva su comportamiento anterior. La precedencia solo se aplica dentro del mismo `objectId` y `timelineId`, y solo sobre eventos respaldados con cronología no empatada. Esta regla no confirma una contradicción; produce señales candidatas con ambas evidencias.
