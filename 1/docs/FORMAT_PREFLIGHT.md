# Prevalidación binaria y coherencia de formato — ING-002A

**ID estable:** ING-002A  
**Área propietaria:** 1 — Ingesta, lectura y comprensión estructural  
**Versión del contrato:** `1.0.0`  
**Matriz de capacidades:** `1.0.0`  
**API pública:** `preflightDocumentFormat(input)`  
**Módulo:** `src/format-preflight.ts`

## 1. Propósito y frontera

ING-002A añade una inspección local, determinista y acotada de la identidad superficial de un archivo. Compara nombre/extensión, MIME declarado y un conjunto pequeño de firmas binarias. Detecta contradicciones, prefijos de firma truncados y exceso de tamaño antes de entregar el archivo a un lector.

**No es un parser, descompresor, antivirus ni certificador de seguridad.** No abre rutas, no utiliza red, no decodifica el documento, no descomprime ZIP, no ejecuta scripts, no produce texto y no valida la estructura interna. La salida no contiene el buffer ni fragmentos del archivo.

ING-002A consume la matriz de capacidades ING-001A; no incorpora ni duplica lectores. El lector propietario continúa siendo responsable de validar y extraer el archivo.

## 2. API y entrada

`preflightDocumentFormat(input: unknown): FormatPreflightResult`

Entrada válida:

- `fileName`: nombre de hoja, sin rutas, controles, caracteres bidi de control, dos puntos ni segmentos `.`/`..`; máximo 512 unidades UTF-16. El módulo nunca lo usa para acceder al sistema de archivos.
- `bytes`: `Uint8Array` entregado por el anfitrión. El preflight no modifica el buffer.
- `claimedMimeType`: opcional, formato `type/subtype`; se normaliza a minúsculas y se ignoran parámetros como `charset` para comparar.
- `maxBytes`: opcional, entero seguro positivo que solo puede reducir el límite global de 64 MiB.

La entrada rechaza claves inesperadas, tipos incorrectos, MIME mal formado, nombres con semántica de ruta y presupuestos inválidos. Los resultados e informes son serializables e inmutables; los rechazos esperados devuelven códigos tipados y, cuando ya se inspeccionó la evidencia superficial, un informe también inmutable.

## 3. Firmas examinadas

| Evidencia | Qué permite afirmar | Qué no permite afirmar |
|---|---|---|
| `%PDF-` | El buffer contiene una cabecera PDF reconocible dentro de los primeros 1024 bytes. | No distingue PDF digital de escaneado; no prueba integridad, permisos, ausencia de cifrado o validez de objetos/streams. |
| `PK 03 04`, `PK 01 02`, `PK 05 06`, `PK 07 08` | El archivo presenta una firma ZIP genérica. | No autentica EPUB, DOCX u ODT. No comprueba `mimetype`, OPC, OPF, relaciones, rutas, CRC ni tamaños expandidos. |
| Firma PNG | La cabecera coincide con el magic number PNG. | No valida chunks, CRC, zlib, dimensiones ni píxeles; no constituye un importador PNG. |
| `FF D8 FF` | La cabecera coincide con JPEG. | No valida marcadores, tablas, dimensiones, EXIF, ICC ni píxeles. |
| Firma TIFF LE/BE | Se reconoce el byte order y magic number TIFF. | No valida IFD, offsets, páginas, compresión ni píxeles. |
| `{\\rtf` | Hay una cabecera RTF reconocible. | No valida grupos, control words, code pages, objetos ni contenido. |
| `<!doctype html>` / `<html` | Existe una pista textual HTML débil al comienzo del buffer. | No autentica HTML ni crea un DOM. |

Las firmas truncadas se rechazan cuando son relevantes para la extensión o para un MIME binario conocido. Un prefijo ambiguo en un TXT no se rechaza solo por parecer el comienzo de una firma binaria.

TXT y Markdown no tienen una firma binaria fiable. El módulo usa su extensión como candidato y deja la decodificación estricta al lector de texto. Un BOM solo aporta un hint de UTF-8/16/32; nunca distingue TXT de Markdown ni autentica estructura.

## 4. Estados del resultado

| Estado | Semántica |
|---|---|
| `ready-for-reader` | La evidencia disponible permite derivar a un lector propietario; no significa que el documento completo ya se haya validado. |
| `requires-container-validation` | Se reconoció ZIP genérico. El lector anfitrión debe validar el paquete y sus miembros antes de extracción. |
| `extension-only` | El formato de texto se seleccionó por extensión; el lector estricto todavía debe validar bytes/codificación. |
| `metadata-only` | Solo extensión/MIME o una pista débil orientan; no existe firma fuerte suficiente. |
| `recognized-but-not-implemented` | La evidencia coincide con un formato de la matriz cuyo lector independiente aún no existe. No se entrega como soporte productivo. |
| `rejected` | Entrada inválida, tamaño excedido, firma truncada relevante o contradicción entre señales. |

El campo `formatCandidates` nunca convierte un indicio en una decisión semántica. PDF devuelve ambas posibilidades `pdf-digital` y `pdf-scanned`; una cabecera PDF no permite distinguirlas.

ZIP nunca autentica el subtipo por su firma genérica:
- `book.epub` + firma ZIP produce candidato EPUB y `requires-container-validation`.
- Sin extensión + firma ZIP + MIME EPUB puede producir candidato EPUB, siempre con `requires-container-validation`.
- Extensión arbitraria como `.bin` + firma ZIP se rechaza; no se deriva a un parser.
- `archive.zip` se identifica solo como contenedor genérico, sin candidatos de libro.

