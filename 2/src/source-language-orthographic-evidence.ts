import type { NarrativeLanguageCode } from "./source-surface-observations.js";

export const SOURCE_LANGUAGE_ORTHOGRAPHIC_EVIDENCE_VERSION = "0.1.0" as const;

export type SourceOrthographicEvidenceMode =
  | "project-authored-grapheme-candidate-set"
  | "script-profile-only";

export type SourceOrthographicEvidenceStatus =
  | "markers-observed"
  | "no-marker-observed"
  | "script-profile-only";

export type SourceOrthographicEvidenceStrength =
  | "distinctive-candidate-set"
  | "shared-family-candidate-set"
  | "script-only";

export interface SourceLanguageOrthographicEvidenceProfile {
  readonly language: NarrativeLanguageCode;
  readonly profileId: string;
  readonly evidenceMode: SourceOrthographicEvidenceMode;
  readonly evidenceStrength: SourceOrthographicEvidenceStrength;
  readonly candidateMarkers: readonly string[];
  readonly caution: string;
}

export interface SourceLanguageOrthographicEvidenceResult {
  readonly version: typeof SOURCE_LANGUAGE_ORTHOGRAPHIC_EVIDENCE_VERSION;
  readonly language: NarrativeLanguageCode;
  readonly profileId: string;
  readonly evidenceMode: SourceOrthographicEvidenceMode;
  readonly evidenceStrength: SourceOrthographicEvidenceStrength;
  readonly status: SourceOrthographicEvidenceStatus;
  readonly observedMarkerCount: number;
  readonly distinctObservedMarkerCount: number;
  readonly matchedMarkerCodePoints: readonly number[];
  readonly comparisonNormalization: "NFC-temporary-comparison-only";
  readonly caution: string;
}

interface ProfileRow {
  readonly language: NarrativeLanguageCode;
  readonly profileId: string;
  readonly markers: readonly string[];
  readonly strength: SourceOrthographicEvidenceStrength;
  readonly caution: string;
}

const SCRIPT_ONLY_CAUTION =
  "El idioma se contrasta mediante escritura/perfil base; no hay un conjunto de grafemas distintivos en este módulo.";

const CANDIDATE_CAUTION =
  "Los grafemas son señales candidatas asociadas al idioma, no son exclusivos ni suficientes para detectar idioma, dialecto, autoría o calidad.";

const SHARED_CAUTION =
  "Los grafemas pueden compartirse entre lenguas o regiones próximas; su presencia es evidencia contextual débil, no identificación de idioma.";

/**
 * Project-authored orthographic hints. This table is intentionally small and
 * conservative: it records candidate graphemes, not a lexicon or language
 * model. Profiles with no reliable candidate set remain script-only.
 */
