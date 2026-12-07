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

export {
  createByteUtf16OffsetMap,
  mapByteOffsetToUtf16,
  mapUtf16OffsetToByte,
  MAX_OFFSET_MAP_SOURCE_BYTES,
  DEFAULT_OFFSET_MAP_CHECKPOINT_INTERVAL,
  MAX_OFFSET_MAP_CHECKPOINT_INTERVAL
} from "./byte-utf16-offset-map.js";
export type { ByteUtf16OffsetMap, ByteUtf16OffsetCheckpoint, OffsetMapEncoding, OffsetMapResult, OffsetMapBuildResult } from "./byte-utf16-offset-map.js";

export {
  segmentTextDocument,
  MAX_SEGMENTATION_TEXT_UNITS,
  MAX_SEGMENTATION_LINES,
  MAX_SEGMENTATION_BLOCKS,
  MAX_SEGMENTATION_ISSUES
} from "./structural-segmenter.js";
export type {
  StructuralTextDocument,
  StructuralSegmentationInput,
  StructuralSegmentationLimits,
  StructuralSegmentationResult,
  StructuralSegmentationIssue,
  StructuralBlock,
  StructuralListItem,
  StructuralSeparator,
  StructuralBlockKind,
  StructuralSourceFormat,
  StructuralLineEnding
} from "./structural-segmenter.js";

export { Sha256 } from "./sha256.js";

export {
  readTextDocumentStream,
  readTextDocumentStreamFromRangeSource,
  createBlobTextDocumentRangeSource,
  createVerifiedBlobTextDocumentRangeSource,
  createNodeFileHandleTextDocumentRangeSource,
  createVerifiedNodeFileHandleTextDocumentRangeSource,
  DEFAULT_STREAM_CHUNK_TEXT_UNITS,
  MAX_STREAM_CHUNK_TEXT_UNITS,
  MAX_STREAM_CHUNKS,
  MAX_STREAM_INPUT_CHUNK_BYTES,
  MAX_STREAM_INPUT_CHUNKS,
  TEXT_DOCUMENT_STREAM_RESUME_CURSOR_VERSION
} from "./text-document-stream-reader.js";
export type {
  TextDocumentStreamChunk,
  TextDocumentStreamInput,
  TextDocumentStreamProgress,
  TextDocumentStreamResult,
  TextDocumentStreamSourceIdentity,
  TextDocumentStreamResumeCursor,
  TextDocumentStreamRangeSource,
  TextDocumentStreamRangeSourceInput,
  NodeFileHandleTextDocumentRangeSourceOptions,
  VerifiedNodeFileHandleRangeSourceOptions,
  VerifiedBlobTextDocumentRangeSourceOptions
} from "./text-document-stream-reader.js";

export {
  buildCanonicalTextDocumentModel,
  CANONICAL_DOCUMENT_MODEL_VERSION,
  CANONICAL_DOCUMENT_CONTRACT_VERSION,
  MAX_CANONICAL_DOCUMENT_NODES,
  MAX_CANONICAL_DOCUMENT_ISSUES
} from "./canonical-document-model.js";
export type {
  CanonicalDocumentNodeKind,
  CanonicalDocumentSourceRange,
  CanonicalDocumentLineRange,
  CanonicalDocumentNodeAttributes,
  CanonicalDocumentNode,
  CanonicalDocumentIssue,
  CanonicalTextDocumentModel,
  CanonicalDocumentBuildResult
} from "./canonical-document-model.js";

export {
  buildCanonicalBookModel,
  CANONICAL_BOOK_MODEL_VERSION,
  MAX_CANONICAL_BOOK_DOCUMENTS,
  MAX_CANONICAL_BOOK_CONTAINERS,
  MAX_CANONICAL_BOOK_NODES
} from "./canonical-book-model.js";
export type {
  CanonicalBookNodeKind,
  CanonicalBookContainerKind,
  CanonicalBookEvidence,
  CanonicalBookProvenance,
  CanonicalBookNode,
  CanonicalBookModel,
  CanonicalBookBuildResult
} from "./canonical-book-model.js";

export {
  buildCanonicalEpubImport,
  createCanonicalEpubSpineDocumentId,
  MAX_CANONICAL_EPUB_ARCHIVE_BYTES,
  MAX_CANONICAL_EPUB_TEXT_UNITS,
  MAX_CANONICAL_EPUB_SPINE_DOCUMENTS,
  MAX_CANONICAL_EPUB_SOURCE_REFERENCES,
  MAX_CANONICAL_EPUB_PAGE_BREAKS,
  MAX_CANONICAL_EPUB_NAVIGATION_ENTRIES
} from "./canonical-epub-adapter.js";
export type {
  CanonicalEpubSpineChapter,
  CanonicalEpubSourceReference,
  CanonicalEpubPageBreak,
  CanonicalEpubNavigationListKind,
  CanonicalEpubNavigationTargetKind,
  CanonicalEpubNavigationTargetSource,
  CanonicalEpubNavigationEntrySource,
  CanonicalEpubNavigationSource,
  CanonicalEpubNavigationTarget,
  CanonicalEpubNavigationEntry,
  CanonicalEpubNavigationResult,
  CanonicalEpubTextSource,
  CanonicalEpubDocumentInput,
  CanonicalEpubImportInput,
  CanonicalEpubSpineDocument,
  CanonicalEpubDocumentSourceReference,
  CanonicalEpubDocumentPageBreak,
  CanonicalEpubImportResult,
  CanonicalEpubImportBuildResult
} from "./canonical-epub-adapter.js";

export {
  buildCanonicalDocxImport,
  createCanonicalDocxDocumentId,
  MAX_CANONICAL_DOCX_ARCHIVE_BYTES,
  MAX_CANONICAL_DOCX_TEXT_UNITS,
  MAX_CANONICAL_DOCX_PARAGRAPHS,
  MAX_CANONICAL_DOCX_PAGE_BREAKS,
  MAX_CANONICAL_DOCX_DERIVED_DOCUMENT_BYTES,
  MAX_CANONICAL_DOCX_DERIVED_TEXT_UNITS
} from "./canonical-docx-adapter.js";
export type {
  CanonicalDocxParagraph,
  CanonicalDocxSourceReference,
  CanonicalDocxPageBreak,
  CanonicalDocxHeadingCandidate,
  CanonicalDocxAuxiliaryKind,
  CanonicalDocxAuxiliaryCoverageState,
  CanonicalDocxAuxiliaryCoverage,
  CanonicalDocxTextSource,
  CanonicalDocxImportInput,
  CanonicalDocxImportResult,
  CanonicalDocxImportBuildResult
} from "./canonical-docx-adapter.js";
export {
  MAX_CANONICAL_DOCX_AUXILIARY_STORIES,
  MAX_CANONICAL_DOCX_AUXILIARY_BLOCKS,
  MAX_CANONICAL_DOCX_AUXILIARY_ANCHORS,
  MAX_CANONICAL_DOCX_AUXILIARY_TEXT_UNITS,
  MAX_CANONICAL_DOCX_AUXILIARY_STORY_TEXT_UNITS,
  MAX_CANONICAL_DOCX_AUXILIARY_TEXT_BYTES
} from "./canonical-docx-auxiliary-adapter.js";

export {
  buildCanonicalPdfImport,
  MAX_CANONICAL_PDF_ARCHIVE_BYTES,
  MAX_CANONICAL_PDF_TEXT_UNITS,
  MAX_CANONICAL_PDF_PAGES,
  MAX_CANONICAL_PDF_TEXT_REFERENCES,
  MAX_CANONICAL_PDF_AUXILIARY_BLOCKS,
  MAX_CANONICAL_PDF_AUXILIARY_TEXT_UNITS,
  MAX_CANONICAL_PDF_NAVIGATION_REFERENCES,
  MAX_CANONICAL_PDF_OUTLINE_ENTRIES,
  MAX_CANONICAL_PDF_DERIVED_DOCUMENT_BYTES,
  MAX_CANONICAL_PDF_DERIVED_TEXT_UNITS
} from "./canonical-pdf-adapter.js";
export type {
  CanonicalPdfPage,
  CanonicalPdfTextReference,
  CanonicalPdfAuxiliaryContent,
  CanonicalPdfNavigationReference,
  CanonicalPdfOutlineCandidate,
  CanonicalPdfTextSource,
  CanonicalPdfImportInput,
  CanonicalPdfImportResult,
  CanonicalPdfImportBuildResult
} from "./canonical-pdf-adapter.js";

