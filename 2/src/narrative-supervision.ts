import { DOCUMENT_LANGUAGE_CODES, type DocumentLanguageCode } from "./contracts.js";

export const NARRATIVE_SUPERVISION_CONTRACT_VERSION = "1.0.0" as const;
export const MAX_NARRATIVE_SUPERVISION_DOCUMENTS = 500;
export const MAX_NARRATIVE_SUPERVISION_QUESTIONS = 5_000;
export const MAX_NARRATIVE_SUPERVISION_EVIDENCE = 100;
export const MAX_NARRATIVE_SUPERVISION_TEXT_UNITS = 2_000_000;

export const NARRATIVE_SUPERVISION_TASKS = Object.freeze([
  "character-identity", "character-relation", "event-participant",
  "event-order", "temporal-change", "pronoun-reference", "causality",
  "consequence", "intention", "fact-vs-inference", "contradiction",
  "cross-document", "insufficient-information", "story-continuation"
] as const);

export type NarrativeSupervisionTask = typeof NARRATIVE_SUPERVISION_TASKS[number];
export type NarrativeSupervisionSplit = "train" | "calibration" | "test";
export type NarrativeAnswerability = "answerable" | "insufficient" | "contradictory";

export interface NarrativeSupervisionDocument {
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
}
export interface NarrativeSupervisionEvidence {
  readonly documentId: string;
  readonly revision: number;
  readonly start: number;
  readonly end: number;
  readonly excerpt: string;
  readonly interpretation: "explicit" | "inferred";
}
export interface NarrativeSupervisionQuestion {
  readonly id: string;
  readonly task: NarrativeSupervisionTask;
  readonly question: string;
  readonly answerability: NarrativeAnswerability;
  readonly expectedAnswer: string | null;
  readonly evidence: readonly NarrativeSupervisionEvidence[];
  readonly rationale: string;
}
export interface NarrativeSupervisionRecord {
  readonly contractVersion: typeof NARRATIVE_SUPERVISION_CONTRACT_VERSION;
  readonly storyId: string;
  readonly language: DocumentLanguageCode;
  readonly variantTag: string;
  readonly split: NarrativeSupervisionSplit;
  readonly source: { readonly kind: "original" | "external"; readonly sourceId: string; readonly licenseId: string; };
  readonly documents: readonly NarrativeSupervisionDocument[];
  readonly questions: readonly NarrativeSupervisionQuestion[];
  readonly review:
    | { readonly status: "human-verified"; readonly reviewerId: string; readonly reviewedAt: string; }
    | { readonly status: "synthetic-test"; readonly fixtureId: string; };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
function requireText(value: unknown, label: string, maximum: number): string {
  if (typeof value !== "string" || value.trim().length === 0 || value !== value.trim() || value.length > maximum) {
    throw new TypeError(label + " debe ser texto no vacío, recortado y acotado.");
  }
  return value;
}
function requireArray(value: unknown, label: string, maximum: number, minimum = 1): readonly unknown[] {
  if (!Array.isArray(value) || value.length < minimum || value.length > maximum) {
    throw new RangeError(label + " debe ser una lista dentro del presupuesto.");
  }
  for (let i = 0; i < value.length; i += 1) {
    if (!Object.prototype.hasOwnProperty.call(value, i)) throw new TypeError(label + " no admite huecos.");
  }
  return value;
}
function requireInteger(value: unknown, label: string, minimum: number): number {
  if (!Number.isSafeInteger(value) || (value as number) < minimum) {
    throw new TypeError(label + " debe ser un entero seguro dentro del rango.");
  }
  return value as number;
}
function requireReviewDate(value: unknown): string {
  const date = requireText(value, "review.reviewedAt", 64);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/u.test(date) ||
      !Number.isFinite(Date.parse(date))) {
    throw new TypeError("review.reviewedAt debe ser una fecha ISO-8601 válida con zona horaria.");
  }
  return date;
}

