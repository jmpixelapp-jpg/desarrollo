import type { DocumentSnapshot } from "./contracts.js";
import type { NarrativeExecutionArtifactInput } from "./execution-runner.js";
import { validateDocumentSnapshot } from "./evidence.js";
import type { ExplicitPronounReference } from "./pronoun-antecedents.js";
import { MAX_PRONOUN_REFERENCES } from "./pronoun-antecedents.js";

export const NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_ADAPTER_VERSION = "0.2.2" as const;
export const NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_CONTRACT_VERSION = "1.0.0" as const;
export const NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_ARTIFACT_ID = "narrative.dialogue-participant-assignments" as const;
export const MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_DOCUMENTS = 1_000;
export const MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENTS_PER_DOCUMENT = 5_000;
export const MAX_NARRATIVE_DIALOGUE_PARTICIPANT_TOTAL_ASSIGNMENTS = 50_000;
export const MAX_NARRATIVE_DIALOGUE_PARTICIPANT_TOTAL_REFERENCES = 50_000;
export const MAX_NARRATIVE_DIALOGUE_PARTICIPANT_CANDIDATES_PER_ASSIGNMENT = 10_000;
export const MAX_NARRATIVE_DIALOGUE_PARTICIPANT_INTERVENTIONS = 5_000;
export const MAX_NARRATIVE_DIALOGUE_PARTICIPANT_SEGMENTS = 5_000;
export const MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ENTITIES = 10_000;
/** El productor anfitrión limita cada ventana a dos millones de unidades UTF-16. */
export const MAX_NARRATIVE_DIALOGUE_PARTICIPANT_PRODUCER_TEXT_UNITS = 2_000_000;

export interface NarrativeDialogueParticipantAssignmentEntry {
  readonly id: string;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly participantSource: "direct-dialogue" | "narrator-reported" | "unresolved";
  readonly reviewStatus: "candidate";
  readonly unresolvedPronounReferences: readonly ExplicitPronounReference[];
}

export interface NarrativeDialogueParticipantAssignmentsPayload {
  readonly producer: "narrative-dialogue-participant-resolution";
  readonly contractVersion: typeof NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_CONTRACT_VERSION;
  readonly documents: readonly {
    readonly documentId: string;
    readonly revision: number;
    readonly status: "complete" | "limit-reached";
    readonly processedInterventions: number;
    readonly assignments: readonly NarrativeDialogueParticipantAssignmentEntry[];
  }[];
}

export interface NarrativeDialogueParticipantResolutionDocumentInput {
  readonly snapshot: DocumentSnapshot;
  /** Resultado serializado directamente desde resolveNarrativeDialogueParticipants. */
  readonly result: unknown;
}

export interface NarrativeDialogueParticipantAssignmentsAdapterInput {
  /** Una entrada por snapshot; el orden se conserva y los documentId no se pueden repetir. */
  readonly documents: readonly NarrativeDialogueParticipantResolutionDocumentInput[];
}

type UnknownRecord = Record<string, unknown>;

const ASSIGNMENT_SOURCES = new Set([
  "direct-dialogue",
  "narrator-reported",
  "unresolved"
]);
const PARTICIPANT_ROLES = new Set(["speaker", "addressee"]);

function isPlainRecord(value: unknown): value is UnknownRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function readRecord(value: unknown, label: string): UnknownRecord {
  if (!isPlainRecord(value)) throw new TypeError(label + " debe ser un objeto plano.");
  const record: UnknownRecord = Object.create(null) as UnknownRecord;
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string") throw new TypeError(label + " no admite claves Symbol.");
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new TypeError(label + " no admite getters, setters ni propiedades no enumerables.");
    }
    record[key] = descriptor.value as unknown;
  }
  return record;
}

function assertKeys(
  record: Readonly<UnknownRecord>,
  required: readonly string[],
  optional: readonly string[],
  label: string
): void {
  const allowed = new Set([...required, ...optional]);
  const missing = required.filter(key => !Object.prototype.hasOwnProperty.call(record, key));
  const extra = Object.keys(record).filter(key => !allowed.has(key));
  if (missing.length > 0 || extra.length > 0) {
    throw new TypeError(
      label + " tiene campos ausentes (" + missing.join(", ") +
      ") o no admitidos (" + extra.join(", ") + ")."
    );
  }
}

