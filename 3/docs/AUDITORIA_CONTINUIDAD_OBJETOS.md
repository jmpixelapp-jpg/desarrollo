# Auditoría de continuidad de objetos narrativos

**Versión:** 0.2.0  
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
