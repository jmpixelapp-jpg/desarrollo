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

export const RELATIVE_CLAUSE_EXTRACTOR_VERSION = "0.1.0";
export const DEFAULT_RELATIVE_CLAUSE_CANDIDATES = 2_000;
export const MAX_RELATIVE_CLAUSE_CANDIDATES = 5_000;
export const DEFAULT_RELATIVE_CLAUSE_LENGTH = 240;
export const MAX_RELATIVE_CLAUSE_LENGTH = 600;

export interface RelativeClauseCandidate {
  readonly projectId: string;
  readonly anchorSurface: string;
  readonly anchorEntityIds: readonly string[];
  readonly anchorCandidates: readonly EntityMentionCandidate[];
  readonly anchorEvidence: TextEvidence;
  readonly connector: string;
  readonly openingDelimiter: "," | "—" | "–" | "(";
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
  readonly openingDelimiter: RelativeClauseCandidate["openingDelimiter"];
}

interface ParsedRelativeClause {
  readonly connector: RelativeConnectorMatch;
  readonly openingDelimiter: RelativeClauseCandidate["openingDelimiter"];
  readonly clauseStart: number;
  readonly clauseEnd: number;
}

const CONNECTORS: Readonly<Record<"es" | "pt" | "en", readonly string[]>> = {
  es: [
    "el cual", "la cual", "los cuales", "las cuales",
    "lo cual", "quienes", "quien", "cuyos", "cuyas", "cuyo", "cuya",
    "donde", "cuando", "como", "que"
  ],
  pt: [
    "o qual", "a qual", "os quais", "as quais",
    "quem", "cujo", "cuja", "cujos", "cujas",
    "onde", "quando", "como", "que"
  ],
  en: ["whoever", "whomever", "whom", "whose", "who", "which", "where", "when", "that"]
};

const FINITE_VERB_PATTERNS: Readonly<Record<"es" | "pt" | "en", readonly RegExp[]>> = {
  es: [
    /(?<![\p{L}\p{M}\p{N}_])(?:es|son|era|eran|fue|fueron|ha|han|había|habían|habrá|habrán|está|están|estaba|estaban|estuvo|estuvieron|puede|pueden|podía|podían|quiere|quieren|quería|querían|debe|deben|debía|debían|tiene|tienen|tenía|tenían|hace|hacen|hacía|hacían|dijo|dijeron|llegó|llegaron|vive|viven|vivía|vivían|conoce|conocen|conocía|conocían|sabe|saben|sabía|sabían|lleva|llevan|llevaba|llevaban)(?![\p{L}\p{M}\p{N}_])/iu,
    /(?<![\p{L}\p{M}\p{N}_])[\p{L}\p{M}]+(?:aba|aban|ía|ían|aron|ieron|ó|ió|ará|erá|irá|arán|erán|irán)(?![\p{L}\p{M}\p{N}_])/iu
  ],
  pt: [
    /(?<![\p{L}\p{M}\p{N}_])(?:é|são|era|eram|foi|foram|tem|têm|tinha|tinham|está|estão|estava|estavam|pode|podem|podia|podiam|quer|querem|queria|queriam|deve|devem|devia|deviam|disse|disseram|chegou|chegaram|vive|vivem|vivia|viviam|conhece|conhecem|conhecia|conheciam|sabe|sabem|sabia|sabiam|levava|levavam)(?![\p{L}\p{M}\p{N}_])/iu,
    /(?<![\p{L}\p{M}\p{N}_])[\p{L}\p{M}]+(?:ava|avam|ia|iam|aram|eram|iram|ou|eu|iu|ará|erá|irá|arão|erão|irão)(?![\p{L}\p{M}\p{N}_])/iu
  ],
  en: [
    /(?<![\p{L}\p{M}\p{N}_])(?:am|is|are|was|were|be|been|being|has|have|had|does|do|did|can|could|will|would|shall|should|may|might|must|knows|know|knew|lives|live|lived|says|say|said|goes|go|went|comes|come|came|makes|make|made|sees|see|saw|returns|return|returned)(?![\p{L}\p{M}\p{N}_])/iu,
    /(?<![\p{L}\p{M}\p{N}_])[\p{L}\p{M}]+(?:ed|s)(?![\p{L}\p{M}\p{N}_])/iu
  ]
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^$\\{}()|[\]\\]/gu, "\\$&");
}

