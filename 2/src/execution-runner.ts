import {
  NARRATIVE_EXECUTION_PLANNER_VERSION,
  NARRATIVE_ARTIFACT_SCOPES,
  type NarrativeExecutionPlan,
  type NarrativeExecutionPlanStage
} from "./execution-planner.js";
import {
  NARRATIVE_MODULE_REGISTRY,
  NARRATIVE_MODULE_REGISTRY_VERSION,
  type NarrativeModuleDescriptor
} from "./extractor-registry.js";

export const NARRATIVE_EXECUTION_RUNNER_VERSION = "0.3.0";
export const DEFAULT_NARRATIVE_EXECUTION_DURATION_MS = 120_000;
export const MAX_NARRATIVE_EXECUTION_DURATION_MS = 120_000;
export const DEFAULT_NARRATIVE_EXECUTION_PAYLOAD_UTF16_UNITS = 5_000_000;
export const MAX_NARRATIVE_EXECUTION_PAYLOAD_UTF16_UNITS = 25_000_000;
export const MAX_NARRATIVE_EXECUTION_JSON_NODES = 250_000;
export const MAX_NARRATIVE_EXECUTION_JSON_DEPTH = 40;
export const MAX_NARRATIVE_EXECUTION_WARNINGS = 500;
export const MAX_NARRATIVE_EXECUTION_MESSAGE_UNITS = 2_000;
export const MAX_NARRATIVE_EXECUTION_TOTAL_DIAGNOSTICS = 2_000;
export const MAX_NARRATIVE_EXECUTION_TOTAL_DIAGNOSTIC_UNITS = 1_000_000;

export type NarrativeJsonPrimitive = string | number | boolean | null;
export interface NarrativeJsonObject {
  readonly [key: string]: NarrativeJsonValue;
}

export type NarrativeJsonValue =
  | NarrativeJsonPrimitive
  | readonly NarrativeJsonValue[]
  | NarrativeJsonObject;

export interface NarrativeExecutionArtifactInput {
  readonly artifactId: string;
  readonly projectId: string;
  readonly documentRevisions: Readonly<Record<string, number>>;
  readonly payload: unknown;
}

export interface NarrativeExecutionArtifact {
  readonly artifactId: string;
  readonly projectId: string;
  readonly documentRevisions: Readonly<Record<string, number>>;
  readonly producedBy: "caller" | string;
  readonly payload: NarrativeJsonValue;
}

export interface NarrativeExecutionHandlerContext {
  readonly executionId: string;
  readonly planId: string;
  readonly projectId: string;
  readonly documentIds: readonly string[];
  readonly documentRevisions: Readonly<Record<string, number>>;
  readonly availableExternalDependencies: readonly string[];
  readonly stage: NarrativeExecutionPlanStage;
  readonly inputArtifacts: Readonly<Record<string, NarrativeExecutionArtifact>>;
  isCancellationRequested(): boolean;
  /** Cooperative polling point for caller cancellation or the global execution deadline. */
  shouldStop(): boolean;
}

export interface NarrativeExecutionHandlerResult {
  readonly status: "complete" | "partial";
  readonly artifacts: readonly NarrativeExecutionArtifactInput[];
  readonly warnings?: readonly string[];
  readonly omissions?: readonly string[];
}

export type NarrativeExecutionHandler = (
  context: NarrativeExecutionHandlerContext
) => NarrativeExecutionHandlerResult | Promise<NarrativeExecutionHandlerResult>;

export type NarrativeStageExecutionStatus =
  | "completed"
  | "partial"
  | "blocked"
  | "unavailable"
  | "failed"
  | "cancelled";

export type NarrativeExecutionRunStatus =
  | "complete"
  | "partial"
  | "blocked"
  | "unavailable"
  | "failed"
  | "cancelled";

/** Stable machine-readable causes; human-readable diagnostics remain separate. */
export const NARRATIVE_EXECUTION_REASON_CODES = Object.freeze([
  "plan-stage-blocked",
  "cancellation-probe-failed",
  "global-deadline-exceeded",
  "caller-cancellation-requested",
  "prerequisite-stage-incomplete",
  "planned-input-artifact-missing",
  "handler-unavailable",
  "monotonic-clock-invalid",
  "handler-threw",
  "handler-result-invalid",
  "handler-output-invalid",
  "handler-diagnostics-invalid",
  "handler-reported-partial",
  "handler-exceeded-duration-budget",
  "plan-modules-omitted"
] as const);

export type NarrativeExecutionReasonCode = typeof NARRATIVE_EXECUTION_REASON_CODES[number];

export interface NarrativeStageExecutionResult {
  readonly stageId: string;
  readonly moduleId: string;
  readonly status: NarrativeStageExecutionStatus;
  /** Wall-clock time spent awaiting the handler, measured with the caller monotonic clock. */
  readonly durationMs: number;
  /** Number of sanitized input artifacts passed to the handler. */
  readonly inputArtifactCount: number;
  /** UTF-16 units in input payload keys and string values; repeated consumers count independently. */
  readonly inputPayloadUtf16Units: number;
  /** Number of output artifacts fully validated before the stage's final status. */
  readonly validatedOutputArtifactCount: number;
  /** UTF-16 units in validated output payload keys and string values. */
  readonly validatedOutputPayloadUtf16Units: number;
  readonly producedArtifactIds: readonly string[];
  readonly discardedArtifactIds: readonly string[];
  readonly blockedByStages: readonly string[];
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  /** Optional when reading reports produced before runner 0.3.0. */
  readonly reasonCodes?: readonly NarrativeExecutionReasonCode[];
  readonly error?: string;
}

export interface NarrativeExecutionRun {
  readonly executionId: string;
  readonly planId: string;
  readonly runnerVersion: string;
  readonly registryVersion: string;
  readonly projectId: string;
  readonly status: NarrativeExecutionRunStatus;
  readonly executionState: "finished";
  readonly stages: readonly NarrativeStageExecutionResult[];
  readonly artifacts: readonly NarrativeExecutionArtifact[];
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  /** Ordered unique union of stage causes plus run-level plan omissions. */
  readonly reasonCodes?: readonly NarrativeExecutionReasonCode[];
  readonly payloadUtf16Units: number;
}

export interface ExecuteNarrativeExecutionPlanInput {
  readonly executionId: string;
  readonly plan: NarrativeExecutionPlan;
  readonly initialArtifacts: readonly NarrativeExecutionArtifactInput[];
  /** Reconfirmed by the caller at execution time; plan metadata alone is insufficient. */
  readonly availableExternalDependencies?: readonly string[];
  readonly handlers: Readonly<Record<string, NarrativeExecutionHandler>>;
  /** Caller-controlled monotonic clock; no timer or global clock is created by this package. */
  readonly now: () => number;
  /** Polled between handlers and after each handler; handlers should poll it during long work. */
  readonly isCancellationRequested?: () => boolean;
  /** Must be explicitly true to run the schedulable subset of a partial plan. */
  readonly allowPartialPlan?: boolean;
  readonly maxDurationMs?: number;
  readonly maxPayloadUtf16Units?: number;
}

