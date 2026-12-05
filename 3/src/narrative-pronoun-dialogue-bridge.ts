import type { NarrativePronounReference } from "./narrative-pronoun-antecedent-adapter.js";
import type { DocumentSnapshot } from "./contracts.js";
import type { CharacterDialogueEventInput } from "./character-dialogue-audit.js";

export const NARRATIVE_PRONOUN_DIALOGUE_BRIDGE_VERSION = "0.2.0" as const;

export interface NarrativePronounDialogueMatch {
  readonly findingId: string;
  readonly matchBasis: "pronoun-contained-in-utterance";
  readonly participantSource: "upstream-dialogue-annotation";
  readonly utteranceIds: readonly string[];
  readonly role: "speaker" | "addressee";
  readonly participantId?: string;
  readonly candidateEntityIds: readonly string[];
  readonly participantCandidateMatch: boolean;
  readonly status: "candidate" | "ambiguous" | "unmatched";
  readonly resolutionStatus: "not-confirmed";
}
export interface NarrativePronounDialogueBridgeReport {
  readonly version: typeof NARRATIVE_PRONOUN_DIALOGUE_BRIDGE_VERSION;
  readonly matches: readonly NarrativePronounDialogueMatch[];
  readonly matchedReferenceCount: number;
  readonly unmatchedReferenceCount: number;
  readonly ambiguousUtteranceReferenceCount: number;
  readonly limitations: readonly string[];
}
function requireCanonicalId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico sin espacios exteriores y de hasta 256 unidades.");
  }
}

interface IndexedUtterance {
  readonly event: CharacterDialogueEventInput;
  readonly index: number;
  readonly start: number;
  readonly end: number;
}
interface UtteranceIntervalNode {
  readonly center: number;
  readonly byStart: readonly IndexedUtterance[];
  readonly byEnd: readonly IndexedUtterance[];
  readonly left?: UtteranceIntervalNode;
  readonly right?: UtteranceIntervalNode;
}
/** Centered interval tree: reports utterances containing a pronoun span without scanning every turn. */
function buildUtteranceIntervalTree(items: readonly IndexedUtterance[]): UtteranceIntervalNode | undefined {
  if (items.length === 0) return undefined;
  const centers = items.map(item => (item.start + item.end) / 2).sort((a, b) => a - b);
  const center = centers[Math.floor(centers.length / 2)]!;
  const left: IndexedUtterance[] = [], right: IndexedUtterance[] = [], crossing: IndexedUtterance[] = [];
  for (const item of items) {
    if (item.end <= center) left.push(item);
    else if (item.start > center) right.push(item);
    else crossing.push(item);
  }
  if (crossing.length === 0) throw new Error("Interval tree partition failed to retain its median interval.");
  return Object.freeze({
    center,
    byStart: Object.freeze([...crossing].sort((a, b) => a.start - b.start || a.index - b.index)),
    byEnd: Object.freeze([...crossing].sort((a, b) => b.end - a.end || a.index - b.index)),
    ...(left.length ? { left: buildUtteranceIntervalTree(left)! } : {}),
    ...(right.length ? { right: buildUtteranceIntervalTree(right)! } : {})
  });
}
function findContainingUtterances(
  node: UtteranceIntervalNode | undefined, start: number, end: number, out: IndexedUtterance[] = []
): IndexedUtterance[] {
  if (!node) return out;
  if (end <= node.center) {
    for (const item of node.byStart) {
      if (item.start > start) break;
      if (item.end >= end) out.push(item);
    }
    findContainingUtterances(node.left, start, end, out);
  } else if (start > node.center) {
    for (const item of node.byEnd) {
      if (item.end < end) break;
      if (item.start <= start) out.push(item);
    }
    findContainingUtterances(node.right, start, end, out);
  } else {
    for (const item of node.byStart) {
      if (item.start > start) break;
      if (item.end >= end) out.push(item);
    }
  }
  return out;
}

