import type { NarrativeLanguageCode, SourceScalarCategory, SourceStrongDirection, SourceSurfaceScript } from "./source-surface-observations.js";
export type SourceLanguageTextUnitStrategy = "whitespace-orthographic" | "space-delimited-syllabic" | "space-delimited-orthographic-unit" | "provisional-longest-match-with-unresolved-runs";
export interface SourceLanguageAcquisitionProfile {
  readonly language: NarrativeLanguageCode;
  readonly profileId: string;
  readonly expectedScripts: readonly SourceSurfaceScript[];
  readonly expectedDirection: "ltr" | "rtl";
  readonly textUnitStrategy: SourceLanguageTextUnitStrategy;
}
export type SourceLanguageFitStatus = "consistent" | "mixed" | "mismatch" | "unverifiable" | "partial";
export type SourceLanguageScriptFitStatus = "consistent" | "mixed" | "mismatch" | "no-letter-evidence" | "partial";
export type SourceLanguageDirectionFitStatus = "consistent" | "mixed" | "mismatch" | "no-direction-evidence" | "partial";
export interface SourceLanguageFitObservation {
  readonly script: SourceSurfaceScript;
  readonly category: SourceScalarCategory;
  readonly strongDirection: SourceStrongDirection;
}
export interface SourceLanguageFitResult {
  readonly profileId: string;
  readonly status: SourceLanguageFitStatus;
  readonly scriptStatus: SourceLanguageScriptFitStatus;
  readonly directionStatus: SourceLanguageDirectionFitStatus;
  readonly expectedScripts: readonly SourceSurfaceScript[];
  readonly observedScripts: readonly SourceSurfaceScript[];
  readonly unexpectedScripts: readonly SourceSurfaceScript[];
  readonly expectedDirection: "ltr" | "rtl";
  readonly observedDirections: readonly ("ltr" | "rtl")[];
  readonly completeScan: boolean;
}
type ProfileRow = readonly [NarrativeLanguageCode, string, readonly SourceSurfaceScript[], "ltr" | "rtl", SourceLanguageTextUnitStrategy];
const PROFILE_ROWS: readonly ProfileRow[] = [
  ["en","en-latin",["latin"],"ltr","whitespace-orthographic"],
  ["zh","zh-han",["han"],"ltr","provisional-longest-match-with-unresolved-runs"],
  ["es","es-latin",["latin"],"ltr","whitespace-orthographic"],
  ["fr","fr-latin",["latin"],"ltr","whitespace-orthographic"],
  ["de","de-latin",["latin"],"ltr","whitespace-orthographic"],
  ["ru","ru-cyrillic",["cyrillic"],"ltr","whitespace-orthographic"],
  ["ja","ja-mixed-kana-han",["han","hiragana","katakana"],"ltr","provisional-longest-match-with-unresolved-runs"],
  ["pt","pt-latin",["latin"],"ltr","whitespace-orthographic"],
  ["it","it-latin",["latin"],"ltr","whitespace-orthographic"],
  ["ar","ar-arabic",["arabic"],"rtl","whitespace-orthographic"],
  ["ko","ko-hangul-han",["hangul","han"],"ltr","space-delimited-orthographic-unit"],
  ["nl","nl-latin",["latin"],"ltr","whitespace-orthographic"],
  ["hi","hi-devanagari",["devanagari"],"ltr","whitespace-orthographic"],
  ["bn","bn-bengali",["bengali"],"ltr","whitespace-orthographic"],
  ["ur","ur-arabic",["arabic"],"rtl","whitespace-orthographic"],
  ["tr","tr-latin",["latin"],"ltr","whitespace-orthographic"],
  ["pl","pl-latin",["latin"],"ltr","whitespace-orthographic"],
  ["sv","sv-latin",["latin"],"ltr","whitespace-orthographic"],
  ["fa","fa-arabic",["arabic"],"rtl","whitespace-orthographic"],
  ["id","id-latin",["latin"],"ltr","whitespace-orthographic"],
  ["vi","vi-latin-syllable",["latin"],"ltr","space-delimited-syllabic"],
  ["el","el-greek",["greek"],"ltr","whitespace-orthographic"],
  ["he","he-hebrew",["hebrew"],"rtl","whitespace-orthographic"],
  ["uk","uk-cyrillic",["cyrillic"],"ltr","whitespace-orthographic"],
  ["ro","ro-latin",["latin"],"ltr","whitespace-orthographic"],
  ["cs","cs-latin",["latin"],"ltr","whitespace-orthographic"],
  ["th","th-thai",["thai"],"ltr","provisional-longest-match-with-unresolved-runs"],
  ["da","da-latin",["latin"],"ltr","whitespace-orthographic"],
  ["no","no-latin",["latin"],"ltr","whitespace-orthographic"],
  ["ta","ta-tamil",["tamil"],"ltr","whitespace-orthographic"]
];
const PROFILES = new Map<NarrativeLanguageCode, SourceLanguageAcquisitionProfile>(
  PROFILE_ROWS.map((row): [NarrativeLanguageCode, SourceLanguageAcquisitionProfile] => {
    const [language, profileId, expectedScripts, expectedDirection, textUnitStrategy] = row;
    return [language,Object.freeze({language,profileId,expectedScripts:Object.freeze([...expectedScripts]),expectedDirection,textUnitStrategy})];
  })
);
export const SOURCE_LANGUAGE_ACQUISITION_PROFILES_VERSION = "0.1.0" as const;
export const SOURCE_LANGUAGE_ACQUISITION_PROFILE_COUNT = PROFILE_ROWS.length;
export function getSourceLanguageAcquisitionProfile(language: NarrativeLanguageCode): SourceLanguageAcquisitionProfile {
  const profile = PROFILES.get(language);
  if (!profile) throw new RangeError("No existe un perfil de adquisición para el idioma declarado.");
  return profile;
}
/** Contrasta escritura y dirección. No detecta ni sustituye el idioma fuente. */
export function assessDeclaredSourceLanguageFit(language: NarrativeLanguageCode, observations: readonly SourceLanguageFitObservation[], completeScan: boolean): SourceLanguageFitResult {
  const profile = getSourceLanguageAcquisitionProfile(language);
  const letters = observations.filter(item => item.category === "letter");
  const observedScripts = [...new Set(letters.map(item => item.script))].sort();
  const expected = new Set(profile.expectedScripts);
  const matching = observedScripts.filter(script => expected.has(script));
  const unexpected = observedScripts.filter(script => !expected.has(script));
  const directions = [...new Set(letters.map(item => item.strongDirection).filter((value): value is "ltr" | "rtl" => value === "ltr" || value === "rtl"))].sort() as Array<"ltr" | "rtl">;
  let scriptStatus: SourceLanguageScriptFitStatus;
  if (letters.length === 0) scriptStatus = completeScan ? "no-letter-evidence" : "partial";
  else if (matching.length === 0) scriptStatus = completeScan ? "mismatch" : "partial";
  else if (unexpected.length > 0) scriptStatus = "mixed";
  else scriptStatus = "consistent";
  let directionStatus: SourceLanguageDirectionFitStatus;
  if (directions.length === 0) directionStatus = completeScan ? "no-direction-evidence" : "partial";
  else if (!directions.includes(profile.expectedDirection)) directionStatus = completeScan ? "mismatch" : "partial";
  else if (directions.length > 1) directionStatus = "mixed";
  else directionStatus = "consistent";
  const statuses = [scriptStatus,directionStatus];
  const status: SourceLanguageFitStatus = letters.length === 0
    ? completeScan ? "unverifiable" : "partial"
    : statuses.includes("mismatch") ? "mismatch"
      : statuses.includes("partial") ? "partial"
        : statuses.includes("mixed") ? "mixed" : "consistent";
  return Object.freeze({
    profileId:profile.profileId,status,scriptStatus,directionStatus,
    expectedScripts:profile.expectedScripts,observedScripts:Object.freeze(observedScripts),
    unexpectedScripts:Object.freeze(unexpected),expectedDirection:profile.expectedDirection,
    observedDirections:Object.freeze(directions),completeScan
  });
}


