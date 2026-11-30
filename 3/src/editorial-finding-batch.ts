import type { EngineFinding, FindingStatus, TextEvidence } from "./contracts.js";
import {
  FINDING_CATEGORIES, FINDING_DOMAINS, FINDING_SCOPES, FINDING_SEVERITIES,
  type EditorialFindingValue
} from "./finding-taxonomy.js";

export const EDITORIAL_FINDING_BATCH_VERSION = "1.1.0" as const;
export const MAX_EDITORIAL_BATCH_SOURCES = 100;
export const MAX_EDITORIAL_BATCH_FINDINGS = 20_000;

export interface EditorialFindingBatchSourceInput {
  readonly sourceId: string;
  readonly result: {
    readonly status: "complete" | "partial";
    readonly findings: readonly EngineFinding<EditorialFindingValue>[];
    readonly warnings: readonly string[];
    readonly omissions: readonly string[];
    readonly limitations?: readonly string[];
  };
}

export interface EditorialFindingBatchSource {
  readonly sourceId: string;
  readonly status: "complete" | "partial";
  readonly findingCount: number;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly limitations: readonly string[];
}

export interface EditorialFindingBatchDiagnostic {
  readonly sourceId: string;
  readonly message: string;
}

export interface EditorialFindingBatchFindingSource {
  readonly sourceId: string;
  readonly findingId: string;
}

export interface EditorialFindingBatch {
  readonly version: typeof EDITORIAL_FINDING_BATCH_VERSION;
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  /** Relación explícita para no perder la procedencia al aplanar fuentes. */
  readonly findingSources: readonly EditorialFindingBatchFindingSource[];
  readonly sources: readonly EditorialFindingBatchSource[];
  readonly warnings: readonly EditorialFindingBatchDiagnostic[];
  readonly omissions: readonly EditorialFindingBatchDiagnostic[];
}

type Obj = Record<string, unknown>;
interface CloneBudget { nodes: number; utf8Bytes: number }
const MAX_EDITORIAL_BATCH_UTF8_BYTES = 16_777_216;
function utf8ByteLength(value: string): number {
  let bytes = 0;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x7f) bytes += 1;
    else if (code <= 0x7ff) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff &&
        index + 1 < value.length &&
        value.charCodeAt(index + 1) >= 0xdc00 &&
        value.charCodeAt(index + 1) <= 0xdfff) {
      bytes += 4;
      index += 1;
    } else bytes += 3;
  }
  return bytes;
}
function consumeBytes(budget: CloneBudget, bytes: number): void {
  budget.utf8Bytes += bytes;
  if (budget.utf8Bytes > MAX_EDITORIAL_BATCH_UTF8_BYTES) {
    throw new RangeError("El lote editorial supera el límite de 16 MiB UTF-8.");
  }
}
const isRecord = (value: unknown): value is Obj =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const nonempty = (value: unknown, max = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const safe = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const FINDING_STATUSES: readonly FindingStatus[] = [
  "candidate", "supported", "ambiguous", "insufficient-evidence", "rejected"
];
const REVIEW_STATES = [
  "unreviewed", "accepted", "dismissed", "deferred", "intentionally-open", "not-verifiable"
] as const;

/** Clona y congela exclusivamente datos JSON simples; no conserva referencias mutables del productor. */
function cloneFreezeJson(
  value: unknown,
  ancestors = new WeakSet<object>(),
  budget: CloneBudget = { nodes: 0, utf8Bytes: 0 },
  depth = 0
): unknown {
  budget.nodes += 1;
  if (budget.nodes > 250_000) throw new RangeError("El lote editorial supera el límite de nodos.");
  if (depth > 64) throw new RangeError("El lote editorial supera la profundidad máxima.");
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "string") {
    consumeBytes(budget, utf8ByteLength(value));
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError("El lote editorial solo admite números finitos.");
    consumeBytes(budget, 8);
    return value;
  }
  if (typeof value !== "object") throw new TypeError("El lote editorial solo admite datos JSON.");
  if (ancestors.has(value)) throw new TypeError("El lote editorial no admite referencias circulares.");
  const array = Array.isArray(value);
  const prototype = Object.getPrototypeOf(value);
  if (array ? prototype !== Array.prototype : prototype !== Object.prototype && prototype !== null) {
    throw new TypeError("El lote editorial solo admite objetos planos y arreglos.");
  }
  if (Reflect.ownKeys(value).some(key => typeof key === "symbol")) {
    throw new TypeError("El lote editorial no admite claves Symbol.");
  }
  ancestors.add(value);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  let copy: unknown;
  if (array) {
    const keys = Object.keys(descriptors).filter(key => key !== "length");
    if (keys.length !== value.length) throw new TypeError("El lote editorial no admite arreglos dispersos.");
    const items: unknown[] = [];
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = descriptors[String(index)];
      if (!descriptor || !("value" in descriptor) || descriptor.enumerable !== true) {
        throw new TypeError("El lote editorial no admite accesores ni huecos.");
      }
      items.push(cloneFreezeJson(descriptor.value, ancestors, budget, depth + 1));
    }
    copy = items;
  } else {
    const entries: [string, unknown][] = [];
    for (const key of Object.keys(descriptors)) {
      const descriptor = descriptors[key];
      if (!descriptor || !("value" in descriptor) || descriptor.enumerable !== true) {
        throw new TypeError("El lote editorial no admite accesores ni propiedades ocultas.");
      }
      consumeBytes(budget, utf8ByteLength(key));
      entries.push([key, cloneFreezeJson(descriptor.value, ancestors, budget, depth + 1)]);
    }
    copy = Object.fromEntries(entries);
  }
  ancestors.delete(value);
  return Object.freeze(copy);
}