/** Structural/evidence validator only; it does not certify semantic correctness. */
export function validateNarrativeSupervisionRecord(value: unknown): NarrativeSupervisionRecord {
  if (!isRecord(value) || value.contractVersion !== NARRATIVE_SUPERVISION_CONTRACT_VERSION) {
    throw new TypeError("El registro no cumple la versión del contrato de supervisión narrativa.");
  }
  const storyId = requireText(value.storyId, "storyId", 512);
  const language = requireText(value.language, "language", 8);
  if (!(DOCUMENT_LANGUAGE_CODES as readonly string[]).includes(language)) {
    throw new TypeError("language no pertenece a los 30 idiomas admitidos.");
  }
  const variantTag = requireText(value.variantTag, "variantTag", 128);
  if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/iu.test(variantTag)) {
    throw new TypeError("variantTag debe ser una etiqueta BCP-47 válida.");
  }
  const variantPrimary = variantTag.split("-")[0]!.toLowerCase();
  const languageMatchesVariant = language === "no"
    ? ["no", "nb", "nn"].includes(variantPrimary)
    : language === variantPrimary;
  if (!languageMatchesVariant) {
    throw new TypeError("variantTag no corresponde al idioma base declarado.");
  }
  const split = value.split;
  if (split !== "train" && split !== "calibration" && split !== "test") {
    throw new TypeError("split debe ser train, calibration o test.");
  }
  if (!isRecord(value.source) || (value.source.kind !== "original" && value.source.kind !== "external")) {
    throw new TypeError("source debe declarar si el material es original o externo.");
  }
  const source = Object.freeze({
    kind: value.source.kind,
    sourceId: requireText(value.source.sourceId, "source.sourceId", 512),
    licenseId: requireText(value.source.licenseId, "source.licenseId", 512)
  }) as NarrativeSupervisionRecord["source"];

  const rawDocuments = requireArray(value.documents, "documents", MAX_NARRATIVE_SUPERVISION_DOCUMENTS);
  const documentMap = new Map<string, NarrativeSupervisionDocument>();
  let totalTextUnits = 0;
  const documents = rawDocuments.map((raw, index) => {
    if (!isRecord(raw)) throw new TypeError("documents[" + index + "] debe ser un objeto.");
    const documentId = requireText(raw.documentId, "documentId", 512);
    if (documentMap.has(documentId)) throw new TypeError("documents contiene documentId duplicados.");
    const revision = requireInteger(raw.revision, "revision", 1);
    const text = requireText(raw.text, "document.text", MAX_NARRATIVE_SUPERVISION_TEXT_UNITS);
    totalTextUnits += text.length;
    if (totalTextUnits > MAX_NARRATIVE_SUPERVISION_TEXT_UNITS) throw new RangeError("El relato supera el presupuesto total de texto.");
    const document = Object.freeze({ documentId, revision, text });
    documentMap.set(documentId, document);
    return document;
  });

  const rawQuestions = requireArray(value.questions, "questions", MAX_NARRATIVE_SUPERVISION_QUESTIONS);
  const questionIds = new Set<string>();
  const questions = rawQuestions.map((raw, index) => {
    if (!isRecord(raw)) throw new TypeError("questions[" + index + "] debe ser un objeto.");
    const id = requireText(raw.id, "question.id", 512);
    if (questionIds.has(id)) throw new TypeError("questions contiene IDs duplicados.");
    questionIds.add(id);
    const task = raw.task;
    if (typeof task !== "string" || !(NARRATIVE_SUPERVISION_TASKS as readonly string[]).includes(task)) {
      throw new TypeError("question.task no pertenece al catálogo narrativo.");
    }
    const question = requireText(raw.question, "question.question", 8_192);
    const rationale = requireText(raw.rationale, "question.rationale", 8_192);
    const answerability = raw.answerability;
    if (task === "insufficient-information" && answerability !== "insufficient") {
      throw new TypeError("La tarea insufficient-information debe usar answerability insufficient.");
    }
    if (answerability !== "answerable" && answerability !== "insufficient" && answerability !== "contradictory") {
      throw new TypeError("question.answerability no es válida.");
    }
    const expectedAnswer = raw.expectedAnswer === null ? null :
      requireText(raw.expectedAnswer, "question.expectedAnswer", 16_384);
    const rawEvidence = requireArray(raw.evidence, "question.evidence", MAX_NARRATIVE_SUPERVISION_EVIDENCE,
      answerability === "answerable" ? 1 : 0);
    if (answerability === "insufficient" && expectedAnswer !== null) {
      throw new TypeError("Una pregunta insuficiente no puede declarar una respuesta correcta.");
    }
    if (answerability !== "insufficient" && expectedAnswer === null) {
      throw new TypeError("Una pregunta respondible o contradictoria debe declarar su respuesta esperada.");
    }
    if (answerability === "contradictory" && rawEvidence.length < 2) {
      throw new TypeError("Una contradicción necesita al menos dos evidencias.");
    }
    const evidence = rawEvidence.map((rawItem, evidenceIndex) => {
      if (!isRecord(rawItem)) throw new TypeError("evidence[" + evidenceIndex + "] debe ser un objeto.");
      const documentId = requireText(rawItem.documentId, "evidence.documentId", 512);
      const document = documentMap.get(documentId);
      if (!document) throw new TypeError("La evidencia apunta a un documento ajeno al relato.");
      const revision = requireInteger(rawItem.revision, "evidence.revision", 1);
      if (revision !== document.revision) throw new TypeError("La evidencia pertenece a otra revisión.");
      const start = requireInteger(rawItem.start, "evidence.start", 0);
      const end = requireInteger(rawItem.end, "evidence.end", 1);
      if (end <= start || end > document.text.length) throw new RangeError("Los límites de evidencia están fuera del documento.");
      const excerpt = requireText(rawItem.excerpt, "evidence.excerpt", 16_384);
      if (document.text.slice(start, end) !== excerpt) {
        throw new TypeError("El fragmento de evidencia no coincide exactamente con el texto fuente.");
      }
      if (rawItem.interpretation !== "explicit" && rawItem.interpretation !== "inferred") {
        throw new TypeError("evidence.interpretation debe distinguir explícito de inferido.");
      }
      return Object.freeze({ documentId, revision, start, end, excerpt, interpretation: rawItem.interpretation });
    });
    const evidenceKeys = new Set<string>();
    for (const item of evidence) {
      const key = item.documentId + ":" + item.revision + ":" + item.start + ":" + item.end;
      if (evidenceKeys.has(key)) throw new TypeError("La pregunta contiene spans de evidencia duplicados.");
      evidenceKeys.add(key);
    }
    if (evidence.some(item => item.interpretation === "inferred") && evidence.length < 2) {
      throw new TypeError("Una respuesta inferida necesita al menos dos evidencias registradas.");
    }
    return Object.freeze({ id, task: task as NarrativeSupervisionTask, question, answerability,
      expectedAnswer, evidence: Object.freeze(evidence), rationale });
  });

  if (!isRecord(value.review)) throw new TypeError("review debe declarar una procedencia de supervisión válida.");
  const review = value.review.status === "human-verified"
    ? Object.freeze({
      status: "human-verified" as const,
      reviewerId: requireText(value.review.reviewerId, "review.reviewerId", 512),
      reviewedAt: requireReviewDate(value.review.reviewedAt)
    })
    : value.review.status === "synthetic-test"
      ? Object.freeze({
        status: "synthetic-test" as const,
        fixtureId: requireText(value.review.fixtureId, "review.fixtureId", 512)
      })
      : (() => { throw new TypeError("review.status debe ser human-verified (revisión humana verificada) o synthetic-test; las etiquetas no verificadas no se admiten."); })();
  return Object.freeze({
    contractVersion: NARRATIVE_SUPERVISION_CONTRACT_VERSION, storyId,
    language: language as DocumentLanguageCode, variantTag, split, source,
    documents: Object.freeze(documents), questions: Object.freeze(questions), review
  });
}

