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
  readonly sourceFormat: "text" | "epub";
  readonly fileName: string;
  readonly mediaType: string;
  readonly byteLength: number;
  readonly ingestion: NarrativeBookIngestionResult;
  /** Referencias a bloques de origen; vacío para texto plano. */
  readonly sourceReferences: readonly NarrativeEpubSourceReference[];
  /** Saltos de página explícitos declarados en EPUB; vacío para texto plano. */
  readonly pageBreaks: readonly NarrativeEpubPageBreak[];
  readonly textSource: NarrativeBookTextSource | NarrativeEpubTextSource;
}

/**
 * Entrada única para importar un libro a la preparación narrativa del motor.
 *
 * La selección de archivo ya fue autorizada por el anfitrión. Esta función solo
 * lee TXT/Markdown o EPUB, normaliza su flujo lineal y entrega el texto al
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
  let textSource: NarrativeBookTextSource | NarrativeEpubTextSource;
  let sourceFormat: "text" | "epub";
  let sourceReferences: readonly NarrativeEpubSourceReference[] = [];
  let pageBreaks: readonly NarrativeEpubPageBreak[] = [];

  if (extension.endsWith(".epub")) {
    const epub = await readNarrativeEpubFile(request.file);
    textSource = epub;
    sourceFormat = "epub";
    sourceReferences = epub.sourceReferences;
    pageBreaks = epub.pageBreaks;
  } else {
    const text = await readNarrativeBookFile(request.file);
    textSource = text;
    sourceFormat = "text";
  }

  const title = request.title?.trim() ||
    (sourceFormat === "epub" ? (textSource as NarrativeEpubTextSource).title :
      request.file.name.replace(/\.(?:txt|md|markdown)$/iu, ""));
  const language = request.language?.trim() ||
    (sourceFormat === "epub" ? (textSource as NarrativeEpubTextSource).language : "und");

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
    sourceReferences,
    pageBreaks,
    textSource
  };
}