function validateMessages(value: unknown, label: string): readonly string[] {
  if (!Array.isArray(value) || value.length > 1_000 ||
      value.some(item => !nonempty(item, 2_000))) {
    throw new TypeError(label + " debe ser una lista acotada de mensajes.");
  }
  return Object.freeze([...value as string[]]);
}

/** Valida la forma del hallazgo ya validado por su adaptador; no vuelve a interpretar ni a recalcular su evidencia. */
function validateFinding(value: unknown, index: number): EngineFinding<EditorialFindingValue> {
  if (!isRecord(value) || !nonempty(value.id, 512) || !nonempty(value.kind, 128) ||
      !FINDING_STATUSES.includes(value.status as FindingStatus) ||
      !Array.isArray(value.evidence) || value.evidence.length === 0 ||
      !isRecord(value.value) || value.value.taxonomyVersion !== "1.1.0" ||
      !FINDING_DOMAINS.includes(value.value.domain as EditorialFindingValue["domain"]) ||
      !FINDING_CATEGORIES.includes(value.value.category as EditorialFindingValue["category"]) ||
      !FINDING_SEVERITIES.includes(value.value.severity as EditorialFindingValue["severity"]) ||
      !FINDING_SCOPES.includes(value.value.scope as EditorialFindingValue["scope"]) ||
      !REVIEW_STATES.includes(value.value.reviewState as typeof REVIEW_STATES[number]) ||
      !nonempty(value.value.impact, 4_000) || !nonempty(value.explanation, 4_000) ||
      !Array.isArray(value.limitations) || value.limitations.some(item => !nonempty(item, 2_000)) ||
      !isRecord(value.extractor) || !nonempty(value.extractor.name, 256) ||
      !nonempty(value.extractor.version, 128)) {
    throw new TypeError("findings[" + index + "] no cumple el contrato editorial 1.1.0.");
  }
  for (let evidenceIndex = 0; evidenceIndex < value.evidence.length; evidenceIndex += 1) {
    const evidence = value.evidence[evidenceIndex];
    if (!isRecord(evidence) || !nonempty(evidence.projectId) ||
        !nonempty(evidence.documentId) || !safe(evidence.revision) ||
        !safe(evidence.start) || !safe(evidence.end) || evidence.start < 0 ||
        evidence.end <= evidence.start || !nonempty(evidence.excerpt, 100_000)) {
      throw new TypeError("findings[" + index + "].evidence[" + evidenceIndex + "] está mal formada.");
    }
  }
  return cloneFreezeJson(value) as EngineFinding<EditorialFindingValue>;
}

