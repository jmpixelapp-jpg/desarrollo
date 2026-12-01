export const LANGUAGE_ORTHOGRAPHY_JSONL_SCHEMA_VERSION="1.0.0" as const;
export const MIN_ORTHOGRAPHY_SAMPLES_PER_VARIANT=6;
export const MAX_ORTHOGRAPHY_JSONL_ENTRIES=100_000;
export const MAX_ORTHOGRAPHY_JSONL_TEXT_UNITS=16*1024*1024;
export const ORTHOGRAPHY_SAMPLE_TYPES=["base-script","distinctive-letter-sequence","combining-or-composition-sample","punctuation-sample","digit-sample","mixed-script-sample"] as const;
export type OrthographySampleType=typeof ORTHOGRAPHY_SAMPLE_TYPES[number];
const LANGUAGES=new Set(["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"]);
const FIELDS=new Set(["schemaVersion","sampleId","languageTag","variantTag","sampleType","text","codePoints","codePointCount","noteEs","authorship","sourcePolicy","reviewStatus","reviewerReferences","reviewEvidenceReference","reviewedAt"]);
const AUTHORS=new Set(["assistant-generated-original-sample","assistant-generated-original-draft","project-original-ai-assisted-draft","project-original-human-authored","project-commissioned-human-authored"]);
const REVIEWS=new Set(["pending-native-speaker-review","approved-native-speaker-review"]);
const ID=/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u;
const UTC=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u;
export interface LanguageOrthographyJsonlSample{readonly schemaVersion:"1.0.0";readonly sampleId:string;readonly languageTag:string;readonly variantTag:string;readonly sampleType:OrthographySampleType;readonly text:string;readonly codePoints:readonly string[];readonly codePointCount:number;readonly noteEs:string;readonly authorship:string;readonly sourcePolicy:"no-third-party-dataset-used";readonly reviewStatus:"pending-native-speaker-review"|"approved-native-speaker-review";readonly reviewerReferences?:readonly string[];readonly reviewEvidenceReference?:string;readonly reviewedAt?:string;}
export interface LanguageOrthographyJsonlInput{readonly text:string;readonly baseLanguage:string;readonly targetVariantTags:readonly string[];}
export type LanguageOrthographyJsonlResult=
 |{readonly schemaVersion:"1.0.0";readonly status:"valid";readonly baseLanguage:string;readonly variantTags:readonly string[];readonly sampleCount:number;readonly perVariantCounts:Readonly<Record<string,number>>;readonly reviewStatus:"pending"|"approved";readonly samples:readonly LanguageOrthographyJsonlSample[]}
 |{readonly schemaVersion:"1.0.0";readonly status:"rejected";readonly error:{readonly code:string;readonly message:string;readonly lineNumber?:number}};
export interface LanguageOrthographyCollectionGroup{readonly resourceId:string;readonly samples:readonly LanguageOrthographyJsonlSample[];}
export type LanguageOrthographyCollectionResult=
 |{readonly status:"valid";readonly sampleCount:number;readonly resourceCount:number}
 |{readonly status:"rejected";readonly error:{readonly code:string;readonly message:string}};
