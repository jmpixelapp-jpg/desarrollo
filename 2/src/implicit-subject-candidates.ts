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
  createProjectUnicodeView,
  normalizeProjectLookupKey
} from "./project-unicode-view.js";

export const IMPLICIT_SUBJECT_EXTRACTOR_VERSION = "0.1.6";
export const DEFAULT_IMPLICIT_SUBJECT_CANDIDATES = 1_000;
export const MAX_IMPLICIT_SUBJECT_CANDIDATES = 3_000;
export const DEFAULT_IMPLICIT_SUBJECT_SENTENCE_LENGTH = 1_200;
export const MAX_IMPLICIT_SUBJECT_SENTENCE_LENGTH = 10_000;

type SupportedLanguage = Exclude<DocumentSnapshot["language"], "und" | "en">;

export type SubordinateClauseFunction =
  | "temporal"
  | "causal"
  | "concessive"
  | "conditional"
  | "purpose"
  | "locative"
  | "ambiguous";

export interface ImplicitClauseRelationCandidate {
  readonly projectId: string;
  readonly principalPredicateEvidence: TextEvidence;
  readonly subordinatePredicateEvidence: TextEvidence;
  readonly principalGrammaticalNumber: "singular" | "plural";
  readonly subordinateGrammaticalNumber: "singular" | "plural";
  readonly grammaticalFeatureRelation: "compatible-first-person-number" | "number-differs";
  readonly referentResolution: "unresolved";
  readonly reviewStatus: "candidate";
}

export interface ImplicitGrammaticalSubjectCandidate {
  readonly projectId: string;
  readonly subjectExpression: "unexpressed";
  readonly grammaticalPerson: "first";
  readonly grammaticalNumber: "singular" | "plural";
  readonly participantRole: "speaker" | "speaker-group";
  readonly referentEntityIds: readonly string[];
  readonly referentResolution: "unresolved";
  readonly predicateSurface: string;
  readonly predicateEvidence: TextEvidence;
  readonly subjectSlotOffset: number;
  readonly subjectPosition: "unexpressed-at-sentence-onset" | "unexpressed-after-coordinator" | "unexpressed-after-subordinator";
  readonly clauseMarkerSurface?: string;
  readonly clauseMarkerEvidence?: TextEvidence;
  readonly subordinateClauseFunction?: SubordinateClauseFunction;
  readonly subordinateClausePosition?: "sentence-initial" | "sentence-medial";
  readonly subordinateClauseEvidence?: TextEvidence;
  readonly subordinateClauseBoundaryEvidence?: TextEvidence;
  readonly subordinateBoundaryMethod?: "first-comma-heuristic" | "sentence-end-fallback";
  readonly principalClauseSegmentEvidence?: TextEvidence;
  readonly profile: "es-first-person-onset-v1" | "pt-first-person-onset-v1" | "es-first-person-coordination-v1" | "pt-first-person-coordination-v1" | "es-first-person-subordination-v1" | "pt-first-person-subordination-v1";
  readonly reviewStatus: "candidate";
}

export interface ImplicitSubjectDiscoveryInput {
  readonly snapshot: DocumentSnapshot;
  readonly maxCandidates?: number;
  readonly maxSentenceLength?: number;
}

export interface ImplicitSubjectDiscoveryResult {
  readonly findings: readonly EngineFinding<ImplicitGrammaticalSubjectCandidate>[];
  readonly clauseRelations: readonly EngineFinding<ImplicitClauseRelationCandidate>[];
  readonly status: "complete" | "partial";
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly processedSentences: number;
}

interface VerbProfile {
  readonly person: "first";
  readonly number: "singular" | "plural";
}

interface SentenceRange {
  readonly start: number;
  readonly end: number;
}

interface SubordinateClauseContext {
  readonly markerEvidence: TextEvidence;
  readonly function: SubordinateClauseFunction;
  readonly position: "sentence-initial" | "sentence-medial";
  readonly clauseEvidence: TextEvidence;
  readonly boundaryEvidence?: TextEvidence;
  readonly boundaryMethod: "first-comma-heuristic" | "sentence-end-fallback";
  readonly principalClauseSegmentEvidence?: TextEvidence;
}

