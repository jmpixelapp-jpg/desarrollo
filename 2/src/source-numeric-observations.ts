import type { NarrativeLanguageCode, NarrativeSourceSnapshot } from "./source-surface-observations.js";

export type SourceDigitSystem = "ascii" | "arabic-indic" | "extended-arabic-indic" |
  "devanagari" | "bengali" | "tamil" | "thai" | "fullwidth" | "cjk-ideographic";
export type SourceNumericSystem = SourceDigitSystem;

export interface SourceNumericCandidate {
  readonly start: number;
  readonly end: number;
  readonly surface: string;
  readonly ordinal: number;
  /** Decimal digits only; ideographic number symbols are counted separately. */
  readonly digitCount: number;
  readonly ideographicNumeralCount: number;
  readonly numericSymbolCount: number;
  readonly separatorCount: number;
  /** @deprecated Use numericSystems; retained for wire compatibility. */
  readonly digitSystems: readonly SourceDigitSystem[];
  readonly numericSystems: readonly SourceNumericSystem[];
  readonly mixedDigitSystems: boolean;
}
export interface SourceNumericObservationOptions { readonly maxCandidates?: number; }
export interface SourceNumericObservationResult {
  readonly extractor: "narrative-intelligence/source-numeric-observations";
  readonly version: "0.2.1";
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly declaredLanguage: NarrativeLanguageCode;
  readonly status: "complete" | "partial";
  readonly processedTextUnits: number;
  /** Count of decimal digits only. */
  readonly digitCount: number;
  readonly ideographicNumeralCount: number;
  readonly numericSymbolCount: number;
  readonly candidates: readonly SourceNumericCandidate[];
  /** @deprecated Use countsByNumericSystem; retained for wire compatibility. */
  readonly countsByDigitSystem: Readonly<Record<SourceDigitSystem, number>>;
  readonly countsByNumericSystem: Readonly<Record<SourceNumericSystem, number>>;
  readonly unprocessedRange: { readonly start: number; readonly end: number } | null;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}
interface DigitRange { readonly system: SourceDigitSystem; readonly start: number; readonly end: number; }
type NumericSymbolKind = "decimal-digit" | "ideographic-numeral";
interface NumericSymbol {
  readonly width: number;
  readonly system: SourceDigitSystem;
  readonly kind: NumericSymbolKind;
}

const LANGUAGE_CODES: readonly NarrativeLanguageCode[] = Object.freeze([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar", "ko", "nl",
  "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id", "vi", "el", "he", "uk",
  "ro", "cs", "th", "da", "no", "ta"
]);
/** Explicit decimal blocks used by this original extractor; not all Unicode Nd. */
const DIGIT_RANGES: readonly DigitRange[] = Object.freeze([
  { system: "ascii", start: 0x0030, end: 0x0039 },
  { system: "arabic-indic", start: 0x0660, end: 0x0669 },
  { system: "extended-arabic-indic", start: 0x06f0, end: 0x06f9 },
  { system: "devanagari", start: 0x0966, end: 0x096f },
  { system: "bengali", start: 0x09e6, end: 0x09ef },
  { system: "tamil", start: 0x0be6, end: 0x0bef },
  { system: "thai", start: 0x0e50, end: 0x0e59 },
  { system: "fullwidth", start: 0xff10, end: 0xff19 }
]);
/** Numeral characters used by Chinese, Japanese and Korean Hanja writing; no value conversion. */
const CJK_IDEOGRAPHIC_NUMERALS: ReadonlySet<number> = new Set([
  0x3007, // 〇
  ...Array.from("零一二三四五六七八九十百千万億兆两兩廿卅卌皕壹贰貳叁參三肆伍陸柒捌玖拾佰仟萬亿弐", ch => ch.codePointAt(0)!),
  ...Array.from("壱弐参", ch => ch.codePointAt(0)!)
]);
/** Separators remain inside a candidate only between recognized numeric symbols. */
const NUMERIC_SEPARATORS: ReadonlySet<number> = new Set([
  0x002c, 0x002e, 0x002d, 0x002f, 0x003a, 0x066b, 0x066c, 0x00a0, 0x2009, 0x202f
]);

