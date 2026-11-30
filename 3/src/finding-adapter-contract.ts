/** Contrato común de cobertura para adaptadores de hallazgos. */
export const MAX_FINDING_ADAPTER_LIMITATIONS = 1_000;
export const MAX_FINDING_ADAPTER_LIMITATION_LENGTH = 2_000;

export function validateFindingAdapterLimitations(value: unknown): readonly string[] {
  if (!Array.isArray(value) || value.length > MAX_FINDING_ADAPTER_LIMITATIONS ||
      value.some(item => typeof item !== "string" || !item.trim() ||
        item.length > MAX_FINDING_ADAPTER_LIMITATION_LENGTH)) {
    throw new TypeError("report.limitations debe ser una lista acotada de mensajes.");
  }
  return value;
}

export function getFindingAdapterCoverageStatus(
  skippedCount: number,
  excludedSourceCount: number
): "complete" | "partial" {
  return skippedCount > 0 || excludedSourceCount > 0 ? "partial" : "complete";
}

/** Diagnósticos normalizados para que los adaptadores alimenten directamente el lote editorial. */
export function createFindingAdapterDiagnostics(
  skippedCount: number,
  excludedSourceCount: number,
  subject: string
): Readonly<{ warnings: readonly string[]; omissions: readonly string[] }> {
  for (const [label, value] of [["skippedCount", skippedCount], ["excludedSourceCount", excludedSourceCount]] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(label + " debe ser un entero no negativo.");
    }
  }
  if (typeof subject !== "string" || !subject.trim() || subject.length > 120) {
    throw new TypeError("subject debe ser una descripción no vacía y acotada.");
  }
  const omissions: string[] = [];
  if (skippedCount > 0) omissions.push("El adaptador omitió " + skippedCount + " " + subject + " no convertibles.");
  if (excludedSourceCount > 0) omissions.push("La auditoría fuente excluyó " + excludedSourceCount + " elementos ambiguos de " + subject + ".");
  return Object.freeze({ warnings: Object.freeze([] as string[]), omissions: Object.freeze(omissions) });
}
