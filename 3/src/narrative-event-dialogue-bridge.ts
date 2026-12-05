import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativeWorkContextReport } from "./narrative-work-context.js";
import type { CharacterDialogueEventInput } from "./character-dialogue-audit.js";

export const NARRATIVE_EVENT_DIALOGUE_BRIDGE_VERSION = "0.1.0" as const;
export interface NarrativeEventDialogueMatch {
  readonly utteranceId: string;
  readonly speakerId: string;
  readonly recipientId: string;
  readonly timelineId: string;
  readonly eventKind: CharacterDialogueEventInput["eventKind"];
  readonly utteranceEvidence: TextEvidence;
  readonly eventCandidateIds: readonly string[];
  readonly matchStatus: "unique-containing-event" | "ambiguous-containing-events" | "unmatched";
  readonly sourceStatus: "supported" | "ambiguous";
  readonly resolutionStatus: "not-confirmed";
}
export interface NarrativeEventDialogueBridgeReport {
  readonly version: typeof NARRATIVE_EVENT_DIALOGUE_BRIDGE_VERSION;
  readonly projectId: string;
  readonly matches: readonly NarrativeEventDialogueMatch[];
  readonly counts: Readonly<{ utterances: number; uniquelyLocated: number; ambiguousLocations: number; unmatched: number; ambiguousSourceTurns: number }>;
  readonly limitations: readonly string[];
}
function validId(value: unknown): value is string { return typeof value === "string" && !!value.trim() && value === value.trim() && value.length <= 256; }
function validEvidence(e: TextEvidence, s: DocumentSnapshot): boolean {
  return !!e && e.projectId === s.projectId && e.documentId === s.documentId && e.revision === s.revision &&
    Number.isSafeInteger(e.start) && Number.isSafeInteger(e.end) && e.start >= 0 && e.end > e.start &&
    e.end <= s.text.length && e.excerpt === s.text.slice(e.start, e.end);
}
/** Locates annotated utterances inside event spans; it does not infer event causation or speaker identity. */
export function bridgeNarrativeEventsToDialogue(input: {
  readonly work: NarrativeWorkContextReport;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly dialogueEvents: readonly CharacterDialogueEventInput[];
}): NarrativeEventDialogueBridgeReport {
  if (!input?.work || input.work.version !== "0.1.0" || !Array.isArray(input.snapshots) || !Array.isArray(input.dialogueEvents) || input.dialogueEvents.length > 10000) throw new TypeError("Se requieren contexto de obra, snapshots y turnos de diálogo válidos.");
  const snapshots = new Map<string, DocumentSnapshot>();
  for (const s of input.snapshots) { if (!s || s.projectId !== input.work.projectId || !validId(s.documentId) || snapshots.has(s.documentId) || typeof s.text !== "string" || !Number.isSafeInteger(s.revision) || s.revision < 0) throw new RangeError("Snapshot inválido o ajeno al proyecto."); snapshots.set(s.documentId, s); }
  const events = input.work.events;
  const eventIds = new Set<string>();
  for (const event of events) { if (!validId(event.eventId) || eventIds.has(event.eventId)) throw new RangeError("Evento duplicado o ID inválido."); eventIds.add(event.eventId); const s = snapshots.get(event.evidence.documentId); if (!s || !validEvidence(event.evidence, s)) throw new RangeError("La evidencia del evento no coincide con el snapshot."); }
  // Index event spans by exact document revision. Prefix maxima let a turn
  // skip earlier spans that cannot possibly contain its end offset.
  const eventsByDocumentRevision = new Map<string, { readonly entries: { readonly eventId: string; readonly start: number; readonly end: number }[]; readonly prefixMaxEnd: number[] }>();
  for (const event of events) {
    const key = JSON.stringify([event.evidence.documentId, event.evidence.revision]);
    const bucket = eventsByDocumentRevision.get(key);
    const entries = bucket?.entries ?? [];
    entries.push({ eventId: event.eventId, start: event.evidence.start, end: event.evidence.end });
    if (!bucket) eventsByDocumentRevision.set(key, { entries, prefixMaxEnd: [] });
  }
  for (const bucket of eventsByDocumentRevision.values()) {
    bucket.entries.sort((a, b) => a.start - b.start || a.end - b.end || a.eventId.localeCompare(b.eventId));
    let maximumEnd = -1;
    for (const entry of bucket.entries) {
      maximumEnd = Math.max(maximumEnd, entry.end);
      bucket.prefixMaxEnd.push(maximumEnd);
    }
  }
  const utteranceIds = new Set<string>();
  const matches = input.dialogueEvents.map((turn, index) => {
    if (!turn || !validId(turn.utteranceId) || utteranceIds.has(turn.utteranceId) || !validId(turn.speakerId) || !validId(turn.recipientId) || turn.speakerId === turn.recipientId || !validId(turn.timelineId) || !["supported", "ambiguous"].includes(turn.status) || !["question", "answer", "disclosure", "secret", "denial", "correction", "reference", "unknown"].includes(turn.eventKind)) throw new TypeError("Turno de diálogo inválido en índice " + index + ".");
    utteranceIds.add(turn.utteranceId);
    const snapshot = snapshots.get(turn.evidence.documentId);
    if (!snapshot || !validEvidence(turn.evidence, snapshot)) throw new RangeError("La evidencia del turno no coincide con un snapshot exacto.");
    const bucket = eventsByDocumentRevision.get(JSON.stringify([turn.evidence.documentId, turn.evidence.revision]));
    const candidates: string[] = [];
    if (bucket) {
      let low = 0;
      let high = bucket.entries.length;
      while (low < high) {
        const middle = low + Math.floor((high - low) / 2);
        const entry = bucket.entries[middle];
        if (entry && entry.start <= turn.evidence.start) low = middle + 1;
        else high = middle;
      }
      for (let candidateIndex = low - 1; candidateIndex >= 0; candidateIndex--) {
        const prefixMaximum = bucket.prefixMaxEnd[candidateIndex];
        if (prefixMaximum === undefined || prefixMaximum < turn.evidence.end) break;
        const candidate = bucket.entries[candidateIndex];
        if (candidate && candidate.end >= turn.evidence.end) candidates.push(candidate.eventId);
      }
      candidates.sort();
    }
    return Object.freeze({ utteranceId: turn.utteranceId, speakerId: turn.speakerId, recipientId: turn.recipientId, timelineId: turn.timelineId, eventKind: turn.eventKind, utteranceEvidence: Object.freeze({ ...turn.evidence }), eventCandidateIds: Object.freeze(candidates), matchStatus: candidates.length === 1 ? "unique-containing-event" as const : candidates.length > 1 ? "ambiguous-containing-events" as const : "unmatched" as const, sourceStatus: turn.status, resolutionStatus: "not-confirmed" as const });
  }).sort((a, b) => a.utteranceEvidence.documentId.localeCompare(b.utteranceEvidence.documentId) || a.utteranceEvidence.start - b.utteranceEvidence.start || a.utteranceId.localeCompare(b.utteranceId));
  return Object.freeze({ version: NARRATIVE_EVENT_DIALOGUE_BRIDGE_VERSION, projectId: input.work.projectId, matches: Object.freeze(matches), counts: Object.freeze({ utterances: matches.length, uniquelyLocated: matches.filter(x => x.matchStatus === "unique-containing-event").length, ambiguousLocations: matches.filter(x => x.matchStatus === "ambiguous-containing-events").length, unmatched: matches.filter(x => x.matchStatus === "unmatched").length, ambiguousSourceTurns: matches.filter(x => x.sourceStatus === "ambiguous").length }), limitations: Object.freeze(["Solo se vinculan turnos a eventos cuyo tramo de evidencia contiene completamente el turno en el mismo documento y revisión.", "Una coincidencia única es localización textual, no prueba de que el diálogo cause el acontecimiento ni de que el destinatario lo comprenda.", "Los turnos ambiguos conservan su estado de origen; hablante y destinatario son IDs anotados, no identidades verificadas.", "No se infieren respuestas, cronología, transferencia de conocimiento ni causalidad a partir de proximidad textual.", "Los turnos sin evento contenedor permanecen sin vincular para revisión."]) });
}