function requireString(value: unknown, label: string, maximum = 256): string {
  if (typeof value !== "string" || value.trim().length === 0 || value !== value.trim() || value.length > maximum) {
    throw new TypeError(label + " debe ser una cadena no vacía dentro del límite.");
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
    throw new RangeError(label + " debe ser una lista dentro de los límites permitidos.");
  }
  for (const key of Reflect.ownKeys(value)) {
    if (key === "length") continue;
    if (typeof key !== "string" || !/^(0|[1-9][0-9]*)$/u.test(key) || Number(key) >= value.length) {
      throw new TypeError(label + " no admite propiedades adicionales.");
    }
  }
  const values: unknown[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new TypeError(label + " no admite huecos ni propiedades accesoras.");
    }
    values.push(descriptor.value as unknown);
  }
  return Object.freeze(values);
}

function validateEvidence(
  raw: unknown,
  snapshot: DocumentSnapshot,
  label: string
): Readonly<{
  documentId: string;
  revision: number;
  start: number;
  end: number;
  excerpt: string;
}> {
  const evidence = readRecord(raw, label);
  assertKeys(
    evidence,
    ["documentId", "revision", "start", "end", "excerpt"],
    ["status"],
    label
  );
  const documentId = requireString(evidence.documentId, label + ".documentId");
  const revision = evidence.revision;
  const start = evidence.start;
  const end = evidence.end;
  const excerpt = requireString(evidence.excerpt, label + ".excerpt", 10_000);
  if (evidence.status !== undefined && evidence.status !== "stale") {
    throw new TypeError(label + ".status no está admitido.");
  }
  if (evidence.status === "stale" ||
      documentId !== snapshot.documentId ||
      revision !== snapshot.revision ||
      typeof revision !== "number" ||
      !Number.isSafeInteger(revision) ||
      typeof start !== "number" ||
      !Number.isSafeInteger(start) ||
      start < 0 ||
      typeof end !== "number" ||
      !Number.isSafeInteger(end) ||
      end <= start ||
      end > snapshot.text.length ||
      snapshot.text.slice(start, end) !== excerpt) {
    throw new RangeError(label + " no coincide exactamente con el snapshot vigente.");
  }
  return Object.freeze({ documentId, revision, start, end, excerpt });
}

function validateParticipantCandidate(
  raw: unknown,
  label: string
): void {
  // These candidate details are not forwarded to the pronoun extractor.
  // Validate only that they are inert plain records; do not couple this wire
  // projection to fields that are irrelevant to the downstream contract.
  const candidate = readRecord(raw, label);
  if (Object.keys(candidate).length === 0) {
    throw new TypeError(label + " no puede ser un objeto vacío.");
  }
}

