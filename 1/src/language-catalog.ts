/**
 * Versioned catalog of the 30 project languages and explicitly accepted BCP 47 tags.
 *
 * Cataloguing a language or locale is not language detection, translation support,
 * or evidence that every ingestion operation has been validated for that locale.
 * Unknown variants are rejected instead of silently falling back to the base tag.
 */
import type { UnicodeScriptCode, ScriptDirection } from "./unicode-script-profile.js";

export const LANGUAGE_CATALOG_VERSION = "1.2.0" as const;
export const LANGUAGE_CATALOG_EXPECTED_COUNT = 30;
export const MAX_LANGUAGE_TAG_UNITS = 128;

export type CataloguedLanguageCode =
  | "en" | "zh" | "es" | "fr" | "de" | "ru" | "ja" | "pt" | "it" | "ar"
  | "ko" | "nl" | "hi" | "bn" | "ur" | "tr" | "pl" | "sv" | "fa" | "id"
  | "vi" | "el" | "he" | "uk" | "ro" | "cs" | "th" | "da" | "no" | "ta";

export interface LanguageCatalogEntry {
  /** Canonical ISO 639-1 base language tag from the project catalogue. */
  readonly tag: CataloguedLanguageCode;
  readonly nameEs: string;
  readonly nativeName: string;
  /** Scripts observed/expected for this language; this does not detect a block's script. */
  readonly scripts: readonly UnicodeScriptCode[];
  /** Default writing direction only; mixed blocks require a per-block profile. */
  readonly defaultDirection: ScriptDirection;
  /** Explicitly accepted BCP 47 tags in addition to the base tag. */
  readonly variants: readonly string[];
}

export interface LanguageTagExtension { readonly singleton:string; readonly subtags:readonly string[]; }
export type ParsedLanguageTag =
 | { readonly kind:"language"; readonly canonicalTag:string; readonly primaryLanguage:string; readonly extlangs:readonly string[]; readonly script?:string; readonly region?:string; readonly variants:readonly string[]; readonly extensions:readonly LanguageTagExtension[]; readonly privateUse:readonly string[] }
 | { readonly kind:"private-use-only"; readonly canonicalTag:string; readonly privateUse:readonly string[] }
 | { readonly kind:"grandfathered"; readonly canonicalTag:string; readonly grandfatheredTag:string };
export type LanguageTagParseResult =
 | { readonly status:"parsed"; readonly parsed:ParsedLanguageTag }
 | { readonly status:"rejected"; readonly error:{ readonly code:"invalid-language-tag-type"|"invalid-language-tag"|"language-tag-too-long"|"invalid-language-tag-syntax"|"duplicate-variant-subtag"|"duplicate-extension-singleton"; readonly message:string } };
export type LanguageTagResolution =
 | { readonly status:"catalogued"; readonly requestedTag:string; readonly canonicalTag:string; readonly baseLanguage:CataloguedLanguageCode; readonly isVariant:boolean; readonly profile:LanguageCatalogEntry }
 | { readonly status:"undetermined"; readonly requestedTag:"und"; readonly canonicalTag:"und"; readonly explanation:"language-not-yet-determined" }
 | { readonly status:"multiple-languages"; readonly requestedTag:"mul"; readonly canonicalTag:"mul"; readonly explanation:"multiple-languages-present" }
 | { readonly status:"unsupported-language"; readonly requestedTag:string; readonly baseLanguage:string; readonly error:{ readonly code:"unsupported-language"; readonly message:string } }
 | { readonly status:"unsupported-variant"; readonly requestedTag:string; readonly baseLanguage:CataloguedLanguageCode; readonly acceptedTags:readonly string[]; readonly parsedTag:ParsedLanguageTag; readonly error:{ readonly code:"unsupported-variant"; readonly message:string } }
 | { readonly status:"unsupported-grandfathered-tag"; readonly requestedTag:string; readonly canonicalTag:string; readonly parsedTag:ParsedLanguageTag; readonly explanation:"grandfathered-tag-requires-an-explicit-project-mapping" }
 | { readonly status:"private-use-only"; readonly requestedTag:string; readonly canonicalTag:string; readonly parsedTag:ParsedLanguageTag; readonly explanation:"private-use-tag-does-not-identify-a-catalogued-language" }
 | { readonly status:"unsupported-tag-shape"; readonly requestedTag:string; readonly error:{ readonly code:"unsupported-tag-shape"; readonly message:string } }
 | { readonly status:"rejected"; readonly error:{ readonly code:"invalid-language-tag"|"invalid-language-tag-type"|"language-tag-too-long"; readonly message:string } };

