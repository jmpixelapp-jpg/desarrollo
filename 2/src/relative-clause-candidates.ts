import type {
  DocumentSnapshot,
  EngineFinding,
  TextEvidence
} from "./contracts.js";
import { createTextEvidence, validateDocumentSnapshot } from "./evidence.js";
import {
  discoverEntityMentions,
  MAX_ENTITY_MENTIONS,
  type EntityMentionCandidate,
  type NarrativeEntityCatalogEntry
} from "./entity-mentions.js";

export const RELATIVE_CLAUSE_EXTRACTOR_VERSION = "0.2.0";
export const DEFAULT_RELATIVE_CLAUSE_CANDIDATES = 2_000;
export const MAX_RELATIVE_CLAUSE_CANDIDATES = 5_000;
export const DEFAULT_RELATIVE_CLAUSE_LENGTH = 240;
export const MAX_RELATIVE_CLAUSE_LENGTH = 600;

type RelativeDelimiter = "," | "—" | "–" | "(";
type RelativeClauseType = "parenthetical" | "restrictive";
type SupportedLanguage = Exclude<DocumentSnapshot["language"], "und">;

export interface RelativeClauseCandidate {
  readonly projectId: string;
  readonly anchorSurface: string;
  readonly anchorEntityIds: readonly string[];
  readonly anchorCandidates: readonly EntityMentionCandidate[];
  readonly anchorEvidence: TextEvidence;
  readonly connector: string;
  readonly clauseType: RelativeClauseType;
  /** null means the restrictive clause has no explicit opening delimiter. */
  readonly openingDelimiter: RelativeDelimiter | null;
  readonly clauseText: string;
  readonly clauseEvidence: TextEvidence;
  readonly connectorEvidence: TextEvidence;
  readonly reviewStatus: "candidate";
}

export interface RelativeClauseDiscoveryInput {
  readonly snapshot: DocumentSnapshot;
  readonly entities: readonly NarrativeEntityCatalogEntry[];
  readonly maxCandidates?: number;
  readonly maxClauseLength?: number;
  readonly maxAnchorMentions?: number;
}

export interface RelativeClauseDiscoveryResult {
  readonly findings: readonly EngineFinding<RelativeClauseCandidate>[];
  readonly status: "complete" | "partial";
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly processedAnchors: number;
}

interface RelativeConnectorMatch {
  readonly text: string;
  readonly index: number;
  readonly clauseType: RelativeClauseType;
  readonly openingDelimiter: RelativeDelimiter | null;
}