export {
  buildCanonicalPdfOcrImport,
  CANONICAL_PDF_OCR_ADAPTER_VERSION,
  CANONICAL_PDF_OCR_SCHEMA_VERSION,
  MAX_CANONICAL_PDF_OCR_PAGES,
  MAX_CANONICAL_PDF_OCR_TEXT_UNITS,
  MAX_CANONICAL_PDF_OCR_TEXT_BYTES,
  MAX_CANONICAL_PDF_OCR_BLOCKS,
  MAX_CANONICAL_PDF_OCR_LINES,
  MAX_CANONICAL_PDF_OCR_TOKENS,
  MAX_CANONICAL_PDF_OCR_WARNINGS
} from "./canonical-pdf-ocr-adapter.js";
export type {
  CanonicalPdfOcrOmissionCode,
  CanonicalPdfOcrPageInput,
  CanonicalPdfOcrImportInput,
  CanonicalPdfOcrSeparator,
  CanonicalPdfOcrPage,
  CanonicalPdfOcrImportResult,
  CanonicalPdfOcrImportBuildResult
} from "./canonical-pdf-ocr-adapter.js";



export {
  buildLocalPdfRasterizationPlan,
  mapPdfPointToRaster,
  mapPdfRectToRaster,
  rasterizePdfPagesLocally,
  LOCAL_PDF_RASTERIZATION_SCHEMA_VERSION,
  LOCAL_PDF_RASTERIZATION_ADAPTER_VERSION,
  MAX_LOCAL_PDF_RASTER_SOURCE_BYTES,
  MAX_LOCAL_PDF_RASTER_PAGES,
  MIN_LOCAL_PDF_RASTER_DPI,
  MAX_LOCAL_PDF_RASTER_DPI,
  MAX_LOCAL_PDF_RASTER_PAGE_PIXELS,
  MAX_LOCAL_PDF_RASTER_TOTAL_PIXELS,
  MAX_LOCAL_PDF_RASTER_PAGE_BYTES,
  MAX_LOCAL_PDF_RASTER_TOTAL_BYTES,
  MAX_LOCAL_PDF_RASTER_WORKING_BYTES,
  DEFAULT_LOCAL_PDF_RASTER_DPI,
  DEFAULT_LOCAL_PDF_RASTER_MAX_PAGE_PIXELS,
  DEFAULT_LOCAL_PDF_RASTER_MAX_TOTAL_PIXELS,
  DEFAULT_LOCAL_PDF_RASTER_MAX_PAGE_BYTES,
  DEFAULT_LOCAL_PDF_RASTER_MAX_TOTAL_BYTES,
  DEFAULT_LOCAL_PDF_RASTER_MAX_WORKING_BYTES
} from "./local-pdf-rasterizer.js";
export type {
  LocalPdfRasterRotation,
  LocalPdfCropBox,
  LocalPdfRasterPageInput,
  LocalPdfRasterBudgets,
  LocalPdfRasterPagePlan,
  LocalPdfRasterizationSource,
  LocalPdfRasterizationPlan,
  LocalPdfRasterPlanResult,
  LocalPdfRasterRenderSession,
  LocalPdfRasterRenderBackend,
  LocalPdfRasterPageArtifact,
  LocalPdfRasterPageConsumerInput,
  LocalPdfRasterizationPageResult,
  LocalPdfRasterizationReport,
  LocalPdfRasterizationRunResult,
  LocalPdfRasterizationInput
} from "./local-pdf-rasterizer.js";


export {
  auditGraphemeBoundaries,
  isGraphemeBoundary,
  isSafeGraphemeRange,
  MAX_GRAPHEME_AUDIT_TEXT_UNITS,
  MAX_GRAPHEME_AUDIT_CLUSTERS
} from "./unicode-grapheme-audit.js";
export type {
  GraphemeAuditLimits,
  GraphemeAuditSource,
  GraphemeAuditComplete,
  GraphemeAuditRejected,
  GraphemeAuditResult
} from "./unicode-grapheme-audit.js";

export {
  buildLocalOcrPageEvidence,
  assessPdfPagesForOcr,
  LOCAL_OCR_EVIDENCE_SCHEMA_VERSION,
  MAX_LOCAL_OCR_PDF_BYTES,
  MAX_LOCAL_OCR_PAGE_PIXELS,
  MAX_LOCAL_OCR_TEXT_UNITS,
  MAX_LOCAL_OCR_BLOCKS,
  MAX_LOCAL_OCR_LINES,
  MAX_LOCAL_OCR_TOKENS,
  MAX_LOCAL_OCR_WARNINGS,
  MAX_LOCAL_OCR_LANGUAGE_TAG_LENGTH
} from "./local-ocr-evidence.js";
export type {
  LocalOcrWritingDirection,
  LocalOcrBlockRole,
  LocalOcrBox,
  LocalOcrScore,
  LocalOcrCalibrationProfile,
  LocalOcrCalibratedConfidence,
  LocalOcrTokenInput,
  LocalOcrLineInput,
  LocalOcrBlockInput,
  LocalOcrEngineDescriptor,
  LocalOcrPageInput,
  CanonicalLocalOcrToken,
  CanonicalLocalOcrLine,
  CanonicalLocalOcrBlock,
  CanonicalLocalOcrPageEvidence,
  LocalOcrEvidenceBuildResult,
  PdfOcrNeedInput,
  PdfOcrNeedAssessment
} from "./local-ocr-evidence.js";


export {
  normalizeUnicodeCanonical,
  UNICODE_NORMALIZATION_DATA_VERSION
} from "./unicode-canonical-normalization.js";

export {
  normalizeTextWithOffsetMap,
  mapNormalizedOffsetToSource,
  mapSourceOffsetToNormalized,
  mapNormalizedRangeToSource,
  mapSourceRangeToNormalized,
  restoreReversibleNormalizationProjection,
  MAX_NORMALIZATION_SOURCE_UNITS,
  MAX_NORMALIZATION_OUTPUT_UNITS,
  MAX_NORMALIZATION_GRAPHEMES
} from "./reversible-unicode-normalization.js";
export type {
  TextNormalizationForm,
  ReversibleNormalizationLimits,
  NormalizationSourceIdentity,
  NormalizationSourceSnapshot,
  ReversibleNormalizationProjection,
  ReversibleNormalizationFailure,
  ReversibleNormalizationResult,
  NormalizationOffsetResult,
  NormalizationRangeResult,
  NormalizationProjectionRestoreResult
} from "./reversible-unicode-normalization.js";


export {
  profileUnicodeScriptAndDirection,
  MAX_SCRIPT_PROFILE_TEXT_UNITS,
  MAX_SCRIPT_PROFILE_BLOCK_ID_UNITS
} from "./unicode-script-profile.js";
export {
  evaluateLanguageCandidateDataset,
  LANGUAGE_CANDIDATE_EVALUATION_SCHEMA_VERSION,
  MAX_LANGUAGE_CANDIDATE_EVALUATION_FIXTURES,
  MAX_LANGUAGE_CANDIDATE_EVALUATION_TEXT_UNITS
} from "./language-candidate-evaluation.js";
export type {
  LanguageCandidateFixtureKind,
  LanguageCandidateDocumentFormat,
  LanguageCandidateLengthBand,
  LanguageCandidateStratumDimension,
  LanguageCandidateFixtureStrata,
  LanguageCandidateStratumMetrics,
  LanguageCandidateEvaluationFixture,
  LanguageCandidateEvaluationLimits,
  LanguageCandidateEvaluationInput,
  LanguageCandidateFixtureMetrics,
  LanguageCandidatePerLanguageMetrics,
  LanguageCandidateEvaluationSuccess,
  LanguageCandidateEvaluationFailure,
  LanguageCandidateEvaluationResult
} from "./language-candidate-evaluation.js";
export {
  validateLanguageCorpusManifest,
  verifyLanguageCorpusDigest,
  LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION,
  MAX_LANGUAGE_CORPUS_MANIFEST_RECORDS,
  MAX_LANGUAGE_CORPUS_MANIFEST_TEXT_UNITS,
  MAX_LANGUAGE_CORPUS_RECORD_TEXT_UNITS,
  MAX_LANGUAGE_CORPUS_CANONICAL_TEXT_UTF8_BYTES,
  MAX_LANGUAGE_CORPUS_RECORD_BYTES,
  MAX_LANGUAGE_CORPUS_DIGEST_BYTES,
  MAX_LANGUAGE_CORPUS_DIGEST_CHUNKS,
  MAX_LANGUAGE_CORPUS_DIGEST_CHUNK_BYTES
} from "./language-corpus-manifest.js";

