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
