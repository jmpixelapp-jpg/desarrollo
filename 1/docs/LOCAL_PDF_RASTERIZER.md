# Planificador y contrato de rasterización PDF local

**Módulo:** `src/local-pdf-rasterizer.ts`  
**API pública:** `buildLocalPdfRasterizationPlan`, `rasterizePdfPagesLocally`, `mapPdfPointToRaster`, `mapPdfRectToRaster`  
**Versión:** 1.0.0 · **Contrato común:** 1.0.0

## 1. Alcance y estado honesto

Esta implementación proporciona un planificador determinista y un orquestador secuencial para renderizar páginas PDF a PNG mediante un backend **local inyectado**. Prevalida geometría, DPI, dimensiones, memoria, bytes, identidad, checksum, rotación, cancelación y salida PNG.

**No contiene un renderizador PDF.** No interpreta operadores de dibujo, no decodifica fuentes, no resuelve transparencias, no rasteriza XObjects y no genera píxeles por sí misma. La implementación del backend local que realmente dibuja las páginas sigue pendiente. La propiedad `execution: "local"` es una declaración contractual del backend; este paquete no puede demostrar aislamiento de red ni que el backend sea de confianza.

La entrega valida el contrato y el control de recursos alrededor de un renderer local que deberá ser implementado e integrado después. Por tanto, el estado de rasterización/OCR integral sigue **PARCIAL**.

## 2. Flujo

1. El lector PDF proporciona geometría exacta por página: CropBox, rotación y UserUnit.
2. El llamador verifica y entrega los bytes PDF originales junto con SHA-256, identidad y revisión.
3. `buildLocalPdfRasterizationPlan` calcula dimensiones raster, píxeles, memoria estimada y matriz de transformación antes de abrir recursos.
4. `rasterizePdfPagesLocally` verifica de nuevo el SHA-256 real y la firma `%PDF-`.
5. El backend abre una sesión local sobre una **copia** del PDF; el buffer original no se entrega al renderer.
6. La sesión renderiza exactamente una página por invocación. Cada salida PNG se valida y se entrega al consumidor local antes de comenzar la página siguiente.
7. El consumidor debe transferir el PNG a almacenamiento privado/local y liberar su referencia al buffer. El informe conserva metadatos, checksum y geometría, nunca todos los buffers PNG.
8. La sesión se cierra en `finally`, incluso si falla una página, el consumidor o la cancelación.

No hay paralelismo implícito: el orden de ejecución es determinista y el máximo de páginas simultáneas en esta API es uno.

## 3. Contrato geométrico

Cada página requiere:

- `pageNumber`: consecutivo y 1-based.
- `cropBox`: `xMin/yMin/xMax/yMax` en coordenadas PDF de usuario, sin invertir.
- `rotation`: 0, 90, 180 o 270 grados.
- `userUnit`: opcional, por defecto 1; debe ser finito y positivo.

El DPI se aplica a `UserUnit × DPI / 72`. Las dimensiones de píxeles se calculan con techo para no recortar el borde final. Al aplicar 90/270 grados se intercambian ancho y alto del raster. El raster de salida queda orientado para lectura y declara `rotationApplied: true`.

La matriz `pdfToRaster` tiene seis componentes afines `[a,b,c,d,e,f]`, con:

```
xRaster = a·xPdf + c·yPdf + e
yRaster = b·xPdf + d·yPdf + f
```

Las transformaciones consideran los cuatro CropBox corners y mantienen origen raster arriba a la izquierda. `mapPdfPointToRaster` y `mapPdfRectToRaster` usan exactamente la misma matriz incluida en el plan, para que la geometría de OCR y los elementos del PDF puedan compararse sin inventar offsets.

La API no intenta deducir CropBox desde ancho/alto ni asume que la caja empieza en (0,0). El backend debe respetar la matriz/plano o rechazar la página.

## 4. Presupuestos

Valores predeterminados:

| Recurso | Presupuesto |
|---|---:|
| DPI | 300 |
| Píxeles por página | 16.000.000 |
| Píxeles totales | 200.000.000 |
| PNG codificado por página | 64 MiB |
| PNG codificado total | 512 MiB |
| Memoria pico estimada por página | 256 MiB |

Máximos duros del contrato:

| Recurso | Máximo |
|---|---:|
| PDF de entrada | 20.000.000 bytes |
| Páginas | 20.000 |
| DPI | 36–1.200 |
| Píxeles por página | 40.000.000 |
| Píxeles totales | 2.000.000.000 |
| Dimensión raster individual | 100.000 px |
| PNG codificado por página | 128 MiB |
| PNG codificado total | 2 GiB |
| Memoria pico estimada por página | 512 MiB |

