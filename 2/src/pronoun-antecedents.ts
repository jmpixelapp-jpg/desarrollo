import type {
  DocumentSnapshot,
  EngineFinding,
  TextEvidence
} from "./contracts.js";
import { validateDocumentSnapshot, validateTextEvidence } from "./evidence.js";
import { normalizeProjectLookupKey } from "./project-unicode-view.js";
import {
  discoverEntityMentions,
  MAX_ENTITY_CATALOG_ITEMS,
  MAX_ENTITY_MENTIONS,
  type EntityMentionCandidate,
  type NarrativeEntityCatalogEntry
} from "./entity-mentions.js";

export const PRONOUN_ANTECEDENT_EXTRACTOR_VERSION = "0.1.0";
export const DEFAULT_PRONOUN_ANTECEDENT_LOOKBACK = 1_200;
export const MAX_PRONOUN_ANTECEDENT_LOOKBACK = 20_000;
export const MAX_PRONOUN_REFERENCES = 5_000;
export const MAX_PRONOUN_ANTECEDENT_ASSESSMENTS = 5_000;

export interface ExplicitPronounReference {
  readonly role: "speaker" | "addressee";
  readonly pronoun: string;
  readonly evidence: TextEvidence;
  readonly resolutionStatus: "unresolved";
}

export interface PronounAntecedentCandidate {
  readonly entityId: string;
  readonly entityKind: string;
  readonly mention: EntityMentionCandidate;
  readonly mentionEvidence: TextEvidence;
  readonly pronounEvidence: TextEvidence;
  readonly distanceInUtf16: number;
  readonly grammaticalCompatibility: "not-assessed";
}

export interface PronounAntecedentValue {
  readonly projectId: string;
  readonly role: ExplicitPronounReference["role"];
  readonly pronoun: string;
  readonly pronounEvidence: TextEvidence;
  readonly candidates: readonly PronounAntecedentCandidate[];
  readonly candidateStatus: "single-candidate" | "ambiguous" | "unresolved";
  readonly resolutionStatus: "not-confirmed";
  readonly reviewStatus: "candidate";
}

export interface PronounAntecedentDiscoveryInput {
  readonly snapshot: DocumentSnapshot;
  readonly entities: readonly NarrativeEntityCatalogEntry[];
  /** Pronombres ya identificados por una capa de análisis previa; no se adivinan aquí. */
  readonly references: readonly ExplicitPronounReference[];
  readonly maxLookback?: number;
  readonly maxAssessments?: number;
}

export interface PronounAntecedentDiscoveryResult {
  readonly findings: readonly EngineFinding<PronounAntecedentValue>[];
  readonly status: "complete" | "partial";
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly processedReferences: number;
}

const PRONOUNS_BY_LANGUAGE: Readonly<Record<"es" | "pt" | "en", ReadonlySet<string>>> = {
  es: new Set(["él", "ella", "ellos", "ellas"]),
  pt: new Set(["ele", "ela", "eles", "elas"]),
  en: new Set(["he", "she", "they"])
};

const ALL_SUPPORTED_PRONOUNS = new Set(
  Object.values(PRONOUNS_BY_LANGUAGE).flatMap(values => [...values])
);

interface ParagraphRange {
  readonly start: number;
  readonly end: number;
}

interface ExplicitMention {
  readonly entityId: string;
  readonly mention: EntityMentionCandidate;
  readonly evidence: TextEvidence;
}

function normalizePronoun(value: string, language: string): string {
  return normalizeProjectLookupKey(value, { language });
}

function supportedPronouns(snapshot: DocumentSnapshot): ReadonlySet<string> {
  const declared = snapshot.language === "und"
    ? ALL_SUPPORTED_PRONOUNS
    : PRONOUNS_BY_LANGUAGE[snapshot.language];
  return new Set([...declared].map(pronoun => normalizePronoun(pronoun, snapshot.language)));
}

function paragraphRanges(text: string): readonly ParagraphRange[] {
  const ranges: ParagraphRange[] = [];
  const separator = /(?:\r\n|[\n\r\u2028\u2029])[^\S\r\n\u2028\u2029]*(?:\r\n|[\n\r\u2028\u2029])/gu;
  let start = 0;

  for (const match of text.matchAll(separator)) {
    const end = match.index;
    ranges.push({ start, end });
    start = end + match[0].length;
  }
  ranges.push({ start, end: text.length });
  return ranges;
}

function paragraphForOffset(
  ranges: readonly ParagraphRange[],
  offset: number
): ParagraphRange | undefined {
  let low = 0;
  let high = ranges.length - 1;
  let selected: ParagraphRange | undefined;

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const range = ranges[middle];
    if (!range) break;
    if (offset < range.start) {
      high = middle - 1;
    } else {
      selected = range;
      low = middle + 1;
    }
  }
  return selected && offset <= selected.end ? selected : undefined;
}

