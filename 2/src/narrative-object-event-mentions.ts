import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import { createTextEvidence, validateDocumentSnapshot, validateTextEvidence } from "./evidence.js";
import { normalizeProjectLookupKey } from "./project-unicode-view.js";
import {
  MAX_NARRATIVE_OBJECT_ID_UNITS,
  NARRATIVE_OBJECT_EVENT_KINDS,
  type NarrativeObjectEventKind,
  type NarrativeObjectEventCandidate,
  validateNarrativeObjectEventBatch
} from "./narrative-object-events.js";

export const NARRATIVE_OBJECT_EVENT_MENTION_EXTRACTOR_VERSION = "0.1.0";
export const NARRATIVE_OBJECT_CATALOG_ARTIFACT_CONTRACT_VERSION = "1.0.0" as const;
export const NARRATIVE_OBJECT_ACTION_LEXICON_ARTIFACT_CONTRACT_VERSION = "1.0.0" as const;
export const NARRATIVE_OBJECT_CONTEXT_MARKERS_ARTIFACT_CONTRACT_VERSION = "1.0.0" as const;
export const NARRATIVE_OBJECT_EVENT_MENTION_DISCOVERIES_CONTRACT_VERSION = "1.0.0" as const;
export const NARRATIVE_OBJECT_EVENT_REVIEW_MODULE_VERSION = "0.1.0" as const;
export const NARRATIVE_OBJECT_EVENT_REVIEW_DECISIONS_CONTRACT_VERSION = "1.0.0" as const;
export const NARRATIVE_OBJECT_EVENT_REVIEW_RESULTS_CONTRACT_VERSION = "1.0.0" as const;
export const MAX_OBJECT_EVENT_REVIEW_DECISIONS = 5_000;
export const MAX_OBJECT_EVENT_REVIEW_METADATA_UNITS = 256;
export const MAX_OBJECT_EVENT_CONTEXT_MARKERS = 2_000;
export const MAX_OBJECT_CATALOG_ITEMS = 5_000;
export const MAX_OBJECT_NAME_FORMS = 10_000;
export const MAX_OBJECT_ACTION_LEXICON_ITEMS = 2_000;
export const MAX_OBJECT_EVENT_MENTION_CANDIDATES = 5_000;
export const MAX_OBJECT_ACTION_PHRASE_UNITS = 160;
export const MAX_OBJECT_NAME_UNITS = 160;

const REGEXP_SPECIAL_CHARACTERS = new Set([".", "*", "+", "?", "^", "$", "{", "}", "(", ")", "|", "[", "]", String.fromCharCode(92)]);
function escapePattern(value: string): string {
  const slash = String.fromCharCode(92);
  return [...value].map(character => REGEXP_SPECIAL_CHARACTERS.has(character) ? slash + character : character).join("");
}

function findLiteralPhraseMatches(text: string, phrase: string): Array<{ start: number; end: number; matched: string }> {
  const matcher = new RegExp(escapePattern(phrase), "giu");
  const matches: Array<{ start: number; end: number; matched: string }> = [];
  for (const match of text.matchAll(matcher)) {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    const before = start > 0 ? Array.from(text.slice(0, start)).at(-1) : undefined;
    const after = end < text.length ? Array.from(text.slice(end))[0] : undefined;
    if ((before !== undefined && /[\p{L}\p{M}\p{N}_]/u.test(before)) ||
        (after !== undefined && /[\p{L}\p{M}\p{N}_]/u.test(after))) continue;
    matches.push({ start, end, matched: match[0] });
  }
  return matches;
}

export interface NarrativeObjectCatalogEntry {
  readonly projectId: string;
  readonly id: string;
  readonly canonicalName: string;
  readonly aliases?: readonly string[];
}

export interface NarrativeObjectActionLexiconEntry {
  readonly phrase: string;
  readonly eventKind: NarrativeObjectEventKind;
}

export type NarrativeObjectContextMarkerKind = "negation" | "modality" | "conditional" | "reported";

export interface NarrativeObjectContextMarkerEntry {
  readonly phrase: string;
  readonly kind: NarrativeObjectContextMarkerKind;
}

export interface NarrativeObjectCatalogArtifactPayload {
  readonly contractVersion: typeof NARRATIVE_OBJECT_CATALOG_ARTIFACT_CONTRACT_VERSION;
  readonly objects: readonly NarrativeObjectCatalogEntry[];
}

