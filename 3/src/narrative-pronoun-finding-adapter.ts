import type { DocumentSnapshot, EngineFinding, TextEvidence } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue
} from "./finding-taxonomy.js";

export const NARRATIVE_PRONOUN_FINDING_ADAPTER_VERSION = "0.1.0" as const;
export const MAX_PRONOUN_EDITORIAL_REFERENCES = 5_000;

export interface NarrativePronounFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  /** Salida serializada de adaptNarrativePronounAntecedents. */
  readonly report: unknown;
}

export interface NarrativePronounFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedAmbiguousCount: number;
  readonly convertedUnresolvedCount: number;
  readonly skippedSingleCandidateCount: number;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly limitations: readonly string[];
}

type Obj = Record<string, unknown>;
const record = (value: unknown): value is Obj =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const nonempty = (value: unknown, max = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const safe = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);

function requireMessages(value: unknown, label: string): readonly string[] {
  if (!Array.isArray(value) || value.length > 1_000) {
    throw new TypeError(label + " debe ser una lista acotada.");
  }
  const result: string[] = [];
  for (const item of value as unknown[]) {
    if (typeof item !== "string" || !item.trim() || item.length > 2_000) {
      throw new TypeError(label + " contiene un mensaje inválido.");
    }
    result.push(item);
  }
  return Object.freeze(result);
}

function validateEvidence(
  raw: unknown,
  snapshot: DocumentSnapshot,
  label: string
): TextEvidence {
  if (!record(raw) || raw.projectId !== snapshot.projectId ||
      raw.documentId !== snapshot.documentId || raw.revision !== snapshot.revision ||
      !safe(raw.start) || !safe(raw.end) || raw.start < 0 ||
      raw.end <= raw.start || raw.end > snapshot.text.length ||
      typeof raw.excerpt !== "string" ||
      snapshot.text.slice(raw.start, raw.end) !== raw.excerpt) {
    throw new RangeError(label + " no coincide con el snapshot exacto.");
  }
  return Object.freeze({
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    start: raw.start,
    end: raw.end,
    excerpt: raw.excerpt
  });
}

