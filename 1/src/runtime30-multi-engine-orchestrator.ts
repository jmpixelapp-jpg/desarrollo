/**
 * RUNTIME-30 — concurrent three-engine orchestration.
 *
 * Executes available engines in parallel, preserves every evidence item and
 * records engine failures as diagnostics. Reconciliation never converts raw
 * scores into confidence or discards contradictory readings.
 */
import { resolveLanguageTag } from "./language-catalog.js";
import {
  reconcileRuntime30Evidence,
  type Runtime30EngineBundle,
  type Runtime30EngineRequest,
  type Runtime30EngineResponse,
  type Runtime30Evidence,
  type Runtime30Layer,
  type Runtime30ReconciliationResult,
} from "./language-engine-contracts.js";

const RUNTIME30_ALLOWED_LAYERS = new Set<Runtime30Layer>([
  "orthography", "morphology", "syntax", "semantics", "grammatical-relations",
  "semantic-relations", "pragmatics", "idioms", "cultural-pragmatics", "ambiguity", "integration",
]);
export const RUNTIME30_MAX_ANALYSIS_TEXT_UNITS = 1_048_576;
export const RUNTIME30_MAX_CONTEXT_TEXT_UNITS = 65_536;

export interface Runtime30EngineFailure {
  readonly engine: "statistical" | "neural" | "linguistic-specialist";
  readonly code: string;
  readonly message: string;
}
export interface Runtime30MultiEngineOptions {
  /** Per-engine deadline; timed-out engines fail independently while others continue. */
  readonly timeoutMs?: number;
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

const RUNTIME30_EVIDENCE_STATUSES = new Set(["supported", "candidate", "contradicted", "abstained", "unavailable"]);
const RUNTIME30_SOURCE_KINDS = new Set([
  "project-owned", "authorized-statistical-profile", "ai-reference", "runtime-observation",
]);

/** Evidence offsets are UTF-16 indices; never accept a boundary inside a surrogate pair. */
function isUtf16CodePointBoundary(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return true;
  const previous = text.charCodeAt(offset - 1);
  const next = text.charCodeAt(offset);
  return !(previous >= 0xD800 && previous <= 0xDBFF &&
    next >= 0xDC00 && next <= 0xDFFF);
}

function validEngineResponse(
  response: Runtime30EngineResponse,
  engine: Runtime30EngineFailure["engine"],
  request: Runtime30EngineRequest,
  globallySeenEvidenceIds: ReadonlySet<string>,
): boolean {
  if (response.engine !== engine || typeof response.engineVersion !== "string" ||
      response.engineVersion.trim().length === 0 || !Array.isArray(response.evidence) ||
      !Array.isArray(response.diagnostics)) return false;
  const evidenceIds = new Set<string>();
  for (const item of response.evidence) {
    if (!item || item.engine !== engine || item.languageTag !== request.languageTag ||
        !request.requestedLayers.includes(item.layer) ||
        typeof item.evidenceId !== "string" || item.evidenceId.trim().length === 0 ||
        evidenceIds.has(item.evidenceId) || globallySeenEvidenceIds.has(item.evidenceId) ||
        typeof item.engineVersion !== "string" || item.engineVersion.trim().length === 0 ||
        !RUNTIME30_EVIDENCE_STATUSES.has(item.status) ||
        typeof item.scoreMeaning !== "string" || item.scoreMeaning.trim().length === 0 ||
        !RUNTIME30_SOURCE_KINDS.has(item.sourceKind) ||
        !Array.isArray(item.provenance) || item.provenance.length === 0 ||
        item.provenance.some((value: unknown) => typeof value !== "string" || value.trim().length === 0) ||
        (item.score !== undefined && !Number.isFinite(item.score))) return false;
    if (item.span !== undefined && (
      !Number.isInteger(item.span.start) || !Number.isInteger(item.span.end) ||
      item.span.start < 0 || item.span.end <= item.span.start ||
      item.span.end > request.text.length ||
      !isUtf16CodePointBoundary(request.text, item.span.start) ||
      !isUtf16CodePointBoundary(request.text, item.span.end)
    )) return false;
    evidenceIds.add(item.evidenceId);
  }
  return response.diagnostics.every((value: unknown) => typeof value === "string");
}

/** Remove exact source/context echoes from engine-authored diagnostics before exposing them. */
function sanitizeDiagnostics(
  diagnostics: readonly string[],
  request: Runtime30EngineRequest,
): readonly string[] {
  const privateFragments = [
    request.text,
    request.contextBefore ?? "",
    request.contextAfter ?? "",
  ].filter(fragment => fragment.length >= 8);
  return diagnostics.map(diagnostic =>
    privateFragments.some(fragment => diagnostic.includes(fragment))
      ? "Engine diagnostic withheld because it echoed private source text."
      : diagnostic
  );
}

function failureOf(engine: Runtime30EngineFailure["engine"], error: unknown): Runtime30EngineFailure {
  const value = error instanceof Error ? error : new Error(String(error));
  return Object.freeze({
    engine,
    code: typeof (error as { code?: unknown })?.code === "string"
      ? String((error as { code: string }).code)
      : "ENGINE_EXECUTION_FAILED",
    // Engine exceptions can accidentally include manuscript/corpus fragments.
    // Keep diagnostics useful without copying potentially sensitive input text.
    message: "Engine execution failed; exception details were withheld to protect source text.",
  });
}

export async function analyzeWithRuntime30Engines(
  bundle: Runtime30EngineBundle,
  request: Runtime30EngineRequest,
  options: Runtime30MultiEngineOptions = {},
): Promise<Runtime30MultiEngineResult> {
  // Treat the public orchestration boundary as untrusted: callers may bypass
  // createRuntime30EngineRequest or pass mutable JavaScript objects at runtime.
  // Revalidate and snapshot before any engine sees manuscript text.
  const safeRequest = createRuntime30EngineRequest(request);
  const timeoutMs = options.timeoutMs ?? 5_000;
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 60_000) {
    throw new RangeError("timeoutMs must be an integer between 1 and 60000.");
  }
  const jobs = [
    { name: "statistical" as const, run: () => bundle.statistical.analyze(safeRequest) },
    ...(bundle.neural ? [{ name: "neural" as const, run: () => bundle.neural!.analyze(safeRequest) }] : []),
    { name: "linguistic-specialist" as const, run: () => bundle.linguisticSpecialist.analyze(safeRequest) },
  ];
  const settled = await Promise.allSettled(jobs.map(async job => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        job.run(),
        new Promise<Runtime30EngineResponse>((_, reject) => {
          timer = setTimeout(() => {
            const error = new Error("Engine exceeded its " + timeoutMs + " ms execution deadline.");
            Object.assign(error, {code:"ENGINE_TIMEOUT"});
            reject(error);
          }, timeoutMs);
        }),
      ]);
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }));
  const responses: Runtime30EngineResponse[] = [];
  const failures: Runtime30EngineFailure[] = [];
  const executedEngines: string[] = [];
  // Evidence IDs are ledger keys, so they must be unique across the complete
  // three-engine response, not merely within each engine's local payload.
  const globallySeenEvidenceIds = new Set<string>();
  for (let index = 0; index < settled.length; index++) {
    const result = settled[index];
    const job = jobs[index];
    if (!result || !job) continue;
    if (result.status === "fulfilled") {
      const response = result.value;
      if (!validEngineResponse(response, job.name, safeRequest, globallySeenEvidenceIds)) {
        failures.push(failureOf(job.name, new Error("Engine response violates the registered engine, requested language/layers, or globally unique evidence identity contract.")));
        continue;
      }
      for (const item of response.evidence) globallySeenEvidenceIds.add(item.evidenceId);
      responses.push(Object.freeze({
        ...response,
        diagnostics: Object.freeze([...sanitizeDiagnostics(response.diagnostics, safeRequest)]),
      }));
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
  if (input.text.length > RUNTIME30_MAX_ANALYSIS_TEXT_UNITS) throw new RangeError("Runtime text exceeds the configured analysis limit.");
  const language = resolveLanguageTag(input.languageTag);
  if (language.status !== "catalogued" || language.canonicalTag !== input.languageTag) {
    throw new TypeError("Runtime languageTag must be an exact canonical tag from the RUNTIME-30 catalogue.");
  }
  if (!Array.isArray(input.requestedLayers) || input.requestedLayers.length === 0) throw new TypeError("At least one analysis layer is required.");
  if (input.requestedLayers.some(layer => !RUNTIME30_ALLOWED_LAYERS.has(layer))) {
    throw new TypeError("A requested analysis layer is not supported by RUNTIME-30.");
  }
  if (input.contextBefore !== undefined && typeof input.contextBefore !== "string") throw new TypeError("contextBefore must be a string.");
  if (input.contextAfter !== undefined && typeof input.contextAfter !== "string") throw new TypeError("contextAfter must be a string.");
  if ((input.contextBefore?.length ?? 0) + (input.contextAfter?.length ?? 0) > RUNTIME30_MAX_CONTEXT_TEXT_UNITS) {
    throw new RangeError("Caller-supplied context exceeds the configured context limit.");
  }
  return Object.freeze({
    text: input.text,
    languageTag: input.languageTag,
    requestedLayers: Object.freeze([...new Set(input.requestedLayers)]),
    ...(input.contextBefore === undefined ? {} : { contextBefore: input.contextBefore }),
    ...(input.contextAfter === undefined ? {} : { contextAfter: input.contextAfter }),
  });
}
