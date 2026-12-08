import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir, realpath, chmod, lstat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../dist/narrative-neural-external-package.js";
import { hasNarrativeWeakSignal } from "../dist/narrative-neural-corpus-supervision.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TASKS = ["character","memory","event","dialogue","reference","temporal","causal","coherence"];
const EVIDENCE = "https://github.com/jmpixelapp-jpg/desarrollo/blob/main/3/scripts/prepare-narrative-neural-reviewed-fragments.mjs";
const PERMISSIONS = Object.freeze({download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false});
const fail = message => { throw new TypeError("DATA-30 adapter: " + message); };
const safeId = value => typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/u.test(value);
const https = value => { try { return new URL(value).protocol === "https:"; } catch { return false; } };
const date = value => { const parsed = new Date(value); return Number.isFinite(parsed.getTime()) ? parsed.toISOString().slice(0,10) : ""; };
const hash = value => createHash("sha256").update(value,"utf8").digest("hex");
function contactDetails(text) {
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/iu.test(text)) return true;
  return (text.match(/\+?[0-9][0-9 ().-]{8,}[0-9]/gu) ?? []).some(value => (value.match(/[0-9]/gu) ?? []).length >= 10);
}
function spans(text, limit=1800) {
  const units=[...text.matchAll(/[^.!?。！？]+[.!?。！？]?/gu)], output=[];
  let current="", start=0;
  const flush=()=>{const leading=current.match(/^\s*/u)?.[0].length??0;const value=current.trim();if(Array.from(value).length>=40)output.push({text:value,offset:start+leading});current="";};
  for(const unit of units.length?units:[{0:text,index:0}]) {
    const sentence=String(unit[0]??""), at=Number(unit.index??0); if(!sentence.trim())continue;
    if(Array.from(sentence).length>limit){if(current)flush();const chars=Array.from(sentence);for(let i=0;i<chars.length;i+=limit){const piece=chars.slice(i,i+limit).join("");const leading=piece.match(/^\s*/u)?.[0].length??0;const value=piece.trim();if(Array.from(value).length>=40)output.push({text:value,offset:at+chars.slice(0,i).join("").length+leading});}continue;}
    if(current&&Array.from(current+sentence).length>limit)flush();if(!current)start=at;current+=sentence;
  }
  if(current)flush();return output;
}
function sentenceSpans(text, limit=1800) {
  const units=[...text.matchAll(/[^.!?。！？]+[.!?。！？]?/gu)],output=[];
  for(const unit of units){
    const sentence=String(unit[0]??""),at=Number(unit.index??0);
    if(!sentence.trim())continue;
    if(Array.from(sentence).length>limit){
      const chars=Array.from(sentence);
      for(let index=0;index<chars.length;index+=limit){
        const piece=chars.slice(index,index+limit).join("");
        const leading=piece.match(/^\\s*/u)?.[0].length??0,value=piece.trim();
        if(Array.from(value).length>=40)output.push({text:value,offset:at+chars.slice(0,index).join("").length+leading});
      }
      continue;
    }
    const leading=sentence.match(/^\\s*/u)?.[0].length??0,value=sentence.trim();
    if(Array.from(value).length>=40)output.push({text:value,offset:at+leading});
  }
  return output;
}
function contextWindows(text, maxChars=900, maxSentences=5) {
  const sentences=sentenceSpans(text,maxChars),groups=[];
  let current=[],start=0,end=0;
  const flush=()=>{
    if(!current.length)return;
    const raw=text.slice(start,end),leading=raw.match(/^\s*/u)?.[0].length??0;
    const value=raw.trim().normalize("NFC");
    if(Array.from(value).length>=40)groups.push({text:value,offset:start+leading});
    current=[];start=0;end=0;
  };
  for(const sentence of sentences) {
    const sentenceEnd=sentence.offset+sentence.text.length;
    if(current.length&&(sentenceEnd-start>maxChars||current.length>=maxSentences))flush();
    if(!current.length)start=sentence.offset;
    current.push(sentence);end=sentenceEnd;
  }
  flush();
  return groups;
}
function selectSpans(parts, maxSpans) {
  if(parts.length<=maxSpans)return parts;
  if(maxSpans===1)return [parts[Math.floor((parts.length-1)/2)]];
  const selected=[];
  for(let index=0;index<maxSpans;index++) {
    const part=parts[Math.round(index*(parts.length-1)/(maxSpans-1))];
    if(!selected.some(item=>item.offset===part.offset))selected.push(part);
  }
  return selected;
}
function assignmentsFor(records,manifest) {
  if(!manifest||manifest.schemaVersion!=="1.0.0"||manifest.datasetId!=="data30-reviewed-narrative"||
    typeof manifest.datasetVersion!=="string"||!manifest.datasetVersion.trim()||!date(manifest.retrievedAt)||
    !Array.isArray(manifest.records)||manifest.records.length!==records.length)fail("manifiesto de secuencia incompleto.");
  const ids=new Set(records.map(record=>record?.sourceRecordId));if(ids.size!==records.length)fail("sourceRecordId duplicado.");
  const result=new Map(),splits=new Map(),offsets=new Map();
  for(const item of manifest.records) {
    if(!item||!safeId(item.sourceRecordId)||!safeId(item.workId)||!Number.isSafeInteger(item.sequenceIndex)||item.sequenceIndex<0||
      !Number.isSafeInteger(item.sequenceOffset)||item.sequenceOffset<0||!["train","calibration","test"].includes(item.split)||
      !ids.has(item.sourceRecordId)||result.has(item.sourceRecordId))fail("asignación de obra/offset/partición inválida.");
    const old=splits.get(item.workId);if(old&&old!==item.split)fail("una misma obra aparece en más de una partición.");splits.set(item.workId,item.split);
    const key=item.workId+":"+item.sequenceIndex,used=offsets.get(key)??new Set();if(used.has(item.sequenceOffset))fail("offset duplicado en capítulo.");used.add(item.sequenceOffset);offsets.set(key,used);
    result.set(item.sourceRecordId,item);
  }
  if(result.size!==records.length)fail("faltan asignaciones.");return result;
}
function privacyFor(manifest,assignments) {
  if(!Array.isArray(manifest.privacyReviews))fail("faltan revisiones humanas de privacidad.");
  const works=new Set([...assignments.values()].map(item=>item.workId)),result=new Map();
  for(const item of manifest.privacyReviews) {
    if(!item||!works.has(item.workId)||result.has(item.workId)||item.status!=="approved"||!safeId(item.reviewerReference)||
      !date(item.reviewedAt)||!https(item.evidenceUrl)||typeof item.method!=="string"||!item.method.trim())fail("revisión de privacidad por obra inválida.");
    result.set(item.workId,item);
  }
  if(result.size!==works.size)fail("cada obra requiere revisión de privacidad.");return result;
}
function validateRecord(record,assignment,manifest) {
  if(!record||!safeId(record.sourceRecordId)||typeof record.text!=="string"||record.text.trim()!==record.text||
    Array.from(record.text).length<40||!safeId(record.sourceId)||typeof record.title!=="string"||!record.title.trim()||typeof record.creator!=="string"||!record.creator.trim()||
    !https(record.sourceUrl)||!safeId(record.release)||!safeId(record.licenseId)||!https(record.rightsEvidenceUrl)||
    typeof record.jurisdiction!=="string"||!record.jurisdiction.trim()||!/^[a-f0-9]{64}$/u.test(record.textSha256??"")||hash(record.text)!==record.textSha256||
    !/^[a-z]{2,3}$/u.test(record.language??"")||!Array.isArray(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[record.language])||
    !TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[record.language].includes(record.variant)||
    record.languageTagWasExplicit!==true||record.speakerMetadataIncluded!==false||record.audioIncluded!==false)fail("fragmento sin identidad, checksum, idioma o procedencia válida.");
  if(record.workId!==assignment.workId||record.continuity?.continuityId!==assignment.workId||
    record.continuity?.sequenceIndex!==assignment.sequenceIndex||record.continuity?.sequenceOffset!==assignment.sequenceOffset)fail("continuidad no coincide con el manifiesto.");
  if(contactDetails(record.text))fail("posibles datos de contacto en texto.");
  const rights=record.rightsManifest,layers=rights?.rightsLayers;
  if(!rights||/wikisource/iu.test(String(rights.provider??""))||rights.sourceUrl!==record.sourceUrl||rights.release!==record.release||
    rights.textLicenseId!==record.licenseId||rights.jurisdiction!==record.jurisdiction||
    !date(rights.retrievedAt)||rights.checksumSha256!==record.textSha256||
    rights.permissions?.download!==true||rights.permissions?.storage!==true||rights.permissions?.processing!==true||
    rights.permissions?.training!==true||rights.permissions?.evaluation!==true||rights.permissions?.commercialUse!==true||
    typeof rights.permissions?.redistribution!=="boolean"||!Array.isArray(layers))fail("manifiesto de derechos por capas incompleto.");
  if(layers.some(layer=>layer.layer==="annotation"))fail("las anotaciones se generan en Área 3, no se aceptan capas de anotación de entrada.");
  if(layers.filter(layer=>layer.layer==="text").length!==1||layers.filter(layer=>layer.layer==="underlying-work").length!==1||
    !layers.some(layer=>["edition","translation","transcription"].includes(layer.layer)))fail("faltan capas text, underlying-work y edition/translation/transcription.");
  for(const layer of layers) {
    const review=layer.rightsReview,p=layer.permissions;
    if(!safeId(layer.licenseId)||!https(layer.evidenceUrl)||review?.status!=="approved"||!safeId(review.reviewerReference)||
      !date(review.reviewedAt)||!https(review.evidenceUrl)||typeof review.method!=="string"||!review.method.trim()||review.jurisdiction!==record.jurisdiction||
      p?.download!==true||p?.storage!==true||p?.processing!==true||p?.training!==true||p?.evaluation!==true||
      p?.commercialUse!==true||typeof p?.redistribution!=="boolean")fail("cada capa requiere licencia, revisión y permisos explícitos.");
  }
  if(layers.find(layer=>layer.layer==="text").licenseId!==record.licenseId||
    rights.attributionRequired!==layers.some(layer=>layer.attributionRequired===true)||
    (rights.attributionRequired&&(typeof rights.attributionText!=="string"||!rights.attributionText.trim())))fail("licencia o atribución inconsistente.");
  if(layers.some(layer=>/PUBLIC-DOMAIN|PDM-1\.0/iu.test(layer.licenseId))&&
    (!/\bBrazil\b|\bBR\b/iu.test(record.jurisdiction)||! /PUBLIC-DOMAIN|PDM-1\.0/iu.test(layers.find(layer=>layer.layer==="underlying-work").licenseId)))fail("dominio público requiere revisión de obra en Brasil.");
  if(record.variant!==record.language) {
    const review=record.variantReview;
    if(review?.status!=="approved"||review.languageTag!==record.variant||review.method!=="human-native-language-review"||
      !safeId(review.reviewerReference)||!date(review.reviewedAt)||!https(review.evidenceUrl))fail("variante regional sin revisión nativa por obra.");
  }
}
export function buildNarrativeExternalExamplesFromReviewedFragments(records,manifest) {
  if(!Array.isArray(records)||records.length<1||records.length>10000)throw new RangeError("Se requieren entre 1 y 10.000 fragmentos.");
  const assignments=assignmentsFor(records,manifest),privacy=privacyFor(manifest,assignments);
  const examples=[],works=new Set(),languages=Object.create(null),variants=Object.create(null),sources=Object.create(null),fragmentation=Object.create(null);
  const taskCounts=Object.fromEntries(TASKS.map(task=>[task,0])),labels=Object.fromEntries(TASKS.map(task=>[task,{present:0,absent:0}]));
  for(const record of records) {
    const assignment=assignments.get(record.sourceRecordId);validateRecord(record,assignment,manifest);
    const review=privacy.get(assignment.workId),baseLayers=record.rightsManifest.rightsLayers;
    const rightsManifest={...record.rightsManifest,provider:record.rightsManifest.provider,title:record.title,authorOrRightsholder:record.creator,sourceUrl:record.sourceUrl,
      release:record.release,retrievedAt:manifest.retrievedAt,checksumSha256:record.textSha256,
      textLicenseId:record.licenseId,annotationLicenseId:"project-owned-internal",
      privacyReview:{status:"approved",reviewerReference:review.reviewerReference,reviewedAt:date(review.reviewedAt),
        evidenceUrl:review.evidenceUrl,method:review.method,
        screening:{status:"passed",directIdentifiersDetected:0,method:"email-and-direct-phone-pattern-screen-v1",version:"1.0.0"}},
      retention:"private-temporary-training-package; delete-after-training",
      accessControl:"outside-repository-restricted-file-mode-0600",
      rightsLayers:[...baseLayers,{layer:"annotation",licenseId:"project-owned-internal",evidenceUrl:EVIDENCE,
        ownershipAttestation:{status:"project-owned",project:"COMPRENSION-30",method:"deterministic-project-weak-label-generation",
          version:"narrative-cue-supervision-v1",evidenceUrl:EVIDENCE},permissions:PERMISSIONS,attributionRequired:false}]};
    works.add(assignment.workId);languages[record.language]=(languages[record.language]??0)+1;
    variants[record.variant]=(variants[record.variant]??0)+1;sources[record.sourceId]=(sources[record.sourceId]??0)+1;
    const mode=record.fragmentationMode??"sentence-spans-v1";
    let parts=mode==="context-windows-v1"?contextWindows(record.text):mode==="sentence-spans-v1"?spans(record.text):null;
    if(!parts)fail("modo de fragmentación no admitido.");
    const availableSpans=parts.length;
    if(record.maxSpansPerRecord!==undefined) {
      if(!Number.isSafeInteger(record.maxSpansPerRecord)||record.maxSpansPerRecord<1||record.maxSpansPerRecord>2000)fail("maxSpansPerRecord fuera de rango.");
      parts=selectSpans(parts,record.maxSpansPerRecord);
    }
    if(!parts.length)fail("fragmento sin spans narrativos de al menos 40 caracteres.");
    fragmentation[record.sourceRecordId]={mode,availableSpans,selectedSpans:parts.length,maxSpansPerRecord:record.maxSpansPerRecord??null};
    for(const part of parts)for(const task of TASKS) {
      const present=hasNarrativeWeakSignal(task,part.text);
      examples.push({id:record.sourceRecordId+":"+part.offset+":"+task,task,text:part.text,
        label:present?"signal-present":"signal-absent",language:record.language,variant:record.variant,
        continuity:{continuityId:assignment.workId,sequenceIndex:assignment.sequenceIndex,
          sequenceOffset:assignment.sequenceOffset+part.offset},
        provenance:{origin:"external-corpus",sourceId:record.sourceId,workId:assignment.workId,release:record.release,
          licenseId:record.licenseId,rightsVerified:true,rightsEvidenceUrl:record.rightsEvidenceUrl,
          jurisdiction:record.jurisdiction,purpose:assignment.split==="train"?"training":assignment.split==="calibration"?"calibration":"evaluation",
          split:assignment.split},rightsManifest,
        annotationProvenance:{status:"weak",method:"COMPRENSIÓN-30 multilingual narrative cue weak labels v1",
          licenseId:"project-owned-internal",rightsVerified:true,rightsEvidenceUrl:EVIDENCE,
          reviewerReference:"COMPRENSION30-project-owned-weak-label-generator-v1",reviewedAt:date(manifest.retrievedAt)},
        ...(record.variant!==record.language?{variantReview:record.variantReview}:{})});
      taskCounts[task]++;labels[task][present?"present":"absent"]++;
    }
  }
  validateNarrativeNeuralRightsReviewedExternalPackage(examples);
  return Object.freeze({examples:Object.freeze(examples),report:Object.freeze({
    schemaVersion:"comprension30-data30-reviewed-fragments-report-1.0.0",datasetId:manifest.datasetId,
    datasetVersion:manifest.datasetVersion,sourceRecords:records.length,works:works.size,examples:examples.length,
    tasks:taskCounts,labels,languages,variants,sources,fragmentation,annotationQuality:"project-generated-weak-cue-labels-not-human-gold",
    privacy:{rawTextInReport:false,humanReview:"per-work-attested",automatedScreen:"email-and-direct-phone-pattern-screen-v1"},
    limitations:["Etiquetas débiles deterministas; no gold humano.","Separación de train/calibration/test por obra.","Las atestaciones humanas se validan estructuralmente, no se autentica al revisor."]
  })});
}
function within(root,candidate){const r=path.relative(root,candidate);return r===""||(r!==".."&&!r.startsWith(".."+path.sep)&&!path.isAbsolute(r));}
async function privateInput(filename,label){
  const absolute=path.resolve(filename),repo=await realpath(ROOT);let canonical;
  try{canonical=await realpath(absolute);}catch(error){if(error?.code!=="ENOENT")throw error;let parent=path.dirname(absolute);while(true){try{canonical=path.resolve(await realpath(parent),path.relative(parent,absolute));break;}catch(next){if(next?.code!=="ENOENT")throw next;const p=path.dirname(parent);if(p===parent)throw next;parent=p;}}}
  const privateRoot=path.resolve(ROOT,"2/.private-training-corpus");
  if(within(repo,absolute)&&!within(privateRoot,absolute))throw new TypeError(label+" solo puede estar en DATA-148 privado o fuera del repositorio.");
  if(within(repo,canonical)&&!within(privateRoot,canonical))throw new TypeError(label+" resuelve dentro de una ruta pública.");
  if(within(privateRoot,absolute)){const rootInfo=await lstat(privateRoot);if(!rootInfo.isDirectory()||rootInfo.isSymbolicLink()||!within(repo,await realpath(privateRoot)))throw new TypeError("Workspace privado inválido.");}
  const info=await lstat(absolute);if(!info.isFile()||info.isSymbolicLink())throw new TypeError(label+" debe ser archivo regular no simbólico.");return absolute;
}
async function privateOutput(filename,label){
  const absolute=path.resolve(filename),repo=await realpath(ROOT);let parent=path.dirname(absolute),resolved;
  while(true){try{resolved=await realpath(parent);break;}catch(error){if(error?.code!=="ENOENT")throw error;const p=path.dirname(parent);if(p===parent)throw error;parent=p;}}
  if(within(repo,path.resolve(resolved,path.relative(parent,absolute))))throw new TypeError(label+" debe permanecer fuera del repositorio.");return absolute;
}
function parseJsonl(text){const lines=text.split(/\r?\n/u);if(lines.at(-1)==="")lines.pop();if(!lines.length)fail("JSONL vacío.");return lines.map((line,i)=>{if(!line.trim())fail("línea vacía "+(i+1));try{return JSON.parse(line);}catch{fail("JSON inválido en línea "+(i+1));}});}
export async function runReviewedFragmentsPreparation({inputPath,sequenceManifestPath,outputPath,reportPath}){
  if(![inputPath,sequenceManifestPath,outputPath,reportPath].every(value=>typeof value==="string"&&value.trim()))throw new TypeError("Se requieren cuatro rutas privadas distintas.");
  const [input,manifestFile,output,reportFile]=await Promise.all([privateInput(inputPath,"Fragmentos DATA-30"),
    privateInput(sequenceManifestPath,"Manifiesto DATA-30"),privateOutput(outputPath,"Paquete neuronal"),privateOutput(reportPath,"Informe")]);
  if(new Set([input,manifestFile,output,reportFile]).size!==4)throw new TypeError("Las rutas deben ser distintas.");
  const [inputInfo,manifestInfo]=await Promise.all([lstat(input),lstat(manifestFile)]);
  if(inputInfo.size>512*1024*1024||manifestInfo.size>64*1024*1024)throw new RangeError("Los fragmentos superan 512 MiB o el manifiesto supera 64 MiB.");
  const [source,manifestText]=await Promise.all([readFile(input),readFile(manifestFile)]);
  const records=parseJsonl(new TextDecoder("utf-8",{fatal:true}).decode(source));
  const manifest=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(manifestText));
  const prepared=buildNarrativeExternalExamplesFromReviewedFragments(records,manifest);
  await mkdir(path.dirname(output),{recursive:true,mode:0o700});await mkdir(path.dirname(reportFile),{recursive:true,mode:0o700});
  await chmod(path.dirname(output),0o700);await chmod(path.dirname(reportFile),0o700);
  await writeFile(output,prepared.examples.map(item=>JSON.stringify(item)).join("\n")+"\n",{encoding:"utf8",flag:"wx",mode:0o600});
  await writeFile(reportFile,JSON.stringify(prepared.report,null,2)+"\n",{encoding:"utf8",flag:"wx",mode:0o600});
  return Object.freeze({status:"data30-reviewed-fragments-package-prepared",sourceRecords:records.length,
    examples:prepared.examples.length,tasks:prepared.report.tasks,outputPath:output,reportPath:reportFile,rawTextWrittenToReport:false});
}
const invoked=process.argv[1]?pathToFileURL(path.resolve(process.argv[1])).href:"";
if(invoked&&import.meta.url===invoked){const [inputPath,sequenceManifestPath,outputPath,reportPath]=process.argv.slice(2);
  try{process.stdout.write(JSON.stringify(await runReviewedFragmentsPreparation({inputPath,sequenceManifestPath,outputPath,reportPath}))+"\n");}
  catch(error){process.stderr.write(String(error?.message??error)+"\n");process.exitCode=1;}}
