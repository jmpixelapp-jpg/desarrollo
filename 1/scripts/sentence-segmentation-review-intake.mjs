#!/usr/bin/env node
/**
 * Intake humano de revisión doble para sondas de sentence-segmentation.
 * Nunca aprueba, promueve a gold ni modifica manifiestos activos.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AREA_ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const DRAFT_ROOT=resolve(AREA_ROOT,"data/own-language-packs/drafts/sentence-segmentation-97-v0.1.0");
const KIT_ROOT=resolve(AREA_ROOT,"data/own-language-packs/drafts/sentence-segmentation-review-kit-v0.1.0");
const SOURCE_JSONL=resolve(DRAFT_ROOT,"samples.jsonl");
const SOURCE_REGISTRY=resolve(DRAFT_ROOT,"registry.json");
const REVIEWER_COUNT=2;
const HEX_SHA256=/^[a-f0-9]{64}$/u;
const REFERENCE=/^[A-Za-z0-9][A-Za-z0-9._:/-]{1,255}$/u;
const REVIEW_KEYS=new Set([
  "recordType","schemaVersion","sampleId","variantTag","sourceTextSha256",
  "reviewerReference","competenceEvidenceReference","reviewedAt",
  "independenceDeclaration","decision","sentenceSpans","reviewEvidenceReference"
]);
const ADJUDICATION_KEYS=new Set([
  "recordType","schemaVersion","sampleId","variantTag","sourceTextSha256",
  "adjudicatorReference","competenceEvidenceReference","adjudicatedAt",
  "outcome","sentenceSpans","reason","evidenceReference"
]);

function sha256(value) {
  return createHash("sha256").update(Buffer.from(value,"utf8")).digest("hex");
}
function fail(message) { throw new Error(message); }
function isReference(value) {
  return typeof value==="string" && REFERENCE.test(value) &&
    !/^(pending|todo|placeholder|example):/iu.test(value);
}
function isUtcTimestamp(value) {
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u.test(value))return false;
  const time=Date.parse(value);
  return Number.isFinite(time)&&new Date(time).toISOString()===value;
}
function isCodePointBoundary(text,offset) {
  if(offset<=0||offset>=text.length)return true;
  const before=text.charCodeAt(offset-1),after=text.charCodeAt(offset);
  return !(before>=0xd800&&before<=0xdbff&&after>=0xdc00&&after<=0xdfff);
}
function sameSpans(left,right) {
  return JSON.stringify(left.map(x=>[x.startUtf16,x.endUtf16,x.text]))===
    JSON.stringify(right.map(x=>[x.startUtf16,x.endUtf16,x.text]));
}
function hasDisagreement(reviews) {
  if(!Array.isArray(reviews)||reviews.length!==2)return false;
  return reviews[0].decision!==reviews[1].decision||
    !sameSpans(reviews[0].sentenceSpans,reviews[1].sentenceSpans);
}
function validateSpans(text,spans,label) {
  if(!Array.isArray(spans)||spans.length<1)fail(label+" debe contener al menos un span.");
  let previousEnd=0;
  const normalized=[];
  for(let index=0;index<spans.length;index++) {
    const item=spans[index];
    if(!item||typeof item!=="object"||Array.isArray(item)||
       !Number.isSafeInteger(item.startUtf16)||!Number.isSafeInteger(item.endUtf16)||
       typeof item.text!=="string"||item.text.length===0) {
      fail(label+" contiene un span inválido en posición "+index+".");
    }
    if(item.startUtf16<previousEnd||item.endUtf16<=item.startUtf16||
       item.endUtf16>text.length||!isCodePointBoundary(text,item.startUtf16)||
       !isCodePointBoundary(text,item.endUtf16)) {
      fail(label+" contiene offsets solapados, fuera del texto o dentro de un par sustituto.");
    }
    const gap=text.slice(previousEnd,item.startUtf16);
    if(!/^\s*$/u.test(gap))fail(label+" deja texto sin clasificar entre oraciones.");
    if(text.slice(item.startUtf16,item.endUtf16)!==item.text) {
      fail(label+" no coincide con el texto fuente en sus offsets UTF-16.");
    }
    normalized.push({startUtf16:item.startUtf16,endUtf16:item.endUtf16,text:item.text});
    previousEnd=item.endUtf16;
  }
  if(!/^\s*$/u.test(text.slice(previousEnd))) {
    fail(label+" deja contenido no blanco al final del documento.");
  }
  if(normalized[0].startUtf16!==0)fail(label+" debe comenzar en el offset 0.");
  if(normalized[normalized.length-1].endUtf16!==text.length) {
    fail(label+" debe terminar en la longitud UTF-16 del texto.");
  }
  return normalized;
}
function parseJsonl(text,label) {
  if(typeof text!=="string"||text.length===0)fail(label+" está vacío.");
  const lines=text.split("\n");
  if(lines.at(-1)!=="")fail(label+" debe terminar con LF.");
  lines.pop();
  if(lines.some(line=>line.length===0))fail(label+" contiene líneas vacías.");
  return lines.map((line,index)=>{
    try {
      const value=JSON.parse(line);
      if(!value||typeof value!=="object"||Array.isArray(value))fail(label+" línea "+(index+1)+" no es un objeto JSON.");
      return value;
    } catch(error) {
      fail(label+" línea "+(index+1)+" contiene JSON inválido: "+(error instanceof Error?error.message:String(error)));
    }
  });
}
function validateSampleRows(rows,registry) {
  if(registry?.registryId!=="own-sentence-segmentation-drafts-v0.1.0-97"||
     registry.variantCount!==97||registry.totalSamples!==194||
     registry.goldStatus!=="not-gold"||registry.empiricalCorpusStatus!=="not-empirical-corpus") {
    fail("El registro fuente de sentence-segmentation no es el borrador 97/194 esperado.");
  }
  if(rows.length!==registry.totalSamples)fail("El JSONL fuente no coincide con totalSamples.");
  const sampleMap=new Map();
  for(const row of rows) {
    if(row?.schemaVersion!=="0.1.0"||typeof row.sampleId!=="string"||
       typeof row.variantTag!=="string"||typeof row.baseLanguage!=="string"||
       typeof row.text!=="string"||!Array.isArray(row.candidateSentenceSpans)) {
      fail("Muestra fuente incompleta.");
    }
    if(sampleMap.has(row.sampleId))fail("sampleId duplicado: "+row.sampleId);
    const spans=validateSpans(row.text,row.candidateSentenceSpans,"Candidato "+row.sampleId);
    sampleMap.set(row.sampleId,{
      sampleId:row.sampleId,baseLanguage:row.baseLanguage,variantTag:row.variantTag,
      text:row.text,textSha256:sha256(row.text),textUtf8ByteLength:Buffer.byteLength(row.text,"utf8"),
      textLengthUtf16:row.text.length,candidateSentenceSpans:spans
    });
  }
  const variantTags=new Set([...sampleMap.values()].map(x=>x.variantTag));
  if(variantTags.size!==registry.variantCount)fail("El borrador no cubre las 97 variantes indicadas.");
  for(const [id,sample] of sampleMap) {
    const group=[...sampleMap.values()].filter(x=>x.variantTag===sample.variantTag);
    if(group.length!==2)fail("Se esperaban dos muestras para "+sample.variantTag+".");
  }
  return sampleMap;
}
export function buildSentenceSegmentationReviewKit({sourceText,sourceRegistryText}) {
  const sourceRows=parseJsonl(sourceText,"sentence-segmentation samples.jsonl");
  if(Buffer.byteLength(sourceText,"utf8")!==JSON.parse(sourceRegistryText).dataFileByteLength) {
    fail("El archivo fuente no coincide con dataFileByteLength del registro.");
  }
  let registry;
  try { registry=JSON.parse(sourceRegistryText); } catch { fail("El registro fuente no es JSON válido."); }
  const samples=validateSampleRows(sourceRows,registry);
  const templates=[...samples.values()].map(sample=>({
    recordType:"sentence-segmentation-human-review-template",
    schemaVersion:"1.0.0",
    sampleId:sample.sampleId,baseLanguage:sample.baseLanguage,variantTag:sample.variantTag,
    sourceTextSha256:sample.textSha256,sourceTextUtf8ByteLength:sample.textUtf8ByteLength,
    sourceTextLengthUtf16:sample.textLengthUtf16,sourceText:sample.text,
    candidateSentenceSpans:sample.candidateSentenceSpans,
    requiredIndependentReviewerCount:REVIEWER_COUNT,
    reviewerSlots:[
      {slotId:"reviewer-1",state:"awaiting-human-review"},
      {slotId:"reviewer-2",state:"awaiting-human-review"}
    ],
    reviewRequirements:{
      decisionCodes:["accept","revise","reject"],
      requireIndependenceDeclaration:true,
      requireCompetenceEvidenceReference:true,
      requireReviewEvidenceReference:true,
      timestampFormat:"YYYY-MM-DDTHH:mm:ss.sssZ",
      spanOffsets:"UTF-16 code units over the exact sourceText",
      noPersonalIdentifiers:true
    },
    authorship:"assistant-generated-original-draft",
    goldStatus:"not-gold",empiricalCorpusStatus:"not-empirical-corpus",
    packageIntegration:false,gData30Effect:"none"
  }));
  const jsonl=templates.map(row=>JSON.stringify(row)).join("\n")+"\n";
  const bytes=Buffer.from(jsonl,"utf8");
  const kitRegistry={
    schemaVersion:"1.0.0",kitId:"sentence-segmentation-human-review-kit-v0.1.0",
    createdAt:"2026-12-01",status:"empty-review-template",
    sourceFile:"../sentence-segmentation-97-v0.1.0/samples.jsonl",
    sourceFileSha256:sha256(sourceText),
    sourceFileByteLength:Buffer.byteLength(sourceText,"utf8"),
    sourceRegistrySha256:sha256(sourceRegistryText),
    templateFile:"review-templates.jsonl",templateCount:templates.length,
    languageCount:30,variantCount:97,requiredIndependentReviewersPerSample:REVIEWER_COUNT,
    templateFileByteLength:bytes.byteLength,
    templateFileSha256:createHash("sha256").update(bytes).digest("hex"),
    inputReviewFormat:"JSONL, one independent review per reviewer and sampleId",
    adjudicationFormat:"Separate JSONL, one adjudicator record per sample with reviewer disagreement",
    goldStatus:"not-gold",empiricalCorpusStatus:"not-empirical-corpus",
    packageIntegration:false,gData30Effect:"none",
    notice:"Blank review slots are not reviews. The kit contains no human review evidence and grants no approval."
  };
  return {templates,jsonl,registry:kitRegistry,samples};
}
function validateReviewRecord(record,sample) {
  if(!record||typeof record!=="object"||Array.isArray(record)||
     Object.keys(record).some(key=>!REVIEW_KEYS.has(key)))fail("Un registro review contiene campos inesperados.");
  if(record.recordType!=="review"||record.schemaVersion!=="1.0.0"||
     record.sampleId!==sample.sampleId||record.variantTag!==sample.variantTag||
     record.sourceTextSha256!==sample.textSha256) {
    fail("La revisión no corresponde al ID, variante y hash fuente vigentes: "+sample.sampleId);
  }
  if(!isReference(record.reviewerReference)||!isReference(record.competenceEvidenceReference)||
     !isReference(record.reviewEvidenceReference))fail("La revisión requiere referencias reales de revisor, competencia y evidencia.");
  if(!isUtcTimestamp(record.reviewedAt))fail("reviewedAt debe ser una fecha UTC ISO con milisegundos.");
  if(record.independenceDeclaration!==true)fail("La revisión debe declarar independencia humana.");
  if(!["accept","revise","reject"].includes(record.decision))fail("Decisión de revisión no admitida.");
  if(record.decision==="reject") {
    if(record.sentenceSpans!==undefined&&(!Array.isArray(record.sentenceSpans)||record.sentenceSpans.length!==0)) {
      fail("Una revisión reject no puede enviar spans como si fueran corrección.");
    }
    return {...record,sentenceSpans:[]};
  }
  const spans=validateSpans(sample.text,record.sentenceSpans,"Revisión "+sample.sampleId);
  if(record.decision==="accept"&&!sameSpans(spans,sample.candidateSentenceSpans)) {
    fail("Una decisión accept debe conservar exactamente los spans candidatos; usa revise para corregir.");
  }
  return {...record,sentenceSpans:spans};
}
function validateAdjudication(record,sample,reviews) {
  if(!record||typeof record!=="object"||Array.isArray(record)||
     Object.keys(record).some(key=>!ADJUDICATION_KEYS.has(key)))fail("La adjudicación contiene campos inesperados.");
  if(record.recordType!=="adjudication"||record.schemaVersion!=="1.0.0"||
     record.sampleId!==sample.sampleId||record.variantTag!==sample.variantTag||
     record.sourceTextSha256!==sample.textSha256)fail("La adjudicación no corresponde al hash/variante fuente.");
  if(!isReference(record.adjudicatorReference)||!isReference(record.competenceEvidenceReference)||
     !isReference(record.evidenceReference)||typeof record.reason!=="string"||
     record.reason.trim().length<12||record.reason.length>4000) {
    fail("La adjudicación requiere referencias de competencia/evidencia y una razón concreta.");
  }
  if(!isUtcTimestamp(record.adjudicatedAt))fail("adjudicatedAt debe ser una fecha UTC ISO con milisegundos.");
  if(reviews.some(review=>review.reviewerReference===record.adjudicatorReference)) {
    fail("El adjudicador debe ser distinto de ambos revisores independientes.");
  }
  if(!["accept","revise","reject"].includes(record.outcome))fail("Resultado de adjudicación no admitido.");
  if(record.outcome==="reject") {
    if(record.sentenceSpans!==undefined&&(!Array.isArray(record.sentenceSpans)||record.sentenceSpans.length!==0)) {
      fail("Un rechazo adjudicado no puede enviar spans.");
    }
    return {...record,sentenceSpans:[]};
  }
  const spans=validateSpans(sample.text,record.sentenceSpans,"Adjudicación "+sample.sampleId);
  if(record.outcome==="accept"&&!sameSpans(spans,sample.candidateSentenceSpans)) {
    fail("La adjudicación accept debe conservar los spans originales; usa revise para correcciones.");
  }
  return {...record,sentenceSpans:spans};
}
export function auditSentenceSegmentationReviews({sourceText,sourceRegistryText,reviewsText,adjudicationsText=""}) {
  const kit=buildSentenceSegmentationReviewKit({sourceText,sourceRegistryText});
  const reviewRows=reviewsText?parseJsonl(reviewsText,"reviews.jsonl"):[];
  const adjudicationRows=adjudicationsText?parseJsonl(adjudicationsText,"adjudications.jsonl"):[];
  const groupedReviews=new Map();
  for(const record of reviewRows) {
    const sample=kit.samples.get(record?.sampleId);
    if(!sample)fail("review apunta a sampleId desconocido: "+String(record?.sampleId));
    const normalized=validateReviewRecord(record,sample);
    const group=groupedReviews.get(sample.sampleId)??[];
    if(group.some(item=>item.reviewerReference===normalized.reviewerReference)) {
      fail("Un mismo revisor no puede emitir dos revisiones para "+sample.sampleId+".");
    }
    if(group.length>=REVIEWER_COUNT)fail("Hay más de dos revisiones para "+sample.sampleId+".");
    group.push(normalized);
    groupedReviews.set(sample.sampleId,group);
  }
  const groupedAdjudications=new Map();
  for(const record of adjudicationRows) {
    const sample=kit.samples.get(record?.sampleId);
    if(!sample)fail("adjudication apunta a sampleId desconocido: "+String(record?.sampleId));
    const reviews=groupedReviews.get(sample.sampleId)??[];
    if(reviews.length!==REVIEWER_COUNT)fail("Solo se adjudican muestras con dos revisiones independientes: "+sample.sampleId);
    if(!hasDisagreement(reviews))fail("La adjudicación no es necesaria cuando existe consenso: "+sample.sampleId);
    const normalized=validateAdjudication(record,sample,reviews);
    if(groupedAdjudications.has(sample.sampleId))fail("Solo se admite una adjudicación final por muestra.");
    groupedAdjudications.set(sample.sampleId,normalized);
  }
  const statuses={awaitingTwoIndependentReviews:0,awaitingSecondReview:0,consensusAwaitingProjectAcceptance:0,adjudicationRequired:0,adjudicatedAwaitingProjectAcceptance:0,rejectedByConsensus:0,rejectedByAdjudication:0};
  const details=[];
  for(const sample of kit.samples.values()) {
    const reviews=groupedReviews.get(sample.sampleId)??[];
    const adjudication=groupedAdjudications.get(sample.sampleId);
    let status;
    if(reviews.length===0)status="awaiting-two-independent-reviews";
    else if(reviews.length===1)status="awaiting-second-independent-review";
    else if(hasDisagreement(reviews)&&!adjudication)status="adjudication-required";
    else if(adjudication)status=adjudication.outcome==="reject"?"rejected-by-adjudication":"adjudicated-awaiting-project-acceptance";
    else if(reviews[0].decision==="reject")status="rejected-by-review-consensus";
    else status="two-reviewer-consensus-awaiting-project-acceptance";
    if(status==="awaiting-two-independent-reviews")statuses.awaitingTwoIndependentReviews++;
    else if(status==="awaiting-second-independent-review")statuses.awaitingSecondReview++;
    else if(status==="two-reviewer-consensus-awaiting-project-acceptance")statuses.consensusAwaitingProjectAcceptance++;
    else if(status==="adjudication-required")statuses.adjudicationRequired++;
    else if(status==="adjudicated-awaiting-project-acceptance")statuses.adjudicatedAwaitingProjectAcceptance++;
    else if(status==="rejected-by-review-consensus")statuses.rejectedByConsensus++;
    else statuses.rejectedByAdjudication++;
    details.push({sampleId:sample.sampleId,baseLanguage:sample.baseLanguage,variantTag:sample.variantTag,
      sourceTextSha256:sample.textSha256,reviewCount:reviews.length,
      reviewerReferences:reviews.map(x=>x.reviewerReference),status,
      ...(adjudication?{adjudicatorReference:adjudication.adjudicatorReference,
        adjudicationOutcome:adjudication.outcome}: {})});
  }
  return {
    schemaVersion:"1.0.0",reportId:"sentence-segmentation-human-review-audit-v0.1.0",
    sampleCount:kit.samples.size,variantCount:97,reviewRecordCount:reviewRows.length,
    adjudicationRecordCount:adjudicationRows.length,
    independentlyReviewedSampleCount:details.filter(x=>x.reviewCount===2).length,
    details,statuses,
    approvedGoldCount:0,packageIntegration:false,gData30Effect:"none",
    notice:"El consenso y la adjudicación son resultados de revisión, no aprobación gold automática. La aceptación final del proyecto y su auditoría documental siguen siendo obligatorias."
  };
}
async function createOrVerifyFile(path,expectedText,label) {
  try {
    await writeFile(path,expectedText,{flag:"wx"});
    return "created";
  } catch(error) {
    if(error?.code!=="EEXIST")throw error;
    const existing=await readFile(path,"utf8");
    if(existing!==expectedText) {
      fail(label+" ya existe con contenido distinto; no se sobrescribe.");
    }
    return "already-current";
  }
}
async function readJsonlFile(path,label) {
  const absolute=resolve(AREA_ROOT,path);
  const rel=relative(AREA_ROOT,absolute);
  if(rel===""||rel===".."||rel.startsWith(".."+sep)||isAbsolute(rel))fail(label+" debe permanecer dentro de 1/.");
  const info=await lstat(absolute);
  if(info.isSymbolicLink()||!info.isFile())fail(label+" debe ser un archivo regular, sin enlaces simbólicos.");
  const actual=await realpath(absolute);
  if(actual!==absolute)fail(label+" resuelve fuera de su ruta declarada.");
  return await readFile(absolute,"utf8");
}
async function main() {
  const args=process.argv.slice(2);
  if(args[0]==="--create-template") {
    const sourceText=await readFile(SOURCE_JSONL,"utf8");
    const sourceRegistryText=await readFile(SOURCE_REGISTRY,"utf8");
    const kit=buildSentenceSegmentationReviewKit({sourceText,sourceRegistryText});
    await mkdir(KIT_ROOT,{recursive:true});
    const jsonlPath=resolve(KIT_ROOT,"review-templates.jsonl");
    const registryPath=resolve(KIT_ROOT,"registry.json");
    const registryJson=JSON.stringify(kit.registry,null,2)+"\n";
    const dataStatus=await createOrVerifyFile(jsonlPath,kit.jsonl,"review-templates.jsonl");
    const registryStatus=await createOrVerifyFile(registryPath,registryJson,"registry.json");
    process.stdout.write(JSON.stringify({status:"empty-review-kit-ready",dataStatus,registryStatus,
      templates:kit.templates.length,languages:30,variants:97,reviewerSlots:kit.templates.length*2,
      humanReviewsReceived:0,approvedGoldCount:0,
      templateFileByteLength:kit.registry.templateFileByteLength,
      templateFileSha256:kit.registry.templateFileSha256},null,2)+"\n");
    return;
  }
  if(args[0]==="--audit") {
    const reviewIndex=args.indexOf("--reviews");
    if(reviewIndex<0||!args[reviewIndex+1])fail("--audit requiere --reviews <archivo.jsonl>.");
    const adjudicationIndex=args.indexOf("--adjudications");
    const [sourceText,sourceRegistryText,reviewsText]=await Promise.all([
      readFile(SOURCE_JSONL,"utf8"),readFile(SOURCE_REGISTRY,"utf8"),readJsonlFile(args[reviewIndex+1],"reviews")
    ]);
    const adjudicationsText=adjudicationIndex>=0&&args[adjudicationIndex+1]
      ? await readJsonlFile(args[adjudicationIndex+1],"adjudications") : "";
    const report=auditSentenceSegmentationReviews({sourceText,sourceRegistryText,reviewsText,adjudicationsText});
    process.stdout.write(JSON.stringify(report,null,2)+"\n");
    return;
  }
  fail("Uso: node scripts/sentence-segmentation-review-intake.mjs --create-template | --audit --reviews <archivo> [--adjudications <archivo>]");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error=>{process.stderr.write("Sentence review intake failed: "+
    (error instanceof Error?error.message:String(error))+"\n");process.exitCode=1;});
}
