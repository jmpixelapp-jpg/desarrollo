import { createHash } from "node:crypto";
import type { DocumentSnapshot, EngineLanguage, TextEvidence } from "./contracts.js";
import { analyzeMultilingualTextIntegrity } from "./multilingual-text-integrity.js";
import { segmentMultilingualSentenceUnits } from "./multilingual-sentence-units.js";
import { proposeMultilingualClauseFragments } from "./multilingual-clause-fragment-candidates.js";
import { scanMultilingualConnectiveCandidates } from "./multilingual-connective-candidates.js";
import { scanMultilingualNegationCandidates } from "./multilingual-negation-candidates.js";
import { scanMultilingualModalityCandidates } from "./multilingual-modality-candidates.js";
import { scanMultilingualVerbalFormCandidates } from "./multilingual-verbal-form-candidates.js";
import { scanMultilingualDialogueAttributionCandidates, type MultilingualDialogueAttributionReport } from "./multilingual-dialogue-attribution-candidates.js";
import { scanMultilingualPronounReferenceCandidates, type MultilingualPronounReferenceReport } from "./multilingual-pronoun-reference-candidates.js";
import { analyzeNarrativeSignals, type NarrativeSignalReport } from "./narrative-signal-analysis.js";
import { identifyNarrativeTemporalRelationCandidates, type NarrativeTemporalRelationCandidateReport } from "./narrative-temporal-relation-candidates.js";
import { linkNarrativeEventEntities, type NarrativeEventEntityMention, type NarrativeEventEntityLinkReport } from "./narrative-event-entity-linking.js";
import { buildNarrativeEventContextGraph, type NarrativeEventContextGraphReport } from "./narrative-event-context-graph.js";
import { bridgeMultilingualCausalFragments, type MultilingualCausalFragmentBridgeReport } from "./multilingual-causal-fragment-bridge.js";
import { proposeNarrativeDialogueSpeakers, type NarrativeDialogueSpeakerCandidateReport } from "./narrative-dialogue-speaker-candidates.js";
import { compareDialogueSpeakerWithPronounCandidates, type NarrativeDialogueReferenceContextReport } from "./narrative-dialogue-reference-context.js";
import type { NarrativePronounReference } from "./narrative-pronoun-antecedent-adapter.js";
import { buildMultilingualAnnotationCompletionQueue, buildMultilingualDocumentInterpretationLedger, type MultilingualAnnotationCompletionQueue, type MultilingualDocumentInterpretationLedger } from "./multilingual-document-interpretation-ledger.js";
import type { MultilingualClauseGraphReport } from "./multilingual-clause-graph-audit.js";
import type { PropositionEntityBridgeReport } from "./multilingual-proposition-entity-bridge.js";
import type { MultilingualPropositionFrameIntegrationReport } from "./multilingual-proposition-frame-integration.js";
import type { MultilingualEventParticipantBridgeReport } from "./multilingual-event-participant-bridge.js";
import type { MultilingualEventFrameConcordanceReport } from "./multilingual-event-frame-concordance.js";
import { buildMultilingualDocumentReadingContext, type MultilingualDocumentReadingContextReport } from "./multilingual-document-reading-context.js";
import { selectNarrativeNeuralSequenceEngineForDocument, type NarrativeNeuralSequenceEngine, type NarrativeNeuralSequenceMemoryState } from "./narrative-neural-sequence-engine.js";
import { classifyNarrativeEvidenceWithSequenceEngine, type NarrativeNeuralSequenceEvidenceReport, type NarrativeNeuralSequenceEvidenceUnit } from "./narrative-neural-sequence-evidence-adapter.js";

export const MULTILINGUAL_DOCUMENT_UNDERSTANDING_VERSION = "0.1.0" as const;
export const MAX_MULTILINGUAL_DOCUMENT_UNDERSTANDING_UNITS = 2_000_000;

type SupportedLanguage = Exclude<EngineLanguage, "und">;

export interface QuotedDialogueCandidate {
  readonly candidateId: string;
  readonly language: SupportedLanguage;
  readonly quoteKind: "paired" | "symmetric";
  readonly quoteEvidence: TextEvidence;
  readonly contentEvidence: TextEvidence;
  readonly status: "quoted-speech-candidate-speaker-unresolved";
}

