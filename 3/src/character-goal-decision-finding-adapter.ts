import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue
} from "./finding-taxonomy.js";
import {
  CHARACTER_GOAL_DECISION_AUDIT_VERSION,
  type CharacterGoalDecisionAuditReport,
  type CharacterGoalDecisionSignal
} from "./character-goal-decision-audit.js";

export const CHARACTER_GOAL_DECISION_FINDING_ADAPTER_VERSION = "0.4.0" as const;
export const MAX_CHARACTER_GOAL_DECISION_FINDING_SIGNALS = 10_000;

export interface CharacterGoalDecisionFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: CharacterGoalDecisionAuditReport;
}
export interface CharacterGoalDecisionFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedSignalCount: number;
  readonly skippedSignalCount: number;
  readonly limitations: readonly string[];
}
interface Mapping {
  readonly domain: EditorialFindingValue["domain"];
  readonly category: EditorialFindingValue["category"];
  readonly explanation: string;
}
const MAPPINGS: Readonly<Record<CharacterGoalDecisionSignal["reason"], Mapping>> = {
  "decision-conflicts-with-stated-goal": {
    domain: "continuity", category: "character-continuity",
    explanation: "La decisión está anotada como contraria a un objetivo declarado del personaje; puede representar conflicto interno, estrategia, sacrificio o cambio deliberado."
  },
  "decision-abandons-stated-goal": {
    domain: "plot", category: "open-thread",
    explanation: "La decisión está anotada como abandono de un objetivo; esto no demuestra que el arco quede olvidado ni que el abandono sea involuntario."
  },
  "decision-without-expected-consequence": {
    domain: "plot", category: "causality",
    explanation: "La decisión tiene una consecuencia marcada como esperada, pero no se registró un enlace a consecuencias en el conjunto examinado."
  },
  "consequence-without-linked-decision": {
    domain: "plot", category: "causality",
    explanation: "La consecuencia anotada no tiene una decisión vinculada en el conjunto examinado."
  },
  "consequence-linked-to-another-character": {
    domain: "continuity", category: "character-continuity",
    explanation: "La consecuencia aparece enlazada a una decisión anotada para otro personaje."
  },
  "goal-fulfilled-without-linked-outcome": {
    domain: "plot", category: "causality",
    explanation: "El objetivo está marcado como cumplido, pero no tiene un resultado vinculado en las anotaciones disponibles."
  },
  "expected-goal-outcome-not-observed": {
    domain: "plot", category: "open-thread",
    explanation: "El objetivo tiene un resultado esperado y no aparece marcado como cumplido o abandonado ni vinculado a una consecuencia en la cobertura completa examinada."
  },
  "decision-consequence-order-inconsistent": {
    domain: "continuity", category: "temporal-continuity",
    explanation: "La consecuencia vinculada está anotada cronológicamente antes que la decisión que supuestamente la precede."
  },
  "decision-consequence-chronology-unordered": {
    domain: "continuity", category: "temporal-continuity",
    explanation: "La decisión y su consecuencia vinculada tienen el mismo orden cronológico anotado; no puede afirmarse que la decisión precediera al resultado."
  },
  "goal-link-unresolved": {
    domain: "plot", category: "missing-information",
    explanation: "Una referencia entre objetivo, decisión o consecuencia no pudo resolverse dentro del conjunto de anotaciones examinado."
  },
  "goal-outcome-chronology-unordered": {
    domain: "continuity", category: "temporal-continuity",
    explanation: "El resultado positivo vinculado y el objetivo tienen el mismo orden cronológico anotado; no puede establecerse que el resultado ocurriera después del objetivo."
  }
};
function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}
function validId(value: unknown): value is string {
  return typeof value === "string" && Boolean(value.trim()) && value.length <= 256;
}
function isGoalDecisionSignal(value: unknown): value is CharacterGoalDecisionSignal {
  if (!value || typeof value !== "object") return false;
  const signal = value as Partial<CharacterGoalDecisionSignal>;
  return typeof signal.reason === "string" &&
    Object.prototype.hasOwnProperty.call(MAPPINGS, signal.reason) &&
    validId(signal.characterId) && validId(signal.timelineId) &&
    Array.isArray(signal.itemIds) && signal.itemIds.length > 0 &&
    signal.itemIds.length <= 10_000 && signal.itemIds.every(validId) &&
    Array.isArray(signal.evidence) && signal.evidence.length > 0 &&
    signal.evidence.length <= 10_000 &&
    signal.evidence.length === signal.itemIds.length &&
    signal.evidence.every(item => item !== null && typeof item === "object");
}

