import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_DESCRIPTIVE_REFERENCE_ADAPTER_VERSION = "0.1.0" as const;
export const MAX_DESCRIPTIVE_REFERENCE_FINDINGS = 5_000;
export const MAX_DESCRIPTIVE_REFERENCE_CANDIDATES = 5_000;

export interface NarrativeDescriptiveReferenceCandidate {
  readonly entityId: string;
  readonly entityKind: "character";
  readonly approvedLabel: string;
  readonly formKind: "base" | "inflectional-variant";
  readonly variantOfReviewId?: string;
  readonly variationDimensions?: readonly string[];
  readonly reviewId: string;
  readonly reviewedAt: number;
  readonly profileEvidence: TextEvidence;
}

export interface NarrativeDescriptiveReference {
  readonly findingId: string;
  readonly surface: string;
  readonly normalizedLabel: string;
  readonly entityIds: readonly string[];
  readonly candidates: readonly NarrativeDescriptiveReferenceCandidate[];
  readonly status: "candidate" | "ambiguous";
  readonly reviewStatus: "candidate";
  readonly evidence: TextEvidence;
}

export interface NarrativeDescriptiveReferenceAdapterInput {
  readonly snapshot: DocumentSnapshot;
  /** Snapshots históricos requeridos para validar la evidencia de perfiles aprobados. */
  readonly sourceSnapshots: readonly DocumentSnapshot[];
  /** Resultado serializado de discoverReviewedDescriptiveReferences de Carpeta 2. */
  readonly discovery: unknown;
}

export interface NarrativeDescriptiveReferenceAdapterResult {
  readonly status: "complete" | "partial";
  readonly adapterVersion: typeof NARRATIVE_DESCRIPTIVE_REFERENCE_ADAPTER_VERSION;
  readonly references: readonly NarrativeDescriptiveReference[];
  readonly source: {
    readonly extractor: "narrative-intelligence/reviewed-descriptive-references";
    readonly extractorVersion: string;
    readonly processedProfileLabels: number;
    readonly processedReferences: number;
    readonly ambiguousReferences: number;
    readonly warnings: readonly string[];
    readonly omissions: readonly string[];
  };
  readonly limitations: readonly string[];
}

type Obj = Record<string, unknown>;
function isRecord(value: unknown): value is Obj {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
function requireString(value: unknown, label: string, max = 256): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new TypeError(label + " debe ser un texto no vacío de hasta " + max + " unidades.");
  }
}
function requireMessages(value: unknown, label: string): readonly string[] {
  if (!Array.isArray(value) || value.length > 1_000) throw new TypeError(label + " debe ser una lista acotada.");
  return value.map((item, index) => {
    if (typeof item !== "string" || !item.trim() || item.length > 2_000) {
      throw new TypeError(label + "[" + index + "] inválido.");
    }
    return item;
  });
}
function snapshotKey(documentId: string, revision: number): string {
  return JSON.stringify([documentId, revision]);
}
function adaptEvidence(
  raw: unknown,
  snapshots: ReadonlyMap<string, DocumentSnapshot>,
  projectId: string,
  label: string
): TextEvidence {
  if (!isRecord(raw)) throw new TypeError(label + " debe ser un objeto.");
  requireString(raw.documentId, label + ".documentId");
  if (!Number.isSafeInteger(raw.revision) || (raw.revision as number) < 0 ||
      !Number.isSafeInteger(raw.start) || !Number.isSafeInteger(raw.end) ||
      (raw.start as number) < 0 || (raw.end as number) <= (raw.start as number) ||
      typeof raw.excerpt !== "string") {
    throw new TypeError(label + " contiene revisión, offsets o extracto inválidos.");
  }
  const source = snapshots.get(snapshotKey(raw.documentId, raw.revision as number));
  if (!source || source.projectId !== projectId ||
      (raw.end as number) > source.text.length ||
      source.text.slice(raw.start as number, raw.end as number) !== raw.excerpt) {
    throw new RangeError(label + " no coincide con una instantánea de origen exacta del mismo proyecto.");
  }
  return Object.freeze({
    projectId,
    documentId: source.documentId,
    revision: source.revision,
    start: raw.start as number,
    end: raw.end as number,
    excerpt: raw.excerpt
  });
}

/**
 * Adapta referencias descriptivas vinculadas a perfiles previamente aprobados.
 * Valida tanto la mención actual como la procedencia histórica; no resuelve identidades.
 */