export {
  evaluateLanguageCorpusPartition,
  LANGUAGE_CORPUS_EVALUATION_SCHEMA_VERSION,
  MAX_LANGUAGE_CORPUS_EVALUATION_TEXT_BYTES,
  DEFAULT_LANGUAGE_CORPUS_VARIANT_EVALUATION_TOKENS,
  MAX_LANGUAGE_CORPUS_VARIANT_EVALUATION_TOKENS
} from "./language-corpus-evaluation.js";
export type {
  LanguageCorpusEvaluationTextSource,
  LanguageCorpusPartitionEvaluationInput,
  LanguageCorpusPartitionEvaluationSuccess,
  LanguageCorpusPartitionEvaluationFailure,
  LanguageCorpusPartitionEvaluationResult,
  LanguageCorpusVariantEvaluationLimits,
  LanguageCorpusVariantPerTagMetrics,
  LanguageCorpusVariantFixtureMetrics,
  LanguageCorpusVariantAnalysis
} from "./language-corpus-evaluation.js";

export type {
  LanguageCorpusRightsBasis,
  LanguageCorpusDataClassification,
  LanguageCorpusPiiDisposition,
  LanguageCorpusRecordKind,
  LanguageCorpusPartition,
  LanguageCorpusProvenance,
  LanguageCorpusRightsReview,
  LanguageCorpusPrivacyReview,
  LanguageCorpusGoldReview,
  LanguageCorpusManifestRecord,
  LanguageCorpusManifest,
  LanguageCorpusManifestSuccess,
  LanguageCorpusManifestFailure,
  LanguageCorpusManifestResult,
  LanguageCorpusDigestLimits,
  LanguageCorpusDigestVerificationInput,
  LanguageCorpusDigestVerificationSuccess,
  LanguageCorpusDigestVerificationMismatch,
  LanguageCorpusDigestVerificationFailure,
  LanguageCorpusDigestVerificationResult
} from "./language-corpus-manifest.js";


export {
  collectLanguageVariantEvidenceCandidates,
  EVALUATED_LANGUAGE_VARIANT_TAGS,
  LANGUAGE_VARIANT_EVIDENCE_SCHEMA_VERSION,
  LANGUAGE_VARIANT_EVIDENCE_OPERATION,
  MAX_LANGUAGE_VARIANT_EVIDENCE_TEXT_UNITS,
  DEFAULT_LANGUAGE_VARIANT_EVIDENCE_TOKENS,
  MAX_LANGUAGE_VARIANT_EVIDENCE_TOKENS,
  DEFAULT_LANGUAGE_VARIANT_EVIDENCE_SPANS,
  MAX_LANGUAGE_VARIANT_EVIDENCE_SPANS,
  DEFAULT_LANGUAGE_VARIANT_EVIDENCE_CANDIDATES,
  MAX_LANGUAGE_VARIANT_EVIDENCE_CANDIDATES
} from "./language-variant-evidence.js";
export type {
  LanguageVariantTag,
  LanguageVariantMarkerKind,
  LanguageVariantEvidenceLimits,
  LanguageVariantEvidenceSpan,
  LanguageVariantEvidenceCandidate,
  LanguageVariantAmbiguity,
  LanguageVariantEvidenceSuccess,
  LanguageVariantEvidenceFailure,
  LanguageVariantEvidenceResult
} from "./language-variant-evidence.js";

export {
  collectLanguageEvidenceCandidates,
  LANGUAGE_EVIDENCE_SCHEMA_VERSION,
  LANGUAGE_EVIDENCE_OPERATION,
  MAX_LANGUAGE_EVIDENCE_TEXT_UNITS,
  DEFAULT_LANGUAGE_EVIDENCE_TOKENS,
  MAX_LANGUAGE_EVIDENCE_TOKENS,
  DEFAULT_LANGUAGE_EVIDENCE_SPANS,
  MAX_LANGUAGE_EVIDENCE_SPANS,
  DEFAULT_LANGUAGE_EVIDENCE_CANDIDATES,
  MAX_LANGUAGE_EVIDENCE_CANDIDATES
} from "./language-evidence-candidates.js";

export {
  collectLanguageEvidenceBySentence,
  LANGUAGE_EVIDENCE_SENTENCE_SEGMENTATION_SCHEMA_VERSION,
  LANGUAGE_EVIDENCE_SENTENCE_SEGMENTATION_OPERATION,
  DEFAULT_LANGUAGE_EVIDENCE_SENTENCE_TEXT_UNITS,
  MAX_LANGUAGE_EVIDENCE_SENTENCE_TEXT_UNITS,
  DEFAULT_LANGUAGE_EVIDENCE_SENTENCES,
  MAX_LANGUAGE_EVIDENCE_SENTENCES,
  DEFAULT_LANGUAGE_EVIDENCE_SENTENCE_TOKENS,
  MAX_LANGUAGE_EVIDENCE_SENTENCE_TOKENS,
  DEFAULT_LANGUAGE_EVIDENCE_SENTENCE_CANDIDATE_RECORDS,
  MAX_LANGUAGE_EVIDENCE_SENTENCE_CANDIDATE_RECORDS,
  DEFAULT_LANGUAGE_EVIDENCE_SENTENCE_EVIDENCE_SPANS,
  MAX_LANGUAGE_EVIDENCE_SENTENCE_EVIDENCE_SPANS,
  DEFAULT_LANGUAGE_EVIDENCE_SENTENCE_SPANS_PER_CANDIDATE,
  MAX_LANGUAGE_EVIDENCE_SENTENCE_SPANS_PER_CANDIDATE
} from "./language-evidence-sentence-segmentation.js";
export type {
  LanguageEvidenceSentenceLimits,
  LanguageEvidenceSentenceOmissionReason,
  LanguageEvidenceSentenceOmission,
  LanguageEvidenceSentence,
  LanguageEvidenceSentenceSegmentationSuccess,
  LanguageEvidenceSentenceSegmentationFailure,
  LanguageEvidenceSentenceSegmentationResult
} from "./language-evidence-sentence-segmentation.js";
export type {
  LanguageEvidenceLimits,
  LanguageEvidenceSpan,
  LanguageEvidenceCandidate,
  LanguageEvidenceSuccess,
  LanguageEvidenceFailure,
  LanguageEvidenceResult
} from "./language-evidence-candidates.js";

export {
  LANGUAGE_RUNTIME_PROFILE_VERSION,
  LANGUAGE_RUNTIME_PROFILE_EXPECTED_COUNT,
  LANGUAGE_RUNTIME_PROFILES,
  listLanguageRuntimeProfiles,
  resolveLanguageRuntimeProfile
} from "./language-runtime-profile.js";
export type {
  LanguageSegmentationNeed,
  LanguageRuntimeProfile,
  LanguageRuntimeProfileResolution
} from "./language-runtime-profile.js";

export {
  LANGUAGE_CATALOG,
  LANGUAGE_CATALOG_VERSION,
  LANGUAGE_CATALOG_EXPECTED_COUNT,
  MAX_LANGUAGE_TAG_UNITS,
  listLanguageCatalog,
  parseLanguageTag,
  resolveLanguageTag
} from "./language-catalog.js";
export type {
  CataloguedLanguageCode,
  LanguageCatalogEntry,
  LanguageTagExtension,
  ParsedLanguageTag,
  LanguageTagParseResult,
  LanguageTagResolution
} from "./language-catalog.js";

export type {
  UnicodeScriptCode,
  ScriptDirection,
  ScriptProfileStatus,
  TextDirectionFlow,
  FirstStrongDirection,
  UnicodeScriptCount,
  ScriptProfileInput,
  ScriptProfileComplete,
  ScriptProfileFailure,
  UnicodeScriptProfileResult
} from "./unicode-script-profile.js";


