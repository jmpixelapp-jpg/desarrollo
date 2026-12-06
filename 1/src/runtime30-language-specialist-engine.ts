/**
 * RUNTIME-30 — adapter from the project-owned language document runtime
 * to the common specialist-engine evidence contract.
 *
 * Only configured/reviewed resources can yield linguistic candidates. Empty
 * resource sets produce explicit abstention diagnostics, never invented parses.
 */
import {
  processLanguageDocument,
  type LanguageDocumentRuntimeInput,
  type LanguageDocumentRuntimeComplete,
  type LanguageDocumentRuntimeFailure,
  type LanguageDocumentRuntimeResult,
} from "./language-document-runtime.js";
import type {
  Runtime30EngineRequest,
  Runtime30EngineResponse,
  Runtime30Evidence,
  Runtime30Layer,
  Runtime30LinguisticSpecialistEngine,
} from "./language-engine-contracts.js";

type RuntimeResourceOptions = Partial<Pick<LanguageDocumentRuntimeInput,
  | "approvedLexiconEntries"
  | "approvedMorphologyEntries"
  | "approvedMorphologyParadigmRules"
  | "approvedSyntaxEntries"
  | "approvedSemanticContextEntries"
  | "approvedSemanticRelationEntries"
  | "approvedPragmaticsEntries"
  | "limits"
>>;

export interface Runtime30LanguageSpecialistEngineOptions {
  readonly resources?: RuntimeResourceOptions;
  readonly runtime?: (input: LanguageDocumentRuntimeInput) => LanguageDocumentRuntimeResult;
  readonly projectId?: string;
  readonly documentIdPrefix?: string;
}

const PROFILE_LAYERS: readonly {
  readonly key: keyof Pick<LanguageDocumentRuntimeComplete,
    "morphologyProfiles" | "syntaxProfiles" | "grammaticalRelationProfiles" |
    "semanticContextProfiles" | "semanticRelationProfiles" | "pragmaticsProfiles" | "interpretationProfiles">;
  readonly layer: Runtime30Layer;
}[] = [
  {key:"morphologyProfiles",layer:"morphology"},
  {key:"syntaxProfiles",layer:"syntax"},
  {key:"grammaticalRelationProfiles",layer:"grammatical-relations"},
  {key:"semanticContextProfiles",layer:"semantics"},
  {key:"semanticRelationProfiles",layer:"semantic-relations"},
  {key:"pragmaticsProfiles",layer:"pragmatics"},
  {key:"interpretationProfiles",layer:"ambiguity"},
];

function statusForAnalysis(status: string): Runtime30Evidence["status"] {
  if (status === "complete" || status === "partial") return "candidate";
  return "unavailable";
}

export class Runtime30LanguageDocumentSpecialistEngine implements Runtime30LinguisticSpecialistEngine {
  readonly kind = "linguistic-specialist" as const;
  readonly #resources: RuntimeResourceOptions;
  readonly #runtime: (input: LanguageDocumentRuntimeInput) => LanguageDocumentRuntimeResult;
  readonly #projectId: string;
  readonly #documentIdPrefix: string;

  constructor(options: Runtime30LanguageSpecialistEngineOptions = {}) {
    this.#resources = options.resources ?? {};
    this.#runtime = options.runtime ?? processLanguageDocument;
    this.#projectId = options.projectId ?? "runtime30-specialist";
    this.#documentIdPrefix = options.documentIdPrefix ?? "analysis";
  }

  async analyze(request: Runtime30EngineRequest): Promise<Runtime30EngineResponse> {
    const bytes = new TextEncoder().encode(request.text);
    const result = this.#runtime({
      ...this.#resources,
      projectId: this.#projectId,
      documentId: this.#documentIdPrefix + "-" + request.text.length,
      revision: 1,
      fileName: "runtime30-analysis.txt",
      bytes,
      languageTag: request.languageTag,
    });
    if (result.status === "rejected" || result.status === "unavailable") {
      const failure = result as LanguageDocumentRuntimeFailure;
      return {
        engine: "linguistic-specialist",
        engineVersion: failure.engineVersion,
        evidence: [],
        diagnostics: [failure.error.code + ": " + failure.error.message],
      };
    }
    const complete = result as LanguageDocumentRuntimeComplete;

    const requested = new Set(request.requestedLayers);
    const evidence: Runtime30Evidence[] = [];
    for (const descriptor of PROFILE_LAYERS) {
      if (!requested.has(descriptor.layer)) continue;
      const profiles = complete[descriptor.key] as readonly {
        readonly nodeId: string;
        readonly startUtf16: number;
        readonly endUtf16: number;
        readonly analysis: { readonly status: string };
      }[];
      if (profiles.length === 0) {
        evidence.push({
          evidenceId: "specialist:" + descriptor.layer + ":unavailable:" + request.languageTag,
          engine: "linguistic-specialist",
          engineVersion: complete.engineVersion,
          languageTag: request.languageTag,
          layer: descriptor.layer,
          status: "unavailable",
          payload: {status:"unavailable",reason:"no-reviewed-resource-or-matching-analysis"},
          scoreMeaning: "explicit resource availability state; not a linguistic judgment",
          sourceKind: "project-owned",
          provenance: ["language-document-runtime@" + complete.engineVersion],
          abstentionReason: "No reviewed resource or matching analysis is available for this requested layer.",
        });
        continue;
      }
      for (let index = 0; index < profiles.length; index++) {
        const profile = profiles[index];
        if (!profile) continue;
        evidence.push({
          evidenceId: "specialist:" + descriptor.layer + ":" + profile.nodeId + ":" + index,
          engine: "linguistic-specialist",
          engineVersion: complete.engineVersion,
          languageTag: request.languageTag,
          layer: descriptor.layer,
          status: statusForAnalysis(profile.analysis.status),
          span: {start:profile.startUtf16,end:profile.endUtf16},
          payload: profile.analysis,
          scoreMeaning: "resource-backed rule/lexicon analysis status; not a calibrated probability",
          sourceKind: "project-owned",
          provenance: ["language-document-runtime@" + complete.engineVersion, profile.nodeId],
          ...(profile.analysis.status === "unavailable" ? {abstentionReason:"No reviewed resource produced an analysis."} : {}),
        });
      }
    }
    const diagnostics = [
      ...complete.warnings,
      ...complete.limitations,
      ...(evidence.length === 0 || evidence.every(item => item.status === "unavailable") ? ["Requested linguistic layers have no reviewed matching resource; explicit abstentions are preserved."] : []),
    ];
    return {
      engine: "linguistic-specialist",
      engineVersion: complete.engineVersion,
      evidence,
      diagnostics,
    };
  }
}