function validateReferences(
  snapshot: DocumentSnapshot,
  references: readonly ExplicitPronounReference[]
): void {
  if (!Array.isArray(references) || references.length > MAX_PRONOUN_REFERENCES) {
    throw new Error("La lista de referencias pronominales supera el límite permitido.");
  }
  const supported = supportedPronouns(snapshot);
  const keys = new Set<string>();

  for (const reference of references) {
    if (!reference ||
        (reference.role !== "speaker" && reference.role !== "addressee") ||
        reference.resolutionStatus !== "unresolved" ||
        typeof reference.pronoun !== "string" ||
        !supported.has(normalizePronoun(reference.pronoun, snapshot.language))) {
      throw new Error("La referencia pronominal tiene un rol, pronombre, idioma o estado no admitido.");
    }
    validateTextEvidence(snapshot, reference.evidence);
    if (normalizePronoun(reference.evidence.excerpt, snapshot.language) !== normalizePronoun(reference.pronoun, snapshot.language)) {
      throw new Error("El pronombre declarado no coincide con su evidencia literal.");
    }
    const key = reference.evidence.start + ":" + reference.evidence.end;
    if (keys.has(key)) throw new Error("La lista contiene una referencia pronominal duplicada.");
    keys.add(key);
  }
}

function closestMentionsByEntity(
  mentions: readonly EngineFinding<{
    readonly projectId: string;
    readonly surface: string;
    readonly candidates: readonly EntityMentionCandidate[];
    readonly entityIds: readonly string[];
  }>[],
  reference: ExplicitPronounReference,
  paragraph: ParagraphRange,
  maxLookback: number
): readonly ExplicitMention[] {
  const pronounStart = reference.evidence.start;
  const lowerBound = Math.max(paragraph.start, pronounStart - maxLookback);
  const closest = new Map<string, ExplicitMention>();

  // discoverEntityMentions entrega hallazgos ordenados por start/end; busca
  // directamente el primer span dentro de la ventana y evita recorrer todo
  // el documento por cada pronombre en capítulos extensos.
  let low = 0;
  let high = mentions.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    const evidence = mentions[middle]?.evidence[0];
    if (evidence && evidence.start < lowerBound) low = middle + 1;
    else high = middle;
  }

  for (let index = low; index < mentions.length; index += 1) {
    const finding = mentions[index]!;
    const evidence = finding.evidence[0];
    if (!evidence || evidence.start > pronounStart) break;
    if (evidence.end > pronounStart ||
        evidence.start < paragraph.start ||
        evidence.end > paragraph.end) {
      continue;
    }

    for (const candidate of finding.value.candidates) {
      if (candidate.entityKind !== "character") continue;
      const existing = closest.get(candidate.entityId);
      if (!existing || evidence.end > existing.evidence.end ||
          (evidence.end === existing.evidence.end && evidence.start > existing.evidence.start)) {
        closest.set(candidate.entityId, {
          entityId: candidate.entityId,
          mention: candidate,
          evidence
        });
      }
    }
  }

  return [...closest.values()].sort((a, b) =>
    (reference.evidence.start - a.evidence.end) -
      (reference.evidence.start - b.evidence.end) ||
    (a.entityId < b.entityId ? -1 : a.entityId > b.entityId ? 1 : 0)
  );
}

/**
 * Evalúa antecedentes nominales explícitos anteriores a referencias pronominales
 * ya identificadas. No detecta pronombres por sí mismo ni confirma correferencia.
 */
