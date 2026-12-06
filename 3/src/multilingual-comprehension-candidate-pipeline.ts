import { createHash } from "node:crypto";
import { NarrativeNeuralEngine, type NarrativeNeuralPrediction, type NarrativeNeuralTask } from "./narrative-neural-engine.js";
import type { DocumentSnapshot, EngineLanguage } from "./contracts.js";
import { resolveMultilingualLocaleContext, type MultilingualLocaleContext } from "./multilingual-locale-context.js";
import {
  understandMultilingualDocument,
  type MultilingualDocumentUnderstandingReport
} from "./multilingual-document-understanding.js";
import {
  analyzeMultilingualMorphosyntaxCandidates,
  type MultilingualMorphosyntaxCandidateAnalysisReport,
  type LinguisticHumanReviewTask
} from "./multilingual-morphosyntax-candidate-analysis.js";
import {
  analyzeMultilingualPragmaticFigurativeCandidates,
  type MultilingualPragmaticFigurativeCandidateAnalysisReport,
  type PragmaticFigurativeHumanReviewTask
} from "./multilingual-pragmatic-figurative-candidate-analysis.js";
import {
  analyzeMultilingualContextualLexicalSenses,
  type MultilingualContextualLexicalSenseAnalysisReport,
  type ContextualLexicalHumanReviewTask
} from "./multilingual-contextual-lexical-sense-analysis.js";
import {
  analyzeMultilingualLexicalRelationCandidates,
  type MultilingualLexicalRelationCandidateAnalysisReport,
  type LexicalRelationHumanReviewTask
} from "./multilingual-lexical-relation-candidate-analysis.js";

export const MULTILINGUAL_COMPREHENSION_CANDIDATE_PIPELINE_VERSION = "0.1.0" as const;

type Language = Exclude<EngineLanguage, "und">;

export type CandidatePipelineModuleStatus = "executed" | "skipped-no-source-drafts";

export interface MultilingualComprehensionCandidatePipelineInput {
  readonly snapshot: DocumentSnapshot;
  readonly localeTag?: string;
  readonly baseUnderstanding?: MultilingualDocumentUnderstandingReport;
  readonly morphosyntaxDrafts?: readonly unknown[];
  readonly pragmaticFigurativeDrafts?: readonly unknown[];
  readonly contextualLexiconDrafts?: readonly unknown[];
  readonly polysemyDrafts?: readonly unknown[];
  readonly lexicalRelationDrafts?: readonly unknown[];
  readonly neuralModel?: NarrativeNeuralEngine;
  readonly neuralTasks?: readonly NarrativeNeuralTask[];
}

export interface MultilingualComprehensionCandidatePipelineReport {
  readonly version: typeof MULTILINGUAL_COMPREHENSION_CANDIDATE_PIPELINE_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: Language;
  readonly variantTag: string;
  readonly localeContext: MultilingualLocaleContext;
  readonly variantSpecificRulesApplied: false;
  readonly productionEligible: false;
  readonly pipelineStatus: "all-candidate-modules-executed" | "partial-candidate-modules-executed";
  readonly semanticResolutionStatus: "candidate-evidence-only-not-confirmed";
  readonly humanValidationStatus: "not-performed";
  readonly idiomaticExpressionCoverage: "no-reviewed-idiom-inventory";
  readonly baseUnderstanding: MultilingualDocumentUnderstandingReport;
  readonly neuralEvidenceScores: Readonly<{
    readonly predictions: readonly { readonly unitId: string; readonly task: NarrativeNeuralTask; readonly prediction: NarrativeNeuralPrediction }[];
    readonly scoredUnitCount: number;
    readonly omittedUnitCount: number;
    readonly status: "advisory-hypotheses-not-confirmed";
  }> | null;
  readonly morphosyntax: MultilingualMorphosyntaxCandidateAnalysisReport | null;
  readonly pragmaticFigurative: MultilingualPragmaticFigurativeCandidateAnalysisReport | null;
  readonly contextualLexicalSenses: MultilingualContextualLexicalSenseAnalysisReport | null;
  readonly lexicalRelations: MultilingualLexicalRelationCandidateAnalysisReport | null;
  readonly moduleCoverage: Readonly<{
    morphosyntax: CandidatePipelineModuleStatus;
    pragmaticFigurative: CandidatePipelineModuleStatus;
    contextualLexicalSenses: CandidatePipelineModuleStatus;
    lexicalRelations: CandidatePipelineModuleStatus;
    executedModuleCount: number;
    availableModuleCount: 4;
  }>;
  readonly humanReviewQueue: Readonly<{
    morphosyntax: readonly LinguisticHumanReviewTask[];
    pragmaticFigurative: readonly PragmaticFigurativeHumanReviewTask[];
    contextualLexicalSenses: readonly ContextualLexicalHumanReviewTask[];
    lexicalRelations: readonly LexicalRelationHumanReviewTask[];
    totalTaskCount: number;
    totalByLanguage: Readonly<Record<string, number>>;
  }>;
  readonly candidateCounts: Readonly<{
    morphologyForms: number;
    morphologyAmbiguities: number;
    syntacticRelationHypotheses: number;
    syntacticDraftAnnotations: number;
    contextualMeaningUnits: number;
    pragmaticReadings: number;
    figurativeReadings: number;
    contextualLexicalSenses: number;
    polysemyGroups: number;
    lexicalSemanticRelations: number;
  }>;
  readonly limitations: readonly string[];
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.trim() === value;
}