function validateAssignment(
  raw: unknown,
  snapshot: DocumentSnapshot,
  assignmentIndex: number,
  seenAssignmentIds: Set<string>,
  seenInterventionIds: Set<string>,
  seenReferenceSpans: Set<string>,
  allReferences: ExplicitPronounReference[]
): NarrativeDialogueParticipantAssignmentEntry {
  const label = "assignments[" + assignmentIndex + "]";
  const assignment = readRecord(raw, label);
  assertKeys(
    assignment,
    [
      "id",
      "interventionCandidateId",
      "interventionKind",
      "projectId",
      "documentId",
      "revision",
      "dialogueSegmentIds",
      "speakerCandidates",
      "addresseeCandidates",
      "unresolvedPronounReferences",
      "speakerStatus",
      "addresseeStatus",
      "participantSource",
      "reviewStatus"
    ],
    [],
    label
  );

  const id = requireString(assignment.id, label + ".id");
  const interventionCandidateId = requireString(
    assignment.interventionCandidateId,
    label + ".interventionCandidateId"
  );
  if (seenAssignmentIds.has(id)) throw new TypeError("El productor repite un ID de asignación.");
  if (seenInterventionIds.has(interventionCandidateId)) {
    throw new TypeError("El productor repite una intervención en más de una asignación.");
  }
  seenAssignmentIds.add(id);
  seenInterventionIds.add(interventionCandidateId);

  requireString(assignment.interventionKind, label + ".interventionKind", 80);
  if (assignment.projectId !== snapshot.projectId ||
      assignment.documentId !== snapshot.documentId ||
      assignment.revision !== snapshot.revision) {
    throw new RangeError(label + " pertenece a otro proyecto, documento o revisión.");
  }
  const dialogueSegmentIds = readArray(
    assignment.dialogueSegmentIds,
    label + ".dialogueSegmentIds",
    MAX_NARRATIVE_DIALOGUE_PARTICIPANT_CANDIDATES_PER_ASSIGNMENT
  ).map((value, index) => requireString(value, label + ".dialogueSegmentIds[" + index + "]"));
  if (new Set(dialogueSegmentIds).size !== dialogueSegmentIds.length) {
    throw new TypeError(label + ".dialogueSegmentIds contiene IDs duplicados.");
  }

  const speakerCandidates = readArray(
    assignment.speakerCandidates,
    label + ".speakerCandidates",
    MAX_NARRATIVE_DIALOGUE_PARTICIPANT_CANDIDATES_PER_ASSIGNMENT
  );
  speakerCandidates.forEach((candidate, index) =>
    validateParticipantCandidate(candidate, label + ".speakerCandidates[" + index + "]")
  );
  const addresseeCandidates = readArray(
    assignment.addresseeCandidates,
    label + ".addresseeCandidates",
    MAX_NARRATIVE_DIALOGUE_PARTICIPANT_CANDIDATES_PER_ASSIGNMENT
  );
  addresseeCandidates.forEach((candidate, index) =>
    validateParticipantCandidate(candidate, label + ".addresseeCandidates[" + index + "]")
  );

  requireString(assignment.speakerStatus, label + ".speakerStatus", 80);
  requireString(assignment.addresseeStatus, label + ".addresseeStatus", 80);
  if (!ASSIGNMENT_SOURCES.has(String(assignment.participantSource)) ||
      assignment.reviewStatus !== "candidate") {
    throw new TypeError(label + " contiene un origen de participante o estado de revisión no admitido.");
  }

  const rawReferences = readArray(
    assignment.unresolvedPronounReferences,
    label + ".unresolvedPronounReferences",
    MAX_PRONOUN_REFERENCES
  );
  if (rawReferences.length > 0 && assignment.participantSource !== "narrator-reported") {
    throw new TypeError(
      "Solo las asignaciones narrator-reported pueden entregar referencias pronominales de roles."
    );
  }

  const references: ExplicitPronounReference[] = [];
  for (let index = 0; index < rawReferences.length; index += 1) {
    const referenceLabel = label + ".unresolvedPronounReferences[" + index + "]";
    const reference = readRecord(rawReferences[index], referenceLabel);
    assertKeys(reference, ["role", "pronoun", "evidence", "resolutionStatus"], [], referenceLabel);
    if (!PARTICIPANT_ROLES.has(String(reference.role))) {
      throw new TypeError(referenceLabel + ".role debe ser speaker o addressee.");
    }
    if (reference.resolutionStatus !== "unresolved") {
      throw new TypeError(referenceLabel + ".resolutionStatus debe ser unresolved.");
    }
    const pronoun = requireString(reference.pronoun, referenceLabel + ".pronoun", 64);
    const evidence = validateEvidence(reference.evidence, snapshot, referenceLabel + ".evidence");
    const spanKey = snapshot.documentId + ":" + evidence.start + ":" + evidence.end;
    if (seenReferenceSpans.has(spanKey)) {
      throw new TypeError("El productor repite un span pronominal en varias asignaciones.");
    }
    seenReferenceSpans.add(spanKey);
    const normalized = Object.freeze({
      role: reference.role as "speaker" | "addressee",
      pronoun,
      evidence,
      resolutionStatus: "unresolved" as const
    });
    references.push(normalized);
    allReferences.push(normalized);
  }

  return Object.freeze({
    id,
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    participantSource: assignment.participantSource as NarrativeDialogueParticipantAssignmentEntry["participantSource"],
    reviewStatus: "candidate",
    unresolvedPronounReferences: Object.freeze(references)
  });
}

/**
 * Convierte la salida real de resolveNarrativeDialogueParticipants en el envelope
 * wire que consume el DAG de Área 2. No vuelve a detectar participantes ni pronombres.
 */
