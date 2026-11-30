# Lector incremental TXT/Markdown

**Módulo:** `src/text-document-stream-reader.ts`  
**Estado:** primera implementación; pruebas automatizadas añadidas, ejecución integrada pendiente.  
**Alcance:** lectura secuencial de TXT/Markdown desde un `Iterable` o `AsyncIterable` de fragmentos `Uint8Array`, sin abrir rutas ni depender de servicios externos.

## API pública

`readTextDocumentStream({ fileName, chunks, onChunk, encoding?, maxBytes?, maxTextUnits?, maxChunkTextUnits?, signal? })`

El callback `onChunk` recibe un objeto con:

- `index`: índice determinista del fragmento de salida.
- `text`: texto decodificado exactamente, sin normalizar.
- `sourceByteStart` y `sourceByteEnd`: offsets absolutos de bytes en el archivo original; fin exclusivo.
- `textStartUtf16` y `textEndUtf16`: offsets absolutos UTF-16 respecto al texto decodificado; fin exclusivo.

El resultado final contiene metadatos, bytes leídos, unidades UTF-16 emitidas y advertencias. Si falla o se cancela, devuelve `rejected` o `cancelled` con progreso acumulado. El texto ya entregado a callbacks no se revoca: el consumidor debe descartar su acumulación si el estado final no es `complete`. Un callback síncrono que termina correctamente se contabiliza como entregado incluso si activa la cancelación al final; una promesa pendiente interrumpida por AbortSignal no se contabiliza como completada.

## Backpressure y memoria

Se solicita el siguiente elemento del iterador después de completar los callbacks del actual. Si `onChunk` devuelve una promesa, el lector la espera. Así el consumidor marca el ritmo de lectura y no se acumula la totalidad del libro dentro de este módulo.

El lector retiene únicamente el fragmento de entrada actual, hasta tres bytes iniciales mientras determina un posible BOM y los bytes insuficientes para completar un punto de código. El tamaño máximo de un fragmento de entrada es 1 MiB; el archivo y el texto respetan los límites duros de 64 MiB del lector normal. El tamaño máximo de fragmento de salida se puede ajustar entre 2 unidades UTF-16 y 1 MiB.

## Codificación y offsets

- BOM UTF-8 y UTF-16LE/BE puede llegar dividido en varios elementos del flujo.
- UTF-8 se decodifica estrictamente; no se insertan caracteres de reemplazo.
- UTF-16LE/BE conserva pares sustitutos completos, incluso cuando sus cuatro bytes llegan en fragmentos diferentes.
- Windows-1252 requiere declaración explícita.
- Los offsets de bytes incluyen el BOM; el offset UTF-16 cero apunta al primer carácter decodificado tras el BOM.
- Los fragmentos de salida solo terminan en límites de puntos de código; nunca parten una secuencia de bytes o un par sustituto.

Los rangos byte y UTF-16 son contiguos y reconstruibles si el resultado final es `complete`. Los offsets UTF-16 se refieren al texto concatenado en el orden de emisión.

## Cancelación y errores

`AbortSignal` cancela la espera de la fuente o la entrega de un callback pendiente, y el lector solicita cerrar el iterador mediante `return()` cuando está disponible. Si el callback estaba realizando efectos externos cuando se canceló, el lector no puede deshacerlos. La fuente puede implementar su propio cierre de recursos en `return()` o `finally`.

Se validan nombre/formato, callback, AbortSignal, codificación y límites antes de inicializar el iterador de entrada; una fuente inválida no debe ejecutar ni siquiera su fábrica. Se informan explícitamente origen fallido, fragmento inválido, tamaño excesivo, presupuesto de bytes/texto, codificación incompatible, secuencia truncada, callback fallido y cancelación. Al fallar la fuente o el consumidor, se solicita el cierre del iterador cuando ofrece `return()`. Una salida parcial nunca se declara completa.

## Relación con el lector completo y límites

El lector completo `readTextDocument` sigue siendo la opción que devuelve una instantánea inmutable con mapa byte↔UTF-16. El lector streaming no construye ni retiene una instantánea o un mapa global: entrega rangos por fragmento para permitir procesamiento incremental. Si se necesita consulta aleatoria posterior, el consumidor debe persistir los checkpoints/metadatos o usar el lector completo.

Este módulo no implementa lectura desde sistema de archivos, decodificación UTF-32, EPUB/PDF/DOCX, OCR, reconstrucción de maquetación ni segmentación lingüística. La recuperación tras un error requiere que el origen vuelva a iniciarse; no se reanuda automáticamente desde un offset arbitrario.

## Pruebas

La suite cubre BOM y caracteres divididos, UTF-8/UTF-16LE/BE, Windows-1252 explícito, rangos contiguos, backpressure, cancelación durante lectura y callback, errores de origen/consumidor, presupuestos, archivos vacíos y entradas malformadas.

La suite de streaming incluye una prueba diferenciada para el progreso cuando la cancelación ocurre al final de un callback síncrono frente a un callback asíncrono pendiente, además de regresiones sobre validación previa a la inicialización (límites, señal y codificación), fábrica de iterador defectuosa y limpieza ante fallo del consumidor. El archivo de pruebas contiene 26 casos. No se ejecutó en un checkout local. La ejecución del paquete completo sigue pendiente; no atribuirle un resultado hasta ejecutar typecheck, build y todas las pruebas en el mismo snapshot.
