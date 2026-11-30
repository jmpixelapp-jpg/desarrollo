# Lector incremental TXT/Markdown

**Módulo:** `src/text-document-stream-reader.ts`  
**Estado:** primera implementación; lector y benchmark reproducible validados por CI en 2026-11-30.  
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

El lector retiene únicamente el fragmento de entrada actual, el prefijo mínimo necesario para decidir si existe BOM (como máximo tres bytes) y los bytes insuficientes para completar un punto de código. Si el primer byte no puede iniciar una BOM, empieza a decodificar sin esperar otros fragmentos; si empieza con `EF`, `FE` o `FF`, espera solo los bytes necesarios para resolver ese prefijo. El tamaño máximo de un fragmento de entrada es 1 MiB; el archivo y el texto respetan los límites duros de 64 MiB del lector normal. El tamaño máximo de fragmento de salida se puede ajustar entre 2 unidades UTF-16 y 1 MiB.

## Codificación y offsets

- BOM UTF-8 y UTF-16LE/BE puede llegar dividido en varios elementos del flujo.
- UTF-8 se decodifica estrictamente; no se insertan caracteres de reemplazo.
- UTF-16LE/BE conserva pares sustitutos completos, incluso cuando sus cuatro bytes llegan en fragmentos diferentes.
- Windows-1252 requiere declaración explícita.
- Los offsets de bytes incluyen el BOM; el offset UTF-16 cero apunta al primer carácter decodificado tras el BOM.
- Los fragmentos de salida solo terminan en límites de puntos de código; nunca parten una secuencia de bytes o un par sustituto.

Los rangos byte y UTF-16 son contiguos y reconstruibles si el resultado final es `complete`. Los offsets UTF-16 se refieren al texto concatenado en el orden de emisión.

## Cancelación y errores

`AbortSignal` cancela la espera de la fuente o la entrega de un callback pendiente, y el lector solicita cerrar el iterador mediante `return()` cuando está disponible. Si el callback estaba realizando efectos externos cuando se canceló, el lector no puede deshacerlos. La fuente puede implementar su propio cierre de recursos en `return()` o `finally`. En particular, si el iterador está bloqueado esperando I/O interno, `return()` puede quedar en cola hasta que esa espera termine; el productor debe cooperar con la misma señal de cancelación (por ejemplo, capturándola en su closure) para abortar el I/O subyacente.

Se validan nombre/formato, callback, AbortSignal, codificación y límites antes de inicializar el iterador de entrada; una fuente inválida no debe ejecutar ni siquiera su fábrica. Se informan explícitamente origen fallido, fragmento inválido, tamaño excesivo, presupuesto de bytes/texto, codificación incompatible, secuencia truncada, callback fallido y cancelación. Al fallar la fuente o el consumidor, se solicita el cierre del iterador cuando ofrece `return()`. Una salida parcial nunca se declara completa.

## Relación con el lector completo y límites

El lector completo `readTextDocument` sigue siendo la opción que devuelve una instantánea inmutable con mapa byte↔UTF-16. El lector streaming no construye ni retiene una instantánea o un mapa global: entrega rangos por fragmento para permitir procesamiento incremental. Si se necesita consulta aleatoria posterior, el consumidor debe persistir los checkpoints/metadatos o usar el lector completo.

Este módulo no implementa lectura desde sistema de archivos, decodificación UTF-32, EPUB/PDF/DOCX, OCR, reconstrucción de maquetación ni segmentación lingüística. La recuperación tras un error requiere que el origen vuelva a iniciarse; no se reanuda automáticamente desde un offset arbitrario.

## Pruebas

La suite cubre BOM y caracteres divididos, UTF-8/UTF-16LE/BE, Windows-1252 explícito, rangos contiguos, backpressure, cancelación durante lectura y callback, errores de origen/consumidor, presupuestos, archivos vacíos y entradas malformadas.

