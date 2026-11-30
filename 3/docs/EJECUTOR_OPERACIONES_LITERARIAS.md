# Ejecutor explícito de operaciones literarias

**ID:** EXEC-001  
**Versión:** 0.1.0  
**Estado:** implementado y exportado; registro de handlers de producción pendiente.  
**Ubicación:** `src/literary-operation-executor.ts` y `src/literary-operation-dispatcher.ts`.

## Propósito

Proporcionar el punto de ejecución controlado que recibe una solicitud explícita de la interfaz, valida la operación, invoca únicamente el handler correspondiente y devuelve un sobre de resultado uniforme. El ejecutor no selecciona operaciones, no analiza documentos por iniciativa propia y no crea tareas espontáneas.

## Flujo

1. La interfaz envía un `OperationRequest` al anfitrión.
2. El anfitrión invoca `executor.execute(request, registry)`; sin esta llamada no se ejecuta ningún handler.
3. `prepareLiteraryOperationRequest` valida la solicitud, copia los datos JSON permitidos y congela la copia aislada.
4. El ejecutor busca el handler de la operación solicitada y llama a `dispatchLiteraryOperation` con ese único handler.
5. El handler recibe un contexto cooperativo con deadline, cancelación y tiempo restante.
6. El ejecutor devuelve un resultado `completed`, `partial`, `cancelled`, `timed-out`, `failed` o `rejected`.

## Límites y garantías

- Concurrencia configurable entre 1 y 32; valor predeterminado: 2.
- Cola configurable entre 0 y 1.000; valor predeterminado: 32.
- Duración máxima por solicitud: hasta 300.000 ms; valor predeterminado: 300.000 ms.
- Copia de `options` limitada a 20.000 nodos y 1 MiB UTF-8.
- La validación rechaza prototipos personalizados, símbolos, accesores, propiedades no enumerables, arreglos dispersos, ciclos, números no finitos y exceso de profundidad.
- Una solicitud cancelada antes de comenzar no invoca el handler.
- Un timeout o cancelación se representa en el resultado; el handler debe cooperar revisando el contexto para detener trabajo interno.
- Una cola llena rechaza la solicitud sin ejecutar el handler.
- Los resultados parciales conservan sus advertencias y omisiones.

## Registro de handlers

`createLiteraryOperationHandlerRegistry` valida un registro completo para los 27 IDs declarados en `LITERARY_OPERATION_IDS`. Rechaza IDs desconocidos, handlers ausentes, accesores y propiedades no enumerables, y devuelve un registro congelado.

**Importante:** el ejecutor no inventa ni fabrica los 27 handlers. El anfitrión todavía debe construir y suministrar el registro de producción con las funciones reales de cada auditor. Las funciones exportadas por el motor no se consideran conectadas automáticamente por el mero hecho de estar exportadas.

## Contrato de solicitud y datos

La solicitud actual contiene `requestId`, `projectId`, `documentIds`, `operation`, `options` y presupuestos. No incorpora por sí misma un repositorio documental ni un cargador de snapshots. La integración del anfitrión debe resolver los IDs y entregar al handler los datos de lectura mediante el contrato de entrada acordado; no se debe simular acceso a documentos desde el ejecutor.

## Pruebas

Nueve pruebas cubren ejecución exclusiva del handler solicitado, contexto de deadline/cancelación, cancelación en cola, límites de concurrencia, límite de cola, timeout, resultados parciales, rechazo de solicitudes y validación del registro. La suite de Área 3 y los workflows de integración verifican el paquete completo.

## Próximos pasos

1. Definir la interfaz del anfitrión para resolver `documentIds` a snapshots versionados e inmutables.
2. Implementar el registro de producción completo de 27 handlers, conectando cada ID a su auditor real.
3. Añadir pruebas de contrato para cada handler y para el cargador de documentos.
4. Verificar que ninguna operación se ejecute sin una solicitud explícita de la interfaz.