interface FiniteVerbMatch {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

interface ParsedRelativeClause {
  readonly connector: RelativeConnectorMatch;
  readonly clauseType: RelativeClauseType;
  readonly openingDelimiter: RelativeDelimiter | null;
  readonly clauseStart: number;
  readonly clauseEnd: number;
}

const CONNECTORS: Readonly<Record<SupportedLanguage, readonly string[]>> = {
  es: [
    "de los cuales", "de las cuales", "en los cuales", "en las cuales",
    "por los cuales", "por las cuales", "sobre los que", "sobre las que",
    "a través de los que", "a través de las que", "de los que", "de las que",
    "en los que", "en las que", "con los que", "con las que",
    "de la que", "con la que", "por la que", "sobre la que",
    "del cual", "de la cual", "con quien", "a quien", "para quien",
    "por quien", "en el que", "en la que", "al que", "a la que",
    "el cual", "la cual", "los cuales", "las cuales", "lo cual",
    "el que", "la que", "los que", "las que", "quienes", "quien",
    "cuyos", "cuyas", "cuyo", "cuya", "donde", "cuando", "como", "que"
  ],
  pt: [
    "com quem", "de quem", "para quem", "a quem", "em que", "no qual",
    "na qual", "nos quais", "nas quais", "dos quais", "das quais",
    "com o qual", "com a qual", "com os quais", "com as quais",
    "em quem", "sobre quem", "o qual", "a qual", "os quais", "as quais",
    "o que", "a que", "os que", "as que", "quem", "cujo", "cuja",
    "cujos", "cujas", "onde", "quando", "como", "que"
  ],
  en: [
    "in which", "on which", "at which", "for which", "to whom",
    "with whom", "from whom", "of whom", "by whom", "about whom",
    "whoever", "whomever", "whatever", "whichever", "whom", "whose",
    "which", "where", "when", "why", "who", "that"
  ]
};

const FINITE_VERB_PATTERNS: Readonly<Record<SupportedLanguage, readonly RegExp[]>> = {
  es: [
    /(?<![\p{L}\p{M}\p{N}_])(?:es|son|era|eran|fue|fueron|ha|han|había|habían|habrá|habrán|está|están|estaba|estaban|estuvo|estuvieron|puede|pueden|podía|podían|quiere|quieren|quería|querían|debe|deben|debía|debían|tiene|tienen|tenía|tenían|hace|hacen|hacía|hacían|dijo|dijeron|llegó|llegaron|vive|viven|vivía|vivían|conoce|conocen|conocía|conocían|sabe|saben|sabía|sabían|lleva|llevan|llevaba|llevaban|viajó|viajaron|viajaba|viajaban|abrió|abrieron|sonrió|sonrieron|volvió|volvieron)(?![\p{L}\p{M}\p{N}_])/iu,
    /(?<![\p{L}\p{M}\p{N}_])[\p{L}\p{M}]+(?:aban|ían|ieron|aron|isteis|iste|imos|aba|ía|ará|erá|irá|arán|erán|irán)(?![\p{L}\p{M}\p{N}_])/iu
  ],
  pt: [
    /(?<![\p{L}\p{M}\p{N}_])(?:é|são|era|eram|foi|foram|tem|têm|tinha|tinham|está|estão|estava|estavam|pode|podem|podia|podiam|quer|querem|queria|queriam|deve|devem|devia|deviam|disse|disseram|chegou|chegaram|vive|vivem|vivia|viviam|conhece|conhecem|conhecia|conheciam|sabe|sabem|sabia|sabiam|levava|levavam|voltou|voltaram|sorriu|sorriram|viajou|viajaram)(?![\p{L}\p{M}\p{N}_])/iu,
    /(?<![\p{L}\p{M}\p{N}_])[\p{L}\p{M}]+(?:avam|iam|aram|eram|iram|ava|ia|ei|ou|eu|iu|arão|erão|irão)(?![\p{L}\p{M}\p{N}_])/iu
  ],
  en: [
    /(?<![\p{L}\p{M}\p{N}_])(?:am|is|are|was|were|be|been|being|has|have|had|does|do|did|can|could|will|would|shall|should|may|might|must|knows|know|knew|lives|live|lived|says|say|said|goes|go|went|comes|come|came|makes|make|made|sees|see|saw|returns|return|returned|speaks|speak|spoke|writes|write|wrote|thought|took|gave|left|found|told|felt|kept|lost|sent|built|bought|brought|caught|stood|heard|ran|fell|grew|won|drove|ate|drank|slept|walks|walked|works|worked|met|called|loved|hated|needed|wanted|looked|asked|answered|smiled|travelled|traveled)(?![\p{L}\p{M}\p{N}_])/iu,
    /(?<![\p{L}\p{M}\p{N}_])[\p{L}\p{M}]+ed(?![\p{L}\p{M}\p{N}_])/iu
  ]
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^$\\{}()|[\]\\]/gu, "\\$&");
}

function connectorsFor(language: SupportedLanguage): readonly string[] {
  return CONNECTORS[language];
}

function finiteVerbPatternsFor(language: SupportedLanguage): readonly RegExp[] {
  return FINITE_VERB_PATTERNS[language];
}

function connectorExpression(language: SupportedLanguage): string {
  const connectors = [...connectorsFor(language)].sort((a, b) =>
    b.length - a.length || (a < b ? -1 : a > b ? 1 : 0)
  );
  return connectors.map(escapeRegExp).join("|");
}

function matchConnector(
  text: string,
  language: SupportedLanguage
): RelativeConnectorMatch | undefined {
  const expression = connectorExpression(language);
  const parentheticalPattern = new RegExp(
    "^[ \\t]*(,|—|–|\\()[ \\t]*(" + expression + ")([ \\t])",
    "iu"
  );
  const parenthetical = parentheticalPattern.exec(text);
  if (parenthetical?.[1] && parenthetical[2]) {
    return {
      text: parenthetical[2],
      index: parenthetical[0].lastIndexOf(parenthetical[2]),
      clauseType: "parenthetical",
      openingDelimiter: parenthetical[1] as RelativeDelimiter
    };
  }

  const restrictivePattern = new RegExp("^[ \\t]+(" + expression + ")([ \\t])", "iu");
  const restrictive = restrictivePattern.exec(text);
  if (!restrictive?.[1]) return undefined;
  return {
    text: restrictive[1],
    index: restrictive[0].lastIndexOf(restrictive[1]),
    clauseType: "restrictive",
    openingDelimiter: null
  };
}

