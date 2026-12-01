import type { MultilingualCorpusRecordEvidence } from "./multilingual-corpus-readiness.js";

export const MULTILINGUAL_GOLD_ANNOTATION_VERSION = "0.1.0";

export const MULTILINGUAL_GOLD_TASKS = Object.freeze([
  "lexical-sense",
  "named-entity",
  "morphology",
  "syntax",
  "semantic-role",
  "discourse-function",
  "pragmatic-intent",
  "sentiment",
  "register"
] as const);

export type MultilingualGoldTask = typeof MULTILINGUAL_GOLD_TASKS[number];

/**
 * One annotator's judgment over a UTF-16 span in the immutable canonical snapshot.
 * Independent judgments are stored as separate rows; adjudication must not overwrite them.
 */
export interface MultilingualGoldAnnotation {
  readonly annotationId: string;
  readonly recordId: string;
  readonly language: string;
  readonly variantTag: string;
  readonly task: MultilingualGoldTask;
  readonly spanStartUtf16: number;
  readonly spanEndUtf16: number;
  readonly label: string;
  readonly rationale: string;
  readonly annotatorReference: string;
  readonly guidelineVersion: string;
}

export interface MultilingualGoldAnnotationValidation {
  readonly valid: boolean;
  readonly errors: readonly string[];
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 &&
    value === value.trim() && !/[\u0000-\u001f\u007f]/u.test(value);
}

function isUtf16Boundary(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return true;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return !(before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff);
}

/**
 * Validates annotation linkage and span boundaries against the canonical snapshot.
 * This does not judge linguistic correctness, annotator independence, or gold quality.
 */
export function validateMultilingualGoldAnnotation(
  annotation: unknown,
  corpusRecord: MultilingualCorpusRecordEvidence,
  canonicalText: string
): MultilingualGoldAnnotationValidation {
  const errors: string[] = [];
  if (!corpusRecord || typeof corpusRecord !== "object" || Array.isArray(corpusRecord)) {
    return Object.freeze({ valid: false, errors: Object.freeze(["corpus-record-must-be-object"]) });
  }
  if (typeof canonicalText !== "string") {
    return Object.freeze({ valid: false, errors: Object.freeze(["canonical-text-must-be-string"]) });
  }
  if (!annotation || typeof annotation !== "object" || Array.isArray(annotation)) {
    return Object.freeze({ valid: false, errors: Object.freeze(["annotation-must-be-object"]) });
  }
  const value = annotation as Partial<MultilingualGoldAnnotation>;
  if (!nonEmpty(value.annotationId)) errors.push("annotation-id-invalid");
  if (value.recordId !== corpusRecord.recordId) errors.push("annotation-record-mismatch");
  if (value.language !== corpusRecord.language) errors.push("annotation-language-mismatch");
  if (value.variantTag !== corpusRecord.variantTag) errors.push("annotation-variant-mismatch");
  if (!MULTILINGUAL_GOLD_TASKS.includes(value.task as MultilingualGoldTask)) errors.push("annotation-task-unsupported");
  if (!Number.isSafeInteger(value.spanStartUtf16) || !Number.isSafeInteger(value.spanEndUtf16) ||
      (value.spanStartUtf16 as number) < 0 || (value.spanEndUtf16 as number) <= (value.spanStartUtf16 as number) ||
      (value.spanEndUtf16 as number) > canonicalText.length) {
    errors.push("annotation-span-out-of-range");
  } else if (!isUtf16Boundary(canonicalText, value.spanStartUtf16 as number) ||
      !isUtf16Boundary(canonicalText, value.spanEndUtf16 as number)) {
    errors.push("annotation-span-splits-surrogate-pair");
  }
  if (!nonEmpty(value.label)) errors.push("annotation-label-missing");
  if (!nonEmpty(value.rationale)) errors.push("annotation-rationale-missing");
  if (!nonEmpty(value.annotatorReference)) errors.push("annotation-annotator-reference-missing");
  if (!nonEmpty(value.guidelineVersion)) errors.push("annotation-guideline-version-missing");
  return Object.freeze({ valid: errors.length === 0, errors: Object.freeze(errors) });
}