function validateInput(input: MultilingualComprehensionCandidatePipelineInput): asserts input is MultilingualComprehensionCandidatePipelineInput & {
  readonly snapshot: DocumentSnapshot & { readonly language: Language };
} {
  const snapshot = input?.snapshot;
  if (!snapshot || typeof snapshot !== "object" ||
      !nonEmpty(snapshot.projectId) || !nonEmpty(snapshot.documentId) ||
      !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string" ||
      typeof snapshot.language !== "string" || snapshot.language === "und" ||
      !["en","zh","es","fr","de","ru","ja","pt","it","ar",
        "ko","nl","hi","bn","ur","tr","pl","sv","fa","id",
        "vi","el","he","uk","ro","cs","th","da","no","ta"].includes(snapshot.language)) {
    throw new TypeError("La tubería requiere un snapshot íntegro de uno de los 30 idiomas.");
  }
  const localeContext = resolveMultilingualLocaleContext({
    language: snapshot.language,
    ...(input.localeTag !== undefined ? { localeTag: input.localeTag } : {})
  });
  if (input.localeTag !== undefined && localeContext.status !== "valid") {
    throw new RangeError("localeTag no pertenece al alcance regional auditado para el idioma base.");
  }
  if (snapshot.text.length > 2_000_000) {
    throw new RangeError("El documento supera el límite de 2.000.000 unidades UTF-16.");
  }
  for (const [name, drafts] of [
    ["morphosyntaxDrafts", input.morphosyntaxDrafts],
    ["pragmaticFigurativeDrafts", input.pragmaticFigurativeDrafts],
    ["contextualLexicalDrafts", input.contextualLexiconDrafts],
    ["polysemyDrafts", input.polysemyDrafts],
    ["lexicalRelationDrafts", input.lexicalRelationDrafts]
  ] as const) {
    if (drafts !== undefined && !Array.isArray(drafts)) {
      throw new TypeError(name + " debe ser una lista.");
    }
  }
  if (input.baseUnderstanding !== undefined) {
    const base = input.baseUnderstanding;
    if (!base || base.version !== "0.1.0" || base.projectId !== snapshot.projectId ||
        base.documentId !== snapshot.documentId || base.revision !== snapshot.revision ||
        base.language !== snapshot.language || base.sourceFormat !== snapshot.sourceFormat ||
        base.integrity?.utf16Length !== snapshot.text.length ||
        base.sourceTextSha256 !== createHash("sha256").update(snapshot.text, "utf8").digest("hex")) {
      throw new RangeError("baseUnderstanding no corresponde al proyecto, documento, revisión e idioma del snapshot.");
    }
  }
  const hasSourceDrafts = Boolean(
    input.morphosyntaxDrafts?.length ||
    input.pragmaticFigurativeDrafts?.length ||
    input.contextualLexiconDrafts?.length ||
    input.polysemyDrafts?.length ||
    input.lexicalRelationDrafts?.length
  );
  if (!hasSourceDrafts) {
    throw new RangeError("La tubería necesita al menos una familia de borradores propios para analizar.");
  }
}