function makeEntry(
  tag: CataloguedLanguageCode,
  nameEs: string,
  nativeName: string,
  scripts: readonly UnicodeScriptCode[],
  defaultDirection: ScriptDirection,
  variants: readonly string[] = []
): LanguageCatalogEntry {
  return Object.freeze({
    tag,
    nameEs,
    nativeName,
    scripts: Object.freeze([...scripts]),
    defaultDirection,
    variants: Object.freeze([...variants])
  });
}

/**
 * The list contains the 30 project base languages. The variants list is curated,
 * not an exhaustive mirror of the IANA Language Subtag Registry.
 */
export const LANGUAGE_CATALOG: readonly LanguageCatalogEntry[] = Object.freeze([
  makeEntry("en", "Inglés", "English", ["Latn"], "ltr", ["en-US", "en-GB", "en-CA", "en-AU"]),
  makeEntry("zh", "Chino mandarín", "中文", ["Hani"], "ltr", ["zh-Hans", "zh-Hant", "zh-Hans-CN", "zh-Hant-TW", "zh-Hant-HK", "zh-CN", "zh-TW", "zh-HK"]),
  makeEntry("es", "Español", "Español", ["Latn"], "ltr", ["es-ES", "es-MX", "es-AR", "es-419"]),
  makeEntry("fr", "Francés", "Français", ["Latn"], "ltr", ["fr-FR", "fr-CA", "fr-BE"]),
  makeEntry("de", "Alemán", "Deutsch", ["Latn"], "ltr", ["de-DE", "de-AT", "de-CH"]),
  makeEntry("ru", "Ruso", "Русский", ["Cyrl"], "ltr", ["ru-RU", "ru-UA"]),
  makeEntry("ja", "Japonés", "日本語", ["Hani", "Hira", "Kana"], "ltr", ["ja-JP"]),
  makeEntry("pt", "Portugués", "Português", ["Latn"], "ltr", ["pt-BR", "pt-PT"]),
  makeEntry("it", "Italiano", "Italiano", ["Latn"], "ltr", ["it-IT", "it-CH"]),
  makeEntry("ar", "Árabe", "العربية", ["Arab"], "rtl", ["ar-EG", "ar-SA", "ar-MA", "ar-AE"]),
  makeEntry("ko", "Coreano", "한국어", ["Hang", "Hani"], "ltr", ["ko-KR", "ko-KP"]),
  makeEntry("nl", "Neerlandés", "Nederlands", ["Latn"], "ltr", ["nl-NL", "nl-BE"]),
  makeEntry("hi", "Hindi", "हिन्दी", ["Deva"], "ltr", ["hi-IN"]),
  makeEntry("bn", "Bengalí", "বাংলা", ["Beng"], "ltr", ["bn-BD", "bn-IN"]),
  makeEntry("ur", "Urdu", "اردو", ["Arab"], "rtl", ["ur-PK", "ur-IN"]),
  makeEntry("tr", "Turco", "Türkçe", ["Latn"], "ltr", ["tr-TR"]),
  makeEntry("pl", "Polaco", "Polski", ["Latn"], "ltr", ["pl-PL"]),
  makeEntry("sv", "Sueco", "Svenska", ["Latn"], "ltr", ["sv-SE", "sv-FI"]),
  makeEntry("fa", "Persa (farsi)", "فارسی", ["Arab"], "rtl", ["fa-IR", "fa-AF"]),
  makeEntry("id", "Indonesio", "Bahasa Indonesia", ["Latn"], "ltr", ["id-ID"]),
  makeEntry("vi", "Vietnamita", "Tiếng Việt", ["Latn"], "ltr", ["vi-VN"]),
  makeEntry("el", "Griego", "Ελληνικά", ["Grek"], "ltr", ["el-GR", "el-CY"]),
  makeEntry("he", "Hebreo", "עברית", ["Hebr"], "rtl", ["he-IL"]),
  makeEntry("uk", "Ucraniano", "Українська", ["Cyrl"], "ltr", ["uk-UA"]),
  makeEntry("ro", "Rumano", "Română", ["Latn"], "ltr", ["ro-RO", "ro-MD"]),
  makeEntry("cs", "Checo", "Čeština", ["Latn"], "ltr", ["cs-CZ"]),
  makeEntry("th", "Tailandés", "ไทย", ["Thai"], "ltr", ["th-TH"]),
  makeEntry("da", "Danés", "Dansk", ["Latn"], "ltr", ["da-DK"]),
  makeEntry("no", "Noruego (Bokmål y Nynorsk)", "Norsk", ["Latn"], "ltr", ["no-NO", "nb", "nb-NO", "nn", "nn-NO"]),
  makeEntry("ta", "Tamil", "தமிழ்", ["Taml"], "ltr", ["ta-IN", "ta-LK", "ta-SG"])
]);

