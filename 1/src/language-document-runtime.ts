/**
 * RUNTIME-30 public processing entry point.
 *
 * Composes the verified document reader, structural/canonical model, Unicode
 * script profile and locale-scoped segmentation. Language is declared by the
 * caller; this operation does not guess a language or silently translate it.
 */
import type { LanguageLexiconJsonlEntry } from "./language-lexicon-jsonl.js";
import {
  analyzeLanguageMorphology,
  MAX_LANGUAGE_MORPHOLOGY_ENTRIES,
  type LanguageMorphologyEntry,
  type LanguageMorphologyResult
} from "./language-morphology.js";
import {
  isVerifiedLanguageMorphologyParadigmRuleCollection,
  MAX_LANGUAGE_MORPHOLOGY_PARADIGM_RULES,
  type LanguageMorphologyParadigmRule
} from "./language-morphology-paradigms.js";
import { analyzeLanguageSyntax, MAX_LANGUAGE_SYNTAX_ENTRIES, type LanguageSyntaxEntry, type LanguageSyntaxResult, type LanguageSyntaxSentenceResult } from "./language-syntax.js";
import { reconcileLanguageMorphosyntax, type LanguageMorphosyntaxRelationsResult } from "./language-morphosyntax-relations.js";
import {
  reconcileLanguageInterpretationEvidence,
  type LanguageInterpretationReconciliationResult
} from "./language-interpretation-reconciliation.js";
import {
  analyzeLanguageSemanticContext,
  MAX_LANGUAGE_SEMANTIC_CONTEXT_ENTRIES,
  MAX_LANGUAGE_SEMANTIC_CONTEXT_WINDOW_UNITS,
  type LanguageSemanticContextEntry,
  type LanguageSemanticContextResult
} from "./language-semantic-context.js";
import {
  analyzeLanguageSemanticRelations,
  MAX_LANGUAGE_SEMANTIC_RELATIONS_ENTRIES,
  type LanguageSemanticRelationEntry,
  type LanguageSemanticRelationsResult
} from "./language-semantic-relations.js";
import {
  analyzeLanguagePragmatics,
  MAX_LANGUAGE_PRAGMATICS_ENTRIES,
  MAX_LANGUAGE_PRAGMATICS_CONTEXT_WINDOW_UNITS,
  type LanguagePragmaticPatternEntry,
  type LanguagePragmaticsResult
} from "./language-pragmatics.js";
import {
  createCharacterNgramProfileJsonScorer,
  type CharacterNgramProfileEvidenceOutcome,
  type CharacterNgramProfileScorerSession
} from "./character-ngram-profile-evidence.js";
import { readTextDocument } from "./text-document-reader.js";
import { segmentTextDocument } from "./structural-segmenter.js";
import { buildCanonicalTextDocumentModel, type CanonicalTextDocumentModel } from "./canonical-document-model.js";
import { profileUnicodeScriptAndDirection, type UnicodeScriptProfileResult } from "./unicode-script-profile.js";
import { resolveLanguageRuntimeProfile, type LanguageRuntimeProfileResolution } from "./language-runtime-profile.js";
import { LANGUAGE_CATALOG, resolveLanguageTag } from "./language-catalog.js";
import { analyzeLanguagePunctuation, type LanguagePunctuationAnalysisResult } from "./language-punctuation-policy.js";
import { collectLanguageEvidenceCandidatesWithScriptProfile, type LanguageEvidenceResult } from "./language-evidence-candidates.js";
import { selectProvisionalLanguageCandidate, type LanguageCandidateSelectionResult } from "./language-candidate-selection.js";
import {
  segmentCanonicalDocumentLanguage,
  type CanonicalDocumentLanguageSegmentationOutcome,
  type CanonicalDocumentLanguageSegmentationResult,
  type CanonicalDocumentLanguageSegmentationLimits,
  MAX_CANONICAL_APPROVED_LEXICON_ENTRIES
} from "./canonical-document-language-segmentation.js";

export const LANGUAGE_DOCUMENT_RUNTIME_SCHEMA_VERSION = "1.14.0" as const;
export const LANGUAGE_DOCUMENT_RUNTIME_ENGINE_VERSION = "0.6.41" as const;
export const DEFAULT_LANGUAGE_DOCUMENT_RUNTIME_TEXT_UNITS = 8 * 1024 * 1024;
export const MAX_LANGUAGE_DOCUMENT_RUNTIME_TEXT_UNITS = 16 * 1024 * 1024;
export const DEFAULT_LANGUAGE_DOCUMENT_RUNTIME_SEGMENTS = 100_000;
export const MAX_LANGUAGE_DOCUMENT_RUNTIME_SEGMENTS = 500_000;
export const DEFAULT_LANGUAGE_DOCUMENT_RUNTIME_BLOCKS = 25_000;
export const MAX_LANGUAGE_DOCUMENT_RUNTIME_BLOCKS = 100_000;
export const DEFAULT_LANGUAGE_DOCUMENT_RUNTIME_BLOCK_TEXT_UNITS = 256 * 1024;
export const MAX_LANGUAGE_DOCUMENT_RUNTIME_BLOCK_TEXT_UNITS = 1024 * 1024;
export const MAX_LANGUAGE_DOCUMENT_RUNTIME_NGRAM_EVIDENCE_BLOCKS = 128;
export const LANGUAGE_DOCUMENT_RUNTIME_NGRAM_WINDOWS_PER_ORDER = 2048;

export interface LanguageDocumentRuntimeLimits {
  readonly maxBytes?: number;
  readonly maxTextUnits?: number;
  readonly maxSegments?: number;
  readonly maxBlocks?: number;
  readonly maxTextUnitsPerBlock?: number;
}
export interface LanguageDocumentRuntimeInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly fileName: string;
  readonly bytes: Uint8Array;
  readonly encoding?: "utf-8" | "utf-16le" | "utf-16be" | "utf-32le" | "utf-32be" | "windows-1252";
  readonly languageTag: string;
  /** Optional explicit locale overrides, indexed by terminal text block in reading order (zero-based). */
  readonly blockLanguageOverrides?: readonly LanguageDocumentRuntimeBlockLanguageOverride[];
  readonly limits?: LanguageDocumentRuntimeLimits;
  readonly approvedLexiconEntries?: readonly LanguageLexiconJsonlEntry[];
  /** Optional double-reviewed inflected-form analyses for exact BCP 47 variants. */
  readonly approvedMorphologyEntries?: readonly LanguageMorphologyEntry[];
  /** Optional project-owned, double-reviewed prefix/suffix paradigms for exact BCP 47 variants. */
  readonly approvedMorphologyParadigmRules?: readonly LanguageMorphologyParadigmRule[];
  /** Optional dependency templates loaded from a verified syntax package. */
  readonly approvedSyntaxEntries?: readonly LanguageSyntaxEntry[];
  /** Optional entries from one or more verified project-owned semantic-context packages. */
  readonly approvedSemanticContextEntries?: readonly LanguageSemanticContextEntry[];
  /** Optional entries from verified project-owned semantic frame packages. */
  readonly approvedSemanticRelationEntries?: readonly LanguageSemanticRelationEntry[];
  /** Optional idiom, speech-act and pragmatic patterns from verified first-party resources. */
  readonly approvedPragmaticsEntries?: readonly LanguagePragmaticPatternEntry[];
  /** Optional exact private profile JSON plus SHA-256 from the training receipt. */
  readonly characterNgramProfileJson?: string;
  readonly characterNgramProfileSha256?: string;
}
export interface LanguageDocumentRuntimeBlockLanguageOverride {
  readonly blockIndex: number;
  readonly languageTag: string;
}
export type LanguageDocumentRuntimeGranularity = "grapheme" | "word" | "sentence";
export type LanguageDocumentRuntimeScriptCompatibility = "compatible" | "mixed-or-unexpected-script" | "insufficient-evidence" | "unavailable";

export interface LanguageDocumentRuntimeBlockScriptProfile {
  readonly nodeId: string;
  readonly kind: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly expectedScripts: readonly string[];
  readonly observedScripts: readonly string[];
  readonly unexpectedScripts: readonly string[];
  readonly compatibility: LanguageDocumentRuntimeScriptCompatibility;
  readonly profile: UnicodeScriptProfileResult;
}

export interface LanguageDocumentRuntimeCapabilities {
  readonly sourceReading: "implemented";
  readonly structuralDocumentModel: "implemented";
  readonly byteUtf16OffsetMap: "implemented";
  readonly writingSystemProfile: "project-owned-unicode-18.0.0-letter-and-script-ranges";
  readonly punctuationRules: "implemented-candidate-rules";
  readonly pairedDelimiterAudit: "implemented-policy-declared-pairs";
  readonly bidiControlAudit: "implemented-structural-only";
  readonly graphemeSegmentation: "project-owned-uax29-unicode-18.0.0";
  readonly wordSegmentation: "project-owned-whitespace-or-reviewed-lexicon-with-explicit-partial-for-zh-ja-th-vi";
  readonly sentenceSegmentation: "project-owned-punctuation-candidate-boundaries";
  readonly languageCandidateEvidence: "implemented-per-block-evidence-and-provisional-selection-not-calibrated";
  readonly characterNgramProfileEvidence: "optional-private-orthographic-log-likelihood-not-calibrated";
  readonly automaticLanguageDetection: "not-implemented";
  readonly morphology: "optional-reviewed-exact-form-lookup-with-unicode-case-fold-and-variant-scoped-prefix-suffix-and-circumfix-paradigm-generation";
  readonly syntax: "optional-reviewed-exact-sentence-and-reviewed-morphology-anchored-lemma-upos-sequence";
  readonly grammaticalRelations: "exact-reviewed-dependencies-and-connectors-aligned-to-clause-spans-with-complete-explicit-ud-feats-preservation-and-selected-agreement-diagnostics";
  readonly contextualMeaning: "optional-reviewed-context-cue-sense-scoring-with-adjacent-sentence-window-and-explicit-abstention";
  readonly semanticRelations: "optional-reviewed-semantic-frame-mapping-to-explicit-dependencies-with-conservative-evidence";
  readonly idiomaticAndPragmaticInterpretation: "optional-reviewed-expression-match-with-adjacent-sentence-context-and-abstention";
  readonly interpretationReconciliation: "same-sentence-six-layer-evidence-ledger-with-exact-source-spans-recomputed-contextual-pragmatic-decisions-and-semantic-role-morphology-provenance";
  readonly transliteration: "not-implemented";
  readonly visualBidiReordering: "not-implemented";
  readonly languageSpecificWordRules: "not-implemented";
  readonly languageSpecificSentenceAndAbbreviationRules: "not-implemented";
  readonly mixedLanguageBlocks: "explicit-per-block-locale-overrides";
}

export interface LanguageDocumentRuntimeBlockLanguageEvidence {
  readonly nodeId: string;
  readonly kind: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  /** Candidate clues only: language remains undetermined and is never assigned here. */
  readonly evidence: LanguageEvidenceResult;
  /** Review hint or explicit abstention; this never assigns the document/block language. */
  readonly selection: LanguageCandidateSelectionResult;
}

export interface LanguageDocumentRuntimeBlockCharacterNgramEvidence {
  readonly nodeId: string;
  readonly kind: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly evidence: CharacterNgramProfileEvidenceOutcome;
}

export interface LanguageDocumentRuntimeBlockPunctuationProfile {
  readonly nodeId: string;
  readonly kind: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly analysis: LanguagePunctuationAnalysisResult;
}

export interface LanguageDocumentRuntimeBlockMorphologyProfile {
  readonly nodeId: string;
  readonly kind: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly analysis: LanguageMorphologyResult;
}

export interface LanguageDocumentRuntimeBlockSyntaxProfile {
  readonly nodeId: string;
  readonly kind: string;
  readonly sentenceIndex: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly analysis: LanguageSyntaxResult;
}

export interface LanguageDocumentRuntimeBlockGrammaticalRelationProfile {
  readonly nodeId: string;
  readonly kind: string;
  readonly sentenceIndex: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly analysis: LanguageMorphosyntaxRelationsResult;
}

export interface LanguageDocumentRuntimeBlockSemanticContextProfile {
  readonly nodeId: string;
  readonly kind: string;
  readonly sentenceIndex: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly analysis: LanguageSemanticContextResult;
}

export interface LanguageDocumentRuntimeBlockSemanticRelationProfile {
  readonly nodeId: string;
  readonly kind: string;
  readonly sentenceIndex: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly analysis: LanguageSemanticRelationsResult;
}