export interface NarrativeSupervisionDatasetAudit {
  readonly contractVersion: typeof NARRATIVE_SUPERVISION_CONTRACT_VERSION;
  readonly recordCount: number;
  readonly storyCount: number;
  readonly documentCount: number;
  readonly questionCount: number;
  readonly recordsBySplit: Readonly<Record<NarrativeSupervisionSplit, number>>;
  readonly recordsByReviewStatus: Readonly<Record<"human-verified" | "synthetic-test", number>>;
}

/**
 * Checks dataset-level split isolation. Story IDs, document IDs and normalized
 * full-document text must not be reused across records or partitions.
 */
export function validateNarrativeSupervisionDataset(values: readonly unknown[]): NarrativeSupervisionDatasetAudit {
  const records = requireArray(values, "dataset.records", 100_000);
  const stories = new Set<string>();
  const documents = new Set<string>();
  const normalizedTexts = new Map<string, string>();
  const recordsBySplit: Record<NarrativeSupervisionSplit, number> = {
    train: 0, calibration: 0, test: 0
  };
  const recordsByReviewStatus = { "human-verified": 0, "synthetic-test": 0 };
  let documentCount = 0;
  let questionCount = 0;

  for (let index = 0; index < records.length; index += 1) {
    const record = validateNarrativeSupervisionRecord(records[index]);
    if (stories.has(record.storyId)) {
      throw new TypeError("El dataset reutiliza una historia entre registros o particiones: " + record.storyId);
    }
    stories.add(record.storyId);
    recordsBySplit[record.split] += 1;
    recordsByReviewStatus[record.review.status] += 1;
    questionCount += record.questions.length;

    for (const document of record.documents) {
      if (documents.has(document.documentId)) {
        throw new TypeError("El dataset reutiliza un documentId entre historias: " + document.documentId);
      }
      documents.add(document.documentId);
      documentCount += 1;
      const normalized = document.text.normalize("NFC").replace(/\s+/gu, " ").trim();
      const previousSplit = normalizedTexts.get(normalized);
      if (previousSplit !== undefined) {
        throw new TypeError("El dataset contiene texto documental duplicado; particiones implicadas: " +
          previousSplit + " y " + record.split + ".");
      }
      normalizedTexts.set(normalized, record.split);
    }
  }

  return Object.freeze({
    contractVersion: NARRATIVE_SUPERVISION_CONTRACT_VERSION,
    recordCount: records.length,
    storyCount: stories.size,
    documentCount,
    questionCount,
    recordsBySplit: Object.freeze({ ...recordsBySplit }),
    recordsByReviewStatus: Object.freeze({ ...recordsByReviewStatus })
  });
}


export interface NarrativeSupervisionTrainingExample {
  readonly exampleId: string;
  readonly storyId: string;
  readonly language: DocumentLanguageCode;
  readonly variantTag: string;
  readonly task: NarrativeSupervisionTask;
  readonly question: string;
  readonly contextDocuments: readonly NarrativeSupervisionDocument[];
  readonly target: {
    readonly kind: "answer" | "abstain" | "contradiction" | "continuation";
    readonly text: string;
  };
  readonly evidence: readonly NarrativeSupervisionEvidence[];
  readonly rationale: string;
  readonly provenance: {
    readonly sourceKind: "original" | "external";
    readonly sourceId: string;
    readonly licenseId: string;
    readonly reviewerId: string;
    readonly reviewedAt: string;
  };
}

export interface NarrativeSupervisionTrainingFeed {
  readonly schemaVersion: "1.0.0";
  readonly datasetAudit: NarrativeSupervisionDatasetAudit;
  readonly trainRecordCount: number;
  readonly excludedSyntheticRecordCount: number;
  readonly excludedCalibrationRecordCount: number;
  readonly excludedTestRecordCount: number;
  readonly exampleCount: number;
  readonly targetLanguageCount: number;
  readonly observedLanguageCount: number;
  readonly languageCoverage: number;
  readonly missingLanguages: readonly DocumentLanguageCode[];
  readonly targetVariantCount: number;
  readonly observedVariantCount: number;
  readonly variantCoverage: number;
  readonly missingVariants: readonly string[];
  readonly examplesByLanguage: Readonly<Record<string, number>>;
  readonly examplesByVariant: Readonly<Record<string, number>>;
  readonly examplesByTask: Readonly<Record<NarrativeSupervisionTask, number>>;
  readonly examples: readonly NarrativeSupervisionTrainingExample[];
}