export {
  profileCanonicalDocumentScripts,
  MAX_CANONICAL_SCRIPT_PROFILE_BLOCKS,
  DEFAULT_CANONICAL_SCRIPT_PROFILE_BLOCKS,
  MAX_CANONICAL_SCRIPT_PROFILE_TEXT_UNITS,
  DEFAULT_CANONICAL_SCRIPT_PROFILE_TEXT_UNITS,
  MAX_CANONICAL_SCRIPT_PROFILE_NODES,
  MAX_CANONICAL_SCRIPT_PROFILE_OMISSION_DETAILS
} from "./canonical-document-script-profile.js";
export type {
  CanonicalDocumentScriptProfileLimits,
  CanonicalDocumentScriptBlockProfile,
  CanonicalDocumentScriptProfileResult,
  CanonicalDocumentScriptProfileFailure,
  CanonicalDocumentScriptProfileOutcome
} from "./canonical-document-script-profile.js";


export {
  profileCanonicalBookScripts,
  DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_DOCUMENTS,
  MAX_CANONICAL_BOOK_SCRIPT_PROFILE_DOCUMENTS,
  DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_BLOCKS,
  MAX_CANONICAL_BOOK_SCRIPT_PROFILE_BLOCKS,
  DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_TEXT_UNITS,
  MAX_CANONICAL_BOOK_SCRIPT_PROFILE_TEXT_UNITS,
  MAX_CANONICAL_BOOK_SCRIPT_PROFILE_NODES,
  MAX_CANONICAL_BOOK_SCRIPT_PROFILE_OMISSIONS
} from "./canonical-book-script-profile.js";
export type {
  CanonicalBookScriptProfileInput,
  CanonicalBookScriptProfileLimits,
  CanonicalBookDocumentScriptProfile,
  CanonicalBookScriptProfileResult,
  CanonicalBookScriptProfileFailure,
  CanonicalBookScriptProfileOutcome
} from "./canonical-book-script-profile.js";


export {
  profileCanonicalPdfPagesAndSpatialText,
  DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_PAGES,
  MAX_CANONICAL_PDF_SCRIPT_PROFILE_PAGES,
  DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_REFERENCES,
  MAX_CANONICAL_PDF_SCRIPT_PROFILE_REFERENCES,
  DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_CONTENT,
  MAX_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_CONTENT,
  DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_REFERENCES,
  MAX_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_REFERENCES,
  DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_TEXT_UNITS,
  MAX_CANONICAL_PDF_SCRIPT_PROFILE_TEXT_UNITS,
  MAX_CANONICAL_PDF_SCRIPT_PROFILE_OMISSIONS
} from "./canonical-pdf-script-profile.js";
export type {
  CanonicalPdfScriptProfileLimits,
  CanonicalPdfPageScriptProfile,
  CanonicalPdfSpatialReferenceScriptProfile,
  CanonicalPdfAuxiliaryContentScriptProfile,
  CanonicalPdfAuxiliaryReferenceScriptProfile,
  CanonicalPdfScriptProfileResult,
  CanonicalPdfScriptProfileFailure,
  CanonicalPdfScriptProfileOutcome
} from "./canonical-pdf-script-profile.js";


// Perfil Unicode granular para la evidencia OCR local.
export {
  profileLocalOcrPageWritingSystems,
  DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_BLOCKS,
  MAX_LOCAL_OCR_SCRIPT_PROFILE_BLOCKS,
  DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_LINES,
  MAX_LOCAL_OCR_SCRIPT_PROFILE_LINES,
  DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_TOKENS,
  MAX_LOCAL_OCR_SCRIPT_PROFILE_TOKENS,
  DEFAULT_LOCAL_OCR_SCRIPT_PROFILE_TEXT_UNITS,
  MAX_LOCAL_OCR_SCRIPT_PROFILE_TEXT_UNITS,
  MAX_LOCAL_OCR_SCRIPT_PROFILE_OMISSIONS
} from "./canonical-local-ocr-script-profile.js";
export type {
  LocalOcrScriptProfileLimits,
  OcrClaimAssessment,
  CanonicalLocalOcrTokenScriptProfile,
  CanonicalLocalOcrLineScriptProfile,
  CanonicalLocalOcrBlockScriptProfile,
  CanonicalLocalOcrScriptProfileResult,
  CanonicalLocalOcrScriptProfileFailure,
  CanonicalLocalOcrScriptProfileOutcome
} from "./canonical-local-ocr-script-profile.js";


export {
  analyzeLanguagePunctuation,
  LANGUAGE_PUNCTUATION_POLICY_VERSION,
  MAX_LANGUAGE_PUNCTUATION_TEXT_UNITS,
  MAX_LANGUAGE_PUNCTUATION_SIGNALS,
  LANGUAGE_PUNCTUATION_POLICIES,
  LANGUAGE_PUNCTUATION_VARIANT_POLICIES
} from "./language-punctuation-policy.js";
export type {
  LanguagePunctuationSignalKind,
  LanguagePunctuationSignal,
  LanguagePunctuationAnalysisInput,
  LanguagePunctuationAnalysisComplete,
  LanguagePunctuationAnalysisFailure,
  LanguagePunctuationAnalysisResult,
  LanguagePunctuationPolicy
} from "./language-punctuation-policy.js";

export {
  selectProvisionalLanguageCandidate,
  LANGUAGE_CANDIDATE_SELECTION_SCHEMA_VERSION,
  LANGUAGE_CANDIDATE_SELECTION_OPERATION,
  DEFAULT_MIN_LANGUAGE_EVIDENCE_TEXT_UNITS,
  DEFAULT_MIN_DISTINCT_LANGUAGE_MARKERS,
  DEFAULT_MIN_LANGUAGE_MARKER_LEAD
} from "./language-candidate-selection.js";
export type {
  LanguageCandidateSelectionLimits,
  LanguageCandidateAbstentionReason,
  LanguageCandidateSelectionSuccess,
  LanguageCandidateSelectionFailure,
  LanguageCandidateSelectionResult
} from "./language-candidate-selection.js";


export {
  createCharacterNgramProfileJsonScorer,
  createCharacterNgramProfileScorer,
  scoreCharacterNgramProfileEvidence,
  scoreCharacterNgramProfileJsonEvidence,
  sha256Utf8,
  CHARACTER_NGRAM_EVIDENCE_SCHEMA_VERSION,
  CHARACTER_NGRAM_EVIDENCE_OPERATION,
  DEFAULT_CHARACTER_NGRAM_EVIDENCE_TEXT_UNITS,
  MAX_CHARACTER_NGRAM_EVIDENCE_TEXT_UNITS,
  DEFAULT_CHARACTER_NGRAM_EVIDENCE_WINDOWS_PER_ORDER,
  MAX_CHARACTER_NGRAM_EVIDENCE_WINDOWS_PER_ORDER,
  MAX_CHARACTER_NGRAM_PROFILE_JSON_BYTES
} from "./character-ngram-profile-evidence.js";
export type {
  CharacterNgramProfileScorerSession,
  CharacterNgramProfileScorerCreation,
  CharacterNgramEvidenceLimits,
  CharacterNgramEvidenceCandidate,
  CharacterNgramProfileEvidenceSuccess,
  CharacterNgramProfileEvidenceFailure,
  CharacterNgramProfileEvidenceOutcome
} from "./character-ngram-profile-evidence.js";

export {
  loadApprovedLanguageMorphologyFromPackage,
  MAX_LANGUAGE_MORPHOLOGY_PACKAGE_RESOURCE_BYTES,
  MAX_LANGUAGE_MORPHOLOGY_PACKAGE_TOTAL_BYTES
} from "./language-morphology.js";