La suite funcional de streaming contiene 28 casos. La suite actual y el runner se ejecutaron en CI cruzada #46349942846, commit 922a553e2877b4567e94067d15154eb0cfdbf2be: typecheck/build aprobados; Área 1 391/391, Área 2 421/421, Área 3 650/650 e integración 14/14. Benchmark ASCII con entrada/salida de 64 KiB: 16 MiB en 517,854 ms (30,90 MiB/s), RSS muestreado 76.128.256 B, heap 6.529.576 B; 64 MiB en 1.909,666 ms (33,51 MiB/s), RSS 133.746.688 B, heap 9.905.488 B. Escenario UTF-8 mixto de 16 MiB con entrada de 65.535 bytes: 126,548 ms (126,43 MiB/s), 11.534.336 unidades UTF-16 conservadas, RSS 134.139.904 B, heap 8.666.456 B. Consumidor lento de 1 MiB: 64,503 ms (15,50 MiB/s), callback medio 1,065 ms y máximo 1,264 ms. En los cuatro escenarios el productor mantuvo como máximo un fragmento de entrada pendiente, cero al final y rangos byte/UTF-16 contiguos. RSS/heap son muestras periódicas, no picos garantizados. El corpus sintético no representa extracción completa PDF/EPUB/DOCX ni rendimiento Android/desktop.


## Benchmark reproducible de memoria y backpressure

El ejecutor bench/stream-reader-benchmark.mjs mide el lector con una fuente sintética generada al vuelo. No construye ni retiene un buffer del tamaño del documento; el callback consume y descarta cada fragmento.

Desde la carpeta 1:

    npm run bench

Escenarios predeterminados:
- 16 MiB y 64 MiB ASCII, entrada de 64 KiB y salida de 64 Ki unidades UTF-16.
- 16 MiB UTF-8 mixto (Latin, Arabic, Han y emoji), entrada de 65.535 bytes para cortar secuencias multibyte entre fragmentos y salida máxima de 64 Ki unidades UTF-16.
- 1 MiB con consumidor lento (1 ms de espera por callback), salida de 32 Ki unidades UTF-16.

Cada escenario emite una línea JSON con bytes generados/leídos, fragmentos de entrada/salida, tiempo, throughput, latencia media/máxima del callback, máximo de fragmentos de entrada pendientes y memoria RSS/heap muestreada. Se comprueba que los rangos byte/UTF-16 sean contiguos, que la lectura termine y que el productor no mantenga más de un fragmento pendiente.

Parámetros opcionales:

    npm run bench -- --sizes-mib=8,32 --input-chunk-kib=32 --output-chunk-kib=64 --slow-size-mib=1 --slow-consumer-delay-ms=2 --sample-every=8

Las mediciones RSS/heap son muestras periódicas, no un profiler de asignaciones ni un máximo matemático. El corpus es ASCII sintético: permite comparar el coste del flujo y demostrar la espera al consumidor, pero no sustituye benchmarks con UTF-8 multibyte, escrituras RTL/CJK, archivos reales, extracción PDF/EPUB/DOCX o dispositivos Android/desktop.

npm test incluye cinco escenarios automatizados: 16 MiB, 64 MiB, UTF-8 mixto con cortes multibyte, consumidor lento y rechazo de límites inválidos. El runner de línea de comandos ejecuta también el escenario UTF-8 mixto. El benchmark debe permanecer como diagnóstico reproducible; no se deben convertir cifras de una máquina CI en garantía general de rendimiento.


## Revalidación vigente del benchmark — run 46350028099

La ejecución más reciente de main fue aprobada en CI cruzada #46350028099 (commit 10bacec52ed22527d769f3f687bb73dfa62e3e6e): Área 1 391/391, Área 2 421/421, Área 3 650/650 e integración 14/14.

Resultados medidos por el runner de esa ejecución:
- ASCII 16 MiB: 753,229 ms (21,24 MiB/s), RSS muestreado 75.780.096 B y heap 6.587.664 B.
- ASCII 64 MiB: 2.898,836 ms (22,08 MiB/s), RSS 133.005.312 B y heap 9.587.440 B.
- UTF-8 mixto 16 MiB: 199,361 ms (80,26 MiB/s), 11.534.336 unidades UTF-16 preservadas, RSS 133.398.528 B y heap 8.460.904 B.
- Consumidor lento 1 MiB: 78,393 ms (12,76 MiB/s), callback medio 1,008 ms y máximo 1,317 ms.

En todos los casos hubo como máximo un fragmento de entrada pendiente y los rangos se mantuvieron contiguos. Las diferencias respecto a runs anteriores muestran variación de carga de CI: usar los datos como referencia de esa ejecución, no como garantía de throughput o memoria en otros equipos.


## Checkpoint verificable y reanudación por rango

La API pública añade dos tipos y una versión de esquema:
- TextDocumentStreamSourceIdentity: projectId, documentId, revision, longitud completa en bytes y SHA-256.
- TextDocumentStreamResumeCursor: identidad de fuente, codificación, BOM, longitud del BOM, siguiente offset absoluto de bytes, siguiente offset absoluto UTF-16 e índice del siguiente fragmento.
- TEXT_DOCUMENT_STREAM_RESUME_CURSOR_VERSION: versión serializable del cursor.