export function adaptNarrativeDialogueParticipantResolution(
  input: NarrativeDialogueParticipantAssignmentsAdapterInput
): NarrativeDialogueParticipantAssignmentsPayload {
  if (!isPlainRecord(input)) {
    throw new TypeError("La entrada del adaptador de participantes debe ser un objeto plano.");
  }
  const inputRecord = readRecord(input, "participant adapter input");
  assertKeys(inputRecord, ["documents"], [], "participant adapter input");
  const documents = readArray(
    inputRecord.documents,
    "participant adapter documents",
    MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_DOCUMENTS,
    false
  );
  const seenDocumentIds = new Set<string>();
  const outputDocuments: NarrativeDialogueParticipantAssignmentsPayload["documents"][number][] = [];
  let batchProjectId: string | undefined;
  let totalAssignments = 0;
  let totalReferences = 0;

  for (let documentIndex = 0; documentIndex < documents.length; documentIndex += 1) {
    const entry = readRecord(documents[documentIndex], "documents[" + documentIndex + "]");
    assertKeys(entry, ["snapshot", "result"], [], "documents[" + documentIndex + "]");
    const snapshotRecord = readRecord(entry.snapshot, "documents[" + documentIndex + "].snapshot");
    assertKeys(
      snapshotRecord,
      ["projectId", "documentId", "revision", "language", "text", "sourceFormat"],
      ["title"],
      "participant snapshot"
    );
    const snapshot = {
      projectId: snapshotRecord.projectId,
      documentId: snapshotRecord.documentId,
      revision: snapshotRecord.revision,
      language: snapshotRecord.language,
      text: snapshotRecord.text,
      sourceFormat: snapshotRecord.sourceFormat,
      ...(snapshotRecord.title === undefined ? {} : { title: snapshotRecord.title })
    } as DocumentSnapshot;
    validateDocumentSnapshot(snapshot);
    if (batchProjectId === undefined) batchProjectId = snapshot.projectId;
    else if (snapshot.projectId !== batchProjectId) {
      throw new RangeError("Todos los snapshots del envelope deben pertenecer al mismo proyecto.");
    }
    if (seenDocumentIds.has(snapshot.documentId)) {
      throw new TypeError("El adaptador de participantes repite un documentId.");
    }
    seenDocumentIds.add(snapshot.documentId);

    const result = readRecord(entry.result, "documents[" + documentIndex + "].result");
    assertKeys(result, ["assignments", "status", "processedInterventions"], [], "producer result");
    if (result.status !== "complete" && result.status !== "limit-reached") {
      throw new TypeError("El productor de participantes debe devolver complete o limit-reached.");
    }
    const assignmentsRaw = readArray(
      result.assignments,
      "producer result assignments",
      MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENTS_PER_DOCUMENT
    );
    const processedInterventions = result.processedInterventions;
    if (typeof processedInterventions !== "number" ||
        !Number.isSafeInteger(processedInterventions) ||
        processedInterventions < 0 ||
        processedInterventions !== assignmentsRaw.length) {
      throw new TypeError("processedInterventions debe coincidir con las asignaciones devueltas.");
    }

    const seenAssignmentIds = new Set<string>();
    const seenInterventionIds = new Set<string>();
    const seenReferenceSpans = new Set<string>();
    const allReferences: ExplicitPronounReference[] = [];
    totalAssignments += assignmentsRaw.length;
    if (totalAssignments > MAX_NARRATIVE_DIALOGUE_PARTICIPANT_TOTAL_ASSIGNMENTS) {
      throw new RangeError("El envelope supera MAX_NARRATIVE_DIALOGUE_PARTICIPANT_TOTAL_ASSIGNMENTS.");
    }
    const assignments = assignmentsRaw.map((assignment, assignmentIndex) =>
      validateAssignment(
        assignment,
        snapshot,
        assignmentIndex,
        seenAssignmentIds,
        seenInterventionIds,
        seenReferenceSpans,
        allReferences
      )
    );
    if (allReferences.length > MAX_PRONOUN_REFERENCES) {
      throw new RangeError(
        "El total de referencias pronominales del documento supera MAX_PRONOUN_REFERENCES."
      );
    }
    totalReferences += allReferences.length;
    if (totalReferences > MAX_NARRATIVE_DIALOGUE_PARTICIPANT_TOTAL_REFERENCES) {
      throw new RangeError("El envelope supera MAX_NARRATIVE_DIALOGUE_PARTICIPANT_TOTAL_REFERENCES.");
    }

    outputDocuments.push(Object.freeze({
      documentId: snapshot.documentId,
      revision: snapshot.revision,
      status: result.status,
      processedInterventions,
      assignments: Object.freeze(assignments)
    }));
  }

  return Object.freeze({
    producer: "narrative-dialogue-participant-resolution",
    contractVersion: NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_CONTRACT_VERSION,
    documents: Object.freeze(outputDocuments)
  });
}


/** Contexto mínimo compartido por DocumentSnapshot y el input del resolvedor anfitrión. */
export interface NarrativeDialogueParticipantProducerContext {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
}

