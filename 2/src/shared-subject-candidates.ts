import type {
  DocumentSnapshot,
  EngineFinding,
  TextEvidence
} from "./contracts.js";
import {
  createTextEvidence,
  validateDocumentSnapshot
} from "./evidence.js";
import {
  discoverEntityMentions,
  MAX_ENTITY_MENTIONS,
  type EntityMentionCandidate,
  type NarrativeEntityCatalogEntry
} from "./entity-mentions.js";

export const SHARED_SUBJECT_EXTRACTOR_VERSION = "0.1.0";
export const DEFAULT_SHARED_SUBJECT_CANDIDATES = 1_000;
export const MAX_SHARED_SUBJECT_CANDIDATES = 3_000;
export const DEFAULT_SHARED_SUBJECT_SENTENCE_LENGTH = 1_200;
export const MAX_SHARED_SUBJECT_SENTENCE_LENGTH = 10_000;

type SupportedLanguage = Exclude<DocumentSnapshot["language"], "und">;

export interface SharedSubjectCandidate {
  readonly projectId: string;
  readonly subjectSurface: string;
  readonly subjectEntityIds: readonly string[];
  readonly subjectCandidates: readonly EntityMentionCandidate[];
  readonly subjectEvidence: TextEvidence;
  readonly predicateEvidence: readonly TextEvidence[];
  readonly coordinationEvidence: readonly TextEvidence[];
  readonly relation: "candidate-shared-subject";
  readonly subjectOfFirstPredicate: "explicit-anchor";
  readonly subjectOfFollowingPredicates: "omitted-at-predicate-onset";
  readonly reviewStatus: "candidate";
}

export interface SharedSubjectDiscoveryInput {
  readonly snapshot: DocumentSnapshot;
  readonly entities: readonly NarrativeEntityCatalogEntry[];
  readonly maxCandidates?: number;
  readonly maxAnchorMentions?: number;
  readonly maxSentenceLength?: number;
}

export interface SharedSubjectDiscoveryResult {
  readonly findings: readonly EngineFinding<SharedSubjectCandidate>[];
  readonly status: "complete" | "partial";
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly processedAnchors: number;
}

export const NARRATIVE_SHARED_SUBJECT_DISCOVERIES_CONTRACT_VERSION = "1.0.0" as const;

export interface NarrativeSharedSubjectDiscoveryDocument {
  readonly documentId: string;
  readonly revision: number;
  readonly discovery: SharedSubjectDiscoveryResult;
}

export interface NarrativeSharedSubjectDiscoveriesArtifactPayload {
  readonly contractVersion: typeof NARRATIVE_SHARED_SUBJECT_DISCOVERIES_CONTRACT_VERSION;
  readonly documents: readonly NarrativeSharedSubjectDiscoveryDocument[];
}

