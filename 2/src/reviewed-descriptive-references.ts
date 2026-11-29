import type {
  DocumentSnapshot,
  EngineFinding,
  TextEvidence
} from "./contracts.js";
import {
  createTextEvidence,
  validateDocumentSnapshot,
  validateTextEvidence
} from "./evidence.js";
import {
  MAX_ENTITY_ALIASES_PER_ENTITY,
  MAX_ENTITY_CATALOG_ITEMS,
  MAX_ENTITY_NAME_UNITS,
  type NarrativeEntityCatalogEntry
} from "./entity-mentions.js";

export const DESCRIPTIVE_PROFILE_LINKER_VERSION = "0.2.0";
export const DEFAULT_DESCRIPTIVE_REFERENCE_MATCHES = 2_000;
export const MAX_DESCRIPTIVE_REFERENCE_MATCHES = 5_000;
export const MAX_DESCRIPTIVE_PROFILES = MAX_ENTITY_CATALOG_ITEMS;
export const MAX_DESCRIPTIVE_LABELS_PER_PROFILE = 100;
export const MAX_DESCRIPTIVE_PROFILE_LABELS = 20_000;
export const MAX_DESCRIPTIVE_VARIANTS_PER_LABEL = 20;
export const MAX_DESCRIPTIVE_FORMS_PER_PROFILE = MAX_DESCRIPTIVE_LABELS_PER_PROFILE;

export type DescriptiveInflectionDimension =
  | "gender"
  | "number"
  | "degree"
  | "person"
  | "tense"
  | "other";

const INFLECTION_DIMENSIONS: readonly DescriptiveInflectionDimension[] = [
  "gender", "number", "degree", "person", "tense", "other"
];
export const MAX_DESCRIPTIVE_PROFILE_SOURCE_SNAPSHOTS = 500;
export const MAX_DESCRIPTIVE_PROFILE_SOURCE_TEXT_UNITS = 25_000_000;
export const MAX_DESCRIPTIVE_PROFILE_LABEL_UNITS = 120;
export const MAX_DESCRIPTIVE_PROFILE_PATTERN_UNITS = 250_000;

export interface ApprovedDescriptiveForm {
  /** Texto literal aprobado; debe coincidir con sourceEvidence.excerpt. */
  readonly text: string;
  readonly sourceEvidence: TextEvidence;
  readonly review: {
    readonly status: "approved";
    readonly reviewId: string;
    readonly reviewedAt: number;
  };
}

export interface ApprovedDescriptiveVariant extends ApprovedDescriptiveForm {
  /** Dimensiones morfológicas declaradas y aprobadas por una persona revisora. */
  readonly dimensions: readonly DescriptiveInflectionDimension[];
}

export interface ApprovedDescriptiveLabel extends ApprovedDescriptiveForm {
  /**
   * Flexiones explícitas de esta forma base. Cada variante requiere revisión
   * independiente y evidencia literal propia; nunca se generan automáticamente.
   */
  readonly variants?: readonly ApprovedDescriptiveVariant[];
}

export interface ReviewedDescriptiveProfile {
  readonly entityId: string;
  readonly labels: readonly ApprovedDescriptiveLabel[];
}

export interface DescriptiveReferenceCandidate {
  readonly entityId: string;
  readonly entityKind: string;
  readonly approvedLabel: string;
  readonly formKind: "base" | "inflectional-variant";
  readonly variantOfReviewId?: string;
  readonly variationDimensions?: readonly DescriptiveInflectionDimension[];
  readonly reviewId: string;
  readonly reviewedAt: number;
  /** Evidencia histórica exacta que sustentó la aprobación de la descripción. */
  readonly profileEvidence: TextEvidence;
}

export interface DescriptiveReferenceValue {
  readonly projectId: string;
  readonly surface: string;
  readonly normalizedLabel: string;
  readonly entityIds: readonly string[];
  readonly candidates: readonly DescriptiveReferenceCandidate[];
  /** La referencia hallada en el documento actual todavía requiere revisión. */
  readonly reviewStatus: "candidate";
}

export interface ReviewedDescriptiveReferenceInput {
  readonly snapshot: DocumentSnapshot;
  readonly entities: readonly NarrativeEntityCatalogEntry[];
  readonly profiles: readonly ReviewedDescriptiveProfile[];
  /**
   * Instantáneas históricas necesarias para comprobar la procedencia de los
   * perfiles. La instantánea objetivo se incorpora automáticamente.
   */
  readonly sourceSnapshots?: readonly DocumentSnapshot[];
  readonly maxMatches?: number;
}