export function discoverPronounAntecedentCandidates(
  input: PronounAntecedentDiscoveryInput
): PronounAntecedentDiscoveryResult {
  if (!input || typeof input !== "object") {
    throw new Error("Entrada inválida para evaluar antecedentes pronominales.");
  }
  validateDocumentSnapshot(input.snapshot);

  const maxLookback = input.maxLookback ?? DEFAULT_PRONOUN_ANTECEDENT_LOOKBACK;
  const maxAssessments = input.maxAssessments ?? MAX_PRONOUN_ANTECEDENT_ASSESSMENTS;
  if (!Number.isSafeInteger(maxLookback) || maxLookback < 1 ||
      maxLookback > MAX_PRONOUN_ANTECEDENT_LOOKBACK) {
    throw new Error("maxLookback debe estar entre 1 y el máximo permitido.");
  }
  if (!Number.isSafeInteger(maxAssessments) || maxAssessments < 1 ||
      maxAssessments > MAX_PRONOUN_ANTECEDENT_ASSESSMENTS) {
    throw new Error("maxAssessments debe estar entre 1 y el máximo permitido.");
  }

  validateReferences(input.snapshot, input.references);
  if (!Array.isArray(input.entities) || input.entities.length > MAX_ENTITY_CATALOG_ITEMS) {
    throw new Error("El catálogo de personajes supera el máximo permitido.");
  }

  const processedReferences = input.references.slice(0, maxAssessments);
  if (processedReferences.length === 0) {
    return {
      findings: [],
      status: "complete",
      warnings: [],
      omissions: [],
      processedReferences: 0
    };
  }

  const mentionResult = discoverEntityMentions({
    snapshot: input.snapshot,
    entities: input.entities,
    maxMentions: MAX_ENTITY_MENTIONS
  });
  const ranges = paragraphRanges(input.snapshot.text);
  const findings: EngineFinding<PronounAntecedentValue>[] = [];

  for (const reference of processedReferences) {
    const paragraph = paragraphForOffset(ranges, reference.evidence.start);
    const preceding = paragraph
      ? closestMentionsByEntity(mentionResult.findings, reference, paragraph, maxLookback)
      : [];
    const candidates: PronounAntecedentCandidate[] = preceding.map(item => ({
      entityId: item.entityId,
      entityKind: item.mention.entityKind,
      mention: item.mention,
      mentionEvidence: { ...item.evidence },
      pronounEvidence: { ...reference.evidence },
      distanceInUtf16: reference.evidence.start - item.evidence.end,
      grammaticalCompatibility: "not-assessed"
    }));
    const candidateStatus = candidates.length === 0
      ? "unresolved" as const
      : candidates.length === 1
        ? "single-candidate" as const
        : "ambiguous" as const;
    const status = candidates.length === 0
      ? "insufficient-evidence" as const
      : candidates.length === 1
        ? "candidate" as const
        : "ambiguous" as const;
    const supportingEvidence = [
      reference.evidence,
      ...candidates.map(candidate => candidate.mentionEvidence)
    ].sort((a, b) => a.start - b.start || a.end - b.end);

    findings.push({
      id: "pronoun-antecedent:" + JSON.stringify([
        input.snapshot.projectId,
        input.snapshot.documentId,
        input.snapshot.revision,
        reference.evidence.start,
        reference.evidence.end
      ]),
      kind: "pronoun-antecedent",
      status,
      value: {
        projectId: input.snapshot.projectId,
        role: reference.role,
        pronoun: reference.pronoun,
        pronounEvidence: { ...reference.evidence },
        candidates,
        candidateStatus,
        resolutionStatus: "not-confirmed",
        reviewStatus: "candidate"
      },
      evidence: supportingEvidence,
      explanation: candidates.length === 0
        ? "No se encontró una mención explícita de personaje en el mismo párrafo y dentro de la ventana de búsqueda."
        : candidates.length === 1
          ? "Se encontró una única entidad con mención explícita anterior; la compatibilidad gramatical y la correferencia no están confirmadas."
          : "Se encontraron varias entidades con menciones explícitas anteriores; no se selecciona un antecedente único.",
      limitations: [
        "La compatibilidad de género, número, persona y función sintáctica no se evalúa porque el catálogo no contiene rasgos gramaticales validados.",
        "La proximidad textual no demuestra correferencia; el resultado requiere revisión contextual.",
        "Solo se consideran menciones nominales explícitas anteriores del mismo párrafo y dentro de maxLookback unidades UTF-16.",
        "La equivalencia Unicode de pronombres usa el subconjunto canónico explícito del proyecto; combinaciones no enumeradas pueden producir falsos negativos y la evidencia literal conserva sus offsets originales."
      ],
      extractor: {
        name: "narrative-intelligence/pronoun-antecedents",
        version: PRONOUN_ANTECEDENT_EXTRACTOR_VERSION
      }
    });
  }

  const omitted = input.references.length - processedReferences.length;
  const warnings = [
    ...(omitted > 0
      ? ["Se alcanzó maxAssessments; existen referencias pronominales posteriores sin evaluar."]
      : []),
    ...(mentionResult.status === "partial"
      ? ["La detección de menciones nominales alcanzó su límite; algunos antecedentes pueden estar omitidos."]
      : [])
  ];
  const omissions = [
    ...(omitted > 0
      ? [omitted + " referencias pronominales omitidas por maxAssessments."]
      : []),
    ...(mentionResult.status === "partial"
      ? ["El catálogo de menciones nominales alcanzó maxMentions; algunos candidatos pueden estar incompletos."]
      : [])
  ];
  return {
    findings,
    status: warnings.length > 0 ? "partial" : "complete",
    warnings,
    omissions,
    processedReferences: processedReferences.length
  };
}