### Primera lectura

El consumidor entrega sourceIdentity al leer desde byte cero. Cada fragmento recibido por onChunk contiene resumeCursor con el punto inmediatamente posterior a ese fragmento. El cursor se crea únicamente después de que onChunk haya completado correctamente; la aplicación debe persistirlo solo después de que sus propios efectos de ese fragmento queden confirmados.

El SHA-256 y la longitud describen el archivo completo, no el fragmento actual. La capa de carga debe obtener/verificar esos metadatos. El lector valida el formato y consistencia de los metadatos y los compara al reanudar, pero **no calcula ni vuelve a verificar el hash del archivo**.

### Reanudar

Después de reiniciar, la capa de carga debe posicionar el origen exactamente en cursor.nextByteOffset y entregar a chunks únicamente los bytes restantes. Debe pasar de nuevo el mismo sourceIdentity y el cursor serializado en resumeFrom. No debe volver a enviar el BOM. El lector conserva codificación/BOM del cursor y mantiene offsets byte y UTF-16 absolutos y el índice global de fragmentos.

El resultado completo de una lectura reanudada conserva byteLength, textLengthUtf16 y chunksEmitted de todo el documento. En progress, bytesReceived y bytesConsumed son offsets absolutos del origen; al reanudar parten del offset del cursor.

### Validaciones y límites

Se rechazan cursores de otro proyecto/documento/revisión, o cuyo byteLength/SHA-256 no coincida; codificación contradictoria; versión, BOM, longitud o offsets inválidos; límites excedidos; fuente más larga o más corta que la longitud declarada. La lectura reanudada no confía en offsets suministrados arbitrariamente y valida el cursor antes de crear el iterador.

El cursor es serializable y validado por esquema/identidad, pero no es una firma criptográfica. Trátese como un checkpoint interno de la aplicación y no como un token de autorización. Si el consumidor confirma un cursor antes de confirmar el texto asociado, puede saltarse ese fragmento tras un fallo: la persistencia del cursor debe ser parte de la misma transacción lógica que la aceptación del texto.

Para un cursor reanudable, la aplicación debe mantener estable la fuente y su revisión. El hash declarado no prueba por sí mismo que el iterador aportado después sea correcto; ese enlace corresponde al cargador o adaptador de almacenamiento.

### Pruebas añadidas

La suite incluye casos de cancelación y reanudación tras JSON, preservación de offsets absolutos y BOM, reanudación sobre límites UTF-8 multibyte, rechazo de identidad distinta (proyecto/documento/revisión/longitud/hash), cursor fuera de rango, codificación contradictoria, longitud real que no coincide y hash malformado. Estos casos forman parte de las siete pruebas nuevas añadidas a la suite.


## Adaptador de fuente por rangos (ING-019)

readTextDocumentStreamFromRangeSource permite conectar un almacenamiento con seek o lectura aleatoria al mismo lector incremental, sin que el área 1 dependa de una biblioteca de filesystem concreta.

La interfaz TextDocumentStreamRangeSource requiere:
- identity: metadatos del archivo completo (proyecto, documento, revisión, byteLength y SHA-256 declarado);
- readRange(startByteOffset, maxLength, signal): devuelve Uint8Array del rango solicitado o un fragmento más corto;
- close(): libera el descriptor/handle si la implementación lo necesita. Es opcional, y cuando existe el adaptador lo invoca exactamente una vez tras la operación.

La entrada permite establecer chunkByteLength entre 1 byte y 1 MiB. El adaptador solicita rangos consecutivos, acepta resultados parciales, rechaza una respuesta más larga que el rango pedido y detiene el flujo si devuelve cero bytes antes de alcanzar la longitud declarada. El lector valida al final que se haya alcanzado el byteLength total.

Para reanudar, se combina con resumeFrom de ING-018. La primera solicitud de rango parte de cursor.nextByteOffset; los offsets byte/UTF-16 y el índice de fragmento se mantienen absolutos, y no se vuelve a emitir el BOM.

El adaptador copia y valida la identidad antes de iniciar la lectura. La fuente debe permanecer estable durante la operación; readRange debe respetar AbortSignal o close debe cancelar/desbloquear I/O pendiente. Los errores del consumidor, de rango, truncamiento, cancelación y errores de cierre se comunican como resultado no completo, sin presentar el archivo como íntegro.