/**
 * Converts only human-reviewed TRAIN records into evidence-carrying examples.
 * Calibration and test records are counted but never copied into examples.
 * Full story documents remain attached so downstream training can learn from
 * long-distance narrative context rather than isolated answer snippets.
 */
export function createNarrativeSupervisionTrainingFeed(
  values: readonly unknown[],
  options: { readonly expectedVariantTags?: readonly string[] } = {}
): NarrativeSupervisionTrainingFeed {
  const datasetAudit = validateNarrativeSupervisionDataset(values);
  const records = values.map(validateNarrativeSupervisionRecord);
  if (!isRecord(options)) throw new TypeError("options del feed debe ser un objeto plano.");
  const expectedVariantTags = options.expectedVariantTags === undefined
    ? [...new Set(records.map(record => record.variantTag))].sort((a, b) => a.localeCompare(b))
    : requireArray(options.expectedVariantTags, "options.expectedVariantTags", 97)
      .map((value, index) => requireText(value, "options.expectedVariantTags[" + index + "]", 128));
  if (expectedVariantTags.length === 0 ||
      new Set(expectedVariantTags.map(tag => tag.toLowerCase())).size !== expectedVariantTags.length) {
    throw new TypeError("expectedVariantTags debe contener etiquetas únicas.");
  }
  const expectedVariantSet = new Set(expectedVariantTags);
  for (const record of records) {
    if (!expectedVariantSet.has(record.variantTag)) {
      throw new TypeError("La variante del feed no pertenece al catálogo esperado: " + record.variantTag);
    }
  }
  const trainingRecords = records.filter(record => record.split === "train" && record.review.status === "human-verified");
  const excludedSyntheticRecordCount = records.filter(record => record.split === "train" && record.review.status === "synthetic-test").length;
  const calibrationRecords = records.filter(record => record.split === "calibration");
  const testRecords = records.filter(record => record.split === "test");
  const examples: NarrativeSupervisionTrainingExample[] = [];
  const examplesByLanguage: Record<string, number> = Object.create(null) as Record<string, number>;
  const examplesByVariant: Record<string, number> = Object.create(null) as Record<string, number>;
  for (const language of DOCUMENT_LANGUAGE_CODES) examplesByLanguage[language] = 0;
  for (const variant of expectedVariantTags) examplesByVariant[variant] = 0;
  const examplesByTask = Object.fromEntries(
    NARRATIVE_SUPERVISION_TASKS.map(task => [task, 0])
  ) as Record<NarrativeSupervisionTask, number>;

  for (const record of trainingRecords) {
    if (record.review.status !== "human-verified") continue;
    for (const question of record.questions) {
      const target = question.answerability === "insufficient"
        ? Object.freeze({ kind: "abstain" as const, text: "[INSUFFICIENT_INFORMATION]" })
        : question.answerability === "contradictory"
          ? Object.freeze({ kind: "contradiction" as const, text: question.expectedAnswer as string })
          : question.task === "story-continuation"
            ? Object.freeze({ kind: "continuation" as const, text: question.expectedAnswer as string })
            : Object.freeze({ kind: "answer" as const, text: question.expectedAnswer as string });

      examplesByLanguage[record.language] = (examplesByLanguage[record.language] ?? 0) + 1;
      examplesByVariant[record.variantTag] = (examplesByVariant[record.variantTag] ?? 0) + 1;
      examplesByTask[question.task] += 1;
      examples.push(Object.freeze({
        exampleId: JSON.stringify([record.storyId, question.id]),
        storyId: record.storyId,
        language: record.language,
        variantTag: record.variantTag,
        task: question.task,
        question: question.question,
        contextDocuments: record.documents,
        target,
        evidence: question.evidence,
        rationale: question.rationale,
        provenance: Object.freeze({
          sourceKind: record.source.kind,
          sourceId: record.source.sourceId,
          licenseId: record.source.licenseId,
          reviewerId: record.review.reviewerId,
          reviewedAt: record.review.reviewedAt
        })
      }));
    }
  }

  const observedLanguages = new Set(
    Object.entries(examplesByLanguage).filter(([, count]) => count > 0).map(([language]) => language)
  );
  const observedVariants = new Set(
    Object.entries(examplesByVariant).filter(([, count]) => count > 0).map(([variant]) => variant)
  );
  const missingLanguages = DOCUMENT_LANGUAGE_CODES.filter(language => !observedLanguages.has(language));
  const missingVariants = expectedVariantTags.filter(variant => !observedVariants.has(variant));
  return Object.freeze({
    schemaVersion: "1.0.0",
    datasetAudit,
    trainRecordCount: trainingRecords.length,
    excludedSyntheticRecordCount,
    excludedCalibrationRecordCount: calibrationRecords.length,
    excludedTestRecordCount: testRecords.length,
    exampleCount: examples.length,
    targetLanguageCount: DOCUMENT_LANGUAGE_CODES.length,
    observedLanguageCount: observedLanguages.size,
    languageCoverage: observedLanguages.size / DOCUMENT_LANGUAGE_CODES.length,
    missingLanguages: Object.freeze([...missingLanguages]),
    targetVariantCount: expectedVariantTags.length,
    observedVariantCount: observedVariants.size,
    variantCoverage: observedVariants.size / expectedVariantTags.length,
    missingVariants: Object.freeze([...missingVariants]),
    examplesByLanguage: Object.freeze({ ...examplesByLanguage }),
    examplesByVariant: Object.freeze({ ...examplesByVariant }),
    examplesByTask: Object.freeze({ ...examplesByTask }),
    examples: Object.freeze(examples)
  });
}