const FIRST_PERSON_FORMS: Readonly<Record<SupportedLanguage, Readonly<Record<string, VerbProfile>>>> = {
  es: {
    llegué: { person: "first", number: "singular" },
    hablé: { person: "first", number: "singular" },
    comí: { person: "first", number: "singular" },
    salí: { person: "first", number: "singular" },
    fui: { person: "first", number: "singular" },
    hice: { person: "first", number: "singular" },
    dije: { person: "first", number: "singular" },
    tuve: { person: "first", number: "singular" },
    pude: { person: "first", number: "singular" },
    quise: { person: "first", number: "singular" },
    quedé: { person: "first", number: "singular" },
    vine: { person: "first", number: "singular" },
    estuve: { person: "first", number: "singular" },
    anduve: { person: "first", number: "singular" },
    supe: { person: "first", number: "singular" },
    puse: { person: "first", number: "singular" },
    traje: { person: "first", number: "singular" },
    conduje: { person: "first", number: "singular" },
    produje: { person: "first", number: "singular" },
    mantuve: { person: "first", number: "singular" },
    estudié: { person: "first", number: "singular" },
    trabajé: { person: "first", number: "singular" },
    viajé: { person: "first", number: "singular" },
    compré: { person: "first", number: "singular" },
    vendí: { person: "first", number: "singular" },
    escribí: { person: "first", number: "singular" },
    leí: { person: "first", number: "singular" },
    oí: { person: "first", number: "singular" },
    dormí: { person: "first", number: "singular" },
    pedí: { person: "first", number: "singular" },
    reí: { person: "first", number: "singular" },
    sentí: { person: "first", number: "singular" },
    abrí: { person: "first", number: "singular" },
    cerré: { person: "first", number: "singular" },
    perdí: { person: "first", number: "singular" },
    gané: { person: "first", number: "singular" },
    regresé: { person: "first", number: "singular" },
    volví: { person: "first", number: "singular" },
    nací: { person: "first", number: "singular" },
    crecí: { person: "first", number: "singular" },
    caminé: { person: "first", number: "singular" },
    corrí: { person: "first", number: "singular" },
    bajé: { person: "first", number: "singular" },
    subí: { person: "first", number: "singular" },
    llamé: { person: "first", number: "singular" },
    pregunté: { person: "first", number: "singular" },
    respondí: { person: "first", number: "singular" },
    recibí: { person: "first", number: "singular" },
    entendí: { person: "first", number: "singular" },
    aprendí: { person: "first", number: "singular" },
    elegí: { person: "first", number: "singular" },
    decidí: { person: "first", number: "singular" },
    conseguí: { person: "first", number: "singular" },
    descubrí: { person: "first", number: "singular" },
    construí: { person: "first", number: "singular" },
    huí: { person: "first", number: "singular" },
    mentí: { person: "first", number: "singular" },
    seguí: { person: "first", number: "singular" },
    serví: { person: "first", number: "singular" },
    sufrí: { person: "first", number: "singular" },
    viví: { person: "first", number: "singular" },
    llegamos: { person: "first", number: "plural" },
    hablamos: { person: "first", number: "plural" },
    comimos: { person: "first", number: "plural" },
    salimos: { person: "first", number: "plural" },
    fuimos: { person: "first", number: "plural" },
    hicimos: { person: "first", number: "plural" },
    dijimos: { person: "first", number: "plural" },
    tuvimos: { person: "first", number: "plural" },
    pudimos: { person: "first", number: "plural" },
    quisimos: { person: "first", number: "plural" },
    quedamos: { person: "first", number: "plural" },
    vinimos: { person: "first", number: "plural" },
    vimos: { person: "first", number: "plural" },
    dimos: { person: "first", number: "plural" },
    estuvimos: { person: "first", number: "plural" },
    anduvimos: { person: "first", number: "plural" },
    supimos: { person: "first", number: "plural" },
    pusimos: { person: "first", number: "plural" },
    trajimos: { person: "first", number: "plural" },
    condujimos: { person: "first", number: "plural" },
    produjimos: { person: "first", number: "plural" },
    mantuvimos: { person: "first", number: "plural" },
    estudiamos: { person: "first", number: "plural" },
    trabajamos: { person: "first", number: "plural" },
    viajamos: { person: "first", number: "plural" },
    compramos: { person: "first", number: "plural" },
    vendimos: { person: "first", number: "plural" },
    escribimos: { person: "first", number: "plural" },
    leímos: { person: "first", number: "plural" },
    oímos: { person: "first", number: "plural" },
    dormimos: { person: "first", number: "plural" },
    pedimos: { person: "first", number: "plural" },
    reímos: { person: "first", number: "plural" },
    sentimos: { person: "first", number: "plural" },
    abrimos: { person: "first", number: "plural" },
    cerramos: { person: "first", number: "plural" },
    perdimos: { person: "first", number: "plural" },
    ganamos: { person: "first", number: "plural" },
    regresamos: { person: "first", number: "plural" },
    volvimos: { person: "first", number: "plural" },
    nacimos: { person: "first", number: "plural" },
    crecimos: { person: "first", number: "plural" },
    caminamos: { person: "first", number: "plural" },
    corrimos: { person: "first", number: "plural" },
    bajamos: { person: "first", number: "plural" },
    subimos: { person: "first", number: "plural" },
    llamamos: { person: "first", number: "plural" },
    preguntamos: { person: "first", number: "plural" },
    respondimos: { person: "first", number: "plural" },
    recibimos: { person: "first", number: "plural" },
    entendimos: { person: "first", number: "plural" },
    aprendimos: { person: "first", number: "plural" },
    elegimos: { person: "first", number: "plural" },
    decidimos: { person: "first", number: "plural" },
    conseguimos: { person: "first", number: "plural" },
    descubrimos: { person: "first", number: "plural" },
    construimos: { person: "first", number: "plural" },
    huimos: { person: "first", number: "plural" },
    mentimos: { person: "first", number: "plural" },
    seguimos: { person: "first", number: "plural" },
    servimos: { person: "first", number: "plural" },
    sufrimos: { person: "first", number: "plural" },
    vivimos: { person: "first", number: "plural" },
    // Imperfecto: singular y plural, formas frecuentes sin ambigüedad de persona.

    cantábamos: { person: "first", number: "plural" },
    caminábamos: { person: "first", number: "plural" },
    hablábamos: { person: "first", number: "plural" },
    mirábamos: { person: "first", number: "plural" },
    pensábamos: { person: "first", number: "plural" },
    llevábamos: { person: "first", number: "plural" },
    buscábamos: { person: "first", number: "plural" },
    esperábamos: { person: "first", number: "plural" },
    estábamos: { person: "first", number: "plural" },
    teníamos: { person: "first", number: "plural" },
    queríamos: { person: "first", number: "plural" },
    podíamos: { person: "first", number: "plural" },
    vivíamos: { person: "first", number: "plural" },
    comíamos: { person: "first", number: "plural" },
    escribíamos: { person: "first", number: "plural" },
    leíamos: { person: "first", number: "plural" },
    dormíamos: { person: "first", number: "plural" },
    sentíamos: { person: "first", number: "plural" },
    salíamos: { person: "first", number: "plural" },
    abríamos: { person: "first", number: "plural" },
    cerrábamos: { person: "first", number: "plural" }
  },
  pt: {
    cheguei: { person: "first", number: "singular" },
    falei: { person: "first", number: "singular" },
    trabalhei: { person: "first", number: "singular" },
    viajei: { person: "first", number: "singular" },
    andei: { person: "first", number: "singular" },
    comi: { person: "first", number: "singular" },
    saí: { person: "first", number: "singular" },
    fiz: { person: "first", number: "singular" },
    tive: { person: "first", number: "singular" },
    pude: { person: "first", number: "singular" },
    dei: { person: "first", number: "singular" },
    estive: { person: "first", number: "singular" },
    soube: { person: "first", number: "singular" },
    pus: { person: "first", number: "singular" },
    conduzi: { person: "first", number: "singular" },
    produzi: { person: "first", number: "singular" },
    mantive: { person: "first", number: "singular" },
    estudei: { person: "first", number: "singular" },
    comprei: { person: "first", number: "singular" },
    vendi: { person: "first", number: "singular" },
    escrevi: { person: "first", number: "singular" },
    li: { person: "first", number: "singular" },
    ouvi: { person: "first", number: "singular" },
    dormi: { person: "first", number: "singular" },
    pedi: { person: "first", number: "singular" },
    senti: { person: "first", number: "singular" },
    abri: { person: "first", number: "singular" },
    fechei: { person: "first", number: "singular" },
    perdi: { person: "first", number: "singular" },
    ganhei: { person: "first", number: "singular" },
    voltei: { person: "first", number: "singular" },
    nasci: { person: "first", number: "singular" },
    cresci: { person: "first", number: "singular" },
    caminhei: { person: "first", number: "singular" },
    corri: { person: "first", number: "singular" },
    desci: { person: "first", number: "singular" },
    subi: { person: "first", number: "singular" },
    chamei: { person: "first", number: "singular" },
    perguntei: { person: "first", number: "singular" },
    respondi: { person: "first", number: "singular" },
    recebi: { person: "first", number: "singular" },
    entendi: { person: "first", number: "singular" },
    aprendi: { person: "first", number: "singular" },
    escolhi: { person: "first", number: "singular" },
    decidi: { person: "first", number: "singular" },
    consegui: { person: "first", number: "singular" },
    descobri: { person: "first", number: "singular" },
    construí: { person: "first", number: "singular" },
    fugi: { person: "first", number: "singular" },
    menti: { person: "first", number: "singular" },
    segui: { person: "first", number: "singular" },
    servi: { person: "first", number: "singular" },
    sofri: { person: "first", number: "singular" },
    vivi: { person: "first", number: "singular" },
    chegamos: { person: "first", number: "plural" },
    falamos: { person: "first", number: "plural" },
    comemos: { person: "first", number: "plural" },
    saímos: { person: "first", number: "plural" },
    fomos: { person: "first", number: "plural" },
    fizemos: { person: "first", number: "plural" },
    dissemos: { person: "first", number: "plural" },
    tivemos: { person: "first", number: "plural" },
    pudemos: { person: "first", number: "plural" },
    quisemos: { person: "first", number: "plural" },
    viemos: { person: "first", number: "plural" },
    vimos: { person: "first", number: "plural" },
    demos: { person: "first", number: "plural" },
    estivemos: { person: "first", number: "plural" },
    soubemos: { person: "first", number: "plural" },
    pusemos: { person: "first", number: "plural" },
    conduzimos: { person: "first", number: "plural" },
    produzimos: { person: "first", number: "plural" },
    mantivemos: { person: "first", number: "plural" },
    estudamos: { person: "first", number: "plural" },
    trabalhamos: { person: "first", number: "plural" },
    viajamos: { person: "first", number: "plural" },
    compramos: { person: "first", number: "plural" },
    vendemos: { person: "first", number: "plural" },
    escrevemos: { person: "first", number: "plural" },
    lemos: { person: "first", number: "plural" },
    ouvimos: { person: "first", number: "plural" },
    dormimos: { person: "first", number: "plural" },
    pedimos: { person: "first", number: "plural" },
    rimos: { person: "first", number: "plural" },
    sentimos: { person: "first", number: "plural" },
    abrimos: { person: "first", number: "plural" },
    fechamos: { person: "first", number: "plural" },
    perdemos: { person: "first", number: "plural" },
    ganhamos: { person: "first", number: "plural" },
    voltamos: { person: "first", number: "plural" },
    nascemos: { person: "first", number: "plural" },
    crescemos: { person: "first", number: "plural" },
    caminhamos: { person: "first", number: "plural" },
    corremos: { person: "first", number: "plural" },
    descemos: { person: "first", number: "plural" },
    subimos: { person: "first", number: "plural" },
    chamamos: { person: "first", number: "plural" },
    perguntamos: { person: "first", number: "plural" },
    respondemos: { person: "first", number: "plural" },
    recebemos: { person: "first", number: "plural" },
    entendemos: { person: "first", number: "plural" },
    aprendemos: { person: "first", number: "plural" },
    escolhemos: { person: "first", number: "plural" },
    decidimos: { person: "first", number: "plural" },
    conseguimos: { person: "first", number: "plural" },
    descobrimos: { person: "first", number: "plural" },
    construímos: { person: "first", number: "plural" },
    fugimos: { person: "first", number: "plural" },
    mentimos: { person: "first", number: "plural" },
    seguimos: { person: "first", number: "plural" },
    servimos: { person: "first", number: "plural" },
    sofremos: { person: "first", number: "plural" },
    vivemos: { person: "first", number: "plural" },
    // Pretérito imperfeito: primeira pessoa singular e plural.


    cantávamos: { person: "first", number: "plural" },
    caminhávamos: { person: "first", number: "plural" },
    falávamos: { person: "first", number: "plural" },
    olhávamos: { person: "first", number: "plural" },
    pensávamos: { person: "first", number: "plural" },
    levávamos: { person: "first", number: "plural" },
    buscávamos: { person: "first", number: "plural" },
    esperávamos: { person: "first", number: "plural" },
    estávamos: { person: "first", number: "plural" },
    tínhamos: { person: "first", number: "plural" },
    queríamos: { person: "first", number: "plural" },
    podíamos: { person: "first", number: "plural" },
    vivíamos: { person: "first", number: "plural" },
    comíamos: { person: "first", number: "plural" },
    escrevíamos: { person: "first", number: "plural" },
    líamos: { person: "first", number: "plural" },
    dormíamos: { person: "first", number: "plural" },
    sentíamos: { person: "first", number: "plural" },
    saíamos: { person: "first", number: "plural" },
    abríamos: { person: "first", number: "plural" },
    fechávamos: { person: "first", number: "plural" }
  }
};