const CATALOG_BY_BASE = new Map<string, LanguageCatalogEntry>(
  LANGUAGE_CATALOG.map((entry) => [entry.tag, entry])
);
const CATALOG_BY_TAG = new Map<string, { readonly entry: LanguageCatalogEntry; readonly canonicalTag: string }>();
for (const entry of LANGUAGE_CATALOG) {
  CATALOG_BY_TAG.set(entry.tag.toLowerCase(), { entry, canonicalTag: entry.tag });
  for (const variant of entry.variants) {
    CATALOG_BY_TAG.set(variant.toLowerCase(), { entry, canonicalTag: variant });
  }
}

const GRANDFATHERED_LANGUAGE_TAGS=new Map<string,string>([
"en-GB-oed","i-ami","i-bnn","i-default","i-enochian","i-hak","i-klingon","i-lux","i-mingo","i-navajo","i-pwn","i-tao","i-tay","i-tsu","sgn-BE-FR","sgn-BE-NL","sgn-CH-DE","art-lojban","cel-gaulish","no-bok","no-nyn","zh-guoyu","zh-hakka","zh-min","zh-min-nan","zh-xiang"
].map(tag=>[tag.toLowerCase(),tag]));
function parseRejected(code:Extract<LanguageTagParseResult,{readonly status:"rejected"}>["error"]["code"],message:string):LanguageTagParseResult {
 return {status:"rejected",error:{code,message}};
}
function isAsciiAlphanumeric(value:string):boolean{return /^[A-Za-z0-9]+$/.test(value);}
function isRegionSubtag(value:string):boolean{return /^[A-Za-z]{2}$/.test(value)||/^[0-9]{3}$/.test(value);}
function titleCaseAscii(value:string):string{return value.slice(0,1).toUpperCase()+value.slice(1).toLowerCase();}
function freezeExtensions(values:readonly LanguageTagExtension[]):readonly LanguageTagExtension[] {
 return Object.freeze(values.map(item=>Object.freeze({singleton:item.singleton,subtags:Object.freeze([...item.subtags])})));
}