La memoria estimada contempla el PDF original, su copia aislada entregada al renderer, el máximo PNG configurado y el lienzo RGBA `4 × píxeles`. No puede medir ni limitar directamente las asignaciones internas del renderer, GPU, cachés, decoder, compositor del sistema operativo ni referencias retenidas por un callback. El backend debe demostrar sus asignaciones adicionales y respetar el mismo presupuesto; el consumidor debe escribir/transferir el archivo y no retener una colección de páginas.

La memoria pico es por página, no suma todos los PNG. El presupuesto global de bytes codificados sí acumula lo entregado durante toda la sesión.

## 5. Validaciones de entrada y salida

Antes de abrir el backend se comprueban identidad, tamaño, firma PDF, formato SHA-256, digest real, páginas consecutivas, CropBox finito, rotación, UserUnit, DPI, dimensiones, píxeles totales y memoria estimada.

El backend recibe una copia del PDF. El módulo verifica que no haya sido mutada al abrir y después de cada render correcto. Si detecta cambios, detiene el proceso y marca la página/resto como fallidos; el buffer original del llamador permanece intacto.

Por cada PNG se valida:

- Firma PNG.
- Secuencia de chunks, límites de longitudes y final exacto IEND.
- CRC-32 de todos los chunks.
- IHDR único al comienzo, dimensiones, bit depth, color type y métodos admitidos.
- Orden/continuidad de IDAT y PLTE cuando sea requerido.
- Ausencia de animación APNG.
- Coincidencia exacta de ancho/alto con el plan.
- SHA-256 real, tamaño codificado y presupuestos de memoria/bytes.

**Verificación adicional ING-030:** después de validar estructura, CRC, IHDR y dimensiones, se consumen los rangos IDAT en orden como un único flujo zlib/DEFLATE mediante las API estándar locales ReadableStream y DecompressionStream("deflate"). La descompresión es incremental: se rechaza cualquier salida que exceda la longitud prevista y se exige longitud exacta según dimensiones, color type, bit depth y modo de entrelazado. Se valida que el byte de filtro de cada scanline esté entre 0 y 4, también en las siete pasadas Adam7. Errores de DEFLATE/Adler-32, tamaños truncados/excedentes y filtros inválidos causan fallo de página; si el runtime carece del decoder estándar se informa png-decoder-unavailable y la imagen no se acepta.

**Límite restante:** se demuestra que IDAT puede descomprimirse y que las scanlines tienen longitud y filtros estructuralmente admisibles. No se reconstruyen los valores RGBA ni se interpreta el contenido visual; por tanto, no se certifica fidelidad del renderer, colorimetría ni corrección semántica de la imagen. La memoria interna y el tiempo del decoder siguen dependiendo de la implementación estándar del runtime.

## 6. Cancelación, errores y estado

La sesión recibe `AbortSignal`; el renderer debe comprobarla durante la apertura y el render. Esta capa comprueba la señal entre páginas y después de cada render. No puede interrumpir una operación nativa que ignore la señal.

- `complete`: todas las páginas entregadas al consumidor local.
- `partial`: una o más páginas fallidas, incluyendo errores del renderer, PNG o consumidor.
- `cancelled`: cancelación solicitada; las páginas no iniciadas quedan registradas explícitamente como canceladas.

Una página fallida no hace que las demás desaparezcan: el proceso sigue con la siguiente página, salvo cancelación o mutación detectada en el PDF fuente. El reporte indica páginas renderizadas/fallidas/canceladas, píxeles/bytes entregados, picos estimados, checksums y advertencias. Si falla la liberación de sesión se registra warning.

## 7. Aislamiento y privacidad

No se usan servicios remotos, APIs de red, paquetes OCR, dependencias PDF ni modelos descargados. La selección del backend se entrega por inyección al llamador. El backend tiene que vivir en el paquete/runtime local y documentar su procedencia, licencia, versión y comportamiento offline.

El PDF original y sus renders son datos privados del proyecto. El consumidor debe persistir los PNG en el almacenamiento local aislado del proyecto, con identidad/revisión y control de acceso. No se debe escribir contenido a logs ni transmitirlo fuera del dispositivo.

## 8. Pruebas

La suite `tests/local-pdf-rasterizer.test.mjs` verifica planificación, presupuestos, transformaciones 0/90/180/270, UserUnit, firma/hash real del PDF, copia aislada, detección de mutación, CRC/dimensiones PNG, bytes/píxeles/memoria, secuencia, errores parciales, cierre, cancelación, callbacks y serialización inmutable.

Estas pruebas usan un renderer falso de fixture que produce PNG sintéticos. Validan el orquestador/contrato y **no** certifican que un renderer PDF real ya esté disponible o que renderice fielmente un libro.

## 9. Dependencias pendientes para la operación real