export interface NarrativeSupervisionPredictionCitation {
  readonly documentId: string;
  readonly revision: number;
  readonly start: number;
  readonly end: number;
  readonly excerpt: string;
}
export interface NarrativeSupervisionPrediction {
  readonly storyId: string;
  readonly questionId: string;
  readonly targetKind: "answer" | "abstain" | "contradiction" | "continuation";
  readonly text: string | null;
  readonly citations: readonly NarrativeSupervisionPredictionCitation[];
}
export type NarrativeSupervisionTargetKind = NarrativeSupervisionPrediction["targetKind"];
export interface NarrativeSupervisionTargetKindClassMetrics {
  readonly support: number;
  readonly predicted: number;
  readonly truePositive: number;
  readonly precision: number | null;
  readonly recall: number | null;
  readonly f1: number | null;
}
export interface NarrativeSupervisionEvaluationGroup {
  readonly examples: number;
  readonly targetKindCorrect: number;
  readonly targetKindAccuracy: number;
  readonly targetKindMacroF1: number | null;
  readonly targetKindBalancedAccuracy: number | null;
  readonly targetKindByClass: Readonly<Record<NarrativeSupervisionTargetKind, NarrativeSupervisionTargetKindClassMetrics>>;
  readonly targetKindConfusion: Readonly<Record<NarrativeSupervisionTargetKind, Readonly<Record<NarrativeSupervisionTargetKind, number>>>>;
  readonly exactTextCompared: number;
  readonly exactTextMatches: number;
  readonly strictTextMatchAccuracy: number | null;
  readonly predictionsWithCitations: number;
  readonly citationCoverage: number;
  readonly citations: number;
  readonly supportedCitations: number;
  readonly citationSupportRate: number | null;
  /** Counts only required, reviewed evidence spans cited with exact source offsets. */
  readonly evidenceSpanCount: number;
  readonly evidenceSpansCited: number;
  readonly evidenceSpanRecall: number | null;
  readonly evidenceBearingQuestions: number;
  readonly completeEvidenceQuestions: number;
  readonly completeEvidenceRate: number | null;
  readonly crossDocumentEvidenceQuestions: number;
  readonly completeCrossDocumentEvidenceQuestions: number;
  readonly crossDocumentEvidenceCompleteness: number | null;
}
export interface NarrativeSupervisionEvaluationReport {
  readonly schemaVersion: "1.0.0";
  readonly evaluationSplit: "test";
  readonly storyCount: number;
  readonly documentCount: number;
  readonly questionCount: number;
  readonly targetLanguageCount: number;
  readonly observedLanguageCount: number;
  readonly languageCoverage: number;
  readonly missingLanguages: readonly DocumentLanguageCode[];
  readonly targetVariantCount: number;
  readonly observedVariantCount: number;
  readonly variantCoverage: number;
  readonly missingVariants: readonly string[];
  readonly metrics: NarrativeSupervisionEvaluationGroup;
  readonly byLanguage: Readonly<Record<string, NarrativeSupervisionEvaluationGroup>>;
  readonly byVariant: Readonly<Record<string, NarrativeSupervisionEvaluationGroup>>;
  readonly byTask: Readonly<Record<NarrativeSupervisionTask, NarrativeSupervisionEvaluationGroup>>;
  readonly limitations: readonly string[];
}

