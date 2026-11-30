import {
  NARRATIVE_ARTIFACT_SCOPES,
  NARRATIVE_EXECUTION_PLANNER_VERSION,
  type NarrativeExecutionPlan,
  type NarrativeExecutionPlanStage
} from "./execution-planner.js";
import {
  NARRATIVE_EXECUTION_RUNNER_VERSION,
  type NarrativeExecutionRun,
  type NarrativeStageExecutionResult,
  type NarrativeStageExecutionStatus
} from "./execution-runner.js";
import { getBuiltInNarrativeHandlerModuleIds } from "./built-in-handlers.js";
import {
  getNarrativeModuleRegistry,
  NARRATIVE_MODULE_REGISTRY_VERSION,
  type NarrativeModuleDescriptor
} from "./extractor-registry.js";

export const NARRATIVE_RUNTIME_CONSUMER_AUDIT_VERSION = "0.1.0";
export const NARRATIVE_RUNTIME_CONSUMER_AUDIT_SCHEMA_VERSION = "1.0.0";

export type NarrativeRuntimeHandlerProvision =
  | "first-party"
  | "host-injected"
  | "caller-supplied";

export type NarrativeRuntimePlanModuleStatus =
  | "not-planned"
  | "not-requested"
  | "omitted"
  | "blocked"
  | "schedulable";

export type NarrativeRuntimeArtifactBindingStatus =
  | "not-planned"
  | "caller-input"
  | "producer-selected"
  | "ambiguous-producer"
  | "missing";

export type NarrativeRuntimeArtifactProducerResolution =
  | "caller-or-external"
  | "single-registered-producer"
  | "multiple-registered-producers";

export interface NarrativeRuntimeCostMeasurement {
  readonly handlerInvoked: boolean;
  readonly durationMs: number;
  readonly inputArtifactCount: number;
  readonly inputPayloadUtf16Units: number;
  readonly validatedOutputArtifactCount: number;
  readonly validatedOutputPayloadUtf16Units: number;
  readonly producedArtifactIds: readonly string[];
  readonly discardedArtifactIds: readonly string[];
}

export interface NarrativeRuntimeArtifactConsumerBinding {
  readonly consumerModuleId: string;
  readonly status: NarrativeRuntimeArtifactBindingStatus;
  readonly selectedProducerModuleId?: string;
  readonly ambiguousProducerModuleIds?: readonly string[];
}

export interface NarrativeRuntimeArtifactFlow {
  readonly artifactId: string;
  readonly scope: "project" | "documents";
  readonly producerModuleIds: readonly string[];
  readonly consumerModuleIds: readonly string[];
  readonly producerResolution: NarrativeRuntimeArtifactProducerResolution;
  readonly selectedProducerModuleIds: readonly string[];
  readonly ambiguousConsumerModuleIds: readonly string[];
  readonly missingConsumerModuleIds: readonly string[];
  readonly consumerBindings: readonly NarrativeRuntimeArtifactConsumerBinding[];
}

export interface NarrativeRuntimeModuleConsumer {
  readonly moduleId: string;
  readonly role: NarrativeModuleDescriptor["role"];
  readonly modulePath: string;
  readonly moduleVersion: string;
  readonly operation: string | null;
  readonly handlerProvision: NarrativeRuntimeHandlerProvision;
  readonly languageSupport: NarrativeModuleDescriptor["languageSupport"];
  readonly inputContracts: readonly string[];
  readonly implementationDependencies: readonly string[];
  readonly executionPrerequisites: readonly string[];
  readonly externalDependencies: readonly string[];
  readonly requiredArtifactIds: readonly string[];
  readonly producedArtifactIds: readonly string[];
  readonly planStatus: NarrativeRuntimePlanModuleStatus;
  readonly executionStatus?: NarrativeStageExecutionStatus;
  readonly consumedArtifacts: readonly NarrativeRuntimeArtifactConsumerBinding[];
  readonly runtime?: NarrativeRuntimeCostMeasurement;
  readonly testFile: string;
  readonly definedTestCases: number;
  readonly limitations: readonly string[];
}

