import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

export const MULTILINGUAL_SOURCE_INTAKE_VERSION = "1.0.0";

export type IntakeMaterialClass =
  | "synthetic-test"
  | "project-authored-unreviewed"
  | "human-commissioned-original";

export interface MultilingualSourceIntakeRecord {
  readonly intakeId: string;
  readonly materialClass: IntakeMaterialClass;
  readonly language: string;
  readonly variantTag: string;
  readonly sourceArtifactReference: string;
  readonly privateCustodyReference: string;
  readonly sourceSha256: string;
  readonly sourceByteLength: number;
  readonly authorReference: string;
  readonly directRightsReference: string;
  readonly originalityAttestationReference: string;
  readonly privacyReviewReference: string;
  readonly privacyStatus: "approved" | "pending" | "rejected";
  readonly independentReviewReferences: readonly string[];
  readonly receivedAt: string;
  readonly sourceDigestVerified: boolean;
  readonly sourceIsThirdPartyMaterial: boolean;
  readonly translatedFromSharedSeed: boolean;
}

export interface MultilingualSourceIntakeAssessment {
  readonly version: string;
  readonly intakeId: string | null;
  readonly materialClass: IntakeMaterialClass | "unknown";
  readonly status:
    | "excluded-synthetic"
    | "excluded-project-authored-unreviewed"
    | "blocked"
    | "awaiting-independent-verification";
  readonly reasons: readonly string[];
  readonly limitations: readonly string[];
}

const SHA256 = /^[a-f0-9]{64}$/u;
const SAFE_REFERENCE = /^[A-Za-z0-9][A-Za-z0-9._:/-]{1,199}$/u;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/u;

function validReference(value: unknown): value is string {
  return typeof value === "string" && SAFE_REFERENCE.test(value);
}

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return false;
  return Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value.slice(0, 19));
}

/**
 * Conservative intake gate. It never admits a document to an empirical corpus:
 * it only identifies exclusions, blockers, or records ready for independent review.
 * References must point to private evidence stores; do not place personal data here.
 */
export function assessMultilingualSourceIntake(
  input: unknown
): MultilingualSourceIntakeAssessment {
  const record = input !== null && typeof input === "object"
    ? input as Partial<MultilingualSourceIntakeRecord>
    : null;
  const materialClass = record?.materialClass;
  const base = {
    version: MULTILINGUAL_SOURCE_INTAKE_VERSION,
    intakeId: typeof record?.intakeId === "string" ? record.intakeId : null,
    materialClass: materialClass === "synthetic-test" ||
      materialClass === "project-authored-unreviewed" ||
      materialClass === "human-commissioned-original" ? materialClass : "unknown" as const,
    limitations: [
      "No se inspecciona el archivo ni se recalcula SHA-256.",
      "Las referencias y declaraciones requieren verificación independiente.",
      "Este resultado nunca equivale a corpus admitido, autoría autenticada ni autorización legal.",
      "No incluir nombres, correos, contratos ni datos personales en este manifiesto."
    ]
  };

  if (materialClass === "synthetic-test") {
    return { ...base, status: "excluded-synthetic", reasons: ["synthetic-material-is-never-empirical"] };
  }
  if (!record) {
    return { ...base, status: "blocked", reasons: ["intake-record-required"] };
  }
  if (materialClass === "project-authored-unreviewed") {
    return {
      ...base,
      status: "excluded-project-authored-unreviewed",
      reasons: ["assistant-or-project-authored-material-is-not-independent-human-source"]
    };
  }

  const reasons: string[] = [];
  if (materialClass !== "human-commissioned-original") reasons.push("human-commissioned-original-required");
  if (!validReference(record.intakeId)) reasons.push("valid-intake-id-required");
  if (!validReference(record.language)) reasons.push("language-reference-required");
  const languageIsDeclared = typeof record.language === "string" &&
    Object.prototype.hasOwnProperty.call(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE, record.language);
  if (validReference(record.language) && !languageIsDeclared) {
    reasons.push("language-not-in-30-language-target");
  }
  if (!validReference(record.variantTag)) reasons.push("variant-reference-required");
  if (languageIsDeclared && typeof record.variantTag === "string" &&
      !TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[record.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE].includes(record.variantTag)) {
    reasons.push("variant-not-in-declared-target-scope");
  }
  if (!validReference(record.sourceArtifactReference)) reasons.push("private-original-artifact-reference-required");
  if (!validReference(record.privateCustodyReference)) reasons.push("private-custody-reference-required");
  if (typeof record.sourceSha256 !== "string" || !SHA256.test(record.sourceSha256)) reasons.push("valid-source-sha256-required");
  if (!Number.isSafeInteger(record.sourceByteLength) || (record.sourceByteLength ?? 0) < 1) reasons.push("positive-source-byte-length-required");
  if (!validReference(record.authorReference)) reasons.push("private-author-reference-required");
  if (!validReference(record.directRightsReference)) reasons.push("direct-rights-grant-reference-required");
  if (!validReference(record.originalityAttestationReference)) reasons.push("originality-attestation-reference-required");
  if (!validReference(record.privacyReviewReference)) reasons.push("privacy-review-reference-required");
  if (record.privacyStatus !== "approved") reasons.push("privacy-review-must-be-approved");
  if (!Array.isArray(record.independentReviewReferences) ||
      record.independentReviewReferences.length < 2 ||
      new Set(record.independentReviewReferences).size < 2 ||
      !record.independentReviewReferences.every(validReference)) {
    reasons.push("two-distinct-independent-review-references-required");
  }
  if (!validDate(record.receivedAt)) reasons.push("valid-utc-received-at-required");
  if (record.sourceDigestVerified !== true) reasons.push("source-digest-must-be-independently-verified");
  if (record.sourceIsThirdPartyMaterial !== false) reasons.push("third-party-material-is-prohibited");
  if (record.translatedFromSharedSeed !== false) reasons.push("shared-seed-translation-is-not-independent-original");
  return {
    ...base,
    status: reasons.length === 0 ? "awaiting-independent-verification" : "blocked",
    reasons
  };
}