const NARRATIVE_TARGET_KINDS = Object.freeze([
  "answer", "abstain", "contradiction", "continuation"
] as const satisfies readonly NarrativeSupervisionTargetKind[]);
type MutableNarrativeTargetKindConfusion = Record<NarrativeSupervisionTargetKind, Record<NarrativeSupervisionTargetKind, number>>;
interface MutableNarrativeEvaluationGroup {
  examples: number;
  targetKindCorrect: number;
  targetKindConfusion: MutableNarrativeTargetKindConfusion;
  exactTextCompared: number;
  exactTextMatches: number;
  predictionsWithCitations: number;
  citations: number;
  supportedCitations: number;
  evidenceSpanCount: number;
  evidenceSpansCited: number;
  evidenceBearingQuestions: number;
  completeEvidenceQuestions: number;
  crossDocumentEvidenceQuestions: number;
  completeCrossDocumentEvidenceQuestions: number;
}
function createMutableNarrativeEvaluationGroup(): MutableNarrativeEvaluationGroup {
  const targetKindConfusion = Object.fromEntries(NARRATIVE_TARGET_KINDS.map(gold =>
    [gold, Object.fromEntries(NARRATIVE_TARGET_KINDS.map(predicted => [predicted, 0]))]
  )) as MutableNarrativeTargetKindConfusion;
  return {
    examples: 0, targetKindCorrect: 0, targetKindConfusion,
    exactTextCompared: 0, exactTextMatches: 0,
    predictionsWithCitations: 0, citations: 0, supportedCitations: 0,
    evidenceSpanCount: 0, evidenceSpansCited: 0,
    evidenceBearingQuestions: 0, completeEvidenceQuestions: 0,
    crossDocumentEvidenceQuestions: 0, completeCrossDocumentEvidenceQuestions: 0
  };
}
function freezeNarrativeEvaluationGroup(group: MutableNarrativeEvaluationGroup): NarrativeSupervisionEvaluationGroup {
  const targetKindByClass = Object.fromEntries(NARRATIVE_TARGET_KINDS.map(kind => {
    const support = NARRATIVE_TARGET_KINDS.reduce((sum, predicted) => sum + group.targetKindConfusion[kind][predicted], 0);
    const predicted = NARRATIVE_TARGET_KINDS.reduce((sum, gold) => sum + group.targetKindConfusion[gold][kind], 0);
    const truePositive = group.targetKindConfusion[kind][kind];
    const precision = predicted ? truePositive / predicted : null;
    const recall = support ? truePositive / support : null;
    const f1 = precision !== null && recall !== null && precision + recall > 0
      ? 2 * precision * recall / (precision + recall) : precision === 0 || recall === 0 ? 0 : null;
    return [kind, Object.freeze({ support, predicted, truePositive, precision, recall, f1 })];
  })) as Record<NarrativeSupervisionTargetKind, NarrativeSupervisionTargetKindClassMetrics>;
  const supportedClasses = NARRATIVE_TARGET_KINDS.filter(kind => targetKindByClass[kind].support > 0);
  const targetKindMacroF1 = supportedClasses.length
    ? supportedClasses.reduce((sum, kind) => sum + (targetKindByClass[kind].f1 ?? 0), 0) / supportedClasses.length
    : null;
  const targetKindBalancedAccuracy = supportedClasses.length
    ? supportedClasses.reduce((sum, kind) => sum + (targetKindByClass[kind].recall ?? 0), 0) / supportedClasses.length
    : null;
  const targetKindConfusion = Object.freeze(Object.fromEntries(NARRATIVE_TARGET_KINDS.map(gold =>
    [gold, Object.freeze({ ...group.targetKindConfusion[gold] })]
  ))) as Readonly<Record<NarrativeSupervisionTargetKind, Readonly<Record<NarrativeSupervisionTargetKind, number>>>>;
  return Object.freeze({
    examples: group.examples,
    targetKindCorrect: group.targetKindCorrect,
    targetKindAccuracy: group.examples ? group.targetKindCorrect / group.examples : 0,
    targetKindMacroF1,
    targetKindBalancedAccuracy,
    targetKindByClass: Object.freeze(targetKindByClass),
    targetKindConfusion,
    exactTextCompared: group.exactTextCompared,
    exactTextMatches: group.exactTextMatches,
    strictTextMatchAccuracy: group.exactTextCompared
      ? group.exactTextMatches / group.exactTextCompared : null,
    predictionsWithCitations: group.predictionsWithCitations,
    citationCoverage: group.examples ? group.predictionsWithCitations / group.examples : 0,
    citations: group.citations,
    supportedCitations: group.supportedCitations,
    citationSupportRate: group.citations
      ? group.supportedCitations / group.citations : null,
    evidenceSpanCount: group.evidenceSpanCount,
    evidenceSpansCited: group.evidenceSpansCited,
    evidenceSpanRecall: group.evidenceSpanCount
      ? group.evidenceSpansCited / group.evidenceSpanCount : null,
    evidenceBearingQuestions: group.evidenceBearingQuestions,
    completeEvidenceQuestions: group.completeEvidenceQuestions,
    completeEvidenceRate: group.evidenceBearingQuestions
      ? group.completeEvidenceQuestions / group.evidenceBearingQuestions : null,
    crossDocumentEvidenceQuestions: group.crossDocumentEvidenceQuestions,
    completeCrossDocumentEvidenceQuestions: group.completeCrossDocumentEvidenceQuestions,
    crossDocumentEvidenceCompleteness: group.crossDocumentEvidenceQuestions
      ? group.completeCrossDocumentEvidenceQuestions / group.crossDocumentEvidenceQuestions : null
  });
}
function normalizeNarrativeAnswer(value: string): string {
  return value.normalize("NFKC").toLocaleLowerCase("und").replace(/\s+/gu, " ").trim();
}
function expectedNarrativeTarget(question: NarrativeSupervisionQuestion): {
  kind: NarrativeSupervisionPrediction["targetKind"];
  text: string | null;
} {
  if (question.answerability === "insufficient") {
    return { kind: "abstain", text: null };
  }
  if (question.answerability === "contradictory") {
    return { kind: "contradiction", text: question.expectedAnswer };
  }
  if (question.task === "story-continuation") {
    return { kind: "continuation", text: question.expectedAnswer };
  }
  return { kind: "answer", text: question.expectedAnswer };
}

/**
 * Evaluates one prediction per held-out question. This is a strict, evidence-
 * integrity diagnostic: normalized exact text match is not semantic equivalence.
 * The evaluator never treats a lexical overlap or any unverified inference as gold.
 */