/**
 * Adapta relaciones anotadas entre objetivos, decisiones y consecuencias.
 * No confirma causalidad, intención ni resolución narrativa.
 */
export function adaptCharacterGoalDecisionReportToEditorialFindings(
  input: CharacterGoalDecisionFindingAdapterInput
): CharacterGoalDecisionFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") {
    throw new TypeError("snapshot es obligatorio.");
  }
  if (!input.report || typeof input.report !== "object" ||
      !Array.isArray(input.report.signals)) {
    throw new TypeError("report.signals debe ser una lista.");
  }
  if (input.report.signals.length > MAX_CHARACTER_GOAL_DECISION_FINDING_SIGNALS) {
    throw new RangeError("report.signals no puede superar 10.000 señales.");
  }

  if (!Array.isArray(input.report.limitations) || input.report.limitations.length > 1_000 ||
      input.report.limitations.some(item => typeof item !== "string" || !item.trim() || item.length > 2_000)) {
    throw new TypeError("report.limitations debe ser una lista acotada de mensajes.");
  }
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedSignalCount = 0;
  for (const [index, candidate] of input.report.signals.entries()) {
    if (!isGoalDecisionSignal(candidate)) {
      skippedSignalCount += 1;
      continue;
    }
    const signal = candidate;
    const mapping = MAPPINGS[signal.reason];
    const itemIds = [...signal.itemIds].sort();
    const impact = [
      mapping.explanation,
      "Personaje: " + signal.characterId + ".",
      "Línea temporal: " + signal.timelineId + ".",
      "Objetivos, decisiones o consecuencias relacionados: " + itemIds.join(", ") + "."
    ].join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":goal-decision:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: "info",
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "character-goal-decision:" + signal.reason + ":" +
        signal.characterId + ":" + signal.timelineId + ":" + itemIds.join(","),
      impact,
      recommendation: "Revisar el objetivo, la decisión, los resultados posteriores y la cobertura del documento antes de aceptar, descartar o corregir esta señal.",
      evidence: signal.evidence,
      explanation: mapping.explanation,
      limitations: [
        "Objetivos, fases, decisiones, alineación, consecuencias, cronología y enlaces proceden de anotaciones previas; el adaptador no los infiere del texto.",
        "Una decisión contraria o que abandona un objetivo puede ser deliberada, estratégica, irónica o expresar un cambio interno.",
        "La ausencia de consecuencias u outcomes solo se evalúa con la cobertura y expectativas que exige la auditoría fuente.",
        "Los enlaces entre decisiones y consecuencias no demuestran causalidad.",
        "Una referencia no resuelta puede deberse a cobertura parcial, elementos ambiguos excluidos o datos no incluidos en el lote.",
        "El hallazgo permanece candidate/unreviewed y requiere revisión humana; el manuscrito no se modifica."
      ],
      extractor: {
        name: "character-goal-decision-finding-adapter",
        version: CHARACTER_GOAL_DECISION_FINDING_ADAPTER_VERSION + "+" +
          CHARACTER_GOAL_DECISION_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: skippedSignalCount > 0 ? "partial" as const : "complete" as const,
    findings: Object.freeze(findings),
    convertedSignalCount: findings.length,
    skippedSignalCount,
    limitations: Object.freeze([
      "Solo se convierten señales conocidas con IDs y evidencias emparejadas.",
      "Las relaciones anotadas no confirman intención, causalidad ni cierre de un arco.",
      "Todos los resultados permanecen candidate/unreviewed y no modifican el manuscrito.",
      ...input.report.limitations
    ])
  });
}