export {
  analyzeLanguageMorphology,
  combineApprovedLanguageMorphologyEntryCollections,
  LANGUAGE_MORPHOLOGY_SCHEMA_VERSION,
  LANGUAGE_MORPHOLOGY_ENGINE_VERSION,
  MAX_LANGUAGE_MORPHOLOGY_ENTRIES,
  MAX_LANGUAGE_MORPHOLOGY_TOKENS,
  MAX_LANGUAGE_MORPHOLOGY_TEXT_UNITS,
  MAX_LANGUAGE_MORPHOLOGY_GENERATED_FORMS,
  MAX_LANGUAGE_MORPHOLOGY_RULES_PER_LEXEME
} from "./language-morphology.js";
export {
  loadApprovedLanguageMorphologyParadigmsFromPackage,
  isVerifiedLanguageMorphologyParadigmRuleCollection,
  combineApprovedLanguageMorphologyParadigmRuleCollections,
  LANGUAGE_MORPHOLOGY_PARADIGM_SCHEMA_VERSION,
  LANGUAGE_MORPHOLOGY_PARADIGM_ENGINE_VERSION,
  MAX_LANGUAGE_MORPHOLOGY_PARADIGM_RULES,
  MAX_LANGUAGE_MORPHOLOGY_PARADIGM_RESOURCE_BYTES,
  MAX_LANGUAGE_MORPHOLOGY_PARADIGM_PACKAGE_BYTES
} from "./language-morphology-paradigms.js";
export type {
  LanguageMorphologyParadigmRule,
  LanguageMorphologyParadigmAssetInput,
  LoadApprovedLanguageMorphologyParadigmsInput,
  LanguageMorphologyParadigmsLoadResult,
  LanguageMorphologyParadigmsLoaded,
  LanguageMorphologyParadigmsBlocked,
  LanguageMorphologyParadigmRulesCombined,
  LanguageMorphologyParadigmRulesCombineFailure,
  LanguageMorphologyParadigmRulesCombineResult
} from "./language-morphology-paradigms.js";

export type {
  LanguageMorphologyEntry,
  LanguageMorphologyEntriesCombined,
  LanguageMorphologyEntriesCombineFailure,
  LanguageMorphologyEntriesCombineResult,
  LanguageMorphologyTokenInput,
  LanguageMorphologyCandidate,
  LanguageMorphologyTokenResult,
  LanguageMorphologySuccess,
  LanguageMorphologyUnavailable,
  LanguageMorphologyFailure,
  LanguageMorphologyResult
} from "./language-morphology.js";

export {
  analyzeLanguageSyntax,
  loadApprovedLanguageSyntaxFromPackage,
  LANGUAGE_SYNTAX_SCHEMA_VERSION,
  LANGUAGE_SYNTAX_ENGINE_VERSION,
  MAX_LANGUAGE_SYNTAX_ENTRIES,
  MAX_LANGUAGE_SYNTAX_TOKENS_PER_SENTENCE,
  MAX_LANGUAGE_SYNTAX_SENTENCE_UNITS,
  MAX_LANGUAGE_SYNTAX_RESOURCE_BYTES,
  MAX_LANGUAGE_SYNTAX_PACKAGE_BYTES
} from "./language-syntax.js";

export {
  reconcileLanguageMorphosyntax,
  LANGUAGE_MORPHOSYNTAX_RELATIONS_SCHEMA_VERSION,
  LANGUAGE_MORPHOSYNTAX_RELATIONS_ENGINE_VERSION
} from "./language-morphosyntax-relations.js";
export type {
  LanguageMorphosyntaxEvidenceStatus,
  LanguageMorphosyntaxFeatureName,
  LanguageMorphosyntaxFeatureStatus,
  LanguageMorphosyntaxFeatureCompatibility,
  LanguageMorphosyntaxClauseSpanEvidence,
  LanguageMorphosyntaxClauseDependencyAlignmentStatus,
  LanguageMorphosyntaxClauseDependencyAlignment,
  LanguageMorphosyntaxClauseConnectorAlignmentStatus,
  LanguageMorphosyntaxClauseEvidence,
  LanguageMorphosyntaxTokenEvidence,
  LanguageMorphosyntaxDependencyRelation,
  LanguageMorphosyntaxCandidateProfile,
  LanguageMorphosyntaxRelationsSuccess,
  LanguageMorphosyntaxRelationsUnavailable,
  LanguageMorphosyntaxRelationsFailure,
  LanguageMorphosyntaxRelationsResult
} from "./language-morphosyntax-relations.js";
export type {
  LanguageSyntaxToken, LanguageSyntaxDependency, LanguageSyntaxSpan, LanguageSyntaxAnnotationKind, LanguageSyntaxEntry,
  LanguageSyntaxCandidate, LanguageSyntaxSentenceResult, LanguageSyntaxSuccess,
  LanguageSyntaxUnavailable, LanguageSyntaxFailure, LanguageSyntaxResult,
  LanguageSyntaxPackageAssetInput, LanguageSyntaxPackageLoaded,
  LanguageSyntaxPackageBlocked, LanguageSyntaxPackageLoadResult
} from "./language-syntax.js";

export {
  processLanguageDocumentWithApprovedLexiconPackages,
  LANGUAGE_DOCUMENT_LEXICON_PACKAGE_RUNTIME_SCHEMA_VERSION,
  MAX_LANGUAGE_DOCUMENT_LEXICON_PACKAGE_VARIANTS,
  MAX_LANGUAGE_DOCUMENT_LEXICON_PACKAGE_ASSETS
} from "./language-document-lexicon-package-runtime.js";

export {
  processLanguageDocument,
  processLanguageDocumentBatch,
  LANGUAGE_DOCUMENT_RUNTIME_BATCH_SCHEMA_VERSION,
  MAX_LANGUAGE_DOCUMENT_RUNTIME_BATCH_DOCUMENTS,
  LANGUAGE_DOCUMENT_RUNTIME_SCHEMA_VERSION,
  LANGUAGE_DOCUMENT_RUNTIME_ENGINE_VERSION,
  DEFAULT_LANGUAGE_DOCUMENT_RUNTIME_TEXT_UNITS,
  MAX_LANGUAGE_DOCUMENT_RUNTIME_TEXT_UNITS,
  DEFAULT_LANGUAGE_DOCUMENT_RUNTIME_SEGMENTS,
  MAX_LANGUAGE_DOCUMENT_RUNTIME_SEGMENTS,
  DEFAULT_LANGUAGE_DOCUMENT_RUNTIME_BLOCKS,
  MAX_LANGUAGE_DOCUMENT_RUNTIME_BLOCKS,
  DEFAULT_LANGUAGE_DOCUMENT_RUNTIME_BLOCK_TEXT_UNITS,
  MAX_LANGUAGE_DOCUMENT_RUNTIME_BLOCK_TEXT_UNITS
} from "./language-document-runtime.js";
export type {
  LanguageDocumentLexiconPackageSource,
  ProcessLanguageDocumentWithApprovedLexiconPackagesInput,
  LanguageDocumentLexiconPackageStatus,
  LanguageDocumentLexiconPackageVariantCoverage,
  LanguageDocumentLexiconPackageCoverage,
  LanguageDocumentLexiconPackageRuntimeResult
} from "./language-document-lexicon-package-runtime.js";

export type {
  LanguageDocumentRuntimeBatchCoveragePolicy,
  LanguageDocumentRuntimeBatchOptions,
  LanguageDocumentRuntimeBatchLexicalStrategy,
  LanguageDocumentRuntimeBatchLexicalStatus,
  LanguageDocumentRuntimeBatchLexicalCoverageByLanguage,
  LanguageDocumentRuntimeBatchLexicalCoverage,
  LanguageDocumentRuntimeBatchCounts,
  LanguageDocumentRuntimeBatchCoverage,
  LanguageDocumentRuntimeBatchItem,
  LanguageDocumentRuntimeBatchSuccess,
  LanguageDocumentRuntimeBatchFailure,
  LanguageDocumentRuntimeBatchResult,
  LanguageDocumentRuntimeLimits,
  LanguageDocumentRuntimeInput,
  LanguageDocumentRuntimeBlockLanguageOverride,
  LanguageDocumentRuntimeGranularity,
  LanguageDocumentRuntimeScriptCompatibility,
  LanguageDocumentRuntimeBlockScriptProfile,
  LanguageDocumentRuntimeBlockLanguageEvidence,
  LanguageDocumentRuntimeBlockPunctuationProfile,
  LanguageDocumentRuntimeBlockMorphologyProfile,
  LanguageDocumentRuntimeBlockSyntaxProfile,
  LanguageDocumentRuntimeBlockGrammaticalRelationProfile,
  LanguageDocumentRuntimeBlockSemanticContextProfile,
  LanguageDocumentRuntimeBlockSemanticRelationProfile,
  LanguageDocumentRuntimeBlockPragmaticsProfile,
  LanguageDocumentRuntimeBlockInterpretationProfile,
  LanguageDocumentRuntimeBlockLanguageDeclaration,
  LanguageDocumentRuntimeCapabilities,
  LanguageDocumentRuntimeComplete,
  LanguageDocumentRuntimeFailure,
  LanguageDocumentRuntimeResult
} from "./language-document-runtime.js";

