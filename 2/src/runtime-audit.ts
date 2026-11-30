import {
  NARRATIVE_MODULE_REGISTRY,
  NARRATIVE_MODULE_REGISTRY_VERSION,
  type NarrativeModuleDescriptor
} from "./extractor-registry.js";
import { getBuiltInNarrativeHandlerModuleIds } from "./built-in-handlers.js";
import type { NarrativeStageExecutionStatus } from "./execution-runner.js";

export const NARRATIVE_RUNTIME_AUDIT_VERSION = "0.1.0" as const;
export const NARRATIVE_RUNTIME_AUDIT_CONTRACT_VERSION = "1.0.0" as const;
export const MAX_NARRATIVE_RUNTIME_AUDIT_RUNS = 1_000;
export const MAX_NARRATIVE_RUNTIME_AUDIT_STAGES_PER_RUN = 50;

const STAGE_STATUSES: readonly NarrativeStageExecutionStatus[] = Object.freeze([
  "completed", "partial", "blocked", "unavailable", "failed", "cancelled"
]);

export interface NarrativeRuntimeModuleMetrics {
  readonly observationCount: number;
  readonly statusCounts: Readonly<Record<NarrativeStageExecutionStatus, number>>;
  readonly totalDurationMs: number;
  readonly meanDurationMs: number;
  readonly maxDurationMs: number;
  readonly totalInputArtifactCount: number;
  readonly totalInputPayloadUtf16Units: number;
  readonly totalValidatedOutputArtifactCount: number;
  readonly totalValidatedOutputPayloadUtf16Units: number;
}

export interface NarrativeRuntimeArtifactFlow {
  readonly artifactId: string;
  readonly producerModuleIds: readonly string[];
  readonly consumerModuleIds: readonly string[];
  readonly providerMode:
    | "caller-or-external-input"
    | "single-registered-producer"
    | "select-one-registered-producer";
}

export interface NarrativeRuntimeModuleAudit {
  readonly moduleId: string;
  readonly role: NarrativeModuleDescriptor["role"];
  readonly version: string;
  readonly operation?: string;
  readonly handlerMode: "first-party-built-in" | "caller-injected";
  readonly requiredArtifacts: readonly string[];
  readonly producedArtifacts: readonly string[];
  readonly artifactConsumersByOutput: Readonly<Record<string, readonly string[]>>;
  readonly artifactProducersByInput: Readonly<Record<string, readonly string[]>>;
  readonly implementationDependencies: readonly string[];
  readonly executionPrerequisites: readonly string[];
  readonly externalDependencies: readonly string[];
  readonly metrics: NarrativeRuntimeModuleMetrics;
}

export interface NarrativeRuntimeExternalDependency {
  readonly dependencyId: string;
  readonly consumerModuleIds: readonly string[];
}

export interface NarrativeRuntimeAudit {
  readonly auditVersion: typeof NARRATIVE_RUNTIME_AUDIT_VERSION;
  readonly contractVersion: typeof NARRATIVE_RUNTIME_AUDIT_CONTRACT_VERSION;
  readonly registryVersion: typeof NARRATIVE_MODULE_REGISTRY_VERSION;
  readonly sourceRunCount: number;
  readonly registeredModuleCount: number;
  readonly firstPartyHandlerCount: number;
  readonly callerInjectedHandlerCount: number;
  readonly artifactCount: number;
  readonly callerOrExternalInputArtifactIds: readonly string[];
  readonly artifactsWithAlternativeProducers: readonly string[];
  readonly artifactsWithoutRegisteredConsumers: readonly string[];
  readonly artifactFlows: readonly NarrativeRuntimeArtifactFlow[];
  readonly externalDependencies: readonly NarrativeRuntimeExternalDependency[];
  readonly modules: readonly NarrativeRuntimeModuleAudit[];
}