function splitsSurrogatePair(text: string, offset: number): boolean {\n  if (offset <= 0 || offset >= text.length) return false;\n  const before = text.charCodeAt(offset - 1);\n  const after = text.charCodeAt(offset);\n  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;\n}\n\nfunction validEvidence(e: unknown, snapshot: DocumentSnapshot): e is {
  projectId: string; documentId: string; revision: number; start: number; end: number; excerpt: string
} {
  if (!e || typeof e !== "object") return false;
  const value = e as Record<string, unknown>;
  if (value.projectId !== snapshot.projectId ||
      value.documentId !== snapshot.documentId ||
      value.revision !== snapshot.revision ||
      !Number.isSafeInteger(value.start) || !Number.isSafeInteger(value.end) ||
      (value.start as number) < 0 || (value.end as number) <= (value.start as number) ||
      (value.end as number) > snapshot.text.length ||\n      splitsSurrogatePair(snapshot.text, value.start as number) ||\n      splitsSurrogatePair(snapshot.text, value.end as number) || typeof value.excerpt !== "string") return false;
  const start = value.start as number, end = value.end as number;
  const splitsPair = (offset: number) => offset > 0 && offset < snapshot.text.length &&
    snapshot.text.charCodeAt(offset - 1) >= 0xd800 &&
    snapshot.text.charCodeAt(offset - 1) <= 0xdbff &&
    snapshot.text.charCodeAt(offset) >= 0xdc00 &&
    snapshot.text.charCodeAt(offset) <= 0xdfff;
  return !splitsPair(start) && !splitsPair(end) &&
    snapshot.text.slice(start, end) === value.excerpt;
}

/**
 * Compara candidatos pronominales con IDs de participantes ya anotados en turnos.
 * La contención literal solo establece coincidencia de ubicación, nunca autoría del pronombre.
 */