/** Convierte solo referencias pronominales ambiguas/no resueltas en hallazgos editoriales candidatos. */
export function adaptPronounAntecedentReportToEditorialFindings(
  input: NarrativePronounFindingAdapterInput
): NarrativePronounFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  if (!nonempty(input.auditId, 160)) throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object" ||
      !nonempty(snapshot.projectId) || !nonempty(snapshot.documentId) ||
      !safe(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (!record(input.report)) throw new TypeError("report debe ser un resultado del adaptador pronominal.");
  const report = input.report;
  if (report.status !== "complete" && report.status !== "partial") {
    throw new TypeError("report.status debe ser complete o partial.");
  }
  if (!record(report.source) ||
      report.source.extractor !== "narrative-intelligence/pronoun-antecedents" ||
      !nonempty(report.source.extractorVersion, 64)) {
    throw new TypeError("report.source no identifica el extractor de antecedentes pronominales.");
  }
  if (!Array.isArray(report.references) ||
      report.references.length > MAX_PRONOUN_EDITORIAL_REFERENCES) {
    throw new RangeError("report.references supera el límite permitido.");
  }
  const references: readonly unknown[] = report.references;
  const source = report.source;
  const warnings = requireMessages(source.warnings, "source.warnings");
  const omissions = requireMessages(source.omissions, "source.omissions");
  if (!safe(source.processedReferences) || source.processedReferences !== references.length ||
      !safe(source.singleCandidateCount) || !safe(source.ambiguousCount) ||
      !safe(source.unresolvedCount) ||
      source.singleCandidateCount + source.ambiguousCount + source.unresolvedCount !== references.length) {
    throw new RangeError("Los contadores de source no coinciden con las referencias recibidas.");
  }

  const findings: EngineFinding<EditorialFindingValue>[] = [];
  const seenIds = new Set<string>();
  let convertedAmbiguousCount = 0;
  let convertedUnresolvedCount = 0;
  let skippedSingleCandidateCount = 0;

  for (let index = 0; index < references.length; index += 1) {
    const reference = references[index];
    if (!record(reference) || !nonempty(reference.findingId, 256) ||
        (reference.role !== "speaker" && reference.role !== "addressee") ||
        !nonempty(reference.pronoun, 64) ||
        reference.resolutionStatus !== "not-confirmed" ||
        reference.reviewStatus !== "candidate" ||
        !Array.isArray(reference.candidates)) {
      throw new TypeError("references[" + index + "] no cumple el contrato de candidato pronominal.");
    }
    if (seenIds.has(reference.findingId)) throw new RangeError("findingId pronominal duplicado.");
    seenIds.add(reference.findingId);
    const pronounEvidence = validateEvidence(
      reference.pronounEvidence, snapshot, "references[" + index + "].pronounEvidence"
    );
    const candidates: readonly unknown[] = reference.candidates;
    const candidateEvidence: TextEvidence[] = [];
    const candidateIds = new Set<string>();
    for (let candidateIndex = 0; candidateIndex < candidates.length; candidateIndex += 1) {
      const candidate = candidates[candidateIndex];
      if (!record(candidate) || !nonempty(candidate.entityId, 256) ||
          !nonempty(candidate.entityKind, 128) || !nonempty(candidate.matchedForm, 256) ||
          (candidate.matchType !== "canonical-name" && candidate.matchType !== "alias") ||
          candidate.grammaticalCompatibility !== "not-assessed" ||
          !safe(candidate.distanceInUtf16) || candidate.distanceInUtf16 < 0) {
        throw new TypeError("references[" + index + "].candidates[" + candidateIndex + "] inválido: identidad, forma o distancia.");
      }
      if (candidateIds.has(candidate.entityId)) throw new RangeError("Una referencia repite el mismo entityId candidato.");
      candidateIds.add(candidate.entityId);
      const evidence = validateEvidence(
        candidate.mentionEvidence, snapshot,
        "references[" + index + "].candidates[" + candidateIndex + "].mentionEvidence"
      );
      if (evidence.excerpt !== candidate.matchedForm ||
          evidence.end > pronounEvidence.start ||
          pronounEvidence.start - evidence.end !== candidate.distanceInUtf16) {
        throw new RangeError("La forma o distancia del antecedente candidato no coincide con la evidencia.");
      }
      candidateEvidence.push(evidence);
    }

    if (reference.candidateStatus === "single-candidate") {
      if (candidates.length !== 1) throw new RangeError("single-candidate exige exactamente un candidato.");
      skippedSingleCandidateCount += 1;
      continue;
    }
    if (reference.candidateStatus === "ambiguous") {
      if (candidates.length < 2) throw new RangeError("ambiguous exige al menos dos candidatos.");
      convertedAmbiguousCount += 1;
    } else if (reference.candidateStatus === "unresolved") {
      if (candidates.length !== 0) throw new RangeError("unresolved exige cero candidatos.");
      convertedUnresolvedCount += 1;
    } else {
      throw new TypeError("candidateStatus no está admitido.");
    }

    const ambiguous = reference.candidateStatus === "ambiguous";
    const evidence = [pronounEvidence, ...candidateEvidence];
    const impact = ambiguous
      ? "El pronombre «" + reference.pronoun + "» tiene " + candidates.length +
        " antecedentes nominales candidatos; la referencia no está confirmada."
      : "No se encontró un antecedente nominal explícito para «" + reference.pronoun +
        "» dentro del alcance analizado; esto no demuestra que el referente esté ausente del contexto.";
    const explanation = ambiguous
      ? "La capa pronominal upstream conserva varias identidades posibles y no decide la correferencia."
      : "La capa pronominal upstream no encontró un antecedente explícito dentro de su alcance y límites.";
    findings.push(createEditorialFinding(snapshot, {
      id: input.auditId + ":pronoun-reference:" + reference.findingId,
      status: "candidate",
      domain: "linguistic",
      category: "ambiguity",
      severity: ambiguous ? "moderate" : "minor",
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "pronoun-reference:" + reference.findingId,
      impact,
      recommendation: "Revisar la oración y el contexto narrativo inmediato; aclarar el referente solo si la lectura resulta realmente ambigua.",
      evidence,
      explanation,
      limitations: [
        "El resultado procede de candidatos pronominales explícitos; no confirma correferencia.",
        "La ambigüedad puede ser deliberada y la ausencia de candidato puede deberse al alcance o a límites del extractor.",
        "No se infiere un referente por proximidad, género gramatical ni ausencia de otras entidades.",
        "El hallazgo permanece candidate/unreviewed y requiere decisión editorial humana."
      ],
      extractor: {
        name: "narrative-pronoun-referential-finding-adapter",
        version: NARRATIVE_PRONOUN_FINDING_ADAPTER_VERSION + "+" + source.extractorVersion
      }
    }));
  }

  return Object.freeze({
    status: report.status,
    findings: Object.freeze(findings),
    convertedAmbiguousCount,
    convertedUnresolvedCount,
    skippedSingleCandidateCount,
    warnings,
    omissions,
    limitations: Object.freeze([
      "Solo se emiten hallazgos para estados ambiguous y unresolved; un único candidato no se presenta como defecto.",
      "Todas las salidas permanecen candidate/unreviewed.",
      "El adaptador no ejecuta análisis adicional ni modifica el manuscrito."
    ])
  });
}