interface JsonBudget {
  nodes: number;
  utf16Units: number;
  readonly maxUtf16Units: number;
}

interface ArtifactStore {
  readonly caller: Map<string, NarrativeExecutionArtifact>;
  readonly produced: Map<string, Map<string, NarrativeExecutionArtifact>>;
}

interface DiagnosticBudget {
  remainingItems: number;
  remainingUtf16Units: number;
}

const MODULES_BY_ID: ReadonlyMap<string, NarrativeModuleDescriptor> = new Map(
  NARRATIVE_MODULE_REGISTRY.map(module => [module.id, module] as const)
);
const KNOWN_ARTIFACT_IDS: ReadonlySet<string> = new Set(
  NARRATIVE_MODULE_REGISTRY.flatMap(module => [
    ...module.requiredArtifacts,
    ...module.producedArtifacts
  ])
);
const KNOWN_EXTERNAL_DEPENDENCIES: ReadonlySet<string> = new Set(
  NARRATIVE_MODULE_REGISTRY.flatMap(module => module.externalDependencies)
);
const MODULE_ORDER: ReadonlyMap<string, number> = new Map(
  NARRATIVE_MODULE_REGISTRY.map((module, index) => [module.id, index] as const)
);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** Rejects symbol keys, accessors and non-enumerable properties before reading values. */
function readDataRecord(value: unknown, label: string): Record<string, unknown> {
  if (!isPlainRecord(value)) throw new Error(label + " debe ser un objeto plano.");
  const result: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string") throw new Error(label + " no admite claves Symbol.");
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new Error(label + " no admite getters, setters ni propiedades no enumerables.");
    }
    result[key] = descriptor.value as unknown;
  }
  return result;
}

function assertAllowedKeys(
  record: Readonly<Record<string, unknown>>,
  allowed: readonly string[],
  label: string
): void {
  const set = new Set(allowed);
  const unexpected = Object.keys(record).filter(key => !set.has(key));
  if (unexpected.length > 0) {
    throw new Error(label + " contiene propiedades no admitidas: " + unexpected.join(", ") + ".");
  }
}

function requireIdentifier(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > 256) {
    throw new Error(label + " debe ser una cadena no vacía de hasta 256 unidades.");
  }
}

function readArrayItems(
  value: unknown,
  label: string,
  maximum: number,
  allowEmpty = true
): readonly unknown[] {
  if (!Array.isArray(value) || value.length > maximum || (!allowEmpty && value.length === 0)) {
    throw new Error(label + " debe ser un array dentro de los límites permitidos.");
  }
  for (const key of Reflect.ownKeys(value)) {
    if (key === "length") continue;
    if (typeof key !== "string" || !/^(0|[1-9][0-9]*)$/u.test(key) ||
        Number(key) >= value.length) {
      throw new Error(label + " no admite propiedades adicionales.");
    }
  }
  const values: unknown[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new Error(label + " no admite huecos, getters ni setters.");
    }
    values.push(descriptor.value as unknown);
  }
  return Object.freeze(values);
}

function readStringList(
  value: unknown,
  label: string,
  maximum: number,
  allowEmpty = true
): readonly string[] {
  const items = readArrayItems(value, label, maximum, allowEmpty);
  const values: string[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    requireIdentifier(item, label + " item");
    if (seen.has(item)) throw new Error(label + " contiene elementos duplicados.");
    seen.add(item);
    values.push(item);
  }
  return Object.freeze(values);
}

function readRevisionMap(
  value: unknown,
  expectedDocumentIds: readonly string[],
  label: string
): Readonly<Record<string, number>> {
  const record = readDataRecord(value, label);
  const keys = Object.keys(record);
  const expected = new Set(expectedDocumentIds);
  const missing = expectedDocumentIds.filter(id => record[id] === undefined);
  const unexpected = keys.filter(id => !expected.has(id));
  if (missing.length > 0 || unexpected.length > 0) {
    throw new Error(
      label + " debe identificar exactamente los documentos del plan; faltan: " +
      missing.join(", ") + "; sobran: " + unexpected.join(", ") + "."
    );
  }

  const revisions: Record<string, number> = Object.create(null) as Record<string, number>;
  for (const id of expectedDocumentIds) {
    const revision = record[id];
    if (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0) {
      throw new Error(label + " contiene una revisión inválida para " + id + ".");
    }
    revisions[id] = revision;
  }
  return Object.freeze(revisions);
}

