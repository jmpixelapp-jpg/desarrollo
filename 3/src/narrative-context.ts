import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
export const NARRATIVE_CONTEXT_VERSION = "0.1.0" as const;
export const MAX_NARRATIVE_REFERENCE_MENTIONS = 10_000;
export interface NarrativeEntityReferenceInput {
  readonly entityId: string;
  readonly entityKind: string;
  readonly status: "supported" | "ambiguous";
  readonly evidence: TextEvidence;
}
export interface NarrativeContextInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly entityMentions: readonly NarrativeEntityReferenceInput[];
  readonly minOccurrences?: number;
}
export interface NarrativeEntityRecurrence {
  readonly entityId: string;
  readonly entityKind: string;
  readonly occurrenceCount: number;
  readonly evidence: readonly TextEvidence[];
}
export interface NarrativeContextReport {
  readonly recurringEntities: readonly NarrativeEntityRecurrence[];
  readonly processedMentions: number;
  readonly excludedAmbiguousMentions: number;
  readonly limitations: readonly string[];
}
function requireIdentifier(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 unidades.");
}
function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff &&
    after >= 0xdc00 && after <= 0xdfff;
}
function validateSnapshot(snapshot: DocumentSnapshot): void {
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireIdentifier(snapshot.projectId, "snapshot.projectId");
  requireIdentifier(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) throw new TypeError("snapshot.revision debe ser un entero seguro no negativo.");
  if (typeof snapshot.text !== "string") throw new TypeError("snapshot.text debe ser una cadena.");
}
/** Consume menciones ya resueltas; no vuelve a descubrir entidades ni convierte recurrencia en redundancia. */
export function analyzeNarrativeEntityRecurrence(input: NarrativeContextInput): NarrativeContextReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireIdentifier(input.requestId, "requestId");
  validateSnapshot(input.snapshot);
  if (!Array.isArray(input.entityMentions) || input.entityMentions.length > MAX_NARRATIVE_REFERENCE_MENTIONS) throw new RangeError("entityMentions debe ser una lista de hasta 10.000 menciones.");
  const minOccurrences = input.minOccurrences ?? 2;
  if (!Number.isSafeInteger(minOccurrences) || minOccurrences < 2 || minOccurrences > MAX_NARRATIVE_REFERENCE_MENTIONS) throw new RangeError("minOccurrences debe estar entre 2 y 10.000.");
  const groups = new Map<string, { entityKind: string; evidence: TextEvidence[] }>();
  const seen = new Set<string>();
  const seenRanges = new Map<string, string>();
  let processedMentions = 0;
  let excludedAmbiguousMentions = 0;
  for (let index = 0; index < input.entityMentions.length; index += 1) {
    const mention = input.entityMentions[index];
    if (!mention || typeof mention !== "object") throw new TypeError("entityMentions[" + index + "] debe ser un objeto.");
    requireIdentifier(mention.entityId, "entityId");
    requireIdentifier(mention.entityKind, "entityKind");
    if (mention.status !== "supported" && mention.status !== "ambiguous") throw new TypeError("entityMentions[" + index + "].status no está admitido.");
    const evidence = mention.evidence;
    if (!evidence || typeof evidence !== "object" ||
        evidence.projectId !== input.snapshot.projectId ||
        evidence.documentId !== input.snapshot.documentId ||
        evidence.revision !== input.snapshot.revision ||
        !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
        evidence.start < 0 || evidence.end <= evidence.start ||
        evidence.end > input.snapshot.text.length ||
        splitsSurrogatePair(input.snapshot.text, evidence.start) ||
        splitsSurrogatePair(input.snapshot.text, evidence.end) ||
        typeof evidence.excerpt !== "string" ||
        input.snapshot.text.slice(evidence.start, evidence.end) !== evidence.excerpt) {
      throw new RangeError("La evidencia de entityMentions[" + index + "] no coincide con el snapshot exacto.");
    }
    const rangeKey = JSON.stringify([evidence.projectId, evidence.documentId, evidence.revision, evidence.start, evidence.end]);
    const occurrenceKey = JSON.stringify([mention.entityId, evidence.start, evidence.end]);
    if (seen.has(occurrenceKey)) throw new RangeError("La misma mención de entidad y rango aparece duplicada.");
    seen.add(occurrenceKey);
    const previousEntityId = seenRanges.get(rangeKey);
    if (previousEntityId !== undefined && previousEntityId !== mention.entityId) {
      throw new RangeError("La misma aparición textual no puede atribuirse a más de un hallazgo de mención.");
    }
    seenRanges.set(rangeKey, mention.entityId);
    if (mention.status === "ambiguous") { excludedAmbiguousMentions += 1; continue; }
    processedMentions += 1;
    const group: { entityKind: string; evidence: TextEvidence[] } = groups.get(mention.entityId) ?? { entityKind: mention.entityKind, evidence: [] as TextEvidence[] };
    if (group.entityKind !== mention.entityKind) throw new RangeError("Una entidad no puede cambiar de entityKind dentro de la misma entrada.");
    group.evidence.push(Object.freeze({ ...evidence }));
    groups.set(mention.entityId, group);
  }
  const recurringEntities = [...groups.entries()]
    .filter(([, group]) => group.evidence.length >= minOccurrences)
    .map(([entityId, group]): NarrativeEntityRecurrence => ({
      entityId, entityKind: group.entityKind, occurrenceCount: group.evidence.length,
      evidence: Object.freeze(group.evidence.sort((a, b) => a.start - b.start || a.end - b.end))
    }))
    .sort((a, b) => (a.evidence[0]?.start ?? 0) - (b.evidence[0]?.start ?? 0) || a.entityId.localeCompare(b.entityId));
  return Object.freeze({
    recurringEntities: Object.freeze(recurringEntities.map(item => Object.freeze(item))),
    processedMentions, excludedAmbiguousMentions,
    limitations: Object.freeze([
      "La salida describe recurrencia de menciones de una entidad ya identificada; no determina redundancia textual, repetición de información ni necesidad narrativa.",
      "Solo se cuentan menciones con estado supported; las menciones ambiguas se excluyen para no fusionar homónimos.",
      "La identidad, los alias y la resolución de menciones pertenecen a Inteligencia Narrativa; este módulo no vuelve a extraerlos.",
      "La recurrencia puede ser necesaria para continuidad, orientación del lector, énfasis, recapitulación o desarrollo del motivo."
    ])
  });
}
