export const LANGUAGE_PUNCTUATION_JSONL_SCHEMA_VERSION="1.0.0" as const;
export const MIN_PUNCTUATION_SAMPLES_PER_VARIANT=6;
export const MAX_PUNCTUATION_JSONL_ENTRIES=100_000;
export const MAX_PUNCTUATION_JSONL_TEXT_UNITS=16*1024*1024;
export const PUNCTUATION_SAMPLE_TYPES=["statement","question","quotation","dialogue","number-date","ellipsis"] as const;
export type PunctuationSampleType=typeof PUNCTUATION_SAMPLE_TYPES[number];
export type PunctuationDirection="ltr"|"rtl";
export interface LanguagePunctuationJsonlSample{
 readonly schemaVersion:"1.0.0";readonly sampleId:string;readonly languageTag:string;readonly variantTag:string;
 readonly observedScripts:readonly string[];readonly direction:PunctuationDirection;readonly sampleType:PunctuationSampleType;
 readonly text:string;readonly noteEs:string;readonly codePointCount:number;readonly codePoints:readonly string[];
 readonly authorship:string;readonly sourcePolicy:"no-third-party-dataset-used";
 readonly reviewStatus:"pending-native-speaker-review"|"approved-native-speaker-review";
 readonly rightsReviewStatus:"pending-formal-human-confirmation"|"approved-formal-human-confirmation";
 readonly reviewerReferences?:readonly string[];readonly reviewEvidenceReference?:string;readonly reviewedAt?:string;
 readonly rightsReviewerReferences?:readonly string[];readonly rightsEvidenceReference?:string;readonly rightsReviewedAt?:string;
}
export interface LanguagePunctuationJsonlInput{readonly text:string;readonly baseLanguage:string;readonly targetVariantTags:readonly string[];}
export type LanguagePunctuationJsonlResult=
 |{readonly schemaVersion:"1.0.0";readonly status:"valid";readonly baseLanguage:string;readonly variantTags:readonly string[];readonly sampleCount:number;readonly perVariantCounts:Readonly<Record<string,number>>;readonly reviewStatus:"pending"|"approved";readonly rightsReviewStatus:"pending"|"approved";readonly samples:readonly LanguagePunctuationJsonlSample[]}
 |{readonly schemaVersion:"1.0.0";readonly status:"rejected";readonly error:{readonly code:string;readonly message:string;readonly lineNumber?:number}};
export interface LanguagePunctuationCollectionGroup{readonly resourceId:string;readonly samples:readonly LanguagePunctuationJsonlSample[];}
export type LanguagePunctuationCollectionResult=
 |{readonly status:"valid";readonly sampleCount:number;readonly resourceCount:number}
 |{readonly status:"rejected";readonly error:{readonly code:string;readonly message:string}};