export function adaptNarrativeDescriptiveReferences(
  input: NarrativeDescriptiveReferenceAdapterInput
): NarrativeDescriptiveReferenceAdapterResult {
  if (!isRecord(input) || !isRecord(input.snapshot)) throw new TypeError("input.snapshot es obligatorio.");
  const snapshot = input.snapshot;
  requireString(snapshot.projectId, "snapshot.projectId");
  requireString(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || (snapshot.revision as number) < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (!Array.isArray(input.sourceSnapshots) || input.sourceSnapshots.length > 500) {
    throw new RangeError("sourceSnapshots debe contener hasta 500 instantáneas históricas.");
  }
  const snapshots = new Map<string, DocumentSnapshot>();
  snapshots.set(snapshotKey(snapshot.documentId, snapshot.revision as number), snapshot as unknown as DocumentSnapshot);
  let totalSourceTextUnits = 0;
  for (const source of input.sourceSnapshots) {
    if (!isRecord(source)) throw new TypeError("Cada sourceSnapshot debe ser un objeto.");
    requireString(source.projectId, "sourceSnapshot.projectId");
    requireString(source.documentId, "sourceSnapshot.documentId");
    if (source.projectId !== snapshot.projectId ||
        !Number.isSafeInteger(source.revision) || (source.revision as number) < 0 ||
        typeof source.text !== "string") {
      throw new TypeError("Una instantánea histórica pertenece a otro proyecto o está mal formada.");
    }
    totalSourceTextUnits += source.text.length;
    if (totalSourceTextUnits > 25_000_000) throw new RangeError("Las instantáneas históricas superan 25 millones de unidades.");
    const key = snapshotKey(source.documentId, source.revision as number);
    if (snapshots.has(key)) throw new RangeError("Hay instantáneas de origen duplicadas.");
    snapshots.set(key, source as unknown as DocumentSnapshot);
  }
  if (!isRecord(input.discovery)) throw new TypeError("discovery debe ser el resultado del productor de Carpeta 2.");
  const discovery = input.discovery;
  if (discovery.status !== "complete" && discovery.status !== "partial") {
    throw new TypeError("discovery.status debe ser complete o partial.");
  }
  if (!Array.isArray(discovery.findings) || discovery.findings.length > MAX_DESCRIPTIVE_REFERENCE_FINDINGS) {
    throw new RangeError("discovery.findings supera el límite de 5.000.");
  }
  if (!Number.isSafeInteger(discovery.processedProfileLabels) ||
      (discovery.processedProfileLabels as number) < 0) {
    throw new TypeError("processedProfileLabels debe ser un entero no negativo.");
  }
  const versions = new Set<string>();
  const references = discovery.findings.map((raw: unknown, index: number) => {
    if (!isRecord(raw) || raw.kind !== "descriptive-reference" ||
        (raw.status !== "candidate" && raw.status !== "ambiguous") ||
        !isRecord(raw.value) || !isRecord(raw.extractor) ||
        raw.extractor.name !== "narrative-intelligence/reviewed-descriptive-references") {
      throw new TypeError("findings[" + index + "] no cumple el contrato de referencias descriptivas.");
    }
    requireString(raw.id, "finding.id", 1_500_000);
    requireString(raw.extractor.version, "extractor.version", 64);
    versions.add(raw.extractor.version);
    const value = raw.value;
    if (value.projectId !== snapshot.projectId || value.reviewStatus !== "candidate") {
      throw new TypeError("La referencia descriptiva pertenece a otro proyecto o tiene un estado no admitido.");
    }
    requireString(value.surface, "surface", 500);
    requireString(value.normalizedLabel, "normalizedLabel", 500);
    if (value.surface.normalize("NFC").toLowerCase().replace(/\s+/gu, " ").trim() !== value.normalizedLabel) {
      throw new RangeError("normalizedLabel no corresponde a surface.");
    }
    const evidenceList = raw.evidence;
    if (!Array.isArray(evidenceList) || evidenceList.length !== 1) {
      throw new TypeError("Cada referencia descriptiva debe contener exactamente una evidencia actual.");
    }
    const evidence = adaptEvidence(evidenceList[0], snapshots, snapshot.projectId as string, "evidence[0]");
    if (evidence.documentId !== snapshot.documentId || evidence.revision !== snapshot.revision ||
        evidence.excerpt !== value.surface) {
      throw new RangeError("La evidencia de la referencia no coincide con el snapshot actual y surface.");
    }
    if (!Array.isArray(value.candidates) || value.candidates.length < 1 ||
        value.candidates.length > MAX_DESCRIPTIVE_REFERENCE_CANDIDATES) {
      throw new RangeError("La lista de candidatos descriptivos es inválida o excesiva.");
    }
    const candidates: NarrativeDescriptiveReferenceCandidate[] = [];
    const entityIds = new Set<string>();
    for (let candidateIndex = 0; candidateIndex < value.candidates.length; candidateIndex += 1) {
      const candidate = value.candidates[candidateIndex];
      if (!isRecord(candidate)) throw new TypeError("Candidato descriptivo mal formado.");
      requireString(candidate.entityId, "candidate.entityId");
      requireString(candidate.entityKind, "candidate.entityKind", 128);
      requireString(candidate.approvedLabel, "candidate.approvedLabel", 120);
      requireString(candidate.reviewId, "candidate.reviewId");
      if (candidate.entityKind !== "character" ||
          (candidate.formKind !== "base" && candidate.formKind !== "inflectional-variant") ||
          !Number.isSafeInteger(candidate.reviewedAt) || (candidate.reviewedAt as number) < 0 ||
          false) {
        throw new TypeError("El candidato debe proceder de una forma de personaje aprobada y única.");
      }
      const profileEvidence = adaptEvidence(
        candidate.profileEvidence, snapshots, snapshot.projectId as string,
        "candidate.profileEvidence"
      );
      if (profileEvidence.excerpt !== candidate.approvedLabel) {
        throw new RangeError("approvedLabel no coincide con la evidencia histórica aprobada.");
      }
      if (candidate.formKind === "inflectional-variant") {
        requireString(candidate.variantOfReviewId, "candidate.variantOfReviewId");
        const dimensions = candidate.variationDimensions;
        const allowedDimensions = ["gender", "number", "degree", "person", "tense", "other"];
        if (!Array.isArray(dimensions) || dimensions.length < 1 ||
            dimensions.length > allowedDimensions.length ||
            dimensions.some((item: unknown) => typeof item !== "string" ||
              !allowedDimensions.includes(item) || dimensions.indexOf(item) !== dimensions.lastIndexOf(item)) ||
            candidate.variantOfReviewId === candidate.reviewId) {
          throw new TypeError("La variante debe conservar dimensiones morfológicas aprobadas, únicas y distintas de su propia revisión.");
        }
      } else if (candidate.variantOfReviewId !== undefined || candidate.variationDimensions !== undefined) {
        throw new TypeError("Una forma base no puede declarar metadatos de variante.");
      }
      entityIds.add(candidate.entityId);
      candidates.push(Object.freeze({
        entityId: candidate.entityId,
        entityKind: "character" as const,
        approvedLabel: candidate.approvedLabel,
        formKind: candidate.formKind,
        ...(candidate.variantOfReviewId === undefined ? {} : { variantOfReviewId: candidate.variantOfReviewId as string }),
        ...(candidate.variationDimensions === undefined ? {} : { variationDimensions: Object.freeze([...(candidate.variationDimensions as string[])]) }),
        reviewId: candidate.reviewId,
        reviewedAt: candidate.reviewedAt as number,
        profileEvidence
      }));
    }
    const declaredIds = value.entityIds;
    if (!Array.isArray(declaredIds) ||
        declaredIds.some((id: unknown) => typeof id !== "string") ||
        new Set(declaredIds).size !== declaredIds.length ||
        [...entityIds].sort().join("\u0000") !== [...declaredIds].sort().join("\u0000")) {
      throw new RangeError("entityIds no coincide exactamente con los candidatos.");
    }
    const expectedStatus = entityIds.size > 1 ? "ambiguous" : "candidate";
    if (raw.status !== expectedStatus) {
      throw new RangeError("El estado candidate/ambiguous no coincide con las identidades candidatas.");
    }
    return Object.freeze({
      findingId: raw.id,
      surface: value.surface,
      normalizedLabel: value.normalizedLabel,
      entityIds: Object.freeze([...declaredIds as string[]]),
      candidates: Object.freeze(candidates),
      status: expectedStatus,
      reviewStatus: "candidate" as const,
      evidence
    });
  });
  if (versions.size > 1) throw new TypeError("No se pueden mezclar versiones del extractor en una misma respuesta.");
  return Object.freeze({
    status: discovery.status,
    adapterVersion: NARRATIVE_DESCRIPTIVE_REFERENCE_ADAPTER_VERSION,
    references: Object.freeze(references),
    source: Object.freeze({
      extractor: "narrative-intelligence/reviewed-descriptive-references" as const,
      extractorVersion: versions.values().next().value ?? "unknown",
      processedProfileLabels: discovery.processedProfileLabels as number,
      processedReferences: references.length,
      ambiguousReferences: references.filter(item => item.status === "ambiguous").length,
      warnings: Object.freeze(requireMessages(discovery.warnings, "discovery.warnings")),
      omissions: Object.freeze(requireMessages(discovery.omissions, "discovery.omissions"))
    }),
    limitations: Object.freeze([
      "La aprobación histórica valida la etiqueta del perfil, no confirma la identidad de cada referencia posterior.",
      "Las descripciones compartidas conservan todos sus candidatos y permanecen ambiguas.",
      "Solo se reciben coincidencias literales normalizadas; no se infieren paráfrasis ni atributos nuevos.",
      "Las evidencias históricas requieren sus snapshots originales para comprobar procedencia y extracto.",
      "El adaptador no extrae entidades, no vuelve a buscar descripciones y no modifica el manuscrito."
    ])
  });
}