export interface LanguageDocumentRuntimeBlockPragmaticsProfile {
  readonly nodeId: string;
  readonly kind: string;
  readonly sentenceIndex: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly analysis: LanguagePragmaticsResult;
}

export interface LanguageDocumentRuntimeBlockInterpretationProfile {
  readonly nodeId: string;
  readonly kind: string;
  readonly sentenceIndex: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly analysis: LanguageInterpretationReconciliationResult;
}

export interface LanguageDocumentRuntimeBlockLanguageDeclaration {
  readonly blockIndex: number;
  readonly nodeId: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly requestedTag: string;
  readonly canonicalTag: string;
  readonly baseLanguage: string;
  readonly isVariant: boolean;
}

export interface LanguageDocumentRuntimeComplete {
  readonly schemaVersion: typeof LANGUAGE_DOCUMENT_RUNTIME_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_DOCUMENT_RUNTIME_ENGINE_VERSION;
  readonly operation: "process-language-document";
  readonly status: "complete" | "partial";
  readonly source: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
    readonly fileName: string;
    readonly sourceFormat: "txt" | "md";
    readonly encoding: string;
    readonly bom: string;
    readonly byteLength: number;
    readonly textLengthUtf16: number;
    readonly reconstructionExact: boolean;
  };
  readonly language: {
    readonly requestedTag: string;
    readonly canonicalTag: string;
    readonly baseLanguage: string;
    readonly isVariant: boolean;
    readonly runtimeProfile: {
      readonly profileId: string;
      readonly schemaVersion: string;
      readonly policyInheritance: "base-language-exact" | "inherited-from-base-language";
    };
    readonly declaration: "caller-explicit";
    readonly detection: "not-performed";
    readonly scope: "single-locale" | "multiple-locales";
    readonly blockLanguages: readonly LanguageDocumentRuntimeBlockLanguageDeclaration[];
  };
  readonly document: CanonicalTextDocumentModel;
  readonly languageEvidenceProfiles: readonly LanguageDocumentRuntimeBlockLanguageEvidence[];
  readonly scriptProfiles: readonly LanguageDocumentRuntimeBlockScriptProfile[];
  readonly punctuationProfiles: readonly LanguageDocumentRuntimeBlockPunctuationProfile[];
  readonly characterNgramEvidenceProfiles: readonly LanguageDocumentRuntimeBlockCharacterNgramEvidence[];
  readonly morphologyProfiles: readonly LanguageDocumentRuntimeBlockMorphologyProfile[];
  readonly syntaxProfiles: readonly LanguageDocumentRuntimeBlockSyntaxProfile[];
  readonly grammaticalRelationProfiles: readonly LanguageDocumentRuntimeBlockGrammaticalRelationProfile[];
  readonly semanticContextProfiles: readonly LanguageDocumentRuntimeBlockSemanticContextProfile[];
  readonly semanticRelationProfiles: readonly LanguageDocumentRuntimeBlockSemanticRelationProfile[];
  readonly pragmaticsProfiles: readonly LanguageDocumentRuntimeBlockPragmaticsProfile[];
  readonly interpretationProfiles: readonly LanguageDocumentRuntimeBlockInterpretationProfile[];
  readonly segmentation: {
    readonly grapheme: CanonicalDocumentLanguageSegmentationResult;
    readonly word: CanonicalDocumentLanguageSegmentationResult;
    readonly sentence: CanonicalDocumentLanguageSegmentationResult;
  };
  readonly capabilities: LanguageDocumentRuntimeCapabilities;
  readonly warnings: readonly string[];
  readonly limitations: readonly string[];
}

export interface LanguageDocumentRuntimeFailure {
  readonly schemaVersion: typeof LANGUAGE_DOCUMENT_RUNTIME_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_DOCUMENT_RUNTIME_ENGINE_VERSION;
  readonly operation: "process-language-document";
  readonly status: "rejected" | "unavailable";
  readonly source: null;
  readonly languageTag: string;
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly stage: "input" | "language" | "reader" | "structure" | "canonical-model" | "script-profile" | "segmentation" | "morphology" | "syntax" | "morphosyntax" | "semantic-context" | "semantic-relations" | "pragmatics" | "interpretation" | "internal";
    readonly granularity?: LanguageDocumentRuntimeGranularity;
  };
}
export type LanguageDocumentRuntimeResult = LanguageDocumentRuntimeComplete | LanguageDocumentRuntimeFailure;

interface ParsedRuntimeInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly fileName: string;
  readonly bytes: Uint8Array;
  readonly encoding?: LanguageDocumentRuntimeInput["encoding"];
  readonly languageTag: string;
  readonly blockLanguageOverrides?: readonly LanguageDocumentRuntimeBlockLanguageOverride[];
  readonly approvedLexiconEntries?: readonly LanguageLexiconJsonlEntry[];
  readonly approvedMorphologyEntries?: readonly LanguageMorphologyEntry[];
  readonly approvedMorphologyParadigmRules?: readonly LanguageMorphologyParadigmRule[];
  readonly approvedSyntaxEntries?: readonly LanguageSyntaxEntry[];
  readonly approvedSemanticContextEntries?: readonly LanguageSemanticContextEntry[];
  readonly approvedSemanticRelationEntries?: readonly LanguageSemanticRelationEntry[];
  readonly approvedPragmaticsEntries?: readonly LanguagePragmaticPatternEntry[];
  readonly characterNgramProfileScorer?: CharacterNgramProfileScorerSession;
  readonly limits: {
    readonly maxBytes: number;
    readonly maxTextUnits: number;
    readonly maxSegments: number;
    readonly maxBlocks: number;
    readonly maxTextUnitsPerBlock: number;
  };
}

const CAPABILITIES: LanguageDocumentRuntimeCapabilities = Object.freeze({
  sourceReading: "implemented",
  structuralDocumentModel: "implemented",
  byteUtf16OffsetMap: "implemented",
  writingSystemProfile: "project-owned-unicode-18.0.0-letter-and-script-ranges",
  punctuationRules: "implemented-candidate-rules",
  pairedDelimiterAudit: "implemented-policy-declared-pairs",
  bidiControlAudit: "implemented-structural-only",
  graphemeSegmentation: "project-owned-uax29-unicode-18.0.0",
  wordSegmentation: "project-owned-whitespace-or-reviewed-lexicon-with-explicit-partial-for-zh-ja-th-vi",
  sentenceSegmentation: "project-owned-punctuation-candidate-boundaries",
  languageCandidateEvidence: "implemented-per-block-evidence-and-provisional-selection-not-calibrated",
  characterNgramProfileEvidence: "optional-private-orthographic-log-likelihood-not-calibrated",
  automaticLanguageDetection: "not-implemented",
  morphology: "optional-reviewed-exact-form-lookup-with-unicode-case-fold-and-variant-scoped-prefix-suffix-and-circumfix-paradigm-generation",
  syntax: "optional-reviewed-exact-sentence-and-reviewed-morphology-anchored-lemma-upos-sequence",
  grammaticalRelations: "exact-reviewed-dependencies-and-connectors-aligned-to-clause-spans-with-complete-explicit-ud-feats-preservation-and-selected-agreement-diagnostics",
  contextualMeaning: "optional-reviewed-context-cue-sense-scoring-with-adjacent-sentence-window-and-explicit-abstention",
  semanticRelations: "optional-reviewed-semantic-frame-mapping-to-explicit-dependencies-with-conservative-evidence",
  idiomaticAndPragmaticInterpretation: "optional-reviewed-expression-match-with-adjacent-sentence-context-and-abstention",
  interpretationReconciliation: "same-sentence-six-layer-evidence-ledger-with-exact-source-spans-recomputed-contextual-pragmatic-decisions-and-semantic-role-morphology-provenance",
  transliteration: "not-implemented",
  visualBidiReordering: "not-implemented",
  languageSpecificWordRules: "not-implemented",
  languageSpecificSentenceAndAbbreviationRules: "not-implemented",
  mixedLanguageBlocks: "explicit-per-block-locale-overrides"
});

const LIMITATIONS = Object.freeze([
  "El runtime recopila indicios léxicos y de escritura por bloque, pero no asigna ni detecta automáticamente el idioma; los candidatos siguen en und y requieren revisión/calibración.",
  "El idioma/variante se declara explícitamente por documento y, cuando hace falta, por bloque terminal; este runtime no los detecta ni los reasigna desde el texto.",
  "Los grafemas usan UAX #29 propio con tablas Unicode 18.0.0; un léxico propio con revisión nativa puede usarse opcionalmente en cualquiera de las 30 lenguas, con idioma y variante exactos.",
  "En chino, japonés y tailandés la coincidencia máxima resuelve texto sin espacios; en vietnamita el léxico puede unir términos multisilábicos con espacios internos. En las demás lenguas solo se clasifican tokens ortográficos completos, no fragmentos de palabras.",
  "La capa morfológica opcional busca formas flexionadas exactas en recursos con doble revisión, derechos verificados y variante exacta. Devuelve lema, UPOS y FEATS; no genera paradigmas ni infiere formas ausentes. En zh/ja/th/vi puede usar las formas aprobadas como diccionario de segmentación conservador.",
  "El perfil de escritura usa tablas propias Unicode 18.0.0 para General_Category Letter y las 13 escrituras seleccionadas; las letras de otras escrituras se conservan como no clasificadas y nunca asignan un idioma.",
  "La auditoría de pares de puntuación solo evalúa pares direccionales declarados por la política; no resuelve comillas simétricas ni sustituye UAX #9.",
  "La auditoría bidi es estructural y no implementa UAX #9 ni reordena visualmente el texto.",
  "El perfil opcional de n-gramas solo aporta log-verosimilitudes ortográficas privadas por bloque; exige JSON canónico y SHA-256 válidos, nunca asigna idioma ni reemplaza validación gold independiente.",
  "La sintaxis opcional usa plantillas exactas y, solo cuando un recurso revisado declara same-lemma-upos-sequence, puede reutilizar dependencias en otra flexión de la misma secuencia de lemas/UPOS con evidencia morfológica alineada. Conserva las lecturas morfológicas múltiples y marca sus compatibilidades con el patrón, dejando la oración ambigua; no las colapsa en una selección automática. No acepta lemas nuevos ni reordenamiento y no sustituye un parser productivo. No se ejecutan análisis literario, traducción ni transliteración.",
  "La reconciliación morfosintáctica preserva también las relaciones entre cláusulas, conectores y spans absolutos explícitamente anotados en el paquete sintáctico verificado; no infiere causalidad ni relaciones ausentes del recurso.",
  "La comprobación de cláusulas y conectores conserva procedencia, referencias de revisión y hash del recurso. Los spans se vuelven a validar contra la oración fuente y no se transforman en hechos semánticos inferidos.",
  "La nueva reconciliación gramatical cruza únicamente los UPOS de las formas morfológicas aprobadas con los tokens y arcos de dependencias de la oración exacta; no infiere roles semánticos ni desambigua por contexto.",
  "La capa contextual puntúa sentidos alternativos solo con pistas literales de recursos propios aprobados; no equivale a comprensión semántica abierta, extracción de roles semánticos, idiomatismos ni pragmática.",
  "interpretationProfiles consolida seis flujos solo cuando pertenecen al mismo locale, bloque y oración; vuelve a comprobar arcos exactos, registra ambigüedad/abstención/conflictos y permanece parcial cuando falta evidencia. No es un parser general ni una validación humana gold."
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const validId = (value: unknown, maxUnits = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= maxUnits;
const onlyKeys = (value: Record<string, unknown>, allowed: readonly string[]): boolean =>
  Object.keys(value).every((key) => allowed.includes(key));

function failure(
  status: "rejected" | "unavailable",
  code: string,
  message: string,
  stage: LanguageDocumentRuntimeFailure["error"]["stage"],
  languageTag = "und",
  granularity?: LanguageDocumentRuntimeGranularity
): LanguageDocumentRuntimeFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_DOCUMENT_RUNTIME_SCHEMA_VERSION,
    engineVersion: LANGUAGE_DOCUMENT_RUNTIME_ENGINE_VERSION,
    operation: "process-language-document",
    status,
    source: null,
    languageTag,
    error: Object.freeze({
      code,
      message,
      stage,
      ...(granularity === undefined ? {} : { granularity })
    })
  });
}

