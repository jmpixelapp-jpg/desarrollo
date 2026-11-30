import type { NarrativeExecutionRun, NarrativeStageExecutionStatus } from "./execution-runner.js";
import { getNarrativeModuleRegistry, NARRATIVE_MODULE_REGISTRY_VERSION } from "./extractor-registry.js";
import { getBuiltInNarrativeHandlerModuleIds, getUnavailableBuiltInNarrativeHandlerModuleIds } from "./built-in-handlers.js";
import { NARRATIVE_KNOWLEDGE_BRIDGE_CONTRACT_VERSION } from "./literary-narrative-provider.js";
import { createNarrativeDomainExtractionAuditHandler } from "./domain-extraction-audit-adapter.js";
import { invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact } from "./dialogue-participant-assignments-adapter.js";

export const NARRATIVE_RUNTIME_CONSUMER_MAP_VERSION = "0.1.0" as const;
export const NARRATIVE_EXECUTION_COST_SUMMARY_VERSION = "0.1.0" as const;
export const MAX_NARRATIVE_COST_AUDIT_RUNS = 10_000;
export const MAX_NARRATIVE_COST_AUDIT_STAGES = 100_000;

export type NarrativeRuntimeRoute = "runner-only" | "provider-and-runner" | "host-injected" | "unwired";

export interface NarrativeRuntimeModuleConsumer {
  readonly moduleId: string;
  readonly role: "extractor" | "input-adapter";
  readonly modulePath: string;
  readonly version: string;
  readonly operation: string | null;
  readonly runtimeRoute: NarrativeRuntimeRoute;
  readonly hasBuiltInHandler: boolean;
  readonly providerOperations: readonly string[];
  readonly implementationDependencies: readonly string[];
  readonly executionPrerequisites: readonly string[];
  readonly requiredArtifacts: readonly string[];
  readonly providersOfRequiredArtifacts: readonly string[];
  readonly requiredArtifactsNotProducedByRegistry: readonly string[];
  readonly producedArtifacts: readonly string[];
  readonly consumedByModuleIds: readonly string[];
  readonly externalDependencies: readonly string[];
  readonly limitations: readonly string[];
}

export interface NarrativeProviderOperationRoute {
  readonly operation: string;
  readonly registryModuleId: string | null;
  readonly registeredInDag: boolean;
  readonly runnerAlsoAvailable: boolean;
  readonly producerFunction: string;
  readonly invocationPath: "provideNarrativeKnowledge";
  readonly note: string;
}

export interface NarrativeRuntimeStandalonePublicApi {
  readonly apiId: string;
  readonly modulePath: string;
  readonly kind: "candidate-producer" | "contract-validator";
  readonly exportedSymbols: readonly string[];
  readonly registeredInDag: false;
  readonly executionPath: "provider-and-direct-function" | "direct-function";
  readonly providerOperation: string | null;
  readonly inputContracts: readonly string[];
  readonly note: string;
}

export interface NarrativeRuntimeHostAdapter {
  readonly adapterId: string;
  readonly modulePath: string;
  readonly invocationFunction: string;
  readonly registeredInDag: false;
  readonly producedArtifactId: string;
  readonly consumedByModuleIds: readonly string[];
  readonly contractVersion: string;
  readonly note: string;
}

export interface NarrativeRuntimeConsumerMap {
  readonly mapVersion: typeof NARRATIVE_RUNTIME_CONSUMER_MAP_VERSION;
  readonly registryVersion: typeof NARRATIVE_MODULE_REGISTRY_VERSION;
  readonly providerContractVersion: typeof NARRATIVE_KNOWLEDGE_BRIDGE_CONTRACT_VERSION;
  readonly modules: readonly NarrativeRuntimeModuleConsumer[];
  readonly builtInHandlerModuleIds: readonly string[];
  readonly unavailableBuiltInHandlerModuleIds: readonly string[];
  readonly hostInjectedModuleIds: readonly string[];
  readonly unwiredModuleIds: readonly string[];
  readonly providerOperations: readonly NarrativeProviderOperationRoute[];
  readonly standalonePublicApisOutsideDag: readonly NarrativeRuntimeStandalonePublicApi[];
  readonly hostAdaptersOutsideDag: readonly NarrativeRuntimeHostAdapter[];
}

