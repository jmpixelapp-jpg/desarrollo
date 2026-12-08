/**
 * RUNTIME-30 — adapter from the project-owned language document runtime
 * to the common specialist-engine evidence contract.
 *
 * Only configured/reviewed resources can yield linguistic candidates. Empty
 * resource sets produce explicit abstention diagnostics, never invented parses.
 */
import { MAX_LANGUAGE_PRAGMATICS_CONTEXT_WINDOW_UNITS } from "./language-pragmatics.js";
import {
  trainRuntime30SpecialistCorpusProfiles,
  type Runtime30SpecialistCorpusTrainingResult,
  type Runtime30SpecialistTrainingLayer,
} from "./runtime30-specialist-corpus-training.js";
import { resolveLanguageTag } from "./language-catalog.js";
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
  /** Private corpus-pretraining checkpoint. Its features remain provisional, never gold parses. */
  readonly corpusPretraining?: Runtime30SpecialistCorpusTrainingResult;
  /** SHA-256 of the private checkpoint artifact, when supplied by the loader. */
  readonly corpusPretrainingSha256?: string;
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
  readonly #corpusPretraining: Runtime30SpecialistCorpusTrainingResult | undefined;
  readonly #corpusPretrainingSha256: string | undefined;
  #requestSequence = 0;

  constructor(options: Runtime30LanguageSpecialistEngineOptions = {}) {
    this.#resources = options.resources ?? {};
    this.#runtime = options.runtime ?? processLanguageDocument;
    this.#projectId = options.projectId ?? "runtime30-specialist";
    this.#documentIdPrefix = options.documentIdPrefix ?? "analysis";
    this.#corpusPretraining = options.corpusPretraining;
    if (options.corpusPretrainingSha256 !== undefined &&
        !/^[a-f0-9]{64}$/i.test(options.corpusPretrainingSha256)) {
      throw new TypeError("Specialist corpus checkpoint SHA-256 must be a 64-character hexadecimal digest.");
    }
    this.#corpusPretrainingSha256 = options.corpusPretrainingSha256?.toLowerCase();
  }

  async analyze(request: Runtime30EngineRequest): Promise<Runtime30EngineResponse> {
    const requested = new Set(request.requestedLayers);
    const supportedRequestedLayers = PROFILE_LAYERS.some(item => requested.has(item.layer)) ||
      requested.has("idioms") || requested.has("cultural-pragmatics");
    if (!supportedRequestedLayers) {
      return {
        engine: "linguistic-specialist",
        engineVersion: "language-document-runtime@not-invoked",
        evidence: [],
        diagnostics: ["No linguistic-specialist layer was requested; specialist parsing was skipped."],
      };
    }
    const requestSequence = ++this.#requestSequence;
    // These two Norwegian written-standard tags are explicit project aliases
    // for the shared Norwegian base profile; no general locale fallback is allowed.
    const specialistAliases: Readonly<Record<string, string>> = {
      "nb": "no",
      "nb-no": "no",
      "nn": "no",
      "nn-no": "no",
    };
    const explicitAlias = specialistAliases[request.languageTag.toLowerCase()];
    const normalizedLanguageTag = explicitAlias ?? request.languageTag;
    const language = resolveLanguageTag(normalizedLanguageTag);
    // resolveLanguageTag is case-insensitive by design; this engine contract is
    // stricter and accepts only canonical catalogue spelling, except listed aliases.
    if (language.status !== "catalogued" ||
        (!explicitAlias && language.canonicalTag !== request.languageTag)) {
      return {
        engine: "linguistic-specialist",
        engineVersion: "language-document-runtime@not-invoked",
        evidence: [],
        diagnostics: ["Specialist analysis abstained: requested language tag is not an exact canonical RUNTIME-30 catalogue entry."],
      };
    }
    const contextBefore = request.contextBefore ?? "";
    const contextAfter = request.contextAfter ?? "";
    const combinedText = contextBefore + request.text + contextAfter;
    const contextAccepted = combinedText.length <= MAX_LANGUAGE_PRAGMATICS_CONTEXT_WINDOW_UNITS;
    const analysisText = contextAccepted ? combinedText : request.text;
    const targetStartUtf16 = contextAccepted ? contextBefore.length : 0;
    const targetEndUtf16 = targetStartUtf16 + request.text.length;
    const bytes = new TextEncoder().encode(analysisText);
    const distributionalEvidence = this.#corpusPretraining
      ? this.#buildDistributionalEvidence(request, requestSequence, "corpus-pretraining")
      : [];
    const result = this.#runtime({
      ...this.#resources,
      projectId: this.#projectId,
      documentId: this.#documentIdPrefix + "-" + requestSequence + "-" + analysisText.length,
      revision: 1,
      fileName: "runtime30-analysis.txt",
      bytes,
      languageTag: language.canonicalTag,
    });
    if (result.status === "rejected" || result.status === "unavailable") {
      const failure = result as LanguageDocumentRuntimeFailure;
      // A parser abstention must not erase independently computed, hash-matched
      // corpus co-occurrence observations. These remain provisional and are
      // explicitly not promoted to reviewed linguistic analyses.
      const distributional = distributionalEvidence.map(item => ({
        ...item,
        engineVersion: failure.engineVersion + "+corpus-pretraining@" + (this.#corpusPretraining?.schema ?? "unknown"),
      }));
      return {
        engine: "linguistic-specialist",
        engineVersion: failure.engineVersion,
        evidence: distributional,
        // Runtime error messages may echo source fragments; expose only the stable error code.
        diagnostics: [
          failure.error.code + ": analysis rejected; details withheld to protect source text.",
          ...(distributional.length > 0
            ? ["Reviewed linguistic parsing abstained; provisional corpus distributional observations are reported separately."]
            : []),
        ],
      };
    }
    const complete = result as LanguageDocumentRuntimeComplete;

    const evidence: Runtime30Evidence[] = [];
    for (const descriptor of PROFILE_LAYERS) {
      if (!requested.has(descriptor.layer)) continue;
      const profiles = complete[descriptor.key] as readonly {
        readonly nodeId: string;
        readonly startUtf16: number;
        readonly endUtf16: number;
        readonly analysis: { readonly status: string };
      }[];
      const targetProfiles = profiles.filter(profile => profile.startUtf16 < targetEndUtf16 && profile.endUtf16 > targetStartUtf16);
      if (targetProfiles.length === 0) {
        evidence.push({
          evidenceId: "specialist:" + descriptor.layer + ":unavailable:" + request.languageTag + ":" + requestSequence,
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
      for (let index = 0; index < targetProfiles.length; index++) {
        const profile = targetProfiles[index];
        if (!profile) continue;
        evidence.push({
          evidenceId: "specialist:" + descriptor.layer + ":" + requestSequence + ":" + profile.nodeId + ":" + index + ":" + profile.startUtf16,
          engine: "linguistic-specialist",
          engineVersion: complete.engineVersion,
          languageTag: request.languageTag,
          layer: descriptor.layer,
          status: statusForAnalysis(profile.analysis.status),
          span: {start:Math.max(profile.startUtf16,targetStartUtf16)-targetStartUtf16,end:Math.min(profile.endUtf16,targetEndUtf16)-targetStartUtf16},
          payload: profile.analysis,
          scoreMeaning: "resource-backed rule/lexicon analysis status; not a calibrated probability",
          sourceKind: "project-owned",
          provenance: ["language-document-runtime@" + complete.engineVersion, profile.nodeId],
          ...(profile.analysis.status === "unavailable" ? {abstentionReason:"No reviewed resource produced an analysis."} : {}),
        });
      }
    }
    const pragmaticsProfiles = complete.pragmaticsProfiles.filter(profile =>
      profile.startUtf16 < targetEndUtf16 && profile.endUtf16 > targetStartUtf16
    );
    for (const layer of ["idioms", "cultural-pragmatics"] as const) {
      if (!requested.has(layer)) continue;
      if (pragmaticsProfiles.length === 0) {
        evidence.push({
          evidenceId: "specialist:" + layer + ":unavailable:" + request.languageTag + ":" + requestSequence,
          engine: "linguistic-specialist",
          engineVersion: complete.engineVersion,
          languageTag: request.languageTag,
          layer,
          status: "unavailable",
          payload: {status:"unavailable",reason:"no-reviewed-exact-locale-idiom-or-cultural-pragmatics-resource"},
          scoreMeaning: "explicit resource availability state; not a linguistic judgment",
          sourceKind: "project-owned",
          provenance: ["language-document-runtime@" + complete.engineVersion],
          abstentionReason: "No reviewed exact-locale idiom or cultural-pragmatics profile is available.",
        });
        continue;
      }
      for (const profile of pragmaticsProfiles) {
        const analysis = profile.analysis;
        const overlapStart = Math.max(profile.startUtf16,targetStartUtf16);
        const overlapEnd = Math.min(profile.endUtf16,targetEndUtf16);
        const occurrences = analysis.status === "complete" || analysis.status === "partial"
          ? analysis.occurrences.filter(occurrence =>
              occurrence.startUtf16 < overlapEnd && occurrence.endUtf16 > overlapStart
            )
          : [];
        const matches = occurrences.filter(occurrence => occurrence.candidates.some(candidate =>
          layer === "idioms"
            ? candidate.patternType === "idiom" || candidate.patternType === "figurative-expression"
            : Boolean(candidate.culturalNote) || candidate.register === "region-marked"
        ));
        const provenance = new Set<string>(["language-document-runtime@" + complete.engineVersion,profile.nodeId]);
        for (const occurrence of matches) for (const candidate of occurrence.candidates) {
          if (layer === "idioms" && candidate.patternType !== "idiom" && candidate.patternType !== "figurative-expression") continue;
          if (layer === "cultural-pragmatics" && !candidate.culturalNote && candidate.register !== "region-marked") continue;
          provenance.add(candidate.provenance.resourceId);
          provenance.add(candidate.provenance.resourceSha256);
          provenance.add(candidate.provenance.sourceReference);
          provenance.add(candidate.provenance.reviewEvidenceReference);
          provenance.add(candidate.provenance.reviewedAt);
          for (const reviewer of candidate.provenance.reviewerReferences) provenance.add(reviewer);
        }
        const unavailable = analysis.status === "unavailable";
        evidence.push({
          evidenceId: "specialist:" + layer + ":" + requestSequence + ":" + profile.nodeId + ":" + profile.sentenceIndex,
          engine: "linguistic-specialist",
          engineVersion: complete.engineVersion,
          languageTag: request.languageTag,
          layer,
          status: unavailable ? "unavailable" : "candidate",
          span: {start:overlapStart-targetStartUtf16,end:overlapEnd-targetStartUtf16},
          payload: {
            status: analysis.status,
            matchCount: matches.length,
            occurrences: matches,
            coverage: analysis.status === "complete" || analysis.status === "partial" ? analysis.coverage : null,
            culturalNotes: layer === "cultural-pragmatics"
              ? matches.flatMap(occurrence => occurrence.candidates.map(candidate => candidate.culturalNote).filter((note): note is string => typeof note === "string" && note.length > 0))
              : [],
            interpretationScope: layer === "idioms"
              ? "reviewed idiom/figurative-expression patterns with sentence context"
              : "explicit source-backed cultural notes and region-marked register only; never a universal claim about a community"
          },
          scoreMeaning: "exact-locale reviewed expression and context evidence; not a calibrated probability",
          sourceKind: "project-owned",
          provenance: [...provenance],
          ...(unavailable ? {abstentionReason:"The exact-locale idiom/pragmatics resource is unavailable."} : {}),
        });
      }
    }
    // Corpus pretraining is consumed only as hash-matched distributional evidence.
    // It cannot create reviewed parses, resolve contradictions, or become "supported".
    if (this.#corpusPretraining) {
      evidence.push(...distributionalEvidence.map(item => ({
        ...item,
        engineVersion: complete.engineVersion + "+corpus-pretraining@" + (this.#corpusPretraining?.schema ?? "unknown"),
      })));
    }
    const diagnostics = [
      ...complete.warnings,
      ...complete.limitations,
      ...(!contextAccepted ? ["External context was omitted because the combined context window exceeded the configured UTF-16 limit."] : []),
      ...((contextBefore.length > 0 || contextAfter.length > 0) ? ["Caller-supplied context is interpreted as belonging to the exact requested languageTag; mixed-locale context is not detected automatically."] : []),
      ...(evidence.length === 0 || evidence.every(item => item.status === "unavailable") ? ["Requested linguistic layers have no reviewed matching resource; explicit abstentions are preserved."] : []),
    ];
    return {
      engine: "linguistic-specialist",
      engineVersion: complete.engineVersion,
      evidence,
      diagnostics,
    };
  }

  #buildDistributionalEvidence(
    request: Runtime30EngineRequest,
    requestSequence: number,
    runtimeVersion: string,
  ): Runtime30Evidence[] {
    const checkpoint = this.#corpusPretraining;
    if (!checkpoint) return [];
    const requested = new Set(request.requestedLayers);
    const aliases: Readonly<Record<string, string>> = {
      "nb": "no",
      "nb-no": "no",
      "nn": "no",
      "nn-no": "no",
    };
    const explicitAlias = aliases[request.languageTag.toLowerCase()];
    const normalizedTag = explicitAlias ?? request.languageTag;
    const resolution = resolveLanguageTag(normalizedTag);
    if (resolution.status !== "catalogued" ||
        (!explicitAlias && resolution.canonicalTag !== request.languageTag)) return [];
    const baseLanguageTag = resolution.baseLanguage;
    const canonicalRequestedTag = explicitAlias ? request.languageTag : request.languageTag;
    // Resolve aliases through the curated catalogue (e.g. nb/nn -> no).
    // Never borrow a sibling regional profile: only exact locale or canonical base.
    const profile = checkpoint.languages.find(item => item.languageTag === canonicalRequestedTag)
      ?? checkpoint.languages.find(item => item.languageTag === baseLanguageTag);
    if (!profile) return [];
    const profileResolution = profile.languageTag === canonicalRequestedTag
      ? "exact-locale"
      : "base-language-fallback";
    const observed = trainRuntime30SpecialistCorpusProfiles([{
      sourceId: "runtime-inference",
      languageTag: profile.languageTag,
      text: request.text,
    }]);
    const observedLanguage = observed.languages[0];
    if (!observedLanguage) return [];
    const layers: readonly Runtime30SpecialistTrainingLayer[] = [
      "morphology", "syntax", "grammatical-relations", "semantics",
      "semantic-relations", "pragmatics", "cultural-pragmatics", "idioms", "ambiguity",
    ];
    const output: Runtime30Evidence[] = [];
    for (const layer of layers) {
      if (!requested.has(layer)) continue;
      const stored = profile.layers[layer];
      const current = observedLanguage.layers[layer];
      const storedHashes = new Set(stored.features.map(item => item.keyHash));
      const matches = current.features.filter(item => storedHashes.has(item.keyHash));
      const status: Runtime30Evidence["status"] = matches.length > 0 ? "candidate" : "abstained";
      output.push({
        evidenceId: "specialist:distributional:" + layer + ":" + requestSequence,
        engine: "linguistic-specialist",
        engineVersion: runtimeVersion + "+corpus-pretraining@" + checkpoint.schema,
        languageTag: request.languageTag,
        layer,
        status,
        payload: {
          evidenceKind: "self-supervised-distributional-observation",
          profileLanguageTag: profile.languageTag,
          profileResolution,
          matchedFeatureCount: matches.length,
          inputFeatureCount: current.features.length,
          profileFeatureCount: stored.features.length,
          profileSourceCount: profile.sourceCount,
          profileDocumentCount: profile.documentCount,
          featureHashes: matches.map(item => item.keyHash),
          interpretation: "Unlabelled corpus co-occurrence only; not a morphology, syntax, semantic, pragmatic, idiom or cultural parse.",
          scoreCalibrated: false,
        },
        scoreMeaning: "count of matching SHA-256 feature keys; not a probability, correctness score, or linguistic confidence",
        sourceKind: "authorized-statistical-profile",
        resourceVersion: checkpoint.schema,
        provenance: [
          "authorized-CC0-or-public-domain-corpus-pretraining",
          "profile-language:" + profile.languageTag,
          "profile-resolution:" + profileResolution,
          ...(this.#corpusPretrainingSha256 ? ["checkpoint-sha256:" + this.#corpusPretrainingSha256] : []),
        ],
        uncertainty: "Distributional matches are provisional candidates and must not resolve contradictions or be promoted to reviewed linguistic facts.",
        ...(matches.length === 0 ? {abstentionReason:"No feature hash matched the selected private corpus profile."} : {}),
      });
    }
    return output;
  }
}
