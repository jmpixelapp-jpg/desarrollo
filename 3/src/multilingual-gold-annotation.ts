import { createHash } from "node:crypto";
import type { MultilingualCorpusRecordEvidence } from "./multilingual-corpus-readiness.js";
import type { InterpretationGoldAnnotation } from "./multilingual-interpretation-evaluation.js";
import { getMultilingualLocaleReviewProfile } from "./multilingual-locale-review-catalog.js";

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
  readonly snapshotReference: string;
  readonly canonicalTextSha256: string;
  readonly reviewUnitId: string;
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

export interface MultilingualGoldAdjudication {
  readonly adjudicationId: string;
  readonly reviewUnitId: string;
  readonly recordId: string;
  readonly snapshotReference: string;
  readonly canonicalTextSha256: string;
  readonly language: string;
  readonly variantTag: string;
  readonly task: MultilingualGoldTask;
  readonly spanStartUtf16: number;
  readonly spanEndUtf16: number;
  readonly label: string;
  readonly rationale: string;
  readonly sourceAnnotationIds: readonly string[];
  readonly adjudicatorReference: string;
  readonly guidelineVersion: string;
}

export interface MultilingualLocaleGuidelineApproval {
  readonly approvalId: string;
  readonly language: string;
  readonly variantTag: string;
  readonly task: MultilingualGoldTask;
  readonly guidelineVersion: string;
  readonly status: "approved";
  readonly reviewerReferences: readonly [string, string];
  readonly approverReference: string;
}

export interface MultilingualGoldAnnotationValidation {
  readonly valid: boolean;
  readonly errors: readonly string[];
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 &&
    value === value.trim() && !/[\u0000-\u001f\u007f]/u.test(value);
}