export interface EventLikeSentenceCandidate {
  readonly unitId: string;
  readonly sentenceEvidence: TextEvidence;
  readonly verbalCues: readonly TextEvidence[];
  readonly status: "verb-bearing-unit-not-confirmed-event";
}

export interface MultilingualDocumentSemanticAnnotations {
  readonly clauseGraph: MultilingualClauseGraphReport;
  readonly entities: PropositionEntityBridgeReport;
  readonly propositionFrames: MultilingualPropositionFrameIntegrationReport;
  readonly eventParticipants: MultilingualEventParticipantBridgeReport;
  readonly concordance: MultilingualEventFrameConcordanceReport;
}

export interface MultilingualDocumentUnderstandingOptions {
  readonly entityMentions?: readonly NarrativeEventEntityMention[];
  readonly pronounAntecedents?: readonly NarrativePronounReference[];
  readonly semanticAnnotations?: MultilingualDocumentSemanticAnnotations;
  /** RNN propio entrenado; sus predicciones son candidatas y nunca confirman hechos. */
  readonly neuralEngine?: NarrativeNeuralSequenceEngine;
  /** Optional pool: prefers the external specialist for English and project model for other languages. */
  readonly neuralEngines?: readonly NarrativeNeuralSequenceEngine[];
  /** Pass the previous chapter state; persist report.neuralMemoryState for the next chapter. */
  readonly neuralMemoryState?: NarrativeNeuralSequenceMemoryState;
}

export interface MultilingualDocumentUnderstandingReport {
  readonly version: typeof MULTILINGUAL_DOCUMENT_UNDERSTANDING_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: SupportedLanguage;
  readonly sourceFormat: DocumentSnapshot["sourceFormat"];
  readonly sourceTextSha256: string;
  readonly integrity: ReturnType<typeof analyzeMultilingualTextIntegrity>["data"];
  readonly sentenceUnits: ReturnType<typeof segmentMultilingualSentenceUnits>;
  readonly clauseFragments: ReturnType<typeof proposeMultilingualClauseFragments>;
  readonly connectives: ReturnType<typeof scanMultilingualConnectiveCandidates>;
  readonly negation: ReturnType<typeof scanMultilingualNegationCandidates>;
  readonly modality: ReturnType<typeof scanMultilingualModalityCandidates>;
  readonly verbalForms: ReturnType<typeof scanMultilingualVerbalFormCandidates>;
  readonly dialogues: Readonly<{
    candidates: readonly QuotedDialogueCandidate[];
    unmatchedOpeners: number;
    unmatchedClosers: number;
  }>;
  readonly dialogueAttribution: MultilingualDialogueAttributionReport;
  readonly pronounReferences: MultilingualPronounReferenceReport;
  readonly narrativeSignals: NarrativeSignalReport;
  readonly temporalRelations: NarrativeTemporalRelationCandidateReport;
  readonly eventEntityLinks: NarrativeEventEntityLinkReport;
  readonly eventContextGraph: NarrativeEventContextGraphReport;
  readonly readingContext: MultilingualDocumentReadingContextReport;
  readonly neuralEvidence?: NarrativeNeuralSequenceEvidenceReport;
  readonly neuralMemoryState?: NarrativeNeuralSequenceMemoryState;
  readonly causalFragments: MultilingualCausalFragmentBridgeReport;
  readonly dialogueSpeakers: NarrativeDialogueSpeakerCandidateReport;
  readonly dialogueReferenceContext: NarrativeDialogueReferenceContextReport;
  readonly interpretationLedger?: MultilingualDocumentInterpretationLedger;
  readonly annotationCompletionQueue?: MultilingualAnnotationCompletionQueue;
  readonly eventLikeSentences: readonly EventLikeSentenceCandidate[];
  readonly narrativeCueCounts: Readonly<{
    causal: number;
    temporal: number;
    conditional: number;
    concessive: number;
    purpose: number;
    coordination: number;
  }>;
  readonly counts: Readonly<{
    utf16Units: number;
    sentences: number;
    clauseBoundaryHypotheses: number;
    connectiveCandidates: number;
    negationCandidates: number;
    modalityCandidates: number;
    verbalFormCandidates: number;
    quotedDialogueCandidates: number;
    pronounReferenceCandidates: number;
    narrativeSentences: number;
    narrativeSignals: number;
    narrativeEventCandidates: number;
    temporalRelationCandidates: number;
    causalFragmentCandidates: number;
    eventEntityLinks: number;
    dialogueSpeakerCandidates: number;
    dialoguePronounContextMatches: number;
    annotatedPropositions: number;
    annotatedEntityMentions: number;
    annotatedEntities: number;
    annotatedEventParticipants: number;
    annotatedParticipantConcordances: number;
    annotatedOperatorPairs: number;
    fullyAnnotatedPropositions: number;
    propositionsWithMissingChannels: number;
    annotationCompletionTasks: number;
    unresolvedTemporalCues: number;
    ambiguousTemporalRelations: number;
    eventLikeSentences: number;
    integrityFindings: number;
    neuralEvidenceCandidates: number;
    neuralEvidenceAbstentions: number;
  }>;
  readonly interpretationStatus: "surface-evidence-collected-semantic-resolution-pending" | "audited-annotation-ledger-composed-review-pending";
  readonly limitations: readonly string[];
}

