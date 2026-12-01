import type {
  DocumentSnapshot,
  EngineFinding,
  TextEvidence
} from "./contracts.js";
import {
  createTextEvidence,
  validateDocumentSnapshot
} from "./evidence.js";
import { normalizeProjectLookupKey } from "./project-unicode-view.js";
import {
  discoverEntityMentions,
  MAX_ENTITY_MENTIONS,
  type EntityMentionCandidate,
  type NarrativeEntityCatalogEntry
} from "./entity-mentions.js";

export const VERBAL_ELLIPSIS_EXTRACTOR_VERSION = "0.1.1";
export const DEFAULT_VERBAL_ELLIPSIS_CANDIDATES = 500;
export const MAX_VERBAL_ELLIPSIS_CANDIDATES = 2_000;
export const DEFAULT_VERBAL_ELLIPSIS_SENTENCE_LENGTH = 1_200;
export const MAX_VERBAL_ELLIPSIS_SENTENCE_LENGTH = 10_000;

type SupportedLanguage = Exclude<DocumentSnapshot["language"], "und">;

export interface VerbalEllipsisCandidate {
  readonly projectId: string;
  readonly ellipsisType: "gapping";
  readonly pattern: "parallel-prepositional-complements";
  readonly sourceSubjectSurface: string;
  readonly sourceSubjectEntityIds: readonly string[];
  readonly sourceSubjectCandidates: readonly EntityMentionCandidate[];
  readonly sourceSubjectEvidence: TextEvidence;
  readonly antecedentPredicateEvidence: TextEvidence;
  readonly sourcePrepositionEvidence: TextEvidence;
  readonly sourceComplementEvidence: TextEvidence;
  readonly coordinationEvidence: TextEvidence;
  readonly ellipticalSubjectSurface: string;
  readonly ellipticalSubjectEntityIds: readonly string[];
  readonly ellipticalSubjectCandidates: readonly EntityMentionCandidate[];
  readonly ellipticalSubjectEvidence: TextEvidence;
  readonly parallelPrepositionEvidence: TextEvidence;
  readonly ellipticalComplementEvidence: TextEvidence;
  readonly possiblePredicateAntecedent: string;
  readonly omittedPredicateEvidence: null;
  readonly reconstructionStatus: "not-reconstructed";
  readonly reviewStatus: "candidate";
}

export interface VerbalEllipsisDiscoveryInput {
  readonly snapshot: DocumentSnapshot;
  readonly entities: readonly NarrativeEntityCatalogEntry[];
  readonly maxCandidates?: number;
  readonly maxAnchorMentions?: number;
  readonly maxSentenceLength?: number;
}

export interface VerbalEllipsisDiscoveryResult {
  readonly findings: readonly EngineFinding<VerbalEllipsisCandidate>[];
  readonly status: "complete" | "partial";
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly processedSubjectPairs: number;
}

