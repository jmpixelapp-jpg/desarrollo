import type { NarrativeNeuralExample } from "./narrative-neural-engine.js";
export interface NarrativeNeuralExternalExample extends NarrativeNeuralExample {
  readonly continuity: { readonly continuityId: string; readonly sequenceIndex: number };
  readonly rightsManifest: {
    readonly provider: string;
    readonly title: string;
    readonly authorOrRightsholder: string;
    readonly sourceUrl: string;
    readonly release: string;
    readonly retrievedAt: string;
    readonly checksumSha256: string;
    readonly textLicenseId: string;
    readonly annotationLicenseId: string;
    readonly rightsLayers: readonly {
      readonly layer: "text" | "underlying-work" | "edition" | "translation" | "transcription" | "dataset" | "compilation" | "metadata";
      readonly licenseId: string;
      readonly evidenceUrl: string;
      readonly permissions: {
        readonly download: boolean; readonly storage: boolean; readonly processing: boolean;
        readonly training: boolean; readonly evaluation: boolean;
        readonly commercialUse: boolean; readonly redistribution: boolean;
      };
      readonly attributionRequired: boolean;
      readonly attributionText?: string;
    }[];
    readonly jurisdiction: string;
    readonly permissions: {
      readonly download: boolean;
      readonly storage: boolean;
      readonly processing: boolean;
      readonly training: boolean;
      readonly evaluation: boolean;
      readonly commercialUse: boolean;
      readonly redistribution: boolean;
    };
    readonly privacyReview: { readonly status: "approved"; readonly reviewerReference: string; readonly reviewedAt: string; readonly evidenceUrl: string };
    readonly retention: string;
    readonly accessControl: string;
    readonly attributionRequired: boolean;
    readonly attributionText?: string;
  };
  readonly variantReview?: { readonly status: "approved"; readonly reviewerReference: string; readonly reviewedAt: string; readonly method: string; readonly evidenceUrl: string };
  readonly annotationProvenance: {
    readonly status: "weak" | "source-annotation";
    readonly method: string;
    readonly licenseId: string;
    readonly rightsVerified: boolean;
    readonly rightsEvidenceUrl: string;
    readonly reviewerReference: string;
    readonly reviewedAt: string;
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
    if (!item.continuity || item.continuity.continuityId !== item.provenance.workId ||
        !Number.isSafeInteger(item.continuity.sequenceIndex) || item.continuity.sequenceIndex < 0) {
      throw new TypeError("Falta continuidad narrativa por obra e índice secuencial en línea " + (i + 1) + ".");
    }
    const manifest = item.rightsManifest;
    const datePattern = /^\d{4}-\d{2}-\d{2}$/u;
    const https = (value: unknown): value is string => typeof value === "string" && /^https:\/\//u.test(value);
    const allowedTrainingLicense = (value: unknown): value is string =>
      value === "CC0-1.0" || value === "public-domain";
    const validRightsLayers = Array.isArray(manifest?.rightsLayers) && manifest.rightsLayers.length > 0 &&
      manifest.rightsLayers.every(layer => layer && typeof layer === "object" &&
        ["text", "underlying-work", "edition", "translation", "transcription", "dataset", "compilation", "metadata"].includes(layer.layer) &&
        allowedTrainingLicense(layer.licenseId) &&
        https(layer.evidenceUrl) && layer.permissions?.download === true && layer.permissions?.storage === true &&
        layer.permissions?.processing === true && layer.permissions?.training === true && layer.permissions?.evaluation === true &&
        layer.permissions?.commercialUse === true && typeof layer.permissions?.redistribution === "boolean" &&
        typeof layer.attributionRequired === "boolean" &&
        (!layer.attributionRequired || typeof layer.attributionText === "string" && layer.attributionText.trim()));
    const textLayers = validRightsLayers ? manifest.rightsLayers.filter(layer => layer.layer === "text") : [];
    const layerAttributionRequired = validRightsLayers && manifest.rightsLayers.some(layer => layer.attributionRequired);
    const wikisourceLayersComplete = !/wikisource/iu.test(manifest?.provider ?? "") ||
      validRightsLayers && manifest.rightsLayers.some(layer => layer.layer === "underlying-work") &&
      manifest.rightsLayers.some(layer => layer.layer === "transcription");
    if (!manifest || !manifest.provider?.trim() || !manifest.title?.trim() || !manifest.authorOrRightsholder?.trim() ||
        !https(manifest.sourceUrl) || manifest.release !== item.provenance.release ||
        !Number.isFinite(Date.parse(manifest.retrievedAt)) || !/^[0-9a-f]{64}$/u.test(manifest.checksumSha256) ||
        manifest.textLicenseId !== item.provenance.licenseId || !allowedTrainingLicense(manifest.textLicenseId) ||
        !allowedTrainingLicense(manifest.annotationLicenseId) || !manifest.jurisdiction?.trim() ||
        !validRightsLayers || !wikisourceLayersComplete || textLayers.length !== 1 || textLayers[0].licenseId !== manifest.textLicenseId ||
        !manifest.permissions || manifest.permissions.download !== true || manifest.permissions.storage !== true ||
        manifest.permissions.processing !== true || manifest.permissions.training !== true ||
        manifest.permissions.evaluation !== true || manifest.permissions.commercialUse !== true ||
        typeof manifest.permissions.redistribution !== "boolean" ||
        manifest.privacyReview?.status !== "approved" || !manifest.privacyReview.reviewerReference?.trim() ||
        !datePattern.test(manifest.privacyReview.reviewedAt) || !https(manifest.privacyReview.evidenceUrl) ||
        !manifest.retention?.trim() || !manifest.accessControl?.trim() ||
        typeof manifest.attributionRequired !== "boolean" ||
        manifest.attributionRequired !== layerAttributionRequired ||
        (manifest.attributionRequired && !manifest.attributionText?.trim())) {
      throw new TypeError("Manifiesto de derechos por capas, privacidad o uso incompleto en línea " + (i + 1) + ".");
    }
    if (item.variant !== item.language) {
      const review = item.variantReview;
      if (!review || review.status !== "approved" || !review.reviewerReference?.trim() ||
          !datePattern.test(review.reviewedAt) || !review.method?.trim() || !https(review.evidenceUrl)) {
        throw new TypeError("Revisión de variante ausente o no aprobada en línea " + (i + 1) + ".");
      }
    }
    const annotation = item.annotationProvenance;
    if (!annotation || (annotation.status !== "weak" && annotation.status !== "source-annotation") ||
      typeof annotation.method !== "string" || !annotation.method.trim() ||
      !allowedTrainingLicense(annotation.licenseId) || annotation.rightsVerified !== true ||
      typeof annotation.rightsEvidenceUrl !== "string" || !/^https:\/\//u.test(annotation.rightsEvidenceUrl) ||
      !annotation.reviewerReference?.trim() || !datePattern.test(annotation.reviewedAt) ||
      manifest.annotationLicenseId !== annotation.licenseId) {
      throw new TypeError("Procedencia/licencia de las etiquetas externas no verificada en línea " + (i + 1) + ".");
    }
    if (typeof item.id !== "string" || !item.id.trim() || item.id !== item.id.trim() || ids.has(item.id)) {
      throw new TypeError("ID externo vacío o duplicado en línea " + (i + 1) + ".");
    }
    ids.add(item.id); accepted.push(item);
  }
  return Object.freeze(accepted);
}