export const SOURCE_NUMERIC_OBSERVATIONS_VERSION = "0.2.1" as const;
export const DEFAULT_MAX_SOURCE_NUMERIC_CANDIDATES = 100_000;
export const MAX_SOURCE_NUMERIC_CANDIDATES = 250_000;
export const MAX_SOURCE_NUMERIC_TEXT_UNITS = 2_000_000;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch { return false; }
}
function readDataProperty(record: Record<string, unknown>, key: string): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try { descriptor = Object.getOwnPropertyDescriptor(record, key); }
  catch { throw new TypeError("La entrada contiene propiedades inaccesibles."); }
  if (!descriptor || !Object.hasOwn(descriptor, "value")) {
    throw new TypeError("La entrada contiene una propiedad ausente o ejecutable: " + key + ".");
  }
  return descriptor.value;
}
function validateSnapshot(value: unknown): asserts value is NarrativeSourceSnapshot {
  if (!isPlainRecord(value)) throw new TypeError("La instantánea debe ser un objeto plano.");
  const projectId=readDataProperty(value,"projectId"), documentId=readDataProperty(value,"documentId");
  const revision=readDataProperty(value,"revision"), language=readDataProperty(value,"language");
  const text=readDataProperty(value,"text"), sourceFormat=readDataProperty(value,"sourceFormat");
  const title=Object.hasOwn(value,"title")?readDataProperty(value,"title"):undefined;
  if(typeof projectId!=="string"||!projectId.trim()||projectId.length>256||
     typeof documentId!=="string"||!documentId.trim()||documentId.length>256)
    throw new TypeError("projectId o documentId no es válido.");
  if(typeof revision!=="number"||!Number.isSafeInteger(revision)||revision<0)
    throw new TypeError("revision debe ser un entero seguro no negativo.");
  if(typeof language!=="string"||!LANGUAGE_CODES.includes(language as NarrativeLanguageCode))
    throw new TypeError("El idioma declarado no pertenece al catálogo de 30 idiomas.");
  if(typeof text!=="string"||text.length>MAX_SOURCE_NUMERIC_TEXT_UNITS)
    throw new RangeError("El texto debe ser una cadena de hasta 2.000.000 unidades UTF-16.");
  if(typeof sourceFormat!=="string"||!["txt","md","epub","pdf","docx","html","unknown"].includes(sourceFormat))
    throw new TypeError("sourceFormat no es válido.");
  if(title!==undefined&&(typeof title!=="string"||title.length>500))
    throw new TypeError("title no es válido.");
}
function codePointWidth(codePoint:number):number{return codePoint>0xffff?2:1;}
function readNumericSymbolAt(text:string,offset:number,language:NarrativeLanguageCode):NumericSymbol|null{
  if(offset<0||offset>=text.length)return null;
  const codePoint=text.codePointAt(offset);if(codePoint===undefined)return null;
  for(const range of DIGIT_RANGES)if(codePoint>=range.start&&codePoint<=range.end)
    return {width:codePointWidth(codePoint),system:range.system,kind:"decimal-digit"};
  if((language==="zh"||language==="ja"||language==="ko")&&CJK_IDEOGRAPHIC_NUMERALS.has(codePoint))
    return {width:codePointWidth(codePoint),system:"cjk-ideographic",kind:"ideographic-numeral"};
  return null;
}
function emptyNumericCounts():Record<SourceNumericSystem,number>{
  return {ascii:0,"arabic-indic":0,"extended-arabic-indic":0,devanagari:0,bengali:0,tamil:0,thai:0,fullwidth:0,"cjk-ideographic":0};
}