const SENTENCE_BOUNDARY = /[.!?;。！？；\r\n]/u;
const OPENING_PREFIX = /^[ \t"'“”‘’«»„‟‹›([{¡¿]*/u;
const FIRST_WORD = /^[\p{L}\p{M}]+/u;
const COORDINATORS: Readonly<Record<SupportedLanguage, string>> = {
  es: "y|e|pero",
  pt: "e|mas|porém"
};

const SUBORDINATORS: Readonly<Record<SupportedLanguage, readonly string[]>> = {
  es: ["antes de que", "después de que", "hasta que", "para que", "cuando", "aunque", "porque", "mientras", "donde", "como", "si", "que"],
  pt: ["depois que", "antes que", "até que", "para que", "quando", "embora", "porque", "enquanto", "onde", "como", "se", "que"]
};

const REGEX_METACHARACTERS = new Set(["\\", ".", "^", "$", "*", "+", "?", "(", ")", "[", "]", "{", "}", "|"]);

function escapeRegExp(value: string): string {
  let escaped = "";
  for (const character of value) {
    escaped += REGEX_METACHARACTERS.has(character) ? "\\" + character : character;
  }
  return escaped;
}

const SUBORDINATE_FUNCTIONS: Readonly<Record<string, SubordinateClauseFunction>> = Object.freeze({
  "antes de que": "temporal",
  "después de que": "temporal",
  "hasta que": "temporal",
  cuando: "temporal",
  mientras: "temporal",
  "depois que": "temporal",
  "antes que": "temporal",
  "até que": "temporal",
  "ate que": "temporal",
  quando: "temporal",
  enquanto: "temporal",
  porque: "causal",
  aunque: "concessive",
  embora: "concessive",
  "para que": "purpose",
  donde: "locative",
  onde: "locative"
});

function splitSentenceRanges(text: string): readonly SentenceRange[] {
  const ranges: SentenceRange[] = [];
  let start = 0;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character !== undefined && SENTENCE_BOUNDARY.test(character)) {
      if (index > start) ranges.push({ start, end: index });
      start = index + 1;
    }
  }
  if (start < text.length) ranges.push({ start, end: text.length });
  return ranges;
}

