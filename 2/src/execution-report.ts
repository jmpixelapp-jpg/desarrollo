import {
  NARRATIVE_EXECUTION_REASON_CODES,
  type NarrativeExecutionReasonCode,
  type NarrativeExecutionRun,
  type NarrativeJsonValue
} from "./execution-runner.js";

export const NARRATIVE_EXECUTION_REPORT_PRODUCER = "narrative-execution-report" as const;
export const NARRATIVE_EXECUTION_REPORT_CONTRACT_VERSION = "1.0.0" as const;
export const MAX_NARRATIVE_EXECUTION_REPORT_JSON_UTF16_UNITS = 50_000_000;
export const MAX_NARRATIVE_EXECUTION_REPORT_JSON_NODES = 250_000;
export const MAX_NARRATIVE_EXECUTION_REPORT_JSON_DEPTH = 40;
const MAX_REPORT_STAGES = 50;
const MAX_REPORT_ARTIFACTS = 500;
const MAX_REPORT_DIAGNOSTICS = 2_000;
const MAX_REPORT_MESSAGE_UNITS = 2_000;
const MAX_REPORT_REASON_CODES = 50;

export interface NarrativeExecutionReportEnvelope {
  readonly producer: typeof NARRATIVE_EXECUTION_REPORT_PRODUCER;
  readonly contractVersion: typeof NARRATIVE_EXECUTION_REPORT_CONTRACT_VERSION;
  readonly run: NarrativeExecutionRun;
}

interface CopyBudget {
  nodes: number;
  utf16Units: number;
  readonly active: WeakSet<object>;
}

function fail(label: string, reason: string): never {
  throw new TypeError(label + ": " + reason);
}

function copyJsonValue(
  value: unknown,
  budget: CopyBudget,
  depth: number,
  label: string
): NarrativeJsonValue {
  budget.nodes += 1;
  if (budget.nodes > MAX_NARRATIVE_EXECUTION_REPORT_JSON_NODES) {
    throw new RangeError("El informe supera el límite de nodos JSON.");
  }
  if (depth > MAX_NARRATIVE_EXECUTION_REPORT_JSON_DEPTH) {
    throw new RangeError("El informe supera la profundidad JSON permitida.");
  }

  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "string") {
    budget.utf16Units += value.length;
    if (budget.utf16Units > MAX_NARRATIVE_EXECUTION_REPORT_JSON_UTF16_UNITS) {
      throw new RangeError("El informe supera el presupuesto de unidades UTF-16.");
    }
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value) || Object.is(value, -0)) {
      fail(label, "solo admite números finitos representables sin pérdida JSON.");
    }
    return value;
  }
  if (typeof value !== "object" || value === null) {
    fail(label, "contiene un valor no serializable.");
  }
  if (budget.active.has(value)) fail(label, "contiene una referencia circular.");
  budget.active.add(value);

  if (Array.isArray(value)) {
    const keys = Reflect.ownKeys(value);
    for (const key of keys) {
      if (key === "length") continue;
      if (typeof key !== "string" || !/^(0|[1-9][0-9]*)$/u.test(key) ||
          Number(key) >= value.length) {
        fail(label, "la lista contiene propiedades adicionales.");
      }
    }
    const result: NarrativeJsonValue[] = [];
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
        fail(label, "la lista contiene huecos o propiedades accesoras.");
      }
      result.push(copyJsonValue(descriptor.value as unknown, budget, depth + 1, label + "[" + index + "]"));
    }
    budget.active.delete(value);
    return Object.freeze(result);
  }

  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    fail(label, "los objetos deben ser registros planos.");
  }
  const result: Record<string, NarrativeJsonValue> = {};
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string") fail(label, "no admite claves Symbol.");
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      fail(label, "no admite getters, setters ni propiedades no enumerables.");
    }
    budget.utf16Units += key.length;
    if (budget.utf16Units > MAX_NARRATIVE_EXECUTION_REPORT_JSON_UTF16_UNITS) {
      throw new RangeError("El informe supera el presupuesto de unidades UTF-16.");
    }
    Object.defineProperty(result, key, {
      value: copyJsonValue(descriptor.value as unknown, budget, depth + 1, label + "." + key),
      enumerable: true,
      writable: false,
      configurable: false
    });
  }
  budget.active.delete(value);
  return Object.freeze(result);
}

function readRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    fail(label, "debe ser un objeto plano.");
  }
  return value as Record<string, unknown>;
}

function assertKeys(
  record: Readonly<Record<string, unknown>>,
  required: readonly string[],
  optional: readonly string[],
  label: string
): void {
  const allowed = new Set([...required, ...optional]);
  const missing = required.filter(key => !Object.prototype.hasOwnProperty.call(record, key));
  const extra = Object.keys(record).filter(key => !allowed.has(key));
  if (missing.length > 0 || extra.length > 0) {
    fail(label, "campos ausentes (" + missing.join(", ") + ") o no admitidos (" + extra.join(", ") + ").");
  }
}

function readString(value: unknown, label: string, maximum = 256): string {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > maximum) {
    fail(label, "debe ser una cadena no vacía dentro del límite.");
  }
  return value;
}