/**
 * Combina únicamente resultados de adaptadores editoriales ya ejecutados.
 * Conserva procedencia y diagnósticos por fuente, propaga partial y rechaza
 * colisiones; nunca fusiona, promueve ni descarta hallazgos silenciosamente.
 */
export function aggregateEditorialFindingBatches(
  inputs: readonly EditorialFindingBatchSourceInput[]
): EditorialFindingBatch {
  if (!Array.isArray(inputs) || inputs.length > MAX_EDITORIAL_BATCH_SOURCES) {
    throw new RangeError("inputs debe contener hasta " + MAX_EDITORIAL_BATCH_SOURCES + " fuentes.");
  }
  const sourceIds = new Set<string>();
  const findingIds = new Set<string>();
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  const findingSources: EditorialFindingBatchFindingSource[] = [];
  const sources: EditorialFindingBatchSource[] = [];
  const warnings: EditorialFindingBatchDiagnostic[] = [];
  const omissions: EditorialFindingBatchDiagnostic[] = [];
  let partial = false;

  for (let sourceIndex = 0; sourceIndex < inputs.length; sourceIndex += 1) {
    const input = inputs[sourceIndex];
    if (!isRecord(input) || !nonempty(input.sourceId, 160) || !isRecord(input.result) ||
        (input.result.status !== "complete" && input.result.status !== "partial") ||
        !Array.isArray(input.result.findings) ||
        !Array.isArray(input.result.warnings) || !Array.isArray(input.result.omissions)) {
      throw new TypeError("inputs[" + sourceIndex + "] no cumple el contrato de fuente editorial.");
    }
    if (sourceIds.has(input.sourceId)) throw new RangeError("sourceId duplicado: " + input.sourceId + ".");
    sourceIds.add(input.sourceId);
    if (input.result.findings.length > MAX_EDITORIAL_BATCH_FINDINGS - findings.length) {
      throw new RangeError("El lote editorial supera el máximo de hallazgos.");
    }
    const sourceWarnings = validateMessages(input.result.warnings, "warnings");
    const sourceOmissions = validateMessages(input.result.omissions, "omissions");
    const sourceLimitations = validateMessages(input.result.limitations ?? [], "limitations");
    const sourceFindings: EngineFinding<EditorialFindingValue>[] = [];
    for (let findingIndex = 0; findingIndex < input.result.findings.length; findingIndex += 1) {
      const finding = validateFinding(input.result.findings[findingIndex], findingIndex);
      if (findingIds.has(finding.id)) throw new RangeError("ID de hallazgo duplicado entre fuentes: " + finding.id + ".");
      findingIds.add(finding.id);
      sourceFindings.push(finding);
      findings.push(finding);
      findingSources.push(Object.freeze({ sourceId: input.sourceId, findingId: finding.id }));
    }
    if (input.result.status === "partial") partial = true;
    sources.push(Object.freeze({
      sourceId: input.sourceId,
      status: input.result.status,
      findingCount: sourceFindings.length,
      warnings: sourceWarnings,
      omissions: sourceOmissions,
      limitations: sourceLimitations
    }));
    for (const message of sourceWarnings) warnings.push(Object.freeze({ sourceId: input.sourceId, message }));
    for (const message of sourceOmissions) omissions.push(Object.freeze({ sourceId: input.sourceId, message }));
  }

  return Object.freeze({
    version: EDITORIAL_FINDING_BATCH_VERSION,
    status: partial ? "partial" : "complete",
    findings: Object.freeze(findings),
    findingSources: Object.freeze(findingSources),
    sources: Object.freeze(sources),
    warnings: Object.freeze(warnings),
    omissions: Object.freeze(omissions)
  });
}
