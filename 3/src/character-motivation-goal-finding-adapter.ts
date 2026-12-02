import type { DocumentSnapshot, EngineFinding, TextEvidence } from "./contracts.js";
import { createEditorialFinding, type EditorialFindingValue } from "./finding-taxonomy.js";
import {
  CHARACTER_MOTIVATION_GOAL_ALIGNMENT_AUDIT_VERSION,
  type CharacterMotivationGoalAlignmentReport,
  type CharacterMotivationGoalAlignmentSignal
} from "./character-motivation-goal-alignment-audit.js";

export const CHARACTER_MOTIVATION_GOAL_FINDING_ADAPTER_VERSION = "0.1.0" as const;
export const MAX_CHARACTER_MOTIVATION_GOAL_FINDING_SIGNALS = 10_000;

export interface CharacterMotivationGoalFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: CharacterMotivationGoalAlignmentReport;
}
export interface CharacterMotivationGoalFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedSignalCount: number;
  readonly skippedSignalCount: number;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly limitations: readonly string[];
}
interface Mapping {
  readonly domain: EditorialFindingValue["domain"];
  readonly category: EditorialFindingValue["category"];
  readonly severity: EditorialFindingValue["severity"];
  readonly explanation: string;
}
const MAPPINGS: Readonly<Record<CharacterMotivationGoalAlignmentSignal["reason"], Mapping>> = {
  "motivation-abandoned-goal-still-active": {
    domain: "continuity", category: "character-continuity", severity: "info",
    explanation: "Una motivación anotada como abandonada precede a un objetivo que continúa anotado como activo; puede tratarse de un cambio de alcance, subobjetivo o anotación desfasada."
  },
  "motivation-fulfilled-goal-still-active": {
    domain: "continuity", category: "character-continuity", severity: "info",
    explanation: "Una motivación anotada como cumplida precede a un objetivo que continúa anotado como activo; conviene comprobar si el objetivo representa una etapa distinta o una consecuencia pendiente."
  },
  "motivation-goal-link-unresolved": {
    domain: "omission", category: "missing-information", severity: "minor",
    explanation: "El enlace explícito entre motivación y objetivo no pudo resolverse dentro de las anotaciones disponibles."
  },
  "motivation-goal-character-mismatch": {
    domain: "continuity", category: "character-continuity", severity: "info",
    explanation: "El enlace explícito entre motivación y objetivo identifica un personaje distinto del anotado en el objetivo."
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
function validEvidence(value: unknown, snapshot: DocumentSnapshot): value is TextEvidence {
  if (!value || typeof value !== "object") return false;
  const e = value as TextEvidence;
  return e.projectId === snapshot.projectId && e.documentId === snapshot.documentId &&
    e.revision === snapshot.revision && Number.isSafeInteger(e.start) &&
    Number.isSafeInteger(e.end) && e.start >= 0 && e.end > e.start &&
    e.end <= snapshot.text.length && e.excerpt === snapshot.text.slice(e.start, e.end);
}
function isSignal(value: unknown, snapshot: DocumentSnapshot): value is CharacterMotivationGoalAlignmentSignal {
  if (!value || typeof value !== "object") return false;
  const signal = value as Partial<CharacterMotivationGoalAlignmentSignal>;
  return typeof signal.reason === "string" &&
    Object.prototype.hasOwnProperty.call(MAPPINGS, signal.reason) &&
    validId(signal.characterId) && validId(signal.goalId) && validId(signal.motivationId) &&
    Array.isArray(signal.evidence) && signal.evidence.length <= 2 &&
    signal.evidence.every(item => validEvidence(item, snapshot));
}

/** Convierte señales de alineación anotada en hallazgos editoriales candidatos, sin confirmar incoherencias. */
export function adaptCharacterMotivationGoalAlignmentReportToEditorialFindings(
  input: CharacterMotivationGoalFindingAdapterInput
): CharacterMotivationGoalFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object" ||
      typeof input.snapshot.text !== "string") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" || !Array.isArray(input.report.signals)) {
    throw new TypeError("report.signals debe ser una lista.");
  }
  if (input.report.signals.length > MAX_CHARACTER_MOTIVATION_GOAL_FINDING_SIGNALS) {
    throw new RangeError("report.signals no puede superar 10.000 señales.");
  }
  if (!Array.isArray(input.report.limitations) || input.report.limitations.length > 1_000 ||
      input.report.limitations.some(item => typeof item !== "string" || !item.trim() || item.length > 2_000)) {
    throw new TypeError("report.limitations debe ser una lista acotada de mensajes.");
  }
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedSignalCount = 0;
  for (const [index, candidate] of input.report.signals.entries()) {
    if (!isSignal(candidate, input.snapshot)) {
      skippedSignalCount += 1;
      continue;
    }
    const signal = candidate;
    const mapping = MAPPINGS[signal.reason];
    const impact = [
      mapping.explanation,
      "Personaje: " + signal.characterId + ".",
      "Objetivo: " + signal.goalId + ".",
      "Motivación: " + signal.motivationId + "."
    ].join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":motivation-goal-alignment:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "motivation-goal-alignment:" + signal.reason + ":" +
        signal.characterId + ":" + signal.goalId + ":" + signal.motivationId,
      impact,
      recommendation: "Revisar las anotaciones de motivación y objetivo, sus evidencias y los posibles cambios de alcance antes de aceptar, descartar o corregir esta señal.",
      evidence: signal.evidence,
      explanation: mapping.explanation,
      limitations: [
        "La señal procede de anotaciones y enlaces explícitos; el adaptador no infiere motivaciones, objetivos ni relaciones.",
        "Una diferencia entre fases no demuestra contradicción, olvido ni error narrativo.",
        "La comparación de origen usa offsets textuales, que no equivalen necesariamente a cronología diegética.",
        "Todos los hallazgos permanecen candidate/unreviewed y requieren revisión editorial."
      ],
      extractor: {
        name: "character-motivation-goal-finding-adapter",
        version: CHARACTER_MOTIVATION_GOAL_FINDING_ADAPTER_VERSION + "+" +
          CHARACTER_MOTIVATION_GOAL_ALIGNMENT_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: skippedSignalCount > 0 ? "partial" as const : "complete" as const,
    findings: Object.freeze(findings),
    convertedSignalCount: findings.length,
    skippedSignalCount,
    warnings: Object.freeze([]),
    omissions: Object.freeze(skippedSignalCount > 0 ? [skippedSignalCount + " señales de alineación se omitieron por ser desconocidas o no válidas."] : []),
    limitations: Object.freeze([
      "Solo se convierten señales conocidas con identificadores válidos y evidencias exactas del snapshot.",
      "Los hallazgos son candidatos informativos; no se promueven a contradicciones ni observaciones confirmadas.",
      "El adaptador no modifica el manuscrito.",
      ...input.report.limitations
    ])
  });
}
