import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  CONVERSATION_FLOW_AUDIT_VERSION,
  type ConversationFlowAuditReport,
  type ConversationFlowSignal
} from "./conversation-flow-audit.js";

export const CONVERSATION_FLOW_FINDING_ADAPTER_VERSION = "0.1.0" as const;
export interface ConversationFlowFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: ConversationFlowAuditReport;
}
export interface ConversationFlowFindingAdapterResult {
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
const MAPPINGS: Readonly<Record<ConversationFlowSignal["reason"], Mapping>> = {
  "known-information-repeated": {
    domain: "style", category: "dialogue", severity: "info",
    explanation: "Un turno repite información que el destinatario ya conoce según la anotación; puede ser recordatorio, énfasis, ironía o estrategia deliberada."
  },
  "exposition-concentration": {
    domain: "style", category: "rhythm", severity: "info",
    explanation: "Se concentra una secuencia de turnos etiquetados como exposición; puede ser necesaria para orientar al lector y no implica un defecto por sí sola."
  },
  "unmarked-topic-shift": {
    domain: "structure", category: "transition", severity: "minor",
    explanation: "La fuente etiqueta un cambio de tema como no marcado; conviene revisar la transición en contexto."
  },
  "consecutive-repetition-functions": {
    domain: "style", category: "dialogue", severity: "info",
    explanation: "Se acumulan turnos consecutivos etiquetados como repetición; la secuencia puede tener función retórica o dramática."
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

/** Convierte patrones conversacionales ya anotados en hallazgos candidatos. */
export function adaptConversationFlowReportToEditorialFindings(
  input: ConversationFlowFindingAdapterInput
): ConversationFlowFindingAdapterResult {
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
        !Array.isArray(signal.turnIds) || !Array.isArray(signal.speakerIds) ||
        !Array.isArray(signal.evidence) ||
        signal.turnIds.some((id: unknown) => !validId(id)) ||
        signal.speakerIds.some((id: unknown) => !validId(id)) ||
        signal.turnIds.length === 0 || signal.evidence.length === 0 ||
        (signal.informationIds !== undefined &&
          (!Array.isArray(signal.informationIds) ||
            signal.informationIds.some((id: unknown) => !validId(id)))) ) {
      skippedSignalCount += 1;
      continue;
    }
    const impact = [
      mapping.explanation,
      "Escena: " + signal.sceneId + ".",
      "Turnos: " + signal.turnIds.join(", ") + ".",
      "Hablantes: " + signal.speakerIds.join(", ") + ".",
      signal.informationIds?.length ? "Información: " + signal.informationIds.join(", ") + "." : ""
    ].filter(Boolean).join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":conversation-flow:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "scene",
      reviewState: "unreviewed",
      recurrenceKey: "conversation-flow:" + signal.sceneId + ":" + reason + ":" +
        signal.turnIds.join(","),
      impact,
      recommendation: "Revisar la secuencia de turnos, el propósito dramático y la información compartida antes de interpretar el patrón como un problema.",
      evidence: signal.evidence,
      explanation: mapping.explanation,
      limitations: [
        "La función de cada turno, los temas, los IDs de información y el conocimiento previo proceden de la fuente narrativa.",
        "Repetir información conocida, concentrar exposición o repetir funciones puede ser deliberado y no constituye por sí mismo un defecto.",
        "Un cambio de tema solo se señala si la fuente lo clasifica expresamente como no marcado.",
        "El adaptador no interpreta semánticamente el diálogo ni infiere intención, naturalidad, emoción o causalidad.",
        "La decisión editorial corresponde al usuario."
      ],
      extractor: {
        name: "conversation-flow-finding-adapter",
        version: CONVERSATION_FLOW_FINDING_ADAPTER_VERSION + "+" + CONVERSATION_FLOW_AUDIT_VERSION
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
      "Los patrones se convierten solo cuando la fuente aporta IDs y evidencia textual verificable.",
      "La evidencia se valida contra el snapshot y la revisión exactos.",
      ...input.report.limitations
    ])
  });
}