export {
  segmentLanguageText,
  LANGUAGE_SEGMENTATION_SCHEMA_VERSION,
  LANGUAGE_SEGMENTATION_ENGINE_VERSION,
  DEFAULT_LANGUAGE_SEGMENTATION_TEXT_UNITS,
  MAX_LANGUAGE_SEGMENTATION_TEXT_UNITS,
  DEFAULT_LANGUAGE_SEGMENTATION_SEGMENTS,
  MAX_LANGUAGE_SEGMENTATION_SEGMENTS,
  DEFAULT_LANGUAGE_SEGMENTATION_SCOPES,
  MAX_LANGUAGE_SEGMENTATION_SCOPES
} from "./language-segmenter.js";
export type {
  LanguageSegmentationGranularity, LanguageSegmentKind, LanguageSegmentationSpan,
  LanguageSegmentationLimits, LanguageSegmentationInput, LanguageSegmentationPiece,
  LanguageSegmentationLocale, LanguageSegmentationOmission,
  LanguageLexicalCoverageStrategy, LanguageLexicalCoverageStatus,
  LanguageLexicalCoverageLocale, LanguageLexicalCoverage,
  LanguageSegmentationComplete, LanguageSegmentationFailure, LanguageSegmentationResult
} from "./language-segmenter.js";

export {
  segmentCanonicalDocumentLanguage,
  CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION_SCHEMA_VERSION,
  CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION_ENGINE_VERSION,
  DEFAULT_CANONICAL_LANGUAGE_SEGMENTATION_BLOCKS,
  MAX_CANONICAL_LANGUAGE_SEGMENTATION_BLOCKS,
  DEFAULT_CANONICAL_LANGUAGE_SEGMENTATION_TEXT_UNITS,
  MAX_CANONICAL_LANGUAGE_SEGMENTATION_TEXT_UNITS,
  DEFAULT_CANONICAL_LANGUAGE_SEGMENTATION_SEGMENTS,
  MAX_CANONICAL_LANGUAGE_SEGMENTATION_SEGMENTS,
  DEFAULT_CANONICAL_LANGUAGE_SEGMENTATION_BLOCK_TEXT_UNITS,
  MAX_CANONICAL_LANGUAGE_SEGMENTATION_BLOCK_TEXT_UNITS,
  MAX_CANONICAL_LANGUAGE_SEGMENTATION_SPANS,
  MAX_CANONICAL_LANGUAGE_SEGMENTATION_OMISSION_DETAILS,
  MAX_CANONICAL_APPROVED_LEXICON_ENTRIES
} from "./canonical-document-language-segmentation.js";
export type {
  CanonicalDocumentLanguageSegmentationLimits,
  CanonicalDocumentLanguageBlockStatus,
  CanonicalDocumentLanguageOmissionReason,
  CanonicalDocumentLanguageSegment,
  CanonicalDocumentLanguageBlock,
  CanonicalDocumentLanguageOmission,
  CanonicalDocumentLanguageSeparator,
  CanonicalDocumentLanguageSegmentationResult,
  CanonicalDocumentLanguageSegmentationFailure,
  CanonicalDocumentLanguageSegmentationOutcome
} from "./canonical-document-language-segmentation.js";

// Puente de conformidad: salidas serializables de lectores anfitriones a modelos canónicos.
export {
  buildCanonicalTextDocumentFromHostReaderOutput,
  buildCanonicalEpubImportFromHostReader,
  buildCanonicalDocxImportFromHostReader,
  buildCanonicalPdfImportFromHostReader,
  HOST_READER_CANONICAL_BRIDGE_VERSION,
  HOST_READER_CANONICAL_OFFSET_SCOPE,
  HOST_READER_CANONICAL_DERIVED_FILE_NAME
} from "./host-reader-canonical-bridge.js";
export type {
  HostReaderCanonicalIdentity,
  HostReaderTextSource,
  HostReaderCanonicalDocument,
  HostReaderCanonicalDocumentResult
} from "./host-reader-canonical-bridge.js";

export {
  buildCanonicalTextBookFromHostReaderOutput
} from "./host-reader-canonical-bridge.js";
export type {
  HostReaderCanonicalTextBook,
  HostReaderCanonicalTextBookResult
} from "./host-reader-canonical-bridge.js";


export {
  getFormatCapabilityMatrix,
  getFormatCapability,
  FORMAT_CAPABILITY_MATRIX_VERSION,
  ING_001_FORMAT_MATRIX_TASK_ID
} from "./format-capability-matrix.js";
export type {
  FormatCapabilityId,
  FormatCapability,
  FormatDetectionCapability,
  FormatEncodingCapability,
  FormatStructureCapability,
  FormatLimit,
  FormatMaturity,
  FormatReaderOwnership
} from "./format-capability-matrix.js";

export {
  preflightDocumentFormat,
  FORMAT_PREFLIGHT_SCHEMA_VERSION,
  MAX_FORMAT_PREFLIGHT_SOURCE_BYTES,
  DEFAULT_FORMAT_PREFLIGHT_SOURCE_BYTES,
  MAX_FORMAT_PREFLIGHT_FILE_NAME_UNITS,
  MAX_FORMAT_PREFLIGHT_MIME_UNITS,
  MAX_CONTAINER_SOURCE_BYTES,
  PDF_HEADER_SEARCH_BYTES
} from "./format-preflight.js";
export type {
  FormatPreflightStatus,
  FormatSignatureKind,
  FormatSignatureState,
  FormatPreflightCheck,
  FormatPreflightInput,
  FormatPreflightReport,
  FormatPreflightResult
} from "./format-preflight.js";


export {
  parseIanaLanguageSubtagRegistry,
  validateLanguageTagAgainstRegistry,
  IANA_LANGUAGE_SUBTAG_REGISTRY_SCHEMA_VERSION,
  MAX_IANA_REGISTRY_TEXT_UNITS,
  MAX_IANA_REGISTRY_RECORDS,
  MAX_IANA_REGISTRY_FIELDS_PER_RECORD,
  MAX_IANA_REGISTRY_FIELD_VALUE_UNITS,
  MAX_IANA_REGISTRY_LINE_UNITS
} from "./language-subtag-registry.js";
export type {
  IanaRegistryRecordType,
  IanaRegistryRecord,
  IanaLanguageSubtagRegistry,
  IanaRegistryParseErrorCode,
  IanaRegistryParseResult,
  LanguageTagRegistryIssueCode,
  LanguageTagRegistryIssue,
  LanguageTagPreferredValue,
  LanguageTagRegistryValidation
} from "./language-subtag-registry.js";

export { validateIanaLanguageSubtagRegistryMetadata } from "./language-subtag-registry.js";
export type {
  IanaRegistryScope,
  IanaRegistryMetadataIssueCode,
  IanaRegistryMetadataIssue,
  IanaRegistryMetadataScopeCounts,
  IanaRegistryMetadataValidation
} from "./language-subtag-registry.js";

export {
  verifyIanaLanguageSubtagRegistrySnapshot,
  IANA_LANGUAGE_SUBTAG_REGISTRY_CANONICAL_URL
} from "./language-subtag-registry.js";
export type {
  IanaRegistrySnapshotTrustAnchor,
  IanaRegistrySnapshotVerificationIssueCode,
  IanaRegistrySnapshotVerificationIssue,
  IanaRegistrySnapshotVerification
} from "./language-subtag-registry.js";