interface SurfaceMatch {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

interface PrepositionMatch extends SurfaceMatch {
  readonly key: string;
}

interface SubjectAnchor {
  readonly surface: string;
  readonly candidates: readonly EntityMentionCandidate[];
  readonly evidence: TextEvidence;
  readonly ids: readonly string[];
}

const FINITE_VERBS: Readonly<Record<SupportedLanguage, readonly string[]>> = {
  es: [
    "fue", "fueron", "iba", "iban", "va", "van", "voy", "vas",
    "viajó", "viajaron", "llegó", "llegaron", "salió", "salieron",
    "entró", "entraron", "volvió", "volvieron", "regresó", "regresaron",
    "corrió", "corrieron", "caminó", "caminaron", "llevó", "llevaron",
    "trajo", "trajeron", "dejó", "dejaron", "puso", "pusieron",
    "compró", "compraron", "vendió", "vendieron", "envió", "enviaron",
    "escribió", "escribieron", "dijo", "dijeron", "vio", "vieron",
    "miró", "miraron", "encontró", "encontraron", "buscó", "buscaron",
    "está", "están", "estaba", "estaban", "estuvo", "estuvieron",
    "tiene", "tienen", "tenía", "tenían", "hizo", "hicieron",
    "abrió", "abrieron", "cerró", "cerraron", "tomó", "tomaron",
    "dio", "dieron", "leyó", "leyeron", "comió", "comieron"
  ],
  pt: [
    "foi", "foram", "ia", "iam", "vai", "vão", "vou", "vais",
    "viajou", "viajaram", "chegou", "chegaram", "saiu", "saíram",
    "entrou", "entraram", "voltou", "voltaram", "regressou", "regressaram",
    "correu", "correram", "caminhou", "caminharam", "levou", "levaram",
    "trouxe", "trouxeram", "deixou", "deixaram", "pôs", "puseram",
    "comprou", "compraram", "vendeu", "venderam", "enviou", "enviaram",
    "escreveu", "escreveram", "disse", "disseram", "viu", "viram",
    "olhou", "olharam", "encontrou", "encontraram", "procurou", "procuraram",
    "está", "estão", "estava", "estavam", "esteve", "estiveram",
    "tem", "têm", "tinha", "tinham", "fez", "fizeram",
    "abriu", "abriram", "fechou", "fecharam", "tomou", "tomaram",
    "deu", "deram", "leu", "leram", "comeu", "comeram"
  ],
  en: [
    "went", "go", "goes", "travelled", "traveled", "arrived", "left",
    "entered", "returned", "ran", "walked", "carried", "brought",
    "left", "put", "bought", "sold", "sent", "wrote", "said", "saw",
    "looked", "found", "searched", "was", "were", "is", "are",
    "has", "have", "had", "made", "opened", "closed", "took",
    "gave", "read", "ate", "moved", "drove", "came", "came",
    "stood", "sat", "stayed", "visited", "worked", "played"
  ]
};

const PREPOSITIONS: Readonly<Record<SupportedLanguage, readonly {
  readonly forms: readonly string[];
  readonly key: string;
}[]>> = {
  es: [
    { forms: ["al", "a"], key: "a" },
    { forms: ["del", "de"], key: "de" },
    { forms: ["ante"], key: "ante" },
    { forms: ["bajo"], key: "bajo" },
    { forms: ["con"], key: "con" },
    { forms: ["contra"], key: "contra" },
    { forms: ["desde"], key: "desde" },
    { forms: ["en"], key: "en" },
    { forms: ["entre"], key: "entre" },
    { forms: ["hacia"], key: "hacia" },
    { forms: ["hasta"], key: "hasta" },
    { forms: ["para"], key: "para" },
    { forms: ["por"], key: "por" },
    { forms: ["según"], key: "según" },
    { forms: ["sin"], key: "sin" },
    { forms: ["sobre"], key: "sobre" },
    { forms: ["tras"], key: "tras" }
  ],
  pt: [
    { forms: ["ao", "à", "aos", "às", "a"], key: "a" },
    { forms: ["do", "da", "dos", "das", "de"], key: "de" },
    { forms: ["no", "na", "nos", "nas", "em"], key: "em" },
    { forms: ["ante"], key: "ante" },
    { forms: ["até"], key: "até" },
    { forms: ["com"], key: "com" },
    { forms: ["contra"], key: "contra" },
    { forms: ["desde"], key: "desde" },
    { forms: ["entre"], key: "entre" },
    { forms: ["para"], key: "para" },
    { forms: ["por"], key: "por" },
    { forms: ["sem"], key: "sem" },
    { forms: ["sobre"], key: "sobre" }
  ],
  en: [
    { forms: ["towards", "toward"], key: "toward" },
    { forms: ["through"], key: "through" },
    { forms: ["without"], key: "without" },
    { forms: ["behind"], key: "behind" },
    { forms: ["beside"], key: "beside" },
    { forms: ["between"], key: "between" },
    { forms: ["under"], key: "under" },
    { forms: ["over"], key: "over" },
    { forms: ["into"], key: "into" },
    { forms: ["from"], key: "from" },
    { forms: ["with"], key: "with" },
    { forms: ["near"], key: "near" },
    { forms: ["for"], key: "for" },
    { forms: ["to"], key: "to" },
    { forms: ["at"], key: "at" },
    { forms: ["in"], key: "in" },
    { forms: ["on"], key: "on" },
    { forms: ["by"], key: "by" }
  ]
};

const COORDINATORS: Readonly<Record<SupportedLanguage, readonly string[]>> = {
  es: ["y", "e"],
  pt: ["e"],
  en: ["and"]
};

const SENTENCE_BOUNDARY = /[.!?;。！？；\r\n]/u;
const OPENING_MARKS = /^[ \t"'“”‘’«»„‟‹›([{]*$/u;
const COMPLEMENT_LEXICAL_CONTENT = /[\p{L}\p{N}]/u;
const SUBJECT_TRAILING_MARKS = /^[ \t,]*$/u;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^$()|[\]\\{}]/gu, "\\$&");
}

