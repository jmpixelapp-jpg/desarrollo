import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativeSignalReport, NarrativeEventCandidate } from "./narrative-signal-analysis.js";
import type { MultilingualSentenceSegmentationReport } from "./multilingual-sentence-units.js";
import type { MultilingualPronounReferenceReport, PronounReferenceCandidate } from "./multilingual-pronoun-reference-candidates.js";
import type { NarrativeDialogueSpeakerCandidateReport, DialogueSpeakerCandidate } from "./narrative-dialogue-speaker-candidates.js";
import type { NarrativeEventEntityLinkReport, NarrativeEventEntityLink } from "./narrative-event-entity-linking.js";
import type { NarrativeTemporalRelationCandidateReport, NarrativeTemporalRelationCandidate } from "./narrative-temporal-relation-candidates.js";
import type { MultilingualCausalFragmentBridgeReport, CausalFragmentBridgeCandidate } from "./multilingual-causal-fragment-bridge.js";

export const MULTILINGUAL_DOCUMENT_READING_CONTEXT_VERSION = "0.1.0" as const;
export const MAX_DOCUMENT_READING_CONTEXT_EVENTS = 100_000;

export interface ReadingContextQuote {
  readonly candidateId: string;
  readonly quoteEvidence: TextEvidence;
  readonly contentEvidence: TextEvidence;
  readonly status: "quoted-speech-candidate-speaker-unresolved";
}

export interface ReadingContextTemporalLink {
  readonly relationId: string;
  readonly role: "reference-event" | "current-event";
  readonly relatedEventId: string;
  readonly relation: NarrativeTemporalRelationCandidate["relation"];
  readonly status: NarrativeTemporalRelationCandidate["status"];
  readonly referenceSelectionStatus: NarrativeTemporalRelationCandidate["referenceSelectionStatus"];
  readonly cueEvidence: TextEvidence;
}

export interface DocumentEventReadingDossier {
  readonly eventId: string;
  readonly sentenceIndex: number;
  readonly readingOrder: number;
  readonly evidence: TextEvidence;
  readonly contextBefore?: TextEvidence;
  readonly contextAfter?: TextEvidence;
  readonly eventKind: NarrativeEventCandidate["kind"];
  readonly eventStatus: NarrativeEventCandidate["status"];
  readonly predicateSignals: readonly TextEvidence[];
  readonly temporalSignals: readonly TextEvidence[];
  readonly negationSignals: readonly TextEvidence[];
  readonly modalitySignals: readonly TextEvidence[];
  readonly participantReferenceSignals: readonly TextEvidence[];
  readonly dialogueSignals: readonly TextEvidence[];
  readonly pronounReferences: readonly PronounReferenceCandidate[];
  readonly quotedDialogue: readonly ReadingContextQuote[];
  readonly speakerCandidates: readonly DialogueSpeakerCandidate[];
  readonly entityCooccurrences: readonly NarrativeEventEntityLink[];
  readonly temporalLinks: readonly ReadingContextTemporalLink[];
  readonly causalFragmentCandidates: readonly CausalFragmentBridgeCandidate[];
  readonly previousReadingEventId: string | null;
  readonly nextReadingEventId: string | null;
  readonly reviewSignals: readonly string[];
}

export interface MultilingualDocumentReadingContextReport {
  readonly version: typeof MULTILINGUAL_DOCUMENT_READING_CONTEXT_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: Exclude<DocumentSnapshot["language"], "und">;
  readonly dossiers: readonly DocumentEventReadingDossier[];
  readonly counts: Readonly<{
    events: number;
    eventsWithPronouns: number;
    eventsWithDialogue: number;
    eventsWithSpeakerCandidates: number;
    eventsWithEntityCooccurrences: number;
    eventsWithTemporalLinks: number;
    eventsWithCausalCandidates: number;
    eventsRequiringReview: number;
    unresolvedTemporalLinks: number;
    ambiguousPronounForms: number;
    ambiguousSpeakerCandidates: number;
  }>;
  readonly limitations: readonly string[];
}

function sameEvidence(a: TextEvidence, b: TextEvidence): boolean {
  return a.projectId === b.projectId && a.documentId === b.documentId &&
    a.revision === b.revision && a.start === b.start && a.end === b.end &&
    a.excerpt === b.excerpt;
}