/** Parses the BCP 47 grammar structure from RFC 5646, without asserting IANA registry validity. */
export function parseLanguageTag(input:unknown):LanguageTagParseResult {
 if(typeof input!=="string")return parseRejected("invalid-language-tag-type","La etiqueta de idioma debe ser una cadena.");
 if(input.length===0||input.trim()!==input)return parseRejected("invalid-language-tag","La etiqueta está vacía o contiene espacios externos.");
 if(input.length>MAX_LANGUAGE_TAG_UNITS)return parseRejected("language-tag-too-long","La etiqueta excede el límite de longitud.");
 const grandfathered=GRANDFATHERED_LANGUAGE_TAGS.get(input.toLowerCase());
 if(grandfathered)return {status:"parsed",parsed:Object.freeze({kind:"grandfathered",canonicalTag:grandfathered,grandfatheredTag:grandfathered})};
 const parts=input.split("-");
 if(parts.some(part=>part.length===0||part.length>8||!isAsciiAlphanumeric(part)))return parseRejected("invalid-language-tag-syntax","Subtag vacío, no ASCII alfanumérico o mayor de ocho caracteres.");
 const first=parts[0]!;
 if(first.toLowerCase()==="x"){
  if(parts.length<2)return parseRejected("invalid-language-tag-syntax","La etiqueta privada x requiere al menos un subtag.");
  const privateUse=parts.slice(1).map(part=>part.toLowerCase());
  return {status:"parsed",parsed:Object.freeze({kind:"private-use-only",canonicalTag:"x-"+privateUse.join("-"),privateUse:Object.freeze(privateUse)})};
 }
 if(!/^[A-Za-z]{2,3}$/.test(first)&&!(/^[A-Za-z]{4}$/.test(first))&&!(/^[A-Za-z]{5,8}$/.test(first)))return parseRejected("invalid-language-tag-syntax","El subtag primario no cumple la gramática BCP 47 de language.");
 const primaryLanguage=first.toLowerCase();
 let cursor=1;
 const extlangs:string[]=[];
 if(/^[A-Za-z]{2,3}$/.test(first)){
  while(cursor<parts.length&&extlangs.length<3&&/^[A-Za-z]{3}$/.test(parts[cursor]!)){extlangs.push(parts[cursor]!.toLowerCase());cursor++;}
 }
 let script:string|undefined;
 if(cursor<parts.length&&/^[A-Za-z]{4}$/.test(parts[cursor]!)){script=titleCaseAscii(parts[cursor]!);cursor++;}
 let region:string|undefined;
 if(cursor<parts.length&&isRegionSubtag(parts[cursor]!)){region=/^[A-Za-z]{2}$/.test(parts[cursor]!)?parts[cursor]!.toUpperCase():parts[cursor]!;cursor++;}
 const variants:string[]=[];
 const seenVariants=new Set<string>();
 const variantPattern=/^(?:[A-Za-z0-9]{5,8}|[0-9][A-Za-z0-9]{3})$/;
 while(cursor<parts.length&&variantPattern.test(parts[cursor]!)){
  const variant=parts[cursor]!.toLowerCase();
  if(seenVariants.has(variant))return parseRejected("duplicate-variant-subtag","La etiqueta repite un subtag variant.");
  seenVariants.add(variant);variants.push(variant);cursor++;
 }
 const extensions:LanguageTagExtension[]=[];
 const seenSingletons=new Set<string>();
 while(cursor<parts.length&&/^[A-Za-z0-9]$/.test(parts[cursor]!)&&parts[cursor]!.toLowerCase()!=="x"){
  const singleton=parts[cursor]!.toLowerCase();
  if(seenSingletons.has(singleton))return parseRejected("duplicate-extension-singleton","La etiqueta repite un singleton de extensión.");
  seenSingletons.add(singleton);cursor++;
  const subtags:string[]=[];
  while(cursor<parts.length&&/^[A-Za-z0-9]{2,8}$/.test(parts[cursor]!)){subtags.push(parts[cursor]!.toLowerCase());cursor++;}
  if(subtags.length===0)return parseRejected("invalid-language-tag-syntax","Cada singleton de extensión requiere uno o más subtags de dos a ocho caracteres.");
  extensions.push(Object.freeze({singleton,subtags:Object.freeze(subtags)}));
 }
 let privateUse:string[]=[];
 if(cursor<parts.length&&parts[cursor]!.toLowerCase()==="x"){
  cursor++;
  if(cursor>=parts.length)return parseRejected("invalid-language-tag-syntax","La secuencia privada x requiere al menos un subtag.");
  privateUse=parts.slice(cursor).map(part=>part.toLowerCase());cursor=parts.length;
 }
 if(cursor!==parts.length)return parseRejected("invalid-language-tag-syntax","El orden o la longitud de los subtags no corresponde a la gramática BCP 47.");
 const canonicalParts=[primaryLanguage,...extlangs,...(script?[script]:[]),...(region?[region]:[]),...variants];
 for(const extension of extensions)canonicalParts.push(extension.singleton,...extension.subtags);
 if(privateUse.length>0)canonicalParts.push("x",...privateUse);
 const parsed:ParsedLanguageTag=Object.freeze({kind:"language",canonicalTag:canonicalParts.join("-"),primaryLanguage,extlangs:Object.freeze(extlangs),...(script?{script}:{}),...(region?{region}:{}),variants:Object.freeze(variants),extensions:freezeExtensions(extensions),privateUse:Object.freeze(privateUse)});
 return {status:"parsed",parsed};
}