export function evaluateNarrativeSupervisionPredictions(
  values: readonly unknown[],
  predictionValues: readonly unknown[],
  options: { readonly expectedVariantTags?: readonly string[] } = {}
): NarrativeSupervisionEvaluationReport {
  const datasetAudit = validateNarrativeSupervisionDataset(values);
  const records = values.map(validateNarrativeSupervisionRecord);
  if (records.some(record => record.split !== "test")) {
    throw new TypeError("La evaluación narrativa independiente solo admite registros de partición test.");
  }
  const predictionRows = requireArray(predictionValues, "predictions", 100_000, 0);
  const expected = new Map<string, {
    record: NarrativeSupervisionRecord;
    question: NarrativeSupervisionQuestion;
  }>();
  const documentsByStory = new Map<string, Map<string, NarrativeSupervisionDocument>>();
  for (const record of records) {
    documentsByStory.set(record.storyId, new Map(record.documents.map(document => [document.documentId, document])));
    for (const question of record.questions) {
      const key = JSON.stringify([record.storyId, question.id]);
      if (expected.has(key)) throw new TypeError("La evaluación contiene una identidad story/question duplicada.");
      expected.set(key, { record, question });
    }
  }
  if (predictionRows.length !== expected.size) {
    throw new RangeError("Debe existir exactamente una predicción por pregunta de evaluación.");
  }
  const seenPredictions = new Set<string>();
  const metrics = createMutableNarrativeEvaluationGroup();
  if (!isRecord(options)) throw new TypeError("options de evaluación debe ser un objeto plano.");
  const expectedVariantTags = options.expectedVariantTags === undefined
    ? [...new Set(records.map(record => record.variantTag))].sort((a, b) => a.localeCompare(b))
    : requireArray(options.expectedVariantTags, "options.expectedVariantTags", 97)
      .map((value, index) => requireText(value, "options.expectedVariantTags[" + index + "]", 128));
  if (expectedVariantTags.length === 0 ||
      new Set(expectedVariantTags.map(tag => tag.toLowerCase())).size !== expectedVariantTags.length) {
    throw new TypeError("expectedVariantTags debe contener etiquetas únicas.");
  }
  const expectedVariantSet = new Set(expectedVariantTags);
  for (const record of records) {
    if (!expectedVariantSet.has(record.variantTag)) {
      throw new TypeError("La variante del test no pertenece al catálogo esperado: " + record.variantTag);
    }
  }
  const byLanguage = new Map<string, MutableNarrativeEvaluationGroup>(
    DOCUMENT_LANGUAGE_CODES.map(language => [language, createMutableNarrativeEvaluationGroup()] as const)
  );
  const byVariant = new Map<string, MutableNarrativeEvaluationGroup>(
    expectedVariantTags.map(variant => [variant, createMutableNarrativeEvaluationGroup()] as const)
  );
  const byTask = new Map<NarrativeSupervisionTask, MutableNarrativeEvaluationGroup>(
    NARRATIVE_SUPERVISION_TASKS.map(task => [task, createMutableNarrativeEvaluationGroup()] as const)
  );

  for (let index = 0; index < predictionRows.length; index += 1) {
    const raw = predictionRows[index];
    if (!isRecord(raw)) throw new TypeError("predictions[" + index + "] debe ser un objeto.");
    const storyId = requireText(raw.storyId, "prediction.storyId", 512);
    const questionId = requireText(raw.questionId, "prediction.questionId", 512);
    const key = JSON.stringify([storyId, questionId]);
    const item = expected.get(key);
    if (!item) throw new TypeError("La predicción no corresponde a una pregunta del test: " + key);
    if (seenPredictions.has(key)) throw new TypeError("La evaluación contiene predicciones duplicadas: " + key);
    seenPredictions.add(key);

    const targetKind = raw.targetKind;
    if (targetKind !== "answer" && targetKind !== "abstain" &&
        targetKind !== "contradiction" && targetKind !== "continuation") {
      throw new TypeError("prediction.targetKind no es válido.");
    }
    const text = raw.text === null ? null : requireText(raw.text, "prediction.text", 32_768);
    if ((targetKind === "abstain") !== (text === null)) {
      throw new TypeError("La abstención debe usar text=null y las demás salidas requieren texto.");
    }
    const rawCitations = requireArray(raw.citations, "prediction.citations", MAX_NARRATIVE_SUPERVISION_EVIDENCE, 0);
    const storyDocuments = documentsByStory.get(storyId)!;
    const goldEvidence = item.question.evidence;
    const citationKeys = new Set<string>();
    const citedEvidenceKeys = new Set<string>();
    let supportedCitations = 0;
    for (let citationIndex = 0; citationIndex < rawCitations.length; citationIndex += 1) {
      const rawCitation = rawCitations[citationIndex];
      if (!isRecord(rawCitation)) throw new TypeError("prediction.citations[" + citationIndex + "] debe ser un objeto.");
      const documentId = requireText(rawCitation.documentId, "citation.documentId", 512);
      const document = storyDocuments.get(documentId);
      if (!document) throw new TypeError("La cita apunta a un documento ajeno a la historia.");
      const revision = requireInteger(rawCitation.revision, "citation.revision", 1);
      if (revision !== document.revision) throw new TypeError("La cita pertenece a una revisión distinta del test.");
      const start = requireInteger(rawCitation.start, "citation.start", 0);
      const end = requireInteger(rawCitation.end, "citation.end", 1);
      if (end <= start || end > document.text.length) throw new RangeError("Los offsets de una cita están fuera del texto fuente.");
      const excerpt = requireText(rawCitation.excerpt, "citation.excerpt", 16_384);
      if (document.text.slice(start, end) !== excerpt) {
        throw new TypeError("La cita no coincide exactamente con el texto de evaluación.");
      }
      const citationKey = documentId + ":" + revision + ":" + start + ":" + end;
      if (citationKeys.has(citationKey)) throw new TypeError("La predicción contiene citas duplicadas.");
      citationKeys.add(citationKey);
      if (goldEvidence.some(evidence => evidence.documentId === documentId &&
          evidence.revision === revision && evidence.start === start && evidence.end === end &&
          evidence.excerpt === excerpt)) {
        supportedCitations += 1;
        citedEvidenceKeys.add(citationKey);
      }
    }

    const evidenceSpansCited = goldEvidence.filter(evidence =>
      citedEvidenceKeys.has(evidence.documentId + ":" + evidence.revision + ":" +
        evidence.start + ":" + evidence.end)
    ).length;
    const hasRequiredEvidence = goldEvidence.length > 0;
    const completeEvidence = hasRequiredEvidence && evidenceSpansCited === goldEvidence.length;
    const needsCrossDocumentEvidence = new Set(goldEvidence.map(evidence => evidence.documentId)).size > 1;

    const gold = expectedNarrativeTarget(item.question);
    const targetKindCorrect = targetKind === gold.kind;
    metrics.examples += 1;
    metrics.targetKindConfusion[gold.kind][targetKind] += 1;
    if (targetKindCorrect) metrics.targetKindCorrect += 1;
    if (gold.text !== null) {
      metrics.exactTextCompared += 1;
      if (text !== null && normalizeNarrativeAnswer(text) === normalizeNarrativeAnswer(gold.text)) {
        metrics.exactTextMatches += 1;
      }
    }
    if (rawCitations.length > 0) metrics.predictionsWithCitations += 1;
    metrics.citations += rawCitations.length;
    metrics.supportedCitations += supportedCitations;

    const localeGroup = byLanguage.get(item.record.language) ?? createMutableNarrativeEvaluationGroup();
    const variantGroup = byVariant.get(item.record.variantTag) ?? createMutableNarrativeEvaluationGroup();
    const taskGroup = byTask.get(item.question.task)!;
    for (const group of [localeGroup, variantGroup, taskGroup]) {
      group.examples += 1;
      group.targetKindConfusion[gold.kind][targetKind] += 1;
      if (targetKindCorrect) group.targetKindCorrect += 1;
      if (gold.text !== null) {
        group.exactTextCompared += 1;
        if (text !== null && normalizeNarrativeAnswer(text) === normalizeNarrativeAnswer(gold.text)) {
          group.exactTextMatches += 1;
        }
      }
      if (rawCitations.length > 0) group.predictionsWithCitations += 1;
      group.citations += rawCitations.length;
      group.supportedCitations += supportedCitations;
    }
    // A complete answer must cite every reviewed span required by its gold
    // annotation. Multi-document cases are tracked separately to expose
    // answers that cite only the nearest chapter while ignoring distant facts.
    for (const group of [metrics, localeGroup, variantGroup, taskGroup]) {
      group.evidenceSpanCount += goldEvidence.length;
      group.evidenceSpansCited += evidenceSpansCited;
      if (hasRequiredEvidence) {
        group.evidenceBearingQuestions += 1;
        if (completeEvidence) group.completeEvidenceQuestions += 1;
      }
      if (needsCrossDocumentEvidence) {
        group.crossDocumentEvidenceQuestions += 1;
        if (completeEvidence) group.completeCrossDocumentEvidenceQuestions += 1;
      }
    }
    byLanguage.set(item.record.language, localeGroup);
    byVariant.set(item.record.variantTag, variantGroup);
  }

  const observedLanguages = new Set(records.map(record => record.language));
  const observedVariants = new Set(records.map(record => record.variantTag));
  const missingLanguages = DOCUMENT_LANGUAGE_CODES.filter(language => !observedLanguages.has(language));
  const missingVariants = expectedVariantTags.filter(variant => !observedVariants.has(variant));
  return Object.freeze({
    schemaVersion: "1.0.0",
    evaluationSplit: "test",
    storyCount: datasetAudit.storyCount,
    documentCount: datasetAudit.documentCount,
    questionCount: expected.size,
    targetLanguageCount: DOCUMENT_LANGUAGE_CODES.length,
    observedLanguageCount: observedLanguages.size,
    languageCoverage: observedLanguages.size / DOCUMENT_LANGUAGE_CODES.length,
    missingLanguages: Object.freeze([...missingLanguages]),
    targetVariantCount: expectedVariantTags.length,
    observedVariantCount: observedVariants.size,
    variantCoverage: observedVariants.size / expectedVariantTags.length,
    missingVariants: Object.freeze([...missingVariants]),
    metrics: freezeNarrativeEvaluationGroup(metrics),
    byLanguage: Object.freeze(Object.fromEntries([...byLanguage].sort(([a], [b]) => a.localeCompare(b))
      .map(([key, group]) => [key, freezeNarrativeEvaluationGroup(group)]))),
    byVariant: Object.freeze(Object.fromEntries([...byVariant].sort(([a], [b]) => a.localeCompare(b))
      .map(([key, group]) => [key, freezeNarrativeEvaluationGroup(group)]))),
    byTask: Object.freeze(Object.fromEntries(NARRATIVE_SUPERVISION_TASKS.map(task =>
      [task, freezeNarrativeEvaluationGroup(byTask.get(task)!)]))) as Readonly<Record<NarrativeSupervisionTask, NarrativeSupervisionEvaluationGroup>>,
    limitations: Object.freeze([
      "Normalized exact text match is a strict string metric, not semantic equivalence.",
      "Exact citation support measures matching reviewed spans, not the truth of an inference.",
      "Evidence completeness measures coverage of supplied reviewed spans only; it cannot prove that those spans exhaust all relevant evidence or that an interpretation is true.",
      "Cross-document evidence completeness requires every reviewed span across every cited source document to be present.",
      "Story continuation needs separate human or adjudicated coherence scoring; exact-match alone is not a quality judgment.",
      "One held-out story collection is not sufficient to claim generalization across all 30 languages and 97 variants."
    ])
  });
}
