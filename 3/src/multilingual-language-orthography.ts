/**
 * Auditoría ortográfica propia para los 30 idiomas objetivo.
 * No identifica idiomas ni certifica corrección: cuantifica señales explícitas
 * de escritura y se abstiene cuando el inventario no discrimina una lengua.
 */
export const MULTILINGUAL_ORTHOGRAPHY_VERSION = "0.1.0";

export const ORTHOGRAPHY_PROFILES = Object.freeze({
  en: { script: "Latin", markers: "æœ", notes: "El inventario latino común no identifica inglés." },
  zh: { script: "Han", markers: "", notes: "Han no distingue idioma, variedad ni simplificado/tradicional." },
  es: { script: "Latin", markers: "ñáéíóúü¿¡", notes: "Las señales son compatibles, no exclusivas." },
  fr: { script: "Latin", markers: "àâæçéèêëîïôœùûüÿ", notes: "Las señales son compatibles, no exclusivas." },
  de: { script: "Latin", markers: "äöüß", notes: "Las señales son compatibles, no exclusivas." },
  ru: { script: "Cyrillic", markers: "ёъыэ", notes: "No distingue por sí solas ruso de otras lenguas cirílicas." },
  ja: { script: "Japanese-mixed", markers: "々ー", notes: "Se requiere análisis de secuencias Han/Hiragana/Katakana; no se infiere lectura." },
  pt: { script: "Latin", markers: "ãõáâàéêíóôúç", notes: "Las señales son compatibles, no exclusivas." },
  it: { script: "Latin", markers: "àèéìíîòóùú", notes: "El inventario latino compartido no identifica italiano." },
  ar: { script: "Arabic", markers: "ءآأؤإئابةتثجحخدذرزسشصضطظعغفقكلمنهوي", notes: "No se evalúa vocalización, dialecto ni forma caligráfica." },
  ko: { script: "Hangul", markers: "ㄱㄲㄳㄴㄵㄶㄷㄸㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅃㅄㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", notes: "Señal de escritura, no segmentación de eojeol ni morfología." },
  nl: { script: "Latin", markers: "ĳ", notes: "La secuencia ij no es exclusiva ni obligatoria." },
  hi: { script: "Devanagari", markers: "़ािीुूृेैोौंःँ्", notes: "Señales de escritura, no validación de hindi frente a otras lenguas devanagari." },
  bn: { script: "Bengali", markers: "ড়ঢ়য়ৎংঃঁ", notes: "Señales de escritura, no validación lingüística." },
  ur: { script: "Arabic", markers: "ٹڈڑںھہھے", notes: "El bloque árabe compartido no basta para identificar urdu ni Nastaliq." },
  tr: { script: "Latin", markers: "çğıİöşü", notes: "Las señales son compatibles, no exclusivas." },
  pl: { script: "Latin", markers: "ąćęłńóśźż", notes: "Las señales son compatibles, no exclusivas." },
  sv: { script: "Latin", markers: "åäö", notes: "Las señales son compatibles, no exclusivas." },
  fa: { script: "Arabic", markers: "پچژگک", notes: "Señales compatibles con persa, no certifican idioma ni dialecto." },
  id: { script: "Latin", markers: "", notes: "El alfabeto latino común no discrimina indonesio." },
  vi: { script: "Latin", markers: "ăâđêôơư", notes: "Las señales son compatibles, no exclusivas; tonos combinantes requieren cuidado." },
  el: { script: "Greek", markers: "αβγδεζηθικλμνξοπρστυφχψω", notes: "No distingue por sí solo griego moderno de otros usos del alfabeto." },
  he: { script: "Hebrew", markers: "אבגדהוזחטיכלמנסעפצקרשת", notes: "No exige ni presupone niqqud." },
  uk: { script: "Cyrillic", markers: "ґєії", notes: "Señales compatibles con ucraniano, no certifican idioma." },
  ro: { script: "Latin", markers: "ăâîșț", notes: "Las señales son compatibles, no exclusivas." },
  cs: { script: "Latin", markers: "áčďéěíňóřšťúůýž", notes: "Las señales son compatibles, no exclusivas." },
  th: { script: "Thai", markers: "กขฃคฅฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสหฬอฮ", notes: "El espacio no delimita palabras tailandesas." },
  da: { script: "Latin", markers: "æøå", notes: "Las señales son compatibles, no exclusivas." },
  no: { script: "Latin", markers: "æøå", notes: "No distingue Bokmål/Nynorsk ni separa préstamos." },
  ta: { script: "Tamil", markers: "அஆஇஈஉஊஎஏஐஒஓஔஃ", notes: "Señales de escritura, no segmentación morfológica." }
} as const);

export type TargetLanguage = keyof typeof ORTHOGRAPHY_PROFILES;
export interface OrthographyAuditInput {
  readonly language: TargetLanguage;
  readonly text: string;
}
export interface OrthographyAuditReport {
  readonly language: TargetLanguage;
  readonly script: string;
  readonly letterCount: number;
  readonly combiningMarkCount: number;
  readonly markerGraphemeCount: number;
  readonly markerCoverage: number | null;
  readonly hasDiscriminativeMarkers: boolean;
  readonly assessment: "signals-observed" | "no-discriminative-signal" | "empty-or-nonletter";
  readonly notes: readonly string[];
  readonly limitations: readonly string[];
}

export function auditLanguageOrthography(input: OrthographyAuditInput): OrthographyAuditReport {
  if (!input || typeof input !== "object" || !Object.hasOwn(ORTHOGRAPHY_PROFILES, input.language)) {
    throw new TypeError("language debe ser uno de los 30 idiomas objetivo.");
  }
  if (typeof input.text !== "string") throw new TypeError("text debe ser una cadena.");
  const profile = ORTHOGRAPHY_PROFILES[input.language];
  const normalized = input.text.normalize("NFD");
  let letterCount = 0;
  let combiningMarkCount = 0;
  let markerGraphemeCount = 0;
  for (const char of input.text) if (/\p{L}/u.test(char)) letterCount++;
  for (const char of normalized) if (/\p{M}/u.test(char)) combiningMarkCount++;
  const markers = new Set(Array.from(profile.markers));
  for (const grapheme of input.text.normalize("NFC")) {
    if (markers.has(grapheme)) markerGraphemeCount++;
  }
  const hasDiscriminativeMarkers = profile.markers.length > 0;
  const assessment = letterCount === 0
    ? "empty-or-nonletter"
    : !hasDiscriminativeMarkers
      ? "no-discriminative-signal"
      : markerGraphemeCount > 0 ? "signals-observed" : "no-discriminative-signal";
  return Object.freeze({
    language: input.language,
    script: profile.script,
    letterCount,
    combiningMarkCount,
    markerGraphemeCount,
    markerCoverage: letterCount === 0 || !hasDiscriminativeMarkers ? null : markerGraphemeCount / letterCount,
    hasDiscriminativeMarkers,
    assessment,
    notes: Object.freeze([profile.notes]),
    limitations: Object.freeze([
      "Las señales observadas no prueban que el texto pertenezca al idioma declarado.",
      "La ausencia de marcadores no implica error: pueden no aparecer en un texto legítimo.",
      "No se comprueban gramática, morfología, sintaxis, semántica, dialecto ni calidad literaria.",
      "El conteo es una auditoría de inventario ortográfico, no un corpus ni una evaluación gold."
    ])
  });
}