export function bridgeNarrativePronounsToDialogue(input: {
  readonly snapshot: DocumentSnapshot;
  readonly references: readonly NarrativePronounReference[];
  readonly dialogueEvents: readonly CharacterDialogueEventInput[];
}): NarrativePronounDialogueBridgeReport {
  if (!input || typeof input !== "object" || !input.snapshot ||
      typeof input.snapshot.text !== "string" || !Array.isArray(input.references) ||
      input.references.length > 50_000 || !Array.isArray(input.dialogueEvents) ||
      input.dialogueEvents.length > 10_000) {
    throw new TypeError("Se requiere snapshot, referencias y turnos dentro de los límites.");
  }
  const snapshot = input.snapshot;
  requireCanonicalId(snapshot.projectId, "snapshot.projectId");
  requireCanonicalId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) {
    throw new TypeError("snapshot.revision debe ser un entero seguro no negativo.");
  }
  const utteranceIds = new Set<string>();
  const events = input.dialogueEvents.map((event: CharacterDialogueEventInput, index: number) => {
    if (!event || typeof event.utteranceId !== "string" || !event.utteranceId.trim() ||
        utteranceIds.has(event.utteranceId) ||
        typeof event.speakerId !== "string" || !event.speakerId.trim() ||
        typeof event.recipientId !== "string" || !event.recipientId.trim() ||
        event.speakerId === event.recipientId ||
        (event.status !== "supported" && event.status !== "ambiguous") ||
        !validEvidence(event.evidence, snapshot)) {
      throw new RangeError("El turno " + index + " tiene identidad duplicada, participantes inválidos o evidencia ajena al snapshot.");
    }
    requireCanonicalId(event.utteranceId, "event.utteranceId");
    requireCanonicalId(event.speakerId, "event.speakerId");
    requireCanonicalId(event.recipientId, "event.recipientId");
    utteranceIds.add(event.utteranceId);
    return event;
  });
  const utteranceTree = buildUtteranceIntervalTree(events.map((event, index) => ({
    event, index, start: event.evidence.start, end: event.evidence.end
  })));
  const findingIds = new Set<string>();
  let matchedReferenceCount = 0;
  let unmatchedReferenceCount = 0;
  let ambiguousUtteranceReferenceCount = 0;
  const matches = input.references.map((reference: NarrativePronounReference) => {
    if (!reference || typeof reference.findingId !== "string" || !reference.findingId.trim() ||
        findingIds.has(reference.findingId) ||
        (reference.role !== "speaker" && reference.role !== "addressee") ||
        reference.resolutionStatus !== "not-confirmed" ||
        !["single-candidate", "ambiguous", "unresolved"].includes(reference.candidateStatus) ||
        !Array.isArray(reference.candidates) ||
        !validEvidence(reference.pronounEvidence, snapshot) ||
        typeof reference.pronoun !== "string" ||
        reference.pronounEvidence.excerpt.normalize("NFC").toLowerCase() !== reference.pronoun.normalize("NFC").toLowerCase()) {
      throw new TypeError("La referencia pronominal está duplicada, mal clasificada o no coincide con el snapshot.");
    }
    requireCanonicalId(reference.findingId, "reference.findingId");
    const candidateIds = reference.candidates.map((candidate: NarrativePronounReference["candidates"][number]) => {
      if (!candidate || typeof candidate.entityId !== "string" || !candidate.entityId.trim() ||
          candidate.entityKind !== "character") {
        throw new TypeError("Cada candidato debe identificar un personaje válido.");
      }
      requireCanonicalId(candidate.entityId, "candidate.entityId");
      return candidate.entityId;
    });
    if (new Set(candidateIds).size !== candidateIds.length ||
        (reference.candidateStatus === "single-candidate" && candidateIds.length !== 1) ||
        (reference.candidateStatus === "ambiguous" && candidateIds.length < 2) ||
        (reference.candidateStatus === "unresolved" && candidateIds.length !== 0)) {
      throw new RangeError("candidateStatus no coincide con la cantidad o unicidad de candidatos.");
    }
    findingIds.add(reference.findingId);
    const p = reference.pronounEvidence;
    const containing = findContainingUtterances(utteranceTree, p.start, p.end)
      .sort((a, b) => a.index - b.index).map(item => item.event);
    if (containing.length === 0) {
      unmatchedReferenceCount += 1;
      return Object.freeze({
        findingId: reference.findingId, matchBasis: "pronoun-contained-in-utterance", participantSource: "upstream-dialogue-annotation", utteranceIds: Object.freeze([]),
        role: reference.role, candidateEntityIds: Object.freeze(candidateIds),
        participantCandidateMatch: false, status: "unmatched" as const,
        resolutionStatus: "not-confirmed" as const
      });
    }
    const ids = new Set(containing.map(event =>
      reference.role === "speaker" ? event.speakerId : event.recipientId
    ));
    const uniqueParticipant = ids.size === 1;
    const participantId = uniqueParticipant ? [...ids][0] : undefined;
    const participantCandidateMatch = Boolean(participantId && candidateIds.includes(participantId));
    const hasAmbiguousUtterance = containing.some(event => event.status === "ambiguous");
    const status = containing.length !== 1 || !uniqueParticipant || hasAmbiguousUtterance ||
      reference.candidateStatus !== "single-candidate" || !participantCandidateMatch
      ? "ambiguous" as const : "candidate" as const;
    matchedReferenceCount += 1;
    if (status === "ambiguous") ambiguousUtteranceReferenceCount += 1;
    return Object.freeze({
      findingId: reference.findingId,
      matchBasis: "pronoun-contained-in-utterance",
      participantSource: "upstream-dialogue-annotation",
      utteranceIds: Object.freeze(containing.map(event => event.utteranceId)),
      role: reference.role,
      ...(participantId ? { participantId } : {}),
      candidateEntityIds: Object.freeze(candidateIds),
      participantCandidateMatch,
      status,
      resolutionStatus: "not-confirmed" as const
    });
  });
  return Object.freeze({
    version: NARRATIVE_PRONOUN_DIALOGUE_BRIDGE_VERSION,
    matches: Object.freeze(matches),
    matchedReferenceCount,
    unmatchedReferenceCount,
    ambiguousUtteranceReferenceCount,
    limitations: Object.freeze([
      "matchBasis registra contención literal del pronombre en el turno; participantSource identifica que los IDs proceden de la anotación upstream.",
      "La coincidencia se basa únicamente en que el rango del pronombre está contenido en la evidencia literal de un turno.",
      "Los IDs de hablante y destinatario proceden de la fuente conversacional; este puente no vuelve a atribuir diálogos.",
      "La ausencia de coincidencia entre el ID del participante y los candidatos pronominales impide marcar el resultado como candidate.",
      "Una coincidencia entre ID de participante y candidato pronominal no demuestra correferencia ni función sintáctica.",
      "Si varios turnos contienen el mismo pronombre o hay turnos ambiguos, el resultado permanece ambiguo.",
      "Los turnos y referencias deben pertenecer exactamente al mismo proyecto, documento, revisión y texto.",
      "No se infieren turnos omitidos, discurso indirecto, vocativos, narración libre indirecta ni hablantes implícitos."
    ])
  });
}