const PROVIDER_BINDINGS = Object.freeze([
  Object.freeze({
    operation: "narrative-entity-recurrence",
    registryModuleId: "entity-mentions",
    producerFunction: "discoverEntityMentions",
    note: "Wrapper del proveedor sobre un extractor registrado; también tiene handler DAG."
  }),
  Object.freeze({
    operation: "narrative-assertion-recurrence",
    registryModuleId: "assertion-recurrence",
    producerFunction: "discoverVerbatimAssertionRecurrence",
    note: "Wrapper del proveedor sobre un productor registrado; también tiene handler DAG."
  }),
  Object.freeze({
    operation: "narrative-object-event-mentions",
    registryModuleId: null,
    producerFunction: "discoverNarrativeObjectEventMentions",
    note: "Ruta directa del proveedor; produce candidatos pero aún no es una etapa DAG."
  }),
  Object.freeze({
    operation: "narrative-object-event-review",
    registryModuleId: null,
    producerFunction: "reviewNarrativeObjectEventMentions",
    note: "Recalcula candidatos sobre el snapshot exacto y aplica solo decisiones explícitas; permanece fuera del DAG."
  }),
  Object.freeze({
    operation: "narrative-action-relations",
    registryModuleId: null,
    producerFunction: "discoverNarrativeActionRelationCandidates",
    note: "Operación del proveedor que compone descubrimientos de objeto y sujeto; todavía no tiene módulo/handler DAG propio."
  })
] as const);

const STANDALONE_PUBLIC_APIS = Object.freeze([
  Object.freeze({
    apiId: "narrative-object-event-mentions",
    modulePath: "src/narrative-object-event-mentions.ts",
    kind: "candidate-producer" as const,
    exportedSymbols: Object.freeze(["discoverNarrativeObjectEventMentions"]),
    registeredInDag: false as const,
    executionPath: "provider-and-direct-function" as const,
    providerOperation: "narrative-object-event-mentions",
    inputContracts: Object.freeze([
      "DocumentSnapshot", "NarrativeObjectCatalogEntry[]", "NarrativeObjectActionLexiconEntry[]",
      "NarrativeObjectContextMarkerEntry[]", "explicit review decisions"
    ]),
    note: "Descubrimiento léxico por proveedor o función directa; solo produce candidatos revisables, nunca eventos confirmados."
  }),
  Object.freeze({
    apiId: "narrative-object-event-review",
    modulePath: "src/narrative-object-event-mentions.ts",
    kind: "candidate-producer" as const,
    exportedSymbols: Object.freeze(["reviewNarrativeObjectEventMentions"]),
    registeredInDag: false as const,
    executionPath: "provider-and-direct-function" as const,
    providerOperation: "narrative-object-event-review",
    inputContracts: Object.freeze([
      "DocumentSnapshot", "NarrativeObjectCatalogEntry[]", "NarrativeObjectActionLexiconEntry[]",
      "NarrativeObjectContextMarkerEntry[]", "NarrativeObjectEventReviewDecision[]"
    ]),
    note: "El proveedor vuelve a descubrir sobre el snapshot exacto y solo promociona decisiones explícitas; preserva truncamiento y revisión pendiente."
  }),
  Object.freeze({
    apiId: "narrative-action-relation-candidates",
    modulePath: "src/narrative-action-relation-candidates.ts",
    kind: "candidate-producer" as const,
    exportedSymbols: Object.freeze(["discoverNarrativeActionRelationCandidates"]),
    registeredInDag: false as const,
    executionPath: "provider-and-direct-function" as const,
    providerOperation: "narrative-action-relations",
    inputContracts: Object.freeze([
      "DocumentSnapshot", "NarrativeObjectEventMentionDiscovery", "SharedSubjectDiscoveryResult"
    ]),
    note: "API pública y operación del proveedor; combina evidencias de sujeto y acción-objeto, pero no tiene entrada de registro ni handler DAG propio."
  }),
  Object.freeze({
    apiId: "narrative-object-events",
    modulePath: "src/narrative-object-events.ts",
    kind: "contract-validator" as const,
    exportedSymbols: Object.freeze(["validateNarrativeObjectEventBatch"]),
    registeredInDag: false as const,
    executionPath: "direct-function" as const,
    providerOperation: null,
    inputContracts: Object.freeze(["NarrativeObjectEventBatchInput"]),
    note: "Valida el DTO de eventos confirmados; es una frontera de contrato, no un extractor."
  })
] as const);