const LANGUAGES = new Set<SupportedLanguage>([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
]);

const QUOTE_PAIRS = new Map<string, string>([
  ["“", "”"], ["‘", "’"], ["«", "»"], ["„", "“"], ["‚", "‘"],
  ["「", "」"], ["『", "』"], ["《", "》"], ["〈", "〉"], ["‹", "›"]
]);
const SYMMETRIC_QUOTES = new Set(["\""]);

function evidence(snapshot: DocumentSnapshot, start: number, end: number): TextEvidence {
  return Object.freeze({
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    start,
    end,
    excerpt: snapshot.text.slice(start, end)
  });
}

/**
 * Finds only delimited quotation candidates. It deliberately does not assign
 * a speaker: quotation marks alone cannot establish who said the words.
 */
function extractQuotedDialogueCandidates(snapshot: DocumentSnapshot): {
  candidates: readonly QuotedDialogueCandidate[];
  unmatchedOpeners: number;
  unmatchedClosers: number;
} {
  const stack: Array<{ opener: string; closer: string; start: number; contentStart: number; kind: "paired" | "symmetric" }> = [];
  const candidates: QuotedDialogueCandidate[] = [];
  let unmatchedClosers = 0;

  for (let index = 0; index < snapshot.text.length;) {
    const point = snapshot.text.codePointAt(index);
    if (point === undefined) break;
    const character = String.fromCodePoint(point);
    const end = index + character.length;

    if (SYMMETRIC_QUOTES.has(character)) {
      const current = stack[stack.length - 1];
      if (current?.kind === "symmetric" && current.closer === character) {
        stack.pop();
        if (end > current.contentStart) {
          candidates.push(Object.freeze({
            candidateId: "quote:" + snapshot.language + ":" + current.start + ":" + end,
            language: snapshot.language as SupportedLanguage,
            quoteKind: "symmetric",
            quoteEvidence: evidence(snapshot, current.start, end),
            contentEvidence: evidence(snapshot, current.contentStart, index),
            status: "quoted-speech-candidate-speaker-unresolved"
          }));
        }
      } else {
        stack.push({ opener: character, closer: character, start: index, contentStart: end, kind: "symmetric" });
      }
    } else {
      const current = stack[stack.length - 1];
      // A closing glyph may also be a valid opener in another locale pair.
      // Prefer closing the active pair (e.g. German „...“) before opening.
      if (current && current.kind === "paired" && current.closer === character) {
        stack.pop();
        if (index > current.contentStart) {
          candidates.push(Object.freeze({
            candidateId: "quote:" + snapshot.language + ":" + current.start + ":" + end,
            language: snapshot.language as SupportedLanguage,
            quoteKind: "paired",
            quoteEvidence: evidence(snapshot, current.start, end),
            contentEvidence: evidence(snapshot, current.contentStart, index),
            status: "quoted-speech-candidate-speaker-unresolved"
          }));
        }
      } else if (QUOTE_PAIRS.has(character)) {
        stack.push({ opener: character, closer: QUOTE_PAIRS.get(character)!, start: index, contentStart: end, kind: "paired" });
      } else if ([...QUOTE_PAIRS.values()].includes(character)) {
        unmatchedClosers += 1;
      }
    }
    index = end;
  }

  candidates.sort((left, right) =>
    left.quoteEvidence.start - right.quoteEvidence.start ||
    left.quoteEvidence.end - right.quoteEvidence.end
  );
  return Object.freeze({
    candidates: Object.freeze(candidates),
    unmatchedOpeners: stack.length,
    unmatchedClosers
  });
}