function parseInput(value: unknown): ParsedRuntimeInput | LanguageDocumentRuntimeFailure {
  if (!isRecord(value) || !onlyKeys(value, [
    "projectId", "documentId", "revision", "fileName", "bytes", "encoding", "languageTag", "blockLanguageOverrides", "limits", "approvedLexiconEntries", "approvedMorphologyEntries", "approvedMorphologyParadigmRules", "approvedSyntaxEntries", "approvedSemanticContextEntries", "approvedSemanticRelationEntries", "approvedPragmaticsEntries", "characterNgramProfileJson", "characterNgramProfileSha256"
  ])) {
    return failure("rejected", "invalid-input", "La solicitud contiene campos no admitidos o no es un objeto.", "input");
  }
  const { projectId, documentId, revision, fileName, bytes, languageTag } = value;
  if (!validId(projectId) || !validId(documentId) || !safeInteger(revision) || revision < 0 ||
      !validId(fileName) || fileName.length > 512 || !(bytes instanceof Uint8Array) ||
      !validId(languageTag, 128)) {
    return failure("rejected", "invalid-source-or-language", "Se requieren identidad, archivo, bytes y locale explícito válidos.", "input",
      typeof languageTag === "string" ? languageTag : "und");
  }
  if (value.blockLanguageOverrides !== undefined) {
    if (!Array.isArray(value.blockLanguageOverrides) || value.blockLanguageOverrides.length > MAX_LANGUAGE_DOCUMENT_RUNTIME_BLOCKS) {
      return failure("rejected", "invalid-block-language-overrides",
        "blockLanguageOverrides debe ser una lista dentro del máximo de bloques.", "input", languageTag);
    }
    const seenBlockIndexes = new Set<number>();
    for (const raw of value.blockLanguageOverrides as unknown[]) {
      if (!isRecord(raw) || !onlyKeys(raw, ["blockIndex", "languageTag"]) ||
          !safeInteger(raw.blockIndex) || raw.blockIndex < 0 || raw.blockIndex >= MAX_LANGUAGE_DOCUMENT_RUNTIME_BLOCKS ||
          !validId(raw.languageTag, 128)) {
        return failure("rejected", "invalid-block-language-override",
          "Cada override requiere blockIndex entero no negativo y languageTag explícito.", "input", languageTag);
      }
      if (seenBlockIndexes.has(raw.blockIndex)) {
        return failure("rejected", "duplicate-block-language-override",
          "Un bloque no puede recibir más de un locale explícito.", "input", languageTag);
      }
      seenBlockIndexes.add(raw.blockIndex);
    }
  }
  if (value.approvedLexiconEntries !== undefined &&
      (!Array.isArray(value.approvedLexiconEntries) || value.approvedLexiconEntries.length === 0 ||
       value.approvedLexiconEntries.length > MAX_CANONICAL_APPROVED_LEXICON_ENTRIES)) {
    return failure("rejected", "invalid-approved-lexicon",
      "El léxico debe ser una lista no vacía dentro del máximo de entradas.", "input", languageTag);
  }
  if (value.approvedMorphologyEntries !== undefined &&
      (!Array.isArray(value.approvedMorphologyEntries) || value.approvedMorphologyEntries.length === 0 ||
       value.approvedMorphologyEntries.length > MAX_LANGUAGE_MORPHOLOGY_ENTRIES)) {
    return failure("rejected", "invalid-approved-morphology",
      "El recurso morfológico debe ser una lista no vacía dentro del máximo de entradas.", "input", languageTag);
  }
  if (value.approvedMorphologyParadigmRules !== undefined &&
      (!Array.isArray(value.approvedMorphologyParadigmRules) ||
       value.approvedMorphologyParadigmRules.length === 0 ||
       value.approvedMorphologyParadigmRules.length > MAX_LANGUAGE_MORPHOLOGY_PARADIGM_RULES ||
       !isVerifiedLanguageMorphologyParadigmRuleCollection(value.approvedMorphologyParadigmRules))) {
    return failure("rejected", "invalid-approved-morphology-paradigms",
      "Los paradigmas deben proceder de un paquete verificado y estar dentro del máximo de reglas.", "input", languageTag);
  }
  if (value.approvedSyntaxEntries !== undefined &&
      (!Array.isArray(value.approvedSyntaxEntries) || value.approvedSyntaxEntries.length === 0 ||
       value.approvedSyntaxEntries.length > MAX_LANGUAGE_SYNTAX_ENTRIES)) {
    return failure("rejected", "invalid-approved-syntax",
      "El recurso sintáctico debe ser una lista no vacía dentro del máximo de entradas.", "input", languageTag);
  }
  if (value.approvedSemanticContextEntries !== undefined &&
      (!Array.isArray(value.approvedSemanticContextEntries) || value.approvedSemanticContextEntries.length === 0 ||
       value.approvedSemanticContextEntries.length > MAX_LANGUAGE_SEMANTIC_CONTEXT_ENTRIES)) {
    return failure("rejected", "invalid-approved-semantic-context",
      "El recurso de significado contextual debe ser una lista no vacía dentro del máximo de entradas.", "input", languageTag);
  }
  if (value.approvedSemanticRelationEntries !== undefined &&
      (!Array.isArray(value.approvedSemanticRelationEntries) || value.approvedSemanticRelationEntries.length === 0 ||
       value.approvedSemanticRelationEntries.length > MAX_LANGUAGE_SEMANTIC_RELATIONS_ENTRIES)) {
    return failure("rejected", "invalid-approved-semantic-relations",
      "El recurso de marcos semánticos debe ser una lista no vacía dentro del máximo de entradas.", "input", languageTag);
  }
  if (value.approvedPragmaticsEntries !== undefined &&
      (!Array.isArray(value.approvedPragmaticsEntries) || value.approvedPragmaticsEntries.length === 0 ||
       value.approvedPragmaticsEntries.length > MAX_LANGUAGE_PRAGMATICS_ENTRIES)) {
    return failure("rejected", "invalid-approved-pragmatics",
      "El recurso de idiomatismos y pragmática debe ser una lista no vacía dentro del máximo de entradas.", "input", languageTag);
  }
  const supportedEncodings = new Set(["utf-8", "utf-16le", "utf-16be", "utf-32le", "utf-32be", "windows-1252"]);
  if (value.encoding !== undefined && (typeof value.encoding !== "string" || !supportedEncodings.has(value.encoding))) {
    return failure("rejected", "unsupported-encoding", "La codificación declarada no está admitida por el lector.", "input", languageTag);
  }
  if (value.limits !== undefined && !isRecord(value.limits)) {
    return failure("rejected", "invalid-limits", "limits debe ser un objeto.", "input", languageTag);
  }
  const raw = isRecord(value.limits) ? value.limits : {};
  if (!onlyKeys(raw, ["maxBytes", "maxTextUnits", "maxSegments", "maxBlocks", "maxTextUnitsPerBlock"])) {
    return failure("rejected", "invalid-limits", "limits contiene opciones no admitidas.", "input", languageTag);
  }
  const maxBytes = raw.maxBytes ?? 64 * 1024 * 1024;
  const maxTextUnits = raw.maxTextUnits ?? DEFAULT_LANGUAGE_DOCUMENT_RUNTIME_TEXT_UNITS;
  const maxSegments = raw.maxSegments ?? DEFAULT_LANGUAGE_DOCUMENT_RUNTIME_SEGMENTS;
  const maxBlocks = raw.maxBlocks ?? DEFAULT_LANGUAGE_DOCUMENT_RUNTIME_BLOCKS;
  const maxTextUnitsPerBlock = raw.maxTextUnitsPerBlock ?? DEFAULT_LANGUAGE_DOCUMENT_RUNTIME_BLOCK_TEXT_UNITS;
  if (!safeInteger(maxBytes) || maxBytes < 1 || maxBytes > 64 * 1024 * 1024 ||
      !safeInteger(maxTextUnits) || maxTextUnits < 1 || maxTextUnits > MAX_LANGUAGE_DOCUMENT_RUNTIME_TEXT_UNITS ||
      !safeInteger(maxSegments) || maxSegments < 1 || maxSegments > MAX_LANGUAGE_DOCUMENT_RUNTIME_SEGMENTS ||
      !safeInteger(maxBlocks) || maxBlocks < 1 || maxBlocks > MAX_LANGUAGE_DOCUMENT_RUNTIME_BLOCKS ||
      !safeInteger(maxTextUnitsPerBlock) || maxTextUnitsPerBlock < 1 ||
      maxTextUnitsPerBlock > MAX_LANGUAGE_DOCUMENT_RUNTIME_BLOCK_TEXT_UNITS) {
    return failure("rejected", "invalid-limits", "Uno o más límites exceden los máximos seguros del runtime.", "input", languageTag);
  }
  const hasNgramProfileJson = value.characterNgramProfileJson !== undefined;
  const hasNgramProfileSha256 = value.characterNgramProfileSha256 !== undefined;
  if (hasNgramProfileJson !== hasNgramProfileSha256) {
    return failure("rejected", "incomplete-character-ngram-profile",
      "El perfil estadístico requiere JSON privado y SHA-256 de entrenamiento juntos.", "input", languageTag);
  }
  let characterNgramProfileScorer: CharacterNgramProfileScorerSession | undefined;
  if (hasNgramProfileJson) {
    if (typeof value.characterNgramProfileJson !== "string" ||
        typeof value.characterNgramProfileSha256 !== "string") {
      return failure("rejected", "invalid-character-ngram-profile",
        "El perfil estadístico privado debe ser texto JSON canónico y una huella SHA-256.", "input", languageTag);
    }
    const scorer = createCharacterNgramProfileJsonScorer({
      profileJson: value.characterNgramProfileJson,
      profileSha256: value.characterNgramProfileSha256,
      limits: {
        maxTextUnits: maxTextUnitsPerBlock as number,
        maxWindowsPerOrder: LANGUAGE_DOCUMENT_RUNTIME_NGRAM_WINDOWS_PER_ORDER
      }
    });
    if (scorer.status !== "ready") {
      return failure("rejected", "invalid-character-ngram-profile",
        "El perfil estadístico privado no superó la validación de integridad y contrato.", "input", languageTag);
    }
    characterNgramProfileScorer = scorer;
  }
  if (bytes.byteLength > maxBytes) {
    return failure("rejected", "source-byte-budget-exceeded", "El archivo supera el presupuesto de bytes configurado.", "input", languageTag);
  }
  return {
    projectId, documentId, revision, fileName, bytes, languageTag,
    ...(value.encoding === undefined ? {} : { encoding: value.encoding as LanguageDocumentRuntimeInput["encoding"] }),
    ...(value.blockLanguageOverrides === undefined ? {} : {
      blockLanguageOverrides: Object.freeze((value.blockLanguageOverrides as LanguageDocumentRuntimeBlockLanguageOverride[])
        .map(item => Object.freeze({ blockIndex: item.blockIndex, languageTag: item.languageTag })))
    }),
    ...(value.approvedLexiconEntries === undefined ? {} :
      { approvedLexiconEntries: value.approvedLexiconEntries as readonly LanguageLexiconJsonlEntry[] }),
    ...(value.approvedMorphologyEntries === undefined ? {} :
      { approvedMorphologyEntries: value.approvedMorphologyEntries as readonly LanguageMorphologyEntry[] }),
    ...(value.approvedMorphologyParadigmRules === undefined ? {} :
      { approvedMorphologyParadigmRules: value.approvedMorphologyParadigmRules as readonly LanguageMorphologyParadigmRule[] }),
    ...(value.approvedSyntaxEntries === undefined ? {} :
      { approvedSyntaxEntries: value.approvedSyntaxEntries as readonly LanguageSyntaxEntry[] }),
    ...(value.approvedSemanticContextEntries === undefined ? {} :
      { approvedSemanticContextEntries: value.approvedSemanticContextEntries as readonly LanguageSemanticContextEntry[] }),
    ...(value.approvedSemanticRelationEntries === undefined ? {} :
      { approvedSemanticRelationEntries: value.approvedSemanticRelationEntries as readonly LanguageSemanticRelationEntry[] }),
    ...(value.approvedPragmaticsEntries === undefined ? {} :
      { approvedPragmaticsEntries: value.approvedPragmaticsEntries as readonly LanguagePragmaticPatternEntry[] }),
    ...(characterNgramProfileScorer === undefined ? {} : { characterNgramProfileScorer }),
    limits: {
      maxBytes: maxBytes as number,
      maxTextUnits: maxTextUnits as number,
      maxSegments: maxSegments as number,
      maxBlocks: maxBlocks as number,
      maxTextUnitsPerBlock: maxTextUnitsPerBlock as number
    }
  };
}

