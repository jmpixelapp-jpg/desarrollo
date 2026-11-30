import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import { validateDocumentSnapshot, validateTextEvidence } from "./evidence.js";

export const NARRATIVE_OBJECT_EVENT_CONTRACT_VERSION = "0.1.0";
export const MAX_NARRATIVE_OBJECT_EVENTS = 10_000;
export const MAX_NARRATIVE_OBJECT_ID_UNITS = 256;

export const NARRATIVE_OBJECT_EVENT_KINDS = [
  "introduced", "used", "moved", "transferred", "lost",
  "found", "damaged", "repaired", "destroyed", "unknown"
] as const;

export type NarrativeObjectEventKind = typeof NARRATIVE_OBJECT_EVENT_KINDS[number];

export interface NarrativeObjectEventEvidence extends TextEvidence {\n  readonly projectId: string;\n}\n\nexport interface NarrativeObjectEventCandidate {
  readonly eventId: string;
  readonly objectId: string;
  readonly timelineId: string;
  readonly chronologyOrder: number;
  readonly status: "supported" | "ambiguous";
  readonly eventKind: NarrativeObjectEventKind;
  readonly holderCharacterId?: string;
  readonly locationId?: string;
  readonly fromHolderCharacterId?: string;
  readonly toHolderCharacterId?: string;
  readonly fromLocationId?: string;
  readonly toLocationId?: string;
  readonly evidence: NarrativeObjectEventEvidence;
}

export interface NarrativeObjectEventBatchInput {
  readonly snapshot: DocumentSnapshot;
  readonly events: readonly NarrativeObjectEventCandidate[];
}

export interface NarrativeObjectEventBatch {
  readonly contractVersion: typeof NARRATIVE_OBJECT_EVENT_CONTRACT_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly events: readonly NarrativeObjectEventCandidate[];
  readonly supportedCount: number;
  readonly ambiguousCount: number;
}

/** Valida y congela eventos explícitos; no extrae acciones ni infiere roles narrativos. */
export function validateNarrativeObjectEventBatch(
  input: NarrativeObjectEventBatchInput
): NarrativeObjectEventBatch {
  if (!input || typeof input !== "object") {
    throw new TypeError("La entrada del lote de eventos de objetos es obligatoria.");
  }
  validateDocumentSnapshot(input.snapshot);
  if (!Array.isArray(input.events) || input.events.length > MAX_NARRATIVE_OBJECT_EVENTS) {
    throw new RangeError("El lote de eventos de objetos supera el límite permitido.");
  }

  const eventIds = new Set<string>();
  const events: NarrativeObjectEventCandidate[] = [];
  let supportedCount = 0;
  let ambiguousCount = 0;

  for (const raw of input.events) {
    if (!raw || typeof raw !== "object") {
      throw new Error("El lote contiene un evento inválido.");
    }
    const requiredIds: Array<[unknown, string]> = [
      [raw.eventId, "eventId"],
      [raw.objectId, "objectId"],
      [raw.timelineId, "timelineId"]
    ];
    for (const [value, label] of requiredIds) {
      if (typeof value !== "string" || !value.trim() ||
          value.length > MAX_NARRATIVE_OBJECT_ID_UNITS) {
        throw new Error(label + " inválido.");
      }
    }
    if (eventIds.has(raw.eventId)) {
      throw new Error("El lote contiene eventId duplicados.");
    }
    eventIds.add(raw.eventId);

    if (!Number.isSafeInteger(raw.chronologyOrder) || raw.chronologyOrder < 0) {
      throw new Error("chronologyOrder debe ser un entero seguro no negativo.");
    }
    if (raw.status !== "supported" && raw.status !== "ambiguous") {
      throw new Error("Estado de evidencia de evento desconocido.");
    }
    if (!(NARRATIVE_OBJECT_EVENT_KINDS as readonly unknown[]).includes(raw.eventKind)) {
      throw new Error("Tipo de evento de objeto desconocido.");
    }
    if (raw.evidence?.projectId !== input.snapshot.projectId) {\n      throw new Error("La evidencia del evento pertenece a otro proyecto.");\n    }\n    validateTextEvidence(input.snapshot, raw.evidence);

    const optionalIds: Array<[unknown, string]> = [
      [raw.holderCharacterId, "holderCharacterId"],
      [raw.locationId, "locationId"],
      [raw.fromHolderCharacterId, "fromHolderCharacterId"],
      [raw.toHolderCharacterId, "toHolderCharacterId"],
      [raw.fromLocationId, "fromLocationId"],
      [raw.toLocationId, "toLocationId"]
    ];
    for (const [value, label] of optionalIds) {
      if (value !== undefined &&
          (typeof value !== "string" || !value.trim() ||
           value.length > MAX_NARRATIVE_OBJECT_ID_UNITS)) {
        throw new Error(label + " inválido.");
      }
    }

    if (raw.eventKind === "transferred" &&
        (!raw.fromHolderCharacterId || !raw.toHolderCharacterId ||
         raw.fromHolderCharacterId === raw.toHolderCharacterId)) {
      throw new Error("Una transferencia requiere poseedor de origen y destino distintos.");
    }
    if (raw.eventKind === "moved" &&
        (!raw.fromLocationId || !raw.toLocationId ||
         raw.fromLocationId === raw.toLocationId)) {
      throw new Error("Un movimiento requiere ubicación de origen y destino distintas.");
    }

    const event = Object.freeze({ ...raw, evidence: Object.freeze({ ...raw.evidence }) });
    events.push(event);
    if (raw.status === "supported") supportedCount += 1;
    else ambiguousCount += 1;
  }

  return Object.freeze({
    contractVersion: NARRATIVE_OBJECT_EVENT_CONTRACT_VERSION,
    projectId: input.snapshot.projectId,
    documentId: input.snapshot.documentId,
    revision: input.snapshot.revision,
    events: Object.freeze(events),
    supportedCount,
    ambiguousCount
  });
}
