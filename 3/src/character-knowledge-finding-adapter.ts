import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  CHARACTER_KNOWLEDGE_AUDIT_VERSION,
  type CharacterKnowledgeAuditReport,
  type CharacterKnowledgeReviewItem
} from "./character-knowledge-audit.js";

export const CHARACTER_KNOWLEDGE_FINDING_ADAPTER_VERSION = "0.3.0" as const;
export interface CharacterKnowledgeFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: CharacterKnowledgeAuditReport;
}
export interface CharacterKnowledgeFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedReviewItemCount: number;
  readonly skippedReviewItemCount: number;
  readonly limitations: readonly string[];
}
interface Mapping {
  readonly domain: EditorialFindingValue["domain"];
  readonly category: FindingCategory;
  readonly severity: FindingSeverity;
  readonly explanation: string;
}
const MAPPINGS: Readonly<Record<CharacterKnowledgeReviewItem["reason"], Mapping>> = {
  "used-before-first-acquisition": {
    domain: "continuity", category: "temporal-continuity", severity: "major",
    explanation: "El personaje utiliza información antes de su primera adquisición registrada en esta línea temporal; puede faltar una fuente previa o ser incompleta la anotación."
  },
  "relied-on-rumor": {
    domain: "plot", category: "other", severity: "info",
    explanation: "El personaje aparece apoyándose en información clasificada como rumor; esto puede ser deliberado y no demuestra que la considere un hecho verdadero."
  },
  "relied-on-suspicion": {
    domain: "plot", category: "other", severity: "info",
    explanation: "El personaje aparece apoyándose en información clasificada como sospecha; la anotación no demuestra certeza ni creencia objetiva."
  },
  "relied-on-deception": {
    domain: "plot", category: "other", severity: "info",
    explanation: "El personaje aparece apoyándose en información clasificada como engaño; esto puede ser intencional y no identifica por sí solo quién engaña ni con qué propósito."
  },
  "epistemic-status-unclassified": {
    domain: "omission", category: "missing-information", severity: "minor",
    explanation: "El personaje utiliza información con clasificación epistemológica desconocida en la anotación de origen."
  },
  "relied-on-after-forgetting": {
    domain: "continuity", category: "character-continuity", severity: "major",
    explanation: "El personaje se apoya en un conocimiento después de un olvido explícitamente anotado y sin una readquisición ordenada intermedia; puede faltar contexto o una fuente de recuperación."
  },
  "relied-on-after-rejection": {
    domain: "continuity", category: "character-continuity", severity: "moderate",
    explanation: "El personaje vuelve a apoyarse en una información que había rechazado explícitamente, sin una readquisición o corrección posterior ordenada; puede reflejar un cambio deliberado o faltar contexto."
  },
  "acquired-before-source-knew": {
    domain: "continuity", category: "temporal-continuity", severity: "major",
    explanation: "La adquisición del destinatario está ordenada antes de la primera adquisición registrada para la fuente que supuestamente comunicó el conocimiento; puede faltar contexto o estar incompleta la anotación de procedencia."
  },
  "knowledge-correction": {
    domain: "continuity", category: "character-continuity", severity: "info",
    explanation: "La anotación registra una corrección en la clasificación de un conocimiento; puede reflejar aprendizaje o una rectificación deliberada."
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

/** Convierte señales epistemológicas ya anotadas en hallazgos candidatos; no determina qué sabe realmente el personaje. */
export function adaptCharacterKnowledgeReportToEditorialFindings(
  input: CharacterKnowledgeFindingAdapterInput
): CharacterKnowledgeFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" ||
      !Array.isArray(input.report.reviewItems)) {
    throw new TypeError("report.reviewItems debe ser una lista.");
  }
  if (input.report.reviewItems.length > 10_000) {
    throw new RangeError("report.reviewItems supera el límite de 10.000 elementos.");
  }
  if (!Array.isArray(input.report.limitations) || input.report.limitations.length > 1_000 ||
      input.report.limitations.some(item => typeof item !== "string" || !item.trim() || item.length > 2_000)) {
    throw new TypeError("report.limitations debe ser una lista acotada de mensajes.");
  }
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedReviewItemCount = 0;
  for (const [index, item] of input.report.reviewItems.entries()) {
    const reason: unknown = item?.reason;
    const mapping = typeof reason === "string" && Object.prototype.hasOwnProperty.call(MAPPINGS, reason)
      ? MAPPINGS[reason as keyof typeof MAPPINGS] : undefined;
    if (!item || !mapping || !validId(item.characterId) || !validId(item.knowledgeId) ||
        !validId(item.timelineId) || !validId(item.eventId) ||
        !item.evidence || typeof item.evidence !== "object") {
      skippedReviewItemCount += 1;
      continue;
    }
    if ((item.relatedEventId !== undefined && !validId(item.relatedEventId)) ||
        (item.sourceId !== undefined && !validId(item.sourceId)) ||
        ((reason === "relied-on-after-forgetting" || reason === "relied-on-after-rejection" || reason === "acquired-before-source-knew") &&
         (item.relatedEventId === undefined || item.relatedEvidence === undefined)) ||
        (reason === "acquired-before-source-knew" && item.sourceId === undefined)) {
      skippedReviewItemCount += 1;
      continue;
    }
    const evidence = item.relatedEvidence === undefined
      ? [item.evidence] : [item.evidence, item.relatedEvidence];
    if (evidence.some(value => !value || typeof value !== "object")) {
      skippedReviewItemCount += 1;
      continue;
    }
    const impact = [
      mapping.explanation,
      "Personaje: " + item.characterId + ".",
      "Elemento de conocimiento: " + item.knowledgeId + ".",
      "Línea temporal: " + item.timelineId + ".",
      "Evento: " + item.eventId + ".",
      item.relatedEventId === undefined ? "" : "Evento relacionado: " + item.relatedEventId + ".",
      item.sourceId === undefined ? "" : "Fuente comunicadora: " + item.sourceId + ".",
      "Clase epistemológica anotada: " + item.epistemicKind + "."
    ].filter(Boolean).join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":character-knowledge:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "character-knowledge:" + item.characterId + ":" +
        item.knowledgeId + ":" + item.timelineId + ":" + item.reason,
      impact,
      recommendation: "Revisar la cronología, la fuente de información y el contexto completo antes de aceptar, descartar o corregir esta señal.",
      evidence,
      explanation: mapping.explanation,
      limitations: [
        "La conversión es una señal candidata, no una contradicción confirmada.",
        "Las identidades, eventos, cronología y clasificación epistemológica proceden de anotaciones narrativas previas.",
        "Un rumor, sospecha o engaño puede ser conocido por el personaje sin que lo considere verdadero; solo se convierte la etiqueta explícita relied-on.",
        "La etiqueta fact no demuestra verdad objetiva ni fiabilidad del narrador.",
        "La decisión editorial corresponde al usuario."
      ],
      extractor: {
        name: "character-knowledge-finding-adapter",
        version: CHARACTER_KNOWLEDGE_FINDING_ADAPTER_VERSION + "+" + CHARACTER_KNOWLEDGE_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: skippedReviewItemCount > 0 ? "partial" as const : "complete" as const,
    findings: Object.freeze(findings),
    convertedReviewItemCount: findings.length,
    skippedReviewItemCount,
    limitations: Object.freeze([
      "Todas las salidas permanecen candidate/unreviewed y no se incorporan a coherencia global como observaciones confirmadas.",
      "El adaptador no deduce conocimiento, verdad, engaño, motivaciones ni correferencia.",
      "La evidencia principal y relacionada se valida contra el snapshot y la revisión exactos."
,        ...input.report.limitations
    ])
  });
}
