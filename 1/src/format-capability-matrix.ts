/**
 * Matriz declarativa del alcance de adquisición por formato.
 *
 * No detecta ni abre archivos. Describe por separado el lector propietario,
 * el consumidor canónico de Área 1 y las dependencias todavía no implementadas.
 */
export const FORMAT_CAPABILITY_MATRIX_VERSION = "1.0.0" as const;
export const ING_001_FORMAT_MATRIX_TASK_ID = "ING-001A" as const;

export type FormatCapabilityId =
  | "txt"
  | "markdown"
  | "epub"
  | "pdf-digital"
  | "pdf-scanned"
  | "docx"
  | "raster-image"
  | "html"
  | "rtf"
  | "odt";

export type FormatMaturity =
  | "validated-local-reader"
  | "validated-adapter-consumer"
  | "partial-sidecar-pipeline"
  | "not-implemented";

export type FormatReaderOwnership =
  | "area-1-binary-reader"
  | "host-reader-adapter"
  | "host-reader-plus-ocr-sidecar"
  | "none";

export interface FormatDetectionCapability {
  /** Extensiones orientativas; no prueban el tipo real del contenido. */
  readonly extensions: readonly string[];
  /** Valores MIME de referencia, no una lista de confianza. */
  readonly mimeTypes: readonly string[];
  readonly signatureState: "extension-only" | "host-reader-owned" | "not-implemented";
  readonly signatureHints: readonly string[];
  readonly caveat: string;
}

export interface FormatEncodingCapability {
  readonly supported: readonly string[];
  readonly defaultPolicy: string;
  readonly detectionOwner: "area-1" | "host-reader" | "not-applicable";
  readonly caveats: readonly string[];
}

export interface FormatStructureCapability {
  readonly inputShape: string;
  readonly preserved: readonly string[];
  readonly notProduced: readonly string[];
}

export interface FormatLimit {
  readonly name: string;
  readonly value: number | null;
  readonly unit: "bytes" | "utf16-units" | "items" | "pages" | "entries" | "backend-defined";
  readonly scope: string;
  readonly ownerModule: string;
}

export interface FormatCapability {
  readonly id: FormatCapabilityId;
  readonly displayName: string;
  readonly maturity: FormatMaturity;
  readonly readerOwnership: FormatReaderOwnership;
  readonly detection: FormatDetectionCapability;
  readonly decoding: FormatEncodingCapability;
  readonly structure: FormatStructureCapability;
  readonly metadataPreserved: readonly string[];
  readonly errorAndPartialSignals: readonly string[];
  readonly limits: readonly FormatLimit[];
  readonly fidelityChecks: readonly string[];
  readonly notYetValidated: readonly string[];
  readonly modules: readonly string[];
  readonly docs: readonly string[];
  readonly tests: readonly string[];
}

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