function classifySubordinateClauseFunction(
  marker: string,
  language: string
): SubordinateClauseFunction {
  const key = normalizeProjectLookupKey(marker, { language });
  for (const [candidate, clauseFunction] of Object.entries(SUBORDINATE_FUNCTIONS)) {
    if (normalizeProjectLookupKey(candidate, { language }) === key) return clauseFunction;
  }
  return "ambiguous";
}

function mapUnicodeViewRange(
  view: ReturnType<typeof createProjectUnicodeView>,
  start: number,
  end: number
): { readonly start: number; readonly end: number } | undefined {
  if (!Number.isInteger(start) || !Number.isInteger(end) ||
      start < 0 || end <= start || end > view.value.length) return undefined;
  const originalStart = view.originalStarts[start];
  const originalEnd = view.originalEnds[end - 1];
  if (originalStart === undefined || originalEnd === undefined || originalEnd <= originalStart) {
    return undefined;
  }
  return { start: originalStart, end: originalEnd };
}

function createFinding(
  snapshot: DocumentSnapshot,
  evidence: TextEvidence,
  profile: VerbProfile,
  position: ImplicitGrammaticalSubjectCandidate["subjectPosition"],
  clauseContext?: SubordinateClauseContext
): EngineFinding<ImplicitGrammaticalSubjectCandidate> {
  const isPlural = profile.number === "plural";
  const isSentenceOnset = position === "unexpressed-at-sentence-onset";
  const isSubordinate = position === "unexpressed-after-subordinator";
  const value: ImplicitGrammaticalSubjectCandidate = {
    projectId: snapshot.projectId,
    subjectExpression: "unexpressed",
    grammaticalPerson: "first",
    grammaticalNumber: profile.number,
    participantRole: isPlural ? "speaker-group" : "speaker",
    referentEntityIds: [],
    referentResolution: "unresolved",
    predicateSurface: evidence.excerpt,
    predicateEvidence: { ...evidence },
    subjectSlotOffset: evidence.start,
    subjectPosition: position,
    ...(clauseContext ? {
      clauseMarkerSurface: clauseContext.markerEvidence.excerpt,
      clauseMarkerEvidence: { ...clauseContext.markerEvidence },
      subordinateClauseFunction: clauseContext.function,
      subordinateClausePosition: clauseContext.position,
      subordinateClauseEvidence: { ...clauseContext.clauseEvidence },
      subordinateBoundaryMethod: clauseContext.boundaryMethod,
      ...(clauseContext.boundaryEvidence ? { subordinateClauseBoundaryEvidence: { ...clauseContext.boundaryEvidence } } : {}),
      ...(clauseContext.principalClauseSegmentEvidence ? { principalClauseSegmentEvidence: { ...clauseContext.principalClauseSegmentEvidence } } : {})
    } : {}),
    profile: snapshot.language === "es"
      ? isSentenceOnset ? "es-first-person-onset-v1" : isSubordinate ? "es-first-person-subordination-v1" : "es-first-person-coordination-v1"
      : isSentenceOnset ? "pt-first-person-onset-v1" : isSubordinate ? "pt-first-person-subordination-v1" : "pt-first-person-coordination-v1",
    reviewStatus: "candidate"
  };

  return {
    id: "implicit-subject:" + JSON.stringify([
      snapshot.projectId,
      snapshot.documentId,
      snapshot.revision,
      evidence.start,
      evidence.end,
      snapshot.language,
      profile.number,
      position
    ]),
    kind: "implicit-grammatical-subject",
    status: "candidate",
    value,
    evidence: [
      ...(clauseContext ? [
        { ...clauseContext.markerEvidence },
        { ...clauseContext.clauseEvidence },
        ...(clauseContext.boundaryEvidence ? [{ ...clauseContext.boundaryEvidence }] : []),
        ...(clauseContext.principalClauseSegmentEvidence ? [{ ...clauseContext.principalClauseSegmentEvidence }] : [])
      ] : []),
      { ...evidence }
    ].sort((a, b) => a.start - b.start || a.end - b.end),
    explanation: (isSentenceOnset
      ? "La primera forma léxica de la oración"
      : isSubordinate ? "La forma verbal inmediatamente posterior a un marcador subordinante" : "La forma verbal inmediatamente coordinada") +
      " coincide con una forma experimental de primera persona " +
      (isPlural ? "plural" : "singular") +
      ". Se propone un sujeto gramatical no expresado, pero no se identifica a qué personaje corresponde.",
    limitations: [
      isSentenceOnset
        ? "El reconocimiento inicial se limita a formas finitas enumeradas en la primera palabra léxica de la oración."
        : isSubordinate
          ? "La detección subordinada exige un marcador subordinante enumerado seguido inmediatamente por una forma verbal enumerada; no analiza la estructura sintáctica completa."
          : "La detección coordinada exige un conector coordinante seguido inmediatamente por una forma verbal enumerada; no analiza la estructura sintáctica completa.",
      "Una forma verbal reconocida no demuestra por sí sola que el sujeto esté omitido; puede aparecer en citas, fragmentos, títulos o usos metalingüísticos.",
      "No se resuelven identidad del narrador, focalización, destinatario ni composición del grupo referido por la primera persona plural.",
      "No se cubren sujetos tácitos de tercera persona, segunda persona, imperativos, subordinadas con material interpuesto, ni cambios de sujeto no marcados.",
      "Los inventarios son experimentales y no equivalen a cobertura completa del español o portugués."
    ],
    extractor: {
      name: "narrative-intelligence/implicit-subject-candidates",
      version: IMPLICIT_SUBJECT_EXTRACTOR_VERSION
    }
  };
}

