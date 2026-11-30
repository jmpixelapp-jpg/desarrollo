import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import { createTextEvidence, validateDocumentSnapshot } from "./evidence.js";
import {
  MAX_NARRATIVE_OBJECT_ID_UNITS,
  NARRATIVE_OBJECT_EVENT_KINDS,
  type NarrativeObjectEventKind
} from "./narrative-object-events.js";

export const NARRATIVE_OBJECT_EVENT_MENTION_EXTRACTOR_VERSION = "0.1.0";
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
    if ((before !== undefined && /[\\p{L}\\p{M}\\p{N}_]/u.test(before)) ||
        (after !== undefined && /[\\p{L}\\p{M}\\p{N}_]/u.test(after))) continue;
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
}

export interface NarrativeObjectEventMentionDiscovery {
  readonly extractorVersion: typeof NARRATIVE_OBJECT_EVENT_MENTION_EXTRACTOR_VERSION;
  readonly status: "complete" | "partial";
  readonly candidates: readonly NarrativeObjectEventMentionCandidate[];
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly processedSentences: number;
}

/** Detecta coocurrencias literales; deliberadamente no las eleva a eventos confirmados. */
export function discoverNarrativeObjectEventMentions(input: {
  readonly snapshot: DocumentSnapshot;
  readonly objects: readonly NarrativeObjectCatalogEntry[];
  readonly actionLexicon: readonly NarrativeObjectActionLexiconEntry[];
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
  const uniquePhrases = new Set(lexicon.map(item => item.phrase.normalize("NFC").toLocaleLowerCase()));
  if (uniquePhrases.size !== lexicon.length) {
    throw new Error("El léxico contiene frases de acción duplicadas.");
  }

  const sentencePattern = /[^.!?。！？\\n]+[.!?。！？]?/gu;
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
      const escaped = escapePattern(form.name);
      const matcher = new RegExp("(?<![\\p{L}\\p{M}\\p{N}_])" + escaped +
        "(?![\\p{L}\\p{M}\\p{N}_])", "giu");
      for (const match of sentence.matchAll(matcher)) {
        const start = sentenceStart + (match.index ?? 0);
        objectHits.push({ id: form.id, name: match[0], start, end: start + match[0].length });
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
      const escaped = escapePattern(action.phrase);
      const matcher = new RegExp("(?<![\\p{L}\\p{M}\\p{N}_])" + escaped +
        "(?![\\p{L}\\p{M}\\p{N}_])", "giu");
      for (const match of sentence.matchAll(matcher)) {
        const start = sentenceStart + (match.index ?? 0);
        actionHits.push({ phrase: match[0], eventKind: action.eventKind, start, end: start + match[0].length });
      }
    }
    if (objectHits.length === 0 || actionHits.length === 0) continue;

    const distinctObjects = [...new Set(objectHits.map(hit => hit.id))];
    const ambiguous = distinctObjects.length !== 1 || actionHits.length !== 1;
    for (const objectId of distinctObjects) {
      if (candidates.length >= maxCandidates) {
        truncated = true;
        break;
      }
      const objectHit = objectHits.find(hit => hit.id === objectId)!;
      const actionHit = actionHits[0]!;
      const start = Math.min(objectHit.start, actionHit.start);
      const end = Math.max(objectHit.end, actionHit.end);
      const evidence = createTextEvidence(input.snapshot, start, end);
      candidates.push(Object.freeze({
        candidateId: "object-event-mention:" + JSON.stringify([
          input.snapshot.projectId, input.snapshot.documentId, input.snapshot.revision,
          objectId, start, end, actionHit.eventKind
        ]),
        objectId,
        objectName: objectHit.name,
        actionPhrase: actionHit.phrase,
        eventKind: actionHit.eventKind,
        textOrder: start,
        status: ambiguous ? "ambiguous" : "review-required",
        evidence: Object.freeze({ ...evidence, projectId: input.snapshot.projectId }),
        limitations: Object.freeze([
          "La coocurrencia en una oración no demuestra por sí sola que la acción recaiga sobre el objeto.",
          "No se resuelven negación, modalidad, ironía, metáfora, citas, recuerdos ni atribución del agente.",
          "El orden textual no equivale a cronología narrativa.",
          "No se infieren poseedores, ubicaciones, transferencias, pérdida ni causalidad."
        ])
      }));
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