function scriptCompatibility(
  profile: UnicodeScriptProfileResult,
  expectedScripts: readonly string[]
): Pick<LanguageDocumentRuntimeBlockScriptProfile, "observedScripts" | "unexpectedScripts" | "compatibility"> {
  if (profile.status !== "complete") {
    return { observedScripts: Object.freeze([]), unexpectedScripts: Object.freeze([]), compatibility: "unavailable" };
  }
  const observed = profile.writingSystem.scripts.map((script) => script.code);
  const unexpected = observed.filter((script) => !expectedScripts.includes(script));
  const compatibility: LanguageDocumentRuntimeScriptCompatibility =
    observed.length === 0 ? "insufficient-evidence" :
    unexpected.length > 0 || profile.writingSystem.unclassifiedLetterCount > 0 ? "mixed-or-unexpected-script" :
    "compatible";
  return {
    observedScripts: Object.freeze(observed),
    unexpectedScripts: Object.freeze(unexpected),
    compatibility
  };
}

function terminalTextNodes(document: CanonicalTextDocumentModel) {
  const byId = new Map(document.structure.nodes.map((node) => [node.id, node]));
  return document.structure.readingOrder
    .map((id) => byId.get(id))
    .filter((node): node is NonNullable<typeof node> =>
      node !== undefined && node.kind !== "document" && node.kind !== "separator" && node.kind !== "list");
}

interface LanguageDocumentContextWindow {
  readonly text: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
}

const CONTEXT_SENTENCE_RADIUS = 1;

/**
 * Semantic and pragmatic cues are bounded to the target sentence and one
 * immediate neighbour on each side in the same text block. This prevents an
 * unrelated distant sentence from selecting a sense or speech act. The helper
 * also rejects overlapping or malformed sentence spans before exposing context.
 */
function sentenceContextWindow(
  sourceText: string,
  sentenceSegments: readonly { readonly startUtf16: number; readonly endUtf16: number }[],
  targetIndex: number
): LanguageDocumentContextWindow | null {
  if (!Number.isSafeInteger(targetIndex) || targetIndex < 0 ||
      targetIndex >= sentenceSegments.length || sentenceSegments.length === 0) return null;
  const firstIndex = Math.max(0, targetIndex - CONTEXT_SENTENCE_RADIUS);
  const lastIndex = Math.min(sentenceSegments.length - 1, targetIndex + CONTEXT_SENTENCE_RADIUS);
  const first = sentenceSegments[firstIndex];
  const last = sentenceSegments[lastIndex];
  if (first === undefined || last === undefined) return null;
  let previousEnd = -1;
  for (let index = firstIndex; index <= lastIndex; index++) {
    const segment = sentenceSegments[index];
    if (segment === undefined ||
        !Number.isSafeInteger(segment.startUtf16) || !Number.isSafeInteger(segment.endUtf16) ||
        segment.startUtf16 < 0 || segment.endUtf16 <= segment.startUtf16 ||
        segment.endUtf16 > sourceText.length || segment.startUtf16 < previousEnd) return null;
    previousEnd = segment.endUtf16;
  }
  return Object.freeze({
    text: sourceText.slice(first.startUtf16, last.endUtf16),
    startUtf16: first.startUtf16,
    endUtf16: last.endUtf16
  });
}

/**
 * Lightweight preflight used by the approved-lexicon adapter. It performs the
 * same input, decoding, structural, canonical-model and exact-locale checks as
 * the full runtime, but deliberately skips language evidence, script analysis,
 * punctuation and all three segmentation passes.
 */
export type LanguageDocumentDeclaredLocaleInspection =
  | {
      readonly status: "resolved";
      readonly declaredTags: readonly string[];
    }
  | {
      readonly status: "rejected" | "unavailable";
      readonly failure: LanguageDocumentRuntimeFailure;
    };

function inspectLanguageDocumentDeclaredLocalesUnchecked(
  input: unknown
): LanguageDocumentDeclaredLocaleInspection {
  const parsed = parseInput(input);
  if ("status" in parsed) {
    return { status: parsed.status, failure: parsed };
  }

  const languageResolution = resolveLanguageRuntimeProfile(parsed.languageTag);
  if (languageResolution.status !== "resolved") {
    return {
      status: "rejected",
      failure: failure(
        "rejected",
        "unsupported-language-tag",
        "El idioma o variante no está en el catálogo explícito de los 30 idiomas.",
        "language",
        parsed.languageTag
      )
    };
  }

  const read = readTextDocument({
    fileName: parsed.fileName,
    bytes: parsed.bytes,
    ...(parsed.encoding === undefined ? {} : { encoding: parsed.encoding }),
    maxBytes: parsed.limits.maxBytes,
    maxTextUnits: parsed.limits.maxTextUnits
  });
  if (read.status !== "complete") {
    const failed = failure(
      "rejected",
      read.error.code,
      read.error.message,
      "reader",
      languageResolution.canonicalTag
    );
    return { status: failed.status, failure: failed };
  }

  const structural = segmentTextDocument({
    projectId: parsed.projectId,
    documentId: parsed.documentId,
    revision: parsed.revision,
    document: {
      fileName: read.document.fileName,
      sourceFormat: read.document.sourceFormat,
      text: read.document.text,
      encoding: read.document.encoding,
      bom: read.document.bom
    },
    limits: {
      maxTextUnits: parsed.limits.maxTextUnits,
      maxBlocks: parsed.limits.maxBlocks
    }
  });
  if (structural.status === "rejected" || structural.source === null) {
    const failed = failure(
      "rejected",
      "structural-segmentation-rejected",
      structural.issues[0]?.message ?? "No se pudo estructurar el documento.",
      "structure",
      languageResolution.canonicalTag
    );
    return { status: failed.status, failure: failed };
  }

  const built = buildCanonicalTextDocumentModel({
    projectId: parsed.projectId,
    documentId: parsed.documentId,
    revision: parsed.revision,
    document: read.document,
    segmentation: structural
  });
  if (built.status === "rejected") {
    const failed = failure(
      "rejected",
      built.error.code,
      built.error.message,
      "canonical-model",
      languageResolution.canonicalTag
    );
    return { status: failed.status, failure: failed };
  }

  const textNodes = terminalTextNodes(built.model);
  const overridesByIndex = new Map(
    (parsed.blockLanguageOverrides ?? []).map(item => [item.blockIndex, item.languageTag])
  );
  for (const override of parsed.blockLanguageOverrides ?? []) {
    if (override.blockIndex >= textNodes.length) {
      const failed = failure(
        "rejected",
        "unknown-block-language-override-index",
        "blockIndex no corresponde a un bloque terminal de texto del documento.",
        "language",
        override.languageTag
      );
      return { status: failed.status, failure: failed };
    }
  }

  const declaredTags = new Set<string>();
  for (const [blockIndex] of textNodes.entries()) {
    const requestedTag = overridesByIndex.get(blockIndex) ?? languageResolution.canonicalTag;
    const resolved = resolveLanguageRuntimeProfile(requestedTag);
    if (resolved.status !== "resolved") {
      const failed = failure(
        "rejected",
        "unsupported-block-language-tag",
        "El locale del bloque no está en el catálogo de los 30 idiomas ni en sus variantes admitidas.",
        "language",
        requestedTag
      );
      return { status: failed.status, failure: failed };
    }
    declaredTags.add(resolved.canonicalTag);
  }

  return {
    status: "resolved",
    declaredTags: Object.freeze([...declaredTags])
  };
}

/**
 * Inspects exact declared locales without running the expensive linguistic
 * evidence and segmentation pipeline. Failures preserve the runtime result
 * contract and are safe for untrusted inputs.
 */
export function inspectLanguageDocumentDeclaredLocales(
  input: unknown
): LanguageDocumentDeclaredLocaleInspection {
  try {
    return inspectLanguageDocumentDeclaredLocalesUnchecked(input);
  } catch {
    return {
      status: "rejected",
      failure: failure(
        "rejected",
        "runtime-processing-failed",
        "El runtime no pudo leer o procesar de forma segura la entrada proporcionada.",
        "internal"
      )
    };
  }
}

/**
 * Processes one real TXT/Markdown document end-to-end for an explicitly declared
 * base language or accepted BCP 47 variant. Returns canonical text, block-level
 * writing-system evidence and three segmentation granularities.
 */
