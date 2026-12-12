import type { NarrativeNeuralExample, NarrativeNeuralTask } from "./narrative-neural-engine.js";
import { NARRATIVE_NEURAL_SEQUENCE_TASKS, NarrativeNeuralSequenceEngine } from "./narrative-neural-sequence-engine.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

export const NARRATIVE_NEURAL_HUMAN_GOLD_MAX_MISSING_SEQUENCE_INDEX_PREVIEW = 10_000 as const;

export interface IndependentHumanNarrativeAnnotation {
  readonly annotatorId: string;
  readonly annotatorType: "human";
  readonly independent: true;
  readonly label: string;
}

export interface HumanNarrativeAdjudication {
  readonly adjudicatorId: string;
  readonly adjudicatorType: "human";
  readonly decision: string;
  readonly rationale: string;
}

export interface IndependentHumanGoldRecord {
  readonly documentId: string;
  readonly example: NarrativeNeuralExample;
  readonly annotations: readonly IndependentHumanNarrativeAnnotation[];
  readonly adjudication?: HumanNarrativeAdjudication;
}

export interface HumanGoldAgreement {
  readonly examples: number;
  readonly observedAgreement: number | null;
  readonly expectedAgreement: number | null;
  readonly cohenKappa: number | null;
  readonly reviewerPairCount: number;
}

export interface NarrativeNeuralHumanGoldNarrativeCoverage {
  readonly documents: number;
  readonly completeDocuments: number;
  readonly incompleteDocuments: number;
  readonly byDocument: Readonly<Record<string, {
    readonly submittedTasks: readonly NarrativeNeuralTask[];
    readonly acceptedTasks: readonly NarrativeNeuralTask[];
    readonly missingTasks: readonly NarrativeNeuralTask[];
    readonly complete: boolean;
  }>>;
}

export interface NarrativeNeuralHumanGoldContinuityCoverage {
  readonly groups: number;
  readonly recordsWithContinuity: number;
  readonly recordsWithoutContinuity: number;
  readonly multiChapterGroups: number;
  /** Groups with indices starting at zero and no internal gaps. */
  readonly completeFromStartGroups: number;
  /** Groups that omit one or more indices between observed chapters. */
  readonly groupsWithInternalGaps: number;
  /** Groups whose first observed chapter index is greater than zero. */
  readonly groupsNotStartingAtZero: number;
  /** Groups that are not continuous from chapter index zero. */
  readonly groupsWithIncompleteCoverage: number;
  /** Maximum number of internal missing indexes retained across the whole report. */
  readonly missingSequenceIndexPreviewLimit: typeof NARRATIVE_NEURAL_HUMAN_GOLD_MAX_MISSING_SEQUENCE_INDEX_PREVIEW;
  readonly maximumObservedSequenceIndex: number | null;
  readonly byContinuityId: Readonly<Record<string, {
    readonly documents: number;
    readonly records: number;
    readonly acceptedRecords: number;
    readonly sequenceIndexes: readonly number[];
    /** Preview of internal gaps, bounded by input record count. */
    readonly missingSequenceIndexes: readonly number[];
    readonly missingSequenceIndexesTruncated: boolean;
    /** Number of chapter indexes before the first observed chapter. */
    readonly missingPrefixLength: number;
    readonly startsAtZero: boolean;
    readonly continuousFromStart: boolean;
    readonly submittedTasks: readonly NarrativeNeuralTask[];
    readonly acceptedTasks: readonly NarrativeNeuralTask[];
    readonly missingTasks: readonly NarrativeNeuralTask[];
  }>>;
}

export interface NarrativeNeuralHumanGoldLocaleCoverage {
  readonly targetLanguageVariantCount: number;
  readonly representedLanguageVariantCount: number;
  readonly missingLanguageVariantPairs: readonly string[];
  readonly byLanguageVariant: Readonly<Record<string, {
    readonly documents: number;
    readonly completeDocuments: number;
    readonly incompleteDocuments: number;
    readonly submittedRecords: number;
    readonly acceptedRecords: number;
    readonly submittedTasks: readonly NarrativeNeuralTask[];
    readonly acceptedTasks: readonly NarrativeNeuralTask[];
    readonly missingTasks: readonly NarrativeNeuralTask[];
  }>>;
}