function findFiniteVerbMatches(text: string, language: SupportedLanguage): readonly FiniteVerbMatch[] {
  const matches = new Map<string, FiniteVerbMatch>();
  for (const pattern of finiteVerbPatternsFor(language)) {
    const flags = pattern.flags.includes("g") ? pattern.flags : pattern.flags + "g";
    const matcher = new RegExp(pattern.source, flags);
    for (const match of text.matchAll(matcher)) {
      if (match.index === undefined) continue;
      const found = { text: match[0], start: match.index, end: match.index + match[0].length };
      matches.set(found.start + ":" + found.end, found);
    }
  }
  return [...matches.values()].sort((a, b) => a.start - b.start || a.end - b.end);
}

function hasFiniteVerb(
  clauseText: string,
  language: SupportedLanguage
): boolean {
  return findFiniteVerbMatches(clauseText, language).length > 0;
}

function isAuxiliaryContinuation(
  previous: FiniteVerbMatch,
  next: FiniteVerbMatch,
  segment: string,
  language: SupportedLanguage
): boolean {
  if (language !== "en") return false;
  const auxiliaries = new Set([
    "am", "is", "are", "was", "were", "be", "been", "being",
    "has", "have", "had", "do", "does", "did", "can", "could",
    "will", "would", "shall", "should", "may", "might", "must"
  ]);
  const participles = /^(?:[\p{L}\p{M}]+(?:ed|en|wn|ght|t)|been|gone|done|seen|known|made|told|found|left|felt|kept|lost|sent|built|bought|brought|caught|thought|written|driven|given|taken|spoken|stolen|shown|grown|drawn|eaten|fallen|flown|held|heard|read|said|sold|stood|understood|won)$/iu;
  const previousWord = previous.text.toLowerCase();
  const nextWord = next.text.toLowerCase();
  if (!auxiliaries.has(previousWord)) return false;
  if (auxiliaries.has(nextWord)) return true;
  return /^\\s+$/u.test(segment.slice(previous.end, next.start)) && participles.test(nextWord);
}

function hasInterveningClauseMarker(text: string, language: SupportedLanguage): boolean {
  const markers: Readonly<Record<SupportedLanguage, string>> = {
    es: "que|quien|quienes|cuyo|cuya|cuyos|cuyas|donde|cuando|porque|aunque|mientras|si",
    pt: "que|quem|cujo|cuja|cujos|cujas|onde|quando|porque|embora|enquanto|se",
    en: "that|which|who|whom|whose|where|when|because|whether|although|while|since|if"
  };
  return new RegExp(
    "(?:^|[^\\p{L}\\p{M}\\p{N}_])(?:" + markers[language] + ")(?:$|[^\\p{L}\\p{M}\\p{N}_])",
    "iu"
  ).test(text);
}

function hasCoordinatorBefore(
  text: string,
  position: number,
  language: SupportedLanguage
): boolean {
  const coordinators: Readonly<Record<SupportedLanguage, string>> = {
    es: "y|e|o|u|pero|sino",
    pt: "e|ou|mas|porém",
    en: "and|or|but"
  };
  return new RegExp("(?:^|\\s)(?:" + coordinators[language] + ")\\s+$", "iu")
    .test(text.slice(0, position));
}

function parseParentheticalClause(
  snapshot: DocumentSnapshot,
  connector: RelativeConnectorMatch,
  clauseStart: number,
  maxClauseLength: number,
  language: SupportedLanguage
): ParsedRelativeClause | undefined {
  const connectorEnd = clauseStart + connector.text.length;
  const maxEnd = Math.min(snapshot.text.length, clauseStart + maxClauseLength);
  const closingDelimiter = connector.openingDelimiter === "(" ? ")" : connector.openingDelimiter;
  if (!closingDelimiter) return undefined;

  let clauseEnd = -1;
  for (let index = connectorEnd; index < maxEnd; index += 1) {
    const character = snapshot.text[index];
    if (character === undefined) break;
    if (character === "." || character === "!" || character === "?" ||
        character === ";" || character === "\n" || character === "\r") return undefined;
    if (character === closingDelimiter) {
      clauseEnd = index;
      break;
    }
  }
  if (clauseEnd <= connectorEnd) return undefined;
  const clauseText = snapshot.text.slice(clauseStart, clauseEnd);
  if (!hasFiniteVerb(clauseText, language)) return undefined;
  return {
    connector,
    clauseType: "parenthetical",
    openingDelimiter: connector.openingDelimiter,
    clauseStart,
    clauseEnd
  };
}

