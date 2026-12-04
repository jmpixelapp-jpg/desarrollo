#!/usr/bin/env node
/**
 * Recepción separada de revisión lingüística y confirmación formal de derechos
 * para los recursos propios de puntuación/tipografía. Nunca modifica los originales.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { validateLanguageDataPackageManifest } from "../dist/language-data-package.js";
import { validateLanguagePunctuationJsonl } from "../dist/language-punctuation-jsonl.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_ROOT = resolve(ROOT, "data/own-language-packs");
const OUTPUT = resolve(DATA_ROOT, "reviews/punctuation-review-kit-v0.1.0");
const LANGUAGE_COUNT = 30;
const IDENTITY = ["reviewItemId", "baseLanguage", "variantTag", "resourceId", "resourceSha256", "sourceSampleSha256"];
const LINGUISTIC_KEYS = new Set(["recordType","schemaVersion",...IDENTITY,"reviewerReference","competenceEvidenceReference","reviewedAt","independenceDeclaration","decision","suggestedText","suggestedNoteEs","reason","reviewEvidenceReference"]);
const RIGHTS_KEYS = new Set(["recordType","schemaVersion",...IDENTITY,"rightsReviewerReference","authorityEvidenceReference","rightsEvidenceReference","reviewedAt","independenceDeclaration","decision","reason"]);
const REF = /^[A-Za-z0-9][A-Za-z0-9._:/-]{1,255}$/u;
const sha = value => createHash("sha256").update(value, "utf8").digest("hex");
const fail = message => { throw new Error(message); };
const validText = (value,max) => typeof value === "string" && value.length > 0 && value.length <= max && value.trim() === value && !/[\u0000-\u001f\u007f]/u.test(value);
const validRef = value => typeof value === "string" && REF.test(value) && !/^(?:pending|todo|placeholder|example):/iu.test(value);
const validUtc = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u.test(value) && Number.isFinite(Date.parse(value)) && new Date(Date.parse(value)).toISOString() === value;
const inside = (root,candidate) => { const rel=relative(root,candidate); return rel==="" || (rel!==".." && !rel.startsWith(".."+sep) && !isAbsolute(rel)); };

function parseJsonl(text,label) {
  if (typeof text !== "string" || !text.length || !text.endsWith("\n")) fail(label+" debe ser JSONL no vacío y terminar en LF.");
  return text.slice(0,-1).split("\n").map((line,index)=>{
    if (!line) fail(label+" contiene líneas vacías.");
    let value; try { value=JSON.parse(line); } catch { fail(label+" JSON inválido en línea "+(index+1)+"."); }
    if (!value || typeof value !== "object" || Array.isArray(value)) fail(label+" línea "+(index+1)+" no es un objeto.");
    return {line,value,lineNumber:index+1};
  });
}

export function buildPunctuationReviewKit({packages,expectedLanguageCount=LANGUAGE_COUNT}) {
  if (!Array.isArray(packages) || !Number.isSafeInteger(expectedLanguageCount) || expectedLanguageCount<1 || packages.length!==expectedLanguageCount) fail("El kit requiere exactamente "+expectedLanguageCount+" paquetes.");
  const languages=new Set(),templates=[],sourceResources=[],coverage=new Map();
  let linguisticApprovedSampleCount=0,rightsApprovedSampleCount=0,linguisticSlotsRequired=0,rightsSlotsRequired=0;
  for (const item of packages) {
    const baseLanguage=item?.baseLanguage,manifest=item?.manifest;
    if (typeof baseLanguage!=="string" || languages.has(baseLanguage) || !manifest || manifest.baseLanguage!==baseLanguage || !Array.isArray(manifest.resources)) fail("Paquete duplicado o manifiesto inconsistente: "+String(baseLanguage));
    languages.add(baseLanguage);
    const checked=validateLanguageDataPackageManifest(manifest);
    if (checked.status!=="valid") fail("Manifiesto inválido para "+baseLanguage+": "+checked.error.code);
    coverage.set(baseLanguage,{baseLanguage,sampleCount:0,linguisticSamplesPending:0,rightsSamplesPending:0,linguisticSlotsRequired:0,rightsSlotsRequired:0});
    const loaded=(item.resources??[]).filter(r=>r?.family==="punctuation-typography");
    const declared=manifest.resources.filter(r=>r.family==="punctuation-typography");
    if (loaded.length!==declared.length) fail("Faltan recursos de puntuación de "+baseLanguage+".");
    const ids=new Set(loaded.map(r=>r.resourceId));
    if (ids.size!==loaded.length || declared.some(r=>!ids.has(r.resourceId))) fail("Los recursos cargados no coinciden con el manifiesto de "+baseLanguage+".");
    for (const resource of loaded) {
      const metadata=declared.find(r=>r.resourceId===resource.resourceId);
      if (!metadata || metadata.format!=="jsonl" || typeof resource.content!=="string") fail("Recurso de puntuación inválido: "+String(resource.resourceId));
      if (Buffer.byteLength(resource.content,"utf8")!==metadata.byteLength || sha(resource.content)!==metadata.sha256 || (resource.sha256!==undefined && resource.sha256!==metadata.sha256)) fail("ByteLength o SHA-256 no coincide para "+baseLanguage+"/"+resource.resourceId+".");
      const validation=validateLanguagePunctuationJsonl({text:resource.content,baseLanguage,targetVariantTags:metadata.variantTags});
      if (validation.status!=="valid") fail("JSONL de puntuación inválido "+resource.resourceId+": "+validation.error.code);
      const rows=parseJsonl(resource.content,resource.resourceId);
      sourceResources.push({baseLanguage,resourceId:metadata.resourceId,relativePath:metadata.relativePath,byteLength:metadata.byteLength,sha256:metadata.sha256,sampleCount:rows.length,variantTags:[...metadata.variantTags]});
      for (const row of rows) {
        const sample=row.value;
        const linguisticRequired=sample.reviewStatus==="pending-native-speaker-review";
        const rightsRequired=sample.rightsReviewStatus==="pending-formal-human-confirmation";
        if (sample.reviewStatus==="approved-native-speaker-review") linguisticApprovedSampleCount++;
        else if (!linguisticRequired) fail("Estado de revisión lingüística desconocido en "+sample.sampleId+".");
        if (sample.rightsReviewStatus==="approved-formal-human-confirmation") rightsApprovedSampleCount++;
        else if (!rightsRequired) fail("Estado de revisión de derechos desconocido en "+sample.sampleId+".");
        if (!linguisticRequired && !rightsRequired) continue;
        const reviewItemId=baseLanguage+"/"+metadata.resourceId+"/"+sample.sampleId;
        templates.push(Object.freeze({
          recordType:"punctuation-dual-review-template",schemaVersion:"1.0.0",reviewItemId,baseLanguage,
          variantTag:sample.variantTag,resourceId:metadata.resourceId,resourceRelativePath:metadata.relativePath,
          resourceSha256:metadata.sha256,sourceSampleSha256:sha(row.line),sourceLineNumber:row.lineNumber,
          sample:Object.freeze({sampleId:sample.sampleId,languageTag:sample.languageTag,variantTag:sample.variantTag,observedScripts:Object.freeze([...sample.observedScripts]),direction:sample.direction,sampleType:sample.sampleType,text:sample.text,noteEs:sample.noteEs,codePointCount:sample.codePointCount,codePoints:Object.freeze([...sample.codePoints])}),
          linguisticReviewRequired:linguisticRequired,rightsReviewRequired:rightsRequired,
          linguisticReviewerSlots:Object.freeze(linguisticRequired?[{slotId:"linguistic-reviewer-1",state:"awaiting-human-review"},{slotId:"linguistic-reviewer-2",state:"awaiting-human-review"}]:[]),
          rightsReviewerSlots:Object.freeze(rightsRequired?[{slotId:"rights-reviewer-1",state:"awaiting-formal-human-confirmation"},{slotId:"rights-reviewer-2",state:"awaiting-formal-human-confirmation"}]:[]),
          reviewRequirements:Object.freeze({linguisticDecisionCodes:Object.freeze(["accept","revise","reject"]),rightsDecisionCodes:Object.freeze(["confirm","reject"]),requireIndependenceDeclaration:true,requireCompetenceEvidenceReference:true,requireAuthorityEvidenceReference:true,requireEvidenceReference:true,timestampFormat:"YYYY-MM-DDTHH:mm:ss.sssZ",noPersonalIdentifiers:true,correctionsAreSuggestionsOnly:true}),
          authorship:sample.authorship,sourcePolicy:sample.sourcePolicy,initialLinguisticReviewStatus:sample.reviewStatus,initialRightsReviewStatus:sample.rightsReviewStatus,
          packageIntegration:false,gData30Effect:"none"
        }));
        const stats=coverage.get(baseLanguage);stats.sampleCount++;
        if (linguisticRequired) { stats.linguisticSamplesPending++;stats.linguisticSlotsRequired+=2;linguisticSlotsRequired+=2; }
        if (rightsRequired) { stats.rightsSamplesPending++;stats.rightsSlotsRequired+=2;rightsSlotsRequired+=2; }
      }
    }
  }
  if (languages.size!==expectedLanguageCount) fail("El kit no cubre idiomas únicos.");
  templates.sort((a,b)=>a.baseLanguage.localeCompare(b.baseLanguage)||a.resourceId.localeCompare(b.resourceId)||a.reviewItemId.localeCompare(b.reviewItemId));
  sourceResources.sort((a,b)=>a.baseLanguage.localeCompare(b.baseLanguage)||a.resourceId.localeCompare(b.resourceId));
  const text=templates.map(item=>JSON.stringify(item)).join("\n")+(templates.length?"\n":"");
  const registry=Object.freeze({
    schemaVersion:"1.0.0",kitId:"project-punctuation-dual-review-kit-v0.1.0",status:"empty-review-template",
    sourceRegistryId:"OWN-LANGUAGE-PACKS-30",sourceLanguageCount:languages.size,sourceResourceCount:sourceResources.length,
    sourceResources:Object.freeze(sourceResources),pendingSampleCount:templates.length,linguisticApprovedSampleCount,rightsApprovedSampleCount,
    linguisticSlotsRequired,rightsSlotsRequired,totalReviewSlotsRequired:linguisticSlotsRequired+rightsSlotsRequired,
    linguisticSlotsFilled:0,rightsSlotsFilled:0,templateFile:"review-templates.jsonl",
    templateFileByteLength:Buffer.byteLength(text,"utf8"),templateFileSha256:sha(text),
    packageIntegration:false,gData30Effect:"none",
    notice:"Linguistic review and formal rights confirmation are separate. Empty slots and consensus never approve or integrate samples."
  });
  return Object.freeze({templates:Object.freeze(templates),text,registry,coverageByLanguage:Object.freeze([...coverage.values()].map(Object.freeze))});
}

function validateIdentity(row,sample,label) {
  for (const key of IDENTITY) if (row[key]!==sample[key]) fail(label+" no corresponde a muestra/hash esperado: "+key+".");
}
function parseLinguisticReview(row,sample) {
  if (!row || typeof row!=="object" || Array.isArray(row) || Object.keys(row).some(k=>!LINGUISTIC_KEYS.has(k))) fail("La revisión lingüística contiene campos inesperados.");
  validateIdentity(row,sample,"La revisión lingüística");
  if (!sample.linguisticReviewRequired) fail("La muestra ya no requiere nueva revisión lingüística.");
  if (row.recordType!=="linguistic-review" || row.schemaVersion!=="1.0.0" || !validRef(row.reviewerReference) || !validRef(row.competenceEvidenceReference) || !validRef(row.reviewEvidenceReference) || !validUtc(row.reviewedAt) || row.independenceDeclaration!==true) fail("Faltan referencia, competencia, evidencia, independencia o fecha UTC.");
  const suggestions=["suggestedText","suggestedNoteEs"],decision=row.decision;
  if (!["accept","revise","reject"].includes(decision)) fail("Decisión lingüística inválida.");
  if (decision==="accept" && (suggestions.some(k=>row[k]!==undefined) || row.reason!==undefined)) fail("accept no puede sugerir cambios.");
  if (decision==="revise" && (!suggestions.some(k=>row[k]!==undefined) || suggestions.some(k=>row[k]!==undefined && !validText(row[k],4096)) || !validText(row.reason,4000))) fail("revise requiere sugerencia y razón.");
  if (decision==="reject" && (suggestions.some(k=>row[k]!==undefined) || !validText(row.reason,4000))) fail("reject requiere razón y no admite sugerencias.");
  return Object.freeze({reviewerReference:row.reviewerReference,decision,suggestions:Object.freeze(Object.fromEntries(suggestions.filter(k=>row[k]!==undefined).map(k=>[k,row[k]]))),reason:row.reason});
}
function parseRightsReview(row,sample) {
  if (!row || typeof row!=="object" || Array.isArray(row) || Object.keys(row).some(k=>!RIGHTS_KEYS.has(k))) fail("La confirmación de derechos contiene campos inesperados.");
  validateIdentity(row,sample,"La confirmación de derechos");
  if (!sample.rightsReviewRequired) fail("La muestra ya no requiere confirmación formal de derechos.");
  if (row.recordType!=="rights-review" || row.schemaVersion!=="1.0.0" || !validRef(row.rightsReviewerReference) || !validRef(row.authorityEvidenceReference) || !validRef(row.rightsEvidenceReference) || !validUtc(row.reviewedAt) || row.independenceDeclaration!==true) fail("La confirmación de derechos requiere revisor, autoridad, evidencia, independencia y fecha UTC.");
  if (!["confirm","reject"].includes(row.decision)) fail("La decisión de derechos debe ser confirm o reject.");
  if (row.decision==="reject" && !validText(row.reason,4000)) fail("Un rechazo de derechos requiere una razón.");
  if (row.decision==="confirm" && row.reason!==undefined) fail("Una confirmación no admite razón de rechazo.");
  return Object.freeze({reviewerReference:row.rightsReviewerReference,decision:row.decision,reason:row.reason});
}
function parseRows(text,label) {
  if (text==="" || text===undefined) return [];
  if (typeof text!=="string" || !text.endsWith("\n")) fail(label+" debe ser JSONL y terminar en LF.");
  return text.slice(0,-1).split("\n").map((line,index)=>{if(!line)fail(label+" contiene una línea vacía.");try{return JSON.parse(line);}catch{fail(label+" JSON inválido en línea "+(index+1)+".");}});
}
function sameLinguistic(a,b) { return a.decision===b.decision && JSON.stringify(a.suggestions)===JSON.stringify(b.suggestions) && (a.decision==="accept" || a.reason===b.reason); }
function sameRights(a,b) { return a.decision===b.decision && (a.decision==="confirm" || a.reason===b.reason); }

function auditGroup(templates,text,parser,compare,kind) {
  const groups=new Map();
  for (const row of parseRows(text,kind+".jsonl")) {
    const sample=templates.get(row?.reviewItemId);if(!sample)fail(kind+" de muestra desconocida: "+String(row?.reviewItemId));
    const value=parser(row,sample),group=groups.get(sample.reviewItemId)??[];
    if (group.some(item=>item.reviewerReference===value.reviewerReference)||group.length>=2) fail("Revisor duplicado o más de dos revisiones "+kind+" para "+sample.reviewItemId+".");
    group.push(value);groups.set(sample.reviewItemId,group);
  }
  let slotsRequired=0,slotsFilled=0,awaitingTwo=0,consensusAccepted=0,consensusRejected=0,revisionConsensus=0,disagreement=0;
  const statuses=new Map();
  for (const sample of templates.values()) {
    const required=kind==="linguistic"?sample.linguisticReviewRequired:sample.rightsReviewRequired;
    if (!required) continue;
    slotsRequired+=2;const group=groups.get(sample.reviewItemId)??[];slotsFilled+=group.length;
    let status=group.length===0?"awaiting-two-independent-reviews":group.length===1?"awaiting-second-independent-review":"reviewer-disagreement";
    if (group.length<2) awaitingTwo++;
    else if (compare(group[0],group[1])) {
      if (group[0].decision==="accept"||group[0].decision==="confirm") { consensusAccepted++;status="two-reviewer-consensus-awaiting-project-acceptance"; }
      else if (kind==="linguistic"&&group[0].decision==="revise") { revisionConsensus++;status="two-reviewer-revision-consensus-awaiting-project-acceptance"; }
      else { consensusRejected++;status="two-reviewer-rejection-consensus-awaiting-project-action"; }
    } else disagreement++;
    statuses.set(sample.reviewItemId,status);
  }
  return {slotsRequired,slotsFilled,slotsRemaining:slotsRequired-slotsFilled,awaitingTwo,consensusAccepted,consensusRejected,revisionConsensus,disagreement,statuses,groups};
}

export function auditPunctuationReviews({packages,expectedLanguageCount=LANGUAGE_COUNT,reviewsText="",rightsReviewsText=""}) {
  const kit=buildPunctuationReviewKit({packages,expectedLanguageCount}),templates=new Map(kit.templates.map(item=>[item.reviewItemId,item]));
  const linguistic=auditGroup(templates,reviewsText,parseLinguisticReview,sameLinguistic,"linguistic-reviews");
  const rights=auditGroup(templates,rightsReviewsText,parseRightsReview,sameRights,"rights-reviews");
  const details=kit.templates.map(sample=>Object.freeze({
    reviewItemId:sample.reviewItemId,
    linguisticStatus:sample.linguisticReviewRequired?(linguistic.statuses.get(sample.reviewItemId)??"awaiting-two-independent-reviews"):"already-approved",
    rightsStatus:sample.rightsReviewRequired?(rights.statuses.get(sample.reviewItemId)??"awaiting-two-independent-reviews"):"already-confirmed"
  }));
  // Per-language figures come from actual submitted reviewer rows, never from the empty template.
  const coverageByLanguage=kit.coverageByLanguage.map(language=>{
    const samples=kit.templates.filter(sample=>sample.baseLanguage===language.baseLanguage);
    const summarize=(prefix,requiredField,track)=>{
      let slotsFilled=0,samplesIncomplete=0,consensusAccepted=0,revisionConsensus=0,consensusRejected=0,disagreement=0;
      for(const sample of samples){
        if(!sample[requiredField])continue;
        const group=track.groups.get(sample.reviewItemId)??[];
        const status=track.statuses.get(sample.reviewItemId)??"awaiting-two-independent-reviews";
        slotsFilled+=group.length;
        if(group.length<2)samplesIncomplete++;
        if(status==="two-reviewer-consensus-awaiting-project-acceptance")consensusAccepted++;
        else if(status==="two-reviewer-revision-consensus-awaiting-project-acceptance")revisionConsensus++;
        else if(status==="two-reviewer-rejection-consensus-awaiting-project-action")consensusRejected++;
        else if(status==="reviewer-disagreement")disagreement++;
      }
      const slotsRequired=language[prefix+"SlotsRequired"];
      return {
        [prefix+"SlotsFilled"]:slotsFilled,
        [prefix+"SlotsRemaining"]:slotsRequired-slotsFilled,
        [prefix+"SamplesIncomplete"]:samplesIncomplete,
        [prefix+"ConsensusAccepted"]:consensusAccepted,
        [prefix+"RevisionConsensus"]:revisionConsensus,
        [prefix+"ConsensusRejected"]:consensusRejected,
        [prefix+"Disagreement"]:disagreement
      };
    };
    return Object.freeze({
      ...language,
      ...summarize("linguistic","linguisticReviewRequired",linguistic),
      ...summarize("rights","rightsReviewRequired",rights)
    });
  });
  return Object.freeze({
    schemaVersion:"1.0.0",kitId:kit.registry.kitId,status:"review-intake-only",
    sourceLanguageCount:expectedLanguageCount,sourceResourceCount:kit.registry.sourceResourceCount,pendingSampleCount:kit.registry.pendingSampleCount,
    linguisticApprovedSampleCount:kit.registry.linguisticApprovedSampleCount,rightsApprovedSampleCount:kit.registry.rightsApprovedSampleCount,
    linguisticSlotsRequired:linguistic.slotsRequired,linguisticSlotsFilled:linguistic.slotsFilled,linguisticSlotsRemaining:linguistic.slotsRemaining,
    rightsSlotsRequired:rights.slotsRequired,rightsSlotsFilled:rights.slotsFilled,rightsSlotsRemaining:rights.slotsRemaining,
    totalReviewSlotsRequired:linguistic.slotsRequired+rights.slotsRequired,totalReviewSlotsFilled:linguistic.slotsFilled+rights.slotsFilled,
    linguisticAwaitingTwoReviewers:linguistic.awaitingTwo,linguisticConsensusAccepted:linguistic.consensusAccepted,
    linguisticRevisionConsensus:linguistic.revisionConsensus,linguisticConsensusRejected:linguistic.consensusRejected,linguisticDisagreement:linguistic.disagreement,
    rightsAwaitingTwoReviewers:rights.awaitingTwo,rightsConsensusConfirmed:rights.consensusAccepted,rightsConsensusRejected:rights.consensusRejected,rightsDisagreement:rights.disagreement,
    projectAcceptedSampleCount:0,projectRightsConfirmedSampleCount:0,packageIntegration:false,gData30Effect:"none",
    coverageByLanguage:Object.freeze(coverageByLanguage),details:Object.freeze(details)
  });
}

async function regularFile(path,label) {
  const info=await lstat(path);if(info.isSymbolicLink()||!info.isFile())fail(label+" debe ser archivo regular sin enlace simbólico.");
  if(await realpath(path)!==resolve(path))fail(label+" resuelve fuera de su ruta.");
}
async function loadProjectPackages() {
  const registryPath=resolve(DATA_ROOT,"registry.json");await regularFile(registryPath,"registry.json");
  const registry=JSON.parse(await readFile(registryPath,"utf8"));
  if(registry.registryId!=="OWN-LANGUAGE-PACKS-30"||registry.requiredLanguageCount!==LANGUAGE_COUNT||!Array.isArray(registry.packages)||registry.packages.length!==LANGUAGE_COUNT)fail("El registro debe contener exactamente 30 paquetes.");
  if(new Set(registry.packages.map(x=>x.baseLanguage)).size!==LANGUAGE_COUNT)fail("El registro contiene idiomas duplicados.");
  const packages=[];
  for(const item of registry.packages) {
    const manifestPath=resolve(DATA_ROOT,item.manifestPath);if(!inside(DATA_ROOT,manifestPath))fail("Manifiesto fuera del registro.");
    await regularFile(manifestPath,"manifiesto "+item.baseLanguage);
    const manifest=JSON.parse(await readFile(manifestPath,"utf8")),resources=[];
    for(const resource of manifest.resources.filter(x=>x.family==="punctuation-typography")) {
      if(resource.format!=="jsonl"||typeof resource.relativePath!=="string"||resource.relativePath.startsWith("/")||resource.relativePath.includes("\\")||resource.relativePath.split("/").some(p=>!p||p==="."||p===".."))fail("Ruta/formato inválido: "+resource.resourceId);
      const packageRoot=dirname(manifestPath),filePath=resolve(packageRoot,resource.relativePath);if(!inside(packageRoot,filePath))fail("Recurso fuera del paquete: "+resource.resourceId);
      await regularFile(filePath,"recurso "+resource.resourceId);
      resources.push({resourceId:resource.resourceId,family:resource.family,sha256:resource.sha256,content:await readFile(filePath,"utf8")});
    }
    packages.push({baseLanguage:item.baseLanguage,manifest,resources});
  }
  return packages;
}
async function safeInput(relativePath) {
  const path=resolve(ROOT,relativePath);if(!inside(ROOT,path))fail("La revisión debe estar dentro del área 1.");
  await regularFile(path,"entrada de revisión");return readFile(path,"utf8");
}
async function createTemplate(kit) {
  await mkdir(OUTPUT,{recursive:true});
  const templatePath=resolve(OUTPUT,"review-templates.jsonl"),registryPath=resolve(OUTPUT,"registry.json");
  const expected=[[templatePath,kit.text],[registryPath,JSON.stringify(kit.registry,null,2)+"\n"]],existing=[];
  for(const [path,content] of expected) {
    try { existing.push([path,await readFile(path,"utf8"),content]); }
    catch(error) { if(error?.code!=="ENOENT")throw error;existing.push([path,null,content]); }
  }
  if(existing.every(([,current,content])=>current===content))return "already-current";
  if(existing.some(([,current])=>current!==null))fail("Kit divergente o incompleto; no se sobrescribió.");
  try { for(const [path,,content] of existing)await writeFile(path,content,{flag:"wx",mode:0o600}); }
  catch(error) { await Promise.all(existing.map(([path])=>rm(path,{force:true})));throw error; }
  return "created";
}
async function main() {
  const args=process.argv.slice(2);
  if(!args.length||args.includes("--help")) {
    process.stdout.write("Crear: node scripts/punctuation-review-intake.mjs --create-template\nAuditar: node scripts/punctuation-review-intake.mjs --audit [--reviews ruta] [--rights-reviews ruta]\n");return;
  }
  const options={};
  for(let i=0;i<args.length;i++) {
    const arg=args[i];
    if(arg==="--create-template"||arg==="--audit")options[arg]=true;
    else if(arg==="--reviews"||arg==="--rights-reviews") { if(!args[i+1]||args[i+1].startsWith("--"))fail("Falta valor para "+arg+".");options[arg]=args[++i]; }
    else fail("Argumento desconocido: "+arg);
  }
  if(Boolean(options["--create-template"])===Boolean(options["--audit"]))fail("Selecciona --create-template o --audit.");
  const packages=await loadProjectPackages();
  if(options["--create-template"]) {
    const kit=buildPunctuationReviewKit({packages}),status=await createTemplate(kit);
    process.stdout.write(JSON.stringify({status,languages:kit.registry.sourceLanguageCount,resources:kit.registry.sourceResourceCount,pendingSamples:kit.registry.pendingSampleCount,linguisticReviewSlots:kit.registry.linguisticSlotsRequired,rightsReviewSlots:kit.registry.rightsSlotsRequired,totalReviewSlots:kit.registry.totalReviewSlotsRequired,packageIntegration:false,gData30Effect:"none"},null,2)+"\n");return;
  }
  const reviewsText=options["--reviews"]?await safeInput(options["--reviews"]):"";
  const rightsReviewsText=options["--rights-reviews"]?await safeInput(options["--rights-reviews"]):"";
  process.stdout.write(JSON.stringify(auditPunctuationReviews({packages,reviewsText,rightsReviewsText}),null,2)+"\n");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(error=>{process.stderr.write("Punctuation review intake failed: "+(error instanceof Error?error.message:String(error))+"\n");process.exitCode=1;});