export type SourceScriptTagFitStatus =
  | "consistent" | "mixed" | "mismatch" | "unverifiable" | "unsupported-tag" | "partial";

export interface SourceScriptTagFitResult {
  readonly declaredScriptTag: string;
  readonly status: SourceScriptTagFitStatus;
  readonly expectedScripts: readonly SourceSurfaceScript[];
  readonly observedScripts: readonly SourceSurfaceScript[];
  readonly unexpectedScripts: readonly SourceSurfaceScript[];
  readonly completeScan: boolean;
}

const ISO_15924_SCRIPT_EXPECTATIONS: Readonly<Record<string, readonly SourceSurfaceScript[]>> = Object.freeze({
  Latn: Object.freeze(["latin"]), Grek: Object.freeze(["greek"]), Cyrl: Object.freeze(["cyrillic"]),
  Hani: Object.freeze(["han"]), Hans: Object.freeze(["han"]), Hant: Object.freeze(["han"]),
  Jpan: Object.freeze(["han", "hiragana", "katakana"]), Hira: Object.freeze(["hiragana"]),
  Kana: Object.freeze(["katakana"]), Kore: Object.freeze(["hangul", "han"]),
  Arab: Object.freeze(["arabic"]), Hebr: Object.freeze(["hebrew"]),
  Deva: Object.freeze(["devanagari"]), Beng: Object.freeze(["bengali"]),
  Thai: Object.freeze(["thai"]), Taml: Object.freeze(["tamil"])
});

/** Compara el tag ISO 15924 declarado con letras realmente observadas. */
export function assessDeclaredSourceScriptTagFit(
  scriptTag: string,
  observations: readonly SourceLanguageFitObservation[],
  completeScan: boolean
): SourceScriptTagFitResult {
  const expectedScripts = ISO_15924_SCRIPT_EXPECTATIONS[scriptTag];
  const letters = observations.filter(item => item.category === "letter");
  const observedScripts = [...new Set(letters.map(item => item.script))].sort();
  if (!expectedScripts) {
    return Object.freeze({
      declaredScriptTag: scriptTag,
      status: completeScan ? "unsupported-tag" : "partial",
      expectedScripts: Object.freeze([]),
      observedScripts: Object.freeze(observedScripts),
      unexpectedScripts: Object.freeze(observedScripts),
      completeScan
    });
  }
  if (letters.length === 0) {
    return Object.freeze({
      declaredScriptTag: scriptTag,
      status: completeScan ? "unverifiable" : "partial",
      expectedScripts,
      observedScripts: Object.freeze([]),
      unexpectedScripts: Object.freeze([]),
      completeScan
    });
  }
  const expected = new Set(expectedScripts);
  const matching = observedScripts.filter(script => expected.has(script));
  const unexpectedScripts = observedScripts.filter(script => !expected.has(script));
  const status: SourceScriptTagFitStatus = matching.length === 0
    ? completeScan ? "mismatch" : "partial"
    : unexpectedScripts.length > 0 ? "mixed" : "consistent";
  return Object.freeze({
    declaredScriptTag: scriptTag, status, expectedScripts,
    observedScripts: Object.freeze(observedScripts),
    unexpectedScripts: Object.freeze(unexpectedScripts), completeScan
  });
}