function processLanguageDocumentUnchecked(input: unknown): LanguageDocumentRuntimeResult {
  const parsed = parseInput(input);
  if ("status" in parsed) return parsed;

  const languageResolution = resolveLanguageRuntimeProfile(parsed.languageTag);
  if (languageResolution.status !== "resolved") {
    return failure("rejected", "unsupported-language-tag",
      "El idioma o variante no está en el catálogo explícito de los 30 idiomas.", "language", parsed.languageTag);
  }
  const read = readTextDocument({
    fileName: parsed.fileName,
    bytes: parsed.bytes,
    ...(parsed.encoding === undefined ? {} : { encoding: parsed.encoding }),
    maxBytes: parsed.limits.maxBytes,
    maxTextUnits: parsed.limits.maxTextUnits
  });
  if (read.status !== "complete") {
    return failure("rejected", read.error.code, read.error.message, "reader", languageResolution.canonicalTag);
  }

  const structural = segmentTextDocument({
    projectId: parsed.projectId,
    documentId: parsed.documentId,
    revision: parsed.revision,
    document: {
      fileName: read.document.fileName,
      sourceFormat: read.document.sourceFormat,
      text: read.document.text,
      encoding: read.document.encoding,
      bom: read.document.bom
    },
    limits: {
      maxTextUnits: parsed.limits.maxTextUnits,
      maxBlocks: parsed.limits.maxBlocks
    }
  });
  if (structural.status === "rejected" || structural.source === null) {
    return failure("rejected", "structural-segmentation-rejected",
      structural.issues[0]?.message ?? "No se pudo estructurar el documento.", "structure", languageResolution.canonicalTag);
  }

  const built = buildCanonicalTextDocumentModel({
    projectId: parsed.projectId,
    documentId: parsed.documentId,
    revision: parsed.revision,
    document: read.document,
    segmentation: structural
  });
  if (built.status === "rejected") {
    return failure("rejected", built.error.code, built.error.message, "canonical-model", languageResolution.canonicalTag);
  }

  const document = built.model;
  const textNodes = terminalTextNodes(document);
  const overridesByIndex = new Map((parsed.blockLanguageOverrides ?? []).map(item => [item.blockIndex, item.languageTag]));
  for (const override of parsed.blockLanguageOverrides ?? []) {
    if (override.blockIndex >= textNodes.length) {
      return failure("rejected", "unknown-block-language-override-index",
        "blockIndex no corresponde a un bloque terminal de texto del documento.", "language", override.languageTag);
    }
  }
  const blockDeclarations: Array<{
    readonly blockIndex: number;
    readonly node: (typeof textNodes)[number];
    readonly resolution: Extract<LanguageRuntimeProfileResolution, { readonly status: "resolved" }>;
  }> = [];
  for (const [blockIndex, node] of textNodes.entries()) {
    const requestedTag = overridesByIndex.get(blockIndex) ?? languageResolution.canonicalTag;
    const resolved = resolveLanguageRuntimeProfile(requestedTag);
    if (resolved.status !== "resolved") {
      return failure("rejected", "unsupported-block-language-tag",
        "El locale del bloque no está en el catálogo de los 30 idiomas ni en sus variantes admitidas.", "language", requestedTag);
    }
    blockDeclarations.push(Object.freeze({ blockIndex, node, resolution: resolved }));
  }
  // Only reviewed literal lexicon entries may create word boundaries; private UD hash profiles intentionally retain no token forms and are never a dictionary substitute.
  const declaredBlockResolutions = new Map(blockDeclarations.map(item => [item.resolution.canonicalTag, item.resolution]));
  if (parsed.approvedLexiconEntries !== undefined) {
    for (const entry of parsed.approvedLexiconEntries) {
      const declaredVariant = entry !== null && typeof entry === "object"
        ? declaredBlockResolutions.get(entry.variantTag)
        : undefined;
      if (entry === null || typeof entry !== "object" || declaredVariant === undefined ||
          entry.languageTag !== declaredVariant.baseLanguage) {
        return failure("rejected", "approved-lexicon-language-mismatch",
          "Cada entrada léxica debe coincidir con un idioma/variante declarados en algún bloque.", "input", languageResolution.canonicalTag);
      }
    }
  }
  if (parsed.approvedMorphologyEntries !== undefined) {
    for (const rawEntry of parsed.approvedMorphologyEntries as readonly unknown[]) {
      if (!isRecord(rawEntry) || typeof rawEntry.variantTag !== "string" ||
          typeof rawEntry.languageTag !== "string") {
        return failure("rejected", "invalid-approved-morphology-entry",
          "Cada entrada morfológica requiere idioma y variante explícitos.", "input", languageResolution.canonicalTag);
      }
      const entryLocale = resolveLanguageTag(rawEntry.variantTag);
      if (entryLocale.status !== "catalogued" ||
          entryLocale.canonicalTag !== rawEntry.variantTag ||
          entryLocale.baseLanguage !== rawEntry.languageTag ||
          !declaredBlockResolutions.has(entryLocale.canonicalTag)) {
        return failure("rejected", "approved-morphology-language-mismatch",
          "Cada entrada morfológica debe corresponder a un tag exacto declarado en el documento.", "input", languageResolution.canonicalTag);
      }
    }
  }
  if (parsed.approvedMorphologyParadigmRules !== undefined) {
    for (const rule of parsed.approvedMorphologyParadigmRules) {
      const ruleLocale = resolveLanguageTag(rule.variantTag);
      if (ruleLocale.status !== "catalogued" || ruleLocale.canonicalTag !== rule.variantTag ||
          ruleLocale.baseLanguage !== rule.languageTag ||
          !declaredBlockResolutions.has(ruleLocale.canonicalTag)) {
        return failure("rejected", "approved-morphology-paradigm-language-mismatch",
          "Cada regla productiva debe corresponder a un tag exacto declarado en algún bloque.", "input", languageResolution.canonicalTag);
      }
    }
  }
  if (parsed.approvedSyntaxEntries !== undefined) {
    for (const rawEntry of parsed.approvedSyntaxEntries as readonly unknown[]) {
      if (!isRecord(rawEntry) || typeof rawEntry.variantTag !== "string" || typeof rawEntry.languageTag !== "string") {
        return failure("rejected", "invalid-approved-syntax-entry",
          "Cada entrada sintáctica requiere idioma y variante explícitos.", "input", languageResolution.canonicalTag);
      }
      const entryLocale = resolveLanguageTag(rawEntry.variantTag);
      if (entryLocale.status !== "catalogued" || entryLocale.canonicalTag !== rawEntry.variantTag ||
          entryLocale.baseLanguage !== rawEntry.languageTag || !declaredBlockResolutions.has(entryLocale.canonicalTag)) {
        return failure("rejected", "approved-syntax-language-mismatch",
          "Cada entrada sintáctica debe corresponder a un tag exacto declarado en el documento.", "input", languageResolution.canonicalTag);
      }
    }
  }
  if (parsed.approvedPragmaticsEntries !== undefined) {
    for (const rawEntry of parsed.approvedPragmaticsEntries as readonly unknown[]) {
      if (!isRecord(rawEntry) || typeof rawEntry.variantTag !== "string" || typeof rawEntry.languageTag !== "string") {
        return failure("rejected", "invalid-approved-pragmatics-entry",
          "Cada patrón pragmático requiere idioma y variante explícitos.", "input", languageResolution.canonicalTag);
      }
      const entryLocale = resolveLanguageTag(rawEntry.variantTag);
      if (entryLocale.status !== "catalogued" || entryLocale.canonicalTag !== rawEntry.variantTag ||
          entryLocale.baseLanguage !== rawEntry.languageTag || !declaredBlockResolutions.has(entryLocale.canonicalTag)) {
        return failure("rejected", "approved-pragmatics-language-mismatch",
          "Cada patrón pragmático debe corresponder a un tag exacto declarado en el documento.", "input", languageResolution.canonicalTag);
      }
    }
  }
  if (parsed.approvedSemanticRelationEntries !== undefined) {
    for (const rawEntry of parsed.approvedSemanticRelationEntries as readonly unknown[]) {
      if (!isRecord(rawEntry) || typeof rawEntry.variantTag !== "string" || typeof rawEntry.languageTag !== "string") {
        return failure("rejected", "invalid-approved-semantic-relation-entry",
          "Cada marco semántico requiere idioma y variante explícitos.", "input", languageResolution.canonicalTag);
      }
      const entryLocale = resolveLanguageTag(rawEntry.variantTag);
      if (entryLocale.status !== "catalogued" || entryLocale.canonicalTag !== rawEntry.variantTag ||
          entryLocale.baseLanguage !== rawEntry.languageTag || !declaredBlockResolutions.has(entryLocale.canonicalTag)) {
        return failure("rejected", "approved-semantic-relation-language-mismatch",
          "Cada marco semántico debe corresponder a un tag exacto declarado en el documento.", "input", languageResolution.canonicalTag);
      }
    }
  }
  if (parsed.approvedSemanticContextEntries !== undefined) {
    for (const rawEntry of parsed.approvedSemanticContextEntries as readonly unknown[]) {
      if (!isRecord(rawEntry) || typeof rawEntry.variantTag !== "string" || typeof rawEntry.languageTag !== "string") {
        return failure("rejected", "invalid-approved-semantic-context-entry",
          "Cada entrada semántica requiere idioma y variante explícitos.", "input", languageResolution.canonicalTag);
      }
      const entryLocale = resolveLanguageTag(rawEntry.variantTag);
      if (entryLocale.status !== "catalogued" || entryLocale.canonicalTag !== rawEntry.variantTag ||
          entryLocale.baseLanguage !== rawEntry.languageTag || !declaredBlockResolutions.has(entryLocale.canonicalTag)) {
        return failure("rejected", "approved-semantic-context-language-mismatch",
          "Cada entrada semántica debe corresponder a un tag exacto declarado en el documento.", "input", languageResolution.canonicalTag);
      }
    }
  }
  const blockLanguageScope = declaredBlockResolutions.size > 1 ? "multiple-locales" as const : "single-locale" as const;
  const blockLanguageSpans = blockLanguageScope === "multiple-locales"
    ? Object.freeze(blockDeclarations.map(item => Object.freeze({
      startUtf16: item.node.sourceRange.startUtf16,
      endUtf16: item.node.sourceRange.endUtf16,
      languageTag: item.resolution.canonicalTag
    })))
    : undefined;
  const warnings = new Set<string>(read.warnings);
  for (const issue of structural.issues) warnings.add("structural:" + issue.code);
  if (!document.integrity.reconstructionExact || document.integrity.uncoveredUnitsUtf16 > 0) {
    warnings.add("canonical-document-reconstruction-is-not-exact");
  }

  const languageEvidenceProfiles: LanguageDocumentRuntimeBlockLanguageEvidence[] = [];
  const scriptProfiles: LanguageDocumentRuntimeBlockScriptProfile[] = [];
  const punctuationProfiles: LanguageDocumentRuntimeBlockPunctuationProfile[] = [];
  const characterNgramEvidenceProfiles: LanguageDocumentRuntimeBlockCharacterNgramEvidence[] = [];
  let characterNgramOmittedBlocks = 0;
  for (const { node, resolution: blockLanguageResolution } of blockDeclarations) {
    const startUtf16 = node.sourceRange.startUtf16;
    const endUtf16 = node.sourceRange.endUtf16;
    const blockText = document.text.slice(startUtf16, endUtf16);
    const profile = profileUnicodeScriptAndDirection({
      projectId: parsed.projectId,
      documentId: parsed.documentId,
      revision: parsed.revision,
      blockId: node.id,
      startUtf16,
      documentTextLengthUtf16: document.text.length,
      text: blockText
    });
    const compatibility = scriptCompatibility(profile, blockLanguageResolution.profile.scripts);
    if (profile.status === "complete" && !profile.direction.controlAudit.balanced) {
      warnings.add("unbalanced-bidi-controls:" + node.id);
    }
    if (profile.status === "complete" && profile.direction.controlAudit.overrideControlCount > 0) {
      warnings.add("bidi-directional-overrides:" + node.id);
    }
    if (compatibility.compatibility === "mixed-or-unexpected-script") {
      warnings.add("mixed-or-unexpected-script:" + node.id);
    } else if (compatibility.compatibility === "unavailable") {
      warnings.add("script-profile-unavailable:" + node.id);
    }
    scriptProfiles.push(Object.freeze({
      nodeId: node.id,
      kind: node.kind,
      startUtf16,
      endUtf16,
      expectedScripts: blockLanguageResolution.profile.scripts,
      ...compatibility,
      profile
    }));

    // Collect lexical/script clues independently for each terminal text block.
    // This is evidence for human review, not automatic language assignment.
    const languageEvidence = collectLanguageEvidenceCandidatesWithScriptProfile({
      projectId: parsed.projectId,
      documentId: parsed.documentId,
      revision: parsed.revision,
      blockId: node.id,
      startUtf16,
      documentTextLengthUtf16: document.text.length,
      text: blockText
    }, profile);
    if (languageEvidence.status !== "complete") {
      const reason = "error" in languageEvidence
        ? languageEvidence.error.code
        : "evidence-budget-partial";
      warnings.add("language-evidence-not-complete:" + node.id + ":" + reason);
    }
    const languageSelection = selectProvisionalLanguageCandidate({
      evidenceResult: languageEvidence
    });
    if (languageSelection.status === "rejected") {
      warnings.add("language-candidate-selection-unavailable:" + node.id + ":" + languageSelection.error.code);
    }
    if (languageSelection.status === "candidate" &&
        languageSelection.provisionalCandidate !== null &&
        languageSelection.provisionalCandidate.baseLanguage !== blockLanguageResolution.baseLanguage) {
      warnings.add(
        "provisional-language-candidate-differs-from-declared-locale:" + node.id + ":" +
        languageSelection.provisionalCandidate.baseLanguage
      );
    }
    languageEvidenceProfiles.push(Object.freeze({
      nodeId: node.id,
      kind: node.kind,
      startUtf16,
      endUtf16,
      evidence: languageEvidence,
      selection: languageSelection
    }));

    if (parsed.characterNgramProfileScorer !== undefined) {
      if (characterNgramEvidenceProfiles.length >= MAX_LANGUAGE_DOCUMENT_RUNTIME_NGRAM_EVIDENCE_BLOCKS) {
        characterNgramOmittedBlocks++;
      } else {
        const evidence = parsed.characterNgramProfileScorer.scoreBlock({
          projectId: parsed.projectId,
          documentId: parsed.documentId,
          revision: parsed.revision,
          blockId: node.id,
          startUtf16,
          text: blockText
        });
        if (evidence.status === "rejected") {
          warnings.add("character-ngram-profile-evidence-unavailable:" + node.id + ":" + evidence.error.code);
        } else if (evidence.status === "partial") {
          warnings.add("character-ngram-profile-evidence-partial:" + node.id);
        }
        characterNgramEvidenceProfiles.push(Object.freeze({
          nodeId: node.id,
          kind: node.kind,
          startUtf16,
          endUtf16,
          evidence
        }));
      }
    }

    const punctuation = analyzeLanguagePunctuation({
      projectId: parsed.projectId,
      documentId: parsed.documentId,
      revision: parsed.revision,
      blockId: node.id,
      startUtf16,
      text: blockText,
      languageTag: blockLanguageResolution.canonicalTag
    });
    if (punctuation.status !== "complete") {
      warnings.add("punctuation-analysis-unavailable:" + node.id + ":" + punctuation.error.code);
    } else if (!punctuation.delimiterAudit.balanced) {
      warnings.add("unbalanced-punctuation-delimiters:" + node.id);
    }
    punctuationProfiles.push(Object.freeze({
      nodeId: node.id,
      kind: node.kind,
      startUtf16,
      endUtf16,
      analysis: punctuation
    }));
  }

  if (characterNgramOmittedBlocks > 0) {
    warnings.add("character-ngram-profile-block-limit-reached:" +
      MAX_LANGUAGE_DOCUMENT_RUNTIME_NGRAM_EVIDENCE_BLOCKS + ":" + characterNgramOmittedBlocks);
  }

  const segmentationLimits: CanonicalDocumentLanguageSegmentationLimits = {
    maxBlocks: parsed.limits.maxBlocks,
    maxTotalTextUnits: parsed.limits.maxTextUnits,
    maxSegments: parsed.limits.maxSegments,
    maxTextUnitsPerBlock: parsed.limits.maxTextUnitsPerBlock
  };
  const runGranularity = (granularity: LanguageDocumentRuntimeGranularity): CanonicalDocumentLanguageSegmentationOutcome =>
    segmentCanonicalDocumentLanguage({
      document,
      granularity,
      ...(granularity === "grapheme" ? {} : blockLanguageSpans !== undefined
        ? { languageTag: "mul", languageSpans: blockLanguageSpans }
        : { languageTag: languageResolution.canonicalTag }),
      ...(granularity === "word" && parsed.approvedLexiconEntries !== undefined
        ? { approvedLexiconEntries: parsed.approvedLexiconEntries } : {}),
      limits: segmentationLimits
    });

  const grapheme = runGranularity("grapheme");
  const word = runGranularity("word");
  const sentence = runGranularity("sentence");
  for (const [granularity, result] of [["grapheme", grapheme], ["word", word], ["sentence", sentence]] as const) {
    if ("error" in result) {
      return failure(result.status === "unavailable" ? "unavailable" : "rejected",
        "runtime-segmentation-" + granularity + "-" + result.error.code,
        result.error.message, "segmentation", languageResolution.canonicalTag, granularity);
    }
    for (const warning of result.warnings) warnings.add(granularity + ":" + warning);
  }

  const morphologyProfiles: LanguageDocumentRuntimeBlockMorphologyProfile[] = [];
  if (parsed.approvedMorphologyEntries !== undefined) {
    for (const { node, resolution: blockLanguageResolution } of blockDeclarations) {
      const wordBlock = word.blocks.find(block => block.nodeId === node.id);
      const wordSegments = wordBlock === undefined ? [] : word.segments
        .slice(wordBlock.segmentStartIndex, wordBlock.segmentStartIndex + wordBlock.segmentCount)
        .filter(segment => segment.kind === "word")
        .map(segment => Object.freeze({
          startUtf16: segment.startUtf16,
          endUtf16: segment.endUtf16,
          text: segment.text
        }));
      const analysis = analyzeLanguageMorphology({
        languageTag: blockLanguageResolution.canonicalTag,
        startUtf16: node.sourceRange.startUtf16,
        text: document.text.slice(node.sourceRange.startUtf16, node.sourceRange.endUtf16),
        tokens: wordSegments,
        entries: parsed.approvedMorphologyEntries,
        ...(parsed.approvedMorphologyParadigmRules === undefined ? {} :
          { paradigmRules: parsed.approvedMorphologyParadigmRules })
      });
      if (analysis.status === "rejected") {
        return failure("rejected", "runtime-morphology-" + analysis.error.code,
          analysis.error.message, "morphology", blockLanguageResolution.canonicalTag);
      }
      if (analysis.status === "unavailable") {
        warnings.add("morphology-resource-unavailable:" + node.id);
      } else if (analysis.status === "partial") {
        warnings.add("morphology-analysis-partial:" + node.id);
      }
      morphologyProfiles.push(Object.freeze({
        nodeId: node.id,
        kind: node.kind,
        startUtf16: node.sourceRange.startUtf16,
        endUtf16: node.sourceRange.endUtf16,
        analysis
      }));
    }
  }

  const syntaxProfiles: LanguageDocumentRuntimeBlockSyntaxProfile[] = [];
  if (parsed.approvedSyntaxEntries !== undefined) {
    for (const { node, resolution: blockLanguageResolution } of blockDeclarations) {
      const sentenceBlock = sentence.blocks.find(block => block.nodeId === node.id);
      const morphologyProfile = morphologyProfiles.find(item => item.nodeId === node.id);
      const sentenceSegments = sentenceBlock === undefined ? [] : sentence.segments
        .slice(sentenceBlock.segmentStartIndex, sentenceBlock.segmentStartIndex + sentenceBlock.segmentCount)
        .filter(segment => segment.kind === "sentence");
      for (const segment of sentenceSegments) {
        const analysis = analyzeLanguageSyntax({
          languageTag: blockLanguageResolution.canonicalTag,
          startUtf16: segment.startUtf16,
          text: segment.text,
          entries: parsed.approvedSyntaxEntries,
          ...(morphologyProfile === undefined ? {} : { morphology: morphologyProfile.analysis })
        });
        if (analysis.status === "rejected") {
          return failure("rejected", "runtime-syntax-" + analysis.error.code, analysis.error.message,
            "syntax", blockLanguageResolution.canonicalTag);
        }
        if (analysis.status === "unavailable") warnings.add("syntax-resource-unavailable:" + node.id);
        else if (analysis.status === "partial") warnings.add("syntax-analysis-partial:" + node.id);
        syntaxProfiles.push(Object.freeze({
          nodeId: node.id, kind: node.kind, sentenceIndex: segment.index,
          startUtf16: segment.startUtf16, endUtf16: segment.endUtf16, analysis
        }));
      }
    }
  }

  const semanticContextProfiles: LanguageDocumentRuntimeBlockSemanticContextProfile[] = [];
  if (parsed.approvedSemanticContextEntries !== undefined) {
    for (const { node, resolution: blockLanguageResolution } of blockDeclarations) {
      const sentenceBlock = sentence.blocks.find(block => block.nodeId === node.id);
      const sentenceSegments = sentenceBlock === undefined ? [] : sentence.segments
        .slice(sentenceBlock.segmentStartIndex, sentenceBlock.segmentStartIndex + sentenceBlock.segmentCount)
        .filter(segment => segment.kind === "sentence");
      for (let segmentIndex = 0; segmentIndex < sentenceSegments.length; segmentIndex++) {
        const segment = sentenceSegments[segmentIndex]!;
        const contextWindow = sentenceContextWindow(document.text, sentenceSegments, segmentIndex);
        const contextIsBounded = contextWindow !== null &&
          contextWindow.text.length <= MAX_LANGUAGE_SEMANTIC_CONTEXT_WINDOW_UNITS;
        const analysis = analyzeLanguageSemanticContext({
          languageTag: blockLanguageResolution.canonicalTag,
          startUtf16: segment.startUtf16,
          text: segment.text,
          ...(contextIsBounded && contextWindow !== null ? {
            contextText: contextWindow.text,
            contextStartUtf16: contextWindow.startUtf16
          } : {}),
          entries: parsed.approvedSemanticContextEntries
        });
        if (analysis.status === "rejected") {
          return failure("rejected", "runtime-semantic-context-" + analysis.error.code,
            analysis.error.message, "semantic-context", blockLanguageResolution.canonicalTag);
        }
        if (analysis.status === "unavailable") warnings.add("semantic-context-resource-unavailable:" + node.id);
        else if (analysis.status === "partial") warnings.add("semantic-context-analysis-partial:" + node.id + ":" + segment.index);
        semanticContextProfiles.push(Object.freeze({
          nodeId: node.id, kind: node.kind, sentenceIndex: segment.index,
          startUtf16: segment.startUtf16, endUtf16: segment.endUtf16, analysis
        }));
      }
    }
  }

  const semanticRelationProfiles: LanguageDocumentRuntimeBlockSemanticRelationProfile[] = [];
  if (parsed.approvedSemanticRelationEntries !== undefined) {
    for (const syntaxProfile of syntaxProfiles) {
      if (syntaxProfile.analysis.status !== "complete" && syntaxProfile.analysis.status !== "partial") continue;
      const morphologyProfile = morphologyProfiles.find(item => item.nodeId === syntaxProfile.nodeId);
      for (const syntaxSentence of syntaxProfile.analysis.sentences) {
        const analysis = analyzeLanguageSemanticRelations({
          languageTag: syntaxProfile.analysis.language.tag,
          sentence: syntaxSentence,
          entries: parsed.approvedSemanticRelationEntries,
          ...(morphologyProfile === undefined ? {} : { morphology: morphologyProfile.analysis })
        });
        if (analysis.status === "rejected") {
          return failure("rejected", "runtime-semantic-relations-" + analysis.error.code,
            analysis.error.message, "semantic-relations", syntaxProfile.analysis.language.tag);
        }
        if (analysis.status !== "complete") {
          warnings.add("semantic-relations-analysis-partial:" + syntaxProfile.nodeId + ":" + syntaxSentence.index);
        }
        semanticRelationProfiles.push(Object.freeze({
          nodeId: syntaxProfile.nodeId, kind: syntaxProfile.kind, sentenceIndex: syntaxSentence.index,
          startUtf16: syntaxSentence.startUtf16, endUtf16: syntaxSentence.endUtf16, analysis
        }));
      }
    }
  }

  const pragmaticsProfiles: LanguageDocumentRuntimeBlockPragmaticsProfile[] = [];
  if (parsed.approvedPragmaticsEntries !== undefined) {
    for (const { node, resolution: blockLanguageResolution } of blockDeclarations) {
      const sentenceBlock = sentence.blocks.find(block => block.nodeId === node.id);
      const sentenceSegments = sentenceBlock === undefined ? [] : sentence.segments
        .slice(sentenceBlock.segmentStartIndex, sentenceBlock.segmentStartIndex + sentenceBlock.segmentCount)
        .filter(segment => segment.kind === "sentence");
      for (let segmentIndex = 0; segmentIndex < sentenceSegments.length; segmentIndex++) {
        const segment = sentenceSegments[segmentIndex]!;
        const contextWindow = sentenceContextWindow(document.text, sentenceSegments, segmentIndex);
        const contextIsBounded = contextWindow !== null &&
          contextWindow.text.length <= MAX_LANGUAGE_PRAGMATICS_CONTEXT_WINDOW_UNITS;
        const analysis = analyzeLanguagePragmatics({
          languageTag: blockLanguageResolution.canonicalTag,
          startUtf16: segment.startUtf16,
          text: segment.text,
          ...(contextIsBounded && contextWindow !== null ? {
            contextText: contextWindow.text,
            contextStartUtf16: contextWindow.startUtf16
          } : {}),
          entries: parsed.approvedPragmaticsEntries
        });
        if (analysis.status === "rejected") {
          return failure("rejected", "runtime-pragmatics-" + analysis.error.code,
            analysis.error.message, "pragmatics", blockLanguageResolution.canonicalTag);
        }
        if (analysis.status === "unavailable") warnings.add("pragmatics-resource-unavailable:" + node.id);
        else if (analysis.status === "partial") warnings.add("pragmatics-analysis-partial:" + node.id + ":" + segment.index);
        pragmaticsProfiles.push(Object.freeze({
          nodeId: node.id, kind: node.kind, sentenceIndex: segment.index,
          startUtf16: segment.startUtf16, endUtf16: segment.endUtf16, analysis
        }));
      }
    }
  }

  const grammaticalRelationProfiles: LanguageDocumentRuntimeBlockGrammaticalRelationProfile[] = [];
  for (const syntaxProfile of syntaxProfiles) {
    if (syntaxProfile.analysis.status !== "complete" && syntaxProfile.analysis.status !== "partial") continue;
    for (const syntaxSentence of syntaxProfile.analysis.sentences) {
      const morphologyProfile = morphologyProfiles.find(item => item.nodeId === syntaxProfile.nodeId);
      const analysis = reconcileLanguageMorphosyntax({
        languageTag: syntaxProfile.analysis.language.tag,
        sentence: syntaxSentence,
        ...(morphologyProfile === undefined ? {} : { morphology: morphologyProfile.analysis })
      });
      if (analysis.status === "rejected") {
        return failure("rejected", "runtime-morphosyntax-" + analysis.error.code,
          analysis.error.message, "morphosyntax", syntaxProfile.analysis.language.tag);
      }
      if (analysis.status !== "complete") {
        warnings.add("grammatical-relations-partial:" + syntaxProfile.nodeId + ":" + syntaxSentence.index);
      }
      grammaticalRelationProfiles.push(Object.freeze({
        nodeId: syntaxProfile.nodeId,
        kind: syntaxProfile.kind,
        sentenceIndex: syntaxSentence.index,
        startUtf16: analysis.source.startUtf16,
        endUtf16: analysis.source.endUtf16,
        analysis
      }));
    }
  }

  const interpretationProfiles: LanguageDocumentRuntimeBlockInterpretationProfile[] = [];
  for (const syntaxProfile of syntaxProfiles) {
    if (syntaxProfile.analysis.status === "rejected") continue;
    const syntaxSentences: LanguageSyntaxSentenceResult[] =
      syntaxProfile.analysis.status === "complete" || syntaxProfile.analysis.status === "partial"
        ? [...syntaxProfile.analysis.sentences]
        : [{
            index: syntaxProfile.sentenceIndex,
            startUtf16: syntaxProfile.startUtf16,
            endUtf16: syntaxProfile.endUtf16,
            text: document.text.slice(syntaxProfile.startUtf16, syntaxProfile.endUtf16),
            status: "unmatched",
            candidates: []
          }];
    for (const syntaxSentence of syntaxSentences) {
      const matches = <T extends { readonly nodeId: string; readonly sentenceIndex: number }>(
        profiles: readonly T[]
      ): T | undefined => profiles.find(item =>
        item.nodeId === syntaxProfile.nodeId && item.sentenceIndex === syntaxSentence.index
      );
      const morphologyProfile = morphologyProfiles.find(item => item.nodeId === syntaxProfile.nodeId);
      const grammaticalProfile = matches(grammaticalRelationProfiles);
      const contextProfile = matches(semanticContextProfiles);
      const semanticProfile = matches(semanticRelationProfiles);
      const pragmaticsProfile = matches(pragmaticsProfiles);
      const interpretationContextBlock = sentence.blocks.find(block =>
        block.nodeId === syntaxProfile.nodeId
      );
      const interpretationContextText = interpretationContextBlock === undefined
        ? "" : document.text.slice(
          interpretationContextBlock.startUtf16, interpretationContextBlock.endUtf16
        );
      const interpretationContextIsBounded = interpretationContextBlock !== undefined &&
        interpretationContextText.length <= Math.min(
          MAX_LANGUAGE_SEMANTIC_CONTEXT_WINDOW_UNITS,
          MAX_LANGUAGE_PRAGMATICS_CONTEXT_WINDOW_UNITS
        );
      const analysis = reconcileLanguageInterpretationEvidence({
        languageTag: syntaxProfile.analysis.status === "unavailable"
          ? syntaxProfile.analysis.language.tag
          : syntaxProfile.analysis.language.tag,
        sentence: syntaxSentence,
        ...(interpretationContextIsBounded && interpretationContextBlock !== undefined ? {
          contextText: interpretationContextText,
          contextStartUtf16: interpretationContextBlock.startUtf16
        } : {}),
        ...(morphologyProfile === undefined ? {} : { morphology: morphologyProfile.analysis }),
        ...(grammaticalProfile === undefined ? {} : { grammaticalRelations: grammaticalProfile.analysis }),
        ...(contextProfile === undefined ? {} : { contextualMeaning: contextProfile.analysis }),
        ...(semanticProfile === undefined ? {} : { semanticRoles: semanticProfile.analysis }),
        ...(pragmaticsProfile === undefined ? {} : { pragmatics: pragmaticsProfile.analysis })
      });
      if (analysis.status === "rejected") {
        return failure("rejected", "runtime-interpretation-" + analysis.error.code,
          analysis.error.message, "interpretation", syntaxProfile.analysis.language.tag);
      }
      if (analysis.status !== "complete") {
        warnings.add("interpretation-evidence-partial:" + syntaxProfile.nodeId + ":" + syntaxSentence.index);
      }
      interpretationProfiles.push(Object.freeze({
        nodeId: syntaxProfile.nodeId,
        kind: syntaxProfile.kind,
        sentenceIndex: syntaxSentence.index,
        startUtf16: syntaxSentence.startUtf16,
        endUtf16: syntaxSentence.endUtf16,
        analysis
      }));
    }
  }

  const results = [grapheme, word, sentence] as const;
  const partial = built.status === "partial" || structural.status === "partial" ||
    !document.integrity.reconstructionExact || results.some((result) => result.status === "partial") ||
    scriptProfiles.some((item) => item.profile.status !== "complete") ||
    languageEvidenceProfiles.some((item) =>
      item.evidence.status !== "complete" || item.selection.status === "rejected"
    ) ||
    punctuationProfiles.some((item) => item.analysis.status !== "complete") ||
    characterNgramOmittedBlocks > 0 ||
    characterNgramEvidenceProfiles.some((item) => item.evidence.status !== "complete") ||
    morphologyProfiles.some(item => item.analysis.status !== "complete") ||
    syntaxProfiles.some(item => item.analysis.status !== "complete") ||
    grammaticalRelationProfiles.some(item => item.analysis.status !== "complete") ||
    semanticContextProfiles.some(item => item.analysis.status !== "complete") ||
    semanticRelationProfiles.some(item => item.analysis.status !== "complete") ||
    pragmaticsProfiles.some(item => item.analysis.status !== "complete") ||
    interpretationProfiles.some(item => item.analysis.status !== "complete");
  return Object.freeze({
    schemaVersion: LANGUAGE_DOCUMENT_RUNTIME_SCHEMA_VERSION,
    engineVersion: LANGUAGE_DOCUMENT_RUNTIME_ENGINE_VERSION,
    operation: "process-language-document",
    status: partial ? "partial" : "complete",
    source: Object.freeze({
      projectId: parsed.projectId,
      documentId: parsed.documentId,
      revision: parsed.revision,
      fileName: document.source.fileName,
      sourceFormat: document.source.sourceFormat,
      encoding: document.source.encoding,
      bom: document.source.bom,
      byteLength: document.source.byteLength,
      textLengthUtf16: document.text.length,
      reconstructionExact: document.integrity.reconstructionExact
    }),
    language: Object.freeze({
      requestedTag: languageResolution.requestedTag,
      canonicalTag: languageResolution.canonicalTag,
      baseLanguage: languageResolution.baseLanguage,
      isVariant: languageResolution.isVariant,
      runtimeProfile: Object.freeze({
        profileId: languageResolution.profile.profileId,
        schemaVersion: languageResolution.profile.schemaVersion,
        policyInheritance: languageResolution.isVariant
          ? "inherited-from-base-language"
          : "base-language-exact"
      }),
      declaration: "caller-explicit",
      detection: "not-performed",
      scope: blockLanguageScope,
      blockLanguages: Object.freeze(blockDeclarations.map(({ blockIndex, node, resolution }) => Object.freeze({
        blockIndex,
        nodeId: node.id,
        startUtf16: node.sourceRange.startUtf16,
        endUtf16: node.sourceRange.endUtf16,
        requestedTag: resolution.requestedTag,
        canonicalTag: resolution.canonicalTag,
        baseLanguage: resolution.baseLanguage,
        isVariant: resolution.isVariant
      })))
    }),
    document,
    languageEvidenceProfiles: Object.freeze(languageEvidenceProfiles),
    scriptProfiles: Object.freeze(scriptProfiles),
    punctuationProfiles: Object.freeze(punctuationProfiles),
    characterNgramEvidenceProfiles: Object.freeze(characterNgramEvidenceProfiles),
    morphologyProfiles: Object.freeze(morphologyProfiles),
    syntaxProfiles: Object.freeze(syntaxProfiles),
    grammaticalRelationProfiles: Object.freeze(grammaticalRelationProfiles),
    semanticContextProfiles: Object.freeze(semanticContextProfiles),
    semanticRelationProfiles: Object.freeze(semanticRelationProfiles),
    pragmaticsProfiles: Object.freeze(pragmaticsProfiles),
    interpretationProfiles: Object.freeze(interpretationProfiles),
    segmentation: Object.freeze({
      grapheme: grapheme as CanonicalDocumentLanguageSegmentationResult,
      word: word as CanonicalDocumentLanguageSegmentationResult,
      sentence: sentence as CanonicalDocumentLanguageSegmentationResult
    }),
    capabilities: CAPABILITIES,
    warnings: Object.freeze([...warnings]),
    limitations: LIMITATIONS
  });
}


