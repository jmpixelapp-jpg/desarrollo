/**
 * RUNTIME-30 — evidence ledger for internal AI linguistic evaluation.
 * Stores case references and outcomes, never raw external corpus text.
 */
import { LANGUAGE_CATALOG } from "./language-catalog.js";

export const RUNTIME30_AI_EVALUATION_SCHEMA = "runtime30-ai-evaluation-ledger/1.0.0" as const;
export const RUNTIME30_AI_EVALUATION_DIMENSIONS = [
  "morphology", "syntax", "semantics", "pragmatics", "integration", "robustness",
] as const;
export const RUNTIME30_AI_EVALUATION_SCENARIOS = [
  "ordinary", "negative", "ambiguous", "adversarial", "abstention",
] as const;

export type Runtime30AIEvaluationDimension = typeof RUNTIME30_AI_EVALUATION_DIMENSIONS[number];
export type Runtime30AIEvaluationScenario = typeof RUNTIME30_AI_EVALUATION_SCENARIOS[number];
export type Runtime30AIEvaluationOutcome = "pass" | "fail" | "inconclusive";
export type Runtime30AIImplementationStatus = "implemented" | "partial" | "not-implemented";
export type Runtime30AIRuntimeStatus = "executed" | "partial" | "unavailable" | "rejected";
export type Runtime30AITechnicalCIStatus = "passed" | "failed" | "pending";
export type Runtime30AIEvaluationStatus = "pending" | "partial" | "accepted-internal" | "failed";
export type Runtime30AIEvaluationSourceClass =
  | "project-original" | "ai-original" | "authorized-external"
  | "synthetic-contract" | "real-unannotated";

export interface Runtime30AIEvaluationCase {
  readonly caseId: string;
  /** Exact catalogued BCP 47 tag. Base tags and variants are evaluated separately. */
  readonly languageTag: string;
  readonly dimension: Runtime30AIEvaluationDimension;
  readonly scenario: Runtime30AIEvaluationScenario;
  readonly sourceClass: Runtime30AIEvaluationSourceClass;
  readonly outcome: Runtime30AIEvaluationOutcome;
  readonly implementationStatus: Runtime30AIImplementationStatus;
  readonly runtimeExecutionStatus: Runtime30AIRuntimeStatus;
  readonly technicalCiStatus: Runtime30AITechnicalCIStatus;
  readonly evidenceRefs: readonly string[];
  readonly commitSha: string;
  readonly runtimeVersion: string;
}

export interface Runtime30AIEvaluationUnit {
  readonly languageTag: string;
  readonly baseLanguage: string;
  readonly isVariant: boolean;
  readonly cases: number;
  readonly passedCases: number;
  readonly failedCases: number;
  readonly inconclusiveCases: number;
  readonly coveredCells: number;
  readonly requiredCells: number;
  readonly implementationStatus: Runtime30AIImplementationStatus;
  readonly runtimeExecutionStatus: Runtime30AIRuntimeStatus;
  readonly technicalCiStatus: Runtime30AITechnicalCIStatus;
  readonly aiEvaluationStatus: Runtime30AIEvaluationStatus;
  readonly missingCells: readonly string[];
}

export interface Runtime30AIEvaluationReport {
  readonly schema: typeof RUNTIME30_AI_EVALUATION_SCHEMA;
  readonly cataloguedLanguages: number;
  readonly cataloguedTags: number;
  readonly evaluatedTags: number;
  readonly acceptedInternalTags: number;
  readonly partialTags: number;
  readonly failedTags: number;
  readonly pendingTags: number;
  readonly caseCount: number;
  readonly units: readonly Runtime30AIEvaluationUnit[];
}

const REQUIRED_CELLS = RUNTIME30_AI_EVALUATION_DIMENSIONS.flatMap(dimension =>
  RUNTIME30_AI_EVALUATION_SCENARIOS.map(scenario => dimension + ":" + scenario)
);
const SOURCE_CLASSES = new Set<Runtime30AIEvaluationSourceClass>([
  "project-original", "ai-original", "authorized-external", "synthetic-contract", "real-unannotated",
]);
const TAGS = LANGUAGE_CATALOG.flatMap(language => [
  { languageTag: language.tag, baseLanguage: language.tag, isVariant: false },
  ...language.variants.map(languageTag => ({
    languageTag, baseLanguage: language.tag, isVariant: true,
  })),
]);
const TAG_BY_CANONICAL = new Map(TAGS.map(item => [item.languageTag, item]));

function validText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Derive status only from recorded evidence. No case means pending, never pass.
 * A tag is accepted internally only after all 30 dimension/scenario cells have
 * at least one passing, implemented, executed and CI-passed case.
 */
