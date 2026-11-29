export {
  auditExtractionIntegrity,
  ingestionAdapter,
  validateIngestionOperationRequest,
  INGESTION_CONTRACT_VERSION,
  INGESTION_PACKAGE_VERSION,
  MAX_AUDIT_PAGE_BREAKS,
  MAX_AUDIT_ISSUES,
  MAX_AUDIT_SPANS,
  MAX_AUDIT_TEXT_UNITS,
  MAX_AUDIT_UNCOVERED_RANGES,
  MAX_ISSUE_EXCERPT_UNITS,
} from "./extraction-integrity-audit.js";

export type {
  AuditIssue,
  AuditSeverity,
  AuditStatus,
  EngineAreaAdapter,
  ExtractionIntegrityInput,
  ExtractionIntegrityResult,
  ExtractionLayer,
  ExtractionOrigin,
  ExtractionPageBreak,
  ExtractionSpan,
  IngestionSourceFormat,
  OperationRequest,
  UncoveredRange,
} from "./extraction-integrity-audit.js";

export { readTextDocument, MAX_TEXT_SOURCE_BYTES, MAX_TEXT_SOURCE_UNITS } from "./text-document-reader.js";
export type { TextDocumentBom, TextDocumentEncoding, TextDocumentFormat, TextDocumentReadInput, TextDocumentReadResult, TextDocumentSnapshot } from "./text-document-reader.js";
