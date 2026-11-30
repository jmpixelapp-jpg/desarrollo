# Lector local TXT/Markdown

readTextDocument recibe un nombre de archivo y un Uint8Array. Admite .txt, .md y .markdown.

## Decodificación

- Detecta BOM UTF-8, UTF-16LE y UTF-16BE.
- Sin BOM usa UTF-8 estricto por defecto; no intenta adivinar codificaciones heredadas.
- Windows-1252 solo se admite cuando la codificación se indica expresamente.
- Un BOM que contradice la codificación solicitada se rechaza.
- Los bytes UTF-8 inválidos y UTF-16 truncados se rechazan sin insertar caracteres de reemplazo.

El lector conserva exactamente el texto decodificado, incluidos LF/CRLF, espacios y U+FEFF interno. Solo elimina el BOM inicial. Cada snapshot completo incorpora `offsetMap`, que relaciona los bytes originales con los offsets UTF-16 del texto.

## Límites y seguridad

El máximo duro de bytes y unidades UTF-16 es 64 MiB. Una solicitud puede reducir esos límites, nunca ampliarlos. La entrada debe ser bytes, no una cadena ya decodificada.

El lector no abre rutas del sistema, no escribe archivos, no descomprime contenedores y no usa red. La extensión admite el formato declarado, pero no demuestra que el contenido interno sea válido para otro formato.

## Pendiente

El mapa byte↔UTF-16 está implementado para UTF-8, UTF-16LE/BE y Windows-1252 explícito mediante checkpoints compactos. Se rechazan offsets dentro de secuencias codificadas o dentro de pares sustitutos. El mapa debe utilizarse con el mismo buffer, documento y revisión que lo generaron; el tamaño no es una huella criptográfica. Sigue pendiente el procesamiento streaming. La integración debe conservar la identidad de revisión y construir evidencias sobre el texto canónico.


## Modo streaming

Para libros grandes puede usarse `readTextDocumentStream`, que recibe un iterable de fragmentos `Uint8Array` y llama a un consumidor con texto y rangos absolutos byte/UTF-16. Espera cada callback antes de solicitar más bytes, aplica presupuestos, soporta `AbortSignal` y no guarda el libro completo. La salida se considera completa solo si el resultado final tiene estado `complete`. Véase `docs/TEXT_DOCUMENT_STREAM_READER.md`.