export interface NarrativeObjectActionLexiconArtifactPayload {
  readonly contractVersion: typeof NARRATIVE_OBJECT_ACTION_LEXICON_ARTIFACT_CONTRACT_VERSION;
  readonly entries: readonly NarrativeObjectActionLexiconEntry[];
}

export interface NarrativeObjectContextMarkersArtifactPayload {
  readonly contractVersion: typeof NARRATIVE_OBJECT_CONTEXT_MARKERS_ARTIFACT_CONTRACT_VERSION;
  readonly markers: readonly NarrativeObjectContextMarkerEntry[];
}

export interface NarrativeObjectEventMentionCandidate {
  readonly candidateId: string;
  readonly objectId: string;
  readonly objectName: string;
  readonly actionPhrase: string;
  readonly eventKind: NarrativeObjectEventKind;
  readonly textOrder: number;
  readonly status: "review-required" | "ambiguous";
  readonly evidence: TextEvidence & { readonly projectId: string };
  readonly limitations: readonly string[];
  readonly contextFlags: readonly NarrativeObjectContextMarkerKind[];
  readonly contextEvidence: readonly { readonly kind: NarrativeObjectContextMarkerKind; readonly phrase: string; readonly start: number; readonly end: number; readonly excerpt: string }[];
  readonly localPolarityHint: "unmarked" | "negated" | "uncertain";
}

export interface NarrativeObjectEventMentionDiscovery {
  readonly extractorVersion: typeof NARRATIVE_OBJECT_EVENT_MENTION_EXTRACTOR_VERSION;
  readonly status: "complete" | "partial";
  readonly candidates: readonly NarrativeObjectEventMentionCandidate[];
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly processedSentences: number;
}

export interface NarrativeObjectEventMentionDiscoveryDocument {
  readonly documentId: string;
  readonly revision: number;
  readonly discovery: NarrativeObjectEventMentionDiscovery;
}

export interface NarrativeObjectEventMentionDiscoveriesArtifactPayload {
  readonly contractVersion: typeof NARRATIVE_OBJECT_EVENT_MENTION_DISCOVERIES_CONTRACT_VERSION;
  readonly documents: readonly NarrativeObjectEventMentionDiscoveryDocument[];
}

