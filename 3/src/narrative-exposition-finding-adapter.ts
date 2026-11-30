import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import { getFindingAdapterCoverageStatus, validateFindingAdapterLimitations } from "./finding-adapter-contract.js";
import { getFindingAdapterCoverageStatus, validateFindingAdapterLimitations } from "./finding-adapter-contract.js";
import {
  createEditorialFinding,
  type EditorialFindingValue
} from "./finding-taxonomy.js";
import {
  NARRATIVE_EXPOSITION_AUDIT_VERSION,
  type NarrativeExpositionAuditReport,
  type NarrativeExpositionSignal
} from "./narrative-exposition-audit.js";

export const NARRATIVE_EXPOSITION_FINDING_ADAPTER_VERSION = "0.1.0" as const;
export const MAX_EXPOSITION_FINDING_SIGNALS = 10_000;

export interface NarrativeExpositionFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: NarrativeExpositionAuditReport;
}
export interface NarrativeExpositionFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedSignalCount: number;
  readonly skippedSignalCount: number;
  readonly limitations: readonly string[];
}
function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}
function isRepeatSignal(value: unknown): value is NarrativeExpositionSignal {
  if (!value || typeof value !== "object") return false;
  const signal = value as Partial<NarrativeExpositionSignal>;
  return signal.reason === "information-repeated-across-narration-and-dialogue" &&
    typeof signal.sceneId === "string" && Boolean(signal.sceneId.trim()) &&
    Array.isArray(signal.blockIds) && signal.blockIds.length > 0 &&
    signal.blockIds.every(id => typeof id === "string" && Boolean(id.trim())) &&
    Array.isArray(signal.informationIds) && signal.informationIds.length > 0 &&
    signal.informationIds.every(id => typeof id === "string" && Boolean(id.trim())) &&
    Array.isArray(signal.evidence) && signal.evidence.length > 0 &&
    signal.evidence.length === signal.blockIds.length &&
    signal.evidence.every(item => item !== null && typeof item === "object");
}

/**
 * Convierte solo repetición de información identificada entre narración y diálogo.
 * Las proporciones de modalidad son métricas descriptivas y se omiten deliberadamente.
 */
export function adaptNarrativeExpositionReportToEditorialFindings(
  input: NarrativeExpositionFindingAdapterInput
): NarrativeExpositionFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" || !Array.isArray(input.report.signals)) {
    throw new TypeError("report.signals debe ser una lista.");
  }
  if (input.report.signals.length > MAX_EXPOSITION_FINDING_SIGNALS) {
    throw new RangeError("report.signals no puede superar 10.000 señales.");
  }

  const sourceLimitations = validateFindingAdapterLimitations(input.report.limitations);
  const sourceLimitations = validateFindingAdapterLimitations(input.report.limitations);
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedSignalCount = 0;
  for (const [index, candidate] of input.report.signals.entries()) {
    if (!isRepeatSignal(candidate)) {
      skippedSignalCount += 1;
      continue;
    }
    const signal = candidate;
    const informationIds = [...new Set(signal.informationIds ?? [])].sort();
    const blockIds = [...signal.blockIds].sort();
    const explanation = "La auditoría identificó información anotada como equivalente tanto en narración como en diálogo dentro de la misma escena. Puede ser recapitulación, énfasis, perspectiva o repetición deliberada; requiere revisión editorial.";
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":exposition:" + index,
      status: "candidate",
      domain: "style",
      category: "repetition",
      severity: "info",
      scope: "scene",
      reviewState: "unreviewed",
      recurrenceKey: "narrative-exposition:cross-mode-repeat:" +
        signal.sceneId + ":" + informationIds.join(","),
      impact: [
        explanation,
        "Escena: " + signal.sceneId + ".",
        "Información anotada: " + informationIds.join(", ") + ".",
        "Bloques relacionados: " + blockIds.join(", ") + "."
      ].join(" "),
      recommendation: "Comparar los pasajes y comprobar si la repetición aporta recapitulación, énfasis, contraste de perspectiva o una redundancia no intencional antes de proponer cambios.",
      evidence: signal.evidence,
      explanation,
      limitations: [
        "La equivalencia semántica de la información y la clasificación narración/diálogo proceden de anotaciones fuente; no se descubren aquí.",
        "La repetición entre narración y diálogo puede ser deliberada y no constituye por sí sola un defecto.",
        "Las señales de predominio de narración o diálogo son métricas descriptivas; se omiten y no se convierten en hallazgos.",
        "La cobertura parcial de bloques puede alterar la representación de la escena.",
        "El hallazgo permanece candidato y requiere revisión humana; el manuscrito no se modifica."
      ],
      extractor: {
        name: "narrative-exposition-finding-adapter",
        version: NARRATIVE_EXPOSITION_FINDING_ADAPTER_VERSION + "+" + NARRATIVE_EXPOSITION_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: getFindingAdapterCoverageStatus(skippedSignalCount, input.report.excludedAmbiguousBlocks), status: getFindingAdapterCoverageStatus(skippedSignalCount, input.report.excludedAmbiguousBlocks), findings: Object.freeze(findings),
    convertedSignalCount: findings.length,
    skippedSignalCount,
    limitations: Object.freeze([...sourceLimitations,...sourceLimitations,
      "Solo se convierten señales de información repetida entre narración y diálogo con evidencia completa.",
      "Las métricas de predominio modal se excluyen deliberadamente porque no prueban un defecto.",
      "Todos los resultados son candidate/unreviewed y no modifican el manuscrito."
    ])
  });
}
