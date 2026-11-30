# Ejecutor de operaciones literarias

**Módulo:** `src/literary-operation-executor.ts`  
**Despacho:** `src/literary-operation-dispatcher.ts`  
**Pruebas:** `tests/literary-operation-executor.test.mjs`

## Propósito y frontera

El executor administra la ejecución de una operación que el usuario ya solicitó. No descubre qué analizar, no crea solicitudes y no inicia tareas al cargar un libro. Recibe una solicitud explícita, un registro completo de handlers y, opcionalmente, un token de cancelación.

El dispatcher sigue siendo responsable de validar la solicitud, aislarla y seleccionar exactamente el handler solicitado. El executor es responsable de cola, concurrencia, plazo, cancelación cooperativa y envoltura de resultados. No reemplaza los analizadores ni implementa el registro especializado por defecto de los 27 IDs.

## Configuración y cola

`createLiteraryOperationExecutor(options)` crea una instancia aislada:

| Parámetro | Valor predeterminado | Rango |
|---|---:|---:|
| `maxConcurrent` | 2 | 1–32 |
| `maxQueued` | 32 | 0–1.000 |

- La cola es FIFO.
- La solicitud se valida, copia y congela antes de entrar en cola; cambiar el objeto original después no cambia la ejecución pendiente.
- La cola llena produce estado `rejected` con código `QUEUE_FULL`; no se llama al handler.
- Cancelar una solicitud en cola la retira antes de iniciar y produce `cancelled`.
- Cada instancia administra su propio contador y cola; no hay estado global compartido.
- El plazo comienza cuando el handler empieza, no mientras espera en cola.

## Contexto cooperativo del handler

Los handlers pueden aceptar un segundo argumento `context`; los handlers antiguos de un argumento siguen siendo compatibles.

- `context.signal.cancelled` y `context.signal.reason`: estado del token.
- `context.signal.throwIfCancelled()`: interrumpe cooperativamente el trabajo si fue cancelado.
- `context.signal.onCancel(listener)`: permite liberar recursos internos al cancelar.
- `context.deadlineAt`: instante límite.
- `context.remainingMs()`: tiempo restante estimado.
- `context.throwIfCancelled()`: comprueba cancelación y vencimiento.

El token es propio del paquete y no depende de APIs DOM. El anfitrión puede crear uno con `createLiteraryCancellationToken()` y llamar `cancel(reason)` como consecuencia de una acción explícita del usuario.

## Plazos y concurrencia física

El plazo se toma de `request.budgets.maxDurationMs`; si no se especifica, se usa el techo predeterminado de 300.000 ms. Al vencer, el executor marca el token, devuelve `timed-out` y comunica que no existe un resultado completo verificable.

**Una promesa JavaScript no puede terminarse a la fuerza desde fuera.** Si un handler ignora la cancelación y sigue ejecutándose, el executor conserva ocupado su cupo de concurrencia hasta que esa promesa se resuelva o rechace. Esto evita iniciar otra tarea y exceder de hecho `maxConcurrent`. Un handler que nunca coopera ni termina puede dejar un cupo ocupado indefinidamente; debe implementar comprobaciones cooperativas y liberar recursos.

La misma regla se aplica a una cancelación activa. La cancelación detiene el trabajo solo si el handler coopera. No se simula una terminación forzosa que el runtime no puede garantizar.

## Estados y resultados

- `completed`: el handler devolvió un resultado ordinario.
- `partial`: el handler devolvió explícitamente el sobre `{ executionStatus: "partial", data, warnings, omissions }`. El executor no inventa omisiones ni convierte un resultado ordinario en parcial.
- `cancelled`: cancelación solicitada antes o durante la ejecución.
- `timed-out`: se agotó el plazo.
- `failed`: el handler lanzó/rechazó con error.
- `rejected`: solicitud inválida o cola llena.

Cada sobre incluye identidad de solicitud/proyecto/operación, tiempos de inicio y fin, duración, advertencias, omisiones y, cuando aplica, código/mensaje de error. Los resultados cancelados o agotados no incluyen datos parciales no confirmados por el handler.

## Presupuestos aún responsabilidad del handler

El executor transmite y aplica el presupuesto temporal, pero los campos `maxTextUnits` y `maxItems` deben ser respetados por cada handler al recorrer sus datos. El contrato de solicitud actual no contiene el texto completo del libro, por lo que el executor no puede medir honestamente ese consumo por sí solo.

No se implementa límite real de heap/memoria, medición de tokens, retry automático, persistencia, caché ni planificación DAG. Los reintentos se posponen hasta que cada operación declare idempotencia y política segura de repetición; repetir automáticamente una operación sin ese contrato podría duplicar efectos.

## Pruebas

La suite del executor cubre despacho exclusivo, contexto de deadline, cancelación en cola, FIFO/concurrencia, cola llena, timeout, salida parcial explícita, snapshot de solicitudes, validación previa, fallo del handler y retención del cupo cuando una operación no cooperativa sigue activa.

## Estado de integración

El executor es una capacidad del paquete Área 3, invocable por el anfitrión después de una solicitud expresa. El registro de los 27 handlers especializados sigue siendo responsabilidad del wiring tipado del anfitrión; no se afirma que los 27 analizadores estén conectados por defecto.