function sameStrings(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function validateBudgetMap(
  value: unknown,
  module: NarrativeModuleDescriptor
): void {
  const budgets = readDataRecord(value, "effectiveBudgets");
  for (const [key, defaultValue] of Object.entries(module.defaultBudgets)) {
    const supplied = budgets[key];
    if (typeof supplied !== "number" || !Number.isSafeInteger(supplied) ||
        supplied < 1 || supplied > module.maximumBudgets[key]!) {
      throw new Error("Presupuesto efectivo inválido para " + module.id + "." + key + ".");
    }
    if (defaultValue < 1) throw new Error("El registro contiene un presupuesto por defecto inválido.");
  }
  for (const [key, supplied] of Object.entries(budgets)) {
    const maximum = module.maximumBudgets[key];
    if (maximum === undefined || typeof supplied !== "number" ||
        !Number.isSafeInteger(supplied) || supplied < 1 || supplied > maximum) {
      throw new Error("Presupuesto fuera del máximo registrado para " + module.id + "." + key + ".");
    }
  }
}

function validatePlan(value: unknown): asserts value is NarrativeExecutionPlan {
  const plan = readDataRecord(value, "plan");
  assertAllowedKeys(plan, [
    "planId", "plannerVersion", "registryVersion", "projectId", "documentIds",
    "documentRevisions", "requestedModuleIds", "includedModuleIds", "omittedModuleIds",
    "stages", "status", "executionState", "warnings", "omissions"
  ], "plan");
  requireIdentifier(plan.planId, "planId");
  if (plan.plannerVersion !== NARRATIVE_EXECUTION_PLANNER_VERSION ||
      plan.registryVersion !== NARRATIVE_MODULE_REGISTRY_VERSION ||
      plan.executionState !== "not-executed") {
    throw new Error("El plan no corresponde al esquema/versiones admitidos o ya no es ejecutable.");
  }
  requireIdentifier(plan.projectId, "plan.projectId");
  const documentIds = readStringList(plan.documentIds, "plan.documentIds", 1_000, false);
  readRevisionMap(plan.documentRevisions, documentIds, "plan.documentRevisions");

  const requestedIds = readStringList(plan.requestedModuleIds, "plan.requestedModuleIds", 50, false);
  const includedIds = readStringList(plan.includedModuleIds, "plan.includedModuleIds", 50, false);
  const omittedIds = readStringList(plan.omittedModuleIds, "plan.omittedModuleIds", 50);
  const warnings = readStringList(plan.warnings, "plan.warnings", MAX_NARRATIVE_EXECUTION_WARNINGS);
  const omissions = readStringList(plan.omissions, "plan.omissions", MAX_NARRATIVE_EXECUTION_WARNINGS);
  void warnings;
  void omissions;

  for (const id of [...requestedIds, ...includedIds, ...omittedIds]) {
    if (!MODULES_BY_ID.has(id)) throw new Error("El plan contiene un módulo no registrado: " + id + ".");
  }
  if (includedIds.some(id => omittedIds.includes(id)) ||
      requestedIds.some(id => !includedIds.includes(id) && !omittedIds.includes(id))) {
    throw new Error("El plan tiene módulos incluidos/omitidos incoherentes.");
  }
  const rawStages = readArrayItems(plan.stages, "plan.stages", 50, false);
  if (rawStages.length !== includedIds.length) {
    throw new Error("El plan no tiene una cantidad coherente y acotada de etapas.");
  }

  const stageByModule = new Map<string, Record<string, unknown>>();
  for (let index = 0; index < rawStages.length; index += 1) {
    const stage = readDataRecord(rawStages[index], "plan.stages[" + index + "]");
    assertAllowedKeys(stage, [
      "stageId", "moduleId", "modulePath", "operation", "moduleVersion", "status",
      "implementationDependencies", "executionPrerequisites", "artifactPrerequisites",
      "artifactProviders", "blockedByPrerequisites", "requiredArtifacts",
      "ambiguousArtifactProviders", "missingArtifacts", "producedArtifacts",
      "requiredExternalDependencies", "missingExternalDependencies", "effectiveBudgets"
    ], "plan stage");
    const moduleId = stage.moduleId;
    requireIdentifier(moduleId, "stage.moduleId");
    const module = MODULES_BY_ID.get(moduleId);
    if (!module || includedIds[index] !== moduleId || stageByModule.has(moduleId)) {
      throw new Error("Las etapas no coinciden con los módulos incluidos en el plan.");
    }
    if (stage.stageId !== "narrative-stage:" + moduleId ||
        stage.modulePath !== module.modulePath ||
        stage.moduleVersion !== module.version ||
        stage.operation !== (module.operation ?? null)) {
      throw new Error("Los metadatos de etapa no coinciden con el registro: " + moduleId + ".");
    }

    const implementationDependencies = readStringList(
      stage.implementationDependencies,
      "stage.implementationDependencies",
      50
    );
    const executionPrerequisites = readStringList(
      stage.executionPrerequisites,
      "stage.executionPrerequisites",
      50
    );
    const artifactPrerequisites = readStringList(
      stage.artifactPrerequisites,
      "stage.artifactPrerequisites",
      50
    );
    const requiredArtifacts = readStringList(stage.requiredArtifacts, "stage.requiredArtifacts", 500);
    const producedArtifacts = readStringList(stage.producedArtifacts, "stage.producedArtifacts", 500);
    const missingArtifacts = readStringList(stage.missingArtifacts, "stage.missingArtifacts", 500);
    const requiredExternal = readStringList(
      stage.requiredExternalDependencies,
      "stage.requiredExternalDependencies",
      500
    );
    const missingExternal = readStringList(
      stage.missingExternalDependencies,
      "stage.missingExternalDependencies",
      500
    );
    const blockedBy = readStringList(stage.blockedByPrerequisites, "stage.blockedByPrerequisites", 50);
    if (!sameStrings(implementationDependencies, module.implementationDependencies) ||
        !sameStrings(executionPrerequisites, module.executionPrerequisites.filter(id => includedIds.includes(id))) ||
        !sameStrings(requiredArtifacts, module.requiredArtifacts) ||
        !sameStrings(producedArtifacts, module.producedArtifacts) ||
        !sameStrings(requiredExternal, module.externalDependencies) ||
        missingArtifacts.some(id => !requiredArtifacts.includes(id)) ||
        missingExternal.some(id => !requiredExternal.includes(id)) ||
        blockedBy.some(id => !includedIds.includes(id))) {
      throw new Error("Los contratos de etapa fueron alterados: " + moduleId + ".");
    }
    if (stage.status !== "schedulable" && stage.status !== "blocked") {
      throw new Error("Estado de etapa inválido en el plan: " + moduleId + ".");
    }
    if (stage.status === "schedulable" &&
        (missingArtifacts.length > 0 || missingExternal.length > 0 || blockedBy.length > 0)) {
      throw new Error("Una etapa marcada schedulable tiene requisitos pendientes: " + moduleId + ".");
    }
    validateBudgetMap(stage.effectiveBudgets, module);

    const providerRecord = readDataRecord(stage.artifactProviders, "stage.artifactProviders");
    const providerIds: string[] = [];
    for (const [artifactId, providerIdValue] of Object.entries(providerRecord)) {
      if (typeof providerIdValue !== "string" || !providerIdValue.trim() || providerIdValue.length > 256) {
        throw new Error("Proveedor de artefacto inválido en " + moduleId + ": " + artifactId + ".");
      }
      const providerId = providerIdValue;
      providerIds.push(providerId);
      const provider = MODULES_BY_ID.get(providerId);
      if (!requiredArtifacts.includes(artifactId) ||
          !provider ||
          !includedIds.includes(providerId) ||
          !provider.producedArtifacts.includes(artifactId)) {
        throw new Error("Proveedor de artefacto inválido en " + moduleId + ": " + artifactId + ".");
      }
    }
    const expectedArtifactPrerequisites = [...new Set(providerIds)]
      .sort((left, right) =>
        (MODULE_ORDER.get(left) ?? Number.MAX_SAFE_INTEGER) -
        (MODULE_ORDER.get(right) ?? Number.MAX_SAFE_INTEGER)
      );
    if (!sameStrings(artifactPrerequisites, expectedArtifactPrerequisites)) {
      throw new Error("artifactPrerequisites no coincide con sus productores en " + moduleId + ".");
    }
    if (missingArtifacts.some(id => Object.prototype.hasOwnProperty.call(providerRecord, id))) {
      throw new Error("Un artefacto no puede estar marcado como faltante y tener productor en " + moduleId + ".");
    }
    const ambiguousRecord = readDataRecord(stage.ambiguousArtifactProviders, "stage.ambiguousArtifactProviders");
    for (const artifactId of Object.keys(ambiguousRecord)) {
      if (!requiredArtifacts.includes(artifactId) ||
          !missingArtifacts.includes(artifactId) ||
          Object.prototype.hasOwnProperty.call(providerRecord, artifactId)) {
        throw new Error("La ambigüedad de proveedor no coincide con el artefacto requerido en " + moduleId + ".");
      }
    }
    if (stage.status === "schedulable" && Object.keys(ambiguousRecord).length > 0) {
      throw new Error("Una etapa schedulable conserva proveedores ambiguos: " + moduleId + ".");
    }
    stageByModule.set(moduleId, stage);
  }

  for (let index = 0; index < includedIds.length; index += 1) {
    const moduleId = includedIds[index] as string;
    const stage = stageByModule.get(moduleId);
    if (!stage) throw new Error("Etapa ausente en el plan: " + moduleId + ".");
    const prerequisites = [...new Set([
      ...readStringList(stage.executionPrerequisites, "executionPrerequisites", 50),
      ...readStringList(stage.artifactPrerequisites, "artifactPrerequisites", 50)
    ])];
    const providerRecord = readDataRecord(stage.artifactProviders, "stage.artifactProviders");
    for (const [artifactId, providerIdValue] of Object.entries(providerRecord)) {
      if (typeof providerIdValue !== "string" || !providerIdValue.trim()) {
        throw new Error("El productor de artefacto no es una cadena válida en " + moduleId + ".");
      }
      const providerId = providerIdValue;
      const providerIndex = includedIds.indexOf(providerId);
      if (providerIndex < 0 || providerIndex >= index ||
          !(MODULES_BY_ID.get(providerId)?.producedArtifacts.includes(artifactId) ?? false)) {
        throw new Error("El productor de artefacto no precede a su consumidor: " + providerId + " -> " + moduleId + ".");
      }
    }
    const blockedBy = readStringList(stage.blockedByPrerequisites, "blockedByPrerequisites", 50);
    if (blockedBy.some(id => !prerequisites.includes(id))) {
      throw new Error("blockedByPrerequisites contiene una dependencia ajena en " + moduleId + ".");
    }
    for (const prerequisite of prerequisites) {
      const prerequisiteIndex = includedIds.indexOf(prerequisite);
      if (prerequisiteIndex < 0 || prerequisiteIndex >= index) {
        throw new Error("El orden del plan viola el DAG: " + prerequisite + " -> " + moduleId + ".");
      }
    }
    const expectedBlockedBy = prerequisites.filter(id =>
      stageByModule.get(id)?.status !== "schedulable"
    );
    if (!sameStrings(blockedBy, expectedBlockedBy)) {
      throw new Error("blockedByPrerequisites no coincide con el estado de sus etapas previas en " + moduleId + ".");
    }
    const ambiguous = readDataRecord(stage.ambiguousArtifactProviders, "stage.ambiguousArtifactProviders");
    const shouldBeSchedulable =
      readStringList(stage.missingArtifacts, "missingArtifacts", 500).length === 0 &&
      readStringList(stage.missingExternalDependencies, "missingExternalDependencies", 500).length === 0 &&
      expectedBlockedBy.length === 0 &&
      Object.keys(ambiguous).length === 0;
    if ((stage.status === "schedulable") !== shouldBeSchedulable) {
      throw new Error("El estado de etapa no coincide con sus dependencias en " + moduleId + ".");
    }
    for (const [artifactId, candidatesValue] of Object.entries(ambiguous)) {
      const candidates = readStringList(candidatesValue, "ambiguous providers", 50, false);
      if (candidates.length < 2 ||
          !candidates.every(candidate => requiredArtifactsFor(stage).includes(artifactId) &&
            includedIds.includes(candidate) &&
            (MODULES_BY_ID.get(candidate)?.producedArtifacts.includes(artifactId) ?? false))) {
        throw new Error("Lista de proveedores ambiguos inválida en " + moduleId + ".");
      }
    }
  }

  const stageStatuses = rawStages.map(raw => readDataRecord(raw, "stage").status);
  const schedulable = stageStatuses.filter(status => status === "schedulable").length;
  const blocked = stageStatuses.length - schedulable;
  const expectedStatus = blocked === 0 && omittedIds.length === 0
    ? "schedulable"
    : schedulable === 0
      ? "blocked"
      : "partial";
  if (plan.status !== expectedStatus) throw new Error("El estado global del plan no coincide con sus etapas.");
}

function requiredArtifactsFor(stage: Record<string, unknown>): readonly string[] {
  return readStringList(stage.requiredArtifacts, "stage.requiredArtifacts", 500);
}

function cloneJsonValue(
  value: unknown,
  budget: JsonBudget,
  seen: WeakSet<object>,
  depth: number
): NarrativeJsonValue {
  budget.nodes += 1;
  if (budget.nodes > MAX_NARRATIVE_EXECUTION_JSON_NODES) {
    throw new Error("El payload supera el límite de nodos JSON.");
  }
  if (depth > MAX_NARRATIVE_EXECUTION_JSON_DEPTH) {
    throw new Error("El payload supera la profundidad JSON permitida.");
  }
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "string") {
    budget.utf16Units += value.length;
    if (budget.utf16Units > budget.maxUtf16Units) {
      throw new Error("Se agotó el presupuesto agregado de payload UTF-16.");
    }
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("El payload contiene un número no finito.");
    return value;
  }
  if (typeof value !== "object") {
    throw new Error("El payload contiene un valor no JSON.");
  }
  if (seen.has(value)) throw new Error("El payload contiene una referencia circular.");
  seen.add(value);

  if (Array.isArray(value)) {
    if (value.length > 10_000) throw new Error("El payload contiene un array demasiado grande.");
    const extraKeys = Reflect.ownKeys(value).filter(key =>
      key !== "length" && (typeof key !== "string" || !/^(0|[1-9][0-9]*)$/u.test(key) ||
        Number(key) >= value.length)
    );
    if (extraKeys.length > 0) throw new Error("El payload array contiene propiedades adicionales.");
    const output: NarrativeJsonValue[] = [];
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
        throw new Error("El payload array contiene huecos o propiedades accesoras.");
      }
      output.push(cloneJsonValue(descriptor.value as unknown, budget, seen, depth + 1));
    }
    seen.delete(value);
    return Object.freeze(output);
  }

  if (!isPlainRecord(value)) throw new Error("El payload contiene un objeto con prototipo no permitido.");
  const output: Record<string, NarrativeJsonValue> = Object.create(null) as Record<
    string,
    NarrativeJsonValue
  >;
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string") throw new Error("El payload no admite claves Symbol.");
    budget.utf16Units += key.length;
    if (key.length > 256 || budget.utf16Units > budget.maxUtf16Units) {
      throw new Error("El payload supera el presupuesto agregado de claves o unidades UTF-16.");
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new Error("El payload no admite getters, setters ni propiedades no enumerables.");
    }
    output[key] = cloneJsonValue(descriptor.value as unknown, budget, seen, depth + 1);
  }
  seen.delete(value);
  return Object.freeze(output);
}