const LANGUAGES=new Set(["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"]);
const FIELDS=new Set(["schemaVersion","sampleId","languageTag","variantTag","observedScripts","direction","sampleType","text","noteEs","codePointCount","codePoints","authorship","sourcePolicy","reviewStatus","rightsReviewStatus","reviewerReferences","reviewEvidenceReference","reviewedAt","rightsReviewerReferences","rightsEvidenceReference","rightsReviewedAt"]);
const AUTHORS=new Set(["assistant-generated-original-sample","project-original-human-authored","project-commissioned-human-authored"]);
const REVIEWS=new Set(["pending-native-speaker-review","approved-native-speaker-review"]);
const RIGHTS=new Set(["pending-formal-human-confirmation","approved-formal-human-confirmation"]);
const SAMPLE_ID=/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u;
const SCRIPT=/^[A-Z][a-z]{3}$/u;
const UTC=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u;
function fail(code:string,message:string,lineNumber?:number):LanguagePunctuationJsonlResult{return {schemaVersion:"1.0.0",status:"rejected",error:{code,message,...(lineNumber===undefined?{}:{lineNumber})}};}
function record(v:unknown):v is Record<string,unknown>{return typeof v==="object"&&v!==null&&!Array.isArray(v);}
function label(v:unknown,max:number):v is string{if(typeof v!=="string"||!v.length||v.length>max||v.trim()!==v)return false;for(let i=0;i<v.length;i++){const c=v.charCodeAt(i);if(c<0x20||c===0x7f)return false;if(c>=0xd800&&c<=0xdbff){const n=v.charCodeAt(i+1);if(!(n>=0xdc00&&n<=0xdfff))return false;i++;}else if(c>=0xdc00&&c<=0xdfff)return false;}return true;}
function timestamp(v:unknown):v is string{if(typeof v!=="string"||!UTC.test(v))return false;const n=Date.parse(v);return Number.isFinite(n)&&new Date(n).toISOString()===v;}
function points(text:string):string[]{return Array.from(text,ch=>"U+"+ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4,"0"));}
function reviewerEvidence(values:unknown,evidence:unknown,date:unknown):boolean{return Array.isArray(values)&&values.length>=2&&values.every(x=>label(x,128))&&new Set(values).size===values.length&&label(evidence,256)&&timestamp(date);}
export function validateLanguagePunctuationJsonl(input:LanguagePunctuationJsonlInput):LanguagePunctuationJsonlResult{
 if(!record(input)||typeof input.text!=="string"||typeof input.baseLanguage!=="string"||!Array.isArray(input.targetVariantTags))return fail("invalid-input","Se requiere texto, idioma base y variantes.");
 if(!LANGUAGES.has(input.baseLanguage))return fail("unsupported-base-language","Idioma base fuera de la lista oficial.");
 if(!input.text.length||input.text.length>MAX_PUNCTUATION_JSONL_TEXT_UNITS)return fail("text-size-out-of-range","JSONL vacío o supera el límite UTF-16.");
 if(input.text.charCodeAt(0)===0xfeff)return fail("unexpected-bom","No se admite BOM.");
 if(!input.text.endsWith("\n"))return fail("missing-final-newline","JSONL debe terminar con salto de línea.");
 const tags=[...input.targetVariantTags];if(!tags.length||tags.length>64||tags.some(x=>!label(x,128))||new Set(tags).size!==tags.length)return fail("invalid-target-variants","Variantes vacías, duplicadas o inválidas.");
 const lines=input.text.slice(0,-1).split("\n");if(lines.length>MAX_PUNCTUATION_JSONL_ENTRIES)return fail("too-many-samples","Demasiadas muestras.");
 const samples:LanguagePunctuationJsonlSample[]=[];const ids=new Set<string>();const kinds=new Set<string>();const counts=new Map<string,number>(tags.map(x=>[x,0]));let allReviewed=true,allRights=true;
 for(let i=0;i<lines.length;i++){
  const line=lines[i]??"";if(!line.trim())return fail("blank-jsonl-line","No se permiten líneas vacías.",i+1);
  let parsed:unknown;try{parsed=JSON.parse(line);}catch{return fail("invalid-json-line","JSON inválido.",i+1);}
  if(!record(parsed))return fail("invalid-sample-object","Cada línea debe ser un objeto JSON.",i+1);
  if(Object.keys(parsed).some(k=>!FIELDS.has(k)))return fail("unexpected-sample-field","Campo no permitido.",i+1);
  if(parsed.schemaVersion!=="1.0.0"||!label(parsed.sampleId,128)||!SAMPLE_ID.test(parsed.sampleId)||ids.has(parsed.sampleId))return fail("invalid-or-duplicate-sample-id","sampleId inválido o duplicado.",i+1);
  if(parsed.languageTag!==input.baseLanguage||typeof parsed.variantTag!=="string"||!tags.includes(parsed.variantTag))return fail("language-or-variant-mismatch","Idioma base o variante fuera del lote.",i+1);
  if(!Array.isArray(parsed.observedScripts)||parsed.observedScripts.length===0||!parsed.observedScripts.every(x=>typeof x==="string"&&SCRIPT.test(x))||new Set(parsed.observedScripts).size!==parsed.observedScripts.length)return fail("invalid-observed-scripts","observedScripts debe contener códigos ISO 15924 únicos.",i+1);
  if(parsed.direction!=="ltr"&&parsed.direction!=="rtl")return fail("invalid-direction","direction debe ser ltr o rtl.",i+1);
  if(typeof parsed.sampleType!=="string"||!PUNCTUATION_SAMPLE_TYPES.includes(parsed.sampleType as PunctuationSampleType))return fail("invalid-sample-type","sampleType no reconocido.",i+1);
  const kind=parsed.variantTag+"\u0000"+parsed.sampleType;if(kinds.has(kind))return fail("duplicate-sample-type-in-variant","sampleType duplicado para la misma variante.",i+1);
  if(!label(parsed.text,4096)||!label(parsed.noteEs,4096))return fail("invalid-sample-text","text y noteEs deben ser no vacíos y no contener controles.");
  const derived=points(parsed.text);const supplied=parsed.codePoints;
  if(!Array.isArray(supplied)||!supplied.every(x=>typeof x==="string"&&/^U\+[0-9A-F]{4,6}$/u.test(x)))return fail("invalid-code-point-list","codePoints inválido.",i+1);
  if(parsed.codePointCount!==derived.length||supplied.length!==derived.length||derived.some((x,index)=>supplied[index]!==x))return fail("code-point-mismatch","codePoints y codePointCount no coinciden con el texto.",i+1);
  if(typeof parsed.authorship!=="string"||!AUTHORS.has(parsed.authorship)||parsed.sourcePolicy!=="no-third-party-dataset-used")return fail("unapproved-data-origin","La muestra debe declarar autoría propia y excluir datasets de terceros.",i+1);
  if(typeof parsed.reviewStatus!=="string"||!REVIEWS.has(parsed.reviewStatus))return fail("invalid-review-status","reviewStatus inválido.",i+1);
  if(parsed.reviewStatus==="approved-native-speaker-review"){if(!reviewerEvidence(parsed.reviewerReferences,parsed.reviewEvidenceReference,parsed.reviewedAt))return fail("review-evidence-incomplete","Aprobación lingüística requiere dos revisores, evidencia y fecha UTC.",i+1);}
  else if(parsed.reviewerReferences!==undefined||parsed.reviewEvidenceReference!==undefined||parsed.reviewedAt!==undefined)return fail("pending-sample-has-review-evidence","Muestra pendiente con evidencia de aprobación parcial.",i+1);
  if(typeof parsed.rightsReviewStatus!=="string"||!RIGHTS.has(parsed.rightsReviewStatus))return fail("invalid-rights-review-status","rightsReviewStatus inválido.",i+1);
  if(parsed.rightsReviewStatus==="approved-formal-human-confirmation"){if(!reviewerEvidence(parsed.rightsReviewerReferences,parsed.rightsEvidenceReference,parsed.rightsReviewedAt))return fail("rights-evidence-incomplete","Aprobación de derechos requiere dos referencias, evidencia y fecha UTC.",i+1);}
  else if(parsed.rightsReviewerReferences!==undefined||parsed.rightsEvidenceReference!==undefined||parsed.rightsReviewedAt!==undefined)return fail("pending-sample-has-rights-evidence","Muestra con derechos pendientes y evidencia parcial.");
  ids.add(parsed.sampleId);kinds.add(kind);counts.set(parsed.variantTag,(counts.get(parsed.variantTag)??0)+1);
  samples.push(Object.freeze({schemaVersion:"1.0.0",sampleId:parsed.sampleId,languageTag:input.baseLanguage,variantTag:parsed.variantTag,observedScripts:Object.freeze([...(parsed.observedScripts as string[])]),direction:parsed.direction as PunctuationDirection,sampleType:parsed.sampleType as PunctuationSampleType,text:parsed.text,noteEs:parsed.noteEs,codePointCount:derived.length,codePoints:Object.freeze(derived),authorship:parsed.authorship,sourcePolicy:"no-third-party-dataset-used",reviewStatus:parsed.reviewStatus as LanguagePunctuationJsonlSample["reviewStatus"],rightsReviewStatus:parsed.rightsReviewStatus as LanguagePunctuationJsonlSample["rightsReviewStatus"],...(parsed.reviewerReferences===undefined?{}:{reviewerReferences:Object.freeze([...(parsed.reviewerReferences as string[])])}),...(parsed.reviewEvidenceReference===undefined?{}:{reviewEvidenceReference:parsed.reviewEvidenceReference as string}),...(parsed.reviewedAt===undefined?{}:{reviewedAt:parsed.reviewedAt as string}),...(parsed.rightsReviewerReferences===undefined?{}:{rightsReviewerReferences:Object.freeze([...(parsed.rightsReviewerReferences as string[])])}),...(parsed.rightsEvidenceReference===undefined?{}:{rightsEvidenceReference:parsed.rightsEvidenceReference as string}),...(parsed.rightsReviewedAt===undefined?{}:{rightsReviewedAt:parsed.rightsReviewedAt as string})}));
  if(parsed.reviewStatus!=="approved-native-speaker-review")allReviewed=false;
  if(parsed.rightsReviewStatus!=="approved-formal-human-confirmation")allRights=false;
 }
 for(const tag of tags){const n=counts.get(tag)??0;if(n<MIN_PUNCTUATION_SAMPLES_PER_VARIANT)return fail("variant-sample-count-below-minimum",tag+" tiene menos de seis muestras.");for(const type of PUNCTUATION_SAMPLE_TYPES)if(!kinds.has(tag+"\u0000"+type))return fail("missing-sample-type",tag+" carece del tipo "+type+".");}
 return Object.freeze({schemaVersion:"1.0.0",status:"valid",baseLanguage:input.baseLanguage,variantTags:Object.freeze(tags),sampleCount:samples.length,perVariantCounts:Object.freeze(Object.fromEntries(counts)),reviewStatus:allReviewed?"approved":"pending",rightsReviewStatus:allRights?"approved":"pending",samples:Object.freeze(samples)});
}
export function validateLanguagePunctuationCollection(groups:readonly LanguagePunctuationCollectionGroup[]):LanguagePunctuationCollectionResult{
 const resources=new Set<string>(),ids=new Set<string>(),kinds=new Set<string>();let sampleCount=0;
 for(const group of groups){if(!group.resourceId||resources.has(group.resourceId))return {status:"rejected",error:{code:"duplicate-resource-id",message:"resourceId duplicado."}};resources.add(group.resourceId);
  for(const sample of group.samples){if(ids.has(sample.sampleId))return {status:"rejected",error:{code:"duplicate-sample-id-across-resources",message:"sampleId repetido entre recursos."}};const key=sample.variantTag+"\u0000"+sample.sampleType;if(kinds.has(key))return {status:"rejected",error:{code:"duplicate-sample-type-across-resources",message:"Tipo de muestra repetido entre recursos de la misma variante."}};ids.add(sample.sampleId);kinds.add(key);sampleCount++;}
 }return Object.freeze({status:"valid",sampleCount,resourceCount:groups.length});
}