**Límite de confianza:** el adaptador no abre archivos, no calcula SHA-256 ni verifica el contenido del archivo por sí mismo. El almacenamiento anfitrión debe calcular/verificar hash y revisión, y garantizar que el rango devuelto corresponde al offset solicitado. La API no importa módulos de otras áreas ni presupone un backend específico.

### Pruebas

Se añadieron nueve casos automatizados a tests/text-document-stream-reader.test.mjs: lectura con rangos cortos, reanudación desde cursor absoluto, detección de truncamiento, rechazo de rangos sobredimensionados, cierre ante error del consumidor, validación del tamaño de bloque, cancelación de lectura pendiente, limpieza tras error de readRange y detección de close que lanza undefined.


### Tratamiento de fallos de lectura y cierre

El adaptador diferencia el error de lectura del error al liberar el recurso. Si `readRange` falla, el resultado conserva el rechazo del origen y `close` se ejecuta una vez. Si `close` falla, el resultado usa `range-source-close-failed` y conserva el progreso conocido de la lectura. La detección del fallo de cierre usa un indicador independiente del valor lanzado: incluso `throw undefined` o una promesa rechazada con `undefined` deben marcar el cierre como fallido. En ese caso el error de liberación tiene precedencia, porque no puede declararse la operación íntegra mientras no se confirme la limpieza.

Las validaciones previas que ya han aceptado una fuente con método `close` también liberan ese recurso si la identidad o el tamaño de bloque son inválidos. Una entrada que no cumple el contrato mínimo de fuente no transfiere la propiedad del recurso al adaptador.

Se agregan dos regresiones: fallo de `readRange` con cierre garantizado y fallo asíncrono de `close` que lanza `undefined`, verificando el código de error y los offsets de progreso preservados.


### Validación CI del adaptador por rangos

En el workflow Cross-area contract integration #46351747614 (commit `e88eaaf12807823a9b5a490562f82759c7f7a67e`) pasaron typecheck/build de las tres áreas, Área 1 407/407, Área 2 444/444, Área 3 706/706 e integración 14/14. Esto valida el contrato y las regresiones con fuentes de prueba, no una integración con el backend de almacenamiento real.


## Fuente nativa Blob/File local (ING-020)

`createBlobTextDocumentRangeSource(blob, identity)` convierte un `Blob` o `File` del entorno web en una `TextDocumentStreamRangeSource` lista para `readTextDocumentStreamFromRangeSource`. No importa paquetes externos ni llama a una API de red.

Antes de leer, valida la identidad de origen y que `blob.size` coincida exactamente con `identity.byteLength`. Cada solicitud crea un `slice(start, end)` y consume su `ReadableStream`; la memoria de bytes materializada queda limitada por `maxLength` (máximo 1 MiB), no por el tamaño del archivo completo. No usa `blob.arrayBuffer()` sobre el archivo entero.

La lectura comprueba límites, comprueba AbortSignal antes y durante el consumo y cancela el lector del fragmento cuando recibe abort. El `close()` de esta fuente es intencionalmente no-op: Blob/File no expone un descriptor de almacenamiento que el adaptador deba liberar; el reader del rango se libera por solicitud.

`File` implementa la interfaz Blob, por lo que un archivo elegido en un selector local puede conectarse directamente. El tamaño se comprueba aquí, pero SHA-256 y revisión siguen siendo responsabilidad del cargador: el adaptador no calcula ni certifica la huella del contenido.

### Pruebas ING-020

Tres casos nuevos comprueban lectura UTF-8/BOM por rangos acotados, reanudación desde cursor serializado y rechazo de identidad/offset/tamaño inválidos, incluida cancelación ya solicitada.


### Validación CI de Blob/File