/** Resolves only complete tags explicitly registered by the project; never falls back silently. */
export function resolveLanguageTag(input:unknown):LanguageTagResolution {
 if(typeof input!=="string")return {status:"rejected",error:{code:"invalid-language-tag-type",message:"La etiqueta debe ser una cadena."}};
 if(input.length===0||input.trim()!==input)return {status:"rejected",error:{code:"invalid-language-tag",message:"La etiqueta está vacía o contiene espacios externos."}};
 if(input.length>MAX_LANGUAGE_TAG_UNITS)return {status:"rejected",error:{code:"language-tag-too-long",message:"La etiqueta excede el límite de longitud."}};
 const lowered=input.toLowerCase();
 if(lowered==="und")return {status:"undetermined",requestedTag:"und",canonicalTag:"und",explanation:"language-not-yet-determined"};
 if(lowered==="mul")return {status:"multiple-languages",requestedTag:"mul",canonicalTag:"mul",explanation:"multiple-languages-present"};
 const parsedResult=parseLanguageTag(input);
 if(parsedResult.status==="rejected"){
  if(parsedResult.error.code==="invalid-language-tag-type"||parsedResult.error.code==="invalid-language-tag"||parsedResult.error.code==="language-tag-too-long")return {status:"rejected",error:{code:parsedResult.error.code,message:parsedResult.error.message}};
  return {status:"unsupported-tag-shape",requestedTag:input,error:{code:"unsupported-tag-shape",message:parsedResult.error.message}};
 }
 const parsedTag=parsedResult.parsed;
 if(parsedTag.kind==="private-use-only")return {status:"private-use-only",requestedTag:input,canonicalTag:parsedTag.canonicalTag,parsedTag,explanation:"private-use-tag-does-not-identify-a-catalogued-language"};
 if(parsedTag.kind==="grandfathered")return {status:"unsupported-grandfathered-tag",requestedTag:input,canonicalTag:parsedTag.canonicalTag,parsedTag,explanation:"grandfathered-tag-requires-an-explicit-project-mapping"};
 const exact=CATALOG_BY_TAG.get(lowered);
 if(exact)return {status:"catalogued",requestedTag:input,canonicalTag:exact.canonicalTag,baseLanguage:exact.entry.tag,isVariant:exact.canonicalTag!==exact.entry.tag,profile:exact.entry};
 const entry=CATALOG_BY_BASE.get(parsedTag.primaryLanguage);
 if(!entry)return {status:"unsupported-language",requestedTag:input,baseLanguage:parsedTag.primaryLanguage,error:{code:"unsupported-language",message:"El idioma base no forma parte del catálogo de 30 idiomas del proyecto."}};
 return {status:"unsupported-variant",requestedTag:input,baseLanguage:entry.tag,acceptedTags:Object.freeze([entry.tag,...entry.variants]),parsedTag,error:{code:"unsupported-variant",message:"La etiqueta cumple la gramática BCP 47, pero no está en la allowlist del proyecto. No se aplica fallback; no se afirma validez IANA de cada subtag."}};
}

/** Returns the immutable 30-language catalogue; this does not imply operation coverage. */
export function listLanguageCatalog(): readonly LanguageCatalogEntry[] {
  return LANGUAGE_CATALOG;
}
