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
  readonly review: { readonly status: "human-verified"; readonly reviewerId: string; readonly reviewedAt: string; };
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

  if (!isRecord(value.review) || value.review.status !== "human-verified") {
    throw new TypeError("La supervisión debe declarar revisión humana verificada.");
  }
  const review = Object.freeze({
    status: "human-verified" as const,
    reviewerId: requireText(value.review.reviewerId, "review.reviewerId", 512),
    reviewedAt: requireReviewDate(value.review.reviewedAt)
  });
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
  let documentCount = 0;
  let questionCount = 0;

  for (let index = 0; index < records.length; index += 1) {
    const record = validateNarrativeSupervisionRecord(records[index]);
    if (stories.has(record.storyId)) {
      throw new TypeError("El dataset reutiliza una historia entre registros o particiones: " + record.storyId);
    }
    stories.add(record.storyId);
    recordsBySplit[record.split] += 1;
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
    recordsBySplit: Object.freeze({ ...recordsBySplit })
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
  readonly excludedCalibrationRecordCount: number;
  readonly excludedTestRecordCount: number;
  readonly exampleCount: number;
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
  values: readonly unknown[]
): NarrativeSupervisionTrainingFeed {
  const datasetAudit = validateNarrativeSupervisionDataset(values);
  const records = values.map(validateNarrativeSupervisionRecord);
  const trainingRecords = records.filter(record => record.split === "train");
  const calibrationRecords = records.filter(record => record.split === "calibration");
  const testRecords = records.filter(record => record.split === "test");
  const examples: NarrativeSupervisionTrainingExample[] = [];
  const examplesByLanguage: Record<string, number> = Object.create(null) as Record<string, number>;
  const examplesByVariant: Record<string, number> = Object.create(null) as Record<string, number>;
  const examplesByTask = Object.fromEntries(
    NARRATIVE_SUPERVISION_TASKS.map(task => [task, 0])
  ) as Record<NarrativeSupervisionTask, number>;

  for (const record of trainingRecords) {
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
        exampleId: record.storyId + "::" + question.id,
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

  return Object.freeze({
    schemaVersion: "1.0.0",
    datasetAudit,
    trainRecordCount: trainingRecords.length,
    excludedCalibrationRecordCount: calibrationRecords.length,
    excludedTestRecordCount: testRecords.length,
    exampleCount: examples.length,
    examplesByLanguage: Object.freeze({ ...examplesByLanguage }),
    examplesByVariant: Object.freeze({ ...examplesByVariant }),
    examplesByTask: Object.freeze({ ...examplesByTask }),
    examples: Object.freeze(examples)
  });
}
