/** Contratos públicos locales compatibles con CONTRATO_INTEGRACION.md v1.0.0. */
/** Idiomas base admitidos por el consumidor editorial. El tag regional/script
 * se conserva en metadatos de ingesta; este campo identifica el código base. */
export type EngineLanguage =
  | "en" | "zh" | "es" | "fr" | "de" | "ru" | "ja" | "pt" | "it" | "ar"
  | "ko" | "nl" | "hi" | "bn" | "ur" | "tr" | "pl" | "sv" | "fa" | "id"
  | "vi" | "el" | "he" | "uk" | "ro" | "cs" | "th" | "da" | "no" | "ta"
  | "und";

export interface DocumentSnapshot {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: EngineLanguage;
  /** Exact regional/script variant used for neural routing; absent tags force abstention. */
  readonly variantTag?: string;
  /** Stable identifier shared by chapters belonging to the same narrative work. */
  readonly narrativeId?: string;
  readonly title?: string;
  readonly text: string;
  readonly sourceFormat: "txt" | "md" | "epub" | "pdf" | "docx" | "html" | "unknown";
}

export interface TextEvidence {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly start: number;
  readonly end: number;
  readonly excerpt: string;
  readonly page?: number;
  readonly chapterId?: string;
  readonly blockId?: string;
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
  readonly extractor: { readonly name: string; readonly version: string };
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

export interface OperationResult<T> {
  readonly requestId: string;
  readonly projectId: string;
  readonly operation: string;
  readonly status: "complete" | "partial" | "unavailable" | "rejected" | "failed";
  readonly data: T;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly engineVersion: string;
  readonly contractVersion: "1.0.0";
}

export interface EngineAreaAdapter {
  readonly areaId: "literary-quality";
  readonly version: string;
  readonly contractVersion: "1.0.0";
  getCapabilities(): readonly string[];
  validateRequest(request: OperationRequest): void;
}
