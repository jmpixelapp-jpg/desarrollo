# Puente canónico para salidas de lectores anfitriones — ING-024

**Área propietaria:** 1 — adquisición e ingesta  
**Módulo:** src/host-reader-canonical-bridge.ts  
**API pública:** src/index.ts  
**Versión del puente:** 1.1.0  
**Estado:** VALIDADA en CI integrada #46488761943 (commit 502cb77c138f8a42246602ba15395ffbdc0eed93).

## Objetivo y frontera

Los lectores anfitriones ya resuelven decodificación y parsing específicos de TXT/Markdown, EPUB, DOCX y PDF digital. Este módulo consume sus objetos de salida y llama a los modelos/adaptadores canónicos existentes de Área 1. No vuelve a abrir archivos, ZIP, XHTML, WordprocessingML, PDF ni enlaces. No contiene importaciones desde base de datos/Motor-Literario/typescript, Área 2 o Área 3.

Las entradas se pueden representar mediante JSON. La suite usa fixtures serializables con la misma forma pública, no ejecuta parsers del anfitrión.

## Operaciones

| Operación | Entrada principal | Resultado |
|---|---|---|
| buildCanonicalTextDocumentFromHostReaderOutput | Salida TXT/Markdown: fileName, mediaType, byteLength, text | Documento canónico derivado con metadata del archivo original separada |
| buildCanonicalTextBookFromHostReaderOutput | Salida TXT/Markdown más identidad del libro y revisión | Libro canónico de un solo documento hoja; no inventa capítulos ni partes |
| buildCanonicalEpubImportFromHostReader | Identidad libro/documento y salida EPUB con capítulos, spine, referencias y pagebreaks | Libro canónico y un documento derivado por recurso lineal del spine |
| buildCanonicalDocxImportFromHostReader | Identidad libro/documento y salida DOCX con párrafos, capítulos candidatos, referencias, pagebreaks y cinco flags | Libro/documento canónico, candidatos de encabezado y cobertura auxiliar |
| buildCanonicalPdfImportFromHostReader | Identidad libro/documento y salida PDF con páginas, referencias espaciales, auxiliares, navegación y outline | Libro/documento canónico con páginas y sidecars fuera del cuerpo |

Las tres operaciones de formato delegan las reglas de cobertura y validación a buildCanonicalEpubImport, buildCanonicalDocxImport y buildCanonicalPdfImport. Por eso no reemplazan ni duplican esos adaptadores.

## Construcción de texto derivado

1. Validar proyecto/documento/revisión, cadena UTF-16 y límite de texto.
2. Medir UTF-8 sin crear todavía el buffer; rechazar si supera el presupuesto.
3. Codificar el texto lineal como UTF-8 estricto, sin BOM.
4. Ejecutar readTextDocument, que produce el mapa byte↔UTF-16 sobre esos bytes derivados.
5. Ejecutar segmentTextDocument y buildCanonicalTextDocumentModel.
6. Entregar advertencia explícita sobre el alcance del mapa.

### Regla de offsets y bytes

**El mapa byte↔UTF-16 pertenece al texto UTF-8 derivado.** No se puede usar para recuperar el offset byte del archivo original, un offset de markup XHTML/OOXML, un stream PDF o una coordenada de página. El puente guarda originalByteLength en los metadatos de origen, mientras que document.source.byteLength es el tamaño UTF-8 del texto derivado. No se equiparan ni se sustituyen entre sí.

Los offsets UTF-16 del texto se mantienen exactos para el contenido lineal recibido. Los adaptadores de EPUB/DOCX/PDF verifican por separado sus locators originales y sus referencias con excerpt literal.

## Cobertura y parcialidad

- **EPUB:** se deriva un documento por cada capítulo/spine lineal. Los saltos y referencias siguen ligados al archivePath/spine; omisiones de spine no lineal mantienen el estado partial.
- **DOCX:** se deriva el cuerpo lineal. Las cinco flags siguen siendo la fuente de omitted; not-reported no se interpreta como ausencia. El puente no genera texto de notas, headers, footers ni comments.
- **PDF digital:** se deriva solo el texto lineal de páginas. Anotaciones/AcroForm permanecen como sidecars con offsets locales; navegación y outline permanecen metadata/candidatos. No se abre ninguna URI.
- **TXT/Markdown:** el tipo MIME y extensión deben coincidir. Como el lector anfitrión no expone codificación y mapa original en su objeto de texto, el puente conserva el tamaño original como dato independiente y construye un mapa nuevo solo para UTF-8 derivado.

Las entradas con UTF-16 malformado, extensiones/MIME contradictorios, identidad inválida, presupuestos excedidos, referencias fuera de rango o texto discordante se rechazan. El puente no transforma ni normaliza el manuscrito.