export interface NarrativeRuntimeConsumerAuditSummary {
  readonly registeredModuleCount: number;
  readonly firstPartyHandlerModuleCount: number;
  readonly hostInjectedHandlerModuleCount: number;
  readonly callerSuppliedHandlerModuleCount: number;
  readonly requestedModuleCount: number;
  readonly plannedModuleCount: number;
  readonly omittedModuleCount: number;
  readonly blockedPlanModuleCount: number;
  readonly schedulablePlanModuleCount: number;
  readonly handlerInvokedModuleCount: number;
  readonly completedModuleCount: number;
  readonly partialModuleCount: number;
  readonly blockedRuntimeModuleCount: number;
  readonly unavailableModuleCount: number;
  readonly failedModuleCount: number;
  readonly cancelledModuleCount: number;
  readonly totalHandlerDurationMs: number;
  readonly totalInputArtifactCount: number;
  readonly totalInputPayloadUtf16Units: number;
  readonly totalValidatedOutputArtifactCount: number;
  readonly totalValidatedOutputPayloadUtf16Units: number;
}

export interface NarrativeRuntimeConsumerAudit {
  readonly schemaVersion: typeof NARRATIVE_RUNTIME_CONSUMER_AUDIT_SCHEMA_VERSION;
  readonly auditVersion: typeof NARRATIVE_RUNTIME_CONSUMER_AUDIT_VERSION;
  readonly registryVersion: typeof NARRATIVE_MODULE_REGISTRY_VERSION;
  readonly plannerVersion?: typeof NARRATIVE_EXECUTION_PLANNER_VERSION;
  readonly runnerVersion?: typeof NARRATIVE_EXECUTION_RUNNER_VERSION;
  readonly projectId?: string;
  readonly planId?: string;
  readonly executionId?: string;
  readonly runStatus?: NarrativeExecutionRun["status"];
  readonly modules: readonly NarrativeRuntimeModuleConsumer[];
  readonly artifacts: readonly NarrativeRuntimeArtifactFlow[];
  readonly summary: NarrativeRuntimeConsumerAuditSummary;
  readonly limitations: readonly string[];
}

const MODULES = getNarrativeModuleRegistry();
const MODULES_BY_ID = new Map(MODULES.map(module => [module.id, module] as const));
const FIRST_PARTY_HANDLER_IDS = new Set(getBuiltInNarrativeHandlerModuleIds());
const RUNTIME_STAGE_STATUSES = new Set<NarrativeStageExecutionStatus>([
  "completed",
  "partial",
  "blocked",
  "unavailable",
  "failed",
  "cancelled"
]);

function assertUniqueKnownModuleIds(
  values: readonly string[],
  label: string
): void {
  if (!Array.isArray(values) || values.length > MODULES.length) {
    throw new Error(label + " no es una lista válida de módulos.");
  }
  const seen = new Set<string>();
  for (const value of values) {
    if (typeof value !== "string" || !MODULES_BY_ID.has(value) || seen.has(value)) {
      throw new Error(label + " contiene un módulo desconocido o duplicado.");
    }
    seen.add(value);
  }
}

