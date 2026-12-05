import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { CharacterDialogueEventInput } from "./character-dialogue-audit.js";
import type { CharacterKnowledgeEventInput } from "./character-knowledge-audit.js";

export const NARRATIVE_DIALOGUE_KNOWLEDGE_ALIGNMENT_VERSION = "0.1.0" as const;
function compareOrdinal(left:string,right:string):number{return left<right?-1:left>right?1:0;}
export type DialogueKnowledgeAlignmentStatus =
  | "compatible-acquisition-after-utterance"
  | "acquisition-before-utterance"
  | "ambiguous-evidence"
  | "no-matching-acquisition"
  | "timeline-mismatch"
  | "source-mismatch"
  | "multiple-acquisition-candidates";
export interface DialogueKnowledgeAlignmentFinding {
  readonly utteranceId: string;
  readonly characterId: string;
  readonly informationId: string;
  readonly status: DialogueKnowledgeAlignmentStatus;
  readonly utteranceEvidence: TextEvidence;
  readonly acquisitionEventIds: readonly string[];
  readonly acquisitionEvidence: readonly TextEvidence[];
  /** Fuentes explícitamente incompatibles, aunque otra dimensión determine el estado principal. */
  readonly sourceMismatchEventIds: readonly string[];
  readonly explanation: string;
}
export interface NarrativeDialogueKnowledgeAlignmentReport {
  readonly version: typeof NARRATIVE_DIALOGUE_KNOWLEDGE_ALIGNMENT_VERSION;
  readonly projectId: string;
  readonly findings: readonly DialogueKnowledgeAlignmentFinding[];
  readonly unlinkedUtteranceIds: readonly string[];
  readonly counts: Readonly<{
    eligibleUtterances: number;
    unlinkedUtterances: number;
    candidateUtterances: number;
    compatibleTemporalAlignments: number;
    priorAcquisitions: number;
    ambiguous: number;
    ambiguousEvidence: number;
    timelineMismatches: number;
    sourceMismatches: number;
    unmatched: number;
    multipleCandidates: number;
  }>;
  readonly limitations: readonly string[];
}
function validId(value: unknown): value is string {
  return typeof value === "string" && !!value.trim() && value === value.trim() && value.length <= 256;
}
function validEvidence(e: TextEvidence, s: DocumentSnapshot): boolean {
  return !!e && e.projectId === s.projectId && e.documentId === s.documentId &&
    e.revision === s.revision && Number.isSafeInteger(e.start) &&
    Number.isSafeInteger(e.end) && e.start >= 0 && e.end > e.start &&
    e.end <= s.text.length && e.excerpt === s.text.slice(e.start, e.end);
}
/**
 * Aligns explicit dialogue information IDs with separately annotated acquisitions.
 * A temporal match is not proof that the utterance caused the acquisition.
 */
