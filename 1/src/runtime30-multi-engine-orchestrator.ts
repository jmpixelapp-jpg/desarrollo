/**
 * RUNTIME-30 — concurrent three-engine orchestration.
 *
 * Executes available engines in parallel, preserves every evidence item and
 * records engine failures as diagnostics. Reconciliation never converts raw
 * scores into confidence or discards contradictory readings.
 */
import {
  reconcileRuntime30Evidence,
  type Runtime30EngineBundle,
  type Runtime30EngineRequest,
  type Runtime30EngineResponse,
  type Runtime30Evidence,
  type Runtime30Layer,
  type Runtime30ReconciliationResult,
} from "./language-engine-contracts.js";

export interface Runtime30EngineFailure {
  readonly engine: "statistical" | "neural" | "linguistic-specialist";
  readonly code: string;
  readonly message: string;
}
export interface Runtime30MultiEngineResult {
  readonly status: "complete" | "partial" | "failed";
  readonly responses: readonly Runtime30EngineResponse[];
  readonly evidence: readonly Runtime30Evidence[];
  readonly failures: readonly Runtime30EngineFailure[];
  readonly reconciliation: Runtime30ReconciliationResult;
  readonly executedEngines: readonly string[];
  readonly unavailableEngines: readonly string[];
}

function failureOf(engine: Runtime30EngineFailure["engine"], error: unknown): Runtime30EngineFailure {
  const value = error instanceof Error ? error : new Error(String(error));
  return Object.freeze({
    engine,
    code: typeof (error as { code?: unknown })?.code === "string"
      ? String((error as { code: string }).code)
      : "ENGINE_EXECUTION_FAILED",
    message: value.message.slice(0, 500),
  });
}

export async function analyzeWithRuntime30Engines(
  bundle: Runtime30EngineBundle,
  request: Runtime30EngineRequest,
): Promise<Runtime30MultiEngineResult> {
  const jobs = [
    { name: "statistical" as const, run: () => bundle.statistical.analyze(request) },
    ...(bundle.neural ? [{ name: "neural" as const, run: () => bundle.neural!.analyze(request) }] : []),
    { name: "linguistic-specialist" as const, run: () => bundle.linguisticSpecialist.analyze(request) },
  ];
  const settled = await Promise.allSettled(jobs.map(job => job.run()));
  const responses: Runtime30EngineResponse[] = [];
  const failures: Runtime30EngineFailure[] = [];
  const executedEngines: string[] = [];
  for (let index = 0; index < settled.length; index++) {
    const result = settled[index];
    const job = jobs[index];
    if (!result || !job) continue;
    if (result.status === "fulfilled") {
      if (result.value.engine !== job.name) {
        failures.push(failureOf(job.name, new Error("Engine response kind does not match its registered slot.")));
        continue;
      }
      responses.push(result.value);
      executedEngines.push(job.name);
    } else {
      failures.push(failureOf(job.name, result.reason));
    }
  }
  const evidence = responses.flatMap(response => response.evidence);
  const reconciliation = reconcileRuntime30Evidence(evidence);
  const unavailableEngines = failures.map(item => item.engine);
  return Object.freeze({
    status: failures.length === 0 ? "complete" : responses.length === 0 ? "failed" : "partial",
    responses: Object.freeze(responses),
    evidence: Object.freeze(evidence),
    failures: Object.freeze(failures),
    reconciliation,
    executedEngines: Object.freeze(executedEngines),
    unavailableEngines: Object.freeze(unavailableEngines),
  });
}

/** Build a request without silently widening the caller's selected layers. */
export function createRuntime30EngineRequest(input: {
  readonly text: string;
  readonly languageTag: string;
  readonly requestedLayers: readonly Runtime30Layer[];
  readonly contextBefore?: string;
  readonly contextAfter?: string;
}): Runtime30EngineRequest {
  if (typeof input.text !== "string" || input.text.length === 0) throw new TypeError("Runtime text must not be empty.");
  if (typeof input.languageTag !== "string" || input.languageTag.trim().length === 0) throw new TypeError("A language tag is required.");
  if (!Array.isArray(input.requestedLayers) || input.requestedLayers.length === 0) throw new TypeError("At least one analysis layer is required.");
  return Object.freeze({
    text: input.text,
    languageTag: input.languageTag,
    requestedLayers: Object.freeze([...new Set(input.requestedLayers)]),
    ...(input.contextBefore === undefined ? {} : { contextBefore: input.contextBefore }),
    ...(input.contextAfter === undefined ? {} : { contextAfter: input.contextAfter }),
  });
}