function readCount(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    fail(label, "debe ser un entero seguro no negativo.");
  }
  return value;
}

function readDuration(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    fail(label, "debe ser una duración finita no negativa.");
  }
  return value;
}

function readStringArray(value: unknown, label: string, maximum: number): readonly string[] {
  if (!Array.isArray(value) || value.length > maximum) {
    fail(label, "debe ser una lista dentro del límite.");
  }
  const result: string[] = [];
  for (let index = 0; index < value.length; index += 1) {
    result.push(readString(value[index], label + "[" + index + "]", MAX_REPORT_MESSAGE_UNITS));
  }
  return result;
}

function readUniqueStringArray(value: unknown, label: string, maximum: number): readonly string[] {
  const result = readStringArray(value, label, maximum);
  if (new Set(result).size !== result.length) fail(label, "no admite elementos duplicados.");
  return result;
}

function readReasonCodes(value: unknown, label: string): readonly NarrativeExecutionReasonCode[] {
  const values = readUniqueStringArray(value, label, MAX_REPORT_REASON_CODES);
  for (const code of values) {
    if (!NARRATIVE_EXECUTION_REASON_CODES.includes(code as NarrativeExecutionReasonCode)) {
      fail(label, "contiene un código de razón desconocido: " + code + ".");
    }
  }
  return values as readonly NarrativeExecutionReasonCode[];
}

function validateRun(value: unknown): NarrativeExecutionRun {
  const run = readRecord(value, "run");
  assertKeys(run, [
    "executionId", "planId", "runnerVersion", "registryVersion", "projectId",
    "status", "executionState", "stages", "artifacts", "warnings", "omissions",
    "payloadUtf16Units"
  ], ["reasonCodes"], "run");

  readString(run.executionId, "run.executionId");
  readString(run.planId, "run.planId");
  readString(run.runnerVersion, "run.runnerVersion");
  readString(run.registryVersion, "run.registryVersion");
  const projectId = readString(run.projectId, "run.projectId");
  if (!["complete", "partial", "blocked", "unavailable", "failed", "cancelled"].includes(String(run.status))) {
    fail("run.status", "valor no admitido.");
  }
  if (run.executionState !== "finished") fail("run.executionState", "debe ser finished.");
  readCount(run.payloadUtf16Units, "run.payloadUtf16Units");
  readStringArray(run.warnings, "run.warnings", MAX_REPORT_DIAGNOSTICS);
  readStringArray(run.omissions, "run.omissions", MAX_REPORT_DIAGNOSTICS);
  const runReasonCodes = Object.prototype.hasOwnProperty.call(run, "reasonCodes")
    ? new Set(readReasonCodes(run.reasonCodes, "run.reasonCodes"))
    : undefined;

  if (!Array.isArray(run.stages) || run.stages.length > MAX_REPORT_STAGES) {
    fail("run.stages", "debe ser una lista dentro del límite.");
  }
  const stagesByModule = new Map<string, Record<string, unknown>>();
  const stageIds = new Set<string>();
  for (let index = 0; index < run.stages.length; index += 1) {
    const stage = readRecord(run.stages[index], "run.stages[" + index + "]");
    assertKeys(stage, [
      "stageId", "moduleId", "status", "durationMs", "inputArtifactCount",
      "inputPayloadUtf16Units", "validatedOutputArtifactCount",
      "validatedOutputPayloadUtf16Units", "producedArtifactIds",
      "discardedArtifactIds", "blockedByStages", "warnings", "omissions"
    ], ["error", "reasonCodes"], "execution stage");
    const stageId = readString(stage.stageId, "stage.stageId");
    const moduleId = readString(stage.moduleId, "stage.moduleId");
    if (stageIds.has(stageId) || stagesByModule.has(moduleId)) {
      fail("run.stages", "contiene stageId o moduleId duplicados.");
    }
    stageIds.add(stageId);
    if (!["completed", "partial", "blocked", "unavailable", "failed", "cancelled"].includes(String(stage.status))) {
      fail("stage.status", "valor no admitido.");
    }
    readDuration(stage.durationMs, "stage.durationMs");
    readCount(stage.inputArtifactCount, "stage.inputArtifactCount");
    readCount(stage.inputPayloadUtf16Units, "stage.inputPayloadUtf16Units");
    readCount(stage.validatedOutputArtifactCount, "stage.validatedOutputArtifactCount");
    readCount(stage.validatedOutputPayloadUtf16Units, "stage.validatedOutputPayloadUtf16Units");
    readUniqueStringArray(stage.producedArtifactIds, "stage.producedArtifactIds", MAX_REPORT_ARTIFACTS);
    readUniqueStringArray(stage.discardedArtifactIds, "stage.discardedArtifactIds", MAX_REPORT_ARTIFACTS);
    readUniqueStringArray(stage.blockedByStages, "stage.blockedByStages", MAX_REPORT_STAGES);
    readStringArray(stage.warnings, "stage.warnings", MAX_REPORT_DIAGNOSTICS);
    readStringArray(stage.omissions, "stage.omissions", MAX_REPORT_DIAGNOSTICS);
    if (Object.prototype.hasOwnProperty.call(stage, "reasonCodes")) {
      const stageReasonCodes = readReasonCodes(stage.reasonCodes, "stage.reasonCodes");
      if (runReasonCodes && stageReasonCodes.some(code => !runReasonCodes.has(code))) {
        fail("run.reasonCodes", "no incluye todas las razones declaradas por sus etapas.");
      }
    }
    if (Object.prototype.hasOwnProperty.call(stage, "error")) {
      readString(stage.error, "stage.error", MAX_REPORT_MESSAGE_UNITS);
    }
    stagesByModule.set(moduleId, stage);
  }

  if (!Array.isArray(run.artifacts) || run.artifacts.length > MAX_REPORT_ARTIFACTS) {
    fail("run.artifacts", "debe ser una lista dentro del límite.");
  }
  const artifactsById = new Map<string, Record<string, unknown>>();
  for (let index = 0; index < run.artifacts.length; index += 1) {
    const artifact = readRecord(run.artifacts[index], "run.artifacts[" + index + "]");
    assertKeys(artifact, [
      "artifactId", "projectId", "documentRevisions", "producedBy", "payload"
    ], [], "execution artifact");
    const artifactId = readString(artifact.artifactId, "artifact.artifactId");
    if (artifactsById.has(artifactId)) fail("run.artifacts", "contiene artifactId duplicados.");
    if (artifact.projectId !== projectId) fail("artifact.projectId", "no coincide con el proyecto del informe.");
    readString(artifact.producedBy, "artifact.producedBy");
    const revisions = readRecord(artifact.documentRevisions, "artifact.documentRevisions");
    for (const [documentId, revision] of Object.entries(revisions)) {
      readString(documentId, "artifact.documentRevisions key");
      readCount(revision, "artifact.documentRevisions." + documentId);
    }
    artifactsById.set(artifactId, artifact);
  }

  for (const [artifactId, artifact] of artifactsById) {
    const producedBy = artifact.producedBy;
    if (producedBy === "caller") continue;
    const stage = stagesByModule.get(String(producedBy));
    if (!stage || stage.status !== "completed" ||
        !(stage.producedArtifactIds as readonly string[]).includes(artifactId)) {
      fail("artifact " + artifactId, "no coincide con una etapa completada que lo haya publicado.");
    }
  }
  for (const [moduleId, stage] of stagesByModule) {
    for (const artifactId of stage.producedArtifactIds as readonly string[]) {
      const artifact = artifactsById.get(artifactId);
      if (!artifact || artifact.producedBy !== moduleId) {
        fail("stage " + moduleId, "declara un artefacto que no está publicado en el informe.");
      }
    }
  }
  return value as NarrativeExecutionRun;
}