function readWarnings(
  value: unknown,
  label: string,
  budget: DiagnosticBudget
): readonly string[] {
  if (value === undefined) return Object.freeze([]);
  const items = readArrayItems(
    value,
    label,
    Math.min(MAX_NARRATIVE_EXECUTION_WARNINGS, budget.remainingItems)
  );
  const values: string[] = [];
  let units = 0;
  for (const item of items) {
    if (typeof item !== "string" || item.length > MAX_NARRATIVE_EXECUTION_MESSAGE_UNITS) {
      throw new Error(label + " contiene una cadena inválida.");
    }
    units += item.length;
    if (units > budget.remainingUtf16Units) {
      throw new Error(label + " supera el presupuesto agregado de unidades UTF-16.");
    }
    values.push(item);
  }
  budget.remainingItems -= values.length;
  budget.remainingUtf16Units -= units;
  return Object.freeze(values);
}

function createArtifact(
  value: unknown,
  projectId: string,
  documentIds: readonly string[],
  documentRevisions: Readonly<Record<string, number>>,
  budget: JsonBudget,
  producedBy: "caller" | string,
  payloadMeasurements: WeakMap<NarrativeExecutionArtifact, number>
): NarrativeExecutionArtifact {
  const record = readDataRecord(value, "artifact");
  assertAllowedKeys(record, ["artifactId", "projectId", "documentRevisions", "payload"], "artifact");
  const artifactId = record.artifactId;
  const artifactProjectId = record.projectId;
  requireIdentifier(artifactId, "artifact.artifactId");
  requireIdentifier(artifactProjectId, "artifact.projectId");
  if (!KNOWN_ARTIFACT_IDS.has(artifactId)) {
    throw new Error("Artefacto no registrado: " + artifactId + ".");
  }
  if (artifactProjectId !== projectId) {
    throw new Error("El artefacto pertenece a otro proyecto: " + artifactId + ".");
  }
  const scope = NARRATIVE_ARTIFACT_SCOPES[artifactId];
  if (scope === undefined) throw new Error("El artefacto no tiene un alcance registrado: " + artifactId + ".");
  if (scope === "project") {
    const revisions = readDataRecord(record.documentRevisions, "artifact.documentRevisions");
    if (Object.keys(revisions).length > 0) {
      throw new Error("Un artefacto de proyecto no debe declarar revisiones documentales.");
    }
    const beforePayloadUnits = budget.utf16Units;
    const payload = cloneJsonValue(record.payload, budget, new WeakSet<object>(), 0);
    const artifact = Object.freeze({
      artifactId,
      projectId,
      documentRevisions: Object.freeze({}),
      producedBy,
      payload
    });
    payloadMeasurements.set(artifact, budget.utf16Units - beforePayloadUnits);
    return artifact;
  }

  const revisions = readRevisionMap(
    record.documentRevisions,
    documentIds,
    "artifact.documentRevisions"
  );
  for (const id of documentIds) {
    if (revisions[id] !== documentRevisions[id]) {
      throw new Error("El artefacto " + artifactId + " pertenece a otra revisión de " + id + ".");
    }
  }
  const beforePayloadUnits = budget.utf16Units;
  const payload = cloneJsonValue(record.payload, budget, new WeakSet<object>(), 0);
  const artifact = Object.freeze({
    artifactId,
    projectId,
    documentRevisions: revisions,
    producedBy,
    payload
  });
  payloadMeasurements.set(artifact, budget.utf16Units - beforePayloadUnits);
  return artifact;
}