interface VerbMatch {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

interface CoordinatorMatch {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

const FINITE_VERBS: Readonly<Record<SupportedLanguage, readonly string[]>> = {
  es: [
    "abrió", "abrieron", "abro", "abre", "abren", "abría",
    "anduvo", "anduvieron", "aprendió", "aprendieron", "ayudó", "ayudaron",
    "bajó", "bajaron", "caminó", "caminaron", "cantó", "cantaron",
    "cerró", "cerraron", "comió", "comieron", "conoció", "conocieron",
    "corrió", "corrieron", "creyó", "creyeron", "cruzó", "cruzaron",
    "dijo", "dijeron", "durmió", "durmieron", "entró", "entraron",
    "escribió", "escribieron", "escuchó", "escucharon", "esperó", "esperaron",
    "estaba", "estaban", "está", "están", "estuvo", "estuvieron",
    "fue", "fueron", "ganó", "ganaron", "giró", "giraron", "habló", "hablaron",
    "hizo", "hicieron", "llegó", "llegaron", "llamó", "llamaron",
    "miró", "miraron", "murió", "murieron", "nació", "nacieron",
    "observó", "observaron", "oyó", "oyeron", "pasó", "pasaron",
    "pensó", "pensaron", "perdió", "perdieron", "pudo", "pudieron",
    "quiso", "quisieron", "regresó", "regresaron", "respondió", "respondieron",
    "rió", "rieron", "salió", "salieron", "saltó", "saltaron",
    "siguió", "siguieron", "sonrió", "sonrieron", "subió", "subieron",
    "tomó", "tomaron", "trabajó", "trabajaron", "viajó", "viajaron",
    "vio", "vieron", "vivió", "vivieron", "volvió", "volvieron",
    "llega", "llegan", "mira", "miran", "habla", "hablan", "sale", "salen",
    "entra", "entran", "corre", "corren", "sonríe", "sonríen",
    "toma", "toman", "dice", "dicen", "vive", "viven"
  ],
  pt: [
    "abriu", "abriram", "abre", "abrem", "andou", "andaram",
    "aprendeu", "aprenderam", "ajudou", "ajudaram", "baixou", "baixaram",
    "caminhou", "caminharam", "cantou", "cantaram", "chegou", "chegaram",
    "chorou", "choraram", "comeu", "comeram", "conheceu", "conheceram",
    "correu", "correram", "cruzou", "cruzaram", "disse", "disseram",
    "dormiu", "dormiram", "entrou", "entraram", "escreveu", "escreveram",
    "escutou", "escutaram", "esperou", "esperaram", "estava", "estavam",
    "está", "estão", "esteve", "estiveram", "foi", "foram",
    "ganhou", "ganharam", "girou", "giraram", "falou", "falaram",
    "fez", "fizeram", "olhou", "olharam", "morreu", "morreram",
    "nasceu", "nasceram", "observou", "observaram", "ouviu", "ouviram",
    "passou", "passaram", "pensou", "pensaram", "perdeu", "perderam",
    "pôde", "puderam", "quis", "quiseram", "regressou", "regressaram",
    "respondeu", "responderam", "riu", "riram", "saiu", "saíram",
    "saltou", "saltaram", "seguiu", "seguiram", "sorriu", "sorriram",
    "subiu", "subiram", "tomou", "tomaram", "trabalhou", "trabalharam",
    "viajou", "viajaram", "viu", "viram", "viveu", "viveram",
    "voltou", "voltaram", "chega", "chegam", "olha", "olham",
    "fala", "falam", "sai", "saem", "entra", "entram",
    "corre", "correm", "sorri", "sorriem"
  ],
  en: [
    "arrived", "asked", "answered", "began", "became", "believed", "bought",
    "brought", "built", "called", "came", "changed", "closed", "cried",
    "crossed", "danced", "decided", "did", "died", "drove", "entered",
    "escaped", "fell", "felt", "found", "followed", "forgot", "gave",
    "got", "grew", "happened", "heard", "helped", "hid", "hoped",
    "jumped", "kept", "knew", "laughed", "left", "lived", "looked",
    "lost", "made", "meant", "met", "moved", "needed", "noticed",
    "opened", "passed", "paused", "played", "pulled", "pushed", "ran",
    "reached", "read", "remembered", "replied", "returned", "rode",
    "said", "saw", "seemed", "sent", "shouted", "showed", "smiled",
    "spoke", "stood", "stopped", "studied", "took", "thought",
    "threw", "travelled", "traveled", "tried", "turned", "understood",
    "waited", "walked", "wanted", "watched", "went", "whispered",
    "worked", "wrote", "arrives", "asks", "answers", "begins", "calls",
    "comes", "closes", "cries", "enters", "escapes", "falls", "feels",
    "finds", "follows", "gives", "goes", "grows", "hears", "helps",
    "jumps", "knows", "laughs", "leaves", "lives", "looks", "loses",
    "moves", "opens", "passes", "plays", "pulls", "pushes", "reaches",
    "remembers", "replies", "returns", "runs", "says", "sees", "sends",
    "shouts", "shows", "smiles", "speaks", "stands", "stops", "takes",
    "thinks", "travels", "tries", "turns", "waits", "walks", "wants",
    "watches", "works", "writes", "is", "are", "was", "were", "has", "have"
  ]
};

const COORDINATORS: Readonly<Record<SupportedLanguage, readonly string[]>> = {
  es: ["y", "e", "o", "u", "pero", "sino"],
  pt: ["e", "ou", "mas", "porém"],
  en: ["and", "or", "but"]
};

// A narrowly bounded negator may occur between an explicit subject and its
// first predicate. This preserves the predicate anchor without assigning
// syntactic scope; downstream object-event evidence carries the local cue.
const LEADING_NEGATION_MARKERS: Readonly<Record<SupportedLanguage, readonly string[]>> = {
  es: ["no"],
  pt: ["não", "nao"],
  en: ["not"]
};

const OPENING_MARKS = /^[ \t"'“”‘’«»„‟‹›([{]*$/u;
const SENTENCE_BOUNDARY = /[.!?;。！？；\r\n]/u;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^$()|[\]\\{}]/gu, "\\$&");
}