Incluso cuando el resultado contiene un candidato EPUB/DOCX/ODT, el lector debe comprobar la estructura de paquete antes de abrir recursos.

## 5. Coherencia de extensión y MIME

- Se normaliza el MIME declarado y se compara con los MIME asociados a la extensión en ING-001A.
- `application/octet-stream` y `binary/octet-stream` se tratan como MIME binarios genéricos, no como identidad.
- `application/zip` y `application/x-zip-compressed` se tratan como MIME de contenedor solo si la extensión/bytes confirman una frontera de archivo comprimido; no encubren una firma PDF o de imagen.
- Un MIME desconocido genera advertencia; no se usa como prueba y, por sí solo, no invalida una firma binaria exacta.
- Un MIME conocido incompatible con la extensión/firma, o una firma exacta que contradice la extensión, produce `rejected`.
- Un nombre sin extensión puede derivarse por una firma inequívoca. Una extensión no registrada junto a una firma fuerte se rechaza como incoherencia; no se inventa un alias.

## 6. Límites de recursos

- Máximo global: 64 MiB. El caller puede configurar un máximo inferior; nunca uno superior.
- Contenedores EPUB/ZIP, DOCX y PDF: máximo de preflight de 20.000.000 bytes.
- Búsqueda de cabecera PDF: hasta el byte inicial 1023, sin recorrer el cuerpo.
- MIME: 160 unidades UTF-16.
- Nombre: 512 unidades UTF-16.

El preflight no escanea todo el archivo buscando firmas. No conserva copias, no calcula hashes y no reserva memoria proporcional al tamaño del documento. El host debe evitar materializar fuentes gigantes antes de aplicar este límite.

## 7. Controles delegados y seguridad no afirmada

La sección `security` del informe marca explícitamente:

- `encryption: not-inspected`
- `archiveEntryPaths: not-inspected`
- `archiveExpansion: not-inspected`
- `archiveDecompression: not-performed`
- `internalFormatStructure: not-inspected`

Por tanto, ING-002A **no detecta ni mitiga por sí sola** PDF/ZIP cifrados, traversal en miembros internos, ZIP bombs, desbordamientos de expansión, entradas duplicadas, CRC corrupto, objetos PDF maliciosos, XML/OOXML hostil, imágenes con dimensiones desmesuradas o malware. Estas verificaciones pertenecen al lector/parser propietario y deben realizarse antes de extraer, decodificar o materializar recursos.

En especial, una cabecera ZIP nunca autoriza descomprimir el archivo. El consumidor debe validar directorio central, tamaños comprimidos/expandidos, relación de expansión, profundidad/entradas, rutas normalizadas, métodos permitidos, cifrado, CRC y presupuesto total antes de leer miembros. ING-002A solo señala la frontera donde esas pruebas deben ocurrir.

## 8. Códigos de rechazo

- `invalid-input`
- `invalid-file-name`
- `invalid-byte-buffer`
- `invalid-mime-type`
- `invalid-read-limit`
- `source-byte-budget-exceeded`
- `empty-binary-source`
- `truncated-format-signature`
- `format-metadata-conflict`
- `signature-extension-conflict`
- `unsupported-file-type`

Los resultados no lanzan una excepción para los rechazos esperados. El caller debe respetar `status` y no enviar un `rejected` a los parsers.

## 9. Pruebas

`tests/format-preflight.test.mjs` contiene **68 pruebas** sintéticas de firmas exactas y parciales, offset de cabecera PDF, ZIP genérico, MIME y extensión, BOM, formatos no implementados, HTML débil, límites, campos inválidos, nombres inseguros, ausencia de parsing/descompresión, inmutabilidad, determinismo y no exposición de bytes.

Los fixtures binarios validan el contrato de preflight, no la integridad completa de libros reales. La validación de contenedores/expansión se acepta solo en la suite del lector propietario, con archivos adversariales y límites propios.

## 10. Siguiente trabajo

ING-002A cubre inspección superficial y coherencia de señales. ING-002 permanece **PARCIAL**. La siguiente ampliación debe cerrar, dentro del parser/lector propietario, validación adversarial de paquetes ZIP/EPUB/DOCX/ODT y PDFs: cifrado, rutas internas, directory entries, CRC, límites comprimido/expandido, profundidad, relaciones, XML hostil, truncamiento y límites de procesamiento. No se debe trasladar a este preflight un descompresor duplicado.


## Validación técnica ING-002A — CI #46525379322

- **Commit funcional validado:** `30bd9570ce6f4c6b0291bdc81ec5603ff6c3db90`.
- **Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46525379322 — SUCCESS.
- **Typecheck/build:** áreas 1, 2 y 3 aprobadas.
- **Pruebas:** Área 1 813/813; Área 2 604/604; Área 3 1036/1036; integración real 21/21. Fallos: 0.
- **Cierre:** ING-002A VALIDADA TÉCNICAMENTE para prevalidación superficial de firma/MIME/extensión, contradicciones, truncamiento relevante, nombres/entrada y límites.
- **Alcance que sigue parcial:** ING-002 general no se declara completa. Cifrado, ZIP bombs, traversal interno, CRC, relaciones de expansión, XML/OOXML, estructura PDF y extracción segura permanecen delegados al parser/lector propietario.
