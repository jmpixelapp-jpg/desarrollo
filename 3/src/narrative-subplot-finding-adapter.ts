import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import { createFindingAdapterDiagnostics, getFindingAdapterCoverageStatus, validateFindingAdapterLimitations } from "./finding-adapter-contract.js";
import { createEditorialFinding, type EditorialFindingValue, type FindingCategory, type FindingSeverity } from "./finding-taxonomy.js";
import { NARRATIVE_SUBPLOT_AUDIT_VERSION, type NarrativeSubplotAuditReport, type NarrativeThreadSignal } from "./narrative-subplot-audit.js";

export const NARRATIVE_SUBPLOT_FINDING_ADAPTER_VERSION = "0.1.0" as const;
export interface NarrativeSubplotFindingAdapterInput { readonly auditId: string; readonly snapshot: DocumentSnapshot; readonly report: NarrativeSubplotAuditReport; }
export interface NarrativeSubplotFindingAdapterResult { readonly status: "complete" | "partial"; readonly findings: readonly EngineFinding<EditorialFindingValue>[]; readonly convertedSignalCount: number; readonly skippedSignalCount: number; readonly limitations: readonly string[]; readonly warnings: readonly string[]; readonly omissions: readonly string[]; }
interface Mapping { readonly domain: EditorialFindingValue["domain"]; readonly category: FindingCategory; readonly severity: FindingSeverity; readonly explanation: string; }
const MAPPINGS: Readonly<Record<NarrativeThreadSignal["reason"], Mapping>> = {
  "thread-paused-at-document-end": { domain:"plot", category:"open-thread", severity:"info", explanation:"La línea narrativa termina en una pausa dentro de un documento declarado completo; una pausa no demuestra abandono ni olvido." },
  "thread-explicitly-abandoned": { domain:"plot", category:"open-thread", severity:"info", explanation:"La fuente anotó un abandono explícito de esta línea narrativa; debe revisarse si es deliberado y si sus consecuencias quedan atendidas." },
  "thread-resumed-after-resolution": { domain:"continuity", category:"plot-coherence", severity:"moderate", explanation:"La línea narrativa vuelve a desarrollarse después de un evento anotado como resolución; puede ser un nuevo ciclo, secuela o reinterpretación legítima." },
  "thread-reopened-after-abandonment": { domain:"continuity", category:"plot-coherence", severity:"moderate", explanation:"La línea narrativa presenta actividad posterior a un abandono anotado; puede tratarse de una reanudación intencional o de una clasificación inicial imprecisa." }
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
};
function requireAuditId(value: unknown): asserts value is string { if (typeof value !== "string" || !value.trim() || value.length > 160) throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres."); }

/** Adapta señales de trayectorias de hilos ya anotadas; no descubre ni declara hilos olvidados. */
export function adaptNarrativeSubplotReportToEditorialFindings(input: NarrativeSubplotFindingAdapterInput): NarrativeSubplotFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" || !Array.isArray(input.report.signals)) throw new TypeError("report.signals debe ser una lista.");
  const typedSignals: readonly NarrativeThreadSignal[] = input.report.signals;
  const sourceLimitations = validateFindingAdapterLimitations(input.report.limitations);
  const sourceExcludedCount = input.report.excludedAmbiguousEvents ?? 0;
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedSignalCount = 0;
  for (const [index, signal] of typedSignals.entries()) {
    const reason: unknown = signal?.reason;
    const mapping = typeof reason === "string" && Object.prototype.hasOwnProperty.call(MAPPINGS, reason)
      ? MAPPINGS[reason as keyof typeof MAPPINGS] : undefined;
    if (!signal || !mapping || !Array.isArray(signal.evidence) || signal.evidence.length === 0 || !Array.isArray(signal.eventIds) || signal.eventIds.length === 0 || typeof signal.threadId !== "string" || !signal.threadId.trim() || typeof signal.timelineId !== "string" || !signal.timelineId.trim()) { skippedSignalCount += 1; continue; }
    const eventIds = [...signal.eventIds].sort();
    const explanation = mapping.explanation;
    const impact = [explanation,"Línea narrativa: "+signal.threadId+".","Cronología: "+signal.timelineId+".","Tipo de línea: "+signal.threadKind+".","Eventos relacionados: "+eventIds.join(", ")+ "."].join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId+":subplot:"+index, status:"candidate", domain:mapping.domain, category:mapping.category, severity:mapping.severity, scope:"document", reviewState:"unreviewed",
      recurrenceKey:"narrative-subplot:"+signal.reason+":"+signal.threadId+":"+signal.timelineId, impact,
      recommendation:"Revisar la trayectoria completa, la cobertura del proyecto y la intención del autor antes de aceptar, descartar o marcar esta línea como deliberadamente abierta.",
      evidence:signal.evidence, explanation,
      limitations:["La conversión es una señal candidata, no una conclusión de olvido, abandono ni defecto narrativo.","La identidad, clase, cronología y estados de la línea narrativa proceden de anotaciones previas.","Una pausa al final del documento solo se evalúa con cobertura completa declarada; no demuestra que la trama se haya olvidado.","Un abandono puede ser deliberado y una reanudación posterior puede ser una secuela, un nuevo ciclo o una reclasificación.","La decisión editorial corresponde al usuario."],
      extractor:{name:"narrative-subplot-finding-adapter",version:NARRATIVE_SUBPLOT_FINDING_ADAPTER_VERSION+"+"+NARRATIVE_SUBPLOT_AUDIT_VERSION}
    }));
  }
  return Object.freeze({status: getFindingAdapterCoverageStatus(skippedSignalCount, sourceExcludedCount),
    ...createFindingAdapterDiagnostics(skippedSignalCount, sourceExcludedCount, "señales de subtrama"), findings:Object.freeze(findings),convertedSignalCount:findings.length,skippedSignalCount,limitations:Object.freeze([...sourceLimitations,"Todas las señales convertidas conservan status=candidate y reviewState=unreviewed.","La ausencia de actividad en cobertura parcial no produce señales de hilo olvidado.","Los estados intentionally-open y unknown no se convierten en defectos.","El adaptador no descubre líneas narrativas ni decide si un arco está artísticamente cerrado."])});
}