function parseRestrictiveClause(
  snapshot: DocumentSnapshot,
  connector: RelativeConnectorMatch,
  clauseStart: number,
  maxClauseLength: number,
  language: SupportedLanguage
): ParsedRelativeClause | undefined {
  const connectorEnd = clauseStart + connector.text.length;
  const maxEnd = Math.min(snapshot.text.length, clauseStart + maxClauseLength);
  let scanEnd = maxEnd;

  for (let index = connectorEnd; index < maxEnd; index += 1) {
    const character = snapshot.text[index];
    if (character === undefined) break;
    if (character === "." || character === "!" || character === "?" ||
        character === ";" || character === "," || character === "\n" || character === "\r") {
      scanEnd = index;
      break;
    }
  }

  const segment = snapshot.text.slice(connectorEnd, scanEnd);
  const verbs = findFiniteVerbMatches(segment, language);
  if (verbs.length < 2) return undefined;

  let mainPredicateIndex = 1;
  while (mainPredicateIndex < verbs.length &&
      isAuxiliaryContinuation(verbs[mainPredicateIndex - 1]!, verbs[mainPredicateIndex]!, segment, language)) {
    mainPredicateIndex += 1;
  }
  const mainPredicate = verbs[mainPredicateIndex];
  if (!mainPredicate) return undefined;
  if (hasCoordinatorBefore(segment, mainPredicate.start, language)) return undefined;
  if (hasInterveningClauseMarker(segment.slice(verbs[0]!.end, mainPredicate.start), language)) return undefined;

  let clauseEnd = connectorEnd + mainPredicate.start;
  while (clauseEnd > clauseStart && /\s/u.test(snapshot.text[clauseEnd - 1] ?? "")) {
    clauseEnd -= 1;
  }
  if (clauseEnd <= connectorEnd) return undefined;
  return {
    connector,
    clauseType: "restrictive",
    openingDelimiter: null,
    clauseStart,
    clauseEnd
  };
}

function parseRelativeClause(
  snapshot: DocumentSnapshot,
  anchorEnd: number,
  maxClauseLength: number
): ParsedRelativeClause | undefined {
  if (snapshot.language === "und") return undefined;
  const language = snapshot.language;
  const suffix = snapshot.text.slice(anchorEnd);
  const connector = matchConnector(suffix, language);
  if (!connector) return undefined;
  const clauseStart = anchorEnd + connector.index;
  return connector.clauseType === "parenthetical"
    ? parseParentheticalClause(snapshot, connector, clauseStart, maxClauseLength, language)
    : parseRestrictiveClause(snapshot, connector, clauseStart, maxClauseLength, language);
}

/**
 * Descubre incisos relativos explícitos que siguen inmediatamente a una
 * mención nominal del catálogo. Solo conserva candidatos estructurales:
 * no extrae atributos ni confirma que el contenido de la cláusula sea cierto.
 */
