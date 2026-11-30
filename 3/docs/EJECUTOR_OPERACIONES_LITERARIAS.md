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

Doce pruebas cubren ejecución exclusiva del handler solicitado, contexto de deadline/cancelación, cancelación en cola, límites de concurrencia, límite de cola, timeout, resultados parciales, rechazo de solicitudes y validación del registro. La suite de Área 3 y los workflows de integración verifican el paquete completo.

## Próximos pasos

1. Definir la interfaz del anfitrión para resolver `documentIds` a snapshots versionados e inmutables.
2. Implementar el registro de producción completo de 27 handlers, conectando cada ID a su auditor real.
3. Añadir pruebas de contrato para cada handler y para el cargador de documentos.
4. Verificar que ninguna operación se ejecute sin una solicitud explícita de la interfaz.


## Semántica adicional de cola, cancelación y presupuesto

- La cola es FIFO; sus límites son independientes por instancia. Por defecto admite dos ejecuciones simultáneas y 32 solicitudes en espera. Los rangos configurables son 1–32 ejecuciones y 0–1.000 en espera.
- La solicitud se valida, copia y congela antes de entrar en cola; la mutación posterior del objeto del llamador no afecta a la tarea.
- El plazo empieza cuando el handler inicia, no durante la espera en cola. Se toma de `maxDurationMs`, con 300.000 ms como valor predeterminado.
- La cancelación de una solicitud en espera la retira y no invoca el handler. Una cola llena rechaza la nueva solicitud con `QUEUE_FULL`.
- Los handlers reciben un token cooperativo, deadline, `remainingMs()` y `throwIfCancelled()`. Los handlers deben comprobar periódicamente el token y liberar sus recursos al cancelarse.
- Si un handler ignora timeout/cancelación y sigue pendiente, el executor devuelve el estado correspondiente, pero conserva ocupado el cupo de concurrencia hasta que la promesa original se resuelva/rechace. Esto evita superar el máximo real de tareas activas. Una promesa que nunca termina puede dejar un cupo ocupado indefinidamente; JavaScript no permite forzar la terminación externa de una promesa.
- Un resultado solo es `partial` cuando el propio handler devuelve `{ executionStatus: "partial", data, warnings, omissions }`; el executor no inventa datos parciales ni omisiones.

## Límites aún no resueltos

No hay enforcement real de memoria/heap, prioridades de cola, retry automático, recuperación persistente, DAG, caché ni resolución de `documentIds` a snapshots. Los presupuestos de texto/elementos deben ser aplicados por cada handler. El registro de producción que conecta los 27 IDs con las funciones especializadas sigue pendiente del anfitrión. Los reintentos se posponen hasta declarar idempotencia y política segura por operación.

## Validación del executor

CI Área 3 #46349933999: typecheck y build aprobados; **650/650 pruebas aprobadas, 0 fallidas y 0 omitidas**. Incluye la regresión que comprueba que una tarea no cooperativa conserva su cupo activo después de reportar timeout.



### Revalidación final de cancelación activa

CI Área 3 #46350110456: typecheck y build aprobados; **651/651 pruebas aprobadas**, 0 fallidas y 0 omitidas. Se añadió una prueba de cancelación cooperativa durante una ejecución activa y liberación del cupo tras finalizar el handler.


## Validación integral posterior

- CI Área 3 #46350191662: typecheck/build y **651/651 pruebas** aprobadas.
- CI 2→3 #46350191704: typecheck/build, Área 2 421/421, Área 3 651/651 y E2E 8/8 aprobados.
- CI 1→2→3 #46350191765: typecheck/build, Área 1 391/391, Área 2 421/421, Área 3 651/651 y E2E 14/14 aprobados.
- El caso de timeout no cooperativo retiene el cupo; el caso de cancelación cooperativa permite liberar el cupo al finalizar el handler.


## Entrada de documentos: frontera con el anfitrión

El módulo `src/literary-document-resolver.ts` define `LiteraryDocumentSnapshotProvider` y `resolveLiteraryDocumentSnapshots(request, provider)`. El anfitrión sigue siendo responsable de localizar/leer los documentos y decidir qué revisión entrega. Carpeta 3 valida que el resultado corresponda exactamente al proyecto y a los IDs solicitados, rechaza duplicados/ausencias/extras y metadatos inválidos, y devuelve copias congeladas en el orden de la solicitud.

