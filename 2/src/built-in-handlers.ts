import type {
  DocumentSnapshot,
  EngineFinding,
  EngineLanguage
} from "./contracts.js";
import { validateDocumentSnapshot } from "./evidence.js";
import {
  adaptCanonicalTextDocument,
  type CanonicalDocumentAdapterResult
} from "./canonical-document-adapter.js";
import {
  discoverEntityMentions,
  MAX_ENTITY_CATALOG_ITEMS,
  type EntityMentionValue,
  type NarrativeEntityCatalogEntry
} from "./entity-mentions.js";
import {
  discoverDescriptiveMentionCandidates,
  type DescriptiveMentionCandidateValue
} from "./descriptive-mentions.js";
import {
  discoverRelativeClauseCandidates,
  type RelativeClauseCandidate
} from "./relative-clause-candidates.js";
import {
  discoverSharedSubjectCandidates,
  type SharedSubjectCandidate
} from "./shared-subject-candidates.js";
import {
  discoverVerbalEllipsisCandidates,
  type VerbalEllipsisCandidate
} from "./verbal-ellipsis-candidates.js";
import {
  discoverImplicitSubjectCandidates,
  type ImplicitClauseRelationCandidate,
  type ImplicitGrammaticalSubjectCandidate
} from "./implicit-subject-candidates.js";
import type {
  NarrativeExecutionArtifactInput,
  NarrativeExecutionHandler,
  NarrativeExecutionHandlerContext,
  NarrativeExecutionHandlerResult
} from "./execution-runner.js";
import { getNarrativeModuleById } from "./extractor-registry.js";

export const NARRATIVE_BUILT_IN_HANDLER_SET_VERSION = "0.1.0";
export const MAX_NARRATIVE_HANDLER_DOCUMENTS = 1_000;

export interface CanonicalDocumentModelEntry {
  readonly documentId: string;
  readonly model: unknown;
  readonly language?: EngineLanguage;
  readonly title?: string;
}

export interface CanonicalDocumentModelSetPayload {
  readonly documents: readonly CanonicalDocumentModelEntry[];
}

export interface NarrativeDocumentSnapshotSetPayload {
  readonly documents: readonly DocumentSnapshot[];
}

export interface NarrativeEntityCatalogPayload {
  readonly entities: readonly NarrativeEntityCatalogEntry[];
}

export interface NarrativeFindingsByDocument<T> {
  readonly documents: readonly {
    readonly documentId: string;
    readonly findings: readonly EngineFinding<T>[];
  }[];
}

export interface NarrativeImplicitSubjectCandidatesPayload {
  readonly documents: readonly {
    readonly documentId: string;
    readonly findings: readonly EngineFinding<ImplicitGrammaticalSubjectCandidate>[];
  }[];
}

export interface NarrativeImplicitClauseRelationsPayload {
  readonly documents: readonly {
    readonly documentId: string;
    readonly findings: readonly EngineFinding<ImplicitClauseRelationCandidate>[];
  }[];
}

const BUILT_IN_MODULE_IDS: readonly string[] = Object.freeze([
  "canonical-document-adapter",
  "entity-mentions",
  "descriptive-mentions",
  "relative-clause-candidates",
  "shared-subject-candidates",
  "verbal-ellipsis-candidates",
  "implicit-subject-candidates"
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function readRecord(value: unknown, label: string): Record<string, unknown> {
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
    throw new Error(
      label + " tiene propiedades ausentes (" + missing.join(", ") +
      ") o no admitidas (" + extra.join(", ") + ")."
    );
  }
}

function requireString(value: unknown, label: string, maximum = 256): string {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > maximum) {
    throw new Error(label + " debe ser una cadena no vacía dentro del límite.");
  }
  return value;
}

function readArray(
  value: unknown,
  label: string,
  maximum: number,
  allowEmpty = true
): readonly unknown[] {
  if (!Array.isArray(value) || value.length > maximum || (!allowEmpty && value.length === 0)) {
    throw new Error(label + " debe ser una lista dentro de los límites permitidos.");
  }
  for (const key of Reflect.ownKeys(value)) {
    if (key === "length") continue;
    if (typeof key !== "string" || !/^(0|[1-9][0-9]*)$/u.test(key) ||
        Number(key) >= value.length) {
      throw new Error(label + " no admite propiedades adicionales.");
    }
  }
  const result: unknown[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new Error(label + " no admite huecos ni propiedades accesoras.");
    }
    result.push(descriptor.value as unknown);
  }
  return Object.freeze(result);
}