/** Obtiene spans numéricos literales; nunca convierte ni interpreta sus valores. */
export function observeNarrativeNumericSequences(
  snapshotValue:unknown,
  optionsValue:SourceNumericObservationOptions={}
):SourceNumericObservationResult{
  validateSnapshot(snapshotValue);
  if(!isPlainRecord(optionsValue))throw new TypeError("options debe ser un objeto plano.");
  const requestedMax=Object.hasOwn(optionsValue,"maxCandidates")
    ?readDataProperty(optionsValue as Record<string,unknown>,"maxCandidates")
    :DEFAULT_MAX_SOURCE_NUMERIC_CANDIDATES;
  if(typeof requestedMax!=="number"||!Number.isSafeInteger(requestedMax)||
     requestedMax<1||requestedMax>MAX_SOURCE_NUMERIC_CANDIDATES)
    throw new RangeError("maxCandidates debe estar entre 1 y "+MAX_SOURCE_NUMERIC_CANDIDATES+".");
  const snapshot=snapshotValue,candidates:SourceNumericCandidate[]=[],counts=emptyNumericCounts();
  let digitCount=0,ideographicNumeralCount=0,numericSymbolCount=0,offset=0,pendingStart:number|null=null;
  while(offset<snapshot.text.length){
    const firstSymbol=readNumericSymbolAt(snapshot.text,offset,snapshot.language);
    if(!firstSymbol){
      const cp=snapshot.text.codePointAt(offset);if(cp===undefined)break;
      offset+=codePointWidth(cp);continue;
    }
    if(candidates.length>=requestedMax){pendingStart=offset;break;}
    const start=offset;let cursor=offset,candidateDigitCount=0,candidateIdeographicCount=0,separatorCount=0;
    const systems=new Set<SourceNumericSystem>();
    while(cursor<snapshot.text.length){
      const symbol=readNumericSymbolAt(snapshot.text,cursor,snapshot.language);
      if(symbol){
        systems.add(symbol.system);counts[symbol.system]++;numericSymbolCount++;
        if(symbol.kind==="decimal-digit"){digitCount++;candidateDigitCount++;}
        else {ideographicNumeralCount++;candidateIdeographicCount++;}
        cursor+=symbol.width;continue;
      }
      const cp=snapshot.text.codePointAt(cursor);if(cp===undefined)break;
      const width=codePointWidth(cp);
      if(NUMERIC_SEPARATORS.has(cp)&&readNumericSymbolAt(snapshot.text,cursor+width,snapshot.language)){
        separatorCount++;cursor+=width;continue;
      }
      break;
    }
    const numericSystems=Object.freeze([...systems]);
    candidates.push(Object.freeze({
      start,end:cursor,surface:snapshot.text.slice(start,cursor),ordinal:candidates.length+1,
      digitCount:candidateDigitCount,ideographicNumeralCount:candidateIdeographicCount,
      numericSymbolCount:candidateDigitCount+candidateIdeographicCount,separatorCount,
      digitSystems:numericSystems,numericSystems,mixedDigitSystems:numericSystems.length>1
    }));
    offset=cursor;
  }
  const partial=pendingStart!==null;
  const warnings=[
    "Las secuencias son candidatos literales; no se interpretan como fechas, horas, importes, cantidades, edades, medidas ni valores.",
    "Los dígitos decimales cubren ocho bloques explícitos, no toda la categoría Unicode Nd.",
    "Para chino, japonés y coreano (Hanja) se reconocen símbolos numéricos ideográficos como secuencias candidatas; no se convierten a valores ni se desambiguan lexicalmente.",
    "Los separadores solo se conservan cuando quedan entre dos símbolos numéricos reconocidos; no se añaden signos iniciales ni finales."
  ];
  if(candidates.some(item=>item.mixedDigitSystems))
    warnings.push("Se encontró al menos una secuencia con sistemas numéricos mezclados; se preservó sin convertirla.");
  return Object.freeze({
    extractor:"narrative-intelligence/source-numeric-observations",
    version:SOURCE_NUMERIC_OBSERVATIONS_VERSION,projectId:snapshot.projectId,documentId:snapshot.documentId,
    revision:snapshot.revision,declaredLanguage:snapshot.language,status:partial?"partial":"complete",
    processedTextUnits:pendingStart??snapshot.text.length,digitCount,ideographicNumeralCount,numericSymbolCount,
    candidates:Object.freeze(candidates),countsByDigitSystem:Object.freeze({...counts}),
    countsByNumericSystem:Object.freeze({...counts}),
    unprocessedRange:partial?Object.freeze({start:pendingStart!,end:snapshot.text.length}):null,
    warnings:Object.freeze(warnings),
    omissions:Object.freeze(partial?["Se alcanzó maxCandidates; la siguiente secuencia numérica y el resto del texto no se procesaron."]:[])
  });
}