/**
 * Public API boundary: callers may provide proxies or accessors rather than
 * plain JSON objects. Keep unexpected property-access failures inside the
 * discriminated result contract and never echo untrusted exception messages.
 */
export function processLanguageDocument(input: unknown): LanguageDocumentRuntimeResult {
  try {
    return processLanguageDocumentUnchecked(input);
  } catch {
    return failure(
      "rejected",
      "runtime-processing-failed",
      "El runtime no pudo leer o procesar de forma segura la entrada proporcionada.",
      "internal"
    );
  }
}


/**
 * Bounded multi-document entry point for running the 30-language runtime in
 * one ordered call. Each document is still validated and processed through
 * processLanguageDocument; one bad document never prevents later documents
 * from receiving an independent result.
 */
export const LANGUAGE_DOCUMENT_RUNTIME_BATCH_SCHEMA_VERSION = "1.2.0" as const;
export const MAX_LANGUAGE_DOCUMENT_RUNTIME_BATCH_DOCUMENTS = 30;

export type LanguageDocumentRuntimeBatchCoveragePolicy =
  | "submitted-documents"
  | "all-30-base-languages-exactly-once";

export interface LanguageDocumentRuntimeBatchOptions {
  /** Default: submitted-documents. Strict mode requires exactly one processed document per base language. */
  readonly coveragePolicy?: LanguageDocumentRuntimeBatchCoveragePolicy;
}

