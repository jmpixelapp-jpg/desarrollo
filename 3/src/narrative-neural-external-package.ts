import type { NarrativeNeuralExample } from "./narrative-neural-engine.js";
export interface NarrativeNeuralExternalExample extends NarrativeNeuralExample {
  readonly annotationProvenance: {
    readonly status: "weak" | "source-annotation";
    readonly method: string;
    readonly licenseId: string;
    readonly rightsVerified: boolean;
    readonly rightsEvidenceUrl: string;
  };
}
/** Valida el texto y, por separado, los derechos de sus etiquetas. */
export function validateNarrativeNeuralExternalPackage(input: readonly unknown[]): readonly NarrativeNeuralExternalExample[] {
  if (!Array.isArray(input) || input.length === 0 || input.length > 100000) throw new RangeError("El paquete externo debe contener entre 1 y 100.000 ejemplos.");
  const ids = new Set<string>(), accepted: NarrativeNeuralExternalExample[] = [];
  for (let i = 0; i < input.length; i += 1) {
    const item = input[i] as NarrativeNeuralExternalExample | null;
    if (!item || typeof item !== "object") throw new TypeError("Ejemplo externo inválido en línea " + (i + 1) + ".");
    if (item.provenance?.origin !== "external-corpus" || item.provenance.rightsVerified !== true ||
      !item.provenance.licenseId || item.provenance.licenseId === "unknown" ||
      typeof item.provenance.rightsEvidenceUrl !== "string" || !/^https:\/\//u.test(item.provenance.rightsEvidenceUrl)) {
      throw new TypeError("Derechos/procedencia del texto externo no verificados en línea " + (i + 1) + ".");
    }
    const annotation = item.annotationProvenance;
    if (!annotation || (annotation.status !== "weak" && annotation.status !== "source-annotation") ||
      typeof annotation.method !== "string" || !annotation.method.trim() ||
      !annotation.licenseId || annotation.licenseId === "unknown" || annotation.rightsVerified !== true ||
      typeof annotation.rightsEvidenceUrl !== "string" || !/^https:\/\//u.test(annotation.rightsEvidenceUrl)) {
      throw new TypeError("Procedencia/licencia de las etiquetas externas no verificada en línea " + (i + 1) + ".");
    }
    if (typeof item.id !== "string" || !item.id.trim() || item.id !== item.id.trim() || ids.has(item.id)) {
      throw new TypeError("ID externo vacío o duplicado en línea " + (i + 1) + ".");
    }
    ids.add(item.id); accepted.push(item);
  }
  return Object.freeze(accepted);
}