function createStageResult(
  stage: NarrativeExecutionPlanStage,
  status: NarrativeStageExecutionStatus,
  values: {
    durationMs?: number;
    inputArtifactCount?: number;
    inputPayloadUtf16Units?: number;
    validatedOutputArtifactCount?: number;
    validatedOutputPayloadUtf16Units?: number;
    producedArtifactIds?: readonly string[];
    discardedArtifactIds?: readonly string[];
    blockedByStages?: readonly string[];
    warnings?: readonly string[];
    omissions?: readonly string[];
    reasonCodes?: readonly NarrativeExecutionReasonCode[];
    error?: string;
  } = {}
): NarrativeStageExecutionResult {
  const result: NarrativeStageExecutionResult = {
    stageId: stage.stageId,
    moduleId: stage.moduleId,
    status,
    durationMs: values.durationMs ?? 0,
    inputArtifactCount: values.inputArtifactCount ?? 0,
    inputPayloadUtf16Units: values.inputPayloadUtf16Units ?? 0,
    validatedOutputArtifactCount: values.validatedOutputArtifactCount ?? 0,
    validatedOutputPayloadUtf16Units: values.validatedOutputPayloadUtf16Units ?? 0,
    producedArtifactIds: Object.freeze([...(values.producedArtifactIds ?? [])]),
    discardedArtifactIds: Object.freeze([...(values.discardedArtifactIds ?? [])]),
    blockedByStages: Object.freeze([...(values.blockedByStages ?? [])]),
    warnings: Object.freeze([...(values.warnings ?? [])]),
    omissions: Object.freeze([...(values.omissions ?? [])]),
    reasonCodes: Object.freeze([...(values.reasonCodes ?? [])])
  };
  if (values.error !== undefined) {
    return Object.freeze({ ...result, error: values.error.slice(0, MAX_NARRATIVE_EXECUTION_MESSAGE_UNITS) });
  }
  return Object.freeze(result);
}

function errorMessage(error: unknown): string {
  return (error instanceof Error ? error.message : "El handler falló con un error no reconocido.")
    .slice(0, MAX_NARRATIVE_EXECUTION_MESSAGE_UNITS);
}

function validateHandlers(
  value: unknown,
  includedModuleIds: readonly string[]
): Readonly<Record<string, NarrativeExecutionHandler>> {
  const record = readDataRecord(value, "handlers");
  const result: Record<string, NarrativeExecutionHandler> = Object.create(null) as Record<
    string,
    NarrativeExecutionHandler
  >;
  for (const [moduleId, handler] of Object.entries(record)) {
    if (!includedModuleIds.includes(moduleId)) {
      throw new Error("Handler declarado para un módulo que no está en el plan: " + moduleId + ".");
    }
    if (typeof handler !== "function") {
      throw new Error("El handler de " + moduleId + " debe ser una función.");
    }
    result[moduleId] = handler as NarrativeExecutionHandler;
  }
  return Object.freeze(result);
}

/**
 * Explicitly dispatches a validated plan to caller-supplied handlers, one stage
 * at a time. It never discovers handlers, imports modules dynamically or starts
 * work in the background. A handler must return all declared outputs to complete.
 */