El workflow [Cross-area contract integration #46352295987](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46352295987), commit `5e9bbc1fb208922449e97103f6934440fdabe239`, aprobó typecheck/build de las tres áreas, Área 1 410/410, Área 2 446/446, Área 3 725/725 e integración 14/14. El resultado valida la fábrica `createBlobTextDocumentRangeSource` con instancias Blob controladas y las tres regresiones añadidas. No prueba el selector del host ni una fuente FileHandle de Node/Electron.


## Fuente nativa FileHandle Node.js/Electron (ING-021)

`createNodeFileHandleTextDocumentRangeSource(fileHandle, identity, options)` permite que el anfitrión entregue un descriptor FileHandle ya abierto a la fuente de rangos. La función es asíncrona porque valida metadatos del descriptor con `stat()` antes de devolver la fuente. Solo acepta archivos regulares, y el tamaño real debe coincidir exactamente con `identity.byteLength`.

La lectura usa el método posicional `read(buffer, bufferOffset, length, position)`, por lo que no altera ni depende del cursor secuencial compartido del descriptor. Cada buffer se limita a lo solicitado (máximo 1 MiB). Se aceptan lecturas parciales; el adaptador genérico ING-019 vuelve a pedir desde el primer byte no recibido. El resultado de `read` se valida: `bytesRead` debe ser entero seguro entre cero y el tamaño del buffer.

Por defecto `closeOnFinish: true` transfiere la propiedad del descriptor al adaptador y se cierra tras terminar, fallar o cancelar; también se cierra si falla la validación previa una vez aceptado el contrato mínimo del descriptor. El anfitrión puede usar `closeOnFinish: false` para conservar propiedad, pero será responsable de cerrar el handle. Una fuente que ya completó/cerró no acepta nuevas lecturas.

**Límite de cancelación:** `FileHandle.read` no acepta AbortSignal. La señal se comprueba antes y después de cada lectura; una llamada nativa ya pendiente no se puede interrumpir con esta API y el cierre puede esperar a que finalice. Para mejorar capacidad de respuesta se recomiendan fragmentos pequeños, sin afirmar cancelación instantánea.

**Límite de integridad:** `stat` comprueba tipo y longitud, pero no verifica contenido. El cargador debe calcular SHA-256 sobre el archivo de la misma revisión y usar esa identidad al abrir/entregar el handle. El adaptador no importa `node:fs`, no abre rutas y no añade dependencias; el host es quien decide qué archivo abrir y con qué permisos.

### Pruebas ING-021

Seis casos: FileHandle real sobre archivo temporal UTF-8/BOM y cierre; cancelación/reanudación tras cerrar y reabrir; lecturas cortas simuladas con offsets posicionales contiguos; rechazo y cierre ante directorio/tamaño incorrecto; opción de propiedad del host; y AbortSignal ya abortada que impide invocar `read`.


### Validación CI de FileHandle Node/Electron

El workflow [Cross-area contract integration #46353080692](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46353080692), commit `936d405cab207071187f445b6ffe734721eed39f`, aprobó typecheck/build 1/2/3, Área 1 416/416, Área 2 446/446, Área 3 746/746 e integración 14/14. La suite incluye archivo temporal real abierto con `node:fs/promises`, reanudación tras cerrar/reabrir y casos controlados de lectura parcial, tamaño, tipo de archivo, propiedad y cancelación previa. No prueba todavía la selección del archivo en el host Electron ni un flujo de verificación SHA-256 externo.


## Verificación SHA-256 real para FileHandle (ING-022)

Sha256 en src/sha256.ts procesa bytes incrementalmente con bloques de 64 bytes y estado fijo. No usa WebCrypto, APIs de Node ni paquetes externos, y no retiene el contenido completo. Se exporta desde la entrada pública.

createVerifiedNodeFileHandleTextDocumentRangeSource(fileHandle, identity, options) realiza un pase completo de SHA-256 sobre el descriptor posicional recibido antes de devolver la fuente al consumidor. Por defecto usa bloques de 256 KiB, con máximo configurable de 1 MiB. Admite lecturas cortas, repite desde el primer byte no leído y rechaza EOF prematuro, contadores inválidos o digest diferente de identity.sha256.

La fábrica toma una firma de metadatos del mismo descriptor (size/dev/ino/mode/mtimeMs/ctimeMs), la compara al finalizar la verificación y vuelve a revisarla antes/después de cada rango posterior. La discrepancia provoca rechazo antes de exponer el rango. Por defecto toma propiedad del descriptor y cierra tras fallo/fin; closeOnFinish: false conserva propiedad del anfitrión.

**Límite:** metadatos de archivo no son un mecanismo de snapshot/lock. Detectan mutaciones ordinarias, pero no garantizan detectar un proceso capaz de cambiar contenido y restaurar los metadatos. El host debe abrir una copia/snapshot protegida o impedir escrituras concurrentes durante la ingesta. AbortSignal se comprueba entre lecturas; una llamada de I/O nativa ya pendiente no es interrumpible.

### Pruebas ING-022

Seis pruebas independientes comparan contra node:crypto en tests: vectores vacíos/abc, fronteras de bloque, actualizaciones byte a byte, entrada grande no alineada, un millón de letras a y digest inmutable. Siete regresiones verifican hash real, hash falso antes de entregar texto, lecturas cortas, EOF temprano, cambios de metadatos durante/después y cancelación/propiedad.


### Validación CI de ING-022

El workflow [Cross-area contract integration #46354259322](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46354259322) aprobó typecheck/build 1/2/3, Área 1 429/429, Área 2 446/446, Área 3 778/778 e integración 14/14. La suite incluye seis pruebas del módulo SHA-256 incremental y siete de la fábrica verificada. Se probó un archivo real abierto mediante FileHandle y la comparación del digest contra el SHA-256 declarado antes de entregar la fuente por rangos.

Las firmas de metadatos permiten detectar cambios ordinarios antes/después del hash y alrededor de cada rango, pero no aseguran un snapshot inmutable ante procesos capaces de restaurar metadatos. El anfitrión debe impedir escrituras concurrentes o usar una copia/snapshot protegido. La prueba de CI no cubre el selector/cargador del anfitrión.


### Verificación SHA-256 de Blob/File (extensión ING-022)

La fábrica createVerifiedBlobTextDocumentRangeSource calcula el digest real del Blob/File antes de devolver la fuente por rangos. Reutiliza Sha256, lee Blob.slice(...).stream() por porciones (256 KiB predeterminados, hasta 1 MiB) y compara con identity.sha256. No materializa el archivo completo con arrayBuffer(). Comprueba tamaño, recepción íntegra de cada porción, EOF y cancelación mediante AbortSignal entre porciones. Un Blob vacío solo se acepta con el SHA-256 vacío real.

Cinco regresiones comprueban digest correcto con BOM/UTF-8, digest incorrecto, Blob vacío, tamaño distinto y cancelación/límite. La ampliación web pasó CI #46354792749: Área 1 434/434, Área 2 447/447, Área 3 788/788 e integración 15/15.


### Validación final de Blob/File verificado

El workflow [Cross-area contract integration #46354792749](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46354792749), commit `45f9077cdefdd2b356f1c34525f5351fe0865cf0`, aprobó typecheck/build 1/2/3, Área 1 434/434, Área 2 447/447, Área 3 788/788 e integración 15/15. La fuente web calcula SHA-256 real antes de devolver la fuente genérica por rangos, por porciones Blob acotadas, y comparte la misma clase Sha256 que la fuente FileHandle.

La prueba valida un Blob controlado y la verificación criptográfica. No integra el selector, permisos ni cargador de la aplicación anfitriona. El host sigue responsable de crear la identidad correcta para el documento/revisión que abrió.


## UTF-32LE/BE — lectura incremental y reanudación

El lector incremental admite UTF-32LE y UTF-32BE, con y sin BOM cuando la codificación se declara de forma explícita. La detección del BOM espera hasta cuatro bytes cuando el prefijo es ambiguo entre UTF-16LE y UTF-32LE, incluso si el BOM llega dividido entre chunks. UTF-32BE se reconoce por `00 00 FE FF`.

Los chunks nunca dividen un scalar de cuatro bytes. Un scalar suplementario ocupa dos unidades UTF-16 y no se separa entre fragmentos. Se rechazan sustitutos UTF-32, valores superiores a U+10FFFF y payloads truncados.

Los cursores serializados suben a schema `1.1.0`; conservan encoding/BOM y offsets de reanudación. Para UTF-32 se exige que el siguiente byte quede alineado a cuatro bytes desde el final del BOM. Los cursores `1.0.0` no se aceptan bajo el nuevo schema y deben regenerarse desde una ejecución de lectura.


### Validación CI del snapshot UTF-32 — 2026-11-30

- Commit de código y pruebas validado: b18b9255d32296958e56ace582e86d05c5bf2cda.
- Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46518962044 — SUCCESS.
- Typecheck y build: áreas 1, 2 y 3 aprobadas.
- Pruebas: Área 1 710/710; Área 2 587/587; Área 3 1033/1033; integración cruzada 21/21. Fallos: 0.
- Cierre: la ampliación UTF-32LE/BE queda VALIDADA TÉCNICAMENTE en el lector TXT/Markdown completo, mapa byte↔UTF-16, streaming y cursor de reanudación 1.1.0.
- Alcance que sigue parcial: no se valida aquí extracción UTF-32 dentro de EPUB/DOCX/PDF, todas las codificaciones heredadas ni autodetección sin BOM. La ruta sin BOM requiere encoding explícito; sin ello se mantiene UTF-8 estricto.
- Cobertura lingüística: esta validación técnica no acredita idiomas adicionales de los 30 ni pares adicionales de las 870 direcciones de traducción.