/**
 * Unifies the four candidate analyzers over one exact document snapshot.
 * It exposes all module reports and review queues without promoting evidence
 * to confirmed meaning, gold, human validation or production knowledge.
 *
 * A module is skipped only when its source-draft family was not supplied.
 * Empty/ambiguous evidence remains visible in the individual reports.
 */
export function analyzeMultilingualComprehensionCandidates(
  input: MultilingualComprehensionCandidatePipelineInput
): MultilingualComprehensionCandidatePipelineReport {
  validateInput(input);
  const snapshot = input.snapshot;
  const morphosyntaxDrafts = input.morphosyntaxDrafts ?? [];
  const pragmaticFigurativeDrafts = input.pragmaticFigurativeDrafts ?? [];
  const contextualLexicalDrafts = input.contextualLexiconDrafts ?? [];
  const polysemyDrafts = input.polysemyDrafts ?? [];
  const lexicalRelationDrafts = input.lexicalRelationDrafts ?? [];

  const baseUnderstanding = input.baseUnderstanding ?? understandMultilingualDocument(snapshot);
  const localeContext = resolveMultilingualLocaleContext({
    language: snapshot.language,
    ...(input.localeTag !== undefined ? { localeTag: input.localeTag } : {})
  });
  const neuralEvidenceScores = input.neuralModel ? (() => {
    const tasks = input.neuralTasks ?? Object.keys(input.neuralModel!.exportArtifact().heads) as NarrativeNeuralTask[];
    const units = baseUnderstanding.sentenceUnits.units;
    const selectedUnits = units.slice(0, 100);
    const variant = localeContext.locale?.canonicalTag ?? snapshot.language;
    const predictions = selectedUnits.flatMap(unit => tasks.map(task => ({
      unitId: unit.unitId,
      task,
      prediction: input.neuralModel!.predict(task, unit.evidence.excerpt, 0.55, snapshot.language, variant)
    })));
    return Object.freeze({
      predictions: Object.freeze(predictions),
      scoredUnitCount: selectedUnits.length,
      omittedUnitCount: Math.max(0, units.length - selectedUnits.length),
      status: "advisory-hypotheses-not-confirmed" as const
    });
  })() : null;

  const morphosyntax = morphosyntaxDrafts.length > 0
    ? analyzeMultilingualMorphosyntaxCandidates({ snapshot, drafts: morphosyntaxDrafts })
    : null;

  const pragmaticFigurative = pragmaticFigurativeDrafts.length > 0
    ? analyzeMultilingualPragmaticFigurativeCandidates({ snapshot, drafts: pragmaticFigurativeDrafts })
    : null;

  const contextualLexicalSenses = contextualLexicalDrafts.length + polysemyDrafts.length > 0
    ? analyzeMultilingualContextualLexicalSenses({
        snapshot,
        ...(contextualLexicalDrafts.length > 0 ? { contextualLexiconDrafts: contextualLexicalDrafts } : {}),
        ...(polysemyDrafts.length > 0 ? { polysemyDrafts } : {})
      })
    : null;

  const lexicalRelations = lexicalRelationDrafts.length > 0
    ? analyzeMultilingualLexicalRelationCandidates({ snapshot, drafts: lexicalRelationDrafts })
    : null;

  const executed = [
    morphosyntax !== null,
    pragmaticFigurative !== null,
    contextualLexicalSenses !== null,
    lexicalRelations !== null
  ].filter(Boolean).length;
  const morphosyntaxTasks = morphosyntax?.humanReviewQueue ?? [];
  const pragmaticTasks = pragmaticFigurative?.humanReviewQueue ?? [];
  const contextualTasks = contextualLexicalSenses?.humanReviewQueue ?? [];
  const relationTasks = lexicalRelations?.humanReviewQueue ?? [];
  const taskLanguages: Record<string, number> = {};
  for (const task of [
    ...morphosyntaxTasks,
    ...pragmaticTasks,
    ...contextualTasks,
    ...relationTasks
  ]) {
    taskLanguages[task.language] = (taskLanguages[task.language] ?? 0) + 1;
  }

  return Object.freeze({
    version: MULTILINGUAL_COMPREHENSION_CANDIDATE_PIPELINE_VERSION,
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    language: snapshot.language as Language,
    variantTag: localeContext.locale?.canonicalTag ?? snapshot.language,
    localeContext,
    variantSpecificRulesApplied: false,
    productionEligible: false,
    pipelineStatus: executed === 4
      ? "all-candidate-modules-executed"
      : "partial-candidate-modules-executed",
    semanticResolutionStatus: "candidate-evidence-only-not-confirmed",
    humanValidationStatus: "not-performed",
    idiomaticExpressionCoverage: "no-reviewed-idiom-inventory",
    baseUnderstanding,
    neuralEvidenceScores,
    morphosyntax,
    pragmaticFigurative,
    contextualLexicalSenses,
    lexicalRelations,
    moduleCoverage: Object.freeze({
      morphosyntax: morphosyntax ? "executed" : "skipped-no-source-drafts",
      pragmaticFigurative: pragmaticFigurative ? "executed" : "skipped-no-source-drafts",
      contextualLexicalSenses: contextualLexicalSenses ? "executed" : "skipped-no-source-drafts",
      lexicalRelations: lexicalRelations ? "executed" : "skipped-no-source-drafts",
      executedModuleCount: executed,
      availableModuleCount: 4
    }),
    humanReviewQueue: Object.freeze({
      morphosyntax: Object.freeze([...morphosyntaxTasks]),
      pragmaticFigurative: Object.freeze([...pragmaticTasks]),
      contextualLexicalSenses: Object.freeze([...contextualTasks]),
      lexicalRelations: Object.freeze([...relationTasks]),
      totalTaskCount: morphosyntaxTasks.length + pragmaticTasks.length + contextualTasks.length + relationTasks.length,
      totalByLanguage: Object.freeze({ ...taskLanguages })
    }),
    candidateCounts: Object.freeze({
      morphologyForms: morphosyntax?.counts.morphologyCandidates ?? 0,
      morphologyAmbiguities: morphosyntax?.counts.ambiguousMorphologyGroups ?? 0,
      syntacticRelationHypotheses: morphosyntax?.counts.syntacticRelationCandidates ?? 0,
      syntacticDraftAnnotations: morphosyntax?.counts.syntacticDraftAnnotations ?? 0,
      contextualMeaningUnits: morphosyntax?.counts.contextualMeaningCandidates ?? 0,
      pragmaticReadings: (pragmaticFigurative?.counts.speechActCandidates ?? 0) +
        (pragmaticFigurative?.counts.registerCandidates ?? 0),
      figurativeReadings: pragmaticFigurative?.counts.figurativeCandidates ?? 0,
      contextualLexicalSenses: contextualLexicalSenses?.counts.lexicalSenseOccurrences ?? 0,
      polysemyGroups: contextualLexicalSenses?.counts.polysemyOccurrences ?? 0,
      lexicalSemanticRelations: lexicalRelations?.counts.matchedRelationCandidates ?? 0
    }),
    limitations: Object.freeze([
      "La tubería reúne analizadores candidatos sobre un mismo snapshot; no es una gramática, semántica o comprensión completa de los 30 idiomas.",
      "Cada módulo acepta recursos originales del proyecto en estado candidato; este orquestador no autentica ni eleva las revisiones.",
      "Un módulo omitido significa que sus borradores no se suministraron; no significa ausencia del fenómeno en el documento.",
      "La segmentación de oración es ortográfica aproximada y la detección de formas depende de inventarios explícitos/ejemplos; la flexión y el parseo productivos siguen pendientes.",
      "Las preferencias de sentido y relaciones léxicas permanecen candidatas; los empates y falta de evidencia deben conservarse como ambigüedad o abstención.",
      "No hay inventario de modismos revisado ni interpretación cultural confirmada.",
      "La cola de revisión solicita dos revisores competentes independientes y adjudicación de desacuerdo; ninguna validación humana real se presume.",
      "No se admite ningún resultado automáticamente al producto ni al corpus gold.",
      ...(neuralEvidenceScores ? ["Las salidas neuronales son hipótesis por segmento y tarea; no confirman por sí solas personajes, memoria, hablantes, referentes, eventos, cronología, causalidad ni coherencia."] : [])
    ])
  });
}
