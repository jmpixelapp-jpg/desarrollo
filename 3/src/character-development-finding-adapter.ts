import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  CHARACTER_DEVELOPMENT_AUDIT_VERSION,
  type CharacterDevelopmentAuditReport,
  type CharacterDevelopmentTransition
} from "./character-development-audit.js";

export const CHARACTER_DEVELOPMENT_FINDING_ADAPTER_VERSION = "0.1.0" as const;

export interface CharacterDevelopmentFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: CharacterDevelopmentAuditReport;
}
export interface CharacterDevelopmentFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedTransitionCount: number;
  readonly skippedTransitionCount: number;
  readonly limitations: readonly string[];
}
interface Mapping {
  readonly domain: EditorialFindingValue["domain"];
  readonly category: FindingCategory;
  readonly severity: FindingSeverity;
  readonly explanation: string;
}
const MAPPINGS: Readonly<Record<CharacterDevelopmentTransition["reason"], Mapping>> = {
  "character-aspect-kind-changed": {
    domain: "continuity", category: "character-continuity", severity: "moderate",
    explanation: "La fuente etiqueta un cambio en la clase del aspecto personal seguido; puede reflejar una transformación deliberada y requiere contexto."
  },
  "character-aspect-challenged": {
    domain: "continuity", category: "character-continuity", severity: "info",
    explanation: "La fuente etiqueta un desafío a un rasgo, valor, creencia o patrón del personaje; el conflicto puede ser parte intencional de su evolución."
  },
  "character-aspect-changed": {
    domain: "continuity", category: "character-continuity", severity: "info",
    explanation: "La fuente etiqueta una transformación del aspecto personal; el cambio no constituye por sí mismo una inconsistencia."
  },
  "character-aspect-reversed": {
    domain: "continuity", category: "character-continuity", severity: "moderate",
    explanation: "La fuente etiqueta una reversión respecto del aspecto personal previo; conviene revisar su motivación y preparación narrativa."
  },
  "character-aspect-abandoned": {
    domain: "continuity", category: "character-continuity", severity: "info",
    explanation: "La fuente etiqueta el abandono de un aspecto personal; no demuestra que el arco esté incompleto ni que exista un olvido."
  },
  "character-aspect-embraced": {
    domain: "continuity", category: "character-continuity", severity: "info",
    explanation: "La fuente etiqueta la adopción o aceptación de un aspecto personal; requiere interpretación dentro del arco del personaje."
  },
  "character-aspect-resolved": {
    domain: "continuity", category: "character-continuity", severity: "info",
    explanation: "La fuente etiqueta la resolución de un conflicto o aspecto personal; no implica que todas sus consecuencias estén cerradas."
  },
  "character-development-unclassified": {
    domain: "continuity", category: "character-continuity", severity: "minor",
    explanation: "La clase del aspecto o el tipo de transformación permanece sin clasificar en la anotación de origen."
  }
};

function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}

/** Convierte transiciones de desarrollo ya anotadas en hallazgos editoriales candidatos. */
export function adaptCharacterDevelopmentReportToEditorialFindings(
  input: CharacterDevelopmentFindingAdapterInput
): CharacterDevelopmentFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" ||
      !Array.isArray(input.report.transitionsForReview)) {
    throw new TypeError("report.transitionsForReview debe ser una lista.");
  }

  if (input.report.transitionsForReview.length > 10_000) {
    throw new RangeError("report.transitionsForReview supera el límite de 10.000 elementos.");
  }
  if (!Array.isArray(input.report.limitations) || input.report.limitations.length > 1_000 ||
      input.report.limitations.some(item => typeof item !== "string" || !item.trim() || item.length > 2_000)) {
    throw new TypeError("report.limitations debe ser una lista acotada de mensajes.");
  }
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedTransitionCount = 0;
  for (const [index, transition] of input.report.transitionsForReview.entries()) {
    const reason: unknown = transition?.reason;
    if (!transition || typeof transition !== "object" ||
        typeof reason !== "string" ||
        !Object.prototype.hasOwnProperty.call(MAPPINGS, reason) ||
        !transition.previousEvidence || !transition.currentEvidence) {
      skippedTransitionCount += 1;
      continue;
    }
    const mapping = MAPPINGS[reason as CharacterDevelopmentTransition["reason"]];
    const evidence = [transition.previousEvidence, transition.currentEvidence];
    const impact = [
      mapping.explanation,
      "Personaje: " + transition.characterId + ".",
      "Aspecto: " + transition.aspectId + " (" + transition.aspectKind + ").",
      "Línea temporal: " + transition.timelineId + ".",
      "Acontecimientos: " + transition.previousEventId + " → " + transition.currentEventId + ".",
      "Evolución anotada: " + transition.previousEventKind + " → " + transition.currentEventKind + "."
    ].join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":character-development:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "character-development:" + transition.characterId + ":" +
        transition.aspectId + ":" + transition.reason,
      impact,
      recommendation: "Contrastar ambas evidencias con el arco completo, sus motivaciones y los acontecimientos intermedios antes de aceptar o descartar la señal.",
      evidence,
      explanation: mapping.explanation,
      limitations: [
        "La señal procede de eventos de desarrollo anotados; no demuestra que el cambio sea incorrecto.",
        "Una contradicción aparente puede ser deliberada, gradual, contextual o estar motivada fuera de los fragmentos examinados.",
        "Los aspectos psicológicos son etiquetas narrativas aportadas por la fuente; no constituyen diagnósticos clínicos.",
        "La ausencia de una mención no demuestra que un rasgo haya desaparecido ni que el arco esté incompleto."
      ],
      extractor: {
        name: "character-development-finding-adapter",
        version: CHARACTER_DEVELOPMENT_FINDING_ADAPTER_VERSION + "+" + CHARACTER_DEVELOPMENT_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: skippedTransitionCount > 0 ? "partial" as const : "complete" as const,
    findings: Object.freeze(findings),
    convertedTransitionCount: findings.length,
    skippedTransitionCount,
    limitations: Object.freeze([
      "Todas las salidas permanecen candidate/unreviewed; ninguna se promueve automáticamente a supported.",
      "Se conservan las evidencias anterior y actual y se validan contra el snapshot exacto.",
      "El adaptador no infiere motivaciones, estados psicológicos, causalidad ni defectos de continuidad."
,        ...input.report.limitations
    ])
  });
}
