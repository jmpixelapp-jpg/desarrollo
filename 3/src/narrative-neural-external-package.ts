import type { NarrativeNeuralExample } from "./narrative-neural-engine.js";
export interface NarrativeNeuralExternalExample extends NarrativeNeuralExample {
  readonly continuity?: { readonly continuityId: string; readonly sequenceIndex: number; readonly sequenceOffset?: number };
  readonly rightsManifest: {
    readonly rightsLayers?: readonly NarrativeNeuralExternalRightsLayer[];
    readonly provider: string;
    readonly title: string;
    readonly authorOrRightsholder: string;
    readonly sourceUrl: string;
    readonly release: string;
    readonly retrievedAt: string;
    readonly checksumSha256: string;
    readonly textLicenseId: string;
    readonly annotationLicenseId: string;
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
    readonly privacyReview: { readonly status: "approved"; readonly reviewerReference: string; readonly reviewedAt: string; readonly evidenceUrl: string; readonly method: string };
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
export interface NarrativeNeuralExternalRightsLayer {
  readonly layer: "text" | "underlying-work" | "edition" | "translation" | "transcription" | "dataset" | "compilation" | "metadata" | "annotation";
  readonly licenseId: string;
  readonly evidenceUrl: string;
  /** Independent human/legal review of this exact rights layer, not a provider-wide assertion. */
  readonly rightsReview: {
    readonly status: "approved";
    readonly reviewerReference: string;
    readonly reviewedAt: string;
    readonly method: string;
    readonly jurisdiction: string;
    readonly evidenceUrl: string;
  };
  readonly permissions: {
    readonly download: boolean; readonly storage: boolean; readonly processing: boolean;
    readonly training: boolean; readonly evaluation: boolean;
    readonly commercialUse: boolean; readonly redistribution: boolean;
  };
  readonly attributionRequired: boolean;
  readonly attributionText?: string;
  /** Explicitly preserves CC BY-SA obligations for any downstream adaptation/distribution. */
  readonly shareAlikeRequired?: boolean;
}
const permittedTrainingLicense = (licenseId: string): boolean => {
  const normalized = licenseId.trim().toUpperCase();
  const licenseTokens = normalized.split(/[-_\s]+/u);
  // A reviewer attestation cannot override a license's explicit NC/ND restriction.
  // Training requires commercial use and processing/adaptation, so known NC/ND
  // Creative Commons variants remain blocked even if a manifest misstates permissions.
  const explicitlyRestricted = ["UNKNOWN", "UNVERIFIED", "PROBLEM"].includes(normalized) ||
    licenseTokens.includes("NC") || licenseTokens.includes("ND") ||
    licenseTokens.includes("NONCOMMERCIAL") || licenseTokens.includes("NODERIVATIVES");
  // Other licenses may proceed only after independent per-layer review and
  // explicit download, storage, processing, training, evaluation and commercial permissions.
  return normalized.length > 0 && !explicitlyRestricted;
};
const permittedAnnotationLicense = (licenseId: string): boolean =>
  permittedTrainingLicense(licenseId) || licenseId === "project-owned-internal";
const excludedProvider = (value: string): boolean => {
  const normalized = value.toLowerCase().replace(/[^a-z0-9]/gu, "");
  return normalized.includes("commonvoice") || normalized.includes("mozilla") ||
    normalized.includes("litbank") || normalized.includes("storysparkqa");
};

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
    const manifest = item.rightsManifest;
    const taskNames = ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"];
    const expectedPurpose = item.provenance.split === "train" ? "training" :
      item.provenance.split === "calibration" ? "calibration" :
      item.provenance.split === "test" ? "evaluation" : undefined;
    if (typeof item.id !== "string" || !item.id.trim() || item.id !== item.id.trim() ||
        typeof item.text !== "string" || !item.text.trim() ||
        typeof item.label !== "string" || !item.label.trim() ||
        !taskNames.includes(item.task) ||
        typeof item.language !== "string" || !item.language.trim() ||
        typeof item.variant !== "string" || !item.variant.trim() ||
        !item.provenance.sourceId?.trim() || !item.provenance.workId?.trim() ||
        !item.provenance.release?.trim() || !item.provenance.licenseId?.trim() ||
        !["train", "calibration", "test"].includes(item.provenance.split) ||
        item.provenance.purpose !== expectedPurpose) {
      throw new TypeError("Ejemplo externo, tarea o partición/purpose inválidos en línea " + (i + 1) + ".");
    }
    if (excludedProvider(item.provenance.sourceId) || excludedProvider(manifest?.provider ?? "") ||
        !permittedTrainingLicense(item.provenance.licenseId) ||
        !permittedTrainingLicense(manifest?.textLicenseId ?? "") ||
        !permittedAnnotationLicense(manifest?.annotationLicenseId ?? "")) {
      throw new TypeError("Corpus externo bloqueado: licencia sin verificar o fuente excluida (Common Voice/Mozilla/LitBank/StorySparkQA).");
    }
    const datePattern = /^\d{4}-\d{2}-\d{2}$/u;
    const https = (value: unknown): value is string => typeof value === "string" && /^https:\/\//u.test(value);
    const manifestIssues: string[] = [];
    if (!manifest) manifestIssues.push("rightsManifest");
    else {
      if (!manifest.provider?.trim()) manifestIssues.push("provider");
      if (!manifest.title?.trim()) manifestIssues.push("title");
      if (!manifest.authorOrRightsholder?.trim()) manifestIssues.push("authorOrRightsholder");
      if (!https(manifest.sourceUrl)) manifestIssues.push("sourceUrl");
      if (manifest.release !== item.provenance.release) manifestIssues.push("release");
      if (!Number.isFinite(Date.parse(manifest.retrievedAt))) manifestIssues.push("retrievedAt");
      if (!/^[0-9a-f]{64}$/u.test(manifest.checksumSha256)) manifestIssues.push("checksumSha256");
      if (manifest.textLicenseId !== item.provenance.licenseId) manifestIssues.push("textLicenseId");
      if (!manifest.jurisdiction?.trim()) manifestIssues.push("jurisdiction");
      if (item.provenance.jurisdiction !== undefined && item.provenance.jurisdiction !== manifest.jurisdiction) {
        manifestIssues.push("provenance.jurisdiction");
      }
      if (!manifest.permissions || manifest.permissions.download !== true) manifestIssues.push("permissions.download");
      if (!manifest.permissions || manifest.permissions.storage !== true) manifestIssues.push("permissions.storage");
      if (!manifest.permissions || manifest.permissions.processing !== true) manifestIssues.push("permissions.processing");
      if (!manifest.permissions || manifest.permissions.training !== true) manifestIssues.push("permissions.training");
      if (!manifest.permissions || manifest.permissions.evaluation !== true) manifestIssues.push("permissions.evaluation");
      if (!manifest.permissions || typeof manifest.permissions.commercialUse !== "boolean") manifestIssues.push("permissions.commercialUse");
      if (!manifest.permissions || typeof manifest.permissions.redistribution !== "boolean") manifestIssues.push("permissions.redistribution");
      if (manifest.privacyReview?.status !== "approved") manifestIssues.push("privacyReview.status");
      if (!manifest.privacyReview?.reviewerReference?.trim()) manifestIssues.push("privacyReview.reviewerReference");
      if (!datePattern.test(manifest.privacyReview?.reviewedAt ?? "")) manifestIssues.push("privacyReview.reviewedAt");
      if (!https(manifest.privacyReview?.evidenceUrl)) manifestIssues.push("privacyReview.evidenceUrl");
      if (!manifest.privacyReview?.method?.trim()) manifestIssues.push("privacyReview.method");
      if (!manifest.retention?.trim()) manifestIssues.push("retention");
      if (!manifest.accessControl?.trim()) manifestIssues.push("accessControl");
      if (typeof manifest.attributionRequired !== "boolean") manifestIssues.push("attributionRequired");
      if (manifest.attributionRequired && !manifest.attributionText?.trim()) manifestIssues.push("attributionText");
    }
    if (manifestIssues.length > 0) {
      throw new TypeError("Manifiesto de derechos, privacidad o uso incompleto en línea " +
        (i + 1) + ": " + manifestIssues.join(", ") + ".");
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
      !annotation.licenseId || !permittedAnnotationLicense(annotation.licenseId) || annotation.rightsVerified !== true ||
      typeof annotation.rightsEvidenceUrl !== "string" || !/^https:\/\//u.test(annotation.rightsEvidenceUrl) ||
      !annotation.reviewerReference?.trim() || !datePattern.test(annotation.reviewedAt) ||
      manifest.annotationLicenseId !== annotation.licenseId) {
      throw new TypeError("Procedencia/licencia de las etiquetas externas no verificada en línea " + (i + 1) + ".");
    }
    if (ids.has(item.id)) {
      throw new TypeError("ID externo vacío o duplicado en línea " + (i + 1) + ".");
    }
    ids.add(item.id); accepted.push(item);
  }
  return Object.freeze(accepted);
}


