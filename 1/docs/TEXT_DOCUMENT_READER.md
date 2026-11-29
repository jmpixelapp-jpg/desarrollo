# Lector local TXT/Markdown

readTextDocument recibe un nombre de archivo y un Uint8Array. Admite .txt, .md y .markdown.

## Decodificación

- Detecta BOM UTF-8, UTF-16LE y UTF-16BE.
- Sin BOM usa UTF-8 estricto por defecto; no intenta adivinar codificaciones heredadas.
- Windows-1252 solo se admite cuando la codificación se indica expresamente.
- Un BOM que contradice la codificación solicitada se rechaza.
- Los bytes UTF-8 inválidos y UTF-16 truncados se rechazan sin insertar caracteres de reemplazo.

El lector conserva exactamente el texto decodificado, incluidos LF/CRLF, espacios y U+FEFF interno. Solo elimina el BOM inicial.

## Límites y seguridad

El máximo duro de bytes y unidades UTF-16 es 64 MiB. Una solicitud puede reducir esos límites, nunca ampliarlos. La entrada debe ser bytes, no una cadena ya decodificada.

El lector no abre rutas del sistema, no escribe archivos, no descomprime contenedores y no usa red. La extensión admite el formato declarado, pero no demuestra que el contenido interno sea válido para otro formato.

## Pendiente

No hay streaming, mapa reversible byte↔UTF-16, segmentación de párrafos, ni lectores propios de EPUB/PDF/DOCX. La integración debe conservar la identidad de revisión y construir evidencias sobre el texto canónico.
