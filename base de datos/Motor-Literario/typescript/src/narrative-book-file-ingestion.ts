import {
  ingestNarrativeBookText,
  readNarrativeBookFile,
  type NarrativeBookFileInput,
  type NarrativeBookIngestionResult,
  type NarrativeBookTextSource
} from "./narrative-book-ingestion";
import {
  readNarrativeEpubFile,
  type NarrativeEpubTextSource,
  type NarrativeEpubSourceReference,
  type NarrativeEpubPageBreak
} from "./narrative-epub-ingestion";
import type { NarrativeEntity } from "./narrative-knowledge";
import { readNarrativeDocxFile, type NarrativeDocxTextSource, type NarrativeDocxSourceReference, type NarrativeDocxPageBreak } from "./narrative-docx-ingestion";
import { readNarrativePdfFile, type NarrativePdfTextSource, type NarrativePdfTextReference, type NarrativePdfAuxiliaryContent, type NarrativePdfNavigationReference, type NarrativePdfOutlineEntry } from "./narrative-pdf-ingestion";

export interface NarrativeBookFileIngestionRequest {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly file: NarrativeBookFileInput;
  readonly title?: string;
  readonly language?: string;
  readonly baseOffset?: number;
  readonly entities?: readonly NarrativeEntity[];
}

export interface NarrativeBookFileIngestionResult {
  readonly sourceFormat: "text" | "epub" | "docx" | "pdf";
  readonly fileName: string;
  readonly mediaType: string;
  readonly byteLength: number;
  readonly ingestion: NarrativeBookIngestionResult;
  /** Referencias a bloques de origen; vacío para texto plano. */
  readonly sourceReferences: readonly (NarrativeEpubSourceReference | NarrativeDocxSourceReference | NarrativePdfTextReference)[];
  /** Saltos de página explícitos declarados en EPUB; vacío para texto plano. */
  readonly pageBreaks: readonly (NarrativeEpubPageBreak | NarrativeDocxPageBreak)[];
  /** Contenido auxiliar no incorporado al manuscrito lineal, como anotaciones PDF y campos AcroForm. */
  readonly auxiliaryContent: readonly NarrativePdfAuxiliaryContent[];
  /** Destinos y URI capturados como metadatos; la ingesta no los abre ni ejecuta. */
  readonly navigationReferences: readonly NarrativePdfNavigationReference[];
  /** Esquema editorial de marcadores PDF; vacío en otros formatos. */
  readonly outline: readonly NarrativePdfOutlineEntry[];
  readonly textSource: NarrativeBookTextSource | NarrativeEpubTextSource | NarrativeDocxTextSource | NarrativePdfTextSource;
}

/**
 * Entrada única para importar un libro a la preparación narrativa del motor.
 *
 * La selección de archivo ya fue autorizada por el anfitrión. Esta función solo
 * lee TXT/Markdown, EPUB, DOCX o PDF digital, normaliza su flujo lineal y entrega el texto al
 * ingestor común. No ejecuta análisis literarios adicionales ni cambia el canon.
 */
export async function ingestNarrativeBookFile(
  request: NarrativeBookFileIngestionRequest
): Promise<NarrativeBookFileIngestionResult> {
  if (!request || typeof request !== "object" ||
      typeof request.projectId !== "string" || !request.projectId.trim() ||
      typeof request.documentId !== "string" || !request.documentId.trim() ||
      !Number.isSafeInteger(request.revision) || request.revision < 0 ||
      !request.file || typeof request.file.name !== "string" ||
      (request.title !== undefined && typeof request.title !== "string") ||
      (request.language !== undefined && typeof request.language !== "string") ||
      (request.entities !== undefined && !Array.isArray(request.entities)) ||
      (request.baseOffset !== undefined &&
        (!Number.isSafeInteger(request.baseOffset) || request.baseOffset < 0 ||
          request.baseOffset > Number.MAX_SAFE_INTEGER))) {
    throw new Error("Solicitud inválida para incorporar un archivo de libro.");
  }

  const extension = request.file.name.trim().toLowerCase();
  let textSource: NarrativeBookTextSource | NarrativeEpubTextSource | NarrativeDocxTextSource | NarrativePdfTextSource;
  let sourceFormat: "text" | "epub" | "docx" | "pdf";
  let sourceReferences: readonly (NarrativeEpubSourceReference | NarrativeDocxSourceReference | NarrativePdfTextReference)[] = [];
  let pageBreaks: readonly (NarrativeEpubPageBreak | NarrativeDocxPageBreak)[] = [];
  let auxiliaryContent: readonly NarrativePdfAuxiliaryContent[] = [];
  let navigationReferences: readonly NarrativePdfNavigationReference[] = [];
  let outline: readonly NarrativePdfOutlineEntry[] = [];

  if (extension.endsWith(".epub")) {
    const epub = await readNarrativeEpubFile(request.file);
    textSource = epub;
    sourceFormat = "epub";
    sourceReferences = epub.sourceReferences;
    pageBreaks = epub.pageBreaks;
  } else if (extension.endsWith(".docx")) {
    const docx = await readNarrativeDocxFile(request.file);
    textSource = docx;
    sourceFormat = "docx";
    sourceReferences = docx.sourceReferences;
    pageBreaks = docx.pageBreaks;
  } else if (extension.endsWith(".pdf")) {
    const pdf = await readNarrativePdfFile(request.file);
    textSource = pdf;
    sourceFormat = "pdf";
    sourceReferences = pdf.sourceReferences;
    auxiliaryContent = pdf.auxiliaryContent;
    navigationReferences = pdf.navigationReferences;
    outline = pdf.outline;
  } else {
    const text = await readNarrativeBookFile(request.file);
    textSource = text;
    sourceFormat = "text";
  }

  const baseOffset = request.baseOffset ?? 0;
  if (baseOffset + textSource.text.length > Number.MAX_SAFE_INTEGER) {
    throw new Error("Los offsets de origen exceden el rango entero seguro.");
  }

  const title = request.title?.trim() ||
    (sourceFormat === "epub" ? (textSource as NarrativeEpubTextSource).title :
      sourceFormat === "docx" ? (textSource as NarrativeDocxTextSource).title :
        sourceFormat === "pdf" ? (textSource as NarrativePdfTextSource).title :
          request.file.name.replace(/\.(?:txt|md|markdown)$/iu, ""));
  const language = request.language?.trim() ||
    (sourceFormat === "epub" ? (textSource as NarrativeEpubTextSource).language :
      sourceFormat === "docx" ? (textSource as NarrativeDocxTextSource).language :
        sourceFormat === "pdf" ? (textSource as NarrativePdfTextSource).language : "und");

  const ingestion = ingestNarrativeBookText({
    projectId: request.projectId,
    documentId: request.documentId,
    revision: request.revision,
    text: textSource.text,
    title,
    language,
    ...(request.baseOffset !== undefined ? { baseOffset: request.baseOffset } : {}),
    ...(request.entities ? { entities: request.entities } : {})
  });

  return {
    sourceFormat,
    fileName: textSource.fileName,
    mediaType: textSource.mediaType,
    byteLength: textSource.byteLength,
    ingestion,
    sourceReferences: sourceReferences.map(reference => ({
      ...reference,
      start: reference.start + baseOffset,
      end: reference.end + baseOffset
    })),
    pageBreaks: pageBreaks.map(pageBreak => ({
      ...pageBreak,
      textOffset: pageBreak.textOffset + baseOffset
    })),
    auxiliaryContent,
    navigationReferences,
    outline,
    textSource
  };
}
