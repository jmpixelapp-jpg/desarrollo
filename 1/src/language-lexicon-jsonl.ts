export const LANGUAGE_LEXICON_JSONL_SCHEMA_VERSION="1.0.0" as const;
export const MIN_LANGUAGE_LEXICON_ENTRIES_PER_VARIANT=16;
export const MAX_LANGUAGE_LEXICON_JSONL_ENTRIES=250_000;
export const MAX_LANGUAGE_LEXICON_JSONL_TEXT_UNITS=32*1024*1024;
const LANGUAGES=new Set(["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"]);
const FIELDS=new Set(["schemaVersion","entryId","conceptId","languageTag","variantTag","lemma","partOfSpeech","glossEs","definitionEs","semanticScopeEs","authorship","sourcePolicy","reviewStatus","reviewerReferences","reviewEvidenceReference","reviewedAt"]);
const AUTHORS=new Set(["assistant-generated-original-draft","project-original-ai-assisted-draft","project-original-human-authored","project-commissioned-human-authored"]);
const REVIEWS=new Set(["pending-native-speaker-review","approved-native-speaker-review"]);
const ENTRY_ID=/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u;
const CONCEPT_ID=/^[A-Z][A-Z0-9_]{0,63}$/u;
const UTC=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u;
export interface LanguageLexiconJsonlEntry {readonly schemaVersion:"1.0.0";readonly entryId:string;readonly conceptId:string;readonly languageTag:string;readonly variantTag:string;readonly lemma:string;readonly partOfSpeech:string;readonly glossEs:string;readonly definitionEs:string;readonly semanticScopeEs?:string;readonly authorship:string;readonly sourcePolicy:"no-third-party-dataset-used";readonly reviewStatus:"pending-native-speaker-review"|"approved-native-speaker-review";readonly reviewerReferences?:readonly string[];readonly reviewEvidenceReference?:string;readonly reviewedAt?:string;}
export interface LanguageLexiconJsonlInput {readonly text:string;readonly baseLanguage:string;readonly targetVariantTags:readonly string[];}
export type LanguageLexiconJsonlResult =
 | {readonly schemaVersion:"1.0.0";readonly status:"valid";readonly baseLanguage:string;readonly variantTags:readonly string[];readonly entryCount:number;readonly perVariantCounts:Readonly<Record<string,number>>;readonly reviewStatus:"pending"|"approved";readonly entries:readonly LanguageLexiconJsonlEntry[]}
 | {readonly schemaVersion:"1.0.0";readonly status:"rejected";readonly error:{readonly code:string;readonly message:string;readonly lineNumber?:number}};
export interface LanguageLexiconCollectionGroup {readonly resourceId:string;readonly entries:readonly LanguageLexiconJsonlEntry[];}
export type LanguageLexiconCollectionResult =
 | {readonly status:"valid";readonly entryCount:number;readonly resourceCount:number}
 | {readonly status:"rejected";readonly error:{readonly code:string;readonly message:string}};