export interface NarrativeNeuralHumanGoldReport {
  readonly goldEvaluation: true;
  readonly productionEligible: false;
  readonly submittedRecords: number;
  readonly acceptedRecords: number;
  readonly unresolvedDisagreements: number;
  readonly adjudicatedDisagreements: number;
  readonly excludedRecords: number;
  readonly agreementByTask: Readonly<Record<string, HumanGoldAgreement>>;
  readonly agreementByTaskLanguageVariant: Readonly<Record<string, HumanGoldAgreement>>;
  readonly narrativeCoverage: NarrativeNeuralHumanGoldNarrativeCoverage;
  readonly continuityCoverage: NarrativeNeuralHumanGoldContinuityCoverage;
  readonly localeCoverage: NarrativeNeuralHumanGoldLocaleCoverage;
  readonly engineMetrics: ReturnType<NarrativeNeuralSequenceEngine["evaluate"]>;
  readonly limitations: readonly string[];
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}

function canonical(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.trim() === value;
}

function agreement(records: readonly IndependentHumanGoldRecord[]): HumanGoldAgreement {
  const first = new Map<string, number>();
  const second = new Map<string, number>();
  let observed = 0;
  for (const record of records) {
    // Keep the rater axes stable even when an input record lists reviewers in
    // the opposite order; otherwise Cohen's kappa can be spuriously depressed.
    const [left, right] = [...record.annotations].sort((a, b) =>
      a.annotatorId.localeCompare(b.annotatorId));
    const a = left!.label;
    const b = right!.label;
    first.set(a, (first.get(a) ?? 0) + 1);
    second.set(b, (second.get(b) ?? 0) + 1);
    if (a === b) observed += 1;
  }
  const count = records.length;
  const labels = new Set([...first.keys(), ...second.keys()]);
  const expected = [...labels].reduce((sum, label) =>
    sum + ((first.get(label) ?? 0) / count) * ((second.get(label) ?? 0) / count), 0);
  const observedRate = observed / count;
  const denominator = 1 - expected;
  return Object.freeze({
    examples: count,
    observedAgreement: observedRate,
    expectedAgreement: expected,
    cohenKappa: Math.abs(denominator) < 1e-12 ? null : (observedRate - expected) / denominator,
    reviewerPairCount: 1
  });
}

function agreementAcrossReviewerPairs(
  records: readonly IndependentHumanGoldRecord[],
  reviewerPairCount: number
): HumanGoldAgreement {
  // Different locale-level reviewer pairs do not share stable rater axes.
  // Even raw agreement cannot be pooled across these distinct pairs without
  // making the reviewer positions appear comparable when they are not.
  return Object.freeze({
    examples: records.length,
    observedAgreement: null,
    expectedAgreement: null,
    cohenKappa: null,
    reviewerPairCount
  });
}

/**
 * Evaluates the actual sequence engine against independently declared human
 * annotations. Weak labels, synthetic examples and unresolved disagreements
 * are never silently promoted to gold.
 */