export type LanguageDocumentRuntimeBatchLexicalStrategy =
  | "orthographic-candidate"
  | "approved-first-party-lexicon"
  | "no-approved-lexicon"
  | "mixed"
  | "not-applicable";
export type LanguageDocumentRuntimeBatchLexicalStatus =
  | "not-applicable"
  | "no-lexical-content"
  | "candidate-only"
  | "covered"
  | "partial"
  | "unclassified"
  | "mixed";

export interface LanguageDocumentRuntimeBatchLexicalCoverageByLanguage {
  readonly baseLanguage: string;
  readonly strategy: Exclude<LanguageDocumentRuntimeBatchLexicalStrategy, "not-applicable">;
  readonly status: Exclude<LanguageDocumentRuntimeBatchLexicalStatus, "not-applicable">;
  readonly documentCount: number;
  readonly blockLocaleCount: number;
  readonly wordCandidateCount: number;
  readonly unclassifiedLexicalRunCount: number;
  readonly approvedLexiconEntryUses: number;
}

export interface LanguageDocumentRuntimeBatchLexicalCoverage {
  readonly strategy: LanguageDocumentRuntimeBatchLexicalStrategy;
  readonly status: LanguageDocumentRuntimeBatchLexicalStatus;
  readonly documentCount: number;
  readonly blockLocaleCount: number;
  readonly wordCandidateCount: number;
  readonly unclassifiedLexicalRunCount: number;
  readonly approvedLexiconEntryUses: number;
  readonly byBaseLanguage: readonly LanguageDocumentRuntimeBatchLexicalCoverageByLanguage[];
}

export interface LanguageDocumentRuntimeBatchCounts {
  readonly submittedDocuments: number;
  readonly processedDocuments: number;
  readonly completeDocuments: number;
  readonly partialDocuments: number;
  readonly rejectedDocuments: number;
  readonly unavailableDocuments: number;
}

export interface LanguageDocumentRuntimeBatchCoverage {
  /** Base-language tags whose documents returned a structured complete/partial result. */
  readonly processedBaseLanguages: readonly string[];
  readonly missingBaseLanguages: readonly string[];
  readonly processedBaseLanguageCount: number;
  readonly cataloguedBaseLanguageCount: number;
  readonly allBaseLanguagesRepresented: boolean;
  /** Base languages represented by more than one successfully processed document. */
  readonly duplicateBaseLanguages: readonly string[];
}

export interface LanguageDocumentRuntimeBatchItem {
  readonly index: number;
  readonly result: LanguageDocumentRuntimeResult;
}

export interface LanguageDocumentRuntimeBatchSuccess {
  readonly schemaVersion: typeof LANGUAGE_DOCUMENT_RUNTIME_BATCH_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_DOCUMENT_RUNTIME_ENGINE_VERSION;
  readonly operation: "process-language-document-batch";
  readonly status: "complete" | "partial";
  readonly counts: LanguageDocumentRuntimeBatchCounts;
  readonly coverage: LanguageDocumentRuntimeBatchCoverage;
  readonly coveragePolicy: LanguageDocumentRuntimeBatchCoveragePolicy;
  /** True when the selected execution-coverage policy is satisfied; independent of linguistic gold acceptance. */
  readonly coveragePolicySatisfied: boolean;
  readonly lexicalCoverage: LanguageDocumentRuntimeBatchLexicalCoverage;
  readonly results: readonly LanguageDocumentRuntimeBatchItem[];
  readonly limitations: readonly string[];
}

export interface LanguageDocumentRuntimeBatchFailure {
  readonly schemaVersion: typeof LANGUAGE_DOCUMENT_RUNTIME_BATCH_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_DOCUMENT_RUNTIME_ENGINE_VERSION;
  readonly operation: "process-language-document-batch";
  readonly status: "rejected";
  readonly counts: LanguageDocumentRuntimeBatchCounts;
  readonly coverage: LanguageDocumentRuntimeBatchCoverage;
  readonly coveragePolicy: LanguageDocumentRuntimeBatchCoveragePolicy;
  readonly coveragePolicySatisfied: boolean;
  readonly lexicalCoverage: LanguageDocumentRuntimeBatchLexicalCoverage;
  readonly results: readonly [];
  readonly error: {
    readonly code: string;
    readonly message: string;
  };
  readonly limitations: readonly string[];
}

export type LanguageDocumentRuntimeBatchResult =
  | LanguageDocumentRuntimeBatchSuccess
  | LanguageDocumentRuntimeBatchFailure;