function fail(code:string,message:string,lineNumber?:number):LanguageLexiconJsonlResult{return {schemaVersion:"1.0.0",status:"rejected",error:{code,message,...(lineNumber===undefined?{}:{lineNumber})}};}
function record(value:unknown):value is Record<string,unknown>{return typeof value==="object"&&value!==null&&!Array.isArray(value);}
function label(value:unknown,max:number):value is string{if(typeof value!=="string"||!value.length||value.length>max||value.trim()!==value)return false;for(let i=0;i<value.length;i++){const c=value.charCodeAt(i);if(c<0x20||c===0x7f)return false;if(c>=0xd800&&c<=0xdbff){const n=value.charCodeAt(i+1);if(!(n>=0xdc00&&n<=0xdfff))return false;i++;}else if(c>=0xdc00&&c<=0xdfff)return false;}return true;}
function timestamp(value:unknown):value is string{if(typeof value!=="string"||!UTC.test(value))return false;const d=Date.parse(value);return Number.isFinite(d)&&new Date(d).toISOString()===value;}
export function validateLanguageLexiconJsonl(input:LanguageLexiconJsonlInput):LanguageLexiconJsonlResult{
 if(!record(input)||typeof input.text!=="string"||typeof input.baseLanguage!=="string"||!Array.isArray(input.targetVariantTags))return fail("invalid-input","Se requiere texto, idioma y variantes.");
 if(!LANGUAGES.has(input.baseLanguage))return fail("unsupported-base-language","Idioma base fuera de la lista oficial.");
 if(!input.text.length||input.text.length>MAX_LANGUAGE_LEXICON_JSONL_TEXT_UNITS)return fail("text-size-out-of-range","JSONL vacío o supera el límite UTF-16.");
 if(input.text.charCodeAt(0)===0xfeff)return fail("unexpected-bom","No se admite BOM.");
 if(!input.text.endsWith("\n"))return fail("missing-final-newline","El JSONL debe terminar con salto de línea.");
 const tags=[...input.targetVariantTags];if(!tags.length||tags.length>64||tags.some(x=>!label(x,128))||new Set(tags).size!==tags.length)return fail("invalid-target-variants","Variantes vacías, duplicadas o inválidas.");
 const lines=input.text.slice(0,-1).split("\n");if(lines.length>MAX_LANGUAGE_LEXICON_JSONL_ENTRIES)return fail("too-many-entries","Demasiadas entradas.");
 const entries:LanguageLexiconJsonlEntry[]=[];const ids=new Set<string>();const concepts=new Set<string>();const counts=new Map<string,number>(tags.map(x=>[x,0]));let allApproved=true;
 for(let i=0;i<lines.length;i++){const line=lines[i]??"";if(!line.trim())return fail("blank-jsonl-line","No se permiten líneas vacías.",i+1);let parsed:unknown;try{parsed=JSON.parse(line);}catch{return fail("invalid-json-line","JSON inválido.",i+1);}if(!record(parsed))return fail("invalid-entry-object","Cada línea debe ser objeto JSON.",i+1);
  if(Object.keys(parsed).some(k=>!FIELDS.has(k)))return fail("unexpected-entry-field","Campo no permitido.",i+1);
  if(parsed.schemaVersion!=="1.0.0"||!label(parsed.entryId,128)||!ENTRY_ID.test(parsed.entryId)||!label(parsed.conceptId,64)||!CONCEPT_ID.test(parsed.conceptId))return fail("invalid-entry-identity","Identidad de entrada inválida.",i+1);
  if(ids.has(parsed.entryId))return fail("duplicate-entry-id","entryId duplicado.",i+1);
  if(parsed.languageTag!==input.baseLanguage||typeof parsed.variantTag!=="string"||!tags.includes(parsed.variantTag))return fail("language-or-variant-mismatch","Idioma o variante no coincide con el lote.",i+1);
  const ck=parsed.variantTag+"\u0000"+parsed.conceptId;if(concepts.has(ck))return fail("duplicate-concept-in-variant","Concepto duplicado en variante.",i+1);
  if(!label(parsed.lemma,256)||!label(parsed.partOfSpeech,64)||!label(parsed.glossEs,512)||!label(parsed.definitionEs,4096)||(parsed.semanticScopeEs!==undefined&&!label(parsed.semanticScopeEs,4096)))return fail("invalid-lexical-content","Contenido léxico incompleto o inválido.",i+1);
  if(typeof parsed.authorship!=="string"||!AUTHORS.has(parsed.authorship)||parsed.sourcePolicy!=="no-third-party-dataset-used")return fail("unapproved-data-origin","Origen no propio o política de terceros.",i+1);
  if(typeof parsed.reviewStatus!=="string"||!REVIEWS.has(parsed.reviewStatus))return fail("invalid-entry-review-status","Estado de revisión inválido.",i+1);
  if(parsed.reviewStatus==="approved-native-speaker-review"){const reviewers=parsed.reviewerReferences;if(!Array.isArray(reviewers)||!reviewers.every(x=>label(x,128))||reviewers.length<2||new Set(reviewers).size!==reviewers.length||!label(parsed.reviewEvidenceReference,256)||!timestamp(parsed.reviewedAt))return fail("entry-review-evidence-incomplete","Aprobación requiere dos revisores, evidencia y fecha UTC.",i+1);}
  else if(parsed.reviewerReferences!==undefined||parsed.reviewEvidenceReference!==undefined||parsed.reviewedAt!==undefined)return fail("pending-entry-has-approval-evidence","Fila pendiente con evidencia de aprobación parcial.",i+1);
  ids.add(parsed.entryId);concepts.add(ck);counts.set(parsed.variantTag,(counts.get(parsed.variantTag)??0)+1);
  entries.push(Object.freeze({schemaVersion:"1.0.0",entryId:parsed.entryId,conceptId:parsed.conceptId,languageTag:input.baseLanguage,variantTag:parsed.variantTag,lemma:parsed.lemma,partOfSpeech:parsed.partOfSpeech,glossEs:parsed.glossEs,definitionEs:parsed.definitionEs,...(parsed.semanticScopeEs===undefined?{}:{semanticScopeEs:parsed.semanticScopeEs as string}),authorship:parsed.authorship,sourcePolicy:"no-third-party-dataset-used",reviewStatus:parsed.reviewStatus as LanguageLexiconJsonlEntry["reviewStatus"],...(parsed.reviewerReferences===undefined?{}:{reviewerReferences:Object.freeze([...(parsed.reviewerReferences as string[])])}),...(parsed.reviewEvidenceReference===undefined?{}:{reviewEvidenceReference:parsed.reviewEvidenceReference as string}),...(parsed.reviewedAt===undefined?{}:{reviewedAt:parsed.reviewedAt as string})}));
  if(parsed.reviewStatus!=="approved-native-speaker-review")allApproved=false;
 }
 for(const tag of tags){const count=counts.get(tag)??0;if(count<MIN_LANGUAGE_LEXICON_ENTRIES_PER_VARIANT)return fail("variant-entry-count-below-minimum",tag+" tiene "+count+" entradas; mínimo 16.");}
 return Object.freeze({schemaVersion:"1.0.0",status:"valid",baseLanguage:input.baseLanguage,variantTags:Object.freeze(tags),entryCount:entries.length,perVariantCounts:Object.freeze(Object.fromEntries(counts)),reviewStatus:allApproved?"approved":"pending",entries:Object.freeze(entries)});
}
export function validateLanguageLexiconCollection(groups:readonly LanguageLexiconCollectionGroup[]):LanguageLexiconCollectionResult{
 const resources=new Set<string>();const ids=new Set<string>();const concepts=new Set<string>();let entryCount=0;
 for(const group of groups){if(!group.resourceId||resources.has(group.resourceId))return {status:"rejected",error:{code:"duplicate-resource-id",message:"resourceId duplicado."}};resources.add(group.resourceId);
  for(const entry of group.entries){if(ids.has(entry.entryId))return {status:"rejected",error:{code:"duplicate-entry-id-across-resources",message:"entryId repetido entre recursos."}};const key=entry.variantTag+"\u0000"+entry.conceptId;if(concepts.has(key))return {status:"rejected",error:{code:"duplicate-concept-across-resources",message:"Concepto repetido entre recursos de la misma variante."}};ids.add(entry.entryId);concepts.add(key);entryCount++;}
 }return Object.freeze({status:"valid",entryCount,resourceCount:groups.length});
}