export function evaluateNarrativeNeuralAgainstIndependentHumanGold(
  engine: NarrativeNeuralSequenceEngine,
  records: readonly IndependentHumanGoldRecord[]
): NarrativeNeuralHumanGoldReport {
  invariant(engine instanceof NarrativeNeuralSequenceEngine, "Se requiere el motor secuencial COMPRENSIÓN-30.");
  invariant(Array.isArray(records) && records.length > 0 && records.length <= 100_000,
    "Se requiere un conjunto gold no vacío y acotado.");

  const trainedLabels = engine.exportArtifact().heads;
  const exampleIds = new Set<string>();
  const documentIdentityById = new Map<string, string>();
  const continuitySignatureByDocumentId = new Map<string, string>();
  const continuityGroups = new Map<string, {
    workId: string;
    identity: string;
    documents: Set<string>;
    records: number;
    acceptedRecords: number;
    sequenceIndexes: Set<number>;
    submittedTasks: Set<NarrativeNeuralTask>;
    acceptedTasks: Set<NarrativeNeuralTask>;
  }>();
  let recordsWithContinuity = 0;
  let recordsWithoutContinuity = 0;
  const accepted: NarrativeNeuralExample[] = [];
  const submittedTasksByDocument = new Map<string, Set<NarrativeNeuralTask>>();
  const acceptedTasksByDocument = new Map<string, Set<NarrativeNeuralTask>>();
  const documentLocaleById = new Map<string, string>();
  const localeCoverage = new Map<string, {
    documents: Set<string>;
    completeDocuments: number;
    incompleteDocuments: number;
    submittedRecords: number;
    acceptedRecords: number;
    submittedTasks: Set<NarrativeNeuralTask>;
    acceptedTasks: Set<NarrativeNeuralTask>;
  }>();
  const raterPairByTaskLocale = new Map<string, string>();
  const raterPairsByTask = new Map<NarrativeNeuralTask, Set<string>>();
  const agreementInputs = new Map<NarrativeNeuralTask, IndependentHumanGoldRecord[]>();
  const agreementInputsByTaskLocale = new Map<string, IndependentHumanGoldRecord[]>();
  let unresolvedDisagreements = 0;
  let adjudicatedDisagreements = 0;

  for (const record of records) {
    invariant(record && canonical(record.documentId) && record.example &&
      record.example.provenance?.split === "test" &&
      record.example.provenance.purpose === "evaluation",
      "Cada registro gold debe ser una obra de test/evaluation.");
    invariant(record.example.provenance.origin !== "synthetic-test",
      "Los datos sintéticos no pueden formar parte del gold humano.");
    const provenance = record.example.provenance;
    invariant(canonical(record.example.language) && canonical(record.example.variant) &&
      canonical(provenance.sourceId) && canonical(provenance.workId) &&
      canonical(provenance.release) && canonical(provenance.licenseId),
      "Cada documento gold requiere idioma, variante, fuente, obra y release verificables.");
    // A caller-supplied documentId must not stitch task labels from different
    // works, sources, releases or exact language variants into a fake story.
    const documentIdentity = JSON.stringify([
      record.example.language, record.example.variant,
      provenance.sourceId, provenance.workId, provenance.release, provenance.licenseId
    ]);
    const establishedDocumentIdentity = documentIdentityById.get(record.documentId);
    invariant(establishedDocumentIdentity === undefined ||
      establishedDocumentIdentity === documentIdentity,
      "Un documentId gold no puede combinar obras, fuentes, releases ni variantes distintas.");
    documentIdentityById.set(record.documentId, documentIdentity);
    const continuity = record.example.continuity;
    const continuitySignature = continuity === undefined
      ? "no-continuity"
      : (() => {
          invariant(canonical(continuity.continuityId) &&
            continuity.continuityId === provenance.workId &&
            Number.isSafeInteger(continuity.sequenceIndex) && continuity.sequenceIndex >= 0 &&
            (continuity.sequenceOffset === undefined ||
              Number.isSafeInteger(continuity.sequenceOffset) && continuity.sequenceOffset >= 0),
            "La continuidad gold requiere continuityId=workId e índices/offsets enteros no negativos.");
          return continuity.continuityId + "/" + continuity.sequenceIndex;
        })();
    const establishedContinuitySignature = continuitySignatureByDocumentId.get(record.documentId);
    invariant(establishedContinuitySignature === undefined ||
      establishedContinuitySignature === continuitySignature,
      "Un documentId gold no puede mezclar capítulos o estados de continuidad diferentes.");
    continuitySignatureByDocumentId.set(record.documentId, continuitySignature);
    if (continuity === undefined) {
      recordsWithoutContinuity += 1;
    } else {
      recordsWithContinuity += 1;
      const group = continuityGroups.get(continuity.continuityId) ?? {
        workId: provenance.workId,
        identity: documentIdentity,
        documents: new Set<string>(),
        records: 0,
        acceptedRecords: 0,
        sequenceIndexes: new Set<number>(),
        submittedTasks: new Set<NarrativeNeuralTask>(),
        acceptedTasks: new Set<NarrativeNeuralTask>()
      };
      invariant(group.workId === provenance.workId && group.identity === documentIdentity,
        "Un continuityId gold no puede combinar obras, fuentes, releases ni variantes distintas.");
      group.documents.add(record.documentId);
      group.records += 1;
      group.sequenceIndexes.add(continuity.sequenceIndex);
      group.submittedTasks.add(record.example.task);
      continuityGroups.set(continuity.continuityId, group);
    }
    const allowedVariants = TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[
      record.example.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE
    ];
    invariant(canonical(record.example.language) && canonical(record.example.variant) &&
      Array.isArray(allowedVariants) && allowedVariants.includes(record.example.variant),
      "El gold debe usar una pareja exacta idioma/variante del catálogo objetivo 30/97.");
    invariant(NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(record.example.task),
      "Tarea narrativa no admitida.");
    const goldLocaleKey = record.example.language + "/" + record.example.variant;
    documentLocaleById.set(record.documentId, goldLocaleKey);
    const locale = localeCoverage.get(goldLocaleKey) ?? {
      documents: new Set<string>(),
      completeDocuments: 0,
      incompleteDocuments: 0,
      submittedRecords: 0,
      acceptedRecords: 0,
      submittedTasks: new Set<NarrativeNeuralTask>(),
      acceptedTasks: new Set<NarrativeNeuralTask>()
    };
    locale.documents.add(record.documentId);
    locale.submittedRecords += 1;
    locale.submittedTasks.add(record.example.task);
    localeCoverage.set(goldLocaleKey, locale);
    // A complete narrative must be allowed to contribute multiple task/span
    // records. Example identity, not document identity, is the duplicate key.
    invariant(!exampleIds.has(record.example.id), "Ejemplo gold duplicado.");
    exampleIds.add(record.example.id);

    invariant(Array.isArray(record.annotations) && record.annotations.length === 2,
      "Cada ejemplo requiere exactamente dos anotaciones humanas independientes.");
    const [left, right] = record.annotations;
    invariant(left && right && canonical(left.annotatorId) && canonical(right.annotatorId) &&
      left.annotatorId !== right.annotatorId &&
      left.annotatorType === "human" && right.annotatorType === "human" &&
      left.independent === true && right.independent === true &&
      canonical(left.label) && canonical(right.label),
      "Las dos anotaciones deben proceder de personas distintas y declararse independientes.");
    const orderedRaters = [left.annotatorId, right.annotatorId].sort();
    const raterPair = orderedRaters.join("\\u0000");
    const localeKey = record.example.task + "/" + record.example.language + "/" + record.example.variant;
    const establishedPair = raterPairByTaskLocale.get(localeKey);
    invariant(establishedPair === undefined || establishedPair === raterPair,
      "Cada tarea y variante debe mantener el mismo par de anotadores para calcular kappa.");
    raterPairByTaskLocale.set(localeKey, raterPair);
    const taskPairs = raterPairsByTask.get(record.example.task) ?? new Set<string>();
    taskPairs.add(raterPair);
    raterPairsByTask.set(record.example.task, taskPairs);

    const modelLabels = trainedLabels[record.example.task]?.labels ?? [];
    invariant(modelLabels.includes(left.label) && modelLabels.includes(right.label),
      "El gold contiene una clase que no existe en la cabeza entrenada de la tarea.");
    const submittedTasks = submittedTasksByDocument.get(record.documentId) ?? new Set<NarrativeNeuralTask>();
    submittedTasks.add(record.example.task);
    submittedTasksByDocument.set(record.documentId, submittedTasks);

    const taskRecords = agreementInputs.get(record.example.task) ?? [];
    taskRecords.push(record);
    agreementInputs.set(record.example.task, taskRecords);
    const localeAgreementKey = record.example.task + "/" + record.example.language + "/" + record.example.variant;
    const localeRecords = agreementInputsByTaskLocale.get(localeAgreementKey) ?? [];
    localeRecords.push(record);
    agreementInputsByTaskLocale.set(localeAgreementKey, localeRecords);

    if (left.label === right.label) {
      accepted.push(Object.freeze({ ...record.example, label: left.label }));
      if (continuity !== undefined) {
        const group = continuityGroups.get(continuity.continuityId)!;
        group.acceptedRecords += 1;
        group.acceptedTasks.add(record.example.task);
      }
      locale.acceptedRecords += 1;
      locale.acceptedTasks.add(record.example.task);
      const acceptedTasks = acceptedTasksByDocument.get(record.documentId) ?? new Set<NarrativeNeuralTask>();
      acceptedTasks.add(record.example.task);
      acceptedTasksByDocument.set(record.documentId, acceptedTasks);
      continue;
    }

    if (!record.adjudication) {
      unresolvedDisagreements += 1;
      continue;
    }
    const decision = record.adjudication;
    invariant(canonical(decision.adjudicatorId) && decision.adjudicatorType === "human" &&
      decision.adjudicatorId !== left.annotatorId && decision.adjudicatorId !== right.annotatorId &&
      canonical(decision.decision) && canonical(decision.rationale),
      "La adjudicación debe identificar a una tercera persona y justificar la decisión.");
    invariant(modelLabels.includes(decision.decision),
      "La adjudicación selecciona una clase no presente en la cabeza entrenada.");
    invariant(decision.decision === left.label || decision.decision === right.label,
      "La adjudicación debe seleccionar una de las etiquetas anotadas; no puede inventar una clase.");
    accepted.push(Object.freeze({ ...record.example, label: decision.decision }));
    if (continuity !== undefined) {
      const group = continuityGroups.get(continuity.continuityId)!;
      group.acceptedRecords += 1;
      group.acceptedTasks.add(record.example.task);
    }
    locale.acceptedRecords += 1;
    locale.acceptedTasks.add(record.example.task);
    const acceptedTasks = acceptedTasksByDocument.get(record.documentId) ?? new Set<NarrativeNeuralTask>();
    acceptedTasks.add(record.example.task);
    acceptedTasksByDocument.set(record.documentId, acceptedTasks);
    adjudicatedDisagreements += 1;
  }

  invariant(accepted.length > 0, "No hay ejemplos gold aceptados: todo desacuerdo debe adjudicarse por una persona.");
  const engineMetrics = engine.evaluate(accepted, "test");
  const agreementByTask: Record<string, HumanGoldAgreement> = {};
  for (const [task, taskRecords] of agreementInputs) {
    const reviewerPairCount = raterPairsByTask.get(task)?.size ?? 0;
    agreementByTask[task] = reviewerPairCount === 1
      ? agreement(taskRecords)
      : agreementAcrossReviewerPairs(taskRecords, reviewerPairCount);
  }
  const agreementByTaskLanguageVariant: Record<string, HumanGoldAgreement> = {};
  for (const [key, localeRecords] of agreementInputsByTaskLocale) {
    agreementByTaskLanguageVariant[key] = agreement(localeRecords);
  }
  const byDocument: Record<string, {
    submittedTasks: readonly NarrativeNeuralTask[];
    acceptedTasks: readonly NarrativeNeuralTask[];
    missingTasks: readonly NarrativeNeuralTask[];
    complete: boolean;
  }> = {};
  let completeDocuments = 0;
  for (const [documentId, submitted] of submittedTasksByDocument) {
    const acceptedForDocument = acceptedTasksByDocument.get(documentId) ?? new Set<NarrativeNeuralTask>();
    const missing = NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task => !acceptedForDocument.has(task));
    const complete = missing.length === 0;
    if (complete) completeDocuments += 1;
    byDocument[documentId] = Object.freeze({
      submittedTasks: Object.freeze(NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task => submitted.has(task))),
      acceptedTasks: Object.freeze(NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task => acceptedForDocument.has(task))),
      missingTasks: Object.freeze(missing),
      complete
    });
  }
  for (const [documentId, document] of Object.entries(byDocument)) {
    const localeKey = documentLocaleById.get(documentId)!;
    const locale = localeCoverage.get(localeKey)!;
    if (document.complete) locale.completeDocuments += 1;
    else locale.incompleteDocuments += 1;
  }
  const targetLanguageVariantPairs = Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
    .flatMap(([language, variants]) => variants.map(variant => language + "/" + variant))
    .sort();
  const byLanguageVariant: Record<string, {
    documents: number;
    completeDocuments: number;
    incompleteDocuments: number;
    submittedRecords: number;
    acceptedRecords: number;
    submittedTasks: readonly NarrativeNeuralTask[];
    acceptedTasks: readonly NarrativeNeuralTask[];
    missingTasks: readonly NarrativeNeuralTask[];
  }> = {};
  for (const pair of targetLanguageVariantPairs) {
    const locale = localeCoverage.get(pair);
    const submittedTasks = new Set(locale?.submittedTasks ?? []);
    const acceptedTasks = new Set(locale?.acceptedTasks ?? []);
    byLanguageVariant[pair] = Object.freeze({
      documents: locale?.documents.size ?? 0,
      completeDocuments: locale?.completeDocuments ?? 0,
      incompleteDocuments: locale?.incompleteDocuments ?? 0,
      submittedRecords: locale?.submittedRecords ?? 0,
      acceptedRecords: locale?.acceptedRecords ?? 0,
      submittedTasks: Object.freeze(NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task => submittedTasks.has(task))),
      acceptedTasks: Object.freeze(NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task => acceptedTasks.has(task))),
      missingTasks: Object.freeze(NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task => !acceptedTasks.has(task)))
    });
  }
  const representedLanguageVariantPairs = targetLanguageVariantPairs.filter(pair =>
    (localeCoverage.get(pair)?.documents.size ?? 0) > 0);
  const localeCoverageReport: NarrativeNeuralHumanGoldLocaleCoverage = Object.freeze({
    targetLanguageVariantCount: targetLanguageVariantPairs.length,
    representedLanguageVariantCount: representedLanguageVariantPairs.length,
    missingLanguageVariantPairs: Object.freeze(
      targetLanguageVariantPairs.filter(pair => !representedLanguageVariantPairs.includes(pair))
    ),
    byLanguageVariant: Object.freeze(byLanguageVariant)
  });
  const narrativeCoverage = Object.freeze({
    documents: submittedTasksByDocument.size,
    completeDocuments,
    incompleteDocuments: submittedTasksByDocument.size - completeDocuments,
    byDocument: Object.freeze(byDocument)
  });
  let multiChapterGroups = 0;
  let completeFromStartGroups = 0;
  let groupsWithInternalGaps = 0;
  let groupsNotStartingAtZero = 0;
  let groupsWithIncompleteCoverage = 0;
  let missingSequenceIndexPreviewCount = 0;
  let maximumObservedSequenceIndex: number | null = null;
  const byContinuityId: Record<string, {
    documents: number;
    records: number;
    acceptedRecords: number;
    sequenceIndexes: readonly number[];
    missingSequenceIndexes: readonly number[];
    missingSequenceIndexesTruncated: boolean;
    missingPrefixLength: number;
    startsAtZero: boolean;
    continuousFromStart: boolean;
    submittedTasks: readonly NarrativeNeuralTask[];
    acceptedTasks: readonly NarrativeNeuralTask[];
    missingTasks: readonly NarrativeNeuralTask[];
  }> = {};
  for (const [continuityId, group] of continuityGroups) {
    const indexes = [...group.sequenceIndexes].sort((a, b) => a - b);
    const firstIndex = indexes[0]!;
    const lastIndex = indexes[indexes.length - 1]!;
    const missing: number[] = [];
    let internalGapRanges = 0;
    let missingSequenceIndexesTruncated = false;
    for (let i = 1; i < indexes.length; i += 1) {
      const previous = indexes[i - 1]!;
      const current = indexes[i]!;
      const gapLength = current - previous - 1;
      if (gapLength > 0) {
        internalGapRanges += 1;
        // Keep only a bounded preview. The summary records that the list was
        // truncated, so a long gap is never presented as fully enumerated.
        const remainingPreview = Math.max(
          0,
          NARRATIVE_NEURAL_HUMAN_GOLD_MAX_MISSING_SEQUENCE_INDEX_PREVIEW -
            missingSequenceIndexPreviewCount
        );
        const previewLength = Math.min(gapLength, remainingPreview);
        for (let offset = 1; offset <= previewLength; offset += 1) {
          missing.push(previous + offset);
        }
        missingSequenceIndexPreviewCount += previewLength;
        if (previewLength < gapLength) missingSequenceIndexesTruncated = true;
      }
    }
    const startsAtZero = firstIndex === 0;
    const continuousFromStart = startsAtZero && internalGapRanges === 0;
    if (indexes.length > 1) multiChapterGroups += 1;
    if (internalGapRanges > 0) groupsWithInternalGaps += 1;
    if (!startsAtZero) groupsNotStartingAtZero += 1;
    if (continuousFromStart) completeFromStartGroups += 1;
    else groupsWithIncompleteCoverage += 1;
    maximumObservedSequenceIndex = maximumObservedSequenceIndex === null
      ? lastIndex : Math.max(maximumObservedSequenceIndex, lastIndex);
    const acceptedTasks = new Set(group.acceptedTasks);
    byContinuityId[continuityId] = Object.freeze({
      documents: group.documents.size,
      records: group.records,
      acceptedRecords: group.acceptedRecords,
      sequenceIndexes: Object.freeze(indexes),
      missingSequenceIndexes: Object.freeze(missing),
      missingSequenceIndexesTruncated,
      missingPrefixLength: firstIndex,
      startsAtZero,
      continuousFromStart,
      submittedTasks: Object.freeze(NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task => group.submittedTasks.has(task))),
      acceptedTasks: Object.freeze(NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task => acceptedTasks.has(task))),
      missingTasks: Object.freeze(NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task => !acceptedTasks.has(task)))
    });
  }
  const continuityCoverage: NarrativeNeuralHumanGoldContinuityCoverage = Object.freeze({
    groups: continuityGroups.size,
    recordsWithContinuity,
    recordsWithoutContinuity,
    multiChapterGroups,
    completeFromStartGroups,
    groupsWithInternalGaps,
    groupsNotStartingAtZero,
    groupsWithIncompleteCoverage,
    missingSequenceIndexPreviewLimit:NARRATIVE_NEURAL_HUMAN_GOLD_MAX_MISSING_SEQUENCE_INDEX_PREVIEW,
    maximumObservedSequenceIndex,
    byContinuityId: Object.freeze(byContinuityId)
  });

  return Object.freeze({
    goldEvaluation: true as const,
    productionEligible: false as const,
    submittedRecords: records.length,
    acceptedRecords: accepted.length,
    unresolvedDisagreements,
    adjudicatedDisagreements,
    excludedRecords: unresolvedDisagreements,
    agreementByTask: Object.freeze(agreementByTask),
    agreementByTaskLanguageVariant: Object.freeze(agreementByTaskLanguageVariant),
    narrativeCoverage,
    continuityCoverage,
    localeCoverage: localeCoverageReport,
    engineMetrics,
    limitations: Object.freeze([
      "El reporte solo acredita la evaluación del lote humano suministrado; no acredita por sí mismo la identidad real de los anotadores.",
      "La aceptación del producto requiere revisión independiente de la custodia, competencia lingüística y protocolo de anotación.",
      "No demuestra cobertura ni competencia en los 30 idiomas y 97 variantes.",
      "La cobertura de continuidad refleja solo índices de capítulo presentes en el conjunto gold; los huecos no aportan texto ni se imputan.",
      "Un grupo continuo desde el índice cero no certifica por sí mismo que se hayan anotado todos los capítulos reales de la obra.",
      "Las 97 parejas objetivo se informan individualmente; una pareja sin anotaciones tiene cero cobertura y no se infiere desde otra variante."
    ])
  });
}