function requireBudget(context: NarrativeExecutionHandlerContext, key: string): number {
  const value = context.stage.effectiveBudgets[key];
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) {
    throw new Error("El presupuesto de etapa " + key + " no es válido.");
  }
  return value;
}

function requireInputArtifact(
  context: NarrativeExecutionHandlerContext,
  artifactId: string
): unknown {
  const artifact = context.inputArtifacts[artifactId];
  if (!artifact) throw new Error("Falta el artefacto de entrada " + artifactId + ".");
  if (artifact.projectId !== context.projectId || artifact.artifactId !== artifactId) {
    throw new Error("La identidad del artefacto de entrada no coincide con el contexto.");
  }
  return artifact.payload;
}

function readDocumentSnapshots(
  context: NarrativeExecutionHandlerContext
): readonly DocumentSnapshot[] {
  const record = readRecord(
    requireInputArtifact(context, "narrative.document-snapshot-set"),
    "narrative.document-snapshot-set payload"
  );
  assertKeys(record, ["documents"], [], "narrative.document-snapshot-set payload");
  const rawDocuments = readArray(
    record.documents,
    "snapshot documents",
    MAX_NARRATIVE_HANDLER_DOCUMENTS,
    false
  );
  if (rawDocuments.length !== context.documentIds.length) {
    throw new Error("El snapshot set no contiene exactamente los documentos del contexto.");
  }

  const documents: DocumentSnapshot[] = [];
  const seen = new Set<string>();
  for (const rawDocument of rawDocuments) {
    validateDocumentSnapshot(rawDocument);
    const snapshot = rawDocument as DocumentSnapshot;
    if (snapshot.projectId !== context.projectId) {
      throw new Error("Un snapshot pertenece a otro proyecto.");
    }
    if (seen.has(snapshot.documentId)) throw new Error("El snapshot set contiene documentos duplicados.");
    seen.add(snapshot.documentId);
    if (!context.documentIds.includes(snapshot.documentId) ||
        context.documentRevisions[snapshot.documentId] !== snapshot.revision) {
      throw new Error("El snapshot no coincide con los documentos/revisiones solicitados.");
    }
    documents.push(snapshot);
  }

  const ordered = [...documents].sort((left, right) =>
    context.documentIds.indexOf(left.documentId) - context.documentIds.indexOf(right.documentId)
  );
  if (ordered.some((snapshot, index) => snapshot.documentId !== context.documentIds[index])) {
    throw new Error("El snapshot set no cubre todos los documentos solicitados.");
  }
  return Object.freeze(ordered);
}

function readEntityCatalog(
  context: NarrativeExecutionHandlerContext
): readonly NarrativeEntityCatalogEntry[] {
  const record = readRecord(
    requireInputArtifact(context, "narrative.entity-catalog"),
    "narrative.entity-catalog payload"
  );
  assertKeys(record, ["entities"], [], "narrative.entity-catalog payload");
  const rawEntities = readArray(record.entities, "entity catalog", MAX_ENTITY_CATALOG_ITEMS);
  const entities: NarrativeEntityCatalogEntry[] = [];
  const seen = new Set<string>();
  for (const rawEntity of rawEntities) {
    const entity = readRecord(rawEntity, "entity catalog entry");
    assertKeys(entity, ["projectId", "id", "kind", "canonicalName"], ["aliases"], "entity catalog entry");
    const projectId = requireString(entity.projectId, "entity.projectId");
    const id = requireString(entity.id, "entity.id");
    const kind = requireString(entity.kind, "entity.kind", 80);
    const canonicalName = requireString(entity.canonicalName, "entity.canonicalName", 160);
    if (projectId !== context.projectId) throw new Error("El catálogo contiene una entidad de otro proyecto.");
    if (seen.has(id)) throw new Error("El catálogo contiene IDs de entidad duplicados: " + id + ".");
    seen.add(id);

    let aliases: readonly string[] | undefined;
    if (entity.aliases !== undefined) {
      const rawAliases = readArray(entity.aliases, "entity.aliases", 100);
      const values = rawAliases.map((alias, index) =>
        requireString(alias, "entity.aliases[" + index + "]", 160)
      );
      if (new Set(values).size !== values.length) {
        throw new Error("La entidad " + id + " contiene alias duplicados.");
      }
      aliases = Object.freeze(values);
    }
    entities.push(Object.freeze({
      projectId,
      id,
      kind,
      canonicalName,
      ...(aliases === undefined ? {} : { aliases })
    }));
  }
  return Object.freeze(entities);
}