/** Detecta coocurrencias literales; deliberadamente no las eleva a eventos confirmados. */
export function discoverNarrativeObjectEventMentions(input: {
  readonly snapshot: DocumentSnapshot;
  readonly objects: readonly NarrativeObjectCatalogEntry[];
  readonly actionLexicon: readonly NarrativeObjectActionLexiconEntry[];
  /** Marcadores explícitos configurados por idioma; no se infieren desde el snapshot. */
  readonly contextMarkers?: readonly NarrativeObjectContextMarkerEntry[];
  readonly maxCandidates?: number;
}): NarrativeObjectEventMentionDiscovery {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  validateDocumentSnapshot(input.snapshot);
  const maxCandidates = input.maxCandidates ?? MAX_OBJECT_EVENT_MENTION_CANDIDATES;
  if (!Number.isSafeInteger(maxCandidates) || maxCandidates < 1 ||
      maxCandidates > MAX_OBJECT_EVENT_MENTION_CANDIDATES) {
    throw new RangeError("maxCandidates está fuera del límite permitido.");
  }
  if (!Array.isArray(input.objects) || input.objects.length > MAX_OBJECT_CATALOG_ITEMS) {
    throw new RangeError("El catálogo de objetos está fuera del límite permitido.");
  }
  if (!Array.isArray(input.actionLexicon) ||
      input.actionLexicon.length > MAX_OBJECT_ACTION_LEXICON_ITEMS) {
    throw new RangeError("El léxico de acciones está fuera del límite permitido.");
  }

  const objectIds = new Set<string>();
  const forms: Array<{ id: string; name: string }> = [];
  for (const object of input.objects) {
    if (!object || object.projectId !== input.snapshot.projectId ||
        typeof object.id !== "string" || !object.id.trim() ||
        object.id.length > MAX_NARRATIVE_OBJECT_ID_UNITS || objectIds.has(object.id)) {
      throw new Error("El catálogo contiene objetos inválidos, duplicados o de otro proyecto.");
    }
    objectIds.add(object.id);
    const names = [object.canonicalName, ...(object.aliases ?? [])];
    if (!Array.isArray(object.aliases ?? []) || (object.aliases?.length ?? 0) > 100) {
      throw new Error("El catálogo contiene demasiados alias.");
    }
    for (const name of names) {
      if (typeof name !== "string" || !name.trim() || name !== name.trim() ||
          name.length > MAX_OBJECT_NAME_UNITS || !/[\p{L}\p{N}]/u.test(name)) {
        throw new Error("Nombre o alias de objeto inválido.");
      }
      forms.push({ id: object.id, name });
      if (forms.length > MAX_OBJECT_NAME_FORMS) {
        throw new RangeError("El catálogo supera el máximo de formas nominales.");
      }
    }
  }

  const lexicon = input.actionLexicon.map(entry => {
    if (!entry || typeof entry.phrase !== "string" || !entry.phrase.trim() ||
        entry.phrase !== entry.phrase.trim() ||
        entry.phrase.length > MAX_OBJECT_ACTION_PHRASE_UNITS ||
        !(NARRATIVE_OBJECT_EVENT_KINDS as readonly unknown[]).includes(entry.eventKind)) {
      throw new Error("Entrada inválida en el léxico de acciones.");
    }
    return Object.freeze({ phrase: entry.phrase, eventKind: entry.eventKind });
  });
  const uniquePhrases = new Set(lexicon.map(item =>
    normalizeProjectLookupKey(item.phrase, { language: input.snapshot.language })
  ));
  if (uniquePhrases.size !== lexicon.length) {
    throw new Error("El léxico contiene frases de acción duplicadas.");
  }
  if (!Array.isArray(input.contextMarkers ?? []) || (input.contextMarkers?.length ?? 0) > MAX_OBJECT_EVENT_CONTEXT_MARKERS) {
    throw new RangeError("Los marcadores contextuales superan el máximo permitido.");
  }
  const contextMarkers = (input.contextMarkers ?? []).map(marker => {
    if (!marker || typeof marker.phrase !== "string" || !marker.phrase.trim() ||
        marker.phrase !== marker.phrase.trim() || marker.phrase.length > MAX_OBJECT_ACTION_PHRASE_UNITS ||
        !(["negation", "modality", "conditional", "reported"] as const).includes(marker.kind)) {
      throw new Error("Entrada inválida en los marcadores contextuales.");
    }
    return Object.freeze({ phrase: marker.phrase, kind: marker.kind });
  });
  const normalizedContextMarkers = new Set(contextMarkers.map(item =>
    item.kind + ":" + normalizeProjectLookupKey(item.phrase, { language: input.snapshot.language })
  ));
  if (normalizedContextMarkers.size !== contextMarkers.length) {
    throw new Error("Los marcadores contextuales contienen duplicados.");
  }

  const sentencePattern = /[^.!?。！？\n]+[.!?。！？]?/gu;
  const candidates: NarrativeObjectEventMentionCandidate[] = [];
  let processedSentences = 0;
  let truncated = false;

  for (const sentenceMatch of input.snapshot.text.matchAll(sentencePattern)) {
    const raw = sentenceMatch[0];
    const leading = raw.length - raw.trimStart().length;
    const trailing = raw.length - raw.trimEnd().length;
    const sentence = raw.slice(leading, raw.length - trailing);
    if (!sentence) continue;
    const sentenceStart = (sentenceMatch.index ?? 0) + leading;
    processedSentences += 1;

    const objectHits: Array<{ id: string; name: string; start: number; end: number }> = [];
    for (const form of forms) {
      for (const match of findLiteralPhraseMatches(sentence, form.name)) {
        const start = sentenceStart + match.start;
        objectHits.push({ id: form.id, name: match.matched, start, end: sentenceStart + match.end });
      }
    }
    const nonOverlappingObjectHits: typeof objectHits = [];
    for (const hit of objectHits.sort((a, b) =>
      (b.end - b.start) - (a.end - a.start) || a.start - b.start
    )) {
      const overlaps = nonOverlappingObjectHits.some(existing =>
        existing.id === hit.id && hit.start < existing.end && existing.start < hit.end
      );
      if (!overlaps) nonOverlappingObjectHits.push(hit);
    }
    objectHits.splice(0, objectHits.length, ...nonOverlappingObjectHits);

    const actionHits: Array<{ phrase: string; eventKind: NarrativeObjectEventKind; start: number; end: number }> = [];
    for (const action of lexicon) {
      for (const match of findLiteralPhraseMatches(sentence, action.phrase)) {
        const start = sentenceStart + match.start;
        actionHits.push({ phrase: match.matched, eventKind: action.eventKind, start, end: sentenceStart + match.end });
      }
    }
    if (objectHits.length === 0 || actionHits.length === 0) continue;

    const distinctObjects = [...new Set(objectHits.map(hit => hit.id))];
    const ambiguous = distinctObjects.length !== 1 || actionHits.length !== 1 ||
      distinctObjects.some(objectId => objectHits.filter(hit => hit.id === objectId).length > 1);
    for (const objectId of distinctObjects) {
      const objectMentions = objectHits.filter(hit => hit.id === objectId);
      for (const actionHit of actionHits) {
      if (candidates.length >= maxCandidates) {
        truncated = true;
        break;
      }
      // Ancla cada acción a la mención nominal más cercana. La proximidad solo
      // acota la evidencia; no demuestra una relación sintáctica objeto–verbo.
      const objectHit = [...objectMentions].sort((a, b) => {
        const distanceA = actionHit.start > a.end ? actionHit.start - a.end :
          a.start > actionHit.end ? a.start - actionHit.end : 0;
        const distanceB = actionHit.start > b.end ? actionHit.start - b.end :
          b.start > actionHit.end ? b.start - actionHit.end : 0;
        return distanceA - distanceB || a.start - b.start;
      })[0]!;
      const start = Math.min(objectHit.start, actionHit.start);
      const end = Math.max(objectHit.end, actionHit.end);
      const evidence = createTextEvidence(input.snapshot, start, end);
      // Contexto local conservador: solo marcadores explícitos antes de la acción,
      // después del último separador fuerte y dentro de una ventana acotada.
      const clauseStart = Math.max(
        sentence.lastIndexOf(",", Math.max(0, actionHit.start - sentenceStart - 1)),
        sentence.lastIndexOf(";", Math.max(0, actionHit.start - sentenceStart - 1)),
        sentence.lastIndexOf(":", Math.max(0, actionHit.start - sentenceStart - 1))
      ) + 1;
      const actionLocalStart = Math.max(clauseStart, actionHit.start - sentenceStart - 120);
      const actionContext = sentence.slice(actionLocalStart, actionHit.start - sentenceStart);
      const contextEvidence = contextMarkers.flatMap(marker =>
        findLiteralPhraseMatches(actionContext, marker.phrase).map(match => Object.freeze({
          kind: marker.kind,
          phrase: marker.phrase,
          start: sentenceStart + actionLocalStart + match.start,
          end: sentenceStart + actionLocalStart + match.end,
          excerpt: input.snapshot.text.slice(
            sentenceStart + actionLocalStart + match.start,
            sentenceStart + actionLocalStart + match.end
          )
        }))
      ).sort((a, b) => a.start - b.start || a.end - b.end || a.kind.localeCompare(b.kind));
      const contextFlags = [...new Set(contextEvidence.map(item => item.kind))];
      // Local cue only: it is not a syntactic scope decision.
      const localPolarityHint = contextFlags.includes("negation")
        ? "negated" as const
        : contextFlags.length > 0 ? "uncertain" as const : "unmarked" as const;
      const candidateStatus = ambiguous || contextFlags.length > 0 ? "ambiguous" : "review-required";
      candidates.push(Object.freeze({
        candidateId: "object-event-mention:" + JSON.stringify([
          input.snapshot.projectId, input.snapshot.documentId, input.snapshot.revision,
          objectId, start, end, actionHit.start, actionHit.end, actionHit.eventKind
        ]),
        objectId,
        objectName: objectHit.name,
        actionPhrase: actionHit.phrase,
        eventKind: actionHit.eventKind,
        textOrder: start,
        status: candidateStatus,
        evidence: Object.freeze({ ...evidence, projectId: input.snapshot.projectId }),
        contextFlags: Object.freeze(contextFlags),
        contextEvidence: Object.freeze(contextEvidence),
        localPolarityHint,
        limitations: Object.freeze([
          "La coocurrencia en una oración no demuestra por sí sola que la acción recaiga sobre el objeto.",
          "Los marcadores contextuales son alertas locales; no constituyen análisis sintáctico ni resolución completa de su alcance.",
          "No se resuelven ironía, metáfora, citas, recuerdos ni atribución del agente salvo mediante revisión externa.",
          "El orden textual no equivale a cronología narrativa.",
          "No se infieren poseedores, ubicaciones, transferencias, pérdida ni causalidad."
        ])
      }));
      }
      if (truncated) break;
    }
    if (truncated) break;
  }

  candidates.sort((a, b) => a.textOrder - b.textOrder || a.candidateId.localeCompare(b.candidateId));
  return Object.freeze({
    extractorVersion: NARRATIVE_OBJECT_EVENT_MENTION_EXTRACTOR_VERSION,
    status: truncated ? "partial" : "complete",
    candidates: Object.freeze(candidates),
    warnings: Object.freeze(truncated
      ? ["Se alcanzó maxCandidates; quedan coincidencias sin procesar."]
      : []),
    omissions: Object.freeze(truncated
      ? ["No se calculó la cantidad exacta de coincidencias omitidas."]
      : []),
    processedSentences
  });
}