function compareStable(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Vista inmutable del cableado real; separa rutas directas, host-injected y artefactos DAG. */
export function getNarrativeRuntimeConsumerMap(): NarrativeRuntimeConsumerMap {
  const registry = getNarrativeModuleRegistry();
  const builtInIds = getBuiltInNarrativeHandlerModuleIds();
  const builtInSet = new Set(builtInIds);
  const unavailableIds = getUnavailableBuiltInNarrativeHandlerModuleIds();
  const unavailableSet = new Set(unavailableIds);
  const registryIds = new Set(registry.map(module => module.id));
  const hostAuditFactoryAvailable = typeof createNarrativeDomainExtractionAuditHandler === "function";
  const dialogueAdapterAvailable =
    typeof invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact === "function";

  const providerOperations: NarrativeProviderOperationRoute[] = PROVIDER_BINDINGS.map(binding =>
    Object.freeze({
      operation: binding.operation,
      registryModuleId: binding.registryModuleId,
      registeredInDag: binding.registryModuleId !== null && registryIds.has(binding.registryModuleId),
      runnerAlsoAvailable: binding.registryModuleId !== null && builtInSet.has(binding.registryModuleId),
      producerFunction: binding.producerFunction,
      invocationPath: "provideNarrativeKnowledge" as const,
      note: binding.note
    })
  );

  const allProducedArtifacts = new Set(registry.flatMap(module => module.producedArtifacts));
  const modules: NarrativeRuntimeModuleConsumer[] = registry.map(module => {
    const hasBuiltInHandler = builtInSet.has(module.id);
    const hostInjected = unavailableSet.has(module.id) &&
      module.id === "domain-extraction-audit" && hostAuditFactoryAvailable;
    const runtimeRoute: NarrativeRuntimeRoute = hasBuiltInHandler
      ? providerOperations.some(route => route.registryModuleId === module.id)
        ? "provider-and-runner"
        : "runner-only"
      : hostInjected ? "host-injected" : "unwired";
    const providersOfRequiredArtifacts = registry
      .filter(other => other.id !== module.id &&
        other.producedArtifacts.some(artifact => module.requiredArtifacts.includes(artifact)))
      .map(other => other.id)
      .sort(compareStable);
    const consumedByModuleIds = registry
      .filter(other => other.id !== module.id &&
        other.requiredArtifacts.some(artifact => module.producedArtifacts.includes(artifact)))
      .map(other => other.id)
      .sort(compareStable);
    const providerOps = providerOperations
      .filter(route => route.registryModuleId === module.id)
      .map(route => route.operation);
    return Object.freeze({
      moduleId: module.id,
      role: module.role,
      modulePath: module.modulePath,
      version: module.version,
      operation: module.operation ?? null,
      runtimeRoute,
      hasBuiltInHandler,
      providerOperations: Object.freeze(providerOps),
      implementationDependencies: Object.freeze([...module.implementationDependencies]),
      executionPrerequisites: Object.freeze([...module.executionPrerequisites]),
      requiredArtifacts: Object.freeze([...module.requiredArtifacts]),
      providersOfRequiredArtifacts: Object.freeze(providersOfRequiredArtifacts),
      requiredArtifactsNotProducedByRegistry: Object.freeze(
        module.requiredArtifacts.filter(artifact => !allProducedArtifacts.has(artifact))
      ),
      producedArtifacts: Object.freeze([...module.producedArtifacts]),
      consumedByModuleIds: Object.freeze(consumedByModuleIds),
      externalDependencies: Object.freeze([...module.externalDependencies]),
      limitations: Object.freeze([...module.limitations])
    });
  });

  const hostAdaptersOutsideDag: NarrativeRuntimeHostAdapter[] = dialogueAdapterAvailable
    ? [Object.freeze({
        adapterId: "dialogue-participant-resolution",
        modulePath: "src/dialogue-participant-assignments-adapter.ts",
        invocationFunction: "invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact",
        registeredInDag: false as const,
        producedArtifactId: "narrative.dialogue-participant-assignments",
        consumedByModuleIds: Object.freeze(
          registry.filter(module =>
            module.requiredArtifacts.includes("narrative.dialogue-participant-assignments")
          ).map(module => module.id).sort(compareStable)
        ),
        contractVersion: "1.0.0",
        note: "El host inyecta el productor; el adaptador valida y proyecta el artefacto para el consumidor pronominal."
      })]
    : [];

  return Object.freeze({
    mapVersion: NARRATIVE_RUNTIME_CONSUMER_MAP_VERSION,
    registryVersion: NARRATIVE_MODULE_REGISTRY_VERSION,
    providerContractVersion: NARRATIVE_KNOWLEDGE_BRIDGE_CONTRACT_VERSION,
    modules: Object.freeze(modules),
    builtInHandlerModuleIds: Object.freeze([...builtInIds]),
    unavailableBuiltInHandlerModuleIds: Object.freeze([...unavailableIds]),
    hostInjectedModuleIds: Object.freeze(
      modules.filter(module => module.runtimeRoute === "host-injected").map(module => module.moduleId)
    ),
    unwiredModuleIds: Object.freeze(
      modules.filter(module => module.runtimeRoute === "unwired").map(module => module.moduleId)
    ),
    providerOperations: Object.freeze(providerOperations),
    standalonePublicApisOutsideDag: Object.freeze([...STANDALONE_PUBLIC_APIS]),
    hostAdaptersOutsideDag: Object.freeze(hostAdaptersOutsideDag)
  });
}

export interface NarrativeExecutionCostAggregate {
  readonly moduleId: string;
  readonly invocationCount: number;
  readonly totalDurationMs: number;
  readonly meanDurationMs: number;
  readonly maxDurationMs: number;
  readonly totalInputArtifactCount: number;
  readonly totalInputPayloadUtf16Units: number;
  readonly totalValidatedOutputArtifactCount: number;
  readonly totalValidatedOutputPayloadUtf16Units: number;
  readonly statusCounts: Readonly<Record<NarrativeStageExecutionStatus, number>>;
}

interface MutableCostAggregate {
  moduleId: string;
  invocationCount: number;
  totalDurationMs: number;
  maxDurationMs: number;
  totalInputArtifactCount: number;
  totalInputPayloadUtf16Units: number;
  totalValidatedOutputArtifactCount: number;
  totalValidatedOutputPayloadUtf16Units: number;
  statusCounts: Record<NarrativeStageExecutionStatus, number>;
}

const STAGE_STATUSES: readonly NarrativeStageExecutionStatus[] = Object.freeze([
  "completed", "partial", "blocked", "unavailable", "failed", "cancelled"
]);

function isStageStatus(value: unknown): value is NarrativeStageExecutionStatus {
  return typeof value === "string" && (STAGE_STATUSES as readonly string[]).includes(value);
}

function readNonNegativeSafeInteger(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(label + " debe ser un entero seguro no negativo.");
  }
  return value;
}