interface MutableMetrics {
  observationCount: number;
  statusCounts: Record<NarrativeStageExecutionStatus, number>;
  totalDurationMs: number;
  maxDurationMs: number;
  totalInputArtifactCount: number;
  totalInputPayloadUtf16Units: number;
  totalValidatedOutputArtifactCount: number;
  totalValidatedOutputPayloadUtf16Units: number;
}

interface MutableArtifactFlow {
  producerModuleIds: Set<string>;
  consumerModuleIds: Set<string>;
}

function fail(label: string): never {
  throw new Error("Auditoría runtime: " + label + ".");
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function readDataProperty(record: Record<string, unknown>, key: string, label: string): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(record, key);
  } catch {
    return fail(label + " no se pudo inspeccionar");
  }
  if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
    return fail(label + " debe ser una propiedad de datos enumerable");
  }
  return descriptor.value;
}

function readDenseArray(value: unknown, label: string, maximum: number): readonly unknown[] {
  let isArray: boolean;
  try {
    isArray = Array.isArray(value);
  } catch {
    return fail(label + " no se pudo inspeccionar");
  }
  if (!isArray) return fail(label + " debe ser un array");
  const arrayValue = value as unknown[];

  let prototype: object | null;
  let keys: (string | symbol)[];
  let lengthDescriptor: PropertyDescriptor | undefined;
  try {
    prototype = Object.getPrototypeOf(arrayValue);
    keys = Reflect.ownKeys(arrayValue);
    lengthDescriptor = Object.getOwnPropertyDescriptor(arrayValue, "length");
  } catch {
    return fail(label + " no se pudo inspeccionar");
  }

  if (prototype !== Array.prototype ||
      !lengthDescriptor ||
      !Object.hasOwn(lengthDescriptor, "value") ||
      typeof lengthDescriptor.value !== "number" ||
      !Number.isSafeInteger(lengthDescriptor.value) ||
      lengthDescriptor.value < 0 ||
      lengthDescriptor.value > maximum) {
    return fail(label + " supera el formato o límite permitido");
  }

  const length = lengthDescriptor.value as number;
  if (keys.length !== length + 1 || keys.some(key => typeof key !== "string")) {
    return fail(label + " debe ser denso y no contener propiedades adicionales");
  }

  const result: unknown[] = [];
  for (let index = 0; index < length; index += 1) {
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(arrayValue, String(index));
    } catch {
      return fail(label + " no se pudo inspeccionar");
    }
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      return fail(label + " contiene huecos o accessors");
    }
    result.push(descriptor.value as unknown);
  }
  return result;
}
function requireNonNegativeInteger(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return fail(label + " debe ser un entero seguro no negativo");
  }
  return value;
}

function requireDuration(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return fail(label + " debe ser una duración finita no negativa");
  }
  return value;
}

function addSafeInteger(current: number, amount: number, label: string): number {
  const next = current + amount;
  if (!Number.isSafeInteger(next)) return fail(label + " desborda el rango entero seguro");
  return next;
}

function createMutableMetrics(): MutableMetrics {
  return {
    observationCount: 0,
    statusCounts: {
      completed: 0, partial: 0, blocked: 0, unavailable: 0, failed: 0, cancelled: 0
    },
    totalDurationMs: 0,
    maxDurationMs: 0,
    totalInputArtifactCount: 0,
    totalInputPayloadUtf16Units: 0,
    totalValidatedOutputArtifactCount: 0,
    totalValidatedOutputPayloadUtf16Units: 0
  };
}

function freezeMetrics(value: MutableMetrics): NarrativeRuntimeModuleMetrics {
  const meanDurationMs = value.observationCount === 0
    ? 0
    : value.totalDurationMs / value.observationCount;
  return Object.freeze({
    observationCount: value.observationCount,
    statusCounts: Object.freeze({ ...value.statusCounts }),
    totalDurationMs: value.totalDurationMs,
    meanDurationMs,
    maxDurationMs: value.maxDurationMs,
    totalInputArtifactCount: value.totalInputArtifactCount,
    totalInputPayloadUtf16Units: value.totalInputPayloadUtf16Units,
    totalValidatedOutputArtifactCount: value.totalValidatedOutputArtifactCount,
    totalValidatedOutputPayloadUtf16Units: value.totalValidatedOutputPayloadUtf16Units
  });
}

