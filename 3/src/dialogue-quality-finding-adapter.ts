import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  DIALOGUE_QUALITY_AUDIT_VERSION,
  type DialogueQualityAuditReport,
  type DialogueQualitySignal
} from "./dialogue-quality-audit.js";

export const DIALOGUE_QUALITY_FINDING_ADAPTER_VERSION = "0.1.0" as const;
export interface DialogueQualityFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: DialogueQualityAuditReport;
}
export interface DialogueQualityFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedSignalCount: number;
  readonly skippedSignalCount: number;
  readonly limitations: readonly string[];
}
interface Mapping {
  readonly domain: EditorialFindingValue["domain"];
  readonly category: FindingCategory;
  readonly severity: FindingSeverity;
  readonly explanation: string;
}
const MAPPINGS: Readonly<Record<DialogueQualitySignal["reason"], Mapping>> = {
  "repeated-identical-utterance": {
    domain: "style", category: "dialogue", severity: "info",
    explanation: "Se repite una intervención idéntica dentro de la escena; puede ser énfasis, cita, ritual o recurso estilístico deliberado."
  },
  "long-monologue": {
    domain: "style", category: "rhythm", severity: "info",
    explanation: "La intervención supera el umbral configurable de extensión; la longitud por sí sola no demuestra un problema de ritmo."
  },
  "question-without-linked-answer-in-scene": {
    domain: "plot", category: "open-thread", severity: "info",
    explanation: "La pregunta no tiene una respuesta enlazada posterior dentro de esta escena y este conjunto de datos; puede responderse en otro lugar o quedar abierta deliberadamente."
  },
  "possible-voice-similarity": {
    domain: "style", category: "voice", severity: "info",
    explanation: "Los perfiles léxicos de dos hablantes presentan similitud; el tema compartido y el tamaño de muestra pueden explicar el solapamiento."
  }
};
function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}
function validId(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 256;
}

/** Convierte señales estructurales de calidad del diálogo; omite señales sin evidencia textual localizable. */
export function adaptDialogueQualityReportToEditorialFindings(
  input: DialogueQualityFindingAdapterInput
): DialogueQualityFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" || !Array.isArray(input.report.signals)) {
    throw new TypeError("report.signals debe ser una lista.");
  }
  if (!Array.isArray(input.report.limitations) || input.report.limitations.length > 1_000 ||
      input.report.limitations.some(item => typeof item !== "string" || !item.trim() || item.length > 2_000)) {
    throw new TypeError("report.limitations debe ser una lista acotada de mensajes.");
  }
  if (input.report.signals.length > 10_000) {
    throw new RangeError("report.signals supera el límite de 10.000 elementos.");
  }
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedSignalCount = 0;
  for (const [index, signal] of input.report.signals.entries()) {
    const reason: unknown = signal?.reason;
    const mapping = typeof reason === "string" && Object.prototype.hasOwnProperty.call(MAPPINGS, reason)
      ? MAPPINGS[reason as keyof typeof MAPPINGS] : undefined;
    if (!signal || !mapping || !validId(signal.sceneId) ||
        !Array.isArray(signal.utteranceIds) || !Array.isArray(signal.speakerIds) ||
        !Array.isArray(signal.evidence) || signal.speakerIds.some((id: unknown) => !validId(id)) ||
        signal.utteranceIds.some((id: unknown) => !validId(id)) ||
        (signal.metric !== undefined && (typeof signal.metric !== "number" ||
          !Number.isFinite(signal.metric) || signal.metric < 0 ||
          (reason === "possible-voice-similarity" ? signal.metric > 1 : signal.metric > 2_000_000)))) {
      skippedSignalCount += 1;
      continue;
    }
    // Similaridad léxica global no trae fragmentos de evidencia en la API del auditor.
    if (signal.evidence.length === 0 ||
        (reason !== "possible-voice-similarity" && signal.utteranceIds.length === 0)) {
      skippedSignalCount += 1;
      continue;
    }
    if (reason === "possible-voice-similarity" && signal.speakerIds.length < 2) {
      skippedSignalCount += 1;
      continue;
    }
    const impact = [
      mapping.explanation,
      "Escena: " + signal.sceneId + ".",
      signal.utteranceIds.length ? "Intervenciones: " + signal.utteranceIds.join(", ") + "." : "",
      "Hablantes: " + signal.speakerIds.join(", ") + ".",
      signal.metric === undefined ? "" : "Métrica de origen: " + signal.metric + "."
    ].filter(Boolean).join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":dialogue-quality:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "scene",
      reviewState: "unreviewed",
      recurrenceKey: "dialogue-quality:" + signal.sceneId + ":" + reason + ":" +
        (signal.utteranceIds.join(",") || signal.speakerIds.join(",")),
      impact,
      recommendation: "Revisar las intervenciones y el contexto de la escena antes de interpretar esta señal como un problema de diálogo o estilo.",
      evidence: signal.evidence,
      explanation: mapping.explanation,
      limitations: [
        "La señal procede de métricas estructurales y léxicas; no constituye un juicio automático de calidad literaria.",
        "La repetición puede ser retórica, el monólogo puede ser necesario y una pregunta puede resolverse fuera de la escena.",
        "La similitud de voz se omite mientras el productor no proporcione evidencia textual localizada y verificable.",
        "No se infieren intención, emoción, naturalidad, idiolecto ni respuesta semántica.",
        "La decisión editorial corresponde al usuario."
      ],
      extractor: {
        name: "dialogue-quality-finding-adapter",
        version: DIALOGUE_QUALITY_FINDING_ADAPTER_VERSION + "+" + DIALOGUE_QUALITY_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: skippedSignalCount > 0 ? "partial" as const : "complete" as const,
    findings: Object.freeze(findings),
    convertedSignalCount: findings.length,
    skippedSignalCount,
    limitations: Object.freeze([
      "Todas las salidas permanecen candidate/unreviewed.",
      "Las señales de posible similitud de voz no se convierten en hallazgos porque la fuente no aporta evidencia textual localizada.",
      "Cada evidencia incluida se valida contra el snapshot y la revisión exactos.",
      ...input.report.limitations
    ])
  });
}
