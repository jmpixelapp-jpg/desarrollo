import type { DocumentSnapshot } from "./contracts.js";
import {
  adaptNarrativeObjectReportToEditorialFindings,
  type NarrativeObjectFindingAdapterResult
} from "./narrative-object-finding-adapter.js";
import {
  auditNarrativeObjectContinuity,
  type NarrativeObjectAuditReport,
  type NarrativeObjectEventInput
} from "./narrative-object-continuity-audit.js";

export const NARRATIVE_OBJECT_EVENT_BATCH_ADAPTER_VERSION = "0.1.0" as const;

export interface NarrativeObjectEventBatchEnvelope {
  readonly contractVersion: "0.1.0";
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly events: readonly NarrativeObjectEventInput[];
}

/**
 * Adapta el lote validado de Carpeta 2 al auditor de Carpeta 3.
 * No reextrae eventos: comprueba el anclaje del sobre y delega la revisión.
 */
export function auditNarrativeObjectEventBatch(input: {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly batch: NarrativeObjectEventBatchEnvelope;
}): NarrativeObjectAuditReport {
  if (!input || typeof input !== "object") {
    throw new TypeError("La entrada del adaptador de eventos de objetos es obligatoria.");
  }
  const { snapshot, batch } = input;
  if (!snapshot || !batch ||
      batch.contractVersion !== "0.1.0" ||
      batch.projectId !== snapshot.projectId ||
      batch.documentId !== snapshot.documentId ||
      batch.revision !== snapshot.revision) {
    throw new Error("El lote de eventos no corresponde al snapshot o contrato esperado.");
  }
  return auditNarrativeObjectContinuity({
    requestId: input.requestId,
    snapshot,
    events: batch.events
  });
}


/** Ejecuta auditoría y adaptación editorial sobre el mismo lote ya validado. */
export function auditNarrativeObjectEventBatchToEditorialFindings(input: {
  readonly requestId: string;
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly batch: NarrativeObjectEventBatchEnvelope;
}): {
  readonly report: NarrativeObjectAuditReport;
  readonly editorial: NarrativeObjectFindingAdapterResult;
} {
  const report = auditNarrativeObjectEventBatch(input);
  const editorial = adaptNarrativeObjectReportToEditorialFindings({
    auditId: input.auditId,
    snapshot: input.snapshot,
    report
  });
  return Object.freeze({ report, editorial });
}