export function createRuntime30AIEvaluationReport(
  cases: readonly Runtime30AIEvaluationCase[],
): Runtime30AIEvaluationReport {
  if (!Array.isArray(cases)) throw new TypeError("Evaluation cases must be an array.");
  if (cases.length > 100_000) throw new RangeError("Evaluation case limit exceeded.");
  const ids = new Set<string>();
  for (const item of cases) {
    if (!validText(item.caseId) || ids.has(item.caseId)) throw new Error("Evaluation case IDs must be non-empty and unique.");
    ids.add(item.caseId);
    if (!TAG_BY_CANONICAL.has(item.languageTag)) throw new Error("Evaluation language tag is not an exact catalogued tag: " + item.languageTag);
    if (!(RUNTIME30_AI_EVALUATION_DIMENSIONS as readonly string[]).includes(item.dimension) ||
        !(RUNTIME30_AI_EVALUATION_SCENARIOS as readonly string[]).includes(item.scenario) ||
        !SOURCE_CLASSES.has(item.sourceClass)) throw new Error("Evaluation case classification is invalid.");
    if (!["pass", "fail", "inconclusive"].includes(item.outcome) ||
        !["implemented", "partial", "not-implemented"].includes(item.implementationStatus) ||
        !["executed", "partial", "unavailable", "rejected"].includes(item.runtimeExecutionStatus) ||
        !["passed", "failed", "pending"].includes(item.technicalCiStatus)) {
      throw new Error("Evaluation case status is invalid.");
    }
    if (!Array.isArray(item.evidenceRefs) || item.evidenceRefs.length === 0 ||
        item.evidenceRefs.some((reference: string) => !validText(reference))) {
      throw new Error("Every evaluation case requires at least one evidence reference.");
    }
    if (!/^[a-f0-9]{7,40}$/iu.test(item.commitSha) || !validText(item.runtimeVersion)) {
      throw new Error("Evaluation case commit and runtime version are required.");
    }
  }

  // Index cases once. The catalogue has 97 tags and the ledger accepts up to
  // 100,000 cases; filtering the full input once per tag needlessly multiplies
  // work by the locale count on every CI/evaluation report.
  const casesByTag = new Map<string, Runtime30AIEvaluationCase[]>();
  for (const item of cases) {
    const bucket = casesByTag.get(item.languageTag);
    if (bucket) bucket.push(item);
    else casesByTag.set(item.languageTag, [item]);
  }

  const units = TAGS.map(tag => {
    const selected = casesByTag.get(tag.languageTag) ?? [];
    const passedCases = selected.filter(item => item.outcome === "pass").length;
    const failedCases = selected.filter(item => item.outcome === "fail").length;
    const inconclusiveCases = selected.filter(item => item.outcome === "inconclusive").length;
    // Contract fixtures and unannotated real text can exercise the pipeline,
    // but cannot establish linguistic correctness. Only reviewed project/AI
    // originals or rights-verified authorized external cases count as passes.
    const passingCells = new Set(selected.filter(item =>
      item.outcome === "pass" &&
      item.sourceClass !== "synthetic-contract" &&
      item.sourceClass !== "real-unannotated" &&
      item.implementationStatus === "implemented" &&
      item.runtimeExecutionStatus === "executed" &&
      item.technicalCiStatus === "passed"
    ).map(item => item.dimension + ":" + item.scenario));
    const missingCells = REQUIRED_CELLS.filter(cell => !passingCells.has(cell));
    const implementationStatus: Runtime30AIImplementationStatus = selected.length === 0 ||
      selected.every(item => item.implementationStatus === "not-implemented")
      ? "not-implemented"
      : selected.every(item => item.implementationStatus === "implemented")
        ? "implemented" : "partial";
    const runtimeExecutionStatus: Runtime30AIRuntimeStatus = selected.some(item => item.runtimeExecutionStatus === "rejected")
      ? "rejected"
      : selected.length === 0 || selected.every(item => item.runtimeExecutionStatus === "unavailable")
        ? "unavailable"
        : selected.every(item => item.runtimeExecutionStatus === "executed")
          ? "executed" : "partial";
    const technicalCiStatus: Runtime30AITechnicalCIStatus = selected.some(item => item.technicalCiStatus === "failed")
      ? "failed"
      : selected.length > 0 && selected.every(item => item.technicalCiStatus === "passed")
        ? "passed" : "pending";
    const aiEvaluationStatus: Runtime30AIEvaluationStatus = failedCases > 0 ||
      technicalCiStatus === "failed" || runtimeExecutionStatus === "rejected"
      ? "failed"
      : selected.length === 0 ? "pending"
      : missingCells.length === 0 && implementationStatus === "implemented" &&
        runtimeExecutionStatus === "executed" && technicalCiStatus === "passed"
        ? "accepted-internal" : "partial";
    return Object.freeze({
      languageTag: tag.languageTag, baseLanguage: tag.baseLanguage, isVariant: tag.isVariant,
      cases: selected.length, passedCases, failedCases, inconclusiveCases,
      coveredCells: passingCells.size, requiredCells: REQUIRED_CELLS.length,
      implementationStatus, runtimeExecutionStatus, technicalCiStatus,
      aiEvaluationStatus, missingCells: Object.freeze(missingCells),
    });
  });
  const evaluatedTags = units.filter(unit => unit.cases > 0).length;
  return Object.freeze({
    schema: RUNTIME30_AI_EVALUATION_SCHEMA,
    cataloguedLanguages: LANGUAGE_CATALOG.length,
    cataloguedTags: TAGS.length,
    evaluatedTags,
    acceptedInternalTags: units.filter(unit => unit.aiEvaluationStatus === "accepted-internal").length,
    partialTags: units.filter(unit => unit.aiEvaluationStatus === "partial").length,
    failedTags: units.filter(unit => unit.aiEvaluationStatus === "failed").length,
    pendingTags: units.filter(unit => unit.aiEvaluationStatus === "pending").length,
    caseCount: cases.length,
    units: Object.freeze(units),
  });
}