// PROPIO-01 / LNG-011B: paquetes propios de datos lingüísticos e integridad offline.
export {
  validateLanguageDataPackageManifest,
  verifyLanguageDataPackageAssets,
  LANGUAGE_DATA_PACKAGE_SCHEMA_VERSION,
  LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES,
  LANGUAGE_DATA_PACKAGE_OPTIONAL_FAMILIES,
  LANGUAGE_DATA_PACKAGE_SUPPORTED_FAMILIES,
  MAX_LANGUAGE_DATA_PACKAGE_RESOURCES,
  MAX_LANGUAGE_DATA_PACKAGE_VARIANTS,
  MAX_LANGUAGE_DATA_PACKAGE_RESOURCE_BYTES,
  MAX_LANGUAGE_DATA_PACKAGE_TOTAL_BYTES,
  MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNKS,
  MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES
} from "./language-data-package.js";
export type {
  LanguageDataResourceFamily,
  LanguageDataResourceFormat,
  LanguageDataResourceReviewStatus,
  LanguageDataCorpusStats,
  LanguageDataResourceReview,
  LanguageDataPackageResource,
  LanguageDataPackageManifest,
  LanguageDataPackageCompleteness,
  LanguageDataPackageSuccess,
  LanguageDataPackageFailure,
  LanguageDataPackageResult,
  LanguageDataPackageAssetStream,
  LanguageDataPackageIntegritySuccess,
  LanguageDataPackageIntegrityMismatch,
  LanguageDataPackageIntegrityFailure,
  LanguageDataPackageIntegrityResult,
  LanguageDataPackageDigestLimits,
  VerifyLanguageDataPackageAssetsInput
} from "./language-data-package.js";


export {
  validateLanguageCorpusJsonl,
  LANGUAGE_CORPUS_JSONL_SCHEMA_VERSION,
  MAX_LANGUAGE_CORPUS_JSONL_DOCUMENTS,
  MAX_LANGUAGE_CORPUS_JSONL_TEXT_UNITS,
  MAX_LANGUAGE_CORPUS_JSONL_DOCUMENT_TEXT_UNITS,
  MAX_LANGUAGE_CORPUS_JSONL_LINE_UNITS
} from "./language-corpus-jsonl.js";
export type {
  LanguageCorpusJsonlPartition,
  LanguageCorpusJsonlFamily,
  LanguageCorpusJsonlInput,
  LanguageCorpusJsonlVariantStats,
  LanguageCorpusJsonlDocumentEvidence,
  LanguageCorpusJsonlSuccess,
  LanguageCorpusJsonlFailure,
  LanguageCorpusJsonlResult
} from "./language-corpus-jsonl.js";

export {
  validateLanguageLexiconJsonl,
  validateLanguageLexiconCollection,
  LANGUAGE_LEXICON_JSONL_SCHEMA_VERSION,
  MIN_LANGUAGE_LEXICON_ENTRIES_PER_VARIANT,
  MAX_LANGUAGE_LEXICON_JSONL_ENTRIES,
  MAX_LANGUAGE_LEXICON_JSONL_TEXT_UNITS
} from "./language-lexicon-jsonl.js";
export type {
  LanguageLexiconJsonlEntry,
  LanguageLexiconJsonlInput,
  LanguageLexiconJsonlResult,
  LanguageLexiconCollectionGroup,
  LanguageLexiconCollectionResult
} from "./language-lexicon-jsonl.js";

export {
  loadApprovedLanguageLexiconFromPackage,
  LANGUAGE_APPROVED_LEXICON_PACKAGE_SCHEMA_VERSION,
  MAX_APPROVED_LEXICON_PACKAGE_BYTES,
  MAX_APPROVED_LEXICON_ASSET_CHUNK_BYTES
} from "./language-approved-lexicon-package.js";
export type {
  ApprovedLanguageLexiconPackageAsset,
  LoadApprovedLanguageLexiconPackageInput,
  ApprovedLanguageLexiconPackageLoaded,
  ApprovedLanguageLexiconPackageBlocked,
  ApprovedLanguageLexiconPackageResult
} from "./language-approved-lexicon-package.js";

export {
  validateLanguageOrthographyJsonl,
  validateLanguageOrthographyCollection,
  LANGUAGE_ORTHOGRAPHY_JSONL_SCHEMA_VERSION,
  MIN_ORTHOGRAPHY_SAMPLES_PER_VARIANT,
  MAX_ORTHOGRAPHY_JSONL_ENTRIES,
  MAX_ORTHOGRAPHY_JSONL_TEXT_UNITS,
  ORTHOGRAPHY_SAMPLE_TYPES
} from "./language-orthography-jsonl.js";
export type {
  OrthographySampleType,
  LanguageOrthographyJsonlSample,
  LanguageOrthographyJsonlInput,
  LanguageOrthographyJsonlResult,
  LanguageOrthographyCollectionGroup,
  LanguageOrthographyCollectionResult
} from "./language-orthography-jsonl.js";

export {
  validateLanguagePunctuationJsonl,
  validateLanguagePunctuationCollection,
  LANGUAGE_PUNCTUATION_JSONL_SCHEMA_VERSION,
  MIN_PUNCTUATION_SAMPLES_PER_VARIANT,
  MAX_PUNCTUATION_JSONL_ENTRIES,
  MAX_PUNCTUATION_JSONL_TEXT_UNITS,
  PUNCTUATION_SAMPLE_TYPES
} from "./language-punctuation-jsonl.js";
export type {
  PunctuationSampleType,
  PunctuationDirection,
  LanguagePunctuationJsonlSample,
  LanguagePunctuationJsonlInput,
  LanguagePunctuationJsonlResult,
  LanguagePunctuationCollectionGroup,
  LanguagePunctuationCollectionResult
} from "./language-punctuation-jsonl.js";


export {
  isUnicodeDecimalDigitCodePoint,
  isUnicodeDecimalDigitSequence,
  UNICODE_DECIMAL_DIGIT_UNICODE_VERSION
} from "./unicode-decimal-digit.js";


export {
  UNICODE_SCRIPT_PROPERTY_DATA_VERSION,
  isUnicodeLetterCodePoint,
  getUnicodeScriptForCodePoint
} from "./unicode-script-properties.js";


export {
 UNICODE_TEXT_PROPERTIES_VERSION,isUnicodeBidiControlCodePoint,isUnicodeMarkCodePoint,isUnicodeNumberCodePoint,
 isUnicodePunctuationCodePoint,isUnicodeSymbolCodePoint,isUnicodeCurrencySymbolCodePoint,
 isUnicodeClosingPunctuationCodePoint,isUnicodeWhiteSpaceCodePoint,isUnicodeLetterMarkCodePoint,
 isUnicodeLetterMarkNumberCodePoint,isUnicodeLetterMarkSequence,isUnicodeLetterMarkCluster,
 isUnicodeWhiteSpaceSequence,isUnicodePunctuationSequence,isUnicodeSymbolSequence,
 isUnicodeCurrencySymbolSequence,containsUnicodeMark,stripUnicodeMarks
} from "./unicode-text-properties.js";

export {
  analyzeLanguageSemanticContext,
  loadApprovedLanguageSemanticContextFromPackage,
  combineApprovedLanguageSemanticContextEntries,
  LANGUAGE_SEMANTIC_CONTEXT_SCHEMA_VERSION,
  LANGUAGE_SEMANTIC_CONTEXT_ENGINE_VERSION,
  MAX_LANGUAGE_SEMANTIC_CONTEXT_ENTRIES,
  MAX_LANGUAGE_SEMANTIC_CONTEXT_TEXT_UNITS,
  MAX_LANGUAGE_SEMANTIC_CONTEXT_RESOURCE_BYTES,
  MAX_LANGUAGE_SEMANTIC_CONTEXT_PACKAGE_BYTES,
  MAX_LANGUAGE_SEMANTIC_CONTEXT_CUES_PER_ENTRY
} from "./language-semantic-context.js";
export type {
  LanguageSemanticContextEntry,
  LanguageSemanticContextCueEvidence,
  LanguageSemanticContextCandidate,
  LanguageSemanticContextOccurrence,
  LanguageSemanticContextSuccess,
  LanguageSemanticContextUnavailable,
  LanguageSemanticContextFailure,
  LanguageSemanticContextResult,
  LanguageSemanticContextPackageAssetInput,
  LanguageSemanticContextPackageLoaded,
  LanguageSemanticContextPackageBlocked,
  LanguageSemanticContextPackageLoadResult
} from "./language-semantic-context.js";