## Pruebas

tests/host-reader-canonical-bridge.test.mjs incorpora ahora 15 escenarios con objetos JSON serializados y recuperados:
- TXT/Markdown y tamaño original independiente del byteLength derivado.
- Caracteres astrales y longitud UTF-16.
- Rechazo de sustitutos aislados y metadata/extensión incongruente.
- EPUB/spine, referencias XHTML, offsets y omisiones no lineales.
- DOCX/párrafos, estilos, candidatos y estados omitted/not-reported.
- PDF/páginas, coordenadas, referencias, anotaciones auxiliares, navegación.
- Rechazos por locators, texto de página e identidad inválidos.

La suite debe pasar typecheck/build, pruebas completas y CI integrada sobre el mismo commit. Un resultado verde certifica este puente y sus fixtures, no la ejecución real del paquete anfitrión ni la fidelidad de libros de usuarios.

## Limitaciones que permanecen abiertas

- Ninguna fixture ejecuta los parsers reales.
- No se conecta aquí el selector de archivos al flujo HostEngineApi/LiteraryEngine.
- La lectura host sigue acumulando el contenedor antes del parseo; no se vuelve streaming por usar este puente.
- No se incorpora OCR ni rasterizador.
- La extracción de historias auxiliares DOCX, TOC/nav EPUB y layout/bidi PDF siguen siendo brechas separadas.
- No se valida corpus de libros reales ni cobertura productiva de idiomas.


## Validación integrada

CI #46488761943 terminó en SUCCESS para el commit 502cb77c138f8a42246602ba15395ffbdc0eed93:
- Typecheck/build de las áreas 1, 2 y 3: aprobados.
- Área 1: 583/583; Área 2: 524/524; Área 3: 941/941.
- Integración real 1→2→3: 21/21.
- Los 12 escenarios propios de ING-024 pasaron.

Los benchmarks del runner de Área 1 fueron ASCII 16 MiB 21,74 MiB/s, ASCII 64 MiB 23,38 MiB/s, UTF-8 mixto 16 MiB 85,85 MiB/s y consumidor lento 1 MiB 12,54 MiB/s. Son mediciones puntuales.

Esta validación demuestra el puente y su contrato con fixtures serializables. No demuestra que los parsers del anfitrión se ejecuten ni que la interfaz los invoque desde HostEngineApi/LiteraryEngine.


## ING-025 — composición de libro canónico para TXT/Markdown

**Estado al publicar:** IMPLEMENTADO_SIN_VALIDAR; typecheck/build y CI del snapshot pendientes.

Se completa la simetría de la salida textual. La operación pública buildCanonicalTextBookFromHostReaderOutput recibe identidad del proyecto/documento/libro, revisión y salida serializable TXT/Markdown. Reutiliza buildCanonicalTextDocumentFromHostReaderOutput y compone un libro mediante buildCanonicalBookModel.

La salida conserva por separado el modelo de documento y el libro. La estructura editorial es intencionalmente un libro con un solo documento hoja, orden 0 y sin contenedores: no convierte encabezados Markdown/TXT en capítulos ni inventa partes. Se admite un título explícito; en su ausencia, se usa el nombre base del archivo cuando existe.

La versión pública del puente sube a 1.1.0. El esquema del modelo de libro permanece 1.0.0, y el mapa byte↔UTF-16 sigue limitado al texto UTF-8 derivado, nunca a los bytes originales.

**Pruebas nuevas:** tres escenarios para libro TXT con título declarado y una única hoja documental, libro Markdown con título derivado del archivo/JSON round-trip, y rechazo de revisión/título inválidos. La suite de puente suma 15 escenarios.

**Validación pendiente:** no marcar ING-025 como validado hasta que el mismo snapshot apruebe typecheck, build, toda la suite del Área 1 y CI integrada.

### Validación integrada de ING-025

CI [#46490952583](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46490952583), snapshot bc90378c0b594a0765feeb7267df8991c78ccd3e, resultado SUCCESS:
- Typecheck/build de las áreas 1, 2 y 3: aprobados.
- Área 1: 586/586; Área 2: 534/534; Área 3: 943/943.
- Integración real 1→2→3: 21/21.
- Los 15 escenarios de host-reader-canonical-bridge pasaron dentro de Área 1.

**Estado:** ING-025 VALIDADA como composición de un libro canónico de un único documento TXT/Markdown; preserva orden 0, identidad/revisión, texto y el alcance limitado del mapa UTF-8 derivado. No infiere capítulos desde headings ni certifica ejecución de parsers anfitriones.