export interface ReviewedDescriptiveReferenceResult {
  readonly findings: readonly EngineFinding<DescriptiveReferenceValue>[];
  readonly status: "complete" | "partial";
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly processedProfileLabels: number;
}

interface ProfileLabelCandidate {
  readonly entityId: string;
  readonly entityKind: string;
  readonly approvedLabel: string;
  readonly normalizedLabel: string;
  readonly formKind: "base" | "inflectional-variant";
  readonly variantOfReviewId?: string;
  readonly variationDimensions?: readonly DescriptiveInflectionDimension[];
  readonly reviewId: string;
  readonly reviewedAt: number;
  readonly profileEvidence: TextEvidence;
}

interface NormalizedText {
  readonly value: string;
  readonly originalStarts: readonly number[];
  readonly originalEnds: readonly number[];
}

function normalizeLabel(value: string): string {
  return value.normalize("NFC").toLowerCase().replace(/\s+/gu, " ").trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^$\\{}()|[\]\\]/gu, "\\$&");
}

function requireText(value: unknown, label: string, maxUnits: number): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > maxUnits ||
      value !== value.trim() || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(value)) {
    throw new Error(label + " inválido o fuera del límite permitido.");
  }
}

function snapshotKey(documentId: string, revision: number): string {
  return JSON.stringify([documentId, revision]);
}
function compareStable(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Normaliza cada grafema sin perder el intervalo UTF-16 del original.
 * Las secuencias de espacios se convierten en un espacio, pero su rango
 * original completo permanece asociado al carácter normalizado.
 */
function normalizeTextWithSourceOffsets(text: string): NormalizedText {
  if (typeof Intl.Segmenter !== "function") {
    throw new Error("El runtime no proporciona Intl.Segmenter; no se puede garantizar el mapeo Unicode de offsets.");
  }

  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  const parts: string[] = [];
  const originalStarts: number[] = [];
  const originalEnds: number[] = [];
  let pendingWhitespace: { start: number; end: number } | undefined;

  const append = (value: string, start: number, end: number): void => {
    parts.push(value);
    for (let index = 0; index < value.length; index += 1) {
      originalStarts.push(start);
      originalEnds.push(end);
    }
  };

  for (const part of segmenter.segment(text)) {
    const end = part.index + part.segment.length;
    if (/^\s+$/u.test(part.segment)) {
      if (pendingWhitespace) {
        pendingWhitespace.end = end;
      } else {
        pendingWhitespace = { start: part.index, end };
      }
      continue;
    }

    if (pendingWhitespace && parts.length > 0) {
      append(" ", pendingWhitespace.start, pendingWhitespace.end);
    }
    pendingWhitespace = undefined;

    const normalized = part.segment.normalize("NFC").toLowerCase();
    if (normalized) append(normalized, part.index, end);
  }

  return { value: parts.join(""), originalStarts, originalEnds };
}

function buildProfileLabelGroups(
  input: ReviewedDescriptiveReferenceInput
): Map<string, ProfileLabelCandidate[]> {
  if (!Array.isArray(input.entities) || input.entities.length > MAX_ENTITY_CATALOG_ITEMS) {
    throw new Error("Catálogo de entidades inválido o demasiado grande.");
  }
  if (!Array.isArray(input.profiles) || input.profiles.length > MAX_DESCRIPTIVE_PROFILES) {
    throw new Error("Perfiles descriptivos inválidos o demasiado numerosos.");
  }
  const sources = input.sourceSnapshots ?? [];
  if (!Array.isArray(sources) || sources.length > MAX_DESCRIPTIVE_PROFILE_SOURCE_SNAPSHOTS) {
    throw new Error("El conjunto de instantáneas de procedencia supera el límite permitido.");
  }

  const sourceByKey = new Map<string, DocumentSnapshot>();
  sourceByKey.set(snapshotKey(input.snapshot.documentId, input.snapshot.revision), input.snapshot);
  let sourceTextUnits = 0;
  for (const source of sources) {
    validateDocumentSnapshot(source);
    if (source.projectId !== input.snapshot.projectId) {
      throw new Error("Una instantánea de procedencia pertenece a otro proyecto.");
    }
    sourceTextUnits += source.text.length;
    if (sourceTextUnits > MAX_DESCRIPTIVE_PROFILE_SOURCE_TEXT_UNITS) {
      throw new Error("Las instantáneas de procedencia superan el presupuesto agregado de texto.");
    }
    const key = snapshotKey(source.documentId, source.revision);
    if (sourceByKey.has(key)) {
      throw new Error("El conjunto de instantáneas contiene una revisión documental duplicada.");
    }
    sourceByKey.set(key, source);
  }

  const entityById = new Map<string, NarrativeEntityCatalogEntry>();
  for (const entity of input.entities) {
    if (!entity || entity.projectId !== input.snapshot.projectId ||
        typeof entity.id !== "string" || !entity.id.trim() || entity.id.length > 256 ||
        entityById.has(entity.id) || typeof entity.kind !== "string" ||
        !entity.kind.trim() || entity.kind.length > 128 ||
        typeof entity.canonicalName !== "string" ||
        entity.canonicalName.length < 1 ||
        entity.canonicalName.length > MAX_ENTITY_NAME_UNITS ||
        entity.canonicalName !== entity.canonicalName.trim() ||
        /[\r\n\u0000-\u001f]/u.test(entity.canonicalName) ||
        !/[\p{L}\p{N}]/u.test(entity.canonicalName)) {
      throw new Error("El catálogo debe contener entidades válidas, únicas y del mismo proyecto.");
    }
    const aliases = entity.aliases ?? [];
    if (!Array.isArray(aliases) || aliases.length > MAX_ENTITY_ALIASES_PER_ENTITY ||
        aliases.some(alias => typeof alias !== "string" ||
          alias.length < 1 || alias.length > MAX_ENTITY_NAME_UNITS ||
          alias !== alias.trim() || /[\r\n\u0000-\u001f]/u.test(alias) ||
          !/[\p{L}\p{N}]/u.test(alias))) {
      throw new Error("Los alias del catálogo son inválidos o superan el límite permitido.");
    }
    entityById.set(entity.id, entity);
  }

  const profileEntityIds = new Set<string>();
  const groups = new Map<string, ProfileLabelCandidate[]>();
  let totalLabels = 0;

  for (const profile of input.profiles) {
    const entity = profile && entityById.get(profile.entityId);
    if (!profile || !entity || entity.kind !== "character" ||
        profileEntityIds.has(profile.entityId) || !Array.isArray(profile.labels) ||
        profile.labels.length < 1 ||
        profile.labels.length > MAX_DESCRIPTIVE_LABELS_PER_PROFILE) {
      throw new Error("Cada perfil debe pertenecer a un personaje único y contener entre 1 y 100 etiquetas.");
    }
    profileEntityIds.add(profile.entityId);
    totalLabels += profile.labels.length;
    if (totalLabels > MAX_DESCRIPTIVE_PROFILE_LABELS) {
      throw new Error("Los perfiles superan el límite agregado de etiquetas aprobadas.");
    }

    const profileLabelKeys = new Set<string>();
    const profileReviewIds = new Set<string>();
    let profileFormCount = 0;

    const registerApprovedForm = (
      form: ApprovedDescriptiveForm,
      formKind: "base" | "inflectional-variant",
      variantMetadata?: {
        readonly baseReviewId: string;
        readonly dimensions: readonly DescriptiveInflectionDimension[];
      }
    ): void => {
      if (!form || !form.review || form.review.status !== "approved") {
        throw new Error("Cada forma descriptiva requiere revisión explícitamente aprobada.");
      }
      requireText(form.text, "La forma descriptiva aprobada", MAX_DESCRIPTIVE_PROFILE_LABEL_UNITS);
      if (!/[\p{L}\p{N}]/u.test(form.text)) {
        throw new Error("La forma descriptiva aprobada debe contener al menos una letra o número.");
      }
      if (!form.sourceEvidence || form.sourceEvidence.excerpt !== form.text) {
        throw new Error("La forma debe coincidir exactamente con su evidencia de procedencia.");
      }
      requireText(form.review.reviewId, "reviewId", 256);
      if (!Number.isSafeInteger(form.review.reviewedAt) || form.review.reviewedAt < 0) {
        throw new Error("reviewedAt debe ser un entero seguro no negativo.");
      }
      if (profileReviewIds.has(form.review.reviewId)) {
        throw new Error("Un perfil no puede reutilizar el mismo reviewId para varias formas.");
      }
      profileReviewIds.add(form.review.reviewId);

      if (formKind === "inflectional-variant") {
        const dimensions = variantMetadata?.dimensions;
        if (!Array.isArray(dimensions) || dimensions.length < 1 ||
            dimensions.length > INFLECTION_DIMENSIONS.length ||
            dimensions.some((dimension, index) =>
              !INFLECTION_DIMENSIONS.includes(dimension) || dimensions.indexOf(dimension) !== index
            ) ||
            !variantMetadata?.baseReviewId ||
            !profileReviewIds.has(variantMetadata.baseReviewId) ||
            variantMetadata.baseReviewId === form.review.reviewId) {
          throw new Error("La variante necesita dimensiones morfológicas válidas y una forma base revisada.");
        }
      }

      const normalized = normalizeLabel(form.text);
      if (!normalized) throw new Error("La forma queda vacía después de normalizarla.");
      if (profileLabelKeys.has(normalized)) {
        throw new Error("Un perfil no puede repetir descripciones equivalentes.");
      }
      profileLabelKeys.add(normalized);

      const evidence = form.sourceEvidence;
      const source = sourceByKey.get(snapshotKey(evidence.documentId, evidence.revision));
      if (!source) {
        throw new Error("Falta la instantánea de origen para verificar la evidencia aprobada.");
      }
      validateTextEvidence(source, evidence);

      profileFormCount += 1;
      totalLabels += 1;
      if (profileFormCount > MAX_DESCRIPTIVE_FORMS_PER_PROFILE ||
          totalLabels > MAX_DESCRIPTIVE_PROFILE_LABELS) {
        throw new Error("Los perfiles superan el límite de formas descriptivas aprobadas.");
      }

      const candidate: ProfileLabelCandidate = {
        entityId: entity.id,
        entityKind: entity.kind,
        approvedLabel: form.text,
        normalizedLabel: normalized,
        formKind,
        ...(variantMetadata ? {
          variantOfReviewId: variantMetadata.baseReviewId,
          variationDimensions: [...variantMetadata.dimensions]
        } : {}),
        reviewId: form.review.reviewId,
        reviewedAt: form.review.reviewedAt,
        profileEvidence: { ...evidence }
      };
      const candidates = groups.get(normalized) ?? [];
      candidates.push(candidate);
      groups.set(normalized, candidates);
    };

    for (const label of profile.labels) {
      registerApprovedForm(label, "base");
      const variants = label.variants === undefined ? [] : label.variants;
      if (!Array.isArray(variants) || variants.length > MAX_DESCRIPTIVE_VARIANTS_PER_LABEL) {
        throw new Error("Una forma base puede contener como máximo 20 variantes morfológicas.");
      }
      for (const variant of variants) {
        if (!variant || !Array.isArray(variant.dimensions)) {
          throw new Error("Cada variante debe declarar sus dimensiones morfológicas.");
        }
        registerApprovedForm(variant, "inflectional-variant", {
          baseReviewId: label.review.reviewId,
          dimensions: variant.dimensions
        });
      }
    }
  }

  for (const candidates of groups.values()) {
    candidates.sort((a, b) =>
      a.entityId.localeCompare(b.entityId) ||
      a.reviewId.localeCompare(b.reviewId)
    );
  }
  return groups;
}

/**
 * Vincula menciones descriptivas del documento actual con etiquetas de perfil
 * previamente aprobadas. Verifica la evidencia de origen, preserva candidatos
 * homónimos/etiquetas compartidas y no confirma la identidad en la mención nueva.
 */
export function discoverReviewedDescriptiveReferences(
  input: ReviewedDescriptiveReferenceInput
): ReviewedDescriptiveReferenceResult {
  if (!input || typeof input !== "object") {
    throw new Error("Entrada inválida para vincular referencias descriptivas revisadas.");
  }
  validateDocumentSnapshot(input.snapshot);
  const maxMatches = input.maxMatches ?? DEFAULT_DESCRIPTIVE_REFERENCE_MATCHES;
  if (!Number.isSafeInteger(maxMatches) || maxMatches < 1 ||
      maxMatches > MAX_DESCRIPTIVE_REFERENCE_MATCHES) {
    throw new Error("maxMatches fuera del límite permitido.");
  }

  const groups = buildProfileLabelGroups(input);
  if (groups.size === 0 || input.snapshot.text.length === 0) {
    return {
      findings: [],
      status: "complete",
      warnings: [],
      omissions: [],
      processedProfileLabels: 0
    };
  }

  const forms = [...groups.keys()].sort((a, b) =>
    b.length - a.length || compareStable(a, b)
  );
  const expression = "(?<![\\p{L}\\p{M}\\p{N}_])(?:" +
    forms.map(escapeRegExp).join("|") +
    ")(?![\\p{L}\\p{M}\\p{N}_])";
  if (expression.length > MAX_DESCRIPTIVE_PROFILE_PATTERN_UNITS) {
    throw new Error("Los perfiles generan un patrón excesivo; divida los perfiles en lotes.");
  }

  const normalizedText = normalizeTextWithSourceOffsets(input.snapshot.text);
  const matcher = new RegExp(expression, "gu");
  const findings: EngineFinding<DescriptiveReferenceValue>[] = [];
  let truncated = false;

  for (const match of normalizedText.value.matchAll(matcher)) {
    if (findings.length >= maxMatches) {
      truncated = true;
      break;
    }
    const normalizedStart = match.index;
    const normalizedEnd = normalizedStart + match[0].length;
    const start = normalizedText.originalStarts[normalizedStart];
    const end = normalizedText.originalEnds[normalizedEnd - 1];
    if (start === undefined || end === undefined || end <= start) {
      throw new Error("No se pudo recuperar el rango UTF-16 original de una referencia descriptiva.");
    }
    const profiles = groups.get(match[0]);
    if (!profiles || profiles.length === 0) {
      throw new Error("La coincidencia descriptiva no está vinculada a un perfil validado.");
    }

    const candidates: DescriptiveReferenceCandidate[] = profiles.map(profile => ({
      entityId: profile.entityId,
      entityKind: profile.entityKind,
      approvedLabel: profile.approvedLabel,
      formKind: profile.formKind,
      ...(profile.variantOfReviewId ? { variantOfReviewId: profile.variantOfReviewId } : {}),
      ...(profile.variationDimensions ? { variationDimensions: [...profile.variationDimensions] } : {}),
      reviewId: profile.reviewId,
      reviewedAt: profile.reviewedAt,
      profileEvidence: { ...profile.profileEvidence }
    }));
    const entityIds = [...new Set(candidates.map(candidate => candidate.entityId))].sort();
    const ambiguous = entityIds.length > 1;
    const evidence = createTextEvidence(input.snapshot, start, end);
    const surface = input.snapshot.text.slice(start, end);

    findings.push({
      id: "descriptive-reference:" + JSON.stringify([
        input.snapshot.projectId,
        input.snapshot.documentId,
        input.snapshot.revision,
        start,
        end,
        entityIds
      ]),
      kind: "descriptive-reference",
      status: ambiguous ? "ambiguous" : "candidate",
      value: {
        projectId: input.snapshot.projectId,
        surface,
        normalizedLabel: match[0],
        entityIds,
        candidates,
        reviewStatus: "candidate"
      },
      evidence: [evidence],
      explanation: ambiguous
        ? "La descripción aprobada pertenece a varios perfiles; la referencia del texto actual permanece ambigua."
        : "La descripción coincide con un perfil previamente aprobado; su asociación en este documento todavía requiere revisión.",
      limitations: [
        "La aprobación del perfil de origen no confirma automáticamente cada referencia posterior.",
        "Las etiquetas compartidas conservan todos sus candidatos y requieren desambiguación contextual.",
        "Solo se reconocen coincidencias literales normalizadas con límites de palabra; no se infieren paráfrasis."
      ],
      extractor: {
        name: "narrative-intelligence/reviewed-descriptive-references",
        version: DESCRIPTIVE_PROFILE_LINKER_VERSION
      }
    });
  }

  return {
    findings,
    status: truncated ? "partial" : "complete",
    warnings: truncated
      ? ["Se alcanzó maxMatches; existen coincidencias descriptivas posteriores sin procesar."]
      : [],
    omissions: truncated
      ? ["Las coincidencias posteriores al límite no se procesaron; su cantidad exacta no se calculó."]
      : [],
    processedProfileLabels: [...groups.values()].reduce((total, candidates) => total + candidates.length, 0)
  };
}