export {
  analyzeLanguageSemanticRelations,
  loadApprovedLanguageSemanticRelationsFromPackage,
  combineApprovedLanguageSemanticRelationEntries,
  LANGUAGE_SEMANTIC_RELATIONS_ENTRY_SCHEMA_VERSION,
  LANGUAGE_SEMANTIC_RELATIONS_SCHEMA_VERSION,
  LANGUAGE_SEMANTIC_RELATIONS_ENGINE_VERSION,
  MAX_LANGUAGE_SEMANTIC_RELATIONS_ENTRIES,
  MAX_LANGUAGE_SEMANTIC_RELATIONS_RESOURCE_BYTES,
  MAX_LANGUAGE_SEMANTIC_RELATIONS_PACKAGE_BYTES,
  MAX_LANGUAGE_SEMANTIC_RELATIONS_ARGUMENT_MAPPINGS
} from "./language-semantic-relations.js";
export type {
  LanguageSemanticRoleMapping,
  LanguageSemanticRelationEntry,
  LanguageSemanticRelationPackageAssetInput,
  LanguageSemanticRelationPackageLoaded,
  LanguageSemanticRelationPackageBlocked,
  LanguageSemanticRelationPackageLoadResult,
  LanguageSemanticRelationEvidenceStatus,
  LanguageSemanticRelationArgumentEvidence,
  LanguageSemanticRelationEvidence,
  LanguageSemanticRelationFrameCandidate,
  LanguageSemanticRelationsSuccess,
  LanguageSemanticRelationsUnavailable,
  LanguageSemanticRelationsFailure,
  LanguageSemanticRelationsResult
} from "./language-semantic-relations.js";

export {
  analyzeLanguagePragmatics,
  loadApprovedLanguagePragmaticsFromPackage,
  combineApprovedLanguagePragmaticsEntries,
  LANGUAGE_PRAGMATICS_SCHEMA_VERSION,
  LANGUAGE_PRAGMATICS_ENGINE_VERSION,
  MAX_LANGUAGE_PRAGMATICS_ENTRIES,
  MAX_LANGUAGE_PRAGMATICS_TEXT_UNITS,
  MAX_LANGUAGE_PRAGMATICS_RESOURCE_BYTES,
  MAX_LANGUAGE_PRAGMATICS_PACKAGE_BYTES,
  MAX_LANGUAGE_PRAGMATICS_CUES_PER_ENTRY
} from "./language-pragmatics.js";
export type {
  LanguagePragmaticPatternType,
  LanguagePragmaticPatternEntry,
  LanguagePragmaticsCueEvidence,
  LanguagePragmaticsCandidate,
  LanguagePragmaticsOccurrence,
  LanguagePragmaticsSuccess,
  LanguagePragmaticsUnavailable,
  LanguagePragmaticsFailure,
  LanguagePragmaticsResult,
  LanguagePragmaticsPackageAssetInput,
  LanguagePragmaticsPackageLoaded,
  LanguagePragmaticsPackageBlocked,
  LanguagePragmaticsPackageLoadResult
} from "./language-pragmatics.js";

export {
  loadApprovedLanguageGoldEvaluationPackage,
  evaluateLanguageGoldCases,
  LANGUAGE_INDEPENDENT_VALIDATION_SCHEMA_VERSION,
  LANGUAGE_INDEPENDENT_VALIDATION_ENGINE_VERSION,
  MAX_LANGUAGE_GOLD_CASES,
  MAX_LANGUAGE_GOLD_CASE_TEXT_UNITS,
  MAX_LANGUAGE_GOLD_RESOURCE_BYTES,
  MAX_LANGUAGE_GOLD_PACKAGE_BYTES,
  DEFAULT_MINIMUM_GOLD_CASES_PER_DIMENSION,
  DEFAULT_MINIMUM_GOLD_ACCURACY
} from "./language-independent-validation.js";
export type {
  LanguageGoldDimension,
  LanguageGoldJsonValue,
  LanguageGoldCase,
  LanguageGoldPackageAssetInput,
  LanguageGoldPackageLoaded,
  LanguageGoldPackageBlocked,
  LanguageGoldPackageLoadResult,
  LanguageGoldObservation,
  LanguageIndependentValidationSuccess,
  LanguageIndependentValidationFailure,
  LanguageIndependentValidationResult
} from "./language-independent-validation.js";


export {
  reconcileLanguageInterpretationEvidence,
  LANGUAGE_INTERPRETATION_RECONCILIATION_SCHEMA_VERSION,
  LANGUAGE_INTERPRETATION_RECONCILIATION_ENGINE_VERSION
} from "./language-interpretation-reconciliation.js";
export type {
  LanguageInterpretationReconciliationInput,
  LanguageInterpretationFindingCode,
  LanguageInterpretationFinding,
  LanguageInterpretationEvidenceReference,
  LanguageInterpretationSenseDecision,
  LanguageInterpretationSemanticRoleDecision,
  LanguageInterpretationPragmaticDecision,
  LanguageInterpretationReconciliationSuccess,
  LanguageInterpretationReconciliationFailure,
  LanguageInterpretationReconciliationResult
} from "./language-interpretation-reconciliation.js";


export {
  Runtime30NeuralEngine,
  evaluateRuntime30NeuralModel,
  evaluateRuntime30NeuralVocabularyCoverage,
  trainRuntime30NeuralModel,
  predictRuntime30NextCodePoint,
  serializeRuntime30NeuralCheckpoint,
  parseRuntime30NeuralCheckpoint,
  RUNTIME30_NEURAL_SCHEMA,
  RUNTIME30_NEURAL_VERSION,
} from "./runtime30-neural-engine.js";
export type {
  Runtime30TrainingDocument,
  Runtime30NeuralTrainingOptions,
  Runtime30NeuralCheckpoint,
  Runtime30NeuralPrediction,
  Runtime30NeuralEngineOptions,
  Runtime30NeuralEvaluationDocument,
  Runtime30NeuralEvaluationReport,
  Runtime30NeuralVocabularyCoverageReport,
} from "./runtime30-neural-engine.js";

export {
  analyzeWithRuntime30Engines,
  createRuntime30EngineRequest,
  RUNTIME30_MAX_ANALYSIS_TEXT_UNITS,
  RUNTIME30_MAX_CONTEXT_TEXT_UNITS,
} from "./runtime30-multi-engine-orchestrator.js";
export type {
  Runtime30EngineFailure,
  Runtime30MultiEngineOptions,
  Runtime30MultiEngineResult,
} from "./runtime30-multi-engine-orchestrator.js";

export {
  Runtime30CharacterNgramStatisticalEngine,
} from "./runtime30-statistical-engine.js";
export type {
  Runtime30StatisticalProfileEngineOptions,
} from "./runtime30-statistical-engine.js";

export {
  Runtime30LanguageDocumentSpecialistEngine,
} from "./runtime30-language-specialist-engine.js";
export type {
  Runtime30LanguageSpecialistEngineOptions,
} from "./runtime30-language-specialist-engine.js";

export {
  createRuntime30EngineBundle,
} from "./runtime30-engine-bundle.js";
export type {
  Runtime30EngineBundleOptions,
} from "./runtime30-engine-bundle.js";

export {
  RUNTIME30_AI_EVALUATION_SCHEMA,
  RUNTIME30_AI_EVALUATION_DIMENSIONS,
  RUNTIME30_AI_EVALUATION_SCENARIOS,
  createRuntime30AIEvaluationReport,
} from "./runtime30-ai-evaluation-ledger.js";
export type {
  Runtime30AIEvaluationDimension,
  Runtime30AIEvaluationScenario,
  Runtime30AIEvaluationOutcome,
  Runtime30AIImplementationStatus,
  Runtime30AIRuntimeStatus,
  Runtime30AITechnicalCIStatus,
  Runtime30AIEvaluationStatus,
  Runtime30AIEvaluationSourceClass,
  Runtime30AIEvaluationCase,
  Runtime30AIEvaluationUnit,
  Runtime30AIEvaluationReport,
} from "./runtime30-ai-evaluation-ledger.js";

// RUNTIME-30: public export for the per-language AI evaluation evidence ledger.


export {
  RUNTIME30_SPECIALIST_CORPUS_SCHEMA,
  RUNTIME30_SPECIALIST_TRAINING_LAYERS,
  trainRuntime30SpecialistCorpusProfiles
} from "./runtime30-specialist-corpus-training.js";
export type {
  Runtime30SpecialistTrainingLayer,
  Runtime30SpecialistTrainingDocument,
  Runtime30SpecialistFeature,
  Runtime30SpecialistLayerTrainingSummary,
  Runtime30SpecialistLanguageTrainingSummary,
  Runtime30SpecialistCorpusTrainingResult
} from "./runtime30-specialist-corpus-training.js";
export * from "./runtime30-neural-generation.js";