export interface NarrativeObjectEventReviewDecision {
  readonly candidateId: string;
  readonly outcome: "confirmed" | "rejected";
  readonly timelineId?: string;
  readonly chronologyOrder?: number;
  readonly holderCharacterId?: string;
  readonly locationId?: string;
  readonly fromHolderCharacterId?: string;
  readonly toHolderCharacterId?: string;
  readonly fromLocationId?: string;
  readonly toLocationId?: string;
}

export interface NarrativeObjectEventReviewResult {
  readonly batch: ReturnType<typeof validateNarrativeObjectEventBatch>;
  readonly confirmedCount: number;
  readonly rejectedCount: number;
  readonly pendingCount: number;
  readonly rejectedCandidateIds: readonly string[];
  readonly pendingCandidateIds: readonly string[];
  readonly discoveryStatus: "complete" | "partial";
  readonly discoveryWarnings: readonly string[];
  readonly discoveryOmissions: readonly string[];
}

export interface NarrativeObjectEventReviewDecisionDocument {
  readonly documentId: string;
  readonly revision: number;
  readonly decisions: readonly NarrativeObjectEventReviewDecision[];
}

export interface NarrativeObjectEventReviewDecisionsArtifactPayload {
  readonly contractVersion: typeof NARRATIVE_OBJECT_EVENT_REVIEW_DECISIONS_CONTRACT_VERSION;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly documents: readonly NarrativeObjectEventReviewDecisionDocument[];
}