export async function executeNarrativeExecutionPlan(
  input: ExecuteNarrativeExecutionPlanInput
): Promise<NarrativeExecutionRun> {
  const request = readDataRecord(input, "execution request");
  assertAllowedKeys(request, [
    "executionId", "plan", "initialArtifacts", "availableExternalDependencies",
    "handlers", "now", "isCancellationRequested", "allowPartialPlan",
    "maxDurationMs", "maxPayloadUtf16Units"
  ], "execution request");
  const executionId = request.executionId;
  requireIdentifier(executionId, "executionId");
  const planValue = request.plan;
  validatePlan(planValue);
  const plan = cloneJsonValue(
    planValue,
    { nodes: 0, utf16Units: 0, maxUtf16Units: 1_000_000 },
    new WeakSet<object>(),
    0
  ) as unknown as NarrativeExecutionPlan;
  if (plan.status !== "schedulable" && request.allowPartialPlan !== true) {
    throw new Error("El plan no es completamente programable; allowPartialPlan debe ser explícito.");
  }
  if (request.allowPartialPlan !== undefined && typeof request.allowPartialPlan !== "boolean") {
    throw new Error("allowPartialPlan debe ser booleano.");
  }
  const documentIds = readStringList(plan.documentIds, "plan.documentIds", 1_000, false);
  const documentRevisions = readRevisionMap(
    plan.documentRevisions,
    documentIds,
    "plan.documentRevisions"
  );
  const availableExternalDependencies = readStringList(
    request.availableExternalDependencies === undefined ? [] : request.availableExternalDependencies,
    "availableExternalDependencies",
    500
  );
  for (const dependency of availableExternalDependencies) {
    if (!KNOWN_EXTERNAL_DEPENDENCIES.has(dependency)) {
      throw new Error("Dependencia externa desconocida: " + dependency + ".");
    }
  }
  const availableExternalSet = new Set(availableExternalDependencies);
  for (const stage of plan.stages) {
    if (stage.status === "schedulable") {
      const missing = stage.requiredExternalDependencies.filter(id => !availableExternalSet.has(id));
      if (missing.length > 0) {
        throw new Error(
          "Falta reconfirmar en ejecución la dependencia externa de " +
          stage.moduleId + ": " + missing.join(", ") + "."
        );
      }
    }
  }

  const handlers = validateHandlers(request.handlers, plan.includedModuleIds);
  const now = request.now;
  if (typeof now !== "function") throw new Error("now debe ser un reloj monotónico proporcionado por el caller.");
  const cancellationCallback = request.isCancellationRequested;
  if (cancellationCallback !== undefined && typeof cancellationCallback !== "function") {
    throw new Error("isCancellationRequested debe ser una función.");
  }
  const isCancellationRequested: () => boolean =
    typeof cancellationCallback === "function"
      ? cancellationCallback as () => boolean
      : () => false;
  let cancellationProbeError: string | undefined;
  const readCancellationState = (): boolean => {
    try {
      const requested = isCancellationRequested();
      if (typeof requested !== "boolean") {
        cancellationProbeError = "El callback debe devolver boolean.";
        return false;
      }
      return requested;
    } catch (error) {
      cancellationProbeError = errorMessage(error);
      return false;
    }
  };

  const maxDurationMs = request.maxDurationMs === undefined
    ? DEFAULT_NARRATIVE_EXECUTION_DURATION_MS
    : request.maxDurationMs;
  if (typeof maxDurationMs !== "number" || !Number.isSafeInteger(maxDurationMs) ||
      maxDurationMs < 1 || maxDurationMs > MAX_NARRATIVE_EXECUTION_DURATION_MS) {
    throw new Error("maxDurationMs está fuera de límites.");
  }
  const maxPayloadUtf16Units = request.maxPayloadUtf16Units === undefined
    ? DEFAULT_NARRATIVE_EXECUTION_PAYLOAD_UTF16_UNITS
    : request.maxPayloadUtf16Units;
  if (typeof maxPayloadUtf16Units !== "number" ||
      !Number.isSafeInteger(maxPayloadUtf16Units) ||
      maxPayloadUtf16Units < 1 ||
      maxPayloadUtf16Units > MAX_NARRATIVE_EXECUTION_PAYLOAD_UTF16_UNITS) {
    throw new Error("maxPayloadUtf16Units está fuera de límites.");
  }

  let lastNow = now() as number;
  if (typeof lastNow !== "number" || !Number.isFinite(lastNow)) {
    throw new Error("now debe devolver un número finito.");
  }
  const executionStartedAt = lastNow;
  const readNow = (): number => {
    const current = now() as number;
    if (typeof current !== "number" || !Number.isFinite(current) || current < lastNow) {
      throw new Error("El reloj monotónico devolvió un valor inválido o retrocedió.");
    }
    lastNow = current;
    return current;
  };

  const budget: JsonBudget = { nodes: 0, utf16Units: 0, maxUtf16Units: maxPayloadUtf16Units };
  const store: ArtifactStore = {
    caller: new Map<string, NarrativeExecutionArtifact>(),
    produced: new Map<string, Map<string, NarrativeExecutionArtifact>>()
  };
  const artifactPayloadMeasurements = new WeakMap<NarrativeExecutionArtifact, number>();
  const initialArtifacts = readArrayItems(
    request.initialArtifacts,
    "initialArtifacts",
    500
  );
  const requiredByPlan = new Set(
    plan.stages.flatMap(stage => stage.requiredArtifacts)
  );
  for (const rawArtifact of initialArtifacts) {
    const artifact = createArtifact(
      rawArtifact,
      plan.projectId,
      documentIds,
      documentRevisions,
      budget,
      "caller",
      artifactPayloadMeasurements
    );
    if (!requiredByPlan.has(artifact.artifactId)) {
      throw new Error("Se proporcionó un artefacto que el plan no utiliza: " + artifact.artifactId + ".");
    }
    if (store.caller.has(artifact.artifactId)) {
      throw new Error("initialArtifacts contiene un artefacto duplicado: " + artifact.artifactId + ".");
    }
    const hasPlannedProducer = plan.stages.some(stage =>
      Object.prototype.hasOwnProperty.call(stage.artifactProviders, artifact.artifactId)
    );
    if (hasPlannedProducer) {
      throw new Error(
        "El plan asignó un productor para " + artifact.artifactId +
        "; no puede sustituirse por un artefacto inicial."
      );
    }
    store.caller.set(artifact.artifactId, artifact);
  }



  const stageResults: NarrativeStageExecutionResult[] = [];
  const resultByModule = new Map<string, NarrativeStageExecutionResult>();
  const allWarnings: string[] = [...plan.warnings];
  const allOmissions: string[] = [
    ...plan.omittedModuleIds.map(id => "Módulo omitido por el límite del plan: " + id + ".")
  ];
  const diagnosticBudget: DiagnosticBudget = {
    remainingItems: MAX_NARRATIVE_EXECUTION_TOTAL_DIAGNOSTICS,
    remainingUtf16Units: MAX_NARRATIVE_EXECUTION_TOTAL_DIAGNOSTIC_UNITS
  };
  let deadlineReached = false;
  let cancellationReached = false;

  for (const stage of plan.stages) {
    if (stage.status === "blocked") {
      const omissions = [
        ...stage.missingArtifacts.map(id => "Falta el artefacto " + id + "."),
        ...stage.missingExternalDependencies.map(id => "Falta la dependencia externa " + id + "."),
        ...stage.blockedByPrerequisites.map(id => "Prerrequisito bloqueado: " + id + "."),
        ...Object.entries(stage.ambiguousArtifactProviders).map(([id, providers]) =>
          "Proveedores ambiguos para " + id + ": " + providers.join(", ") + "."
        )
      ];
      const result = createStageResult(stage, "blocked", {
        omissions,
        reasonCodes: ["plan-stage-blocked"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      allOmissions.push(...omissions.map(item => stage.moduleId + ": " + item));
      continue;
    }

    const cancellationRequestedNow: boolean = cancellationReached
      ? true
      : !deadlineReached && readCancellationState();
    if (cancellationProbeError !== undefined) {
      cancellationReached = true;
      const result = createStageResult(stage, "failed", {
        error: "Falló el callback de cancelación: " + cancellationProbeError,
        reasonCodes: ["cancellation-probe-failed"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      allWarnings.push(stage.moduleId + ": el callback de cancelación falló.");
      continue;
    }
    if (deadlineReached || cancellationRequestedNow) {
      cancellationReached = cancellationReached || cancellationRequestedNow;
      const result = createStageResult(stage, "cancelled", {
        error: deadlineReached ? "Se agotó el presupuesto global de duración." : "Cancelación solicitada por el caller.",
        reasonCodes: [deadlineReached ? "global-deadline-exceeded" : "caller-cancellation-requested"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      continue;
    }

    const modulePrerequisites = [
      ...new Set([...stage.executionPrerequisites, ...stage.artifactPrerequisites])
    ];
    const blockedByStages = modulePrerequisites.filter(moduleId =>
      resultByModule.get(moduleId)?.status !== "completed"
    );
    if (blockedByStages.length > 0) {
      const omissions = blockedByStages.map(id => "La etapa previa " + id + " no terminó correctamente.");
      const result = createStageResult(stage, "blocked", {
        blockedByStages,
        omissions,
        reasonCodes: ["prerequisite-stage-incomplete"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      allOmissions.push(...omissions.map(item => stage.moduleId + ": " + item));
      continue;
    }

    const providerRecord = stage.artifactProviders;
    const inputArtifactEntries: Array<readonly [string, NarrativeExecutionArtifact]> = [];
    const missingInputs: string[] = [];
    for (const artifactId of stage.requiredArtifacts) {
      const providerId = providerRecord[artifactId];
      const artifact = providerId
        ? store.produced.get(providerId)?.get(artifactId)
        : store.caller.get(artifactId);
      if (!artifact) missingInputs.push(artifactId);
      else inputArtifactEntries.push([artifactId, artifact]);
    }
    if (missingInputs.length > 0) {
      const omissions = missingInputs.map(id => "No está disponible el payload del artefacto " + id + ".");
      const result = createStageResult(stage, "blocked", {
        omissions,
        error: "El metadata del plan no coincide con los artefactos entregados al ejecutor.",
        reasonCodes: ["planned-input-artifact-missing"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      allOmissions.push(...omissions.map(item => stage.moduleId + ": " + item));
      continue;
    }

    const handler = handlers[stage.moduleId];
    if (!handler) {
      const result = createStageResult(stage, "unavailable", {
        error: "No se proporcionó un handler explícito para " + stage.moduleId + ".",
        reasonCodes: ["handler-unavailable"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      allOmissions.push(stage.moduleId + ": handler no disponible.");
      continue;
    }

    let stageStartedAt: number;
    try {
      stageStartedAt = readNow();
      if (stageStartedAt - executionStartedAt >= maxDurationMs) {
        deadlineReached = true;
        const result = createStageResult(stage, "cancelled", {
          error: "El presupuesto global de duración se agotó antes de iniciar la etapa.",
          reasonCodes: ["global-deadline-exceeded"]
        });
        stageResults.push(result);
        resultByModule.set(stage.moduleId, result);
        continue;
      }
    } catch (error) {
      const result = createStageResult(stage, "failed", {
        error: errorMessage(error),
        reasonCodes: ["monotonic-clock-invalid"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      allWarnings.push(stage.moduleId + ": no se pudo consultar el reloj monotónico.");
      continue;
    }

    const inputArtifacts: Record<string, NarrativeExecutionArtifact> = Object.create(null) as Record<
      string,
      NarrativeExecutionArtifact
    >;
    for (const [artifactId, artifact] of inputArtifactEntries) inputArtifacts[artifactId] = artifact;
    const inputArtifactCount = inputArtifactEntries.length;
    const inputPayloadUtf16Units = inputArtifactEntries.reduce(
      (total, [, artifact]) => total + (artifactPayloadMeasurements.get(artifact) ?? 0),
      0
    );
    const frozenInputs = Object.freeze(inputArtifacts);
    const shouldStop = (): boolean => {
      if (cancellationReached) return true;
      const cancellationRequested = readCancellationState();
      if (cancellationProbeError !== undefined) {
        cancellationReached = true;
        return true;
      }
      if (cancellationRequested) {
        cancellationReached = true;
        return true;
      }
      try {
        if (readNow() - executionStartedAt >= maxDurationMs) {
          deadlineReached = true;
          return true;
        }
      } catch (error) {
        cancellationProbeError = errorMessage(error);
        deadlineReached = true;
        return true;
      }
      return false;
    };
    const handlerContext: NarrativeExecutionHandlerContext = Object.freeze({
      executionId: executionId,
      planId: plan.planId,
      projectId: plan.projectId,
      documentIds,
      documentRevisions,
      availableExternalDependencies,
      stage,
      inputArtifacts: frozenInputs,
      isCancellationRequested,
      shouldStop
    });

    let handlerResult: NarrativeExecutionHandlerResult;
    try {
      handlerResult = await handler(handlerContext);
    } catch (error) {
      let durationMs = 0;
      try {
        durationMs = Math.max(0, readNow() - stageStartedAt);
      } catch {
        // Preserve the handler failure; the missing timing is reported as zero.
      }
      const result = createStageResult(stage, "failed", {
        durationMs,
        inputArtifactCount,
        inputPayloadUtf16Units,
        error: errorMessage(error),
        reasonCodes: ["handler-threw"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      allWarnings.push(stage.moduleId + ": el handler terminó con error.");
      continue;
    }

    let stageEndedAt: number;
    try {
      stageEndedAt = readNow();
    } catch (error) {
      const result = createStageResult(stage, "failed", {
        inputArtifactCount,
        inputPayloadUtf16Units,
        error: errorMessage(error),
        reasonCodes: ["monotonic-clock-invalid"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      allWarnings.push(stage.moduleId + ": el reloj dejó de ser monotónico.");
      continue;
    }
    const durationMs = Math.max(0, stageEndedAt - stageStartedAt);

    const cancelledAfterHandler = readCancellationState();
    if (deadlineReached) {
      const result = createStageResult(stage, "cancelled", {
        durationMs,
        inputArtifactCount,
        inputPayloadUtf16Units,
        error: "El handler solicitó detenerse o detectó el vencimiento del presupuesto global; sus salidas se descartaron.",
        reasonCodes: ["global-deadline-exceeded"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      continue;
    }
    if (cancellationProbeError !== undefined) {
      cancellationReached = true;
      const result = createStageResult(stage, "failed", {
        durationMs,
        inputArtifactCount,
        inputPayloadUtf16Units,
        error: "Falló el callback de cancelación: " + cancellationProbeError,
        reasonCodes: ["cancellation-probe-failed"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      allWarnings.push(stage.moduleId + ": el callback de cancelación falló; las salidas se descartaron.");
      continue;
    }
    if (cancelledAfterHandler || cancellationReached) {
      cancellationReached = true;
      const result = createStageResult(stage, "cancelled", {
        durationMs,
        inputArtifactCount,
        inputPayloadUtf16Units,
        error: "Cancelación solicitada durante la etapa; sus salidas se descartaron.",
        reasonCodes: ["caller-cancellation-requested"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      continue;
    }
    if (stageEndedAt - executionStartedAt > maxDurationMs) {
      deadlineReached = true;
      const result = createStageResult(stage, "failed", {
        durationMs,
        inputArtifactCount,
        inputPayloadUtf16Units,
        error: "La etapa excedió maxDurationMs; sus salidas se descartaron.",
        reasonCodes: ["handler-exceeded-duration-budget"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      allWarnings.push(stage.moduleId + ": el límite de duración se detecta al retornar el handler; no lo interrumpe.");
      continue;
    }

    let handlerRecord: Record<string, unknown>;
    try {
      handlerRecord = readDataRecord(handlerResult, "handler result");
      assertAllowedKeys(handlerRecord, ["status", "artifacts", "warnings", "omissions"], "handler result");
      if (handlerRecord.status !== "complete" && handlerRecord.status !== "partial") {
        throw new Error("El handler debe devolver status complete o partial.");
      }
      readArrayItems(handlerRecord.artifacts, "handler artifacts", 500);
    } catch (error) {
      const result = createStageResult(stage, "failed", {
        durationMs,
        inputArtifactCount,
        inputPayloadUtf16Units,
        error: errorMessage(error),
        reasonCodes: ["handler-result-invalid"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      allWarnings.push(stage.moduleId + ": respuesta inválida del handler.");
      continue;
    }

    const expectedOutputs = new Set(stage.producedArtifacts);
    const outputIds = new Set<string>();
    const outputArtifacts: NarrativeExecutionArtifact[] = [];
    let validatedOutputArtifactCount = 0;
    let validatedOutputPayloadUtf16Units = 0;
    try {
      for (const rawArtifact of readArrayItems(handlerRecord.artifacts, "handler artifacts", 500)) {
        const rawRecord = readDataRecord(rawArtifact, "handler artifact");
        requireIdentifier(rawRecord.artifactId, "handler artifactId");
        const artifactId = rawRecord.artifactId;
        if (!expectedOutputs.has(artifactId) || outputIds.has(artifactId)) {
          throw new Error("El handler produjo un artefacto no declarado o duplicado: " + artifactId + ".");
        }
        outputIds.add(artifactId);
        const normalizedArtifact = createArtifact(
          rawArtifact,
          plan.projectId,
          documentIds,
          documentRevisions,
          budget,
          stage.moduleId,
          artifactPayloadMeasurements
        );
        outputArtifacts.push(normalizedArtifact);
        validatedOutputArtifactCount += 1;
        validatedOutputPayloadUtf16Units += artifactPayloadMeasurements.get(normalizedArtifact) ?? 0;
      }
      if (handlerRecord.status === "complete" &&
          (outputIds.size !== expectedOutputs.size ||
           [...expectedOutputs].some(id => !outputIds.has(id)))) {
        throw new Error("Una etapa complete debe producir todos los artefactos declarados.");
      }
    } catch (error) {
      const result = createStageResult(stage, "failed", {
        durationMs,
        inputArtifactCount,
        inputPayloadUtf16Units,
        validatedOutputArtifactCount,
        validatedOutputPayloadUtf16Units,
        discardedArtifactIds: [...outputIds],
        error: errorMessage(error),
        reasonCodes: ["handler-output-invalid"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      allWarnings.push(stage.moduleId + ": se rechazó una salida inválida; no se almacenó ningún artefacto de esa etapa.");
      continue;
    }

    let warnings: readonly string[];
    let omissions: readonly string[];
    try {
      warnings = readWarnings(handlerRecord.warnings, "handler warnings", diagnosticBudget);
      omissions = readWarnings(handlerRecord.omissions, "handler omissions", diagnosticBudget);
      if (handlerRecord.status === "partial" && warnings.length === 0 && omissions.length === 0) {
        throw new Error("Una etapa parcial debe explicar al menos una advertencia u omisión.");
      }
    } catch (error) {
      const result = createStageResult(stage, "failed", {
        durationMs,
        inputArtifactCount,
        inputPayloadUtf16Units,
        validatedOutputArtifactCount,
        validatedOutputPayloadUtf16Units,
        discardedArtifactIds: [...outputIds],
        error: errorMessage(error),
        reasonCodes: ["handler-diagnostics-invalid"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      allWarnings.push(stage.moduleId + ": warnings/omissions inválidos.");
      continue;
    }
    if (handlerRecord.status === "partial") {
      const result = createStageResult(stage, "partial", {
        durationMs,
        inputArtifactCount,
        inputPayloadUtf16Units,
        validatedOutputArtifactCount,
        validatedOutputPayloadUtf16Units,
        discardedArtifactIds: [...outputIds],
        warnings,
        omissions,
        error: "El handler declaró una salida parcial; no se propaga a etapas posteriores.",
        reasonCodes: ["handler-reported-partial"]
      });
      stageResults.push(result);
      resultByModule.set(stage.moduleId, result);
      allWarnings.push(...warnings.map(item => stage.moduleId + ": " + item));
      allOmissions.push(...omissions.map(item => stage.moduleId + ": " + item));
      continue;
    }

    const moduleStore = new Map<string, NarrativeExecutionArtifact>();
    for (const artifact of outputArtifacts) moduleStore.set(artifact.artifactId, artifact);
    store.produced.set(stage.moduleId, moduleStore);
    const result = createStageResult(stage, "completed", {
      durationMs,
      inputArtifactCount,
      inputPayloadUtf16Units,
      validatedOutputArtifactCount,
      validatedOutputPayloadUtf16Units,
      producedArtifactIds: [...outputIds],
      warnings,
      omissions
    });
    stageResults.push(result);
    resultByModule.set(stage.moduleId, result);
    allWarnings.push(...warnings.map(item => stage.moduleId + ": " + item));
    allOmissions.push(...omissions.map(item => stage.moduleId + ": " + item));
  }

  const completed = stageResults.filter(stage => stage.status === "completed").length;
  const partial = stageResults.some(stage => stage.status === "partial");
  const unavailable = stageResults.some(stage => stage.status === "unavailable");
  const failed = stageResults.some(stage => stage.status === "failed");
  const cancelled = stageResults.some(stage => stage.status === "cancelled");
  const blocked = stageResults.some(stage => stage.status === "blocked");
  const runStatus: NarrativeExecutionRunStatus = cancelled
    ? "cancelled"
    : failed
      ? completed > 0 ? "partial" : "failed"
      : partial || (plan.omittedModuleIds.length > 0 && completed > 0)
        ? "partial"
        : unavailable || blocked
          ? completed > 0 ? "partial" : unavailable ? "unavailable" : "blocked"
          : plan.omittedModuleIds.length > 0
            ? "partial"
            : "complete";

  const finalArtifacts = [
    ...store.caller.values(),
    ...[...store.produced.values()].flatMap(artifacts => [...artifacts.values()])
  ];
  const runReasonCodes = new Set<NarrativeExecutionReasonCode>();
  if (plan.omittedModuleIds.length > 0) runReasonCodes.add("plan-modules-omitted");
  for (const stageResult of stageResults) {
    for (const reasonCode of stageResult.reasonCodes ?? []) runReasonCodes.add(reasonCode);
  }
  return Object.freeze({
    executionId: executionId,
    planId: plan.planId,
    runnerVersion: NARRATIVE_EXECUTION_RUNNER_VERSION,
    registryVersion: NARRATIVE_MODULE_REGISTRY_VERSION,
    projectId: plan.projectId,
    status: runStatus,
    executionState: "finished",
    stages: Object.freeze(stageResults),
    artifacts: Object.freeze(finalArtifacts),
    warnings: Object.freeze(allWarnings),
    omissions: Object.freeze(allOmissions),
    reasonCodes: Object.freeze([...runReasonCodes]),
    payloadUtf16Units: budget.utf16Units
  });
}