function isPersonKind(kind: string): boolean {
  const normalized = kind.trim().toLowerCase();
  return normalized === "character" || normalized === "person" ||
    normalized === "personaje";
}

function findSentenceStart(text: string, offset: number): number {
  for (let index = offset - 1; index >= 0; index -= 1) {
    const character = text[index];
    if (character !== undefined && SENTENCE_BOUNDARY.test(character)) {
      return index + 1;
    }
  }
  return 0;
}

function findSentenceEnd(text: string, offset: number): number {
  for (let index = offset; index < text.length; index += 1) {
    const character = text[index];
    if (character !== undefined && SENTENCE_BOUNDARY.test(character)) {
      return index;
    }
  }
  return text.length;
}

function collectFiniteVerbs(
  sentence: string,
  language: SupportedLanguage
): readonly SurfaceMatch[] {
  const words = [...new Set(FINITE_VERBS[language])].sort((a, b) =>
    b.length - a.length || (a < b ? -1 : a > b ? 1 : 0)
  );
  const expression = new RegExp(
    "(?<![\\p{L}\\p{M}\\p{N}_])(?:" +
    words.map(escapeRegExp).join("|") +
    ")(?![\\p{L}\\p{M}\\p{N}_])",
    "giu"
  );
  const result: SurfaceMatch[] = [];
  for (const match of sentence.matchAll(expression)) {
    if (match.index === undefined) continue;
    result.push({
      text: match[0],
      start: match.index,
      end: match.index + match[0].length
    });
  }
  return result;
}

function collectPrepositions(
  sentence: string,
  language: SupportedLanguage,
  start: number,
  end: number
): readonly PrepositionMatch[] {
  const forms = PREPOSITIONS[language]
    .flatMap(group => group.forms.map(form => ({ form, key: group.key })))
    .sort((a, b) =>
      b.form.length - a.form.length ||
      (a.form < b.form ? -1 : a.form > b.form ? 1 : 0)
    );
  const expression = new RegExp(
    "(?<![\\p{L}\\p{M}\\p{N}_])(" +
    forms.map(item => escapeRegExp(item.form)).join("|") +
    ")(?![\\p{L}\\p{M}\\p{N}_])",
    "giu"
  );
  const keyByForm = new Map(forms.map(item => [normalizeProjectLookupKey(item.form, { language }), item.key]));
  const result: PrepositionMatch[] = [];
  for (const match of sentence.matchAll(expression)) {
    if (match.index === undefined) continue;
    const matchEnd = match.index + match[0].length;
    if (match.index < start || matchEnd > end) continue;
    const key = keyByForm.get(normalizeProjectLookupKey(match[0], { language }));
    if (!key) continue;
    result.push({
      text: match[0],
      start: match.index,
      end: matchEnd,
      key
    });
  }
  return result;
}