function createClauseRelationFinding(
  snapshot: DocumentSnapshot,
  principalEvidence: TextEvidence,
  principalProfile: VerbProfile,
  subordinateEvidence: TextEvidence,
  subordinateProfile: VerbProfile
): EngineFinding<ImplicitClauseRelationCandidate> {
  const sameNumber = principalProfile.number === subordinateProfile.number;
  const relation: ImplicitClauseRelationCandidate = {
    projectId: snapshot.projectId,
    principalPredicateEvidence: { ...principalEvidence },
    subordinatePredicateEvidence: { ...subordinateEvidence },
    principalGrammaticalNumber: principalProfile.number,
    subordinateGrammaticalNumber: subordinateProfile.number,
    grammaticalFeatureRelation: sameNumber
      ? "compatible-first-person-number"
      : "number-differs",
    referentResolution: "unresolved",
    reviewStatus: "candidate"
  };
  return {
    id: "implicit-clause-relation:" + JSON.stringify([
      snapshot.projectId,
      snapshot.documentId,
      snapshot.revision,
      principalEvidence.start,
      principalEvidence.end,
      subordinateEvidence.start,
      subordinateEvidence.end
    ]),
    kind: "implicit-subject-clause-relation",
    status: "candidate",
    value: relation,
    evidence: [
      { ...principalEvidence },
      { ...subordinateEvidence }
    ].sort((a, b) => a.start - b.start),
    explanation: sameNumber
      ? "Los dos predicados presentan primera persona y el mismo número gramatical. Esta compatibilidad no demuestra que compartan el mismo referente."
      : "Los dos predicados presentan primera persona, pero difieren en número gramatical. La diferencia no basta para identificar participantes ni demostrar un cambio de referente.",
    limitations: [
      "La comparación solo utiliza persona y número de formas incluidas en el inventario experimental.",
      "La compatibilidad morfológica no demuestra continuidad de sujeto, identidad de narrador ni correferencia.",
      "Una diferencia de número gramatical no demuestra por sí sola que los referentes sean personas distintas; la primera persona plural puede incluir al hablante.",
      "No se analiza control sintáctico, discurso referido, citas, cambios de voz ni estructura de dependencias."
    ],
    extractor: {
      name: "narrative-intelligence/implicit-subject-candidates",
      version: IMPLICIT_SUBJECT_EXTRACTOR_VERSION
    }
  };
}