export function alignNarrativeDialogueWithKnowledge(input: {
  readonly projectId: string;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly dialogueEvents: readonly CharacterDialogueEventInput[];
  readonly knowledgeEvents: readonly CharacterKnowledgeEventInput[];
}): NarrativeDialogueKnowledgeAlignmentReport {
  if (!input || !validId(input.projectId) || !Array.isArray(input.snapshots) ||
      !Array.isArray(input.dialogueEvents) || !Array.isArray(input.knowledgeEvents) ||
      input.dialogueEvents.length > 10000 || input.knowledgeEvents.length > 10000) {
    throw new TypeError("Se requieren proyecto, snapshots, diálogos y eventos de conocimiento válidos.");
  }
  const snapshots = new Map<string, DocumentSnapshot>();
  for (const snapshot of input.snapshots) {
    if (!snapshot || snapshot.projectId !== input.projectId || !validId(snapshot.documentId) ||
        snapshots.has(snapshot.documentId) || typeof snapshot.text !== "string" ||
        !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) {
      throw new RangeError("Snapshot duplicado, inválido o ajeno al proyecto.");
    }
    snapshots.set(snapshot.documentId, snapshot);
  }
  const utteranceIds = new Set<string>();
  for (const turn of input.dialogueEvents) {
    if (!turn || !validId(turn.utteranceId) || utteranceIds.has(turn.utteranceId) ||
        !validId(turn.speakerId) || !validId(turn.recipientId) || !validId(turn.timelineId) ||
        !Number.isSafeInteger(turn.chronologyOrder) || turn.chronologyOrder < 0 ||
        !["supported", "ambiguous"].includes(turn.status) ||
        !["question", "answer", "disclosure", "secret", "denial", "correction", "reference", "unknown"].includes(turn.eventKind)) {
      throw new TypeError("Intervención de diálogo inválida o duplicada.");
    }
    utteranceIds.add(turn.utteranceId);
    const snapshot = snapshots.get(turn.evidence.documentId);
    if (!snapshot || !validEvidence(turn.evidence, snapshot)) throw new RangeError("Evidencia de diálogo no coincidente con snapshot exacto.");
    if (turn.informationId !== undefined && !validId(turn.informationId)) throw new TypeError("informationId inválido.");
  }
  const knowledgeIds = new Set<string>();
  for (const event of input.knowledgeEvents) {
    if (!event || !validId(event.eventId) || knowledgeIds.has(event.eventId) ||
        !validId(event.characterId) || !validId(event.knowledgeId) || !validId(event.timelineId) ||
        !Number.isSafeInteger(event.chronologyOrder) || event.chronologyOrder < 0 ||
        !["supported", "ambiguous"].includes(event.status) ||
        !["acquired", "used", "questioned", "rejected", "corrected", "forgotten", "unknown"].includes(event.eventKind)) {
      throw new TypeError("Evento de conocimiento inválido o duplicado.");
    }
    knowledgeIds.add(event.eventId);
    const snapshot = snapshots.get(event.evidence.documentId);
    if (!snapshot || !validEvidence(event.evidence, snapshot)) throw new RangeError("Evidencia de conocimiento no coincidente con snapshot exacto.");
  }
  // Index explicit acquisitions once; avoid rescanning the full knowledge log
  // for every utterance (up to 10,000 × 10,000 candidate comparisons).
  const acquisitionsByRecipientAndInformation = new Map<string, CharacterKnowledgeEventInput[]>();
  for (const event of input.knowledgeEvents) {
    if (event.eventKind !== "acquired") continue;
    const key = JSON.stringify([event.characterId, event.knowledgeId]);
    const bucket = acquisitionsByRecipientAndInformation.get(key);
    if (bucket) bucket.push(event);
    else acquisitionsByRecipientAndInformation.set(key, [event]);
  }
  const findings: DialogueKnowledgeAlignmentFinding[] = [];
  let ambiguousEvidence = 0;
  let timelineMismatches = 0;
  let sourceMismatches = 0;
  const eligibleTurns = input.dialogueEvents.filter(turn => ["answer", "disclosure"].includes(turn.eventKind));
  const unlinkedUtteranceIds = eligibleTurns.filter(turn => !turn.informationId).map(turn => turn.utteranceId).sort();
  for (const turn of input.dialogueEvents) {
    if (!turn.informationId || !["answer", "disclosure"].includes(turn.eventKind)) continue;
    const candidates = acquisitionsByRecipientAndInformation.get(
      JSON.stringify([turn.recipientId, turn.informationId])
    ) ?? [];
    if (!candidates.length) {
      findings.push(Object.freeze({
        utteranceId: turn.utteranceId, characterId: turn.recipientId,
        informationId: turn.informationId, status: "no-matching-acquisition",
        utteranceEvidence: Object.freeze({ ...turn.evidence }),
        acquisitionEventIds: Object.freeze([]), acquisitionEvidence: Object.freeze([]),
        sourceMismatchEventIds: Object.freeze([]),
        explanation: "No hay adquisición explícita anotada para el destinatario y el mismo ID de información; no se infiere que la intervención haya transferido conocimiento."
      }));
      continue;
    }
    sourceMismatches += candidates.filter(event => event.sourceId !== undefined && event.sourceId !== turn.speakerId).length;
    const sameTimelineCandidates = candidates.filter(event => event.timelineId === turn.timelineId);
    if (sameTimelineCandidates.length === 0) {
      timelineMismatches += 1;
      findings.push(Object.freeze({
        utteranceId: turn.utteranceId, characterId: turn.recipientId,
        informationId: turn.informationId, status: "timeline-mismatch",
        utteranceEvidence: Object.freeze({ ...turn.evidence }),
        acquisitionEventIds: Object.freeze(candidates.map(event => event.eventId).sort()),
        acquisitionEvidence: Object.freeze(candidates.map(event => Object.freeze({ ...event.evidence }))),
        sourceMismatchEventIds: Object.freeze(candidates.filter(event => event.sourceId !== undefined && event.sourceId !== turn.speakerId).map(event => event.eventId).sort()),
        explanation: "Las adquisiciones explícitas encontradas pertenecen a otras líneas temporales; no se trasladan entre cronologías."
      }));
      continue;
    }
    const ordered = [...sameTimelineCandidates].sort((a,b)=>a.chronologyOrder-b.chronologyOrder || compareOrdinal(a.eventId,b.eventId));
    const tiedChronology = sameTimelineCandidates.length === 1 && ordered[0]!.chronologyOrder === turn.chronologyOrder;
    if (turn.status === "ambiguous" || sameTimelineCandidates.some(event=>event.status==="ambiguous") || tiedChronology) {
      ambiguousEvidence += 1;
    }
    let status: DialogueKnowledgeAlignmentStatus;
    let explanation: string;
    if (turn.status === "ambiguous" || sameTimelineCandidates.some(event=>event.status==="ambiguous")) {
      status="ambiguous-evidence";
      explanation="La intervención o al menos una adquisición candidata es ambigua; la alineación queda sin confirmar.";
    } else if (sameTimelineCandidates.length > 1) {
      status="multiple-acquisition-candidates";
      explanation="Hay varias adquisiciones explícitas compatibles con el mismo ID; no se elige una automáticamente.";
    } else if (ordered[0]!.chronologyOrder < turn.chronologyOrder) {
      status="acquisition-before-utterance";
      explanation="La adquisición figura antes de la intervención; esta no puede considerarse origen temporal de esa adquisición.";
    } else if (ordered[0]!.chronologyOrder === turn.chronologyOrder) {
      status="ambiguous-evidence";
      explanation="La cronología no permite establecer si la adquisición ocurrió después de la intervención.";
    } else if (ordered[0]!.sourceId !== undefined && ordered[0]!.sourceId !== turn.speakerId) {
      status="source-mismatch";
      explanation="La fuente anotada para la adquisición no coincide con el hablante de la intervención.";
    } else {
      status="compatible-acquisition-after-utterance";
      explanation="Existe una adquisición posterior compatible por ID de información, destinatario y línea temporal; esta coincidencia temporal no demuestra causalidad ni comprensión.";
    }
    findings.push(Object.freeze({
      utteranceId:turn.utteranceId,characterId:turn.recipientId,informationId:turn.informationId,
      status,utteranceEvidence:Object.freeze({...turn.evidence}),
      acquisitionEventIds:Object.freeze(ordered.map(event=>event.eventId)),
      acquisitionEvidence:Object.freeze(ordered.map(event=>Object.freeze({...event.evidence}))),
      sourceMismatchEventIds:Object.freeze(ordered.filter(event=>event.sourceId !== undefined && event.sourceId !== turn.speakerId).map(event=>event.eventId).sort()),
      explanation
    }));
  }
  findings.sort((a,b)=>compareOrdinal(a.utteranceEvidence.documentId,b.utteranceEvidence.documentId) ||
    a.utteranceEvidence.start-b.utteranceEvidence.start || compareOrdinal(a.utteranceId,b.utteranceId));
  return Object.freeze({
    version:NARRATIVE_DIALOGUE_KNOWLEDGE_ALIGNMENT_VERSION,projectId:input.projectId,
    findings:Object.freeze(findings),
    unlinkedUtteranceIds:Object.freeze(unlinkedUtteranceIds),
    counts:Object.freeze({
      eligibleUtterances:eligibleTurns.length,
      unlinkedUtterances:unlinkedUtteranceIds.length,
      candidateUtterances:findings.length,
      compatibleTemporalAlignments:findings.filter(x=>x.status==="compatible-acquisition-after-utterance").length,
      priorAcquisitions:findings.filter(x=>x.status==="acquisition-before-utterance").length,
      ambiguous:findings.filter(x=>x.status==="ambiguous-evidence"||x.status==="multiple-acquisition-candidates"||x.status==="timeline-mismatch"||x.status==="source-mismatch").length,
      ambiguousEvidence,
      timelineMismatches,
      sourceMismatches,
      unmatched:findings.filter(x=>x.status==="no-matching-acquisition").length,
      multipleCandidates:findings.filter(x=>x.status==="multiple-acquisition-candidates").length
    }),
    limitations:Object.freeze([
      "Solo se comparan IDs de información explícitos; no se deduce equivalencia por similitud de palabras o contenido.",
      "La alineación temporal requiere adquisición anotada por separado y no prueba que el diálogo la haya causado.",
      "No se infiere comprensión, aceptación, recuerdo, veracidad, intención ni transmisión efectiva.",
      "Los eventos ambiguous, múltiples candidatos y órdenes empatados permanecen sin resolución automática.",
      "Los IDs de personajes y las cronologías son anotaciones de origen, no identidades o tiempos verificados independientemente.",
      "Una adquisición no encontrada en los datos suministrados puede estar anotada en otra parte o no haber sido registrada."
    ])
  });
}