export function discoverRelativeClauseCandidates(
  input: RelativeClauseDiscoveryInput
): RelativeClauseDiscoveryResult {
  if (!input || typeof input !== "object") {
    throw new Error("Entrada inválida para descubrir cláusulas relativas.");
  }
  validateDocumentSnapshot(input.snapshot);

  const maxCandidates = input.maxCandidates ?? DEFAULT_RELATIVE_CLAUSE_CANDIDATES;
  const maxClauseLength = input.maxClauseLength ?? DEFAULT_RELATIVE_CLAUSE_LENGTH;
  const maxAnchorMentions = input.maxAnchorMentions ?? MAX_ENTITY_MENTIONS;

  if (!Number.isSafeInteger(maxCandidates) || maxCandidates < 1 ||
      maxCandidates > MAX_RELATIVE_CLAUSE_CANDIDATES) {
    throw new Error("maxCandidates fuera del límite permitido.");
  }
  if (!Number.isSafeInteger(maxClauseLength) || maxClauseLength < 20 ||
      maxClauseLength > MAX_RELATIVE_CLAUSE_LENGTH) {
    throw new Error("maxClauseLength fuera del límite permitido.");
  }
  if (!Number.isSafeInteger(maxAnchorMentions) || maxAnchorMentions < 1 ||
      maxAnchorMentions > MAX_ENTITY_MENTIONS) {
    throw new Error("maxAnchorMentions fuera del límite permitido.");
  }

  if (input.snapshot.language === "und") {
    return {
      findings: [],
      status: "partial",
      warnings: ["No se ejecutó la detección relativa porque el idioma es und y no existe un perfil gramatical confirmado."],
      omissions: ["Las cláusulas relativas no se evaluaron; se requiere identificar idioma y variante."],
      processedAnchors: 0
    };
  }

  const anchorResult = discoverEntityMentions({
    snapshot: input.snapshot,
    entities: input.entities,
    maxMentions: maxAnchorMentions
  });
  const findings: EngineFinding<RelativeClauseCandidate>[] = [];
  let truncated = false;
  let processedAnchors = 0;

  for (const anchor of anchorResult.findings) {
    processedAnchors += 1;
    const anchorEvidence = anchor.evidence[0];
    if (!anchorEvidence) continue;

    const parsed = parseRelativeClause(input.snapshot, anchorEvidence.end, maxClauseLength);
    if (!parsed) continue;

    if (findings.length >= maxCandidates) {
      truncated = true;
      break;
    }

    const connectorStart = parsed.clauseStart;
    const connectorEnd = connectorStart + parsed.connector.text.length;
    const connectorEvidence = createTextEvidence(
      input.snapshot,
      connectorStart,
      connectorEnd
    );
    const clauseEvidence = createTextEvidence(
      input.snapshot,
      parsed.clauseStart,
      parsed.clauseEnd
    );
    const anchorCandidates = anchor.value.candidates.map(candidate => ({ ...candidate }));
    const anchorEntityIds = [...new Set(anchorCandidates.map(candidate => candidate.entityId))].sort();
    const status = anchorEntityIds.length > 1 ? "ambiguous" as const : "candidate" as const;
    const clauseText = clauseEvidence.excerpt;

    findings.push({
      id: "relative-clause:" + JSON.stringify([
        input.snapshot.projectId,
        input.snapshot.documentId,
        input.snapshot.revision,
        parsed.clauseStart,
        parsed.clauseEnd,
        anchorEntityIds
      ]),
      kind: "relative-clause",
      status,
      value: {
        projectId: input.snapshot.projectId,
        anchorSurface: anchor.value.surface,
        anchorEntityIds,
        anchorCandidates,
        anchorEvidence: { ...anchorEvidence },
        connector: parsed.connector.text,
        clauseType: parsed.clauseType,
        openingDelimiter: parsed.openingDelimiter,
        clauseText,
        clauseEvidence: { ...clauseEvidence },
        connectorEvidence: { ...connectorEvidence },
        reviewStatus: "candidate"
      },
      evidence: [
        { ...anchorEvidence },
        { ...connectorEvidence },
        { ...clauseEvidence }
      ],
      explanation: status === "ambiguous"
        ? "La cláusula relativa está localizada, pero la mención que la ancla coincide con varias entidades."
        : parsed.clauseType === "parenthetical"
          ? "El inciso relativo está delimitado y presenta un conector y un verbo finito reconocibles; su contenido sigue siendo candidato y requiere revisión."
          : "La posible cláusula relativa restrictiva se separó mediante una heurística de dos predicados finitos; su límite sintáctico no está confirmado y requiere revisión.",
      limitations: [
        "La detección solo usa perfiles heurísticos iniciales para español, portugués e inglés; no equivale a cobertura integral de esos idiomas.",
        parsed.clauseType === "restrictive"
          ? "La frontera restrictiva se estima ante el segundo predicado finito reconocible; coordinación, subordinación, elipsis y perífrasis complejas se rechazan o pueden requerir revisión adicional."
          : "El inciso parentético exige delimitador de apertura y cierre explícitos.",
        "La identificación de verbos finitos es léxica; no existe análisis sintáctico ni desambiguación semántica.",
        "El contenido no se convierte en atributo, acción, relación ni hecho narrativo confirmado."
      ],
      extractor: {
        name: "narrative-intelligence/relative-clause-candidates",
        version: RELATIVE_CLAUSE_EXTRACTOR_VERSION
      }
    });
  }

  const warnings = [...anchorResult.warnings];
  const omissions = [...anchorResult.omissions];
  if (truncated) {
    warnings.push("Se alcanzó maxCandidates; existen cláusulas relativas posteriores sin procesar.");
    omissions.push("Las cláusulas relativas posteriores al límite no se procesaron; su cantidad exacta no se calculó.");
  }

  return {
    findings,
    status: truncated || anchorResult.status === "partial" ? "partial" : "complete",
    warnings,
    omissions,
    processedAnchors
  };
}