export interface NarrativeObjectEventReviewDocumentOutput {
  readonly documentId: string;
  readonly revision: number;
  readonly decisions: readonly NarrativeObjectEventReviewDecision[];
  readonly review: NarrativeObjectEventReviewResult;
}

export interface NarrativeObjectEventReviewResultsArtifactPayload {
  readonly contractVersion: typeof NARRATIVE_OBJECT_EVENT_REVIEW_RESULTS_CONTRACT_VERSION;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly documents: readonly NarrativeObjectEventReviewDocumentOutput[];
}

function stableConfirmedEventId(candidateId: string): string {
  let hash = 2166136261;
  for (let index = 0; index < candidateId.length; index += 1) {
    hash ^= candidateId.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return "reviewed-object-event:" + (hash >>> 0).toString(16).padStart(8, "0");
}

/**
 * Solo una decisión explícita de revisión puede promover una mención a evento.
 * La función exige cronología y roles de transferencia/movimiento cuando aplican.
 */
export function reviewNarrativeObjectEventMentions(input: {
  readonly snapshot: DocumentSnapshot;
  readonly discovery: NarrativeObjectEventMentionDiscovery;
  readonly decisions: readonly NarrativeObjectEventReviewDecision[];
}): NarrativeObjectEventReviewResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  validateDocumentSnapshot(input.snapshot);
  if (!input.discovery || input.discovery.extractorVersion !== NARRATIVE_OBJECT_EVENT_MENTION_EXTRACTOR_VERSION ||
      (input.discovery.status !== "complete" && input.discovery.status !== "partial") ||
      !Array.isArray(input.discovery.candidates) ||
      input.discovery.candidates.length > MAX_OBJECT_EVENT_MENTION_CANDIDATES ||
      !Array.isArray(input.discovery.warnings) ||
      !Array.isArray(input.discovery.omissions) ||
      !Array.isArray(input.decisions)) {
    throw new Error("Descubrimiento o decisiones de revisión incompatibles.");
  }
  const candidates = new Map<string, NarrativeObjectEventMentionCandidate>();
  for (const candidate of input.discovery.candidates) {
    if (!candidate || typeof candidate !== "object" ||
        typeof candidate.candidateId !== "string" || !candidate.candidateId.trim() ||
        candidates.has(candidate.candidateId) ||
        typeof candidate.objectId !== "string" || !candidate.objectId.trim() ||
        !(NARRATIVE_OBJECT_EVENT_KINDS as readonly unknown[]).includes(candidate.eventKind) ||
        (candidate.status !== "review-required" && candidate.status !== "ambiguous") ||
        !Array.isArray(candidate.contextFlags) ||
        candidate.contextFlags.some((flag: unknown) => typeof flag !== "string" || !(["negation", "modality", "conditional", "reported"] as const).includes(flag as NarrativeObjectContextMarkerKind)) ||
        candidate.evidence?.projectId !== input.snapshot.projectId) {
      throw new Error("El descubrimiento contiene candidatos inválidos o duplicados.");
    }
    validateTextEvidence(input.snapshot, candidate.evidence);
    candidates.set(candidate.candidateId, candidate);
  }
  const seen = new Set<string>();
  const events: NarrativeObjectEventCandidate[] = [];
  const rejectedCandidateIds: string[] = [];

  for (const decision of input.decisions) {
    if (!decision || typeof decision.candidateId !== "string" ||
        !candidates.has(decision.candidateId) || seen.has(decision.candidateId)) {
      throw new Error("La revisión contiene un candidato desconocido o decisiones duplicadas.");
    }
    seen.add(decision.candidateId);
    if (decision.outcome === "rejected") {
      rejectedCandidateIds.push(decision.candidateId);
      continue;
    }
    if (decision.outcome !== "confirmed") {
      throw new Error("Resultado de revisión desconocido.");
    }
    const candidate = candidates.get(decision.candidateId)!;
    if (candidate.status !== "review-required") {
      throw new Error("Un candidato ambiguo no puede promoverse; requiere desambiguación previa.");
    }
    if (typeof decision.timelineId !== "string" || !decision.timelineId.trim() ||
        decision.timelineId.length > MAX_NARRATIVE_OBJECT_ID_UNITS ||
        !Number.isSafeInteger(decision.chronologyOrder) || decision.chronologyOrder! < 0) {
      throw new Error("Confirmar un evento requiere timelineId y chronologyOrder explícitos.");
    }
    const event: NarrativeObjectEventCandidate = {
      eventId: stableConfirmedEventId(candidate.candidateId),
      objectId: candidate.objectId,
      timelineId: decision.timelineId,
      chronologyOrder: decision.chronologyOrder!,
      status: "supported",
      eventKind: candidate.eventKind,
      ...(decision.holderCharacterId === undefined ? {} : { holderCharacterId: decision.holderCharacterId }),
      ...(decision.locationId === undefined ? {} : { locationId: decision.locationId }),
      ...(decision.fromHolderCharacterId === undefined ? {} : { fromHolderCharacterId: decision.fromHolderCharacterId }),
      ...(decision.toHolderCharacterId === undefined ? {} : { toHolderCharacterId: decision.toHolderCharacterId }),
      ...(decision.fromLocationId === undefined ? {} : { fromLocationId: decision.fromLocationId }),
      ...(decision.toLocationId === undefined ? {} : { toLocationId: decision.toLocationId }),
      evidence: candidate.evidence
    };
    events.push(event);
  }

  const batch = validateNarrativeObjectEventBatch({
    snapshot: input.snapshot,
    events
  });
  const pendingCandidateIds = input.discovery.candidates
    .filter(candidate => !seen.has(candidate.candidateId))
    .map(candidate => candidate.candidateId);
  return Object.freeze({
    batch,
    confirmedCount: batch.supportedCount,
    rejectedCount: rejectedCandidateIds.length,
    pendingCount: pendingCandidateIds.length,
    rejectedCandidateIds: Object.freeze(rejectedCandidateIds),
    pendingCandidateIds: Object.freeze(pendingCandidateIds),
    discoveryStatus: input.discovery.status,
    discoveryWarnings: Object.freeze([...input.discovery.warnings]),
    discoveryOmissions: Object.freeze([...input.discovery.omissions])
  });
}