function findTrailingCoordinator(
  text: string,
  language: SupportedLanguage
): SurfaceMatch | undefined {
  const words = [...COORDINATORS[language]].sort((a, b) =>
    b.length - a.length || (a < b ? -1 : a > b ? 1 : 0)
  );
  const expression = new RegExp(
    "(?<![\\p{L}\\p{M}\\p{N}_])(" +
    words.map(escapeRegExp).join("|") +
    ")(?![\\p{L}\\p{M}\\p{N}_])[ \t]*$",
    "iu"
  );
  const match = expression.exec(text);
  if (!match || match.index === undefined || !match[1]) return undefined;
  const start = match.index + match[0].lastIndexOf(match[1]);
  return { text: match[1], start, end: start + match[1].length };
}

function isOpeningSubject(
  text: string,
  sentenceStart: number,
  subjectStart: number
): boolean {
  return OPENING_MARKS.test(text.slice(sentenceStart, subjectStart));
}

function getSubjectAnchor(
  mention: EngineFinding<{
    readonly projectId: string;
    readonly surface: string;
    readonly candidates: readonly EntityMentionCandidate[];
    readonly entityIds: readonly string[];
  }>,
  evidence: TextEvidence,
  personIds: ReadonlySet<string>
): SubjectAnchor | undefined {
  const candidates = mention.value.candidates.filter(candidate =>
    personIds.has(candidate.entityId)
  );
  if (candidates.length === 0) return undefined;
  return {
    surface: mention.value.surface,
    candidates,
    evidence,
    ids: [...new Set(candidates.map(candidate => candidate.entityId))].sort()
  };
}

function buildFinding(
  snapshot: DocumentSnapshot,
  source: SubjectAnchor,
  target: SubjectAnchor,
  predicate: TextEvidence,
  sourcePreposition: TextEvidence,
  sourceComplement: TextEvidence,
  coordinator: TextEvidence,
  targetPreposition: TextEvidence,
  targetComplement: TextEvidence
): EngineFinding<VerbalEllipsisCandidate> {
  const ambiguous = source.ids.length > 1 || target.ids.length > 1;
  const evidence = [
    source.evidence,
    predicate,
    sourcePreposition,
    sourceComplement,
    coordinator,
    target.evidence,
    targetPreposition,
    targetComplement
  ].map(item => ({ ...item }));
  evidence.sort((a, b) => a.start - b.start || a.end - b.end);
  const id = "verbal-ellipsis:" + JSON.stringify([
    snapshot.projectId,
    snapshot.documentId,
    snapshot.revision,
    source.evidence.start,
    predicate.start,
    coordinator.start,
    target.evidence.start,
    sourcePreposition.start,
    targetPreposition.start,
    source.ids,
    target.ids
  ]);

  return {
    id,
    kind: "verbal-ellipsis",
    status: ambiguous ? "ambiguous" : "candidate",
    value: {
      projectId: snapshot.projectId,
      ellipsisType: "gapping",
      pattern: "parallel-prepositional-complements",
      sourceSubjectSurface: source.surface,
      sourceSubjectEntityIds: source.ids,
      sourceSubjectCandidates: source.candidates.map(item => ({ ...item })),
      sourceSubjectEvidence: { ...source.evidence },
      antecedentPredicateEvidence: { ...predicate },
      sourcePrepositionEvidence: { ...sourcePreposition },
      sourceComplementEvidence: { ...sourceComplement },
      coordinationEvidence: { ...coordinator },
      ellipticalSubjectSurface: target.surface,
      ellipticalSubjectEntityIds: target.ids,
      ellipticalSubjectCandidates: target.candidates.map(item => ({ ...item })),
      ellipticalSubjectEvidence: { ...target.evidence },
      parallelPrepositionEvidence: { ...targetPreposition },
      ellipticalComplementEvidence: { ...targetComplement },
      possiblePredicateAntecedent: predicate.excerpt,
      omittedPredicateEvidence: null,
      reconstructionStatus: "not-reconstructed",
      reviewStatus: "candidate"
    },
    evidence,
    explanation: ambiguous
      ? "La estructura presenta dos anclas personales ambiguas y complementos preposicionales paralelos; no se elige ninguna identidad ni se reconstruye el predicado."
      : "Se detectó un posible patrón de gapping: predicado explícito en el primer miembro, segundo sujeto nominal y complemento con la misma preposición, sin predicado verbal reconocido tras el segundo sujeto.",
    limitations: [
      "El patrón se limita a complementos preposicionales paralelos; no cubre otros tipos de gapping ni elipsis verbal libre.",
      "Las listas de verbos, preposiciones y coordinadores son léxicas y experimentales para español, portugués e inglés; no constituyen gramáticas completas.",
      "La repetición de una preposición y la ausencia de un verbo reconocido no prueban que exista elipsis ni que el predicado antecedente sea el correcto.",
      "No se reconstruye ni inserta el material omitido; la salida permanece candidate o ambiguous y requiere revisión.",
      "Los nombres de personas deben estar en el catálogo; un sujeto no catalogado puede impedir la detección o producir omisiones."
    ],
    extractor: {
      name: "narrative-intelligence/verbal-ellipsis-candidates",
      version: VERBAL_ELLIPSIS_EXTRACTOR_VERSION
    }
  };
}