/**
 * Detects enumerated first-person forms at sentence onset, after coordinators,
 * and immediately after a small set of subordinate markers. It never resolves
 * a character or narrator identity.
 */
export function discoverImplicitSubjectCandidates(
  input: ImplicitSubjectDiscoveryInput
): ImplicitSubjectDiscoveryResult {
  if (!input || typeof input !== "object") {
    throw new Error("Entrada inválida para descubrir sujetos gramaticales implícitos.");
  }
  validateDocumentSnapshot(input.snapshot);

  const maxCandidates = input.maxCandidates ?? DEFAULT_IMPLICIT_SUBJECT_CANDIDATES;
  const maxSentenceLength = input.maxSentenceLength ?? DEFAULT_IMPLICIT_SUBJECT_SENTENCE_LENGTH;

  if (!Number.isSafeInteger(maxCandidates) || maxCandidates < 1 ||
      maxCandidates > MAX_IMPLICIT_SUBJECT_CANDIDATES) {
    throw new Error("maxCandidates fuera del límite permitido.");
  }
  if (!Number.isSafeInteger(maxSentenceLength) || maxSentenceLength < 80 ||
      maxSentenceLength > MAX_IMPLICIT_SUBJECT_SENTENCE_LENGTH) {
    throw new Error("maxSentenceLength fuera del límite permitido.");
  }

  if (input.snapshot.language !== "es" && input.snapshot.language !== "pt") {
    const reason = input.snapshot.language === "und"
      ? "No se evaluaron sujetos implícitos porque el idioma es und."
      : "No se evaluaron sujetos implícitos porque este perfil inicial solo cubre español y portugués.";
    return {
      findings: [],
      clauseRelations: [],
      status: "partial",
      warnings: [reason],
      omissions: ["No se examinó la morfología de sujeto omitido para el idioma recibido."],
      processedSentences: 0
    };
  }

  const language = input.snapshot.language;
  const profile = FIRST_PERSON_FORMS[language];
  const normalizedProfile = new Map<string, VerbProfile>(
    Object.entries(profile).map(([form, verbProfile]) => [
      normalizeProjectLookupKey(form, { language }),
      verbProfile
    ])
  );
  const findings: EngineFinding<ImplicitGrammaticalSubjectCandidate>[] = [];
  const clauseRelations: EngineFinding<ImplicitClauseRelationCandidate>[] = [];
  const warnings: string[] = [];
  const omissions: string[] = [];
  let processedSentences = 0;
  let longSentencesSkipped = 0;
  let truncated = false;
  const normalizedCoordinators = COORDINATORS[language]
    .split("|")
    .map(marker => normalizeProjectLookupKey(marker, { language }))
    .map(escapeRegExp);
  const coordinationPattern = new RegExp(
    "(?:^|[^\\p{L}\\p{M}\\p{N}_])(" + normalizedCoordinators.join("|") + ")\\s+([\\p{L}\\p{M}]+)",
    "gu"
  );
  const subordinateExpression = [...new Set(
    SUBORDINATORS[language].map(marker => normalizeProjectLookupKey(marker, { language }))
  )].sort((left, right) => right.length - left.length).map(escapeRegExp).join("|");
  const subordinatePattern = new RegExp(
    "(?:^|[^\\p{L}\\p{M}\\p{N}_])(" +
      subordinateExpression +
    ")(\\s+)([\\p{L}\\p{M}]+)",
    "gu"
  );

  for (const range of splitSentenceRanges(input.snapshot.text)) {
    if (range.end - range.start > maxSentenceLength) {
      longSentencesSkipped += 1;
      continue;
    }
    processedSentences += 1;
    const sentenceFindingStartIndex = findings.length;

    const sentence = input.snapshot.text.slice(range.start, range.end);
    const sentenceView = createProjectUnicodeView(sentence, { language });
    const normalizedSentence = sentenceView.value;
    const prefix = OPENING_PREFIX.exec(sentence)?.[0] ?? "";
    const wordStart = prefix.length;
    const firstWord = FIRST_WORD.exec(sentence.slice(wordStart))?.[0];
    if (!firstWord) continue;

    const normalized = normalizeProjectLookupKey(firstWord, { language });
    const verbProfile = normalizedProfile.get(normalized);

    if (verbProfile) {
      if (findings.length >= maxCandidates) {
        truncated = true;
        break;
      }
      const start = range.start + wordStart;
      const evidence = createTextEvidence(
        input.snapshot,
        start,
        start + firstWord.length
      );
      findings.push(createFinding(
        input.snapshot, evidence, verbProfile, "unexpressed-at-sentence-onset"
      ));
    }

    for (const match of normalizedSentence.matchAll(coordinationPattern)) {
      const coordinator = match[1];
      const token = match[2];
      if (!coordinator || !token || match.index === undefined) continue;
      const coordinatorViewStart = match.index + match[0].indexOf(coordinator);
      const coordinatorRange = mapUnicodeViewRange(
        sentenceView,
        coordinatorViewStart,
        coordinatorViewStart + coordinator.length
      );
      const tokenViewStart = match.index + match[0].length - token.length;
      const tokenRange = mapUnicodeViewRange(
        sentenceView,
        tokenViewStart,
        tokenViewStart + token.length
      );
      if (!coordinatorRange || !tokenRange) continue;
      if (sentence.slice(0, coordinatorRange.start).trim().length === 0) continue;
      const tokenSurface = sentence.slice(tokenRange.start, tokenRange.end);
      const coordinatedProfile = normalizedProfile.get(
        normalizeProjectLookupKey(tokenSurface, { language })
      );
      if (!coordinatedProfile) continue;
      if (findings.length >= maxCandidates) {
        truncated = true;
        break;
      }
      const coordinatedEvidence = createTextEvidence(
        input.snapshot,
        range.start + tokenRange.start,
        range.start + tokenRange.end
      );
      findings.push(createFinding(
        input.snapshot, coordinatedEvidence, coordinatedProfile, "unexpressed-after-coordinator"
      ));
    }

    for (const match of normalizedSentence.matchAll(subordinatePattern)) {
      const marker = match[1];
      const token = match[3];
      if (!marker || !token || match.index === undefined) continue;
      const markerViewStart = match.index + match[0].indexOf(marker);
      const markerRange = mapUnicodeViewRange(
        sentenceView,
        markerViewStart,
        markerViewStart + marker.length
      );
      const tokenViewStart = match.index + match[0].length - token.length;
      const tokenRange = mapUnicodeViewRange(
        sentenceView,
        tokenViewStart,
        tokenViewStart + token.length
      );
      if (!markerRange || !tokenRange) continue;
      const markerSurface = sentence.slice(markerRange.start, markerRange.end);
      const tokenSurface = sentence.slice(tokenRange.start, tokenRange.end);
      const subordinateProfile = normalizedProfile.get(
        normalizeProjectLookupKey(tokenSurface, { language })
      );
      if (!subordinateProfile) continue;
      if (findings.length >= maxCandidates) {
        truncated = true;
        break;
      }
      const markerOffset = markerRange.start;
      const markerEvidence = createTextEvidence(
        input.snapshot,
        range.start + markerRange.start,
        range.start + markerRange.end
      );
      const predicateEvidence = createTextEvidence(
        input.snapshot,
        range.start + tokenRange.start,
        range.start + tokenRange.end
      );
      const openingPrefix = OPENING_PREFIX.exec(sentence)?.[0] ?? "";
      const clausePosition = sentence.slice(openingPrefix.length, markerOffset).trim().length === 0
        ? "sentence-initial"
        : "sentence-medial";
      const commaOffset = sentence.indexOf(",", tokenRange.end);
      const subordinateEnd = commaOffset >= markerOffset ? commaOffset : sentence.length;
      const clauseEvidence = createTextEvidence(
        input.snapshot,
        range.start + markerRange.start,
        range.start + Math.max(markerRange.end, subordinateEnd)
      );
      const boundaryEvidence = commaOffset >= markerOffset
        ? createTextEvidence(input.snapshot, range.start + commaOffset, range.start + commaOffset + 1)
        : undefined;
      let principalClauseSegmentEvidence: TextEvidence | undefined;
      if (clausePosition === "sentence-initial" && commaOffset >= markerOffset) {
        let principalStart = commaOffset + 1;
        while (principalStart < sentence.length && /\s/u.test(sentence[principalStart] ?? "")) {
          principalStart += 1;
        }
        let principalEnd = sentence.length;
        while (principalEnd > principalStart && /\s/u.test(sentence[principalEnd - 1] ?? "")) {
          principalEnd -= 1;
        }
        if (principalStart < principalEnd) {
          principalClauseSegmentEvidence = createTextEvidence(
            input.snapshot,
            range.start + principalStart,
            range.start + principalEnd
          );
        }
      }
      const clauseContext: SubordinateClauseContext = {
        markerEvidence,
        function: classifySubordinateClauseFunction(markerSurface, language),
        position: clausePosition,
        clauseEvidence,
        boundaryMethod: commaOffset >= markerOffset ? "first-comma-heuristic" : "sentence-end-fallback",
        ...(boundaryEvidence ? { boundaryEvidence } : {}),
        ...(principalClauseSegmentEvidence ? { principalClauseSegmentEvidence } : {})
      };
      findings.push(createFinding(
        input.snapshot,
        predicateEvidence,
        subordinateProfile,
        "unexpressed-after-subordinator",
        clauseContext
      ));
    }
    const sentenceFindings = findings.slice(sentenceFindingStartIndex);
    const subordinateFindings = sentenceFindings.filter(finding =>
      finding.value.subjectPosition === "unexpressed-after-subordinator"
    );
    const principalCandidates = sentenceFindings
      .filter(finding => finding.value.subjectPosition !== "unexpressed-after-subordinator")
      .sort((a, b) => a.value.predicateEvidence.start - b.value.predicateEvidence.start);
    let principalCandidateIndex = 0;
    let latestPrincipalCandidate: typeof principalCandidates[number] | undefined;

    for (const subordinate of subordinateFindings) {
      const markerEvidence = subordinate.value.clauseMarkerEvidence;
      if (!markerEvidence) continue;
      let principalEvidence: TextEvidence | undefined;
      let principalProfile: VerbProfile | undefined;

      while (principalCandidateIndex < principalCandidates.length) {
        const nextPrincipalCandidate = principalCandidates[principalCandidateIndex];
        if (!nextPrincipalCandidate ||
            nextPrincipalCandidate.value.predicateEvidence.end > markerEvidence.start) break;
        latestPrincipalCandidate = nextPrincipalCandidate;
        principalCandidateIndex += 1;
      }

      if (latestPrincipalCandidate) {
        principalEvidence = latestPrincipalCandidate.value.predicateEvidence;
        principalProfile = {
          person: "first",
          number: latestPrincipalCandidate.value.grammaticalNumber
        };
      } else if (
        subordinate.value.subordinateClausePosition === "sentence-initial" &&
        subordinate.value.principalClauseSegmentEvidence
      ) {
        const mainText = subordinate.value.principalClauseSegmentEvidence.excerpt;
        const mainPrefix = OPENING_PREFIX.exec(mainText)?.[0] ?? "";
        const mainToken = FIRST_WORD.exec(mainText.slice(mainPrefix.length))?.[0];
        if (mainToken) {
          const mainProfile = normalizedProfile.get(normalizeProjectLookupKey(mainToken, { language }));
          if (mainProfile) {
            const relativeStart = mainPrefix.length;
            const mainStart = subordinate.value.principalClauseSegmentEvidence.start + relativeStart;
            principalEvidence = createTextEvidence(
              input.snapshot,
              mainStart,
              mainStart + mainToken.length
            );
            principalProfile = mainProfile;
          }
        }
      }

      if (!principalEvidence || !principalProfile) continue;
      if (clauseRelations.length >= maxCandidates) {
        truncated = true;
        break;
      }
      clauseRelations.push(createClauseRelationFinding(
        input.snapshot,
        principalEvidence,
        principalProfile,
        subordinate.value.predicateEvidence,
        {
          person: "first",
          number: subordinate.value.grammaticalNumber
        }
      ));
    }
    if (truncated) break;
  }

  if (longSentencesSkipped > 0) {
    warnings.push("Se omitieron " + longSentencesSkipped + " oraciones por superar maxSentenceLength.");
    omissions.push(longSentencesSkipped + " oraciones largas no se evaluaron.");
  }
  if (truncated) {
    warnings.push("Se alcanzó maxCandidates; hay oraciones posteriores sin procesar.");
    omissions.push("Las oraciones posteriores al límite no se evaluaron.");
  }

  return {
    findings,
    clauseRelations,
    status: truncated || longSentencesSkipped > 0 ? "partial" : "complete",
    warnings,
    omissions,
    processedSentences
  };
}