function sha256Utf8(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function utf8ByteLength(text: string): number {
  let length = 0;
  for (const character of text) {
    const codePoint = character.codePointAt(0)!;
    length += codePoint <= 0x7f ? 1 : codePoint <= 0x7ff ? 2 : codePoint <= 0xffff ? 3 : 4;
  }
  return length;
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
  if (!nonEmpty(value.reviewUnitId)) errors.push("annotation-review-unit-invalid");
  if (value.recordId !== corpusRecord.recordId) errors.push("annotation-record-mismatch");
  if (!nonEmpty(value.snapshotReference)) errors.push("annotation-snapshot-reference-missing");
  else if (value.snapshotReference !== corpusRecord.snapshotReference) errors.push("annotation-snapshot-reference-mismatch");
  if (!/^[a-f0-9]{64}$/u.test(value.canonicalTextSha256 ?? "")) errors.push("annotation-canonical-sha256-invalid");
  else if (value.canonicalTextSha256 !== corpusRecord.canonicalTextSha256) errors.push("annotation-canonical-sha256-mismatch");
  if (typeof value.canonicalTextSha256 === "string" && /^[a-f0-9]{64}$/u.test(value.canonicalTextSha256) &&
      value.canonicalTextSha256 !== sha256Utf8(canonicalText)) errors.push("annotation-canonical-text-digest-mismatch");
  if (Number.isSafeInteger(corpusRecord.canonicalTextLengthUtf16) &&
      canonicalText.length !== corpusRecord.canonicalTextLengthUtf16) errors.push("annotation-canonical-text-utf16-length-mismatch");
  if (Number.isSafeInteger(corpusRecord.canonicalTextUtf8ByteLength) &&
      utf8ByteLength(canonicalText) !== corpusRecord.canonicalTextUtf8ByteLength) errors.push("annotation-canonical-text-byte-length-mismatch");
  if (value.language !== corpusRecord.language) errors.push("annotation-language-mismatch");
  if (value.variantTag !== corpusRecord.variantTag) errors.push("annotation-variant-mismatch");
  const localeProfile = typeof value.variantTag === "string"
    ? getMultilingualLocaleReviewProfile(value.variantTag)
    : null;
  if (!localeProfile) errors.push("annotation-variant-outside-review-catalog");
  else if (localeProfile.corpusLanguage !== value.language) errors.push("annotation-variant-language-group-mismatch");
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

/**
 * Validates a final adjudication against at least two distinct independent
 * judgments from the same review unit, then maps it to the evaluation contract.
 */
export function validateMultilingualGoldAdjudication(
  adjudication: unknown,
  annotations: readonly MultilingualGoldAnnotation[],
  corpusRecord: MultilingualCorpusRecordEvidence,
  canonicalText: string,
  guidelineApproval?: unknown
): { readonly valid: boolean; readonly errors: readonly string[]; readonly evaluationGold: InterpretationGoldAnnotation | null } {
  const errors: string[] = [];
  if (!adjudication || typeof adjudication !== "object" || Array.isArray(adjudication)) {
    return Object.freeze({ valid: false, errors: Object.freeze(["adjudication-must-be-object"]), evaluationGold: null });
  }
  if (!Array.isArray(annotations)) errors.push("source-annotations-must-be-array");
  if (!corpusRecord || typeof corpusRecord !== "object" || Array.isArray(corpusRecord)) errors.push("corpus-record-must-be-object");
  if (typeof canonicalText !== "string") errors.push("canonical-text-must-be-string");
  const value = adjudication as Partial<MultilingualGoldAdjudication>;
  for (const [field, code] of [
    ["adjudicationId", "adjudication-id-invalid"],
    ["reviewUnitId", "adjudication-review-unit-invalid"],
    ["recordId", "adjudication-record-invalid"],
    ["snapshotReference", "adjudication-snapshot-reference-missing"],
    ["language", "adjudication-language-invalid"],
    ["variantTag", "adjudication-variant-invalid"],
    ["label", "adjudication-label-missing"],
    ["rationale", "adjudication-rationale-missing"],
    ["adjudicatorReference", "adjudicator-reference-missing"],
    ["guidelineVersion", "adjudication-guideline-version-missing"]
  ] as const) {
    if (!nonEmpty(value[field])) errors.push(code);
  }
  if (!/^[a-f0-9]{64}$/u.test(value.canonicalTextSha256 ?? "")) errors.push("adjudication-canonical-sha256-invalid");
  else if (typeof canonicalText === "string" && value.canonicalTextSha256 !== sha256Utf8(canonicalText)) errors.push("adjudication-canonical-text-digest-mismatch");
  if (corpusRecord && typeof corpusRecord === "object" && typeof canonicalText === "string") {
    if (Number.isSafeInteger(corpusRecord.canonicalTextLengthUtf16) &&
        canonicalText.length !== corpusRecord.canonicalTextLengthUtf16) errors.push("adjudication-canonical-text-utf16-length-mismatch");
    if (Number.isSafeInteger(corpusRecord.canonicalTextUtf8ByteLength) &&
        Buffer.byteLength(canonicalText, "utf8") !== corpusRecord.canonicalTextUtf8ByteLength) errors.push("adjudication-canonical-text-byte-length-mismatch");
  }
  if (!MULTILINGUAL_GOLD_TASKS.includes(value.task as MultilingualGoldTask)) errors.push("adjudication-task-unsupported");
  const localeProfile = typeof value.variantTag === "string"
    ? getMultilingualLocaleReviewProfile(value.variantTag)
    : null;
  if (!localeProfile) errors.push("adjudication-variant-outside-review-catalog");
  else if (localeProfile.corpusLanguage !== value.language) errors.push("adjudication-variant-language-group-mismatch");
  if (!guidelineApproval || typeof guidelineApproval !== "object" || Array.isArray(guidelineApproval)) {
    errors.push("adjudication-guideline-approval-required");
  } else {
    const approval = guidelineApproval as Partial<MultilingualLocaleGuidelineApproval>;
    if (!nonEmpty(approval.approvalId)) errors.push("guideline-approval-id-invalid");
    if (approval.status !== "approved") errors.push("guideline-approval-not-approved");
    if (approval.language !== value.language || approval.variantTag !== value.variantTag ||
        approval.task !== value.task || approval.guidelineVersion !== value.guidelineVersion) {
      errors.push("guideline-approval-scope-mismatch");
    }
    if (!Array.isArray(approval.reviewerReferences) || approval.reviewerReferences.length !== 2 ||
        approval.reviewerReferences.some(reference => !nonEmpty(reference)) ||
        new Set(approval.reviewerReferences).size !== 2) {
      errors.push("guideline-approval-requires-two-reviewers");
    }
    if (!nonEmpty(approval.approverReference) ||
        (Array.isArray(approval.reviewerReferences) && approval.reviewerReferences.includes(approval.approverReference))) {
      errors.push("guideline-approver-must-be-distinct");
    }
  }
  if (!Array.isArray(value.sourceAnnotationIds) || value.sourceAnnotationIds.length < 2 ||
      value.sourceAnnotationIds.some(id => !nonEmpty(id)) ||
      new Set(value.sourceAnnotationIds).size !== value.sourceAnnotationIds.length) {
    errors.push("adjudication-requires-distinct-source-annotations");
  }
  if (corpusRecord && typeof corpusRecord === "object" && !Array.isArray(corpusRecord)) {
    if (value.recordId !== corpusRecord.recordId) errors.push("adjudication-record-mismatch");
    if (value.snapshotReference !== corpusRecord.snapshotReference) errors.push("adjudication-snapshot-reference-mismatch");
    if (value.canonicalTextSha256 !== corpusRecord.canonicalTextSha256) errors.push("adjudication-canonical-sha256-mismatch");
    if (value.language !== corpusRecord.language) errors.push("adjudication-language-mismatch");
    if (value.variantTag !== corpusRecord.variantTag) errors.push("adjudication-variant-mismatch");
  }
  if (typeof canonicalText === "string" &&
      (!Number.isSafeInteger(value.spanStartUtf16) || !Number.isSafeInteger(value.spanEndUtf16) ||
       (value.spanStartUtf16 as number) < 0 || (value.spanEndUtf16 as number) <= (value.spanStartUtf16 as number) ||
       (value.spanEndUtf16 as number) > canonicalText.length)) {
    errors.push("adjudication-span-out-of-range");
  } else if (typeof canonicalText === "string" &&
      (!isUtf16Boundary(canonicalText, value.spanStartUtf16 as number) ||
       !isUtf16Boundary(canonicalText, value.spanEndUtf16 as number))) {
    errors.push("adjudication-span-splits-surrogate-pair");
  }

  let selected: MultilingualGoldAnnotation[] = [];
  if (Array.isArray(annotations) && Array.isArray(value.sourceAnnotationIds)) {
    // Reject ambiguous source rows before indexing: Map would silently keep the last duplicate.
    const byId = new Map<string, MultilingualGoldAnnotation>();
    let duplicateSourceId = false;
    for (const annotation of annotations) {
      if (!annotation || typeof annotation !== "object" || Array.isArray(annotation)) continue;
      const annotationId = (annotation as Partial<MultilingualGoldAnnotation>).annotationId;
      if (typeof annotationId !== "string") continue;
      if (byId.has(annotationId)) duplicateSourceId = true;
      else byId.set(annotationId, annotation);
    }
    if (duplicateSourceId) errors.push("source-annotation-ids-not-unique");
    selected = value.sourceAnnotationIds.map(id => byId.get(id)).filter((item): item is MultilingualGoldAnnotation => item !== undefined);
    if (selected.length !== value.sourceAnnotationIds.length) errors.push("adjudication-source-annotation-not-found");
    const reviewerIds = new Set<string>();
    for (const annotation of selected) {
      const validation = validateMultilingualGoldAnnotation(annotation, corpusRecord, canonicalText);
      if (!validation.valid) errors.push("adjudication-source-annotation-invalid");
      if (annotation.reviewUnitId !== value.reviewUnitId ||
          annotation.recordId !== value.recordId ||
          annotation.snapshotReference !== value.snapshotReference ||
          annotation.canonicalTextSha256 !== value.canonicalTextSha256 ||
          annotation.language !== value.language ||
          annotation.variantTag !== value.variantTag ||
          annotation.task !== value.task) errors.push("adjudication-source-scope-mismatch");
      if (annotation.spanStartUtf16 !== value.spanStartUtf16 ||
          annotation.spanEndUtf16 !== value.spanEndUtf16) errors.push("adjudication-source-span-mismatch");
      if (annotation.guidelineVersion !== value.guidelineVersion) {
        errors.push("adjudication-source-guideline-version-mismatch");
      }
      reviewerIds.add(annotation.annotatorReference);
    }
    if (reviewerIds.size < 2) errors.push("adjudication-requires-two-independent-annotators");
    if (nonEmpty(value.adjudicatorReference) && reviewerIds.has(value.adjudicatorReference)) {
      errors.push("adjudicator-is-source-annotator");
    }
  }
  const uniqueErrors = Object.freeze([...new Set(errors)]);
  const valid = uniqueErrors.length === 0;
  const evaluationGold: InterpretationGoldAnnotation | null = valid ? Object.freeze({
    annotationId: value.adjudicationId!,
    recordId: value.recordId!,
    language: value.language as InterpretationGoldAnnotation["language"],
    phenomenon: value.task!,
    label: value.label!,
    start: value.spanStartUtf16!,
    end: value.spanEndUtf16!,
    reviewerReferences: Object.freeze([...new Set(selected.map(annotation => annotation.annotatorReference))]),
    adjudicated: true
  }) : null;
  return Object.freeze({ valid, errors: uniqueErrors, evaluationGold });
}
