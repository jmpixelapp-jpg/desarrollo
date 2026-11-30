import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  NARRATIVE_CONTEXT_GAP_AUDIT_VERSION,
  type NarrativeContextGapAuditReport,
  type NarrativeContextGapSignal
} from "./narrative-context-gap-audit.js";

export const NARRATIVE_CONTEXT_GAP_FINDING_ADAPTER_VERSION = "0.1.0" as const;
export const MAX_CONTEXT_GAP_FINDING_SIGNALS = 10_000;

export interface NarrativeContextGapFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: NarrativeContextGapAuditReport;
}
export interface NarrativeContextGapFindingAdapterResult {
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedSignalCount: number;
  readonly skippedSignalCount: number;
  readonly limitations: readonly string[];
}
interface Mapping {
  readonly category: FindingCategory;
  readonly severity: FindingSeverity;
  readonly explanation: string;
}
const MAPPINGS: Readonly<Record<NarrativeContextGapSignal["reason"], Mapping>> = {
  "required-context-marked-missing": {
    category: "missing-information",
    severity: "moderate",
    explanation: "La fuente narrativa marcó como ausente una información requerida por este pasaje. La señal no demuestra por sí sola que el lector no pueda comprenderlo ni que la información falte en el libro completo."
  },
  "context-introduced-after-dependent-passage": {
    category: "missing-information",
    severity: "minor",
    explanation: "La información vinculada aparece después del pasaje que depende de ella en el orden textual. Puede ser una revelación deliberada, una analepsis o una estructura de misterio."
  },
  "context-intentionally-withheld": {
    category: "missing-information",
    severity: "info",
    explanation: "La fuente clasificó esta información como retenida intencionalmente. Se presenta para revisión contextual, no como defecto: puede sostener misterio, suspense o sorpresa."
  }
};
function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}
function isValidSignal(signal: NarrativeContextGapSignal | null | undefined): signal is NarrativeContextGapSignal {
  return Boolean(signal && typeof signal === "object" &&
    Object.prototype.hasOwnProperty.call(MAPPINGS, signal.reason) &&
    typeof signal.dependencyId === "string" && signal.dependencyId.trim() &&
    typeof signal.sceneId === "string" && signal.sceneId.trim() &&
    typeof signal.requiredInformationId === "string" && signal.requiredInformationId.trim() &&
    signal.dependentEvidence !== null && typeof signal.dependentEvidence === "object" &&
    typeof signal.dependentEvidence.projectId === "string" &&
    typeof signal.dependentEvidence.documentId === "string" &&
    Number.isSafeInteger(signal.dependentEvidence.revision) &&
    Number.isSafeInteger(signal.dependentEvidence.start) &&
    Number.isSafeInteger(signal.dependentEvidence.end) &&
    typeof signal.dependentEvidence.excerpt === "string" &&
    ["identity", "background", "motivation", "cause", "time", "place", "object", "other"].includes(signal.requirementKind) &&
    (signal.reason !== "context-introduced-after-dependent-passage" ||
      (signal.prerequisiteEvidence !== null && typeof signal.prerequisiteEvidence === "object")));
}

/** Convierte señales de contexto ya auditadas en candidatos editoriales; no deduce lagunas ni juzga misterios. */
export function adaptNarrativeContextGapReportToEditorialFindings(
  input: NarrativeContextGapFindingAdapterInput
): NarrativeContextGapFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" || !Array.isArray(input.report.signals)) {
    throw new TypeError("report.signals debe ser una lista.");
  }
  if (input.report.signals.length > MAX_CONTEXT_GAP_FINDING_SIGNALS) {
    throw new RangeError("report.signals no puede superar 10.000 señales.");
  }

  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedSignalCount = 0;
  for (const [index, candidate] of input.report.signals.entries()) {
    const signal = candidate as NarrativeContextGapSignal | null | undefined;
    if (!isValidSignal(signal)) {
      skippedSignalCount += 1;
      continue;
    }
    const mapping = MAPPINGS[signal.reason];
    const evidence = signal.prerequisiteEvidence
      ? [signal.dependentEvidence, signal.prerequisiteEvidence]
      : [signal.dependentEvidence];
    const impact = [
      mapping.explanation,
      "Escena: " + signal.sceneId + ".",
      "Información requerida: " + signal.requiredInformationId + ".",
      "Tipo de requisito: " + signal.requirementKind + ".",
      "Dependencia de origen: " + signal.dependencyId + "."
    ].join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":context-gap:" + index,
      status: "candidate",
      domain: "omission",
      category: mapping.category,
      severity: mapping.severity,
      scope: "scene",
      reviewState: "unreviewed",
      recurrenceKey: "narrative-context-gap:" + signal.reason + ":" +
        signal.sceneId + ":" + signal.requiredInformationId,
      impact,
      recommendation: "Revisar el pasaje y su contexto antes de aceptar o descartar la señal; comprobar el alcance completo, el orden narrativo y si la retención de información es intencional.",
      evidence,
      explanation: mapping.explanation,
      limitations: [
        "La señal procede de dependencias de contexto anotadas previamente; este adaptador no determina qué necesita saber el lector.",
        "missing significa que la fuente marcó la información como ausente dentro del alcance examinado, no que esté ausente del libro completo.",
        "Una introducción posterior puede ser una revelación deliberada, una analepsis o una decisión de estructura.",
        "La información retenida intencionalmente no se clasifica como defecto confirmado.",
        "La cobertura, identidad de la información y relación entre pasajes dependen de la auditoría fuente.",
        "La decisión editorial corresponde al usuario y el manuscrito permanece inalterado."
      ],
      extractor: {
        name: "narrative-context-gap-finding-adapter",
        version: NARRATIVE_CONTEXT_GAP_FINDING_ADAPTER_VERSION + "+" + NARRATIVE_CONTEXT_GAP_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    findings: Object.freeze(findings),
    convertedSignalCount: findings.length,
    skippedSignalCount,
    limitations: Object.freeze([
      "Todas las señales convertidas permanecen candidate/unreviewed y requieren revisión humana.",
      "Las dependencias ambiguas y desconocidas se excluyen antes de la conversión por la auditoría fuente.",
      "El adaptador no demuestra que una laguna perjudique la comprensión ni decide si un misterio debe explicarse.",
      "La evidencia se valida contra la revisión exacta del snapshot y conserva sus offsets UTF-16."
    ])
  });
}