function recordFor(value: unknown, label: string): Record<string, unknown> {
  if (!isPlainRecord(value)) return fail(label + " debe ser un objeto plano");
  return value;
}

/**
 * Construye un mapa estático de productores/consumidores registrados y agrega
 * exclusivamente métricas numéricas observadas en ejecuciones que aporta el caller.
 *
 * No ejecuta extractores, no lee texto de manuscritos y no persiste identificadores
 * de proyecto, documento, ejecución ni contenido de artefactos.
 */
export function buildNarrativeRuntimeAudit(
  input: { readonly runs?: readonly unknown[] } = {}
): NarrativeRuntimeAudit {
  const inputRecord = recordFor(input, "la entrada");
  let inputKeys: PropertyKey[];
  try {
    inputKeys = Reflect.ownKeys(inputRecord);
  } catch {
    return fail("no se pudieron inspeccionar las propiedades de entrada");
  }
  if (inputKeys.length > 1 || inputKeys.some(key => key !== "runs")) {
    return fail("la entrada solo admite runs");
  }

  const hasRuns = Object.hasOwn(inputRecord, "runs");
  const rawRunsValue = hasRuns ? readDataProperty(inputRecord, "runs", "input.runs") : undefined;
  const rawRuns = rawRunsValue === undefined
    ? []
    : readDenseArray(rawRunsValue, "runs", MAX_NARRATIVE_RUNTIME_AUDIT_RUNS);

  const moduleById = new Map(NARRATIVE_MODULE_REGISTRY.map(module => [module.id, module] as const));
  const builtInHandlers = new Set(getBuiltInNarrativeHandlerModuleIds());
  const metricsByModule = new Map<string, MutableMetrics>(
    NARRATIVE_MODULE_REGISTRY.map(module => [module.id, createMutableMetrics()] as const)
  );
  const flows = new Map<string, MutableArtifactFlow>();
  const externalConsumers = new Map<string, Set<string>>();

  const getFlow = (artifactId: string): MutableArtifactFlow => {
    let flow = flows.get(artifactId);
    if (!flow) {
      flow = { producerModuleIds: new Set<string>(), consumerModuleIds: new Set<string>() };
      flows.set(artifactId, flow);
    }
    return flow;
  };

  for (const module of NARRATIVE_MODULE_REGISTRY) {
    for (const artifactId of module.requiredArtifacts) {
      getFlow(artifactId).consumerModuleIds.add(module.id);
    }
    for (const artifactId of module.producedArtifacts) {
      getFlow(artifactId).producerModuleIds.add(module.id);
    }
    for (const dependencyId of module.externalDependencies) {
      const consumers = externalConsumers.get(dependencyId) ?? new Set<string>();
      consumers.add(module.id);
      externalConsumers.set(dependencyId, consumers);
    }
  }

  for (let runIndex = 0; runIndex < rawRuns.length; runIndex += 1) {
    const run = recordFor(rawRuns[runIndex], "runs[" + runIndex + "]");
    const runRegistryVersion = readDataProperty(run, "registryVersion", "runs[" + runIndex + "].registryVersion");
    if (runRegistryVersion !== NARRATIVE_MODULE_REGISTRY_VERSION) {
      return fail("runs[" + runIndex + "] pertenece a otra versión del registro");
    }
    const rawStages = readDataProperty(run, "stages", "runs[" + runIndex + "].stages");
    const stages = readDenseArray(
      rawStages,
      "runs[" + runIndex + "].stages",
      MAX_NARRATIVE_RUNTIME_AUDIT_STAGES_PER_RUN
    );
    const seenModules = new Set<string>();

    for (let stageIndex = 0; stageIndex < stages.length; stageIndex += 1) {
      const stageLabel = "runs[" + runIndex + "].stages[" + stageIndex + "]";
      const stage = recordFor(stages[stageIndex], stageLabel);
      const moduleId = readDataProperty(stage, "moduleId", stageLabel + ".moduleId");
      if (typeof moduleId !== "string" || !moduleById.has(moduleId)) {
        return fail(stageLabel + " referencia un moduleId desconocido");
      }
      if (seenModules.has(moduleId)) return fail(stageLabel + " duplica un módulo en la misma ejecución");
      seenModules.add(moduleId);

      const status = readDataProperty(stage, "status", stageLabel + ".status");
      if (typeof status !== "string" || !STAGE_STATUSES.includes(status as NarrativeStageExecutionStatus)) {
        return fail(stageLabel + ".status no es válido");
      }
      const durationMs = requireDuration(
        readDataProperty(stage, "durationMs", stageLabel + ".durationMs"),
        stageLabel + ".durationMs"
      );
      const inputArtifactCount = requireNonNegativeInteger(
        readDataProperty(stage, "inputArtifactCount", stageLabel + ".inputArtifactCount"),
        stageLabel + ".inputArtifactCount"
      );
      const inputPayloadUtf16Units = requireNonNegativeInteger(
        readDataProperty(stage, "inputPayloadUtf16Units", stageLabel + ".inputPayloadUtf16Units"),
        stageLabel + ".inputPayloadUtf16Units"
      );
      const outputArtifactCount = requireNonNegativeInteger(
        readDataProperty(stage, "validatedOutputArtifactCount", stageLabel + ".validatedOutputArtifactCount"),
        stageLabel + ".validatedOutputArtifactCount"
      );
      const outputPayloadUtf16Units = requireNonNegativeInteger(
        readDataProperty(stage, "validatedOutputPayloadUtf16Units", stageLabel + ".validatedOutputPayloadUtf16Units"),
        stageLabel + ".validatedOutputPayloadUtf16Units"
      );

      const aggregate = metricsByModule.get(moduleId);
      if (!aggregate) return fail("no existe el acumulador del módulo " + moduleId);
      aggregate.observationCount = addSafeInteger(aggregate.observationCount, 1, "observationCount");
      aggregate.statusCounts[status as NarrativeStageExecutionStatus] = addSafeInteger(
        aggregate.statusCounts[status as NarrativeStageExecutionStatus], 1, "statusCounts"
      );
      aggregate.totalDurationMs += durationMs;
      if (!Number.isFinite(aggregate.totalDurationMs)) return fail("totalDurationMs desborda");
      aggregate.maxDurationMs = Math.max(aggregate.maxDurationMs, durationMs);
      aggregate.totalInputArtifactCount = addSafeInteger(
        aggregate.totalInputArtifactCount, inputArtifactCount, "totalInputArtifactCount"
      );
      aggregate.totalInputPayloadUtf16Units = addSafeInteger(
        aggregate.totalInputPayloadUtf16Units, inputPayloadUtf16Units, "totalInputPayloadUtf16Units"
      );
      aggregate.totalValidatedOutputArtifactCount = addSafeInteger(
        aggregate.totalValidatedOutputArtifactCount, outputArtifactCount, "totalValidatedOutputArtifactCount"
      );
      aggregate.totalValidatedOutputPayloadUtf16Units = addSafeInteger(
        aggregate.totalValidatedOutputPayloadUtf16Units, outputPayloadUtf16Units,
        "totalValidatedOutputPayloadUtf16Units"
      );
    }
  }

  const sortedFlows = [...flows.entries()].sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0);
  const artifactFlows = sortedFlows.map(([artifactId, flow]) => {
    const producerModuleIds = [...flow.producerModuleIds].sort();
    const consumerModuleIds = [...flow.consumerModuleIds].sort();
    const providerMode = producerModuleIds.length === 0
      ? "caller-or-external-input" as const
      : producerModuleIds.length === 1
        ? "single-registered-producer" as const
        : "select-one-registered-producer" as const;
    return Object.freeze({
      artifactId,
      producerModuleIds: Object.freeze(producerModuleIds),
      consumerModuleIds: Object.freeze(consumerModuleIds),
      providerMode
    });
  });

  const modules = [...NARRATIVE_MODULE_REGISTRY]
    .sort((left, right) => left.id < right.id ? -1 : left.id > right.id ? 1 : 0)
    .map(module => {
      const artifactConsumersByOutput: Record<string, readonly string[]> = Object.create(null) as Record<
        string, readonly string[]
      >;
      for (const artifactId of module.producedArtifacts) {
        const flow = flows.get(artifactId);
        artifactConsumersByOutput[artifactId] = Object.freeze(
          [...(flow?.consumerModuleIds ?? [])].sort()
        );
      }

      const artifactProducersByInput: Record<string, readonly string[]> = Object.create(null) as Record<
        string, readonly string[]
      >;
      for (const artifactId of module.requiredArtifacts) {
        const flow = flows.get(artifactId);
        artifactProducersByInput[artifactId] = Object.freeze(
          [...(flow?.producerModuleIds ?? [])].sort()
        );
      }

      const result: NarrativeRuntimeModuleAudit = {
        moduleId: module.id,
        role: module.role,
        version: module.version,
        ...(module.operation === undefined ? {} : { operation: module.operation }),
        handlerMode: builtInHandlers.has(module.id) ? "first-party-built-in" : "caller-injected",
        requiredArtifacts: Object.freeze([...module.requiredArtifacts]),
        producedArtifacts: Object.freeze([...module.producedArtifacts]),
        artifactConsumersByOutput: Object.freeze(artifactConsumersByOutput),
        artifactProducersByInput: Object.freeze(artifactProducersByInput),
        implementationDependencies: Object.freeze([...module.implementationDependencies]),
        executionPrerequisites: Object.freeze([...module.executionPrerequisites]),
        externalDependencies: Object.freeze([...module.externalDependencies]),
        metrics: freezeMetrics(metricsByModule.get(module.id) ?? createMutableMetrics())
      };
      return Object.freeze(result);
    });

  const externalDependencies = [...externalConsumers.entries()]
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([dependencyId, consumers]) => Object.freeze({
      dependencyId,
      consumerModuleIds: Object.freeze([...consumers].sort())
    }));

  const callerOrExternalInputArtifactIds = artifactFlows
    .filter(flow => flow.providerMode === "caller-or-external-input")
    .map(flow => flow.artifactId);
  const artifactsWithAlternativeProducers = artifactFlows
    .filter(flow => flow.providerMode === "select-one-registered-producer")
    .map(flow => flow.artifactId);
  const artifactsWithoutRegisteredConsumers = artifactFlows
    .filter(flow => flow.consumerModuleIds.length === 0)
    .map(flow => flow.artifactId);

  return Object.freeze({
    auditVersion: NARRATIVE_RUNTIME_AUDIT_VERSION,
    contractVersion: NARRATIVE_RUNTIME_AUDIT_CONTRACT_VERSION,
    registryVersion: NARRATIVE_MODULE_REGISTRY_VERSION,
    sourceRunCount: rawRuns.length,
    registeredModuleCount: modules.length,
    firstPartyHandlerCount: modules.filter(module => module.handlerMode === "first-party-built-in").length,
    callerInjectedHandlerCount: modules.filter(module => module.handlerMode === "caller-injected").length,
    artifactCount: artifactFlows.length,
    callerOrExternalInputArtifactIds: Object.freeze(callerOrExternalInputArtifactIds),
    artifactsWithAlternativeProducers: Object.freeze(artifactsWithAlternativeProducers),
    artifactsWithoutRegisteredConsumers: Object.freeze(artifactsWithoutRegisteredConsumers),
    artifactFlows: Object.freeze(artifactFlows),
    externalDependencies: Object.freeze(externalDependencies),
    modules: Object.freeze(modules)
  });
}
