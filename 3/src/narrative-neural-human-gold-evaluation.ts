import type { NarrativeNeuralExample, NarrativeNeuralTask } from "./narrative-neural-engine.js";
import { NARRATIVE_NEURAL_SEQUENCE_TASKS, NarrativeNeuralSequenceEngine } from "./narrative-neural-sequence-engine.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

export interface IndependentHumanNarrativeAnnotation {
  readonly annotatorId: string;
  readonly annotatorType: "human";
  readonly independent: true;
  readonly label: string;
  /** Exact UTF-16 offsets and verbatim quote from the source example. */
  readonly evidence: { readonly start: number; readonly end: number; readonly quote: string };
}

export interface HumanNarrativeAdjudication {
  readonly adjudicatorId: string;
  readonly adjudicatorType: "human";
  readonly decision: string;
  readonly rationale: string;
  /** Exact source span supporting the adjudicated decision. */
  readonly evidence: { readonly start: number; readonly end: number; readonly quote: string };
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

export interface NarrativeNeuralGoldExpectedSpan {
  readonly spanId: string;
  readonly start: number;
  readonly end: number;
  readonly requiredTasks: readonly NarrativeNeuralTask[];
}

export interface NarrativeNeuralGoldDocumentManifest {
  readonly documentId: string;
  readonly language: string;
  readonly variant: string;
  readonly sourceId: string;
  readonly workId: string;
  readonly release: string;
  readonly sourceText: string;
  /** Ordered, gap-free source spans whose union must equal the complete source text. */
  readonly spans: readonly NarrativeNeuralGoldExpectedSpan[];
}

export interface NarrativeNeuralHumanGoldNarrativeCoverage {
  /** Document completion requires all eight task heads; span completion is separately measured. */
  readonly completionDefinition: "all-eight-tasks-have-accepted-labels";
  readonly fullTextCoverageVerified: boolean;
  readonly manifestDocuments: number;
  readonly expectedSpans: number;
  readonly coveredSpans: number;
  readonly uncoveredSpans: number;
  readonly spanCoverageByDocument: Readonly<Record<string, {
    readonly expectedSpans: number;
    readonly coveredSpans: number;
    readonly uncoveredSpanIds: readonly string[];
    readonly complete: boolean;
  }>>;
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

function isUtf16CodePointBoundary(text: string, offset: number): boolean {
  if (offset === 0 || offset === text.length) return true;
  const previous = text.charCodeAt(offset - 1);
  const next = text.charCodeAt(offset);
  return !(previous >= 0xD800 && previous <= 0xDBFF && next >= 0xDC00 && next <= 0xDFFF);
}

function validateSourceEvidence(
  evidence: { readonly start: number; readonly end: number; readonly quote: string } | undefined,
  sourceText: string,
  description: string
): void {
  invariant(evidence && Number.isSafeInteger(evidence.start) && Number.isSafeInteger(evidence.end) &&
    evidence.start >= 0 && evidence.end > evidence.start &&
    evidence.end <= sourceText.length && canonical(evidence.quote) && evidence.quote.trim().length > 0 &&
    isUtf16CodePointBoundary(sourceText, evidence.start) &&
    isUtf16CodePointBoundary(sourceText, evidence.end) &&
    sourceText.slice(evidence.start, evidence.end) === evidence.quote,
    description + " debe señalar un fragmento literal y verificable del texto fuente.");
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
  records: readonly IndependentHumanGoldRecord[],
  manifests: readonly NarrativeNeuralGoldDocumentManifest[] = []
): NarrativeNeuralHumanGoldReport {
  invariant(engine instanceof NarrativeNeuralSequenceEngine, "Se requiere el motor secuencial COMPRENSIÓN-30.");
  invariant(Array.isArray(records) && records.length > 0 && records.length <= 100_000,
    "Se requiere un conjunto gold no vacío y acotado.");

  invariant(Array.isArray(manifests), "El manifiesto gold debe ser una lista.");
  const manifestByDocument = new Map<string, NarrativeNeuralGoldDocumentManifest>();
  for (const manifest of manifests) {
    invariant(manifest && canonical(manifest.documentId) && canonical(manifest.language) &&
      canonical(manifest.variant) && canonical(manifest.sourceId) && canonical(manifest.workId) &&
      canonical(manifest.release) && typeof manifest.sourceText === "string" &&
      manifest.sourceText.length > 0 && Array.isArray(manifest.spans) && manifest.spans.length > 0,
      "Cada manifiesto requiere identidad de obra y texto fuente completo.");
    invariant(!manifestByDocument.has(manifest.documentId), "Manifiesto de documento duplicado.");
    let cursor = 0;
    const spanIds = new Set<string>();
    for (const span of manifest.spans) {
      invariant(span && canonical(span.spanId) && !spanIds.has(span.spanId) &&
        Number.isSafeInteger(span.start) && Number.isSafeInteger(span.end) &&
        span.start === cursor && span.end > span.start && span.end <= manifest.sourceText.length &&
        isUtf16CodePointBoundary(manifest.sourceText, span.start) &&
        isUtf16CodePointBoundary(manifest.sourceText, span.end) &&
        Array.isArray(span.requiredTasks) && span.requiredTasks.length > 0 &&
        span.requiredTasks.every((task: NarrativeNeuralTask) => NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(task)) &&
        new Set(span.requiredTasks).size === span.requiredTasks.length,
        "Los spans del manifiesto deben ser únicos, contiguos, válidos y declarar tareas requeridas.");
      spanIds.add(span.spanId);
      cursor = span.end;
    }
    invariant(cursor === manifest.sourceText.length,
      "El manifiesto debe cubrir el texto fuente completo, sin huecos ni truncamientos.");
    manifestByDocument.set(manifest.documentId, manifest);
  }
  const acceptedTasksBySpan = new Map<string, Set<NarrativeNeuralTask>>();
  const seenSpanRecords = new Set<string>();
  const trainedLabels = engine.exportArtifact().heads;
  const exampleIds = new Set<string>();
  const documentIdentityById = new Map<string, string>();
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
    invariant(record.example.provenance.origin === "project-original" &&
      record.example.provenance.rightsVerified === true &&
      canonical(record.example.provenance.licenseId),
      "El gold humano requiere material original del proyecto con derechos verificados y licencia identificada.");
    const provenance = record.example.provenance;
    const manifest = manifestByDocument.get(record.documentId);
    if (manifests.length > 0) {
      invariant(manifest !== undefined, "Cada documento gold debe tener un manifiesto de cobertura.");
      invariant(manifest.language === record.example.language && manifest.variant === record.example.variant &&
        manifest.sourceId === provenance.sourceId && manifest.workId === provenance.workId &&
        manifest.release === provenance.release,
        "El manifiesto y los registros gold deben compartir identidad exacta de fuente y variante.");
      const continuity = record.example.continuity;
      invariant(continuity && canonical(continuity.sequenceSpanId) &&
        Number.isSafeInteger(continuity.sequenceOffset),
        "Cada registro gold debe identificar su span y offset absoluto en el manifiesto.");
      const expectedSpan = manifest.spans.find(span => span.spanId === continuity.sequenceSpanId);
      invariant(expectedSpan && continuity.sequenceOffset === expectedSpan.start &&
        record.example.text === manifest.sourceText.slice(expectedSpan.start, expectedSpan.end),
        "El texto de cada registro gold debe coincidir exactamente con su span fuente declarado.");
      invariant(expectedSpan.requiredTasks.includes(record.example.task),
        "La tarea gold no está declarada como requerida para este span.");
      const spanRecordKey = JSON.stringify([record.documentId, expectedSpan.spanId, record.example.task]);
      invariant(!seenSpanRecords.has(spanRecordKey), "Tarea duplicada para un span gold.");
      seenSpanRecords.add(spanRecordKey);
    }
    invariant(canonical(record.example.language) && canonical(record.example.variant) &&
      canonical(provenance.sourceId) && canonical(provenance.workId) &&
      canonical(provenance.release),
      "Cada documento gold requiere idioma, variante, fuente, obra y release verificables.");
    // A caller-supplied documentId must not stitch task labels from different
    // works, sources, releases or exact language variants into a fake story.
    const documentIdentity = JSON.stringify([
      record.example.language, record.example.variant,
      provenance.sourceId, provenance.workId, provenance.release
    ]);
    const establishedDocumentIdentity = documentIdentityById.get(record.documentId);
    invariant(establishedDocumentIdentity === undefined ||
      establishedDocumentIdentity === documentIdentity,
      "Un documentId gold no puede combinar obras, fuentes, releases ni variantes distintas.");
    documentIdentityById.set(record.documentId, documentIdentity);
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
    validateSourceEvidence(left.evidence, record.example.text, "La evidencia del primer anotador");
    validateSourceEvidence(right.evidence, record.example.text, "La evidencia del segundo anotador");
    const orderedRaters = [left.annotatorId, right.annotatorId].sort();
    const raterPair = JSON.stringify(orderedRaters);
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
      if (manifest) {
        const spanKey = JSON.stringify([record.documentId, record.example.continuity!.sequenceSpanId]);
        const spanTasks = acceptedTasksBySpan.get(spanKey) ?? new Set<NarrativeNeuralTask>();
        spanTasks.add(record.example.task);
        acceptedTasksBySpan.set(spanKey, spanTasks);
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
    validateSourceEvidence(decision.evidence, record.example.text, "La evidencia de adjudicación");
    invariant(modelLabels.includes(decision.decision),
      "La adjudicación selecciona una clase no presente en la cabeza entrenada.");
    // A qualified third reviewer may correct both annotators. The decision
    // must belong to the trained task ontology, but need not repeat either
    // disputed label; otherwise systematic shared annotator errors are locked in.
    accepted.push(Object.freeze({ ...record.example, label: decision.decision }));
    if (manifest) {
      const spanKey = JSON.stringify([record.documentId, record.example.continuity!.sequenceSpanId]);
      const spanTasks = acceptedTasksBySpan.get(spanKey) ?? new Set<NarrativeNeuralTask>();
      spanTasks.add(record.example.task);
      acceptedTasksBySpan.set(spanKey, spanTasks);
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
  const spanCoverageByDocument: Record<string, {
    expectedSpans: number; coveredSpans: number; uncoveredSpanIds: readonly string[]; complete: boolean;
  }> = {};
  let expectedSpanCount = 0;
  let coveredSpanCount = 0;
  for (const manifest of manifests) {
    const uncoveredSpanIds = manifest.spans.filter((span: NarrativeNeuralGoldExpectedSpan) => {
      const tasks = acceptedTasksBySpan.get(JSON.stringify([manifest.documentId, span.spanId])) ?? new Set<NarrativeNeuralTask>();
      return !span.requiredTasks.every((task: NarrativeNeuralTask) => tasks.has(task));
    }).map((span: NarrativeNeuralGoldExpectedSpan) => span.spanId);
    const coveredSpans = manifest.spans.length - uncoveredSpanIds.length;
    expectedSpanCount += manifest.spans.length;
    coveredSpanCount += coveredSpans;
    spanCoverageByDocument[manifest.documentId] = Object.freeze({
      expectedSpans: manifest.spans.length, coveredSpans,
      uncoveredSpanIds: Object.freeze(uncoveredSpanIds), complete: uncoveredSpanIds.length === 0
    });
  }
  const narrativeCoverage = Object.freeze({
    completionDefinition: "all-eight-tasks-have-accepted-labels" as const,
    fullTextCoverageVerified: manifests.length > 0 &&
      manifests.length === submittedTasksByDocument.size &&
      Object.values(spanCoverageByDocument).every(document => document.complete),
    manifestDocuments: manifests.length,
    expectedSpans: expectedSpanCount,
    coveredSpans: coveredSpanCount,
    uncoveredSpans: expectedSpanCount - coveredSpanCount,
    spanCoverageByDocument: Object.freeze(spanCoverageByDocument),
    documents: submittedTasksByDocument.size,
    completeDocuments,
    incompleteDocuments: submittedTasksByDocument.size - completeDocuments,
    byDocument: Object.freeze(byDocument)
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
    localeCoverage: localeCoverageReport,
    engineMetrics,
    limitations: Object.freeze([
      "El reporte solo acredita la evaluación del lote humano suministrado; no acredita por sí mismo la identidad real de los anotadores.",
      "La aceptación del producto requiere revisión independiente de la custodia, competencia lingüística y protocolo de anotación.",
      "No demuestra cobertura ni competencia en los 30 idiomas y 97 variantes.",
      "Las 97 parejas objetivo se informan individualmente; una pareja sin anotaciones tiene cero cobertura y no se infiere desde otra variante.",
      "completeDocuments solo significa que las ocho tareas tienen al menos una etiqueta gold aceptada; no demuestra cobertura integral. fullTextCoverageVerified solo puede ser true cuando un manifiesto externo cubre sin huecos todo el texto fuente y cada span tiene todas sus tareas requeridas aceptadas."
    ])
  });
}
