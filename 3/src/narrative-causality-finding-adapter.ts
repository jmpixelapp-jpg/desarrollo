import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import { createFindingAdapterDiagnostics, getFindingAdapterCoverageStatus, validateFindingAdapterLimitations } from "./finding-adapter-contract.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  NARRATIVE_CAUSALITY_AUDIT_VERSION,
  type NarrativeCausalityAuditReport,
  type NarrativeCausalSignal
} from "./narrative-causality-audit.js";

export const NARRATIVE_CAUSALITY_FINDING_ADAPTER_VERSION = "0.2.0" as const;

export interface NarrativeCausalityFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: NarrativeCausalityAuditReport;
}
export interface NarrativeCausalityFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedSignalCount: number;
  readonly skippedSignalCount: number;
  readonly limitations: readonly string[];
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}
interface Mapping {
  readonly domain: EditorialFindingValue["domain"];
  readonly category: FindingCategory;
  readonly severity: FindingSeverity;
  readonly explanation: string;
}
const MAPPINGS: Readonly<Record<NarrativeCausalSignal["reason"], Mapping>> = {
  "effect-marked-without-identified-cause": {
    domain: "plot", category: "causality", severity: "moderate",
    explanation: "Un evento está anotado como carente de causa identificada dentro de una cobertura declarada completa."
  },
  "causal-link-points-forward-in-time": {
    domain: "continuity", category: "temporal-continuity", severity: "major",
    explanation: "El vínculo causal anotado apunta desde un evento posterior hacia uno cronológicamente anterior."
  },
  "causal-link-temporally-unresolved": {
    domain: "continuity", category: "temporal-continuity", severity: "moderate",
    explanation: "La relación causal está anotada, pero ambos eventos comparten el mismo orden temporal local y no puede establecerse su dirección."
  },
  "causal-link-unverified-or-unknown": {
    domain: "plot", category: "causality", severity: "minor",
    explanation: "La relación causal está sin clasificar o un evento declara una causa identificada sin un vínculo causal verificable en este conjunto."
  },
  "causal-cycle-detected": {
    domain: "continuity", category: "temporal-continuity", severity: "major",
    explanation: "El grafo de relaciones causales anotadas contiene un ciclo dirigido que requiere revisar causalidad y cronología."
  }
};
function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}

/**
 * Convierte señales de la auditoría causal al contrato editorial común.
 * Mantiene correlación separada de causalidad y todas las conversiones
 * como candidate/unreviewed hasta revisión humana.
 */
export function adaptNarrativeCausalityReportToEditorialFindings(
  input: NarrativeCausalityFindingAdapterInput
): NarrativeCausalityFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" || !Array.isArray(input.report.signals)) {
    throw new TypeError("report.signals debe ser una lista.");
  }
  const sourceLimitations = validateFindingAdapterLimitations(input.report.limitations);
  const sourceExcludedCount = (input.report.excludedAmbiguousEvents ?? 0) + (input.report.excludedAmbiguousLinks ?? 0);
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedSignalCount = 0;
  for (const [index, signal] of input.report.signals.entries()) {
    const reason: unknown = signal?.reason;
    if (!signal || typeof reason !== "string" ||
        !Object.prototype.hasOwnProperty.call(MAPPINGS, reason) ||
        !Array.isArray(signal.evidence) || signal.evidence.length === 0) {
      skippedSignalCount += 1;
      continue;
    }
    const mapping = MAPPINGS[reason as keyof typeof MAPPINGS];
    const eventIds = [...signal.eventIds].sort();
    const relation = signal.relation ?? "no-especificada";
    const linkId = signal.linkId ?? "sin-id-de-vinculo";
    const impact = [
      mapping.explanation,
      "Eventos relacionados: " + eventIds.join(", ") + ".",
      "Vínculo: " + linkId + ".",
      "Relación anotada: " + relation + "."
    ].join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":causality:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "narrative-causality:" + signal.reason + ":" + eventIds.join(",") + ":" + linkId,
      impact,
      recommendation: "Revisar las anotaciones causales, la cronología y el contexto completo antes de aceptar o descartar esta señal.",
      evidence: signal.evidence,
      explanation: mapping.explanation,
      limitations: [
        "La conversión es una señal candidata, no una conclusión causal ni un defecto narrativo confirmado.",
        "La correlación no se convierte en causalidad.",
        "La cobertura declarada y las anotaciones de origen condicionan lo que puede concluirse.",
        "La decisión editorial corresponde al usuario."
      ],
      extractor: {
        name: "narrative-causality-finding-adapter",
        version: NARRATIVE_CAUSALITY_FINDING_ADAPTER_VERSION + "+" + NARRATIVE_CAUSALITY_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: getFindingAdapterCoverageStatus(skippedSignalCount, sourceExcludedCount),
    ...createFindingAdapterDiagnostics(skippedSignalCount, sourceExcludedCount, "señales causales"), findings: Object.freeze(findings),
    convertedSignalCount: findings.length,
    skippedSignalCount,
    limitations: Object.freeze([...sourceLimitations,
      "Todas las señales convertidas conservan status=candidate y reviewState=unreviewed.",
      "Los vínculos correlates-with no se convierten en señales causales por sí mismos.",
      "Cada evidencia del evento y del vínculo se valida contra el snapshot mediante createEditorialFinding."
    ])
  });
}