function makeArtifact(
  context: NarrativeExecutionHandlerContext,
  artifactId: string,
  payload: unknown,
  projectScoped = false
): NarrativeExecutionArtifactInput {
  return Object.freeze({
    artifactId,
    projectId: context.projectId,
    documentRevisions: projectScoped ? Object.freeze({}) : context.documentRevisions,
    payload
  });
}

interface DiagnosticResult {
  readonly status: "complete" | "partial";
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

function aggregateDiagnostics(results: readonly DiagnosticResult[]): DiagnosticResult {
  const warnings = results.flatMap(result => result.warnings);
  const omissions = results.flatMap(result => result.omissions);
  const partial = results.some(result => result.status === "partial");
  return {
    status: partial ? "partial" : "complete",
    warnings: partial && warnings.length === 0
      ? Object.freeze(["Al menos un documento devolvió un resultado parcial."])
      : Object.freeze(warnings),
    omissions: partial && omissions.length === 0
      ? Object.freeze(["No se propagó ningún artefacto porque el lote documental quedó incompleto."])
      : Object.freeze(omissions)
  };
}

function findingsPayload<T>(
  results: readonly {
    readonly documentId: string;
    readonly findings: readonly EngineFinding<T>[];
  }[]
): NarrativeFindingsByDocument<T> {
  return Object.freeze({
    documents: Object.freeze(results.map(result => Object.freeze({
      documentId: result.documentId,
      findings: Object.freeze([...result.findings])
    })))
  });
}

function createCanonicalDocumentHandler(): NarrativeExecutionHandler {
  return context => {
    const payload = readRecord(
      requireInputArtifact(context, "canonical.text-document-model"),
      "canonical.text-document-model payload"
    );
    assertKeys(payload, ["documents"], [], "canonical.text-document-model payload");
    const rawEntries = readArray(
      payload.documents,
      "canonical document model entries",
      MAX_NARRATIVE_HANDLER_DOCUMENTS,
      false
    );
    if (rawEntries.length !== context.documentIds.length) {
      throw new Error("El artefacto canónico no contiene exactamente los documentos solicitados.");
    }

    const byDocument = new Map<string, CanonicalDocumentModelEntry>();
    for (const rawEntry of rawEntries) {
      const entry = readRecord(rawEntry, "canonical document model entry");
      assertKeys(entry, ["documentId", "model"], ["language", "title"], "canonical document model entry");
      const documentId = requireString(entry.documentId, "canonical model documentId");
      if (!context.documentIds.includes(documentId) || byDocument.has(documentId)) {
        throw new Error("El artefacto canónico contiene un documentId no solicitado o duplicado.");
      }
      if (entry.language !== undefined &&
          entry.language !== "es" && entry.language !== "pt" &&
          entry.language !== "en" && entry.language !== "und") {
        throw new Error("El idioma declarado para " + documentId + " no está soportado.");
      }
      if (entry.title !== undefined &&
          (typeof entry.title !== "string" || !entry.title.trim() || entry.title.length > 500)) {
        throw new Error("El título declarado para " + documentId + " no es válido.");
      }

      const model = readRecord(entry.model, "canonical document model");
      const identity = readRecord(model.identity, "canonical document identity");
      if (identity.projectId !== context.projectId ||
          identity.documentId !== documentId ||
          identity.revision !== context.documentRevisions[documentId]) {
        throw new Error("La identidad/revisión del modelo canónico no coincide con el plan: " + documentId + ".");
      }
      byDocument.set(documentId, Object.freeze({
        documentId,
        model: entry.model,
        ...(entry.language === undefined ? {} : { language: entry.language as EngineLanguage }),
        ...(entry.title === undefined ? {} : { title: entry.title as string })
      }));
    }

    const adapted: CanonicalDocumentAdapterResult[] = [];
    const warnings: string[] = [];
    const omissions: string[] = [];
    for (const documentId of context.documentIds) {
      const entry = byDocument.get(documentId);
      if (!entry) {
        omissions.push("No se recibió modelo canónico para " + documentId + ".");
        continue;
      }
      const result = adaptCanonicalTextDocument({
        model: entry.model,
        ...(entry.language === undefined ? {} : { language: entry.language }),
        ...(entry.title === undefined ? {} : { title: entry.title }),
        maxNodes: requireBudget(context, "nodes")
      });
      if (result.status === "rejected") {
        warnings.push(documentId + ": el adaptador canónico rechazó el documento (" + result.error.code + ").");
        omissions.push(documentId + ": " + result.error.message);
        continue;
      }
      if (result.snapshot.projectId !== context.projectId ||
          result.snapshot.documentId !== documentId ||
          result.snapshot.revision !== context.documentRevisions[documentId]) {
        warnings.push(documentId + ": el resultado adaptado no coincide con la identidad/revisión solicitada.");
        omissions.push("Se descartó el resultado de adaptación de " + documentId + ".");
        continue;
      }
      warnings.push(...result.warnings.map(warning => documentId + ": " + warning));
      omissions.push(...result.omissions.map(omission => documentId + ": " + omission));
      if (result.status === "partial") {
        warnings.push(documentId + ": el adaptador canónico informó resultado parcial.");
        continue;
      }
      adapted.push(result);
    }

    if (adapted.length !== context.documentIds.length || warnings.length > 0 || omissions.length > 0) {
      return {
        status: "partial",
        artifacts: [],
        warnings: warnings.length > 0 ? warnings : ["No todos los documentos canónicos se adaptaron completamente."],
        omissions: omissions.length > 0 ? omissions : ["No se propagó el lote documental incompleto."]
      };
    }

    const snapshotPayload: NarrativeDocumentSnapshotSetPayload = Object.freeze({
      documents: Object.freeze(adapted.map(result => result.snapshot))
    });
    const structurePayload = Object.freeze({
      documents: Object.freeze(adapted.map(result => Object.freeze({
        documentId: result.snapshot.documentId,
        revision: result.snapshot.revision,
        rootId: result.structure.rootId,
        nodes: result.structure.nodes,
        readingOrder: result.structure.readingOrder,
        source: result.source,
        integrity: result.integrity,
        issues: result.issues,
        omittedIssues: result.omittedIssues,
        provenance: result.provenance
      })))
    });
    return {
      status: "complete",
      artifacts: [
        makeArtifact(context, "narrative.document-snapshot-set", snapshotPayload),
        makeArtifact(context, "narrative.canonical-document-structure", structurePayload)
      ],
      warnings: [],
      omissions: []
    };
  };
}

function createEntityMentionsHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const entities = readEntityCatalog(context);
    const output: Array<{ documentId: string; findings: readonly EngineFinding<EntityMentionValue>[] }> = [];
    const diagnostics: DiagnosticResult[] = [];
    for (const snapshot of documents) {
      const result = discoverEntityMentions({
        snapshot,
        entities,
        maxMentions: requireBudget(context, "mentions")
      });
      output.push({ documentId: snapshot.documentId, findings: result.findings });
      diagnostics.push(result);
    }
    const summary = aggregateDiagnostics(diagnostics);
    if (summary.status === "partial") {
      return { status: "partial", artifacts: [], warnings: summary.warnings, omissions: summary.omissions };
    }
    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.entity-mention-candidates", findingsPayload(output))],
      warnings: summary.warnings,
      omissions: summary.omissions
    };
  };
}

function createDescriptiveMentionsHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const entities = readEntityCatalog(context);
    const output: Array<{ documentId: string; findings: readonly EngineFinding<DescriptiveMentionCandidateValue>[] }> = [];
    const diagnostics: DiagnosticResult[] = [];
    for (const snapshot of documents) {
      const result = discoverDescriptiveMentionCandidates({
        snapshot,
        entities,
        maxCandidates: requireBudget(context, "candidates")
      });
      output.push({ documentId: snapshot.documentId, findings: result.findings });
      diagnostics.push(result);
    }
    const summary = aggregateDiagnostics(diagnostics);
    if (summary.status === "partial") {
      return { status: "partial", artifacts: [], warnings: summary.warnings, omissions: summary.omissions };
    }
    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.descriptive-mention-candidates", findingsPayload(output))],
      warnings: summary.warnings,
      omissions: summary.omissions
    };
  };
}

function createRelativeClauseHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const entities = readEntityCatalog(context);
    const output: Array<{ documentId: string; findings: readonly EngineFinding<RelativeClauseCandidate>[] }> = [];
    const diagnostics: DiagnosticResult[] = [];
    for (const snapshot of documents) {
      const result = discoverRelativeClauseCandidates({
        snapshot,
        entities,
        maxCandidates: requireBudget(context, "candidates"),
        maxClauseLength: requireBudget(context, "clauseLengthUtf16"),
        maxAnchorMentions: requireBudget(context, "anchorMentions")
      });
      output.push({ documentId: snapshot.documentId, findings: result.findings });
      diagnostics.push(result);
    }
    const summary = aggregateDiagnostics(diagnostics);
    if (summary.status === "partial") {
      return { status: "partial", artifacts: [], warnings: summary.warnings, omissions: summary.omissions };
    }
    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.relative-clause-candidates", findingsPayload(output))],
      warnings: summary.warnings,
      omissions: summary.omissions
    };
  };
}

function createSharedSubjectHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const entities = readEntityCatalog(context);
    const output: Array<{ documentId: string; findings: readonly EngineFinding<SharedSubjectCandidate>[] }> = [];
    const diagnostics: DiagnosticResult[] = [];
    for (const snapshot of documents) {
      const result = discoverSharedSubjectCandidates({
        snapshot,
        entities,
        maxCandidates: requireBudget(context, "candidates"),
        maxSentenceLength: requireBudget(context, "sentenceLengthUtf16"),
        maxAnchorMentions: requireBudget(context, "anchorMentions")
      });
      output.push({ documentId: snapshot.documentId, findings: result.findings });
      diagnostics.push(result);
    }
    const summary = aggregateDiagnostics(diagnostics);
    if (summary.status === "partial") {
      return { status: "partial", artifacts: [], warnings: summary.warnings, omissions: summary.omissions };
    }
    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.shared-subject-candidates", findingsPayload(output))],
      warnings: summary.warnings,
      omissions: summary.omissions
    };
  };
}

function createVerbalEllipsisHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const entities = readEntityCatalog(context);
    const output: Array<{ documentId: string; findings: readonly EngineFinding<VerbalEllipsisCandidate>[] }> = [];
    const diagnostics: DiagnosticResult[] = [];
    for (const snapshot of documents) {
      const result = discoverVerbalEllipsisCandidates({
        snapshot,
        entities,
        maxCandidates: requireBudget(context, "candidates"),
        maxSentenceLength: requireBudget(context, "sentenceLengthUtf16"),
        maxAnchorMentions: requireBudget(context, "anchorMentions")
      });
      output.push({ documentId: snapshot.documentId, findings: result.findings });
      diagnostics.push(result);
    }
    const summary = aggregateDiagnostics(diagnostics);
    if (summary.status === "partial") {
      return { status: "partial", artifacts: [], warnings: summary.warnings, omissions: summary.omissions };
    }
    return {
      status: "complete",
      artifacts: [makeArtifact(context, "narrative.verbal-ellipsis-candidates", findingsPayload(output))],
      warnings: summary.warnings,
      omissions: summary.omissions
    };
  };
}

function createImplicitSubjectHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readDocumentSnapshots(context);
    const subjects: Array<{
      documentId: string;
      findings: readonly EngineFinding<ImplicitGrammaticalSubjectCandidate>[];
    }> = [];
    const relations: Array<{
      documentId: string;
      findings: readonly EngineFinding<ImplicitClauseRelationCandidate>[];
    }> = [];
    const diagnostics: DiagnosticResult[] = [];
    for (const snapshot of documents) {
      const result = discoverImplicitSubjectCandidates({
        snapshot,
        maxCandidates: requireBudget(context, "candidates"),
        maxSentenceLength: requireBudget(context, "sentenceLengthUtf16")
      });
      subjects.push({ documentId: snapshot.documentId, findings: result.findings });
      relations.push({ documentId: snapshot.documentId, findings: result.clauseRelations });
      diagnostics.push(result);
    }
    const summary = aggregateDiagnostics(diagnostics);
    if (summary.status === "partial") {
      return { status: "partial", artifacts: [], warnings: summary.warnings, omissions: summary.omissions };
    }
    return {
      status: "complete",
      artifacts: [
        makeArtifact(context, "narrative.implicit-subject-candidates", findingsPayload(subjects)),
        makeArtifact(context, "narrative.implicit-subject-clause-relations", findingsPayload(relations))
      ],
      warnings: summary.warnings,
      omissions: summary.omissions
    };
  };
}

const BUILT_IN_HANDLERS: Readonly<Record<string, NarrativeExecutionHandler>> = Object.freeze({
  "canonical-document-adapter": createCanonicalDocumentHandler(),
  "entity-mentions": createEntityMentionsHandler(),
  "descriptive-mentions": createDescriptiveMentionsHandler(),
  "relative-clause-candidates": createRelativeClauseHandler(),
  "shared-subject-candidates": createSharedSubjectHandler(),
  "verbal-ellipsis-candidates": createVerbalEllipsisHandler(),
  "implicit-subject-candidates": createImplicitSubjectHandler()
});

for (const moduleId of BUILT_IN_MODULE_IDS) {
  if (!getNarrativeModuleById(moduleId) || typeof BUILT_IN_HANDLERS[moduleId] !== "function") {
    throw new Error("Falta un handler incorporado para el módulo registrado " + moduleId + ".");
  }
}

export function getBuiltInNarrativeHandlerModuleIds(): readonly string[] {
  return BUILT_IN_MODULE_IDS;
}

export function getBuiltInNarrativeHandlers(
  requestedModuleIds?: readonly string[]
): Readonly<Record<string, NarrativeExecutionHandler>> {
  const requested = requestedModuleIds === undefined
    ? BUILT_IN_MODULE_IDS
    : readArray(requestedModuleIds, "requestedModuleIds", 50).map((value, index) =>
        requireString(value, "requestedModuleIds[" + index + "]")
      );
  const seen = new Set<string>();
  const handlers: Record<string, NarrativeExecutionHandler> = Object.create(null) as Record<
    string,
    NarrativeExecutionHandler
  >;
  for (const moduleId of requested) {
    if (seen.has(moduleId)) throw new Error("requestedModuleIds contiene módulos duplicados.");
    seen.add(moduleId);
    if (!getNarrativeModuleById(moduleId)) throw new Error("Módulo no registrado: " + moduleId + ".");
    const handler = BUILT_IN_HANDLERS[moduleId];
    if (!handler) throw new Error("No existe handler incorporado para " + moduleId + ".");
    handlers[moduleId] = handler;
  }
  return Object.freeze(handlers);
}

export function getUnavailableBuiltInNarrativeHandlerModuleIds(): readonly string[] {
  const available = new Set(BUILT_IN_MODULE_IDS);
  return Object.freeze(
    ["reviewed-descriptive-references", "pronoun-antecedents",
      "canonical-book-adapter", "canonical-epub-import-adapter"]
      .filter(id => !available.has(id))
  );
}

export function createBuiltInNarrativeHandlerResult(
  artifacts: readonly NarrativeExecutionArtifactInput[]
): NarrativeExecutionHandlerResult {
  return Object.freeze({
    status: "complete",
    artifacts: Object.freeze([...artifacts]),
    warnings: Object.freeze([]),
    omissions: Object.freeze([])
  });
}