const PROFILE_ROWS: readonly ProfileRow[] = Object.freeze([
  { language: "en", profileId: "en-script-only", markers: [], strength: "script-only", caution: SCRIPT_ONLY_CAUTION },
  { language: "zh", profileId: "zh-script-and-variant-only", markers: [], strength: "script-only", caution: "La escritura Han se contrasta en el perfil base y la diferencia Hans/Hant se mide en la capa de variante." },
  { language: "es", profileId: "es-latin-candidates-v1", markers: ["ñ", "Ñ", "¿", "¡"], strength: "distinctive-candidate-set", caution: CANDIDATE_CAUTION },
  { language: "fr", profileId: "fr-latin-candidates-v1", markers: ["œ", "Œ", "æ", "Æ"], strength: "shared-family-candidate-set", caution: SHARED_CAUTION },
  { language: "de", profileId: "de-latin-candidates-v1", markers: ["ß", "ẞ"], strength: "distinctive-candidate-set", caution: CANDIDATE_CAUTION },
  { language: "ru", profileId: "ru-cyrillic-candidates-v1", markers: ["ё", "Ё"], strength: "distinctive-candidate-set", caution: CANDIDATE_CAUTION },
  { language: "ja", profileId: "ja-kana-script-only", markers: [], strength: "script-only", caution: "Hiragana y katakana se observan en el perfil de escritura base; no se deduce variedad regional." },
  { language: "pt", profileId: "pt-latin-candidates-v1", markers: ["ã", "Ã", "õ", "Õ"], strength: "distinctive-candidate-set", caution: CANDIDATE_CAUTION },
  { language: "it", profileId: "it-script-only", markers: [], strength: "script-only", caution: SCRIPT_ONLY_CAUTION },
  { language: "ar", profileId: "ar-arabic-script-only", markers: [], strength: "script-only", caution: "La escritura árabe se observa en el perfil base; el script no distingue por sí solo dialectos árabes." },
  { language: "ko", profileId: "ko-hangul-script-only", markers: [], strength: "script-only", caution: "Hangul se observa en el perfil base; no se infiere región ni norma a partir de la escritura sola." },
  { language: "nl", profileId: "nl-script-only", markers: [], strength: "script-only", caution: SCRIPT_ONLY_CAUTION },
  { language: "hi", profileId: "hi-devanagari-script-only", markers: [], strength: "script-only", caution: SCRIPT_ONLY_CAUTION },
  { language: "bn", profileId: "bn-bengali-script-only", markers: [], strength: "script-only", caution: SCRIPT_ONLY_CAUTION },
  { language: "ur", profileId: "ur-arabic-candidates-v1", markers: ["ٹ", "ڈ", "ڑ", "ں", "ھ"], strength: "distinctive-candidate-set", caution: CANDIDATE_CAUTION },
  { language: "tr", profileId: "tr-latin-candidates-v1", markers: ["ı", "İ", "ğ", "Ğ", "ş", "Ş"], strength: "distinctive-candidate-set", caution: CANDIDATE_CAUTION },
  { language: "pl", profileId: "pl-latin-candidates-v1", markers: ["ą", "Ą", "ć", "Ć", "ę", "Ę", "ł", "Ł", "ń", "Ń", "ś", "Ś", "ź", "Ź", "ż", "Ż"], strength: "distinctive-candidate-set", caution: CANDIDATE_CAUTION },
  { language: "sv", profileId: "sv-nordic-candidates-v1", markers: ["å", "Å", "ä", "Ä", "ö", "Ö"], strength: "shared-family-candidate-set", caution: SHARED_CAUTION },
  { language: "fa", profileId: "fa-persian-arabic-candidates-v1", markers: ["پ", "چ", "ژ", "گ"], strength: "shared-family-candidate-set", caution: SHARED_CAUTION },
  { language: "id", profileId: "id-script-only", markers: [], strength: "script-only", caution: SCRIPT_ONLY_CAUTION },
  { language: "vi", profileId: "vi-latin-candidates-v1", markers: ["ă", "Ă", "â", "Â", "đ", "Đ", "ê", "Ê", "ô", "Ô", "ơ", "Ơ", "ư", "Ư"], strength: "distinctive-candidate-set", caution: CANDIDATE_CAUTION },
  { language: "el", profileId: "el-greek-script-only", markers: [], strength: "script-only", caution: SCRIPT_ONLY_CAUTION },
  { language: "he", profileId: "he-hebrew-script-only", markers: [], strength: "script-only", caution: SCRIPT_ONLY_CAUTION },
  { language: "uk", profileId: "uk-cyrillic-candidates-v1", markers: ["і", "І", "ї", "Ї", "є", "Є", "ґ", "Ґ"], strength: "distinctive-candidate-set", caution: CANDIDATE_CAUTION },
  { language: "ro", profileId: "ro-latin-candidates-v1", markers: ["ă", "Ă", "â", "Â", "î", "Î", "ș", "Ș", "ț", "Ț"], strength: "distinctive-candidate-set", caution: CANDIDATE_CAUTION },
  { language: "cs", profileId: "cs-latin-candidates-v1", markers: ["č", "Č", "ď", "Ď", "ě", "Ě", "ň", "Ň", "ř", "Ř", "š", "Š", "ť", "Ť", "ů", "Ů", "ž", "Ž"], strength: "distinctive-candidate-set", caution: CANDIDATE_CAUTION },
  { language: "th", profileId: "th-thai-script-only", markers: [], strength: "script-only", caution: SCRIPT_ONLY_CAUTION },
  { language: "da", profileId: "da-nordic-candidates-v1", markers: ["æ", "Æ", "ø", "Ø", "å", "Å"], strength: "shared-family-candidate-set", caution: SHARED_CAUTION },
  { language: "no", profileId: "no-nordic-candidates-v1", markers: ["æ", "Æ", "ø", "Ø", "å", "Å"], strength: "shared-family-candidate-set", caution: SHARED_CAUTION },
  { language: "ta", profileId: "ta-tamil-script-only", markers: [], strength: "script-only", caution: SCRIPT_ONLY_CAUTION }
]);

