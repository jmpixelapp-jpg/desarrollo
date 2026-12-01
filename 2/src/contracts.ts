/**
 * Códigos base declarables por una fuente documental de Área 2.
 * Esta lista autoriza la recepción; no declara extractores ni interpretación
 * validados para cada idioma.
 */
export const DOCUMENT_LANGUAGE_CODES = Object.freeze([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
] as const);

export const DOCUMENT_LANGUAGES = Object.freeze([
  ...DOCUMENT_LANGUAGE_CODES, "und"
] as const);

export type DocumentLanguageCode = typeof DOCUMENT_LANGUAGE_CODES[number];

/** Idiomas que el motor legacy de operaciones acepta actualmente. */
export const ENGINE_LANGUAGES = Object.freeze(["es", "pt", "en", "und"] as const);
export type EngineLanguage = typeof ENGINE_LANGUAGES[number];

export type SourceFormat =
  | "txt"
  | "md"
  | "epub"
  | "pdf"
  | "docx"
  | "html"
  | "unknown";

export interface DocumentSnapshot {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: EngineLanguage;
  readonly title?: string;
  readonly text: string;
  readonly sourceFormat: SourceFormat;
}

/**
 * Instantánea del límite de adquisición de fuente. Admite los 30 códigos base;
 * no implica que los extractores lingüísticos legacy interpreten esos idiomas.
 */
export type SourceDocumentSnapshot = Omit<DocumentSnapshot, "language"> & {
  readonly language: DocumentLanguageCode;
};

export interface TextEvidence {
  readonly documentId: string;
  readonly revision: number;
  /** Inicio inclusivo y final exclusivo, medidos en unidades UTF-16. */
  readonly start: number;
  readonly end: number;
  /** Debe ser exactamente text.slice(start, end) de la instantánea indicada. */
  readonly excerpt: string;
  /** Solo para evidencias históricas; no se admite en una afirmación de revisión vigente. */
  readonly status?: "stale";
}

export type FindingStatus =
  | "candidate"
  | "supported"
  | "ambiguous"
  | "insufficient-evidence"
  | "rejected";

export interface EngineFinding<T> {
  readonly id: string;
  readonly kind: string;
  readonly status: FindingStatus;
  readonly value: T;
  readonly evidence: readonly TextEvidence[];
  readonly confidence?: number;
  readonly explanation: string;
  readonly limitations: readonly string[];
  readonly extractor: {
    readonly name: string;
    readonly version: string;
  };
}

export interface OperationRequest {
  readonly requestId: string;
  readonly projectId: string;
  readonly documentIds: readonly string[];
  readonly operation: string;
  readonly options?: Readonly<Record<string, unknown>>;
  readonly budgets?: {
    readonly maxTextUnits?: number;
    readonly maxItems?: number;
    readonly maxDurationMs?: number;
  };
}

export type OperationStatus =
  | "complete"
  | "partial"
  | "unavailable"
  | "rejected"
  | "failed";

export interface OperationResult<T> {
  readonly requestId: string;
  readonly projectId: string;
  readonly operation: string;
  readonly status: OperationStatus;
  readonly data: T;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly engineVersion: string;
  readonly contractVersion: "1.0.0";
}

export interface EngineAreaAdapter {
  readonly areaId: "ingestion" | "narrative-intelligence" | "literary-quality";
  readonly version: string;
  readonly contractVersion: "1.0.0";
  getCapabilities(): readonly string[];
  validateRequest(request: OperationRequest): void;
}