function validatePlan(plan: NarrativeExecutionPlan): ReadonlyMap<string, NarrativeExecutionPlanStage> {
  if (plan === null || typeof plan !== "object" ||
      plan.registryVersion !== NARRATIVE_MODULE_REGISTRY_VERSION ||
      plan.plannerVersion !== NARRATIVE_EXECUTION_PLANNER_VERSION ||
      plan.executionState !== "not-executed" ||
      typeof plan.planId !== "string" || plan.planId.length === 0 ||
      typeof plan.projectId !== "string" || plan.projectId.length === 0) {
    throw new Error("El plan no corresponde a las versiones y al esquema de auditoría admitidos.");
  }

  assertUniqueKnownModuleIds(plan.requestedModuleIds, "requestedModuleIds");
  assertUniqueKnownModuleIds(plan.includedModuleIds, "includedModuleIds");
  assertUniqueKnownModuleIds(plan.omittedModuleIds, "omittedModuleIds");

  const included = new Set(plan.includedModuleIds);
  const omitted = new Set(plan.omittedModuleIds);
  for (const moduleId of plan.requestedModuleIds) {
    if (!included.has(moduleId) && !omitted.has(moduleId)) {
      throw new Error("El módulo solicitado no está incluido ni declarado como omitido: " + moduleId + ".");
    }
  }
  for (const moduleId of included) {
    if (omitted.has(moduleId)) throw new Error("Un módulo no puede estar incluido y omitido: " + moduleId + ".");
  }

  if (!Array.isArray(plan.stages) || plan.stages.length !== plan.includedModuleIds.length) {
    throw new Error("Las etapas del plan no coinciden con los módulos incluidos.");
  }

  const stages = new Map<string, NarrativeExecutionPlanStage>();
  for (let index = 0; index < plan.stages.length; index += 1) {
    const stage = plan.stages[index]!;
    const moduleId = plan.includedModuleIds[index]!;
    const descriptor = MODULES_BY_ID.get(moduleId);
    if (!descriptor || stage.moduleId !== moduleId ||
        stage.stageId !== "narrative-stage:" + moduleId ||
        stage.modulePath !== descriptor.modulePath ||
        stage.moduleVersion !== descriptor.version ||
        stage.operation !== (descriptor.operation ?? null) ||
        (stage.status !== "schedulable" && stage.status !== "blocked") ||
        stages.has(moduleId)) {
      throw new Error("Los metadatos de etapa no coinciden con el registro para " + moduleId + ".");
    }
    stages.set(moduleId, stage);
  }
  return stages;
}

function validateRun(
  run: NarrativeExecutionRun,
  plan: NarrativeExecutionPlan,
  planStages: ReadonlyMap<string, NarrativeExecutionPlanStage>
): ReadonlyMap<string, NarrativeStageExecutionResult> {
  if (run === null || typeof run !== "object" ||
      run.runnerVersion !== NARRATIVE_EXECUTION_RUNNER_VERSION ||
      run.registryVersion !== NARRATIVE_MODULE_REGISTRY_VERSION ||
      run.planId !== plan.planId ||
      run.projectId !== plan.projectId ||
      run.executionState !== "finished" ||
      typeof run.executionId !== "string" || run.executionId.length === 0 ||
      !Array.isArray(run.stages) || run.stages.length !== plan.stages.length) {
    throw new Error("La ejecución no corresponde al plan, proyecto o versión de runner admitidos.");
  }

  const stages = new Map<string, NarrativeStageExecutionResult>();
  for (let index = 0; index < run.stages.length; index += 1) {
    const result = run.stages[index]!;
    const plannedStage = plan.stages[index]!;
    const nonNegativeInteger = (value: number): boolean =>
      Number.isSafeInteger(value) && value >= 0;
    if (!planStages.has(result.moduleId) ||
        result.moduleId !== plannedStage.moduleId ||
        result.stageId !== plannedStage.stageId ||
        !RUNTIME_STAGE_STATUSES.has(result.status) ||
        typeof result.handlerInvoked !== "boolean" ||
        typeof result.durationMs !== "number" ||
        !Number.isFinite(result.durationMs) || result.durationMs < 0 ||
        !nonNegativeInteger(result.inputArtifactCount) ||
        !nonNegativeInteger(result.inputPayloadUtf16Units) ||
        !nonNegativeInteger(result.validatedOutputArtifactCount) ||
        !nonNegativeInteger(result.validatedOutputPayloadUtf16Units) ||
        !Array.isArray(result.producedArtifactIds) ||
        !Array.isArray(result.discardedArtifactIds) ||
        stages.has(result.moduleId)) {
      throw new Error("La telemetría de ejecución es inválida o no coincide con el plan.");
    }
    if (!result.handlerInvoked &&
        (result.durationMs !== 0 ||
         result.inputArtifactCount !== 0 ||
         result.inputPayloadUtf16Units !== 0 ||
         result.validatedOutputArtifactCount !== 0 ||
         result.validatedOutputPayloadUtf16Units !== 0 ||
         result.producedArtifactIds.length !== 0)) {
      throw new Error("Una etapa sin invocación no puede declarar coste ni salidas de handler.");
    }
    stages.set(result.moduleId, result);
  }
  return stages;
}