function connectorsFor(language: DocumentSnapshot["language"]): readonly string[] {
  if (language === "und") {
    return [...new Set([...CONNECTORS.es, ...CONNECTORS.pt, ...CONNECTORS.en])];
  }
  return CONNECTORS[language];
}

function finiteVerbPatternsFor(language: DocumentSnapshot["language"]): readonly RegExp[] {
  if (language === "und") {
    return [...FINITE_VERB_PATTERNS.es, ...FINITE_VERB_PATTERNS.pt, ...FINITE_VERB_PATTERNS.en];
  }
  return FINITE_VERB_PATTERNS[language];
}

function matchConnector(
  text: string,
  language: DocumentSnapshot["language"]
): RelativeConnectorMatch | undefined {
  const connectors = [...connectorsFor(language)].sort((a, b) =>
    b.length - a.length || (a < b ? -1 : a > b ? 1 : 0)
  );
  const pattern = new RegExp(
    "^\\s*(,|—|–|\\()\\s*(" +
      connectors.map(escapeRegExp).join("|") +
      ")(?=\\s)",
    "iu"
  );
  const match = pattern.exec(text);
  if (!match || match[1] === undefined || match[2] === undefined) return undefined;
  const connectorIndex = match[0].lastIndexOf(match[2]);
  return {
    text: match[2],
    index: connectorIndex,
    openingDelimiter: match[1] as RelativeClauseCandidate["openingDelimiter"]
  };
}

function hasFiniteVerb(
  clauseText: string,
  language: DocumentSnapshot["language"]
): boolean {
  return finiteVerbPatternsFor(language).some(pattern => pattern.test(clauseText));
}

function parseRelativeClause(
  snapshot: DocumentSnapshot,
  anchorEnd: number,
  maxClauseLength: number
): ParsedRelativeClause | undefined {
  const suffix = snapshot.text.slice(anchorEnd);
  const connector = matchConnector(suffix, snapshot.language);
  if (!connector) return undefined;

  const openingDelimiter = connector.openingDelimiter;
  const clauseStart = anchorEnd + connector.index;
  const connectorEnd = clauseStart + connector.text.length;
  const maxEnd = Math.min(snapshot.text.length, clauseStart + maxClauseLength);
  const closingDelimiter = openingDelimiter === "(" ? ")" : openingDelimiter;

  let clauseEnd = -1;
  for (let index = connectorEnd; index < maxEnd; index += 1) {
    const character = snapshot.text[index];
    if (character === undefined) break;
    if (character === "." || character === "!" || character === "?" ||
        character === ";" || character === "\n" || character === "\r") {
      return undefined;
    }
    if (character === closingDelimiter) {
      clauseEnd = index;
      break;
    }
  }

  if (clauseEnd <= connectorEnd) return undefined;
  const clauseText = snapshot.text.slice(clauseStart, clauseEnd);
  if (!hasFiniteVerb(clauseText, snapshot.language)) return undefined;

  return {
    connector,
    openingDelimiter,
    clauseStart,
    clauseEnd
  };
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
        ? "El inciso relativo está delimitado, pero la mención que lo ancla coincide con varias entidades."
        : "El inciso relativo presenta un conector y un verbo finito reconocibles; su contenido sigue siendo candidato y requiere revisión.",
      limitations: [
        "La detección depende de conectores relativos y delimitadores explícitos; no cubre cláusulas restrictivas sin delimitación.",
        "La identificación de verbo finito es una heurística léxica; la estructura sintáctica y la interpretación semántica no quedan confirmadas.",
        "El contenido del inciso no se convierte en atributo, acción, relación ni hecho narrativo confirmado."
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
