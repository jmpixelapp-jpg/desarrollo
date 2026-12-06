/**
 * RUNTIME-30 — statistical engine adapter for the private hashed n-gram profile.
 * Scores orthographic evidence only; it never assigns a language or confidence.
 */
import { resolveLanguageTag } from "./language-catalog.js";
import {
  createCharacterNgramProfileJsonScorer,
  DEFAULT_CHARACTER_NGRAM_EVIDENCE_TEXT_UNITS,
  type CharacterNgramProfileScorerSession,
} from "./character-ngram-profile-evidence.js";
import type {
  Runtime30EngineRequest,
  Runtime30EngineResponse,
  Runtime30StatisticalEngine,
} from "./language-engine-contracts.js";

export interface Runtime30StatisticalProfileEngineOptions {
  readonly profileJson: string;
  readonly profileSha256: string;
  readonly projectId?: string;
  readonly documentId?: string;
  readonly revision?: number;
}

export class Runtime30CharacterNgramStatisticalEngine implements Runtime30StatisticalEngine {
  readonly kind = "statistical" as const;
  readonly #session: CharacterNgramProfileScorerSession;
  readonly #projectId: string;
  readonly #documentId: string;
  readonly #revision: number;
  #requestSequence = 0;

  constructor(options: Runtime30StatisticalProfileEngineOptions) {
    const session = createCharacterNgramProfileJsonScorer({
      profileJson: options.profileJson,
      profileSha256: options.profileSha256,
    });
    if (session.status !== "ready") {
      throw new Error("Statistical profile rejected: " + session.error.code);
    }
    this.#session = session;
    this.#projectId = options.projectId ?? "runtime30";
    this.#documentId = options.documentId ?? "runtime30-live-document";
    this.#revision = options.revision ?? 1;
  }

  async analyze(request: Runtime30EngineRequest): Promise<Runtime30EngineResponse> {
    const language = resolveLanguageTag(request.languageTag);
    if (language.status !== "catalogued" || language.canonicalTag !== request.languageTag) {
      return {
        engine: "statistical",
        engineVersion: this.#session.profile.schemaVersion,
        evidence: [],
        diagnostics: ["Statistical scoring abstained: requested language tag is not an exact catalogued RUNTIME-30 tag."],
      };
    }
    if (!request.requestedLayers.includes("orthography")) {
      return {
        engine: "statistical",
        engineVersion: this.#session.profile.schemaVersion,
        evidence: [],
        diagnostics: ["Orthography was not requested; statistical profile scoring was skipped."],
      };
    }
    const requestSequence = ++this.#requestSequence;
    // Statistical orthographic evidence is a document-level likelihood task,
    // not next-character prediction: both adjacent contexts may contribute.
    // The caller supplies context only for the same requested locale.
    const contextBefore = request.contextBefore ?? "";
    const contextAfter = request.contextAfter ?? "";
    const scoringText = contextBefore + request.text + contextAfter;
    if (scoringText.length > DEFAULT_CHARACTER_NGRAM_EVIDENCE_TEXT_UNITS) {
      return {
        engine: "statistical",
        engineVersion: this.#session.profile.schemaVersion,
        evidence: [],
        diagnostics: ["Statistical scoring abstained: text and surrounding context exceed the configured statistical evidence text limit."],
      };
    }
    const result = this.#session.scoreBlock({
      projectId: this.#projectId,
      documentId: this.#documentId,
      revision: this.#revision,
      blockId: "runtime30-analysis-block",
      startUtf16: 0,
      text: scoringText,
    });
    if (result.status === "rejected") {
      return {
        engine: "statistical",
        engineVersion: this.#session.profile.schemaVersion,
        evidence: [],
        diagnostics: ["Statistical evidence rejected: " + result.error.code],
      };
    }
    const top = result.candidates[0];
    const requestedBase = language.baseLanguage;
    const requestedIndex = result.candidates.findIndex(candidate => candidate.baseLanguage === requestedBase);
    const requestedCandidate = requestedIndex < 0 ? undefined : result.candidates[requestedIndex];
    return {
      engine: "statistical",
      engineVersion: this.#session.profile.schemaVersion,
      evidence: top ? [{
        evidenceId: "statistical-ngram:" + request.languageTag + ":" + requestSequence + ":" + request.text.length,
        engine: "statistical",
        engineVersion: this.#session.profile.schemaVersion,
        languageTag: request.languageTag,
        layer: "orthography",
        status: "candidate",
        payload: {
          candidates: result.candidates,
          requestedLanguage: {
            baseLanguage: requestedBase ?? null,
            rank: requestedIndex < 0 ? null : requestedIndex + 1,
            logLikelihoodScore: requestedCandidate?.logLikelihoodScore ?? null,
            includedInCandidateSet: requestedIndex >= 0,
          },
          profileLanguageCount: result.profile.languageCount,
          profileManifestSha256: result.profile.manifestSha256,
          contextualScoring: {
            used: contextBefore.length > 0 || contextAfter.length > 0,
            contextBeforeLengthUtf16: contextBefore.length,
            targetLengthUtf16: request.text.length,
            contextAfterLengthUtf16: contextAfter.length,
            totalScoredLengthUtf16: scoringText.length,
            policy: "both adjacent contexts contribute to orthographic likelihood; no raw context is returned",
          },
          calibrated: false,
          languageAssignmentProduced: false,
        },
        ...(top.logLikelihoodScore === null ? {} : { score: top.logLikelihoodScore }),
        scoreMeaning: "weighted mean log-likelihood of hashed Unicode character n-grams; not a probability or calibrated confidence",
        sourceKind: "authorized-statistical-profile",
        provenance: [result.profile.modelSha256, result.profile.manifestSha256],
      }] : [],
      diagnostics: [...result.warnings],
    };
  }
}