function provisionFor(module: NarrativeModuleDescriptor): NarrativeRuntimeHandlerProvision {
  if (FIRST_PARTY_HANDLER_IDS.has(module.id)) return "first-party";
  if (module.externalDependencies.length > 0) return "host-injected";
  return "caller-supplied";
}

function planStatusFor(
  moduleId: string,
  plan: NarrativeExecutionPlan | undefined,
  stages: ReadonlyMap<string, NarrativeExecutionPlanStage>
): NarrativeRuntimePlanModuleStatus {
  if (!plan) return "not-planned";
  const stage = stages.get(moduleId);
  if (stage) return stage.status;
  if (plan.omittedModuleIds.includes(moduleId)) return "omitted";
  return "not-requested";
}

function bindingFor(
  artifactId: string,
  consumerModuleId: string,
  planStages: ReadonlyMap<string, NarrativeExecutionPlanStage>
): NarrativeRuntimeArtifactConsumerBinding {
  const stage = planStages.get(consumerModuleId);
  if (!stage) {
    return Object.freeze({ consumerModuleId, status: "not-planned" });
  }

  const selectedProducer = stage.artifactProviders[artifactId];
  if (typeof selectedProducer === "string") {
    return Object.freeze({
      consumerModuleId,
      status: "producer-selected",
      selectedProducerModuleId: selectedProducer
    });
  }

  const ambiguous = stage.ambiguousArtifactProviders[artifactId];
  if (Array.isArray(ambiguous)) {
    return Object.freeze({
      consumerModuleId,
      status: "ambiguous-producer",
      ambiguousProducerModuleIds: Object.freeze([...ambiguous])
    });
  }

  if (stage.missingArtifacts.includes(artifactId)) {
    return Object.freeze({ consumerModuleId, status: "missing" });
  }
  return Object.freeze({ consumerModuleId, status: "caller-input" });
}

function createArtifactFlows(
  planStages: ReadonlyMap<string, NarrativeExecutionPlanStage>
): readonly NarrativeRuntimeArtifactFlow[] {
  const producers = new Map<string, string[]>();
  const consumers = new Map<string, string[]>();

  for (const module of MODULES) {
    for (const artifactId of module.producedArtifacts) {
      const rows = producers.get(artifactId) ?? [];
      rows.push(module.id);
      producers.set(artifactId, rows);
    }
    for (const artifactId of module.requiredArtifacts) {
      const rows = consumers.get(artifactId) ?? [];
      rows.push(module.id);
      consumers.set(artifactId, rows);
    }
  }

  const artifactIds = [...new Set([...producers.keys(), ...consumers.keys()])].sort();
  return Object.freeze(artifactIds.map(artifactId => {
    const producerModuleIds = Object.freeze([...(producers.get(artifactId) ?? [])]);
    const consumerModuleIds = Object.freeze([...(consumers.get(artifactId) ?? [])]);
    const consumerBindings = Object.freeze(consumerModuleIds.map(consumerModuleId =>
      bindingFor(artifactId, consumerModuleId, planStages)
    ));
    const selectedProducerModuleIds = Object.freeze([...new Set(
      consumerBindings.flatMap(binding =>
        binding.selectedProducerModuleId ? [binding.selectedProducerModuleId] : []
      )
    )]);
    const ambiguousConsumerModuleIds = Object.freeze(consumerBindings
      .filter(binding => binding.status === "ambiguous-producer")
      .map(binding => binding.consumerModuleId));
    const missingConsumerModuleIds = Object.freeze(consumerBindings
      .filter(binding => binding.status === "missing")
      .map(binding => binding.consumerModuleId));
    const producerResolution: NarrativeRuntimeArtifactProducerResolution =
      producerModuleIds.length === 0
        ? "caller-or-external"
        : producerModuleIds.length === 1
          ? "single-registered-producer"
          : "multiple-registered-producers";
    const scope = NARRATIVE_ARTIFACT_SCOPES[artifactId];
    if (scope !== "project" && scope !== "documents") {
      throw new Error("No existe scope declarado para el artefacto " + artifactId + ".");
    }
    return Object.freeze({
      artifactId,
      scope,
      producerModuleIds,
      consumerModuleIds,
      producerResolution,
      selectedProducerModuleIds,
      ambiguousConsumerModuleIds,
      missingConsumerModuleIds,
      consumerBindings
    });
  }));
}