/**
 * Strict gate for source-specific rights-reviewed narrative training. The base
 * validator checks provenance; this layer requires independent rights evidence
 * and explicit training/evaluation/commercial permissions for every applicable layer.
 */
export function validateNarrativeNeuralRightsReviewedExternalPackage(
  input: readonly unknown[]
): readonly NarrativeNeuralExternalExample[] {
  const accepted = validateNarrativeNeuralExternalPackage(input);
  const allowed = (licenseId: unknown): licenseId is string =>
    typeof licenseId === "string" && permittedTrainingLicense(licenseId);
  const allowedAnnotation = (licenseId: unknown): licenseId is string =>
    typeof licenseId === "string" && permittedAnnotationLicense(licenseId);
  const https = (value: unknown): value is string =>
    typeof value === "string" && /^https:\/\//u.test(value);
  const chapterSpans = new Map<string, Map<string, Set<number | undefined>>>();
  for (let index = 0; index < accepted.length; index += 1) {
    const item = accepted[index]!;
    const manifest = item.rightsManifest;
    const layers = manifest.rightsLayers;
    if (!item.continuity || item.continuity.continuityId !== item.provenance.workId ||
        !Number.isSafeInteger(item.continuity.sequenceIndex) || item.continuity.sequenceIndex < 0 ||
        (item.continuity.sequenceOffset !== undefined &&
          (!Number.isSafeInteger(item.continuity.sequenceOffset) || item.continuity.sequenceOffset < 0))) {
      throw new TypeError("Falta continuidad narrativa por obra, índice y offset secuencial válido en línea " + (index + 1) + ".");
    }
    const chapterKey = JSON.stringify([item.provenance.workId, item.continuity.sequenceIndex]);
    const spans = chapterSpans.get(chapterKey) ?? new Map<string, Set<number | undefined>>();
    const offsets = spans.get(item.text) ?? new Set<number | undefined>();
    offsets.add(item.continuity.sequenceOffset);
    spans.set(item.text, offsets);
    chapterSpans.set(chapterKey, spans);
    if (!allowed(manifest.textLicenseId) || !allowedAnnotation(manifest.annotationLicenseId) ||
        !allowedAnnotation(item.annotationProvenance.licenseId) || manifest.permissions.commercialUse !== true ||
        !Array.isArray(layers) || layers.length === 0) {
      throw new TypeError("El paquete estricto requiere licencia autorizada y derechos independientes por capa en línea " + (index + 1) + ".");
    }
    const requiresShareAlike = (licenseId: string): boolean =>
      /^CC-BY-SA(?:-|$)/u.test(licenseId.trim().toUpperCase().replace(/[\\s_]+/gu, "-"));
    const validLayers = layers.every(layer => layer &&
      (layer.layer === "annotation" ? allowedAnnotation(layer.licenseId) : allowed(layer.licenseId)) &&
      (!requiresShareAlike(layer.licenseId) || layer.shareAlikeRequired === true) &&
      https(layer.evidenceUrl) &&
      layer.rightsReview?.status === "approved" &&
      typeof layer.rightsReview.reviewerReference === "string" && layer.rightsReview.reviewerReference.trim().length > 0 &&
      /^\d{4}-\d{2}-\d{2}$/u.test(layer.rightsReview.reviewedAt) &&
      typeof layer.rightsReview.method === "string" && layer.rightsReview.method.trim().length > 0 &&
      typeof layer.rightsReview.jurisdiction === "string" && layer.rightsReview.jurisdiction === manifest.jurisdiction &&
      https(layer.rightsReview.evidenceUrl) &&
      layer.permissions?.download === true && layer.permissions?.storage === true &&
      layer.permissions?.processing === true && layer.permissions?.training === true &&
      layer.permissions?.evaluation === true && layer.permissions?.commercialUse === true &&
      typeof layer.permissions.redistribution === "boolean" &&
      typeof layer.attributionRequired === "boolean" &&
      (!layer.attributionRequired || typeof layer.attributionText === "string" && layer.attributionText.trim()));
    const textLayers = layers.filter(layer => layer.layer === "text");
    const annotationLayers = layers.filter(layer => layer.layer === "annotation");
    const underlyingWorkLayers = layers.filter(layer => layer.layer === "underlying-work");
    const representationLayers = layers.filter(layer =>
      layer.layer === "edition" || layer.layer === "translation" || layer.layer === "transcription");
    const attributionRequired = layers.some(layer => layer.attributionRequired);
    const isPublicDomainLicense = (licenseId: string): boolean => {
      const normalized = licenseId.trim().toUpperCase().replace(/[\s_]+/gu, "-");
      return normalized === "PUBLIC-DOMAIN" || normalized === "PUBLIC-DOMAIN-MARK-1.0" ||
        normalized === "PDM-1.0";
    };
    const publicDomainClaimed = layers.some(layer => isPublicDomainLicense(layer.licenseId));
    const brazilPublicDomain = !publicDomainClaimed ||
      /\bBrazil\b|\bBR\b/iu.test(manifest.jurisdiction) &&
      underlyingWorkLayers.length === 1 && isPublicDomainLicense(underlyingWorkLayers[0]!.licenseId);
    const wikisourceComplete = !/wikisource/iu.test(manifest.provider) ||
      layers.some(layer => layer.layer === "underlying-work") &&
      layers.some(layer => layer.layer === "transcription");
    if (!validLayers || textLayers.length !== 1 || textLayers[0]!.licenseId !== manifest.textLicenseId ||
        annotationLayers.length !== 1 || annotationLayers[0]!.licenseId !== manifest.annotationLicenseId ||
        underlyingWorkLayers.length !== 1 || representationLayers.length === 0 ||
        !brazilPublicDomain || !wikisourceComplete || attributionRequired !== manifest.attributionRequired) {
      throw new TypeError("Derechos por capa incompletos o incompatibles en línea " + (index + 1) + ".");
    }
  }
  for (const [chapterKey, spans] of chapterSpans) {
    const offsets = [...spans.values()].flatMap(values => [...values]);
    if (offsets.length > 1 &&
        (offsets.some(offset => offset === undefined) ||
          new Set(offsets).size !== offsets.length)) {
      throw new TypeError("Los spans distintos del mismo capítulo requieren offsets de origen únicos: " + chapterKey + ".");
    }
  }
  return accepted;
}


/** Backward-compatible name; validation is rights-based, not limited to PD/CC0. */
export const validateNarrativeNeuralPdCc0ExternalPackage =
  validateNarrativeNeuralRightsReviewedExternalPackage;