1. Exponer CropBox/UserUnit exactos desde el lector PDF aprobado, además de las dimensiones/rotación que ya produce.
2. Implementar o seleccionar con aprobación un renderer PDF local sin servicios remotos, con licencia y soporte de runtimes Vite/Chromium/WebView/Electron revisados.
3. Ejecutar corpus de PDFs vectoriales, escaneados, híbridos, rotados, recortados, transparencias, fuentes/CMaps, imágenes, formularios, anotaciones, clipping y páginas adversas.
4. Medir memoria real, archivos temporales, duración, cancelación y concurrencia en Android, Windows y macOS.
5. Entregar PNG verificados al contrato `LocalOcrPageInput` y luego a `buildCanonicalPdfOcrImport`.
6. Integrar conservación privada de los PNG y limpieza de temporales por revisión/proyecto.

Hasta cerrar esas dependencias, no se debe afirmar «PDF escaneado soportado» ni «OCR operativo». Esta tarea valida la planificación y la frontera ejecutora.

## Resultado de validación CI — 2026-11-30

- **Implementación base:** [5fc602c91ee51c3bccf0de753955f2e8c5db23c4](https://github.com/jmpixelapp-jpg/desarrollo/commit/5fc602c91ee51c3bccf0de753955f2e8c5db23c4).
- **Corrección de tipos:** [cd653311e37e9946b027fc0f8fc463b16f83c059](https://github.com/jmpixelapp-jpg/desarrollo/commit/cd653311e37e9946b027fc0f8fc463b16f83c059). El primer CI detectó TS2339 en la validación de `AbortSignal`; el guard se estrechó explícitamente y no se debilitó la prueba.
- **Workflow:** [Cross-area contract integration #46503881674](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46503881674), **SUCCESS**, SHA `cd653311e37e9946b027fc0f8fc463b16f83c059`.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **659/659**, Área 2 **555/555**, Área 3 **1012/1012**, integración real **21/21**. La suite de Área 1 contiene los **28 escenarios ING-029** (tests 482–509).
- **Cierre:** ING-029 VALIDADA como planificador/orquestador y contrato de integración controlada, no como renderer PDF. No cambia el estado de OCR integral: aún falta un renderer local real y la salida CropBox/UserUnit del lector.

El renderer de los tests es un doble sintético. Estos resultados no demuestran renderizado real ni fidelidad visual de páginas PDF.


## 15. ING-030 — validación del flujo comprimido PNG

La versión reforzada no cambia los campos del artefacto ni la versión del adaptador. Conserva IHDR e intervalos IDAT, concatena lógicamente los fragmentos sin copiarlos y decodifica el flujo zlib/DEFLATE en streaming. No se acumula el bitmap descomprimido.

La longitud esperada de cada scanline se calcula a partir de canales por color type, bit depth y dimensiones. Para Adam7 se calcula cada pasada por separado y se omiten las pasadas vacías. Se comprueba el byte de filtro inicial de cada fila (0–4). La cancelación se observa entre lecturas; el decoder se cancela y las páginas restantes se registran como no iniciadas.

Los fixtures incluyen IDAT dividido, Adler-32 corrupto, salida truncada/excedente, filtro inválido, Adam7, escala de grises empaquetada a 1 bit, RGB de 16 bits y paleta indexada. Esta validación no reconstruye píxeles ni certifica la fidelidad del renderer PDF.

## 16. Resultado de validación ING-030



## Validación integrada de ING-030 — CI #46506884842

- **Snapshot validado:** `2234b891200ff7054b9e7632fdbe8080d1e67656`.
- **Workflow:** [Cross-area contract integration #46506884842](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46506884842), resultado **SUCCESS**.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 **662/662**; Área 2 **562/562**; Área 3 **1020/1020**; integración real entre áreas **21/21**; fallos **0**.
- **Suite focalizada:** `tests/local-pdf-rasterizer.test.mjs` **31/31** (28 existentes + 3 grupos nuevos de validación IDAT/scanlines).
- **Incidencia de la primera ejecución:** CI #46506710832 detectó TS2345 en la conexión tipada de `DecompressionStream` con `pipeThrough` y TS2322 por los dos códigos de error nuevos ausentes de la unión pública. Se corrigió el límite de tipos y se añadieron ambos literales; no se eliminaron ni relajaron aserciones. La segunda ejecución sobre el snapshot indicado pasó todas las puertas.
- **Cierre:** ING-030 queda **VALIDADA** para descompresión zlib/DEFLATE local, integridad del flujo, longitud/filtros de scanlines, formatos empaquetados y Adam7. No reconstruye valores de píxel ni certifica fidelidad visual del renderer. La disponibilidad de las API estándar se comprueba y la salida falla de forma explícita si no existe decoder.