function freezeRuntimeMeasurement(
  result: NarrativeStageExecutionResult
): NarrativeRuntimeCostMeasurement {
  return Object.freeze({
    handlerInvoked: result.handlerInvoked,
    durationMs: result.durationMs,
    inputArtifactCount: result.inputArtifactCount,
    inputPayloadUtf16Units: result.inputPayloadUtf16Units,
    validatedOutputArtifactCount: result.validatedOutputArtifactCount,
    validatedOutputPayloadUtf16Units: result.validatedOutputPayloadUtf16Units,
    producedArtifactIds: Object.freeze([...result.producedArtifactIds]),
    discardedArtifactIds: Object.freeze([...result.discardedArtifactIds])
  });
}

/**
 * Builds a deterministic consumer/artifact map from the package registry.
 * Optional plan/run values add the actual DAG bindings and metrics measured by the runner.
 * This function does not execute modules, persist telemetry or infer semantic coverage.
 */
export function createNarrativeRuntimeConsumerAudit(input: {
  readonly plan?: NarrativeExecutionPlan;
  readonly run?: NarrativeExecutionRun;
} = {}): NarrativeRuntimeConsumerAudit {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("La entrada de auditoría debe ser un objeto de datos.");
  }
  if (input.run !== undefined && input.plan === undefined) {
    throw new Error("Para auditar una ejecución también debe proporcionarse su plan.");
  }

  const plan = input.plan;
  const planStages = plan ? validatePlan(plan) : new Map<string, NarrativeExecutionPlanStage>();
  const run = input.run;
  const runtimeStages = run && plan ? validateRun(run, plan, planStages) : new Map<string, NarrativeStageExecutionResult>();
  const artifacts = createArtifactFlows(planStages);

  const modules = Object.freeze(MODULES.map(module => {
    const planStatus = planStatusFor(module.id, plan, planStages);
    const runtimeStage = runtimeStages.get(module.id);
    const consumedArtifacts = Object.freeze(module.requiredArtifacts.map(artifactId =>
      bindingFor(artifactId, module.id, planStages)
    ));
    const base: NarrativeRuntimeModuleConsumer = {
      moduleId: module.id,
      role: module.role,
      modulePath: module.modulePath,
      moduleVersion: module.version,
      operation: module.operation ?? null,
      handlerProvision: provisionFor(module),
      languageSupport: module.languageSupport,
      inputContracts: module.inputContracts,
      implementationDependencies: module.implementationDependencies,
      executionPrerequisites: module.executionPrerequisites,
      externalDependencies: module.externalDependencies,
      requiredArtifactIds: module.requiredArtifacts,
      producedArtifactIds: module.producedArtifacts,
      planStatus,
      consumedArtifacts,
      testFile: module.testFile,
      definedTestCases: module.definedTestCases,
      limitations: module.limitations
    };
    if (!runtimeStage) return Object.freeze(base);
    return Object.freeze({
      ...base,
      executionStatus: runtimeStage.status,
      runtime: freezeRuntimeMeasurement(runtimeStage)
    });
  }));

  const runtimeResults = [...runtimeStages.values()];
  const countStatus = (status: NarrativeStageExecutionStatus): number =>
    runtimeResults.filter(result => result.status === status).length;
  const summary: NarrativeRuntimeConsumerAuditSummary = Object.freeze({
    registeredModuleCount: MODULES.length,
    firstPartyHandlerModuleCount: MODULES.filter(module => provisionFor(module) === "first-party").length,
    hostInjectedHandlerModuleCount: MODULES.filter(module => provisionFor(module) === "host-injected").length,
    callerSuppliedHandlerModuleCount: MODULES.filter(module => provisionFor(module) === "caller-supplied").length,
    requestedModuleCount: plan?.requestedModuleIds.length ?? 0,
    plannedModuleCount: plan?.includedModuleIds.length ?? 0,
    omittedModuleCount: plan?.omittedModuleIds.length ?? 0,
    blockedPlanModuleCount: plan?.stages.filter(stage => stage.status === "blocked").length ?? 0,
    schedulablePlanModuleCount: plan?.stages.filter(stage => stage.status === "schedulable").length ?? 0,
    handlerInvokedModuleCount: runtimeResults.filter(result => result.handlerInvoked).length,
    completedModuleCount: countStatus("completed"),
    partialModuleCount: countStatus("partial"),
    blockedRuntimeModuleCount: countStatus("blocked"),
    unavailableModuleCount: countStatus("unavailable"),
    failedModuleCount: countStatus("failed"),
    cancelledModuleCount: countStatus("cancelled"),
    totalHandlerDurationMs: runtimeResults.reduce((sum, result) =>
      sum + (result.handlerInvoked ? result.durationMs : 0), 0),
    totalInputArtifactCount: runtimeResults.reduce((sum, result) =>
      sum + result.inputArtifactCount, 0),
    totalInputPayloadUtf16Units: runtimeResults.reduce((sum, result) =>
      sum + result.inputPayloadUtf16Units, 0),
    totalValidatedOutputArtifactCount: runtimeResults.reduce((sum, result) =>
      sum + result.validatedOutputArtifactCount, 0),
    totalValidatedOutputPayloadUtf16Units: runtimeResults.reduce((sum, result) =>
      sum + result.validatedOutputPayloadUtf16Units, 0)
  });

  const limitations = Object.freeze([
    "La disponibilidad first-party se deriva del mapa de handlers incorporados; host-injected indica una dependencia externa declarada, no autenticación de su proveedor.",
    "durationMs mide el tiempo transcurrido esperando al handler con el reloj monotónico del caller; no separa CPU, E/S ni espera interna.",
    "Los tamaños de payload cuentan claves y cadenas JSON en unidades UTF-16; no equivalen a bytes, memoria residente, tokens ni coste de modelo.",
    "No se miden CPU, RAM, GPU, presión de memoria ni costes energéticos porque el runtime actual no proporciona esas métricas.",
    "Los datos de ejecución describen únicamente el run entregado; no se persisten, agregan entre sesiones ni extrapolan a otras revisiones.",
    "implementationDependencies son reutilización de código; no se convierten en aristas de ejecución. Las aristas reales proceden de artefactos y executionPrerequisites.",
    "La presencia de un artefacto o una cobertura de spans no demuestra exhaustividad semántica del extractor."
  ]);

  const report: NarrativeRuntimeConsumerAudit = {
    schemaVersion: NARRATIVE_RUNTIME_CONSUMER_AUDIT_SCHEMA_VERSION,
    auditVersion: NARRATIVE_RUNTIME_CONSUMER_AUDIT_VERSION,
    registryVersion: NARRATIVE_MODULE_REGISTRY_VERSION,
    ...(plan ? {
      plannerVersion: NARRATIVE_EXECUTION_PLANNER_VERSION,
      projectId: plan.projectId,
      planId: plan.planId
    } : {}),
    ...(run ? {
      runnerVersion: NARRATIVE_EXECUTION_RUNNER_VERSION,
      executionId: run.executionId,
      runStatus: run.status
    } : {}),
    modules,
    artifacts,
    summary,
    limitations
  };
  return Object.freeze(report);
}