function isPersonKind(kind: string): boolean {
  const normalized = kind.trim().toLowerCase();
  return normalized === "character" || normalized === "person" || normalized === "personaje";
}

function findSentenceStart(text: string, offset: number): number {
  for (let index = offset - 1; index >= 0; index -= 1) {
    const character = text[index];
    if (character !== undefined && SENTENCE_BOUNDARY.test(character)) return index + 1;
  }
  return 0;
}

function findSentenceEnd(text: string, offset: number): number {
  for (let index = offset; index < text.length; index += 1) {
    const character = text[index];
    if (character !== undefined && SENTENCE_BOUNDARY.test(character)) return index;
  }
  return text.length;
}

function collectVerbMatches(
  sentenceText: string,
  language: SupportedLanguage
): readonly VerbMatch[] {
  const words = [...new Set(FINITE_VERBS[language])].sort((a, b) =>
    b.length - a.length || (a < b ? -1 : a > b ? 1 : 0)
  );
  const expression = new RegExp(
    "(?<![\\p{L}\\p{M}\\p{N}_])(?:" +
      words.map(escapeRegExp).join("|") +
      ")(?![\\p{L}\\p{M}\\p{N}_])",
    "giu"
  );
  const matches: VerbMatch[] = [];
  for (const match of sentenceText.matchAll(expression)) {
    if (match.index === undefined) continue;
    matches.push({
      text: match[0],
      start: match.index,
      end: match.index + match[0].length
    });
  }
  return matches;
}

function findTrailingCoordinator(
  text: string,
  language: SupportedLanguage
): CoordinatorMatch | undefined {
  const coordinators = [...COORDINATORS[language]].sort((a, b) =>
    b.length - a.length || (a < b ? -1 : a > b ? 1 : 0)
  );
  const expression = new RegExp(
    "(?<![\\p{L}\\p{M}\\p{N}_])(" +
      coordinators.map(escapeRegExp).join("|") +
      ")[ \t]*$",
    "iu"
  );
  const match = expression.exec(text);
  if (!match || !match[1] || match.index === undefined) return undefined;
  const start = match.index + match[0].lastIndexOf(match[1]);
  return { text: match[1], start, end: start + match[1].length };
}

function isLeadingNegationGap(gap: string, language: SupportedLanguage | "und"): boolean {
  if (language === "und") return false;
  const markers = LEADING_NEGATION_MARKERS[language];
  const expression = new RegExp(
    "^[ \\t]+(?:" + markers.map(escapeRegExp).join("|") + ")[ \\t]+$",
    "iu"
  );
  return expression.test(gap);
}

function isCompleteCharacterAnchor(
  text: string,
  sentenceStart: number,
  anchorStart: number
): boolean {
  return OPENING_MARKS.test(text.slice(sentenceStart, anchorStart));
}