function validateEvidence(snapshot: DocumentSnapshot, value: TextEvidence, label: string): void {
  if (!value || value.projectId !== snapshot.projectId ||
      value.documentId !== snapshot.documentId || value.revision !== snapshot.revision ||
      !Number.isSafeInteger(value.start) || !Number.isSafeInteger(value.end) ||
      value.start < 0 || value.end <= value.start || value.end > snapshot.text.length ||
      typeof value.excerpt !== "string" || value.excerpt.length !== value.end - value.start ||
      snapshot.text.slice(value.start, value.end) !== value.excerpt) {
    throw new RangeError(label + " no coincide exactamente con el snapshot documental.");
  }
}

function overlaps(a: TextEvidence, b: TextEvidence): boolean {
  return a.start < b.end && b.start < a.end;
}

function belongsToSnapshot<T extends { readonly projectId: string; readonly documentId: string; readonly revision: number }>(
  value: T, snapshot: DocumentSnapshot, label: string
): void {
  if (value.projectId !== snapshot.projectId || value.documentId !== snapshot.documentId ||
      value.revision !== snapshot.revision) {
    throw new RangeError(label + " pertenece a otro documento o revisión.");
  }
}

function copyEvidenceList(values: readonly { readonly evidence: TextEvidence }[]): readonly TextEvidence[] {
  return Object.freeze(values.map(value => Object.freeze({ ...value.evidence })));
}

/**
 * Builds a reviewable, event-centred reading of one complete source document.
 * It joins only evidence already emitted by the project's own analyzers. Reading
 * order is kept separate from narrative time, co-occurrence from character identity,
 * and connective cues from confirmed causal relations.
 */