/** Resultado síncrono de resolveNarrativeDialogueParticipants, tipado sin importar su módulo. */
export interface NarrativeDialogueParticipantProducerResult {
  readonly assignments: readonly unknown[];
  readonly status: "complete" | "limit-reached";
  readonly processedInterventions: number;
}

export interface NarrativeDialogueParticipantProducerInvocationDocument<
  TProducerInput extends NarrativeDialogueParticipantProducerContext
> {
  readonly snapshot: DocumentSnapshot;
  readonly producerInput: TProducerInput;
  /** Inyectar aquí resolveNarrativeDialogueParticipants del anfitrión. */
  readonly resolve: (input: TProducerInput) => NarrativeDialogueParticipantProducerResult;
}

export interface NarrativeDialogueParticipantProducerInvocationInput<
  TProducerInput extends NarrativeDialogueParticipantProducerContext
> {
  readonly documents: readonly NarrativeDialogueParticipantProducerInvocationDocument<TProducerInput>[];
}

function isThenable(value: unknown): boolean {
  if ((typeof value !== "object" || value === null) && typeof value !== "function") {
    return false;
  }
  return typeof (value as { readonly then?: unknown }).then === "function";
}

function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const previous = text.charCodeAt(offset - 1);
  const next = text.charCodeAt(offset);
  return previous >= 0xD800 && previous <= 0xDBFF &&
    next >= 0xDC00 && next <= 0xDFFF;
}

/**
 * Valida que el texto del productor sea un tramo literal del snapshot.
 * El productor recibe baseOffset para validar evidencia local y devuelve
 * offsets absolutos; la proyección posterior siempre valida contra snapshot.text.
 */
function validateProducerTextSpan(
  snapshotText: string,
  producerText: unknown,
  rawBaseOffset: unknown
): number {
  if (typeof producerText !== "string" ||
      producerText.length > MAX_NARRATIVE_DIALOGUE_PARTICIPANT_PRODUCER_TEXT_UNITS) {
    throw new RangeError(
      "producerInput.text debe ser una cadena dentro del límite UTF-16 del productor."
    );
  }

  let baseOffset = 0;
  if (rawBaseOffset === undefined) {
    if (producerText !== snapshotText) {
      throw new RangeError(
        "producerInput debe coincidir con el snapshot completo o declarar baseOffset para un tramo."
      );
    }
  } else {
    if (!Number.isSafeInteger(rawBaseOffset) || (rawBaseOffset as number) < 0) {
      throw new RangeError("producerInput.baseOffset debe ser un entero UTF-16 seguro no negativo.");
    }
    baseOffset = rawBaseOffset as number;
  }

  if (baseOffset > snapshotText.length ||
      producerText.length > snapshotText.length - baseOffset) {
    throw new RangeError("El tramo del productor queda fuera de los límites del snapshot.");
  }
  const endOffset = baseOffset + producerText.length;
  if (splitsSurrogatePair(snapshotText, baseOffset) ||
      splitsSurrogatePair(snapshotText, endOffset)) {
    throw new RangeError("El tramo del productor no puede dividir un par sustituto UTF-16.");
  }
  if (snapshotText.slice(baseOffset, endOffset) !== producerText) {
    throw new RangeError(
      "producerInput debe coincidir exactamente con snapshot.text.slice(baseOffset, baseOffset + text.length)."
    );
  }
  return baseOffset;
}

/**
 * Invoca el resolvedor anfitrión una vez por documento, tras validar todo el lote,
 * y devuelve el artefacto de entrada del DAG con el wire 1.0.0 ya proyectado.
 *
 * No importa ni autentica el resolvedor: su identidad y versión deben ser aseguradas por el host.
 */
export function invokeAndCreateNarrativeDialogueParticipantAssignmentsArtifact<
  TProducerInput extends NarrativeDialogueParticipantProducerContext