const LANGUAGE_DOCUMENT_RUNTIME_BATCH_LIMITATIONS = Object.freeze([
  "Los documentos se procesan en orden y de forma secuencial para mantener límites de memoria y resultados deterministas.",
  "La cobertura 30/30 significa que los 30 idiomas devolvieron un resultado estructurado; no equivale a aceptación lingüística nativa/gold.",
  "La política all-30-base-languages-exactly-once exige 30 documentos procesados, uno por cada idioma base distinto; coveragePolicySatisfied puede ser true aunque el estado lingüístico siga siendo partial.",
  "La cobertura léxica agrega estrategias y resultados por idioma base: candidate-only no equivale a validación nativa; unclassified significa que el texto se conserva sin fronteras léxicas adivinadas.",
  "El lote no detecta ni reasigna idiomas: cada documento conserva su locale explícito y sus límites de procesamiento.",
  "Un documento parcial, rechazado o no disponible no invalida los resultados independientes de los demás documentos."
]);

function resolveLanguageDocumentBatchCoveragePolicy(
  value: unknown
): LanguageDocumentRuntimeBatchCoveragePolicy | null {
  if (!isRecord(value) || !onlyKeys(value, ["coveragePolicy"])) return null;
  const policy = value.coveragePolicy === undefined
    ? "submitted-documents"
    : value.coveragePolicy;
  return policy === "submitted-documents" || policy === "all-30-base-languages-exactly-once"
    ? policy
    : null;
}

interface MutableBatchLexicalCoverage {
  readonly baseLanguage: string;
  readonly strategies: Set<string>;
  readonly statuses: Set<string>;
  readonly documents: Set<number>;
  readonly blocks: Set<string>;
  wordCandidateCount: number;
  unclassifiedLexicalRunCount: number;
  approvedLexiconEntryUses: number;
}

function summarizeBatchLexicalStatus(statuses: ReadonlySet<string>): LanguageDocumentRuntimeBatchLexicalStatus {
  if (statuses.size === 0) return "not-applicable";
  if (statuses.size === 1) return [...statuses][0] as LanguageDocumentRuntimeBatchLexicalStatus;
  return "mixed";
}

function summarizeLanguageDocumentBatchLexicalCoverage(
  items: readonly LanguageDocumentRuntimeBatchItem[]
): LanguageDocumentRuntimeBatchLexicalCoverage {
  const byBase = new Map<string, MutableBatchLexicalCoverage>();
  for (const item of items) {
    if (item.result.status !== "complete" && item.result.status !== "partial") continue;
    for (const block of item.result.segmentation.word.blocks) {
      for (const locale of block.lexicalCoverage?.byLocale ?? []) {
        const resolution = resolveLanguageTag(locale.languageTag);
        if (resolution.status !== "catalogued") continue;
        let current = byBase.get(resolution.baseLanguage);
        if (current === undefined) {
          current = {
            baseLanguage: resolution.baseLanguage,
            strategies: new Set<string>(),
            statuses: new Set<string>(),
            documents: new Set<number>(),
            blocks: new Set<string>(),
            wordCandidateCount: 0,
            unclassifiedLexicalRunCount: 0,
            approvedLexiconEntryUses: 0
          };
          byBase.set(resolution.baseLanguage, current);
        }
        current.strategies.add(locale.strategy);
        current.statuses.add(locale.status);
        current.documents.add(item.index);
        current.blocks.add(item.index + ":" + block.nodeId);
        current.wordCandidateCount += locale.wordCandidateCount;
        current.unclassifiedLexicalRunCount += locale.unclassifiedLexicalRunCount;
        current.approvedLexiconEntryUses += locale.approvedLexiconEntryCount;
      }
    }
  }

  const byBaseLanguage = Object.freeze(
    LANGUAGE_CATALOG.flatMap(language => {
      const current = byBase.get(language.tag);
      if (current === undefined) return [];
      const strategy = current.strategies.size === 1
        ? [...current.strategies][0] as Exclude<LanguageDocumentRuntimeBatchLexicalStrategy, "not-applicable" | "mixed">
        : "mixed" as const;
      return [Object.freeze({
        baseLanguage: language.tag,
        strategy,
        status: summarizeBatchLexicalStatus(current.statuses) as Exclude<LanguageDocumentRuntimeBatchLexicalStatus, "not-applicable">,
        documentCount: current.documents.size,
        blockLocaleCount: current.blocks.size,
        wordCandidateCount: current.wordCandidateCount,
        unclassifiedLexicalRunCount: current.unclassifiedLexicalRunCount,
        approvedLexiconEntryUses: current.approvedLexiconEntryUses
      })];
    })
  );
  const strategies = new Set(byBaseLanguage.map(item => item.strategy));
  const statuses = new Set(byBaseLanguage.map(item => item.status));
  return Object.freeze({
    strategy: byBaseLanguage.length === 0 ? "not-applicable" :
      strategies.size === 1 ? byBaseLanguage[0]!.strategy : "mixed",
    status: summarizeBatchLexicalStatus(statuses),
    documentCount: new Set(byBaseLanguage.flatMap(item => {
      const current = byBase.get(item.baseLanguage);
      return current === undefined ? [] : [...current.documents];
    })).size,
    blockLocaleCount: byBaseLanguage.reduce((total, item) => total + item.blockLocaleCount, 0),
    wordCandidateCount: byBaseLanguage.reduce((total, item) => total + item.wordCandidateCount, 0),
    unclassifiedLexicalRunCount: byBaseLanguage.reduce((total, item) => total + item.unclassifiedLexicalRunCount, 0),
    approvedLexiconEntryUses: byBaseLanguage.reduce((total, item) => total + item.approvedLexiconEntryUses, 0),
    byBaseLanguage
  });
}

function rejectedLanguageDocumentBatch(
  code: string,
  message: string,
  submittedDocuments: number,
  coveragePolicy: LanguageDocumentRuntimeBatchCoveragePolicy = "submitted-documents"
): LanguageDocumentRuntimeBatchFailure {
  const missingBaseLanguages = Object.freeze(LANGUAGE_CATALOG.map(language => language.tag));
  return Object.freeze({
    schemaVersion: LANGUAGE_DOCUMENT_RUNTIME_BATCH_SCHEMA_VERSION,
    engineVersion: LANGUAGE_DOCUMENT_RUNTIME_ENGINE_VERSION,
    operation: "process-language-document-batch",
    status: "rejected",
    coveragePolicy,
    coveragePolicySatisfied: false,
    counts: Object.freeze({
      submittedDocuments,
      processedDocuments: 0,
      completeDocuments: 0,
      partialDocuments: 0,
      rejectedDocuments: 0,
      unavailableDocuments: 0
    }),
    coverage: Object.freeze({
      processedBaseLanguages: Object.freeze([] as string[]),
      missingBaseLanguages,
      processedBaseLanguageCount: 0,
      cataloguedBaseLanguageCount: LANGUAGE_CATALOG.length,
      allBaseLanguagesRepresented: false,
      duplicateBaseLanguages: Object.freeze([] as string[])
    }),
    lexicalCoverage: Object.freeze({
      strategy: "not-applicable",
      status: "not-applicable",
      documentCount: 0,
      blockLocaleCount: 0,
      wordCandidateCount: 0,
      unclassifiedLexicalRunCount: 0,
      approvedLexiconEntryUses: 0,
      byBaseLanguage: Object.freeze([])
    }),
    results: Object.freeze([] as const),
    error: Object.freeze({ code, message }),
    limitations: LANGUAGE_DOCUMENT_RUNTIME_BATCH_LIMITATIONS
  });
}

/**
 * Executes up to 30 documents in a single call; repeated base languages are allowed.
 * Input order is preserved. The batch reports technical language coverage but
 * deliberately does not claim native-speaker or gold-standard acceptance.
 */
export function processLanguageDocumentBatch(
  input: unknown,
  options: LanguageDocumentRuntimeBatchOptions = {}
): LanguageDocumentRuntimeBatchResult {
  try {
    const coveragePolicy = resolveLanguageDocumentBatchCoveragePolicy(options);
    if (coveragePolicy === null) {
      return rejectedLanguageDocumentBatch(
        "invalid-batch-options",
        "La política de cobertura del lote es inválida o contiene propiedades no admitidas.",
        Array.isArray(input) ? input.length : 0
      );
    }
    if (!Array.isArray(input)) {
      return rejectedLanguageDocumentBatch(
        "invalid-batch-input",
        "El lote debe ser una lista de documentos.",
        0,
        coveragePolicy
      );
    }
    const documents: unknown[] = Array.from(input);
    if (documents.length === 0) {
      return rejectedLanguageDocumentBatch(
        "empty-batch",
        "El lote debe contener al menos un documento.",
        0,
        coveragePolicy
      );
    }
    if (documents.length > MAX_LANGUAGE_DOCUMENT_RUNTIME_BATCH_DOCUMENTS) {
      return rejectedLanguageDocumentBatch(
        "batch-document-limit-exceeded",
        "El lote supera el máximo de " + MAX_LANGUAGE_DOCUMENT_RUNTIME_BATCH_DOCUMENTS + " documentos.",
        documents.length,
        coveragePolicy
      );
    }

    const results: LanguageDocumentRuntimeBatchItem[] = [];
    const processedLanguages = new Set<string>();
    const processedLanguageCounts = new Map<string, number>();
    let completeDocuments = 0;
    let partialDocuments = 0;
    let rejectedDocuments = 0;
    let unavailableDocuments = 0;

    for (let index = 0; index < documents.length; index++) {
      const result = processLanguageDocument(documents[index]);
      results.push(Object.freeze({ index, result }));
      if (result.status === "complete") {
        completeDocuments++;
        processedLanguages.add(result.language.baseLanguage);
        processedLanguageCounts.set(
          result.language.baseLanguage,
          (processedLanguageCounts.get(result.language.baseLanguage) ?? 0) + 1
        );
      } else if (result.status === "partial") {
        partialDocuments++;
        processedLanguages.add(result.language.baseLanguage);
        processedLanguageCounts.set(
          result.language.baseLanguage,
          (processedLanguageCounts.get(result.language.baseLanguage) ?? 0) + 1
        );
      } else if (result.status === "rejected") {
        rejectedDocuments++;
      } else {
        unavailableDocuments++;
      }
    }

    const processedBaseLanguages = Object.freeze(
      LANGUAGE_CATALOG.filter(language => processedLanguages.has(language.tag))
        .map(language => language.tag)
    );
    const missingBaseLanguages = Object.freeze(
      LANGUAGE_CATALOG.filter(language => !processedLanguages.has(language.tag))
        .map(language => language.tag)
    );
    const allBaseLanguagesRepresented = missingBaseLanguages.length === 0;
    const duplicateBaseLanguages = Object.freeze(
      LANGUAGE_CATALOG.filter(language => (processedLanguageCounts.get(language.tag) ?? 0) > 1)
        .map(language => language.tag)
    );
    const counts = Object.freeze({
      submittedDocuments: documents.length,
      processedDocuments: completeDocuments + partialDocuments,
      completeDocuments,
      partialDocuments,
      rejectedDocuments,
      unavailableDocuments
    });
    const coveragePolicySatisfied = coveragePolicy === "submitted-documents"
      ? rejectedDocuments === 0 && unavailableDocuments === 0
      : documents.length === LANGUAGE_CATALOG.length &&
        processedBaseLanguages.length === LANGUAGE_CATALOG.length &&
        duplicateBaseLanguages.length === 0 &&
        rejectedDocuments === 0 &&
        unavailableDocuments === 0;
    const status = partialDocuments + rejectedDocuments + unavailableDocuments > 0 ||
      !coveragePolicySatisfied
      ? "partial" as const
      : "complete" as const;
    const lexicalCoverage = summarizeLanguageDocumentBatchLexicalCoverage(results);

    return Object.freeze({
      schemaVersion: LANGUAGE_DOCUMENT_RUNTIME_BATCH_SCHEMA_VERSION,
      engineVersion: LANGUAGE_DOCUMENT_RUNTIME_ENGINE_VERSION,
      operation: "process-language-document-batch",
      status,
      counts,
      coveragePolicy,
      coveragePolicySatisfied,
      coverage: Object.freeze({
        processedBaseLanguages,
        missingBaseLanguages,
        processedBaseLanguageCount: processedBaseLanguages.length,
        cataloguedBaseLanguageCount: LANGUAGE_CATALOG.length,
        allBaseLanguagesRepresented,
        duplicateBaseLanguages
      }),
      lexicalCoverage,
      results: Object.freeze(results),
      limitations: LANGUAGE_DOCUMENT_RUNTIME_BATCH_LIMITATIONS
    });
  } catch {
    return rejectedLanguageDocumentBatch(
      "runtime-batch-processing-failed",
      "El runtime no pudo leer o ejecutar de forma segura el lote proporcionado.",
      0,
      "submitted-documents"
    );
  }
}
