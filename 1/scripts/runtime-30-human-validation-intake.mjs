import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const RUNTIME30_HUMAN_REVIEW_SCHEMA_VERSION="1.0.0";
export const RUNTIME30_HUMAN_REVIEW_DIMENSIONS=Object.freeze(["morphology","syntax","contextual-sense","semantic-relations","pragmatics-cultural"]);
export const RUNTIME30_HUMAN_REVIEW_LANGUAGES=Object.freeze(["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"]);
const CASE_KEYS=["schemaVersion","caseId","languageTag","dimension","inputText","expectedValue","sourceReference"];
const REVIEW_KEYS=["schemaVersion","caseId","languageTag","dimension","reviewerSlot","reviewerReference","competenceEvidenceReference","variantExpertiseEvidenceReference","reviewEvidenceReference","independenceDeclaration","decision","reviewedAt"];
const ADJ_KEYS=["schemaVersion","caseId","languageTag","dimension","adjudicatorReference","competenceEvidenceReference","adjudicationEvidenceReference","decision","reviewedAt"];
const DECISIONS=new Set(["accept","revise","reject","ambiguous"]),UTC=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u;
const isRecord=v=>typeof v==="object"&&v!==null&&!Array.isArray(v);
const ref=v=>typeof v==="string"&&v.length>2&&v.length<=512&&v.trim()===v&&!/[\r\n\t]/u.test(v);
const time=v=>typeof v==="string"&&UTC.test(v)&&Number.isFinite(Date.parse(v))&&new Date(Date.parse(v)).toISOString()===v;
const key=x=>x.languageTag+"|"+x.dimension+"|"+x.caseId;
function parse(text,label){
 if(typeof text!=="string"||text.length>64*1024*1024)throw Error(label+" missing/too large");
 if(!text)return [];
 if(!text.endsWith("\n")||text.startsWith("\uFEFF"))throw Error(label+" must be UTF-8 JSONL ending LF without BOM");
 return text.slice(0,-1).split("\n").map((s,i)=>{if(!s)throw Error(label+" blank line "+(i+1));try{return JSON.parse(s)}catch{throw Error(label+" invalid JSON line "+(i+1))}});
}
function validCase(x){
 if(!isRecord(x)||Object.keys(x).some(k=>!CASE_KEYS.includes(k))||x.schemaVersion!=="1.0.0"||!ref(x.caseId)||
 !RUNTIME30_HUMAN_REVIEW_LANGUAGES.includes(x.languageTag)||!RUNTIME30_HUMAN_REVIEW_DIMENSIONS.includes(x.dimension)||
 typeof x.inputText!=="string"||!x.inputText.trim()||x.inputText.length>16384||!ref(x.sourceReference)||x.expectedValue===undefined)throw Error("invalid gold case/source/language/dimension");
 return x;
}
function validReview(x){
 if(!isRecord(x)||Object.keys(x).some(k=>!REVIEW_KEYS.includes(k))||x.schemaVersion!=="1.0.0"||!ref(x.caseId)||
 !RUNTIME30_HUMAN_REVIEW_LANGUAGES.includes(x.languageTag)||!RUNTIME30_HUMAN_REVIEW_DIMENSIONS.includes(x.dimension)||
 ![1,2].includes(x.reviewerSlot)||!ref(x.reviewerReference)||!ref(x.competenceEvidenceReference)||
 !ref(x.variantExpertiseEvidenceReference)||!ref(x.reviewEvidenceReference)||x.independenceDeclaration!==true||
 !DECISIONS.has(x.decision)||!time(x.reviewedAt))throw Error("invalid review/competence/variant/independence evidence");
 return x;
}
function validAdjudication(x){
 if(!isRecord(x)||Object.keys(x).some(k=>!ADJ_KEYS.includes(k))||x.schemaVersion!=="1.0.0"||!ref(x.caseId)||
 !RUNTIME30_HUMAN_REVIEW_LANGUAGES.includes(x.languageTag)||!RUNTIME30_HUMAN_REVIEW_DIMENSIONS.includes(x.dimension)||
 !ref(x.adjudicatorReference)||!ref(x.competenceEvidenceReference)||!ref(x.adjudicationEvidenceReference)||
 !DECISIONS.has(x.decision)||!time(x.reviewedAt))throw Error("invalid adjudication evidence");
 return x;
}
export function buildRuntime30HumanValidationKit(input){
 const cases=(input?.casesText!==undefined?parse(input.casesText,"cases"):input?.cases??[]).map(validCase);
 if(!cases.length)throw Error("at least one case required");
 const ids=new Set();for(const x of cases){if(ids.has(key(x)))throw Error("duplicate case "+x.caseId);ids.add(key(x));}
 const reviewerTemplate=cases.flatMap(x=>[1,2].map(reviewerSlot=>({schemaVersion:"1.0.0",caseId:x.caseId,languageTag:x.languageTag,dimension:x.dimension,reviewerSlot,reviewerReference:"",competenceEvidenceReference:"",variantExpertiseEvidenceReference:"",reviewEvidenceReference:"",independenceDeclaration:false,decision:"",reviewedAt:""})));
 const adjudicationTemplate=cases.map(x=>({schemaVersion:"1.0.0",caseId:x.caseId,languageTag:x.languageTag,dimension:x.dimension,adjudicatorReference:"",competenceEvidenceReference:"",adjudicationEvidenceReference:"",decision:"",reviewedAt:""}));
 const coverageMatrix=RUNTIME30_HUMAN_REVIEW_LANGUAGES.flatMap(languageTag=>RUNTIME30_HUMAN_REVIEW_DIMENSIONS.map(dimension=>({languageTag,dimension,caseCount:cases.filter(x=>x.languageTag===languageTag&&x.dimension===dimension).length})));
 return Object.freeze({schemaVersion:"1.0.0",languageCount:30,dimensionCount:5,caseCount:cases.length,requiredIndependentReviews:cases.length*2,requiredAdjudications:cases.length,humanValidationStatus:"pending-external-review",reviewerTemplate:Object.freeze(reviewerTemplate),adjudicationTemplate:Object.freeze(adjudicationTemplate),coverageMatrix:Object.freeze(coverageMatrix)});
}
export function auditRuntime30HumanValidation(input){
 const cases=parse(input?.casesText,"cases").map(validCase),reviews=parse(input?.reviewsText??"","reviews").map(validReview),adjudications=parse(input?.adjudicationsText??"","adjudications").map(validAdjudication);
 if(!cases.length)throw Error("no cases supplied");
 const cm=new Map();for(const x of cases){if(cm.has(key(x)))throw Error("duplicate case "+x.caseId);cm.set(key(x),x);}
 const rm=new Map();for(const x of reviews){const k=key(x);if(!cm.has(k))throw Error("unknown case/locale/dimension "+x.caseId);const group=rm.get(k)??[];if(group.some(r=>r.reviewerSlot===x.reviewerSlot))throw Error("duplicate reviewer slot "+x.caseId);if(group.some(r=>r.reviewerReference===x.reviewerReference))throw Error("duplicate reviewer identity "+x.caseId);group.push(x);rm.set(k,group);}
 const am=new Map();for(const x of adjudications){const k=key(x);if(!cm.has(k))throw Error("unknown adjudication case "+x.caseId);if(am.has(k))throw Error("duplicate adjudication "+x.caseId);am.set(k,x);}
 const rows=[];
 for(const [k,x] of cm){
  const pair=rm.get(k)??[];
  if(pair.length!==2||new Set(pair.map(r=>r.reviewerSlot)).size!==2){rows.push({caseId:x.caseId,languageTag:x.languageTag,dimension:x.dimension,status:"awaiting-two-independent-reviews"});continue;}
  if(new Set(pair.map(r=>r.reviewerReference)).size!==2||new Set(pair.map(r=>r.competenceEvidenceReference)).size!==2)throw Error("distinct reviewers/competence proof required "+x.caseId);
  const adj=am.get(k);if(!adj){rows.push({caseId:x.caseId,languageTag:x.languageTag,dimension:x.dimension,status:"awaiting-independent-adjudication"});continue;}
  if(pair.some(r=>r.reviewerReference===adj.adjudicatorReference||r.competenceEvidenceReference===adj.competenceEvidenceReference))throw Error("adjudicator must be independent "+x.caseId);
  const ok=pair.every(r=>r.decision==="accept")&&adj.decision==="accept";
  rows.push({caseId:x.caseId,languageTag:x.languageTag,dimension:x.dimension,status:ok?"review-consensus-awaiting-external-authentication":"review-requires-correction-or-adjudication",reviewerCount:2,adjudicatorReference:adj.adjudicatorReference,decision:adj.decision});
 }
 const coverageMatrix=RUNTIME30_HUMAN_REVIEW_LANGUAGES.flatMap(languageTag=>RUNTIME30_HUMAN_REVIEW_DIMENSIONS.map(dimension=>{
  const subset=rows.filter(x=>x.languageTag===languageTag&&x.dimension===dimension);
  return {languageTag,dimension,caseCount:subset.length,reviewConsensusCount:subset.filter(x=>x.status==="review-consensus-awaiting-external-authentication").length,awaitingTwoReviewsCount:subset.filter(x=>x.status==="awaiting-two-independent-reviews").length,awaitingAdjudicationCount:subset.filter(x=>x.status==="awaiting-independent-adjudication").length,correctionOrDisagreementCount:subset.filter(x=>x.status==="review-requires-correction-or-adjudication").length};
 }));
 const consensus=rows.filter(x=>x.status==="review-consensus-awaiting-external-authentication").length,ready=coverageMatrix.filter(x=>x.caseCount>=50&&x.reviewConsensusCount>=50).length;
 return Object.freeze({schemaVersion:"1.0.0",status:"audited-process-evidence",languageCount:30,dimensionCount:5,caseCount:rows.length,reviewRecords:reviews.length,adjudicationRecords:adjudications.length,reviewConsensusAwaitingExternalAuthentication:consensus,dimensionsMeetingMinimum50ReviewedCases:ready,coverageMatrix:Object.freeze(coverageMatrix),cases:Object.freeze(rows),speakerValidation:Object.freeze({status:"not-certified",reason:"identity and competence evidence require independent external authentication",evidenceReferencesAudited:false,nativeSpeakerStatusAuthenticated:false,minimumCasesPerLanguageDimension:50,languageDimensionsAtMinimum:ready,totalLanguageDimensions:150}),acceptance:Object.freeze({accreditedLanguages:0,accreditedDimensions:0,goldPackagesReleased:0,reason:"the intake cannot authenticate identities, credentials or native-speaker competence"})});
}
async function main(){
 const args=new Map();for(const a of process.argv.slice(2)){const m=/^--(cases|reviews|adjudications|output)=(.*)$/u.exec(a);if(!m||args.has(m[1]))throw Error("invalid arg "+a);args.set(m[1],m[2]);}
 if(!args.get("cases")||!args.get("output"))throw Error("Usage: node scripts/runtime-30-human-validation-intake.mjs --cases=CASES.jsonl --reviews=REVIEWS.jsonl --adjudications=ADJ.jsonl --output=REPORT.json");
 const [casesText,reviewsText,adjudicationsText]=await Promise.all([readFile(path.resolve(args.get("cases")),"utf8"),args.get("reviews")?readFile(path.resolve(args.get("reviews")),"utf8"):"",args.get("adjudications")?readFile(path.resolve(args.get("adjudications")),"utf8"):""]);
 const report=auditRuntime30HumanValidation({casesText,reviewsText,adjudicationsText});await writeFile(path.resolve(args.get("output")),JSON.stringify(report,null,2)+"\n",{flag:"wx",mode:0o600});process.stdout.write(JSON.stringify({cases:report.caseCount,reviewConsensus:report.reviewConsensusAwaitingExternalAuthentication,accreditedLanguages:0,speakerValidation:report.speakerValidation.status})+"\n");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)main().catch(e=>{process.stderr.write(String(e?.message??e)+"\n");process.exitCode=1;});