function fail(code:string,message:string,lineNumber?:number):LanguageOrthographyJsonlResult{return {schemaVersion:"1.0.0",status:"rejected",error:{code,message,...(lineNumber===undefined?{}:{lineNumber})}};}
function record(v:unknown):v is Record<string,unknown>{return typeof v==="object"&&v!==null&&!Array.isArray(v);}
function label(v:unknown,max:number):v is string{if(typeof v!=="string"||!v.length||v.length>max||v.trim()!==v)return false;for(let i=0;i<v.length;i++){const c=v.charCodeAt(i);if(c<0x20||c===0x7f)return false;if(c>=0xd800&&c<=0xdbff){const n=v.charCodeAt(i+1);if(!(n>=0xdc00&&n<=0xdfff))return false;i++;}else if(c>=0xdc00&&c<=0xdfff)return false;}return true;}
function timestamp(v:unknown):v is string{if(typeof v!=="string"||!UTC.test(v))return false;const n=Date.parse(v);return Number.isFinite(n)&&new Date(n).toISOString()===v;}
function codePointsFor(text:string):string[]{const result:string[]=[];for(const char of text){const point=char.codePointAt(0);if(point===undefined)return [];result.push("U+"+point.toString(16).toUpperCase().padStart(4,"0"));}return result;}
export function validateLanguageOrthographyJsonl(input:LanguageOrthographyJsonlInput):LanguageOrthographyJsonlResult{
 if(!record(input)||typeof input.text!=="string"||typeof input.baseLanguage!=="string"||!Array.isArray(input.targetVariantTags))return fail("invalid-input","Se requiere texto, idioma base y variantes.");
 if(!LANGUAGES.has(input.baseLanguage))return fail("unsupported-base-language","Idioma base fuera de la lista oficial.");
 if(!input.text.length||input.text.length>MAX_ORTHOGRAPHY_JSONL_TEXT_UNITS)return fail("text-size-out-of-range","JSONL vacío o supera el límite UTF-16.");
 if(input.text.charCodeAt(0)===0xfeff)return fail("unexpected-bom","No se admite BOM.");
 if(!input.text.endsWith("\n"))return fail("missing-final-newline","JSONL debe terminar con salto de línea.");
 const tags=[...input.targetVariantTags];if(!tags.length||tags.length>64||tags.some(x=>!label(x,128))||new Set(tags).size!==tags.length)return fail("invalid-target-variants","Variantes vacías, duplicadas o inválidas.");
 const lines=input.text.slice(0,-1).split("\n");if(lines.length>MAX_ORTHOGRAPHY_JSONL_ENTRIES)return fail("too-many-samples","Demasiadas muestras.");
 const samples:LanguageOrthographyJsonlSample[]=[];const ids=new Set<string>();const kinds=new Set<string>();const counts=new Map<string,number>(tags.map(x=>[x,0]));let allApproved=true;
 for(let i=0;i<lines.length;i++){
  const line=lines[i]??"";if(!line.trim())return fail("blank-jsonl-line","No se permiten líneas vacías.",i+1);let parsed:unknown;try{parsed=JSON.parse(line);}catch{return fail("invalid-json-line","JSON inválido.",i+1);}
  if(!record(parsed))return fail("invalid-sample-object","Cada línea debe ser un objeto JSON.",i+1);
  if(Object.keys(parsed).some(k=>!FIELDS.has(k)))return fail("unexpected-sample-field","Campo no permitido.",i+1);
  if(parsed.schemaVersion!=="1.0.0"||!label(parsed.sampleId,128)||!ID.test(parsed.sampleId))return fail("invalid-sample-identity","schemaVersion o sampleId inválido.",i+1);
  if(ids.has(parsed.sampleId))return fail("duplicate-sample-id","sampleId duplicado.",i+1);
  if(parsed.languageTag!==input.baseLanguage||typeof parsed.variantTag!=="string"||!tags.includes(parsed.variantTag))return fail("language-or-variant-mismatch","Idioma o variante no coincide con el lote.",i+1);
  if(typeof parsed.sampleType!=="string"||!ORTHOGRAPHY_SAMPLE_TYPES.includes(parsed.sampleType as OrthographySampleType))return fail("invalid-sample-type","sampleType no reconocido.",i+1);
  const kind=parsed.variantTag+"\u0000"+parsed.sampleType;if(kinds.has(kind))return fail("duplicate-sample-type-in-variant","sampleType duplicado para la misma variante.",i+1);
  if(!label(parsed.text,4096)||!label(parsed.noteEs,4096))return fail("invalid-sample-text","text o noteEs vacío, demasiado largo o con controles.",i+1);
  const providedCodePoints=parsed.codePoints;
  if(!Array.isArray(providedCodePoints)||!providedCodePoints.every(x=>typeof x==="string"&&/^U\+[0-9A-F]{4,6}$/u.test(x)))return fail("invalid-code-point-list","codePoints debe ser una lista de escalares Unicode U+ en mayúsculas.",i+1);
  const calculated=codePointsFor(parsed.text);
  if(parsed.codePointCount!==calculated.length||providedCodePoints.length!==calculated.length||calculated.some((x,index)=>providedCodePoints[index]!==x))return fail("code-point-mismatch","codePoints y codePointCount deben corresponder exactamente al texto.",i+1);
  if(typeof parsed.authorship!=="string"||!AUTHORS.has(parsed.authorship)||parsed.sourcePolicy!=="no-third-party-dataset-used")return fail("unapproved-data-origin","Origen no propio o política de terceros.",i+1);
  if(typeof parsed.reviewStatus!=="string"||!REVIEWS.has(parsed.reviewStatus))return fail("invalid-review-status","Estado de revisión inválido.",i+1);
  if(parsed.reviewStatus==="approved-native-speaker-review"){const reviewers=parsed.reviewerReferences;if(!Array.isArray(reviewers)||!reviewers.every(x=>label(x,128))||reviewers.length<2||new Set(reviewers).size!==reviewers.length||!label(parsed.reviewEvidenceReference,256)||!timestamp(parsed.reviewedAt))return fail("review-evidence-incomplete","Aprobación requiere dos revisores, evidencia y fecha UTC.",i+1);}
  else if(parsed.reviewerReferences!==undefined||parsed.reviewEvidenceReference!==undefined||parsed.reviewedAt!==undefined)return fail("pending-sample-has-approval-evidence","Muestra pendiente con evidencia parcial de aprobación.",i+1);
  ids.add(parsed.sampleId);kinds.add(kind);counts.set(parsed.variantTag,(counts.get(parsed.variantTag)??0)+1);
  samples.push(Object.freeze({schemaVersion:"1.0.0",sampleId:parsed.sampleId,languageTag:input.baseLanguage,variantTag:parsed.variantTag,sampleType:parsed.sampleType as OrthographySampleType,text:parsed.text,codePoints:Object.freeze([...calculated]),codePointCount:calculated.length,noteEs:parsed.noteEs,authorship:parsed.authorship,sourcePolicy:"no-third-party-dataset-used",reviewStatus:parsed.reviewStatus as LanguageOrthographyJsonlSample["reviewStatus"],...(parsed.reviewerReferences===undefined?{}:{reviewerReferences:Object.freeze([...(parsed.reviewerReferences as string[])])}),...(parsed.reviewEvidenceReference===undefined?{}:{reviewEvidenceReference:parsed.reviewEvidenceReference as string}),...(parsed.reviewedAt===undefined?{}:{reviewedAt:parsed.reviewedAt as string})}));
  if(parsed.reviewStatus!=="approved-native-speaker-review")allApproved=false;
 }
 for(const tag of tags){const count=counts.get(tag)??0;if(count<MIN_ORTHOGRAPHY_SAMPLES_PER_VARIANT)return fail("variant-sample-count-below-minimum",tag+" tiene menos de seis muestras.");for(const kind of ORTHOGRAPHY_SAMPLE_TYPES)if(!kinds.has(tag+"\u0000"+kind))return fail("missing-sample-type",tag+" carece del tipo "+kind+".");}
 return Object.freeze({schemaVersion:"1.0.0",status:"valid",baseLanguage:input.baseLanguage,variantTags:Object.freeze(tags),sampleCount:samples.length,perVariantCounts:Object.freeze(Object.fromEntries(counts)),reviewStatus:allApproved?"approved":"pending",samples:Object.freeze(samples)});
}
export function validateLanguageOrthographyCollection(groups:readonly LanguageOrthographyCollectionGroup[]):LanguageOrthographyCollectionResult{
 const resources=new Set<string>(),ids=new Set<string>(),kinds=new Set<string>();let sampleCount=0;
 for(const group of groups){if(!group.resourceId||resources.has(group.resourceId))return {status:"rejected",error:{code:"duplicate-resource-id",message:"resourceId duplicado."}};resources.add(group.resourceId);
  for(const sample of group.samples){if(ids.has(sample.sampleId))return {status:"rejected",error:{code:"duplicate-sample-id-across-resources",message:"sampleId repetido entre recursos."}};const key=sample.variantTag+"\u0000"+sample.sampleType;if(kinds.has(key))return {status:"rejected",error:{code:"duplicate-sample-type-across-resources",message:"sampleType repetido entre recursos de la misma variante."}};ids.add(sample.sampleId);kinds.add(key);sampleCount++;}
 }return Object.freeze({status:"valid",sampleCount,resourceCount:groups.length});
}