const matrix = deepFreeze<readonly FormatCapability[]>([
  {
    id: "txt",
    displayName: "Texto plano (TXT)",
    maturity: "validated-local-reader",
    readerOwnership: "area-1-binary-reader",
    detection: {
      extensions: [".txt"],
      mimeTypes: ["text/plain"],
      signatureState: "extension-only",
      signatureHints: [],
      caveat: "El lector de Área 1 selecciona TXT por extensión. No existe una firma binaria fiable para texto plano y el MIME no se usa como prueba de formato."
    },
    decoding: {
      supported: ["UTF-8", "UTF-16LE", "UTF-16BE", "UTF-32LE", "UTF-32BE", "Windows-1252 explícito"],
      defaultPolicy: "UTF-8 estricto; los BOM UTF-8/16/32 se detectan; Windows-1252 y UTF-32 sin BOM requieren declaración explícita.",
      detectionOwner: "area-1",
      caveats: [
        "No se adivinan codificaciones heredadas ni se reparan bytes inválidos.",
        "Los saltos LF, CRLF y CR se preservan; no se normaliza el texto.",
        "El BOM inicial se excluye del texto y permanece representado en el mapa de offsets."
      ]
    },
    structure: {
      inputShape: "Uint8Array local convertido en snapshot textual inmutable.",
      preserved: ["Texto literal", "Saltos LF/CRLF/CR", "Longitud UTF-16", "Mapa byte↔UTF-16", "Nombre y extensión del archivo"],
      notProduced: ["Capítulos semánticos", "Páginas", "Tablas o notas sin marcadores explícitos", "Metadatos editoriales no presentes en el texto"]
    },
    metadataPreserved: ["fileName", "sourceFormat", "encoding", "BOM", "byteLength", "textLengthUtf16"],
    errorAndPartialSignals: ["unsupported-text-format", "unsupported-encoding", "encoding-bom-conflict", "text-decoding-failed", "source-byte-budget-exceeded", "decoded-text-budget-exceeded", "offset-map-build-failed"],
    limits: [
      { name: "sourceBytes", value: 67_108_864, unit: "bytes", scope: "Archivo binario recibido", ownerModule: "src/text-document-reader.ts" },
      { name: "decodedText", value: 67_108_864, unit: "utf16-units", scope: "Texto decodificado", ownerModule: "src/text-document-reader.ts" },
      { name: "lines", value: 1_000_000, unit: "items", scope: "Segmentación estructural", ownerModule: "src/structural-segmenter.ts" },
      { name: "blocks", value: 500_000, unit: "items", scope: "Segmentación estructural", ownerModule: "src/structural-segmenter.ts" }
    ],
    fidelityChecks: [
      "Decodificación estricta y rechazos para secuencias UTF-8/16/32 inválidas o truncadas.",
      "Mapa reversible byte↔UTF-16 con rechazo de offsets dentro de scalars o pares sustitutos.",
      "Reconstrucción exacta de los bloques y separadores informados por el segmentador."
    ],
    notYetValidated: [
      "Codificaciones heredadas adicionales y reglas de selección por procedencia.",
      "Fidelidad con corpus representativo de archivos reales de distintas plataformas.",
      "Reconstrucción editorial avanzada de libros sin estructura explícita."
    ],
    modules: ["src/text-document-reader.ts", "src/byte-utf16-offset-map.ts", "src/text-document-stream-reader.ts", "src/structural-segmenter.ts", "src/canonical-document-model.ts"],
    docs: ["docs/TEXT_DOCUMENT_READER.md", "docs/BYTE_UTF16_OFFSET_MAP.md", "docs/TEXT_DOCUMENT_STREAM_READER.md", "docs/STRUCTURAL_SEGMENTER.md"],
    tests: ["tests/text-document-reader.test.mjs", "tests/byte-utf16-offset-map.test.mjs", "tests/text-document-stream-reader.test.mjs", "tests/structural-segmenter.test.mjs"]
  },
  {
    id: "markdown",
    displayName: "Markdown",
    maturity: "validated-local-reader",
    readerOwnership: "area-1-binary-reader",
    detection: {
      extensions: [".md", ".markdown"],
      mimeTypes: ["text/markdown", "text/x-markdown"],
      signatureState: "extension-only",
      signatureHints: [],
      caveat: "La lectura textual selecciona Markdown por extensión; no valida la gramática completa CommonMark ni usa MIME como prueba."
    },
    decoding: {
      supported: ["UTF-8", "UTF-16LE", "UTF-16BE", "UTF-32LE", "UTF-32BE", "Windows-1252 explícito"],
      defaultPolicy: "Misma política binaria estricta de TXT. La decodificación no interpreta front matter ni cambia el texto.",
      detectionOwner: "area-1",
      caveats: [
        "El texto original y sus saltos se conservan sin normalización.",
        "La segmentación es estructural y conservadora; no equivale a un parser completo de extensiones Markdown."
      ]
    },
    structure: {
      inputShape: "Snapshot textual literal; el segmentador consume el formato md y la identidad de revisión.",
      preserved: ["Párrafos", "Encabezados ATX/Setext", "Listas y elementos", "Citas en bloque", "Fences de código", "Tablas por delimitador de tuberías", "Separadores temáticos", "Offsets UTF-16 y líneas"],
      notProduced: ["Árbol CommonMark completo", "Front matter YAML/TOML/JSON", "Semántica completa de HTML embebido", "Resolución de enlaces y referencias", "Notas al pie y plugins Markdown"]
    },
    metadataPreserved: ["fileName", "sourceFormat", "encoding", "BOM", "textLengthUtf16", "source project/document/revision"],
    errorAndPartialSignals: ["invalid-document-snapshot", "invalid-segmentation-limits", "text-budget-exceeded", "line-budget-exceeded", "block-budget-exceeded", "issue-budget-exceeded", "partial"],
    limits: [
      { name: "sourceBytes", value: 67_108_864, unit: "bytes", scope: "Archivo binario recibido", ownerModule: "src/text-document-reader.ts" },
      { name: "decodedText", value: 67_108_864, unit: "utf16-units", scope: "Texto decodificado", ownerModule: "src/text-document-reader.ts" },
      { name: "lines", value: 1_000_000, unit: "items", scope: "Segmentación estructural", ownerModule: "src/structural-segmenter.ts" },
      { name: "blocks", value: 500_000, unit: "items", scope: "Segmentación estructural", ownerModule: "src/structural-segmenter.ts" },
      { name: "issues", value: 10_000, unit: "items", scope: "Incidencias de segmentación", ownerModule: "src/structural-segmenter.ts" }
    ],
    fidelityChecks: [
      "Cada bloque y separador informa rangos UTF-16 absolutos y extracto literal.",
      "El contrato mide reconstrucción exacta y unidades UTF-16 cubiertas/no cubiertas.",
      "Se preservan líneas y marcadores reconocidos sin reescribir la fuente."
    ],
    notYetValidated: [
      "Front matter, HTML embebido complejo, notas al pie, referencias y extensiones.",
      "Compatibilidad completa CommonMark/GFM y fixtures de herramientas editoriales reales."
    ],
    modules: ["src/text-document-reader.ts", "src/structural-segmenter.ts", "src/canonical-document-model.ts"],
    docs: ["docs/TEXT_DOCUMENT_READER.md", "docs/STRUCTURAL_SEGMENTER.md", "docs/CANONICAL_DOCUMENT_MODEL.md"],
    tests: ["tests/text-document-reader.test.mjs", "tests/structural-segmenter.test.mjs", "tests/canonical-document-model.test.mjs"]
  },
  {
    id: "epub",
    displayName: "EPUB",
    maturity: "validated-adapter-consumer",
    readerOwnership: "host-reader-adapter",
    detection: {
      extensions: [".epub"],
      mimeTypes: ["application/epub+zip"],
      signatureState: "host-reader-owned",
      signatureHints: ["ZIP local-file header 50 4B 03 04 (genérico; no identifica EPUB por sí solo)", "Miembro mimetype con valor application/epub+zip; validación de paquete delegada al lector anfitrión"],
      caveat: "canonical-epub-adapter.ts no inspecciona bytes, ZIP, mimetype, container.xml ni OPF. El lector anfitrión es responsable de comprobar el contenedor y entregar rutas ya resueltas."
    },
    decoding: {
      supported: ["Texto XHTML/HTML ya extraído por el lector anfitrión"],
      defaultPolicy: "La codificación y el parsing XML/XHTML pertenecen al lector anfitrión. El adaptador recibe texto UTF-16 y snapshots derivados UTF-8 para validación.",
      detectionOwner: "host-reader",
      caveats: [
        "Área 1 no vuelve a abrir ni descomprimir el ZIP.",
        "El adaptador no resuelve hrefs, rutas porcentuales, CSS, fuentes ni recursos multimedia."
      ]
    },
    structure: {
      inputShape: "Salida del lector EPUB con título/identificador/idioma, capítulos lineales del spine, referencias XHTML, page-breaks y navegación opcional.",
      preserved: ["Orden del spine", "Índice e idref", "Manifest ID y href original", "Ruta ZIP canónica ya resuelta", "Referencias de marcado/elemento", "Saltos de página", "Navegación TOC/page-list/landmarks cuando se informa", "Separadores inter-recurso"],
      notProduced: ["Parsing del paquete EPUB", "Texto de recursos no lineales omitidos", "Contenido de imágenes/CSS/fuentes", "Capítulos semánticos inferidos desde profundidad TOC", "Vínculos externos seguidos"]
    },
    metadataPreserved: ["title", "language", "identifier", "spineIndex", "idref", "manifestId", "href", "archivePath"],
    errorAndPartialSignals: ["invalid-source", "invalid-epub-archive", "source-reference-invalid", "unresolved navigation target", "omittedNonlinearSpineItems", "partial", "rejected"],
    limits: [
      { name: "archiveBytes", value: 20_000_000, unit: "bytes", scope: "Archivo original informado por el lector", ownerModule: "src/canonical-epub-adapter.ts" },
      { name: "textLengthUtf16", value: 100_000_000, unit: "utf16-units", scope: "Texto reconstruido", ownerModule: "src/canonical-epub-adapter.ts" },
      { name: "spineDocuments", value: 2_000, unit: "items", scope: "Recursos lineales del spine", ownerModule: "src/canonical-epub-adapter.ts" },
      { name: "sourceReferences", value: 250_000, unit: "items", scope: "Referencias de origen", ownerModule: "src/canonical-epub-adapter.ts" },
      { name: "pageBreaks", value: 100_000, unit: "items", scope: "Saltos explícitos", ownerModule: "src/canonical-epub-adapter.ts" },
      { name: "navigationEntries", value: 100_000, unit: "items", scope: "Entradas de navegación", ownerModule: "src/canonical-epub-adapter.ts" }
    ],
    fidelityChecks: [
      "Cada recurso lineal debe corresponder a un snapshot derivado con identidad/revisión y texto exactos.",
      "Referencias XHTML, offsets de marcado UTF-16 y page-breaks se validan contra el recurso/spine.",
      "El árbol de navegación valida padres, órdenes, ciclos y destinos; los destinos no resueltos se conservan."
    ],
    notYetValidated: [
      "Lectura real del contenedor ZIP desde el paquete de Área 1.",
      "Contenido no lineal, imágenes, CSS, fuentes y recursos multimedia.",
      "Fixtures de libros reales/legales con combinaciones de EPUB2/EPUB3 y lectores diversos."
    ],
    modules: ["src/canonical-epub-adapter.ts", "src/canonical-document-model.ts", "src/canonical-book-model.ts", "src/host-reader-canonical-bridge.ts"],
    docs: ["docs/CANONICAL_EPUB_ADAPTER.md", "docs/PROPUESTA_NAVEGACION_EPUB.md", "docs/AUDITORIA_REUTILIZACION_LECTORES_ANFITRION.md"],
    tests: ["tests/canonical-epub-adapter.test.mjs", "tests/host-reader-canonical-bridge.test.mjs"]
  },
  {
    id: "pdf-digital",
    displayName: "PDF digital",
    maturity: "validated-adapter-consumer",
    readerOwnership: "host-reader-adapter",
    detection: {
      extensions: [".pdf"],
      mimeTypes: ["application/pdf"],
      signatureState: "host-reader-owned",
      signatureHints: ["Cabecera PDF %PDF- (el reconocimiento/parseo corresponde al lector anfitrión)"],
      caveat: "El adaptador canónico no reconoce ni analiza bytes PDF; recibe páginas, texto, geometría y referencias de la ruta anfitriona."
    },
    decoding: {
      supported: ["Texto Unicode producido por el lector de PDF"],
      defaultPolicy: "Codificación de fuentes, CMaps/ToUnicode y extracción de operadores pertenecen al lector anfitrión.",
      detectionOwner: "host-reader",
      caveats: [
        "Los glifos no mapeados se reportan; Área 1 no adivina los caracteres.",
        "Rotación y estimaciones de columnas pueden dejar el resultado parcial."
      ]
    },
    structure: {
      inputShape: "Texto reconstruido por página con referencias espaciales, contenido auxiliar, navegación y outline.",
      preserved: ["Número y dimensiones de página", "Rotación", "Texto/rango UTF-16 por página", "Referencias con coordenadas y fuente", "Anotaciones/AcroForm fuera del cuerpo", "Navegación interna/externa/no resuelta", "Outline como candidato"],
      notProduced: ["Parser PDF en Área 1", "OCR de páginas sin capa digital", "Capítulos confirmados desde outline", "Orden RTL/bidi completo", "Reconstrucción de columnas sin aproximación"]
    },
    metadataPreserved: ["title", "language", "pageCount", "pageNumber", "width", "height", "rotation", "unmappedGlyphs", "unsupportedStreams"],
    errorAndPartialSignals: ["encrypted PDF rejected", "unsupported streams warning", "unmapped glyphs", "unresolved destinations", "partial", "rejected"],
    limits: [
      { name: "archiveBytes", value: 20_000_000, unit: "bytes", scope: "PDF original informado por lector", ownerModule: "src/canonical-pdf-adapter.ts" },
      { name: "textLengthUtf16", value: 100_000_000, unit: "utf16-units", scope: "Texto lineal", ownerModule: "src/canonical-pdf-adapter.ts" },
      { name: "pages", value: 20_000, unit: "pages", scope: "Páginas PDF", ownerModule: "src/canonical-pdf-adapter.ts" },
      { name: "textReferences", value: 1_000_000, unit: "items", scope: "Referencias espaciales", ownerModule: "src/canonical-pdf-adapter.ts" },
      { name: "auxiliaryBlocks", value: 100_000, unit: "items", scope: "Anotaciones/formularios", ownerModule: "src/canonical-pdf-adapter.ts" },
      { name: "navigationAndOutline", value: 100_000, unit: "entries", scope: "Cada catálogo de navegación/outline", ownerModule: "src/canonical-pdf-adapter.ts" }
    ],
    fidelityChecks: [
      "Las páginas y separadores deben reconstruir exactamente el texto del lector.",
      "Las referencias deben coincidir con excerpt y rango UTF-16 dentro de su página.",
      "Las coordenadas deben ser finitas, positivas cuando corresponde y permanecer en el espacio de usuario PDF.",
      "Los auxiliares y el outline se mantienen fuera del texto lineal/canon editorial."
    ],
    notYetValidated: [
      "Parser anfitrión PDF completo desde bytes dentro de la arquitectura integrada.",
      "Fidelidad de orden visual para RTL, columnas, tablas y ligaduras complejas.",
      "PDF cifrados/protegidos y renderizado visual validado con renderer real."
    ],
    modules: ["src/canonical-pdf-adapter.ts", "src/canonical-document-model.ts", "src/canonical-book-model.ts", "src/host-reader-canonical-bridge.ts"],
    docs: ["docs/CANONICAL_PDF_ADAPTER.md", "docs/AUDITORIA_REUTILIZACION_LECTORES_ANFITRION.md"],
    tests: ["tests/canonical-pdf-adapter.test.mjs", "tests/host-reader-canonical-bridge.test.mjs"]
  },
  {
    id: "pdf-scanned",
    displayName: "PDF escaneado / imagen",
    maturity: "partial-sidecar-pipeline",
    readerOwnership: "host-reader-plus-ocr-sidecar",
    detection: {
      extensions: [".pdf"],
      mimeTypes: ["application/pdf"],
      signatureState: "host-reader-owned",
      signatureHints: ["Cabecera PDF %PDF-; reconocimiento del documento corresponde al lector anfitrión"],
      caveat: "No hay detección de documento escaneado implementada. El lector PDF digital puede rechazar páginas sin texto legible; el flujo OCR empieza únicamente cuando existe raster y evidencia local entregada."
    },
    decoding: {
      supported: ["Evidencia OCR serializada con texto Unicode y offsets UTF-16"],
      defaultPolicy: "El adaptador consume sidecars de OCR; no reconoce píxeles ni elige idioma. El planificador de rasterización usa un backend local inyectado.",
      detectionOwner: "host-reader",
      caveats: [
        "No hay motor OCR real ni modelos incorporados en este paquete.",
        "El rasterizador planifica y orquesta una interfaz de renderer; no proporciona un renderer PDF concreto."
      ]
    },
    structure: {
      inputShape: "Páginas OCR locales con checksums, geometría, bloques/líneas/tokens y procedencia.",
      preserved: ["Página", "Coordenadas raster", "Bloques/líneas/tokens", "Offsets UTF-16", "Identidad/revisión", "Procedencia y calibración reportada"],
      notProduced: ["Texto reconocido desde píxeles", "Imagen raster", "Deskew/orientación reales", "Confianza calibrada por corpus", "Idioma detectado automáticamente"]
    },
    metadataPreserved: ["pageNumber", "rasterWidth", "rasterHeight", "coordinateSpace", "sourceChecksum", "backend/model identifiers", "rawScore separate from calibrated confidence"],
    errorAndPartialSignals: ["invalid OCR evidence", "checksum mismatch", "invalid raster geometry", "page/block/token budget", "partial", "omission reason"],
    limits: [
      { name: "ocrPages", value: null, unit: "backend-defined", scope: "Máximos concretos se exponen por contrato OCR", ownerModule: "src/local-ocr-evidence.ts" },
      { name: "rasterPixelsAndBytes", value: null, unit: "backend-defined", scope: "Límites de planificador local, configurables por solicitud dentro de máximos", ownerModule: "src/local-pdf-rasterizer.ts" },
      { name: "pngInflatedBytes", value: null, unit: "backend-defined", scope: "Validación zlib/scanlines sujeta a presupuestos del módulo", ownerModule: "src/local-pdf-rasterizer.ts" }
    ],
    fidelityChecks: [
      "La composición OCR exige evidencia por página, identidad/revisión, checksum y geometría verificados.",
      "El texto OCR se mantiene separado del texto digital y el idioma permanece und.",
      "La validación PNG/DEFLATE comprueba integridad zlib y longitudes/filtros de scanlines."
    ],
    notYetValidated: [
      "Renderer PDF local real y salida raster con fidelidad visual del CropBox/UserUnit.",
      "Motor/modelos OCR instalables y su cobertura por idioma/escritura.",
      "Deskew, orientación, segmentación de página y revisión de confianza contra verdad de referencia."
    ],
    modules: ["src/local-ocr-evidence.ts", "src/canonical-pdf-ocr-adapter.ts", "src/local-pdf-rasterizer.ts", "src/canonical-local-ocr-script-profile.ts"],
    docs: ["docs/LOCAL_OCR_EVIDENCE_MODEL.md", "docs/CANONICAL_PDF_OCR_ADAPTER.md", "docs/LOCAL_PDF_RASTERIZER.md", "docs/AUDITORIA_REUTILIZACION_LECTORES_ANFITRION.md"],
    tests: ["tests/local-ocr-evidence.test.mjs", "tests/canonical-pdf-ocr-adapter.test.mjs", "tests/local-pdf-rasterizer.test.mjs", "tests/canonical-local-ocr-script-profile.test.mjs"]
  },
  {
    id: "docx",
    displayName: "DOCX",
    maturity: "validated-adapter-consumer",
    readerOwnership: "host-reader-adapter",
    detection: {
      extensions: [".docx"],
      mimeTypes: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
      signatureState: "host-reader-owned",
      signatureHints: ["ZIP local-file header 50 4B 03 04 (genérico; no identifica DOCX por sí solo)", "[Content_Types].xml y word/document.xml (validación de paquete delegada al lector anfitrión)"],
      caveat: "canonical-docx-adapter.ts no abre ZIP ni interpreta OOXML; valida el snapshot y los sidecars producidos por el lector anfitrión."
    },
    decoding: {
      supported: ["Texto UTF-16 del snapshot", "Offsets de marcado OOXML en unidades UTF-16"],
      defaultPolicy: "Lectura ZIP/OPC, XML, relaciones, estilos y extracción de texto pertenecen al lector anfitrión.",
      detectionOwner: "host-reader",
      caveats: [
        "Las partes y relaciones no se vuelven a abrir desde Área 1.",
        "Los sidecars auxiliares son opcionales; not-reported no significa contenido ausente."
      ]
    },
    structure: {
      inputShape: "Párrafos, tablas, saltos de página, estilos/encabezados y sidecar auxiliar opcional.",
      preserved: ["Orden de párrafos", "Runs consolidados en texto", "Contenedor cuerpo/celda", "Índices tabla/fila/celda", "Estilos y heading candidates", "Referencias a rutas OOXML y rangos de marcado", "Footnotes/endnotes/headers/footers/comments cuando el lector los entrega"],
      notProduced: ["Parsing OOXML/ZIP", "Paginación visual fija", "Capítulos semánticos confirmados desde estilos", "Historias auxiliares si el lector no las entrega"]
    },
    metadataPreserved: ["title", "language", "paragraphCount", "styleId/styleName", "headingLevel candidates", "table/row/cell indices", "archivePath", "markup offsets"],
    errorAndPartialSignals: ["invalid DOCX source snapshot", "paragraph gap/order mismatch", "page-break range invalid", "auxiliary omitted/not-reported", "partial", "rejected"],
    limits: [
      { name: "archiveBytes", value: 20_000_000, unit: "bytes", scope: "DOCX original informado por lector", ownerModule: "src/canonical-docx-adapter.ts" },
      { name: "textLengthUtf16", value: 100_000_000, unit: "utf16-units", scope: "Texto reconstruido", ownerModule: "src/canonical-docx-adapter.ts" },
      { name: "paragraphs", value: 250_000, unit: "items", scope: "Párrafos", ownerModule: "src/canonical-docx-adapter.ts" },
      { name: "pageBreaks", value: 100_000, unit: "items", scope: "Saltos de página", ownerModule: "src/canonical-docx-adapter.ts" }
    ],
    fidelityChecks: [
      "Los párrafos/referencias reconstruyen texto y rangos en orden, sin huecos inexplicados.",
      "Los rangos de marcado OOXML son distintos de los offsets del texto derivado y se etiquetan.",
      "Los auxiliares se conservan fuera del cuerpo y se valida su cobertura/anclaje cuando el lector los entrega."
    ],
    notYetValidated: [
      "Producción real de source.auxiliaryStories desde el parser anfitrión.",
      "Renderizado y paginación visual, campos y elementos OOXML menos frecuentes.",
      "Round-trip de formato DOCX; el adaptador no escribe archivos."
    ],
    modules: ["src/canonical-docx-adapter.ts", "src/canonical-docx-auxiliary-adapter.ts", "src/canonical-document-model.ts", "src/canonical-book-model.ts", "src/host-reader-canonical-bridge.ts"],
    docs: ["docs/CANONICAL_DOCX_ADAPTER.md", "docs/CANONICAL_DOCX_AUXILIARY.md", "docs/PROPUESTA_DOCX_CONTENIDO_AUXILIAR.md"],
    tests: ["tests/canonical-docx-adapter.test.mjs", "tests/host-reader-canonical-bridge.test.mjs"]
  },
  {
    id: "raster-image",
    displayName: "Imagen raster independiente",
    maturity: "not-implemented",
    readerOwnership: "none",
    detection: {
      extensions: [".png", ".jpg", ".jpeg", ".tif", ".tiff"],
      mimeTypes: ["image/png", "image/jpeg", "image/tiff"],
      signatureState: "not-implemented",
      signatureHints: ["PNG 89 50 4E 47 0D 0A 1A 0A", "JPEG FF D8 FF", "TIFF II 2A 00 o MM 00 2A"],
      caveat: "Las firmas son referencias para una futura inspección; la matriz no lee imágenes sueltas ni comprueba estas cabeceras."
    },
    decoding: {
      supported: [],
      defaultPolicy: "No hay lector de imágenes independiente. La ruta OCR actual consume rasterización de páginas PDF a través de un backend inyectado.",
      detectionOwner: "not-applicable",
      caveats: ["El validador PNG usado por la ruta PDF no equivale a un importador general de imágenes.", "JPEG/TIFF no tienen un decodificador de fuente público en Área 1."]
    },
    structure: {
      inputShape: "Sin entrada pública de imagen raster como documento independiente.",
      preserved: [],
      notProduced: ["Dimensiones/orientación", "EXIF/ICC", "páginas TIFF", "canales/alpha", "píxeles", "texto OCR", "coordenadas fuente"]
    },
    metadataPreserved: [],
    errorAndPartialSignals: ["unsupported format at caller boundary; no dedicated image result contract"],
    limits: [],
    fidelityChecks: [],
    notYetValidated: ["Formato independiente no implementado; definir decodificación segura de PNG/JPEG/TIFF, metadatos, límites de píxeles y páginas, orientación y OCR local."],
    modules: [],
    docs: ["docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md", "docs/LOCAL_PDF_RASTERIZER.md"],
    tests: []
  },
  {
    id: "html",
    displayName: "HTML",
    maturity: "not-implemented",
    readerOwnership: "none",
    detection: {
      extensions: [".html", ".htm"],
      mimeTypes: ["text/html"],
      signatureState: "not-implemented",
      signatureHints: ["<!doctype html>", "<html"],
      caveat: "Las firmas son pistas textuales ambiguas y no se inspeccionan en esta versión."
    },
    decoding: {
      supported: [],
      defaultPolicy: "No hay lector HTML dedicado ni política de codificación del documento.",
      detectionOwner: "not-applicable",
      caveats: ["La presencia de HTML embebido en Markdown no constituye soporte de archivo HTML."]
    },
    structure: {
      inputShape: "Sin entrada pública de formato HTML.",
      preserved: [],
      notProduced: ["DOM", "headings", "landmarks", "tables", "links", "scripts/styles policy", "source locators"]
    },
    metadataPreserved: [],
    errorAndPartialSignals: ["unsupported format at caller boundary; no dedicated HTML result contract"],
    limits: [],
    fidelityChecks: [],
    notYetValidated: ["Formato completo no implementado; evaluar parsing seguro, entidades, encoding, DOM y recursos enlazados antes de construir el lector."],
    modules: [],
    docs: ["docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md"],
    tests: []
  },
  {
    id: "rtf",
    displayName: "RTF",
    maturity: "not-implemented",
    readerOwnership: "none",
    detection: {
      extensions: [".rtf"],
      mimeTypes: ["application/rtf", "text/rtf"],
      signatureState: "not-implemented",
      signatureHints: ["{\\rtf"],
      caveat: "La firma RTF es solo una pista; no hay parser ni detector que la compruebe."
    },
    decoding: {
      supported: [],
      defaultPolicy: "No hay decodificador RTF; las tablas de code page, escapes y Unicode RTF no se interpretan.",
      detectionOwner: "not-applicable",
      caveats: ["No se trata RTF como texto plano."]
    },
    structure: {
      inputShape: "Sin entrada pública de formato RTF.",
      preserved: [],
      notProduced: ["groups/control words", "paragraphs", "styles", "tables", "images", "notes", "source offsets"]
    },
    metadataPreserved: [],
    errorAndPartialSignals: ["unsupported format at caller boundary; no dedicated RTF result contract"],
    limits: [],
    fidelityChecks: [],
    notYetValidated: ["Formato completo no implementado; definir parser con control de profundidad, destinos, code pages, binarios y límites."],
    modules: [],
    docs: ["docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md"],
    tests: []
  },
  {
    id: "odt",
    displayName: "ODT",
    maturity: "not-implemented",
    readerOwnership: "none",
    detection: {
      extensions: [".odt"],
      mimeTypes: ["application/vnd.oasis.opendocument.text"],
      signatureState: "not-implemented",
      signatureHints: ["ZIP + miembro mimetype application/vnd.oasis.opendocument.text"],
      caveat: "No se valida el mimetype ni el paquete OpenDocument en Área 1."
    },
    decoding: {
      supported: [],
      defaultPolicy: "No hay parser ODT ni extracción ODF.",
      detectionOwner: "not-applicable",
      caveats: ["Un contenedor ZIP genérico no prueba que el archivo sea ODT."]
    },
    structure: {
      inputShape: "Sin entrada pública de formato ODT.",
      preserved: [],
      notProduced: ["content.xml", "styles.xml", "tables", "notes", "annotations", "images", "source locators"]
    },
    metadataPreserved: [],
    errorAndPartialSignals: ["unsupported format at caller boundary; no dedicated ODT result contract"],
    limits: [],
    fidelityChecks: [],
    notYetValidated: ["Formato completo no implementado; evaluar contenedor, ODF/manifest, XML, relaciones, estilos, notas y recursos."],
    modules: [],
    docs: ["docs/ESPECIFICACION_Y_BACKLOG_TECNICO.md"],
    tests: []
  }
]);

const index = new Map<FormatCapabilityId, FormatCapability>(
  matrix.map((item): [FormatCapabilityId, FormatCapability] => [item.id, item])
);

/** Devuelve el catálogo versionado, inmutable y en orden estable. */
export function getFormatCapabilityMatrix(): readonly FormatCapability[] {
  return matrix;
}

/**
 * Busca un ID exacto. No hace fallback por extensión/MIME ni deduce el formato
 * desde datos arbitrarios; un ID desconocido devuelve null.
 */
export function getFormatCapability(formatId: unknown): FormatCapability | null {
  if (typeof formatId !== "string") return null;
  return index.get(formatId as FormatCapabilityId) ?? null;
}