function validateSnapshot(snapshot: DocumentSnapshot): asserts snapshot is DocumentSnapshot & { language: SupportedLanguage } {
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("El snapshot documental es obligatorio.");
  if (typeof snapshot.projectId !== "string" || !snapshot.projectId.trim()) throw new TypeError("projectId debe ser un texto no vacío.");
  if (typeof snapshot.documentId !== "string" || !snapshot.documentId.trim()) throw new TypeError("documentId debe ser un texto no vacío.");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) throw new TypeError("revision debe ser un entero no negativo.");
  if (typeof snapshot.text !== "string") throw new TypeError("text debe ser una cadena.");
  if (!LANGUAGES.has(snapshot.language as SupportedLanguage)) throw new RangeError("Se requiere uno de los 30 idiomas objetivo.");
  if (snapshot.text.length > MAX_MULTILINGUAL_DOCUMENT_UNDERSTANDING_UNITS) {
    throw new RangeError("El documento supera el límite de 2.000.000 unidades UTF-16.");
  }
}

/**
 * First integrated pass from an original, complete document. It composes the
 * existing 30-language surface scanners into one traceable per-document
 * result. Every signal remains a candidate; this function does not pretend
 * to resolve syntax, coreference, character identity, event roles, or meaning.
 */
export function understandMultilingualDocument(
  snapshot: DocumentSnapshot,
  options: MultilingualDocumentUnderstandingOptions = {}
): MultilingualDocumentUnderstandingReport {
  validateSnapshot(snapshot);
  if (!options || typeof options !== "object") throw new TypeError("Las opciones de comprensión deben ser un objeto.");
  const entityMentions = options.entityMentions ?? [];
  const pronounAntecedents = options.pronounAntecedents ?? [];
  if (!Array.isArray(entityMentions) || entityMentions.length > 10_000) {
    throw new RangeError("entityMentions debe contener hasta 10.000 menciones upstream.");
  }
  if (!Array.isArray(pronounAntecedents) || pronounAntecedents.length > 5_000) {
    throw new RangeError("pronounAntecedents debe contener hasta 5.000 referencias upstream.");
  }

  const integrityResult = analyzeMultilingualTextIntegrity({
    ...snapshot,
    requestId: "understanding:" + snapshot.projectId + ":" + snapshot.documentId + ":" + snapshot.revision
  });
  const sentenceUnits = segmentMultilingualSentenceUnits(snapshot);
  const connectives = scanMultilingualConnectiveCandidates(snapshot);
  const clauseFragments = proposeMultilingualClauseFragments(snapshot, { sentenceUnits, connectives });
  const negation = scanMultilingualNegationCandidates(snapshot);
  const modality = scanMultilingualModalityCandidates(snapshot);
  const verbalForms = scanMultilingualVerbalFormCandidates(snapshot);
  const dialogues = extractQuotedDialogueCandidates(snapshot);
  const dialogueAttribution = scanMultilingualDialogueAttributionCandidates({
    snapshot,
    quotes: dialogues.candidates,
    sentenceUnits
  });
  const pronounReferences = scanMultilingualPronounReferenceCandidates(snapshot, sentenceUnits);
  const narrativeSignals = analyzeNarrativeSignals({ requestId: snapshot.documentId, snapshot });
  const temporalRelations = identifyNarrativeTemporalRelationCandidates(narrativeSignals);
  const eventEntityLinks = linkNarrativeEventEntities({ report: narrativeSignals, entityMentions });
  const eventContextGraph = buildNarrativeEventContextGraph({
    projectId: snapshot.projectId, temporal: temporalRelations, entityLinks: eventEntityLinks
  });
  const causalFragments = bridgeMultilingualCausalFragments(snapshot);
  const dialogueSpeakers = proposeNarrativeDialogueSpeakers({
    snapshot, signalReport: narrativeSignals,
    entityMentions: entityMentions.map(mention => ({
      entityId: mention.entityId, entityKind: mention.entityKind,
      status: mention.status, evidence: mention.evidence
    }))
  });
  const dialogueReferenceContext = compareDialogueSpeakerWithPronounCandidates({
    snapshot, references: pronounAntecedents, speakerReport: dialogueSpeakers
  });
  // A ledger is composed only when all five upstream reports are explicitly supplied.
  // Its builder validates every report and evidence span against this exact snapshot.
  const interpretationLedger = options.semanticAnnotations === undefined
    ? undefined
    : buildMultilingualDocumentInterpretationLedger({
        snapshot,
        clauseGraph: options.semanticAnnotations.clauseGraph,
        entities: options.semanticAnnotations.entities,
        propositionFrames: options.semanticAnnotations.propositionFrames,
        eventParticipants: options.semanticAnnotations.eventParticipants,
        concordance: options.semanticAnnotations.concordance
      });
  const annotationCompletionQueue = interpretationLedger
    ? buildMultilingualAnnotationCompletionQueue(interpretationLedger)
    : undefined;

  // Both sentence units and verbal candidates are ordered by source offset.
  // Advance one cursor instead of rescanning every verb for every sentence.
  const eventLikeSentences: EventLikeSentenceCandidate[] = [];
  let verbalCursor = 0;
  for (const unit of sentenceUnits.units) {
    while (verbalCursor < verbalForms.candidates.length &&
      verbalForms.candidates[verbalCursor]!.evidence.end <= unit.evidence.start) {
      verbalCursor += 1;
    }
    const cues: TextEvidence[] = [];
    for (let index = verbalCursor; index < verbalForms.candidates.length; index += 1) {
      const candidate = verbalForms.candidates[index]!;
      if (candidate.evidence.start >= unit.evidence.end) break;
      if (candidate.evidence.end > unit.evidence.start) {
        cues.push(Object.freeze({ ...candidate.evidence }));
      }
    }
    if (cues.length > 0) {
      eventLikeSentences.push(Object.freeze({
        unitId: unit.unitId,
        sentenceEvidence: Object.freeze({ ...unit.evidence }),
        verbalCues: Object.freeze(cues),
        status: "verb-bearing-unit-not-confirmed-event"
      }));
    }
  }

  const readingContext = buildMultilingualDocumentReadingContext({
    snapshot,
    narrative: narrativeSignals,
    sentenceUnits,
    pronouns: pronounReferences,
    quotes: dialogues.candidates,
    speakers: dialogueSpeakers,
    entityLinks: eventEntityLinks,
    temporal: temporalRelations,
    causal: causalFragments
  });

  const countCue = (kind: "causal" | "temporal" | "conditional" | "concessive" | "purpose" | "coordination") =>
    connectives.candidates.filter(candidate => candidate.kind === kind).length;

  let neuralEvidence: NarrativeNeuralSequenceEvidenceReport | undefined;
  const neuralEngine = options.neuralEngine ??
    selectNarrativeNeuralSequenceEngineForDocument(options.neuralEngines ?? [], snapshot.language, snapshot.variantTag) ??
    options.neuralEngines?.[0];
  if (neuralEngine !== undefined) {
    const units: NarrativeNeuralSequenceEvidenceUnit[] = [];
    const pushUnit = (task: NarrativeNeuralSequenceEvidenceUnit["task"], unitId: string, item: TextEvidence) => {
      if (item && item.start >= 0 && item.end > item.start &&
          item.end <= snapshot.text.length && snapshot.text.slice(item.start, item.end) === item.excerpt) {
        units.push(Object.freeze({ task, unitId, evidence: Object.freeze({ ...item }) }));
      }
    };
    for (let i = 0; i < entityMentions.length; i += 1) {
      pushUnit("character", "character:" + i, entityMentions[i]!.evidence);
    }
    for (let i = 0; i < pronounReferences.candidates.length; i += 1) {
      const candidate = pronounReferences.candidates[i]!;
      pushUnit("reference", "reference:" + i, candidate.evidence);
      pushUnit("memory", "memory:" + i, candidate.contextEvidence);
    }
    for (let i = 0; i < eventLikeSentences.length; i += 1) {
      pushUnit("event", "event:" + i, eventLikeSentences[i]!.sentenceEvidence);
    }
    for (let i = 0; i < dialogues.candidates.length; i += 1) {
      pushUnit("dialogue", "dialogue:" + i, dialogues.candidates[i]!.contentEvidence);
    }
    for (let i = 0; i < temporalRelations.relations.length; i += 1) {
      const relation = temporalRelations.relations[i]!;
      const start = Math.min(relation.referenceEventEvidence.start, relation.currentEventEvidence.start);
      const end = Math.max(relation.referenceEventEvidence.end, relation.currentEventEvidence.end);
      pushUnit("temporal", "temporal:" + i, evidence(snapshot, start, end));
    }
    for (let i = 0; i < causalFragments.candidates.length; i += 1) {
      pushUnit("causal", "causal:" + i, causalFragments.candidates[i]!.connectiveEvidence);
    }
    if (snapshot.text.length > 0) pushUnit("coherence", "coherence:document",
      evidence(snapshot, 0, snapshot.text.length));
    neuralEvidence = classifyNarrativeEvidenceWithSequenceEngine({ snapshot, engine: neuralEngine, units, memoryState: options.neuralMemoryState });
  }

  return Object.freeze({
    version: MULTILINGUAL_DOCUMENT_UNDERSTANDING_VERSION,
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    language: snapshot.language,
    sourceFormat: snapshot.sourceFormat,
    sourceTextSha256: createHash("sha256").update(snapshot.text, "utf8").digest("hex"),
    integrity: integrityResult.data,
    sentenceUnits,
    clauseFragments,
    connectives,
    negation,
    modality,
    verbalForms,
    dialogues,
    dialogueAttribution,
    pronounReferences,
    narrativeSignals,
    temporalRelations,
    eventEntityLinks,
    eventContextGraph,
    readingContext,
    ...(neuralEvidence !== undefined ? { neuralEvidence } : {}),
    ...(neuralEvidence?.nextMemoryState !== undefined ? { neuralMemoryState: neuralEvidence.nextMemoryState } : {}),
    causalFragments,
    dialogueSpeakers,
    dialogueReferenceContext,
    ...(interpretationLedger !== undefined && annotationCompletionQueue !== undefined ? { interpretationLedger, annotationCompletionQueue } : {}),
    eventLikeSentences: Object.freeze(eventLikeSentences),
    narrativeCueCounts: Object.freeze({
      causal: countCue("causal"),
      temporal: countCue("temporal"),
      conditional: countCue("conditional"),
      concessive: countCue("concessive"),
      purpose: countCue("purpose"),
      coordination: countCue("coordination")
    }),
    counts: Object.freeze({
      utf16Units: snapshot.text.length,
      sentences: sentenceUnits.units.length,
      clauseBoundaryHypotheses: clauseFragments.candidates.length,
      connectiveCandidates: connectives.candidates.length,
      negationCandidates: negation.candidates.length,
      modalityCandidates: modality.candidates.length,
      verbalFormCandidates: verbalForms.candidates.length,
      quotedDialogueCandidates: dialogues.candidates.length,
      pronounReferenceCandidates: pronounReferences.counts.total,
      narrativeSentences: narrativeSignals.sentenceCount,
      narrativeSignals: narrativeSignals.signals.length,
      narrativeEventCandidates: narrativeSignals.eventCandidates.length,
      temporalRelationCandidates: temporalRelations.relations.length,
      causalFragmentCandidates: causalFragments.candidates.length,
      eventEntityLinks: eventEntityLinks.links.length,
      dialogueSpeakerCandidates: dialogueSpeakers.candidateCount,
      dialoguePronounContextMatches: dialogueReferenceContext.matchedReferenceCount,
      annotatedPropositions: interpretationLedger?.counts.propositions ?? 0,
      annotatedEntityMentions: interpretationLedger?.counts.entityMentions ?? 0,
      annotatedEntities: interpretationLedger?.counts.entities ?? 0,
      annotatedEventParticipants: interpretationLedger?.counts.eventParticipants ?? 0,
      annotatedParticipantConcordances: interpretationLedger?.counts.participantConcordances ?? 0,
      annotatedOperatorPairs: interpretationLedger?.counts.operatorPairs ?? 0,
      fullyAnnotatedPropositions: interpretationLedger?.coverage.fullyAnnotatedPropositions ?? 0,
      propositionsWithMissingChannels: interpretationLedger?.coverage.propositionsWithMissingChannels ?? 0,
      annotationCompletionTasks: annotationCompletionQueue?.counts.total ?? 0,
      unresolvedTemporalCues: temporalRelations.unresolvedCueCount,
      ambiguousTemporalRelations: temporalRelations.ambiguousRelationCount,
      eventLikeSentences: eventLikeSentences.length,
      integrityFindings: integrityResult.data.findings.length,
      neuralEvidenceCandidates: neuralEvidence?.candidateCount ?? 0,
      neuralEvidenceAbstentions: neuralEvidence?.abstainedCount ?? 0
    }),
    interpretationStatus: interpretationLedger
      ? "audited-annotation-ledger-composed-review-pending"
      : "surface-evidence-collected-semantic-resolution-pending",
    limitations: Object.freeze([
      "Esta operación inicia desde el escrito completo y produce evidencia superficial trazable; no equivale a comprensión semántica completa.",
      "Las unidades ortográficas no son necesariamente oraciones sintácticas; los fragmentos no son cláusulas ni proposiciones confirmadas.",
      "Los conectores, negaciones, modalidades y formas verbales son candidatos léxicos; no se resuelve su función contextual ni alcance.",
      "Las citas delimitadas son candidatos de diálogo; no se determina hablante, destinatario, ironía, voz narrativa ni discurso indirecto.",
      "Una unidad con forma verbal no se convierte automáticamente en acontecimiento; no se infieren agente, paciente, intención ni consecuencia.",
      "No se resuelven correferencia, identidad de personajes, entidades implícitas, cronología, causalidad real, conocimiento ni coherencia de trama.",
      "Las señales pronominales son candidatos léxicos; no se determina antecedente ni identidad referencial.",
      "La cronología local conserva solo relaciones temporales candidatas; no establece fechas absolutas ni causalidad.",
      "Las menciones de entidad se reciben del productor upstream y se enlazan solo por coaparición en la misma oración; los roles semánticos no se evalúan.",
      "Los fragmentos causales vinculan conectores con fragmentos y candidatos verbales, pero no confirman cláusulas, predicados ni relaciones causa-efecto.",
      "El grafo contextual integra temporalidad y coapariciones sin resolver correferencia, identidad, causalidad real ni coherencia de trama.",
      "La atribución de hablantes usa coaparición, orden lineal y señales de habla; cada hablante permanece como candidato no confirmado.",
      "La concordancia entre hablante y antecedentes pronominales solo aporta contexto; no resuelve correferencia, destinatario ni identidad de personaje.",
      "El interpretationLedger solo compone los cinco informes semánticos upstream cuando se suministran explícitamente y superan validación de snapshot, spans y contadores; no predice anotaciones.",
      "La cobertura del ledger informa proposiciones con anotaciones completas o canales pendientes; los huecos permanecen vacíos y no son fallos de extracción ni evidencia de ausencia semántica.",
      "annotationCompletionQueue convierte canales ausentes en tareas de revisión con evidencia contextual; una tarea no afirma que el fenómeno exista y no añade anotaciones al ledger.",
      "Los marcos narrativos y candidatos de evento de narrativeSignals son indicios léxicos; no confirman hechos, agentes, cronología ni causalidad.",
      "Las relaciones temporales se proponen a partir de marcadores explícitos y eventos candidatos previos; no constituyen una cronología absoluta y conservan referentes ambiguos.",
      "Los offsets y fragmentos corresponden al snapshot original y usan unidades UTF-16; el texto nunca se modifica.",
      ...readingContext.limitations,
      ...(neuralEvidence ? ["Las salidas neuronales clasifican evidencia ya propuesta; siguen siendo candidatas y no confirman personajes, recuerdos, acontecimientos, hablantes, referencias, cronología, causalidad ni coherencia. El estado recurrente devuelto debe persistirse y reenviarse para continuar la memoria entre capítulos."] : []),
      ...(neuralEvidence && (!neuralEvidence.languageSupported || !neuralEvidence.variantSupported) ? ["El checkpoint no contiene ejemplos de entrenamiento para el idioma base y el tag exacto de variante del snapshot; la inferencia neuronal se abstiene automáticamente."] : []),
      "La cobertura de 30 códigos y las pruebas sintéticas no acreditan precisión lingüística o comprensión humana en los 30 idiomas."
    ])
  });
}
