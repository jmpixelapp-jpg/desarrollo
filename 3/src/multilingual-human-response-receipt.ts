import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

export const MULTILINGUAL_HUMAN_RESPONSE_RECEIPT_VERSION = "0.1.0";

export interface MultilingualHumanResponseReceipt {
  readonly responseId: string;
  readonly intakeId: string;
  readonly language: string;
  readonly variantTag: string;
  readonly responseArtifactReference: string;
  readonly privateCustodyReference: string;
  readonly responseSha256: string;
  readonly responseByteLength: number;
  readonly authorReference: string;
  readonly consentRecordReference: string;
  readonly consentScope: string;
  readonly consentStatus: "granted" | "pending" | "withdrawn" | "rejected";
  readonly consentRecordedAt: string;
  readonly originalityAttestationReference: string;
  readonly receivedAt: string;
  readonly digestIndependentlyVerified: boolean;
  readonly sourceIsThirdPartyMaterial: boolean;
  readonly translatedFromSharedSeed: boolean;
  readonly privatePayloadIncluded: false;
}

export interface MultilingualHumanResponseReceiptAssessment {
  readonly version: string;
  readonly responseId: string | null;
  readonly status: "blocked" | "awaiting-independent-verification";
  readonly reasons: readonly string[];
  readonly countsAsHumanCorpus: false;
  readonly limitations: readonly string[];
}

const SHA256 = /^[a-f0-9]{64}$/u;
const REF = /^[A-Za-z0-9][A-Za-z0-9._:/-]{1,199}$/u;
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/u;
const MAX_CONSENT_SCOPE = 1000;

function validRef(value: unknown): value is string {
  return typeof value === "string" && REF.test(value);
}
function validUtc(value: unknown): value is string {
  return typeof value === "string" && ISO_UTC.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value.slice(0, 19));
}

/**
 * Validates a privacy-minimized receipt for an original human response.
 * It never receives response text or private identity data and never admits
 * the response to an empirical corpus. A positive result is only a queue state.
 */
export function assessMultilingualHumanResponseReceipt(
  input: unknown
): MultilingualHumanResponseReceiptAssessment {
  const record = input !== null && typeof input === "object"
    ? input as Partial<MultilingualHumanResponseReceipt>
    : {};
  const reasons: string[] = [];
  if (!validRef(record.responseId)) reasons.push("valid-response-id-required");
  if (!validRef(record.intakeId)) reasons.push("valid-intake-id-required");
  const languageValid = typeof record.language === "string" &&
    Object.hasOwn(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE, record.language);
  if (!languageValid) reasons.push("language-not-in-30-language-target");
  if (!validRef(record.variantTag)) reasons.push("valid-variant-tag-required");
  if (languageValid && typeof record.variantTag === "string" &&
      !TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[record.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE].includes(record.variantTag)) {
    reasons.push("variant-not-in-declared-target-scope");
  }
  if (!validRef(record.responseArtifactReference)) reasons.push("private-response-artifact-reference-required");
  if (!validRef(record.privateCustodyReference)) reasons.push("private-custody-reference-required");
  if (typeof record.responseSha256 !== "string" || !SHA256.test(record.responseSha256)) reasons.push("valid-response-sha256-required");
  if (!Number.isSafeInteger(record.responseByteLength) || (record.responseByteLength ?? 0) < 1) reasons.push("positive-response-byte-length-required");
  if (!validRef(record.authorReference)) reasons.push("private-author-reference-required");
  if (!validRef(record.consentRecordReference)) reasons.push("separate-consent-record-reference-required");
  if (typeof record.consentScope !== "string" || !record.consentScope.trim() || record.consentScope.length > MAX_CONSENT_SCOPE) {
    reasons.push("explicit-consent-scope-required");
  }
  if (record.consentStatus !== "granted") reasons.push("consent-must-be-explicitly-granted");
  if (!validUtc(record.consentRecordedAt)) reasons.push("valid-consent-timestamp-required");
  if (!validRef(record.originalityAttestationReference)) reasons.push("originality-attestation-reference-required");
  if (!validUtc(record.receivedAt)) reasons.push("valid-utc-received-at-required");
  if (record.digestIndependentlyVerified !== true) reasons.push("response-digest-must-be-independently-verified");
  if (record.sourceIsThirdPartyMaterial !== false) reasons.push("third-party-material-is-prohibited");
  if (record.translatedFromSharedSeed !== false) reasons.push("shared-seed-translation-is-not-independent-original");
  if (record.privatePayloadIncluded !== false) reasons.push("private-response-text-must-not-be-included-in-receipt");
  return Object.freeze({
    version: MULTILINGUAL_HUMAN_RESPONSE_RECEIPT_VERSION,
    responseId: validRef(record.responseId) ? record.responseId : null,
    status: reasons.length === 0 ? "awaiting-independent-verification" : "blocked",
    reasons: Object.freeze(reasons),
    countsAsHumanCorpus: false,
    limitations: Object.freeze([
      "El validador solo revisa metadatos declarados; no abre el artefacto ni recalcula SHA-256.",
      "La referencia de consentimiento no autentica a la persona ni demuestra que el consentimiento sea jurídicamente suficiente.",
      "La verificación de digestos, originalidad, autoría, privacidad y calidad lingüística requiere comprobación independiente.",
      "Un registro válido permanece en espera de verificación y nunca se admite automáticamente al corpus.",
      "El texto de respuesta y los datos identificativos deben permanecer fuera de este manifiesto, en custodia privada."
    ])
  });
}
