import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import { getFindingAdapterCoverageStatus, validateFindingAdapterLimitations } from "./finding-adapter-contract.js";
import { getFindingAdapterCoverageStatus, validateFindingAdapterLimitations } from "./finding-adapter-contract.js";
import {
  createEditorialFinding,
  type EditorialFindingValue
} from "./finding-taxonomy.js";
import {
  NARRATIVE_RHYTHM_AUDIT_VERSION,
  type NarrativeRhythmAuditReport,
  type NarrativeRhythmSignal
} from "./narrative-rhythm-audit.js";

export const NARRATIVE_RHYTHM_FINDING_ADAPTER_VERSION = "0.1.0" as const;
export const MAX_NARRATIVE_RHYTHM_FINDING_SIGNALS = 10_000;

export interface NarrativeRhythmFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: NarrativeRhythmAuditReport;
}
export interface NarrativeRhythmFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedSignalCount: number;
  readonly skippedSignalCount: number;
  readonly limitations: readonly string[];
}
const EXPLANATIONS: Readonly<Record<NarrativeRhythmSignal["reason"], string>> = {
  "sharp-tension-shift-between-scenes":
    "La auditoría registró un cambio marcado entre los niveles medios de tensión anotados en escenas consecutivas.",
  "long-scene-with-high-annotated-tension":
    "La auditoría registró una escena extensa cuyo nivel medio de tensión anotado supera el umbral configurado.",
  "peak-without-subsequent-annotated-release":
    "La auditoría registró un beat marcado como pico sin una liberación de tensión anotada después dentro de la misma escena."
};
function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}
function validIds(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.length > 0 &&
    value.length <= 10_000 &&
    value.every(id => typeof id === "string" && Boolean(id.trim()) && id.length <= 256);
}
function isRhythmSignal(value: unknown): value is NarrativeRhythmSignal {
  if (!value || typeof value !== "object") return false;
  const signal = value as Partial<NarrativeRhythmSignal>;
  return typeof signal.reason === "string" &&
    Object.prototype.hasOwnProperty.call(EXPLANATIONS, signal.reason) &&
    validIds(signal.sceneIds) && validIds(signal.beatIds) &&
    Array.isArray(signal.evidence) && signal.evidence.length > 0 &&
    signal.evidence.length <= 10_000 &&
    (signal.metric === undefined ||
      (typeof signal.metric === "number" && Number.isFinite(signal.metric) &&
        signal.metric >= 0 && signal.metric <= 10));
}

/**
 * Convierte patrones anotados de ritmo en candidatos editoriales informativos.
 * No impone una curva de tensión universal ni juzga la duración de una escena.
 */
export function adaptNarrativeRhythmReportToEditorialFindings(
  input: NarrativeRhythmFindingAdapterInput
): NarrativeRhythmFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") {
    throw new TypeError("snapshot es obligatorio.");
  }
  if (!input.report || typeof input.report !== "object" ||
      !Array.isArray(input.report.signals)) {
    throw new TypeError("report.signals debe ser una lista.");
  }
  if (input.report.signals.length > MAX_NARRATIVE_RHYTHM_FINDING_SIGNALS) {
    throw new RangeError("report.signals no puede superar 10.000 señales.");
  }

  const sourceLimitations = validateFindingAdapterLimitations(input.report.limitations);
  const sourceLimitations = validateFindingAdapterLimitations(input.report.limitations);
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedSignalCount = 0;
  for (const [index, candidate] of input.report.signals.entries()) {
    if (!isRhythmSignal(candidate)) {
      skippedSignalCount += 1;
      continue;
    }
    const signal = candidate;
    const sceneIds = [...signal.sceneIds].sort();
    const beatIds = [...signal.beatIds].sort();
    const explanation = EXPLANATIONS[signal.reason];
    const metricText = signal.metric === undefined
      ? ""
      : " Métrica anotada: " + signal.metric + ".";
    const impact = [
      explanation,
      "Escenas relacionadas: " + sceneIds.join(", ") + ".",
      "Beats relacionados: " + beatIds.join(", ") + ".",
      metricText
    ].join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":rhythm:" + index,
      status: "candidate",
      domain: "style",
      category: "rhythm",
      severity: "info",
      scope: sceneIds.length > 1 ? "document" : "scene",
      reviewState: "unreviewed",
      recurrenceKey: "narrative-rhythm:" + signal.reason + ":" +
        sceneIds.join(",") + ":" + beatIds.join(","),
      impact,
      recommendation: "Revisar el contexto, el género, la función de la escena y la curva narrativa completa antes de decidir si el patrón necesita ajuste.",
      evidence: signal.evidence,
      explanation,
      limitations: [
        "Los límites de escena, los beats, la tensión y sus movimientos proceden de anotaciones previas; este adaptador no los infiere del manuscrito.",
        "Un cambio brusco de tensión puede ser deliberado y eficaz; no constituye por sí mismo un defecto.",
        "Una escena larga con tensión alta no demuestra exceso de longitud ni falta de ritmo.",
        "Un pico sin liberación anotada puede ser un cliffhanger, un final abierto, una decisión de género o una anotación incompleta.",
        "No existe una curva universal de tensión válida para todos los géneros, voces y estructuras.",
        "El hallazgo permanece candidate/unreviewed y requiere decisión humana; el manuscrito no se modifica."
      ],
      extractor: {
        name: "narrative-rhythm-finding-adapter",
        version: NARRATIVE_RHYTHM_FINDING_ADAPTER_VERSION + "+" + NARRATIVE_RHYTHM_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: getFindingAdapterCoverageStatus(skippedSignalCount, input.report.excludedAmbiguousScenes + input.report.excludedAmbiguousBeats), status: getFindingAdapterCoverageStatus(skippedSignalCount, input.report.excludedAmbiguousScenes + input.report.excludedAmbiguousBeats), findings: Object.freeze(findings),
    convertedSignalCount: findings.length,
    skippedSignalCount,
    limitations: Object.freeze([...sourceLimitations,...sourceLimitations,
      "Solo se convierten señales reconocidas con IDs y evidencia localizada.",
      "Los patrones de tensión son descriptivos y contextuales, no reglas normativas de ritmo.",
      "Todos los resultados permanecen candidate/unreviewed y no modifican el manuscrito."
    ])
  });
}