export function buildMultilingualDocumentReadingContext(input: {
  readonly snapshot: DocumentSnapshot;
  readonly narrative: NarrativeSignalReport;
  readonly sentenceUnits: MultilingualSentenceSegmentationReport;
  readonly pronouns: MultilingualPronounReferenceReport;
  readonly quotes: readonly ReadingContextQuote[];
  readonly speakers: NarrativeDialogueSpeakerCandidateReport;
  readonly entityLinks: NarrativeEventEntityLinkReport;
  readonly temporal: NarrativeTemporalRelationCandidateReport;
  readonly causal: MultilingualCausalFragmentBridgeReport;
}): MultilingualDocumentReadingContextReport {
  if (!input || typeof input !== "object" || !input.snapshot) {
    throw new TypeError("Se requiere el snapshot y los informes del análisis documental.");
  }
  const { snapshot, narrative, sentenceUnits, pronouns, quotes, speakers, entityLinks, temporal, causal } = input;
  const language = snapshot.language;
  if (language === "und") throw new RangeError("La lectura contextual requiere uno de los 30 idiomas objetivo.");
  if (typeof snapshot.text !== "string" || snapshot.text.length > 2_000_000) {
    throw new RangeError("El texto debe ser una cadena de hasta 2.000.000 unidades UTF-16.");
  }
  belongsToSnapshot(narrative, snapshot, "narrative");
  belongsToSnapshot(sentenceUnits, snapshot, "sentenceUnits");
  belongsToSnapshot(pronouns, snapshot, "pronouns");
  belongsToSnapshot(speakers, snapshot, "speakers");
  belongsToSnapshot(entityLinks, snapshot, "entityLinks");
  // El informe temporal no incluye cabecera de snapshot; cada relación y sus tres spans
  // se validan individualmente contra este snapshot inmediatamente debajo.
  belongsToSnapshot(causal, snapshot, "causal");
  if (narrative.language !== language || sentenceUnits.language !== language ||
      pronouns.language !== language || speakers.language !== language ||
      entityLinks.version !== "0.3.0" || causal.language !== language) {
    throw new RangeError("Los informes no comparten el idioma y las versiones esperadas.");
  }
  if (!Array.isArray(quotes) || !Array.isArray(narrative.eventCandidates) ||
      narrative.eventCandidates.length > MAX_DOCUMENT_READING_CONTEXT_EVENTS) {
    throw new RangeError("La colección de acontecimientos o diálogos no es válida.");
  }

  const sentences = [...narrative.sentences].sort((a, b) =>
    a.evidence.start - b.evidence.start || a.evidence.end - b.evidence.end
  );
  const sentenceByIndex = new Map<number, (typeof sentences)[number]>();
  for (const sentence of sentences) {
    if (!Number.isSafeInteger(sentence.index) || sentence.index < 0 || sentenceByIndex.has(sentence.index)) {
      throw new RangeError("Los índices de oración deben ser enteros únicos.");
    }
    validateEvidence(snapshot, sentence.evidence, "narrative sentence");
    sentenceByIndex.set(sentence.index, sentence);
  }

  for (const unit of sentenceUnits.units) validateEvidence(snapshot, unit.evidence, "sentence unit");
  for (const candidate of pronouns.candidates) {
    validateEvidence(snapshot, candidate.evidence, "pronoun evidence");
    validateEvidence(snapshot, candidate.contextEvidence, "pronoun context");
  }
  for (const quote of quotes) {
    validateEvidence(snapshot, quote.quoteEvidence, "quoted dialogue");
    validateEvidence(snapshot, quote.contentEvidence, "quoted dialogue content");
    if (quote.contentEvidence.start < quote.quoteEvidence.start ||
        quote.contentEvidence.end > quote.quoteEvidence.end) {
      throw new RangeError("El contenido citado debe estar dentro del span de cita.");
    }
  }
  for (const candidate of speakers.candidates) {
    validateEvidence(snapshot, candidate.speakerMentionEvidence, "speaker mention");
    validateEvidence(snapshot, candidate.reportingVerbEvidence, "reporting verb");
    validateEvidence(snapshot, candidate.utteranceEvidence, "speaker utterance");
    validateEvidence(snapshot, candidate.sentenceEvidence, "speaker sentence");
  }
  for (const link of entityLinks.links) {
    validateEvidence(snapshot, link.eventEvidence, "entity-link event");
    validateEvidence(snapshot, link.mentionEvidence, "entity mention");
  }
  for (const relation of temporal.relations) {
    validateEvidence(snapshot, relation.cue.evidence, "temporal cue");
    validateEvidence(snapshot, relation.referenceEventEvidence, "temporal reference event");
    validateEvidence(snapshot, relation.currentEventEvidence, "temporal current event");
  }
  for (const candidate of causal.candidates) {
    validateEvidence(snapshot, candidate.connectiveEvidence, "causal connective");
    if (candidate.leftFragmentEvidence) validateEvidence(snapshot, candidate.leftFragmentEvidence, "left causal fragment");
    if (candidate.rightFragmentEvidence) validateEvidence(snapshot, candidate.rightFragmentEvidence, "right causal fragment");
    for (const item of [...candidate.leftVerbalFormEvidence, ...candidate.rightVerbalFormEvidence]) {
      validateEvidence(snapshot, item, "causal verbal-form candidate");
    }
  }

  const events = [...narrative.eventCandidates].sort((a, b) =>
    a.evidence.start - b.evidence.start || a.evidence.end - b.evidence.end || a.id.localeCompare(b.id)
  );
  const eventIds = new Set<string>();
  const eventSentencePositions = new Map<string, number>();
  for (const event of events) {
    if (!event || typeof event.id !== "string" || !event.id.trim() || eventIds.has(event.id)) {
      throw new RangeError("Los acontecimientos deben tener IDs únicos y no vacíos.");
    }
    eventIds.add(event.id);
    validateEvidence(snapshot, event.evidence, "event candidate");
    const sentence = sentenceByIndex.get(event.sentenceIndex);
    if (!sentence || event.evidence.start < sentence.evidence.start || event.evidence.end > sentence.evidence.end) {
      throw new RangeError("El acontecimiento debe pertenecer a la oración narrativa declarada.");
    }
    eventSentencePositions.set(event.id, sentence.evidence.start);
    for (const signal of [
      ...event.predicateSignals, ...event.temporalSignals, ...event.negationSignals,
      ...event.modalitySignals, ...event.participantReferenceSignals, ...event.dialogueSignals
    ]) validateEvidence(snapshot, signal.evidence, "event signal");
  }

  const entityLinksByEvent = new Map<string, NarrativeEventEntityLink[]>();
  for (const link of entityLinks.links) {
    const event = events.find(item => item.id === link.eventId);
    if (!event || !sameEvidence(event.evidence, link.eventEvidence)) {
      throw new RangeError("El enlace de entidad debe apuntar al acontecimiento y evidencia exactos.");
    }
    const bucket = entityLinksByEvent.get(link.eventId) ?? [];
    bucket.push(link);
    entityLinksByEvent.set(link.eventId, bucket);
  }

  const temporalByEvent = new Map<string, ReadingContextTemporalLink[]>();
  let unresolvedTemporalLinks = 0;
  const addTemporal = (eventId: string, link: ReadingContextTemporalLink) => {
    const bucket = temporalByEvent.get(eventId) ?? [];
    bucket.push(link);
    temporalByEvent.set(eventId, bucket);
  };
  const temporalIds = new Set<string>();
  for (const relation of temporal.relations) {
    if (temporalIds.has(relation.id)) throw new RangeError("ID temporal duplicado.");
    temporalIds.add(relation.id);
    const referenceEvent = events.find(item => item.id === relation.referenceEventId);
    const currentEvent = events.find(item => item.id === relation.currentEventId);
    if (!referenceEvent || !currentEvent ||
        !sameEvidence(referenceEvent.evidence, relation.referenceEventEvidence) ||
        !sameEvidence(currentEvent.evidence, relation.currentEventEvidence)) {
      throw new RangeError("La relación temporal debe apuntar a dos acontecimientos del mismo escrito.");
    }
    if (relation.relation === "unresolved" || relation.status === "ambiguous" ||
        relation.referenceSelectionStatus === "ambiguous") unresolvedTemporalLinks += 1;
    addTemporal(relation.referenceEventId, Object.freeze({
      relationId: relation.id, role: "reference-event", relatedEventId: relation.currentEventId,
      relation: relation.relation, status: relation.status,
      referenceSelectionStatus: relation.referenceSelectionStatus,
      cueEvidence: Object.freeze({ ...relation.cue.evidence })
    }));
    addTemporal(relation.currentEventId, Object.freeze({
      relationId: relation.id, role: "current-event", relatedEventId: relation.referenceEventId,
      relation: relation.relation, status: relation.status,
      referenceSelectionStatus: relation.referenceSelectionStatus,
      cueEvidence: Object.freeze({ ...relation.cue.evidence })
    }));
  }

  const dossierList: DocumentEventReadingDossier[] = [];
  for (let index = 0; index < events.length; index += 1) {
    const event = events[index]!;
    const sentencePosition = sentences.findIndex(item => item.index === event.sentenceIndex);
    const sentence = sentences[sentencePosition]!;
    const previousSentence = sentencePosition > 0 ? sentences[sentencePosition - 1] : undefined;
    const nextSentence = sentencePosition + 1 < sentences.length ? sentences[sentencePosition + 1] : undefined;
    const pronounItems = pronouns.candidates.filter(item => overlaps(item.contextEvidence, event.evidence));
    const quoteItems = quotes.filter(item => overlaps(item.quoteEvidence, event.evidence));
    const speakerItems = speakers.candidates.filter(item => item.sentenceIndex === event.sentenceIndex);
    const temporalItems = (temporalByEvent.get(event.id) ?? []).sort((a, b) =>
      a.cueEvidence.start - b.cueEvidence.start || a.relationId.localeCompare(b.relationId)
    );
    const causalItems = causal.candidates.filter(item =>
      overlaps(item.connectiveEvidence, event.evidence) ||
      (item.leftFragmentEvidence !== undefined && overlaps(item.leftFragmentEvidence, event.evidence)) ||
      (item.rightFragmentEvidence !== undefined && overlaps(item.rightFragmentEvidence, event.evidence))
    );
    const entityItems = entityLinksByEvent.get(event.id) ?? [];
    const reviewSignals: string[] = [];
    if (event.status !== "candidate") reviewSignals.push("event-interpretation-not-confirmed");
    if (pronounItems.length > 0) reviewSignals.push("pronoun-antecedents-require-contextual-resolution");
    if (pronounItems.some(item => item.matchContext === "word-internal-context-required")) {
      reviewSignals.push("pronoun-word-internal-use-requires-review");
    }
    if (speakerItems.some(item => item.status === "ambiguous")) reviewSignals.push("dialogue-speaker-ambiguous");
    if (temporalItems.some(item => item.status === "ambiguous" ||
        item.referenceSelectionStatus === "ambiguous" || item.relation === "unresolved")) {
      reviewSignals.push("temporal-reference-unresolved");
    }
    if (causalItems.some(item => item.status !== "two-sided-surface-verb-candidates")) {
      reviewSignals.push("causal-fragment-incomplete-or-unresolved");
    }
    if (entityItems.some(item => item.status === "ambiguous")) reviewSignals.push("entity-cooccurrence-ambiguous");
    dossierList.push(Object.freeze({
      eventId: event.id,
      sentenceIndex: event.sentenceIndex,
      readingOrder: index + 1,
      evidence: Object.freeze({ ...event.evidence }),
      ...(previousSentence ? { contextBefore: Object.freeze({ ...previousSentence.evidence }) } : {}),
      ...(nextSentence ? { contextAfter: Object.freeze({ ...nextSentence.evidence }) } : {}),
      eventKind: event.kind,
      eventStatus: event.status,
      predicateSignals: copyEvidenceList(event.predicateSignals),
      temporalSignals: copyEvidenceList(event.temporalSignals),
      negationSignals: copyEvidenceList(event.negationSignals),
      modalitySignals: copyEvidenceList(event.modalitySignals),
      participantReferenceSignals: copyEvidenceList(event.participantReferenceSignals),
      dialogueSignals: copyEvidenceList(event.dialogueSignals),
      pronounReferences: Object.freeze(pronounItems.map(item => Object.freeze({ ...item }))),
      quotedDialogue: Object.freeze(quoteItems.map(item => Object.freeze({
        candidateId: item.candidateId,
        quoteEvidence: Object.freeze({ ...item.quoteEvidence }),
        contentEvidence: Object.freeze({ ...item.contentEvidence }),
        status: item.status
      }))),
      speakerCandidates: Object.freeze(speakerItems.map(item => Object.freeze({ ...item }))),
      entityCooccurrences: Object.freeze(entityItems.map(item => Object.freeze({ ...item }))),
      temporalLinks: Object.freeze(temporalItems),
      causalFragmentCandidates: Object.freeze(causalItems.map(item => Object.freeze({ ...item }))),
      previousReadingEventId: index > 0 ? events[index - 1]!.id : null,
      nextReadingEventId: index + 1 < events.length ? events[index + 1]!.id : null,
      reviewSignals: Object.freeze([...new Set(reviewSignals)].sort())
    }));
  }

  const count = (predicate: (item: DocumentEventReadingDossier) => boolean) =>
    dossierList.filter(predicate).length;
  const report = Object.freeze({
    version: MULTILINGUAL_DOCUMENT_READING_CONTEXT_VERSION,
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    language,
    dossiers: Object.freeze(dossierList),
    counts: Object.freeze({
      events: dossierList.length,
      eventsWithPronouns: count(item => item.pronounReferences.length > 0),
      eventsWithDialogue: count(item => item.quotedDialogue.length > 0 || item.dialogueSignals.length > 0),
      eventsWithSpeakerCandidates: count(item => item.speakerCandidates.length > 0),
      eventsWithEntityCooccurrences: count(item => item.entityCooccurrences.length > 0),
      eventsWithTemporalLinks: count(item => item.temporalLinks.length > 0),
      eventsWithCausalCandidates: count(item => item.causalFragmentCandidates.length > 0),
      eventsRequiringReview: count(item => item.reviewSignals.length > 0),
      unresolvedTemporalLinks,
      ambiguousPronounForms: dossierList.reduce((sum, item) =>
        sum + item.pronounReferences.filter(reference => reference.matchContext === "word-internal-context-required").length, 0),
      ambiguousSpeakerCandidates: dossierList.reduce((sum, item) =>
        sum + item.speakerCandidates.filter(candidate => candidate.status === "ambiguous").length, 0)
    }),
    limitations: Object.freeze([
      "La lectura contextual reúne señales y anotaciones existentes; no genera ni confirma una interpretación semántica completa.",
      "La oración anterior y posterior son contexto de lectura, no prueba de continuidad sintáctica, causal o temporal.",
      "El orden de lectura del documento se mantiene separado de la cronología narrativa.",
      "Las referencias pronominales conservan sus candidatos; no se resuelve antecedente ni identidad de personaje por proximidad.",
      "Los hablantes y citas permanecen como candidatos; no se infieren destinatarios, ironía, intención o voz narrativa.",
      "La coaparición de entidad y acontecimiento no establece agente, paciente, papel semántico ni identidad interdocumental.",
      "Los conectores y fragmentos causales no demuestran causa-efecto; requieren análisis semántico y revisión.",
      "Las relaciones temporales conservan su estado candidato/ambiguo y no crean fechas absolutas.",
      "Offsets y extractos usan unidades UTF-16 y se validan contra el snapshot y revisión exactos."
    ])
  });
  return report;
}