const PROFILES = new Map<NarrativeLanguageCode, SourceLanguageOrthographicEvidenceProfile>(
  PROFILE_ROWS.map(row => [
    row.language,
    Object.freeze({
      language: row.language,
      profileId: row.profileId,
      evidenceMode: row.markers.length > 0
        ? "project-authored-grapheme-candidate-set" as const
        : "script-profile-only" as const,
      evidenceStrength: row.strength,
      candidateMarkers: Object.freeze([...row.markers]),
      caution: row.caution
    })
  ])
);

export const SOURCE_LANGUAGE_ORTHOGRAPHIC_EVIDENCE_PROFILE_COUNT = PROFILE_ROWS.length;

export function getSourceLanguageOrthographicEvidenceProfile(
  language: NarrativeLanguageCode
): SourceLanguageOrthographicEvidenceProfile {
  const profile = PROFILES.get(language);
  if (!profile) throw new RangeError("No existe un perfil de señales ortográficas para el idioma declarado.");
  return profile;
}

/**
 * Counts candidate graphemes in a transient NFC comparison view only. The
 * original text remains unchanged; the result exposes numeric code points,
 * not literal glyphs, spans, or offsets.
 */
export function assessDeclaredSourceLanguageOrthographicEvidence(
  language: NarrativeLanguageCode,
  text: string
): SourceLanguageOrthographicEvidenceResult {
  if (typeof text !== "string") throw new TypeError("text debe ser una cadena.");
  const profile = getSourceLanguageOrthographicEvidenceProfile(language);
  if (profile.candidateMarkers.length === 0) {
    return Object.freeze({
      version: SOURCE_LANGUAGE_ORTHOGRAPHIC_EVIDENCE_VERSION,
      language,
      profileId: profile.profileId,
      evidenceMode: profile.evidenceMode,
      evidenceStrength: profile.evidenceStrength,
      status: "script-profile-only",
      observedMarkerCount: 0,
      distinctObservedMarkerCount: 0,
      matchedMarkerCodePoints: Object.freeze([]),
      comparisonNormalization: "NFC-temporary-comparison-only",
      caution: profile.caution
    });
  }

  // NFC exists only as a transient comparison view. The source string,
  // byte hashes, stored JSONL, spans and returned receipts remain unchanged.
  const comparisonText = text.normalize("NFC");
  let observedMarkerCount = 0;
  const matchedMarkerCodePoints: number[] = [];
  for (const marker of profile.candidateMarkers) {
    let cursor = 0;
    let count = 0;
    while (cursor <= comparisonText.length - marker.length) {
      const next = comparisonText.indexOf(marker, cursor);
      if (next < 0) break;
      observedMarkerCount += 1;
      count += 1;
      cursor = next + marker.length;
    }
    if (count > 0) matchedMarkerCodePoints.push(marker.codePointAt(0)!);
  }

  return Object.freeze({
    version: SOURCE_LANGUAGE_ORTHOGRAPHIC_EVIDENCE_VERSION,
    language,
    profileId: profile.profileId,
    evidenceMode: profile.evidenceMode,
    evidenceStrength: profile.evidenceStrength,
    status: observedMarkerCount > 0 ? "markers-observed" : "no-marker-observed",
    observedMarkerCount,
    distinctObservedMarkerCount: matchedMarkerCodePoints.length,
    matchedMarkerCodePoints: Object.freeze(matchedMarkerCodePoints),
    comparisonNormalization: "NFC-temporary-comparison-only",
    caution: profile.caution
  });
}