Este resolver no ejecuta analizadores, no lee archivos, no transforma el manuscrito y no sustituye los productores narrativos de Carpeta 2. El tipo de idioma actual de `DocumentSnapshot` solo admite `es | pt | en | und`; la ampliación a los 30 idiomas debe coordinarse con el catálogo lingüístico compartido antes de declarar cobertura multilingüe.

La prueba `tests/literary-document-resolver.test.mjs` define ocho casos de contrato. Su ejecución y el typecheck/build del snapshot que incorpora el resolver siguen pendientes de CI.


## Contexto común para handlers

`src/literary-handler-context.ts` define `LiteraryHandlerContext` y `createLiteraryHandlerContext(execution, projectId, documents, narrative?)`. Reúne los controles cooperativos del executor, snapshots resueltos e inmutables y, cuando la operación lo necesita, un sobre de conocimiento narrativo de Carpeta 2 con versión, proyecto, documentos de alcance y payload DTO.

El constructor verifica que todos los snapshots pertenezcan al proyecto solicitado, que no haya IDs repetidos y que las referencias del sobre narrativo estén dentro del conjunto de documentos resuelto. Copia los snapshots y clona profundamente el payload narrativo; rechaza ciclos, accesores, símbolos, prototipos personalizados y valores que no sean JSON. El objeto original del productor no se congela ni modifica.

**Estado:** contrato y nueve pruebas definidos; aún no se conecta automáticamente al executor. El siguiente paso es orquestar resolución y construcción de contexto dentro del camino de ejecución, sin ejecutar operaciones adicionales.


## Orquestación del contexto desde el executor

La llamada explícita `executor.execute(request, registry, options)` acepta ahora:

- `documentProvider(projectId, documentIds)`: obligatorio para la nueva ruta integrada; obtiene snapshots del anfitrión.
- `narrativeProvider(request, documents)`: opcional; puente al DTO versionado producido por Carpeta 2.

Cuando se proporciona `documentProvider`, el executor resuelve los documentos dentro de la ejecución limitada por deadline/cancelación, solicita el DTO narrativo solo si se configuró el proveedor, crea `LiteraryHandlerContext` y entrega ese contexto al único handler de la operación solicitada. Un error de resolución/contexto impide invocar el handler.

**Compatibilidad:** si no se proporciona `documentProvider`, se mantiene temporalmente la ruta heredada que entrega solo el contexto de ejecución. Esto evita una ruptura inmediata, pero no debe ser la configuración final de producción: el anfitrión deberá migrar y exigir el proveedor documental. El executor no abre archivos y no produce conocimiento narrativo.

Se añadieron cuatro pruebas de integración. Están publicadas, pero su ejecución, typecheck, build y CI de este snapshot siguen pendientes.


## Composición posterior de hallazgos editoriales

`aggregateEditorialFindingBatches` es una utilidad de composición de resultados y no una operación del executor. Recibe salidas de adaptadores editoriales ya ejecutados, identificadas por `sourceId`; conserva estado `complete/partial`, hallazgos, warnings y omissions. El estado global es parcial si cualquiera de las fuentes es parcial. Rechaza identificadores duplicados y contratos malformados, y devuelve una copia JSON independiente e inmutable.

No debe agregarse al dispatcher como un handler adicional: no analiza documentos ni responde a una intención editorial independiente. Tampoco fusiona hallazgos similares o promueve estados de revisión. La selección y ejecución de auditorías continúa bajo el control explícito de la solicitud del usuario.


El contrato de lote editorial mantiene por fuente `warnings`, `omissions` y `limitations` como canales distintos. Los adaptadores pueden indicar elementos no convertidos mediante advertencias y conservar las limitaciones de interpretación sin transformarlas en hallazgos adicionales. La utilidad de lote continúa siendo una etapa de composición posterior, no una operación ni un handler.


Los adaptadores de auditorías de personajes devuelven `status: complete | partial`. La condición parcial indica que uno o más elementos del informe no pudieron convertirse en hallazgos; no cambia el estado editorial de los hallazgos válidos, que permanecen candidatos sin revisar. El lote común conserva además las limitaciones originales de cada informe fuente. Esta composición sigue siendo una utilidad posterior a la auditoría y no una nueva operación del executor.