function addSafeInteger(current: number, increment: number, label: string): number {
  const result = current + increment;
  if (!Number.isSafeInteger(result)) throw new RangeError(label + " excede el máximo entero seguro.");
  return result;
}

/** Agrega únicamente medidas emitidas por el runner; no estima costes ausentes. */
export function summarizeNarrativeExecutionCosts(
  runs: readonly NarrativeExecutionRun[]
): readonly NarrativeExecutionCostAggregate[] {
  if (!Array.isArray(runs) || runs.length > 10_000) {
    throw new RangeError("La lista de ejecuciones excede el presupuesto de auditoría.");
  }
  const grouped = new Map<string, MutableCostAggregate>();
  let stageCount = 0;
  for (const run of runs as readonly unknown[]) {
    if (!run || typeof run !== "object" || Array.isArray(run)) {
      throw new TypeError("Cada ejecución debe ser un objeto con una lista de etapas.");
    }
    const stages = (run as { stages?: unknown }).stages;
    if (!Array.isArray(stages)) throw new TypeError("Cada ejecución debe incluir stages como array.");
    for (const rawStage of stages as readonly unknown[]) {
      stageCount += 1;
      if (stageCount > 100_000) throw new RangeError("Se alcanzó el máximo agregado de etapas para resumir costes.");
      if (!rawStage || typeof rawStage !== "object" || Array.isArray(rawStage)) {
        throw new TypeError("Cada etapa debe ser un objeto.");
      }
      const stage = rawStage as Record<string, unknown>;
      if (typeof stage.moduleId !== "string" || !stage.moduleId.trim() || stage.moduleId.length > 256) {
        throw new TypeError("La etapa contiene moduleId inválido.");
      }
      if (!isStageStatus(stage.status)) throw new TypeError("La etapa contiene un estado de ejecución inválido.");
      if (typeof stage.durationMs !== "number" || !Number.isFinite(stage.durationMs) || stage.durationMs < 0) {
        throw new TypeError("durationMs debe ser un número finito no negativo.");
      }
      const readCount = (value: unknown, label: string): number => {
        if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
          throw new TypeError(label + " debe ser un entero seguro no negativo.");
        }
        return value;
      };
      const inputArtifacts = readCount(stage.inputArtifactCount, "inputArtifactCount");
      const inputUnits = readCount(stage.inputPayloadUtf16Units, "inputPayloadUtf16Units");
      const outputArtifacts = readCount(stage.validatedOutputArtifactCount, "validatedOutputArtifactCount");
      const outputUnits = readCount(stage.validatedOutputPayloadUtf16Units, "validatedOutputPayloadUtf16Units");
      let aggregate = grouped.get(stage.moduleId);
      if (!aggregate) {
        aggregate = {
          moduleId: stage.moduleId, invocationCount: 0, totalDurationMs: 0, maxDurationMs: 0,
          totalInputArtifactCount: 0, totalInputPayloadUtf16Units: 0,
          totalValidatedOutputArtifactCount: 0, totalValidatedOutputPayloadUtf16Units: 0,
          statusCounts: { completed: 0, partial: 0, blocked: 0, unavailable: 0, failed: 0, cancelled: 0 }
        };
        grouped.set(stage.moduleId, aggregate);
      }
      const add = (current: number, increment: number, label: string): number => {
        const next = current + increment;
        if (!Number.isSafeInteger(next)) throw new RangeError(label + " excede el máximo entero seguro.");
        return next;
      };
      aggregate.invocationCount = add(aggregate.invocationCount, 1, "invocationCount");
      aggregate.totalDurationMs += stage.durationMs;
      if (!Number.isFinite(aggregate.totalDurationMs)) throw new RangeError("La duración total excede el rango numérico permitido.");
      aggregate.maxDurationMs = Math.max(aggregate.maxDurationMs, stage.durationMs);
      aggregate.totalInputArtifactCount = add(aggregate.totalInputArtifactCount, inputArtifacts, "totalInputArtifactCount");
      aggregate.totalInputPayloadUtf16Units = add(aggregate.totalInputPayloadUtf16Units, inputUnits, "totalInputPayloadUtf16Units");
      aggregate.totalValidatedOutputArtifactCount = add(aggregate.totalValidatedOutputArtifactCount, outputArtifacts, "totalValidatedOutputArtifactCount");
      aggregate.totalValidatedOutputPayloadUtf16Units = add(aggregate.totalValidatedOutputPayloadUtf16Units, outputUnits, "totalValidatedOutputPayloadUtf16Units");
      aggregate.statusCounts[stage.status] = add(aggregate.statusCounts[stage.status], 1, "statusCounts");
    }
  }
  return Object.freeze([...grouped.values()].sort((a,b)=>compareStable(a.moduleId,b.moduleId)).map(item=>Object.freeze({
    moduleId:item.moduleId,
    invocationCount:item.invocationCount,
    totalDurationMs:item.totalDurationMs,
    meanDurationMs:item.totalDurationMs/item.invocationCount,
    maxDurationMs:item.maxDurationMs,
    totalInputArtifactCount:item.totalInputArtifactCount,
    totalInputPayloadUtf16Units:item.totalInputPayloadUtf16Units,
    totalValidatedOutputArtifactCount:item.totalValidatedOutputArtifactCount,
    totalValidatedOutputPayloadUtf16Units:item.totalValidatedOutputPayloadUtf16Units,
    statusCounts:Object.freeze({...item.statusCounts})
  })));
}