function buildFinding(
  snapshot: DocumentSnapshot,
  subject: {
    readonly surface: string;
    readonly candidates: readonly EntityMentionCandidate[];
    readonly evidence: TextEvidence;
  },
  predicates: readonly TextEvidence[],
  coordinators: readonly TextEvidence[]
): EngineFinding<SharedSubjectCandidate> {
  const entityIds = [...new Set(subject.candidates.map(item => item.entityId))].sort();
  const status = entityIds.length > 1 ? "ambiguous" as const : "candidate" as const;
  const evidence = [
    { ...subject.evidence },
    ...predicates.flatMap((predicate, index) => {
      const connector = coordinators[index];
      return connector ? [{ ...predicate }, { ...connector }] : [{ ...predicate }];
    })
  ];
  evidence.sort((a, b) => a.start - b.start || a.end - b.end);

  return {
    id: "shared-subject:" + JSON.stringify([
      snapshot.projectId,
      snapshot.documentId,
      snapshot.revision,
      subject.evidence.start,
      predicates.map(item => [item.start, item.end]),
      coordinators.map(item => [item.start, item.end]),
      entityIds
    ]),
    kind: "shared-subject",
    status,
    value: {
      projectId: snapshot.projectId,
      subjectSurface: subject.surface,
      subjectEntityIds: entityIds,
      subjectCandidates: subject.candidates.map(candidate => ({ ...candidate })),
      subjectEvidence: { ...subject.evidence },
      predicateEvidence: predicates.map(item => ({ ...item })),
      coordinationEvidence: coordinators.map(item => ({ ...item })),
      relation: "candidate-shared-subject",
      subjectOfFirstPredicate: "explicit-anchor",
      subjectOfFollowingPredicates: "omitted-at-predicate-onset",
      reviewStatus: "candidate"
    },
    evidence,
    explanation: status === "ambiguous"
      ? "La mención inicial coincide con varias personas del catálogo; se conserva la ambigüedad al proponer un sujeto compartido."
      : "Una persona del catálogo aparece como sujeto explícito al inicio; los predicados coordinados posteriores comienzan sin un nuevo sujeto textual detectable en la posición inmediata.",
    limitations: [
      "El extractor solo reconoce una lista léxica cerrada de formas verbales y conjunciones iniciales en español, portugués e inglés.",
      "La ausencia de sujeto en la posición inmediata tras la conjunción es una señal estructural, no una prueba sintáctica de correferencia.",
      "No se analizan dependencias, control, voz pasiva, sujetos expletivos, sujetos implícitos del discurso ni elipsis más allá de la coordinación detectada.",
      "Un sujeto nuevo no registrado o una forma verbal no incluida puede producir omisiones o candidatos incorrectos; requiere revisión humana.",
      "No se generan hechos, acciones confirmadas ni actualizaciones del catálogo o manuscrito."
    ],
    extractor: {
      name: "narrative-intelligence/shared-subject-candidates",
      version: SHARED_SUBJECT_EXTRACTOR_VERSION
    }
  };
}

/**
 * Proposes shared-subject links only for a tightly constrained coordination:
 * a catalogued person begins the sentence, the first recognised finite verb
 * follows immediately, and subsequent recognised verbs follow a coordinator
 * with horizontal whitespace only. It never confirms coreference.
 */
