# Lector local TXT/Markdown

`readTextDocument` recibe un nombre de archivo y un `Uint8Array`. Admite `.txt`, `.md` y `.markdown`.

## Decodificación

- Detecta BOM UTF-8, UTF-16LE/BE y UTF-32LE/BE. La detección de UTF-32 precede a UTF-16 para resolver correctamente los prefijos compartidos.
- Sin BOM usa UTF-8 estricto por defecto; no intenta adivinar codificaciones heredadas ni UTF-32.
- UTF-32LE/BE sin BOM se admite solo cuando se declara expresamente `encoding`.
- Windows-1252 solo se admite cuando la codificación se indica expresamente.
- Un BOM que contradice la codificación solicitada se rechaza.
- UTF-8 inválido, UTF-16 truncado y UTF-32 truncado, con sustitutos aislados o scalars fuera de Unicode se rechazan sin insertar caracteres de reemplazo.

El lector conserva exactamente el texto decodificado, incluidos LF/CRLF, espacios y U+FEFF interno. Solo elimina el BOM inicial. Cada snapshot completo incorpora `offsetMap`, que relaciona los bytes originales con los offsets UTF-16 del texto.

## Límites y seguridad

El máximo duro de bytes y unidades UTF-16 es 64 MiB. Una solicitud puede reducir esos límites, nunca ampliarlos. La entrada debe ser bytes, no una cadena ya decodificada.

El lector no abre rutas del sistema, no escribe archivos, no descomprime contenedores y no usa red. La extensión admite el formato declarado, pero no demuestra que el contenido interno sea válido para otro formato.

## Pendiente

El mapa byte↔UTF-16 utiliza checkpoints compactos para UTF-8, UTF-16LE/BE, UTF-32LE/BE y Windows-1252 explícito. Se rechazan offsets dentro de secuencias codificadas o dentro de pares sustitutos. El mapa debe utilizarse con el mismo buffer, documento y revisión que lo generaron; el tamaño no es una huella criptográfica. El procesamiento por rangos y streaming tiene API propia; la verificación de hash/revisión corresponde a la capa de carga.

## Modo streaming

Para libros grandes puede usarse `readTextDocumentStream`, que recibe un iterable de fragmentos `Uint8Array` y llama a un consumidor con texto y rangos absolutos byte/UTF-16. Espera cada callback antes de solicitar más bytes, aplica presupuestos, soporta `AbortSignal` y no guarda el libro completo. La salida se considera completa solo si el resultado final tiene estado `complete`. Véase `docs/TEXT_DOCUMENT_STREAM_READER.md`.


### Validación CI del snapshot UTF-32 — 2026-11-30

- Commit de código y pruebas validado: b18b9255d32296958e56ace582e86d05c5bf2cda.
- Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46518962044 — SUCCESS.
- Typecheck y build: áreas 1, 2 y 3 aprobadas.
- Pruebas: Área 1 710/710; Área 2 587/587; Área 3 1033/1033; integración cruzada 21/21. Fallos: 0.
- Cierre: la ampliación UTF-32LE/BE queda VALIDADA TÉCNICAMENTE en el lector TXT/Markdown completo, mapa byte↔UTF-16, streaming y cursor de reanudación 1.1.0.
- Alcance que sigue parcial: no se valida aquí extracción UTF-32 dentro de EPUB/DOCX/PDF, todas las codificaciones heredadas ni autodetección sin BOM. La ruta sin BOM requiere encoding explícito; sin ello se mantiene UTF-8 estricto.
- Cobertura lingüística: esta validación técnica no acredita idiomas adicionales de los 30 ni pares adicionales de las 870 direcciones de traducción.