/**
 * Detects only a narrow candidate pattern for verbal gapping:
 * an explicit catalogued person + finite predicate + prepositional complement,
 * followed by a conjunction + another catalogued person + a parallel
 * prepositional complement, with no recognised finite verb after that subject.
 * The omitted predicate is never reconstructed.
 */
export function discoverVerbalEllipsisCandidates(
  input: VerbalEllipsisDiscoveryInput
): VerbalEllipsisDiscoveryResult {
  if (!input || typeof input !== "object") {
    throw new Error("Entrada inválida para descubrir elipsis verbal.");
  }
  validateDocumentSnapshot(input.snapshot);

  const maxCandidates = input.maxCandidates ?? DEFAULT_VERBAL_ELLIPSIS_CANDIDATES;
  const maxAnchorMentions = input.maxAnchorMentions ?? MAX_ENTITY_MENTIONS;
  const maxSentenceLength = input.maxSentenceLength ?? DEFAULT_VERBAL_ELLIPSIS_SENTENCE_LENGTH;

  if (!Number.isSafeInteger(maxCandidates) || maxCandidates < 1 ||
      maxCandidates > MAX_VERBAL_ELLIPSIS_CANDIDATES) {
    throw new Error("maxCandidates fuera del límite permitido.");
  }
  if (!Number.isSafeInteger(maxAnchorMentions) || maxAnchorMentions < 1 ||
      maxAnchorMentions > MAX_ENTITY_MENTIONS) {
    throw new Error("maxAnchorMentions fuera del límite permitido.");
  }
  if (!Number.isSafeInteger(maxSentenceLength) || maxSentenceLength < 80 ||
      maxSentenceLength > MAX_VERBAL_ELLIPSIS_SENTENCE_LENGTH) {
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
        "No se evaluó la elipsis verbal porque el idioma es und y no existe un perfil gramatical confirmado."
      ],
      omissions: [
        ...mentionResult.omissions,
        "El patrón de gapping no se evaluó; se requiere identificar idioma y variante."
      ],
      processedSubjectPairs: 0
    };
  }

  const personIds = new Set(
    input.entities.filter(entity => isPersonKind(entity.kind)).map(entity => entity.id)
  );
  const anchors = mentionResult.findings.flatMap(mention => {
    const evidence = mention.evidence[0];
    if (!evidence) return [];
    const anchor = getSubjectAnchor(mention, evidence, personIds);
    return anchor ? [anchor] : [];
  });
  const findings: EngineFinding<VerbalEllipsisCandidate>[] = [];
  const warnings = [...mentionResult.warnings];
  const omissions = [...mentionResult.omissions];
  const processedPairs = new Set<string>();
  let truncated = false;
  let longSentencesSkipped = 0;

  for (const source of anchors) {
    const sentenceStart = findSentenceStart(input.snapshot.text, source.evidence.start);
    const sentenceEnd = findSentenceEnd(input.snapshot.text, source.evidence.end);
    if (!isOpeningSubject(input.snapshot.text, sentenceStart, source.evidence.start)) {
      continue;
    }

    if (sentenceEnd - sentenceStart > maxSentenceLength) {
      longSentencesSkipped += 1;
      continue;
    }

    const sentence = input.snapshot.text.slice(sentenceStart, sentenceEnd);
    const sourceEnd = source.evidence.end - sentenceStart;
    const verbs = collectFiniteVerbs(sentence, input.snapshot.language);
    const predicate = verbs.find(verb =>
      verb.start >= sourceEnd &&
      /^[ \t]+$/u.test(sentence.slice(sourceEnd, verb.start))
    );
    if (!predicate) continue;

    const anchorsInSentence = anchors.filter(anchor =>
      anchor.evidence.start >= sentenceStart &&
      anchor.evidence.end <= sentenceEnd
    );
    const targets = anchorsInSentence.filter(target =>
      target.evidence.start > source.evidence.end
    );

    for (const target of targets) {
      const targetStart = target.evidence.start - sentenceStart;
      const targetEnd = target.evidence.end - sentenceStart;

      // Do not absorb an additional catalogued person into either complement.
      // A two-member gapping candidate is only emitted for a single source and
      // a single target person anchor inside the sentence.
      const hasInterveningPerson = anchorsInSentence.some(anchor =>
        anchor.evidence.start > source.evidence.end &&
        anchor.evidence.start < target.evidence.start
      );
      const hasFollowingPerson = anchorsInSentence.some(anchor =>
        anchor.evidence.start > target.evidence.end
      );
      if (hasInterveningPerson || hasFollowingPerson) continue;

      // A recognised second predicate in the first member means this is not
      // the simple single-predicate pattern handled by this extractor.
      const coordinator = findTrailingCoordinator(
        sentence.slice(sourceEnd, targetStart),
        input.snapshot.language
      );
      if (!coordinator) continue;
      const absoluteCoordinatorStart = sourceEnd + coordinator.start;
      const absoluteCoordinatorEnd = sourceEnd + coordinator.end;
      if (verbs.some(verb =>
        verb.start >= predicate.end && verb.start < absoluteCoordinatorStart
      )) continue;
      if (verbs.some(verb => verb.start >= targetEnd)) continue;

      if (!/^[ \t,]*$/u.test(sentence.slice(
        absoluteCoordinatorEnd,
        targetStart
      ))) continue;

      const sourcePrepositions = collectPrepositions(
        sentence,
        input.snapshot.language,
        predicate.end,
        coordinator.start + sourceEnd
      );
      const targetPrepositionExpression = new RegExp(
        "^[ \t,]*(" +
        PREPOSITIONS[input.snapshot.language]
          .flatMap(group => group.forms)
          .sort((a, b) => b.length - a.length || (a < b ? -1 : a > b ? 1 : 0))
          .map(escapeRegExp).join("|") +
        ")(?![\\p{L}\\p{M}\\p{N}_])",
        "iu"
      );
      const targetTail = sentence.slice(targetEnd);
      const targetPrepositionMatch = targetPrepositionExpression.exec(targetTail);
      if (!targetPrepositionMatch || !targetPrepositionMatch[1] ||
          targetPrepositionMatch.index === undefined) continue;

      const targetPrepositionStart = targetEnd + targetTail.indexOf(targetPrepositionMatch[1]);
      const targetPrepositionEnd = targetPrepositionStart + targetPrepositionMatch[1].length;
      const targetForm = normalizeProjectLookupKey(
        targetPrepositionMatch[1],
        { language: input.snapshot.language }
      );
      const targetKey = PREPOSITIONS[input.snapshot.language]
        .find(group => group.forms.some(form =>
          normalizeProjectLookupKey(form, { language: input.snapshot.language }) === targetForm
        ))?.key;
      if (!targetKey) continue;

      const parallelMatches = sourcePrepositions.filter(item => item.key === targetKey);
      if (parallelMatches.length !== 1) continue;
      const sourcePreposition = parallelMatches[0]!;
      if (!COMPLEMENT_LEXICAL_CONTENT.test(sentence.slice(
        sourcePreposition.end,
        coordinator.start + sourceEnd
      ))) continue;
      if (!COMPLEMENT_LEXICAL_CONTENT.test(sentence.slice(
        targetPrepositionEnd
      ))) continue;

      const sourceComplementStart = sourcePreposition.start;
      const sourceComplementEnd = coordinator.start + sourceEnd;
      const targetComplementStart = targetPrepositionStart;
      const targetComplementEnd = sentence.length;
      if (sourceComplementEnd <= sourceComplementStart ||
          targetComplementEnd <= targetComplementStart) continue;

      const pairKey = [
        source.evidence.start, target.evidence.start,
        sourcePreposition.start + sentenceStart,
        targetPrepositionStart + sentenceStart
      ].join(":");
      if (processedPairs.has(pairKey)) continue;
      processedPairs.add(pairKey);

      if (findings.length >= maxCandidates) {
        truncated = true;
        break;
      }

      const predicateEvidence = createTextEvidence(
        input.snapshot,
        sentenceStart + predicate.start,
        sentenceStart + predicate.end
      );
      const sourcePrepositionEvidence = createTextEvidence(
        input.snapshot,
        sentenceStart + sourcePreposition.start,
        sentenceStart + sourcePreposition.end
      );
      const sourceComplementEvidence = createTextEvidence(
        input.snapshot,
        sentenceStart + sourceComplementStart,
        sentenceStart + sourceComplementEnd
      );
      const coordinatorEvidence = createTextEvidence(
        input.snapshot,
        sentenceStart + absoluteCoordinatorStart,
        sentenceStart + absoluteCoordinatorEnd
      );
      const targetPrepositionEvidence = createTextEvidence(
        input.snapshot,
        sentenceStart + targetPrepositionStart,
        sentenceStart + targetPrepositionEnd
      );
      const targetComplementEvidence = createTextEvidence(
        input.snapshot,
        sentenceStart + targetComplementStart,
        sentenceStart + targetComplementEnd
      );

      findings.push(buildFinding(
        input.snapshot,
        {
          ...source,
          evidence: createTextEvidence(
            input.snapshot,
            source.evidence.start,
            source.evidence.end
          )
        },
        {
          ...target,
          evidence: createTextEvidence(
            input.snapshot,
            target.evidence.start,
            target.evidence.end
          )
        },
        predicateEvidence,
        sourcePrepositionEvidence,
        sourceComplementEvidence,
        coordinatorEvidence,
        targetPrepositionEvidence,
        targetComplementEvidence
      ));
    }
    if (truncated) break;
  }

  if (longSentencesSkipped > 0) {
    warnings.push("Se omitieron " + longSentencesSkipped + " anclas porque su oración superó maxSentenceLength.");
    omissions.push(longSentencesSkipped + " anclas en oraciones extensas no se evaluaron.");
  }
  if (truncated) {
    warnings.push("Se alcanzó maxCandidates; existen pares adicionales sin procesar.");
    omissions.push("Los pares posteriores al límite no se procesaron; su cantidad exacta no se calculó.");
  }

  return {
    findings,
    status: truncated || longSentencesSkipped > 0 || mentionResult.status === "partial"
      ? "partial"
      : "complete",
    warnings,
    omissions,
    processedSubjectPairs: processedPairs.size
  };
}