function copyAndValidateRun(value: unknown): NarrativeExecutionRun {
  const budget: CopyBudget = { nodes: 0, utf16Units: 0, active: new WeakSet<object>() };
  const copied = copyJsonValue(value, budget, 0, "run");
  return validateRun(copied);
}

export function serializeNarrativeExecutionReport(run: NarrativeExecutionRun): string {
  const safeRun = copyAndValidateRun(run);
  const envelope: NarrativeExecutionReportEnvelope = Object.freeze({
    producer: NARRATIVE_EXECUTION_REPORT_PRODUCER,
    contractVersion: NARRATIVE_EXECUTION_REPORT_CONTRACT_VERSION,
    run: safeRun
  });
  const serialized = JSON.stringify(envelope);
  if (typeof serialized !== "string" || serialized.length > MAX_NARRATIVE_EXECUTION_REPORT_JSON_UTF16_UNITS) {
    throw new RangeError("El JSON del informe excede el límite de serialización.");
  }
  return serialized;
}

export function deserializeNarrativeExecutionReport(serialized: string): NarrativeExecutionReportEnvelope {
  if (typeof serialized !== "string" || serialized.length === 0 ||
      serialized.length > MAX_NARRATIVE_EXECUTION_REPORT_JSON_UTF16_UNITS) {
    throw new RangeError("El JSON del informe debe ser una cadena no vacía dentro del límite.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized) as unknown;
  } catch {
    throw new TypeError("El informe no contiene JSON válido.");
  }
  const budget: CopyBudget = { nodes: 0, utf16Units: 0, active: new WeakSet<object>() };
  const copied = copyJsonValue(parsed, budget, 0, "report");
  const envelope = readRecord(copied, "report envelope");
  assertKeys(envelope, ["producer", "contractVersion", "run"], [], "report envelope");
  if (envelope.producer !== NARRATIVE_EXECUTION_REPORT_PRODUCER) {
    throw new RangeError("Productor de informe no admitido.");
  }
  if (envelope.contractVersion !== NARRATIVE_EXECUTION_REPORT_CONTRACT_VERSION) {
    throw new RangeError("Versión de contrato de informe no admitida.");
  }
  const run = validateRun(envelope.run);
  return Object.freeze({
    producer: NARRATIVE_EXECUTION_REPORT_PRODUCER,
    contractVersion: NARRATIVE_EXECUTION_REPORT_CONTRACT_VERSION,
    run
  });
}