>(
  input: NarrativeDialogueParticipantProducerInvocationInput<TProducerInput>
): NarrativeExecutionArtifactInput {
  if (!isPlainRecord(input)) {
    throw new TypeError("La entrada de invocación del productor debe ser un objeto plano.");
  }
  const inputRecord = readRecord(input, "participant producer invocation");
  assertKeys(inputRecord, ["documents"], [], "participant producer invocation");
  const rawDocuments = readArray(
    inputRecord.documents,
    "participant producer invocation documents",
    MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_DOCUMENTS,
    false
  );

  const prepared: Array<{
    readonly snapshot: DocumentSnapshot;
    readonly producerInput: TProducerInput;
    readonly resolve: (input: TProducerInput) => NarrativeDialogueParticipantProducerResult;
  }> = [];
  const seenDocumentIds = new Set<string>();
  let batchProjectId: string | undefined;

  // Preflight de todo el lote antes de invocar cualquier función externa.
  for (let index = 0; index < rawDocuments.length; index += 1) {
    const entry = readRecord(rawDocuments[index], "producer invocation documents[" + index + "]");
    assertKeys(
      entry,
      ["snapshot", "producerInput", "resolve"],
      [],
      "producer invocation documents[" + index + "]"
    );
    const snapshotRecord = readRecord(entry.snapshot, "producer invocation snapshot");
    assertKeys(
      snapshotRecord,
      ["projectId", "documentId", "revision", "language", "text", "sourceFormat"],
      ["title"],
      "producer invocation snapshot"
    );
    const snapshot = {
      projectId: snapshotRecord.projectId,
      documentId: snapshotRecord.documentId,
      revision: snapshotRecord.revision,
      language: snapshotRecord.language,
      text: snapshotRecord.text,
      sourceFormat: snapshotRecord.sourceFormat,
      ...(snapshotRecord.title === undefined ? {} : { title: snapshotRecord.title })
    } as DocumentSnapshot;
    validateDocumentSnapshot(snapshot);

    if (batchProjectId === undefined) batchProjectId = snapshot.projectId;
    else if (snapshot.projectId !== batchProjectId) {
      throw new RangeError("Todos los snapshots del lote deben pertenecer al mismo proyecto.");
    }
    if (seenDocumentIds.has(snapshot.documentId)) {
      throw new TypeError("El lote de productores repite un documentId.");
    }
    seenDocumentIds.add(snapshot.documentId);

    const producerInput = readRecord(entry.producerInput, "producerInput");
    if (producerInput.projectId !== snapshot.projectId ||
        producerInput.documentId !== snapshot.documentId ||
        producerInput.revision !== snapshot.revision) {
      throw new RangeError(
        "producerInput debe coincidir exactamente con proyecto, documento y revisión del snapshot."
      );
    }
    validateProducerTextSpan(snapshot.text, producerInput.text, producerInput.baseOffset);
    readArray(
      producerInput.interventions,
      "producerInput.interventions",
      MAX_NARRATIVE_DIALOGUE_PARTICIPANT_INTERVENTIONS
    );
    readArray(
      producerInput.dialogueSegments,
      "producerInput.dialogueSegments",
      MAX_NARRATIVE_DIALOGUE_PARTICIPANT_SEGMENTS
    );
    readArray(
      producerInput.entities,
      "producerInput.entities",
      MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ENTITIES
    );
    const maxAssignments = producerInput.maxAssignments;
    if (maxAssignments !== undefined &&
        (!Number.isSafeInteger(maxAssignments) ||
         (maxAssignments as number) < 1 ||
         (maxAssignments as number) > MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENTS_PER_DOCUMENT)) {
      throw new RangeError(
        "producerInput.maxAssignments debe estar entre 1 y MAX_NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENTS_PER_DOCUMENT."
      );
    }
    if (typeof entry.resolve !== "function") {
      throw new TypeError("Cada documento debe proporcionar la función resolve del anfitrión.");
    }
    prepared.push({
      snapshot,
      producerInput: entry.producerInput as TProducerInput,
      resolve: entry.resolve as (input: TProducerInput) => NarrativeDialogueParticipantProducerResult
    });
  }

  const resolutionDocuments: NarrativeDialogueParticipantResolutionDocumentInput[] =
    prepared.map(document => {
      const result: unknown = document.resolve(document.producerInput);
      if (isThenable(result)) {
        throw new TypeError(
          "resolveNarrativeDialogueParticipants debe ser síncrono; no se admiten Promise ni thenables."
        );
      }
      return { snapshot: document.snapshot, result };
    });
  const payload = adaptNarrativeDialogueParticipantResolution({
    documents: resolutionDocuments
  });
  const documentRevisions: Record<string, number> = Object.fromEntries(
    prepared.map(document => [
      document.snapshot.documentId,
      document.snapshot.revision
    ])
  );

  return Object.freeze({
    artifactId: NARRATIVE_DIALOGUE_PARTICIPANT_ASSIGNMENT_ARTIFACT_ID,
    projectId: batchProjectId as string,
    documentRevisions: Object.freeze(documentRevisions),
    payload
  });
}