export function discoverSharedSubjectCandidates(
  input: SharedSubjectDiscoveryInput
): SharedSubjectDiscoveryResult {
  if (!input || typeof input !== "object") {
    throw new Error("Entrada inválida para descubrir sujetos compartidos.");
  }
  validateDocumentSnapshot(input.snapshot);

  const maxCandidates = input.maxCandidates ?? DEFAULT_SHARED_SUBJECT_CANDIDATES;
  const maxAnchorMentions = input.maxAnchorMentions ?? MAX_ENTITY_MENTIONS;
  const maxSentenceLength = input.maxSentenceLength ?? DEFAULT_SHARED_SUBJECT_SENTENCE_LENGTH;

  if (!Number.isSafeInteger(maxCandidates) || maxCandidates < 1 ||
      maxCandidates > MAX_SHARED_SUBJECT_CANDIDATES) {
    throw new Error("maxCandidates fuera del límite permitido.");
  }
  if (!Number.isSafeInteger(maxAnchorMentions) || maxAnchorMentions < 1 ||
      maxAnchorMentions > MAX_ENTITY_MENTIONS) {
    throw new Error("maxAnchorMentions fuera del límite permitido.");
  }
  if (!Number.isSafeInteger(maxSentenceLength) || maxSentenceLength < 80 ||
      maxSentenceLength > MAX_SHARED_SUBJECT_SENTENCE_LENGTH) {
    throw new Error("maxSentenceLength fuera del límite permitido.");
  }

  const mentionResult = discoverEntityMentions({
    snapshot: input.snapshot,
    entities: input.entities,
    maxMentions: maxAnchorMentions
  });

  if (input.snapshot.language === "und") {
    return {
      findings: [],
      status: "partial",
      warnings: [
        ...mentionResult.warnings,
        "No se evaluaron sujetos compartidos porque el idioma es und y no existe un perfil gramatical confirmado."
      ],
      omissions: [
        ...mentionResult.omissions,
        "La coordinación no se evaluó; se requiere identificar idioma y variante."
      ],
      processedAnchors: 0
    };
  }
  const findings: EngineFinding<SharedSubjectCandidate>[] = [];
  const warnings = [...mentionResult.warnings];
  const omissions = [...mentionResult.omissions];
  let truncated = false;
  let longSentencesSkipped = 0;
  let processedAnchors = 0;

  const personIds = new Set(
    input.entities
      .filter(entity => isPersonKind(entity.kind))
      .map(entity => entity.id)
  );

  for (const mention of mentionResult.findings) {
    const subjectEvidence = mention.evidence[0];
    if (!subjectEvidence) continue;
    const candidates = mention.value.candidates.filter(candidate =>
      personIds.has(candidate.entityId)
    );
    if (candidates.length === 0) continue;

    processedAnchors += 1;
    const sentenceStart = findSentenceStart(input.snapshot.text, subjectEvidence.start);
    const sentenceEnd = findSentenceEnd(input.snapshot.text, subjectEvidence.end);
    if (!isCompleteCharacterAnchor(
      input.snapshot.text,
      sentenceStart,
      subjectEvidence.start
    )) continue;

    if (sentenceEnd - sentenceStart > maxSentenceLength) {
      longSentencesSkipped += 1;
      continue;
    }

    const sentenceText = input.snapshot.text.slice(sentenceStart, sentenceEnd);
    const verbs = collectVerbMatches(sentenceText, input.snapshot.language);
    const anchorEndInSentence = subjectEvidence.end - sentenceStart;
    const firstPredicateIndex = verbs.findIndex(verb => {
      if (verb.start < anchorEndInSentence) return false;
      const gap = sentenceText.slice(anchorEndInSentence, verb.start);
      return /^[ \t]+$/u.test(gap) || isLeadingNegationGap(gap, input.snapshot.language);
    });
    if (firstPredicateIndex < 0) continue;

    const predicateMatches: VerbMatch[] = [verbs[firstPredicateIndex]!];
    const coordinatorMatches: CoordinatorMatch[] = [];
    for (let index = firstPredicateIndex + 1; index < verbs.length; index += 1) {
      const previous = predicateMatches[predicateMatches.length - 1]!;
      const next = verbs[index]!;
      const between = sentenceText.slice(previous.end, next.start);
      const coordinator = findTrailingCoordinator(between, input.snapshot.language);
      if (!coordinator) break;
      if (!/^[ \t]+$/u.test(between.slice(coordinator.end))) break;

      predicateMatches.push(next);
      coordinatorMatches.push({
        text: coordinator.text,
        start: previous.end + coordinator.start,
        end: previous.end + coordinator.end
      });
    }

    if (predicateMatches.length < 2) continue;
    if (findings.length >= maxCandidates) {
      truncated = true;
      break;
    }

    const predicateEvidence = predicateMatches.map(match =>
      createTextEvidence(
        input.snapshot,
        sentenceStart + match.start,
        sentenceStart + match.end
      )
    );
    const coordinationEvidence = coordinatorMatches.map(match =>
      createTextEvidence(
        input.snapshot,
        sentenceStart + match.start,
        sentenceStart + match.end
      )
    );
    findings.push(buildFinding(
      input.snapshot,
      {
        surface: mention.value.surface,
        candidates,
        evidence: subjectEvidence
      },
      predicateEvidence,
      coordinationEvidence
    ));
  }

  if (longSentencesSkipped > 0) {
    warnings.push("Se omitieron " + longSentencesSkipped + " anclas porque su oración superó maxSentenceLength.");
    omissions.push(longSentencesSkipped + " anclas en oraciones extensas no se evaluaron.");
  }
  if (truncated) {
    warnings.push("Se alcanzó maxCandidates; existen sujetos compartidos posteriores sin procesar.");
    omissions.push("Los candidatos posteriores al límite no se procesaron; su cantidad exacta no se calculó.");
  }

  return {
    findings,
    status: truncated || longSentencesSkipped > 0 || mentionResult.status === "partial"
      ? "partial"
      : "complete",
    warnings,
    omissions,
    processedAnchors
  };
}
