import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AREA_ROOT = fileURLToPath(new URL("../", import.meta.url));
const DRAFT_RELATIVE_ROOT = "data/own-language-packs/drafts/punctuation-typography-v0.1.0";
export const EXPECTED_LANGUAGES = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
export const EXPECTED_SAMPLE_TYPES = ["statement","question","quotation","dialogue","number-date","ellipsis"];
const EXPECTED_FIELDS = ["authorship","codePointCount","codePoints","direction","languageTag","noteEs","observedScripts","rightsReviewStatus","reviewStatus","sampleId","sampleType","schemaVersion","sourcePolicy","text","variantTag"].sort();

function fail(message) { throw new Error("[punctuation-typography-drafts] " + message); }
function parseJson(text,label) { try { return JSON.parse(text); } catch (error) { fail(label + " no contiene JSON válido: " + (error instanceof Error ? error.message : String(error))); } }
function isInside(root,candidate) { const rel=candidate.slice(root.length); return candidate!==root && rel.startsWith(sep); }
function codePoints(text) { return Array.from(text,ch=>"U+"+ch.codePointAt(0).toString(16).toUpperCase().padStart(4,"0")); }
function gitBlobSha1(bytes) { const header=Buffer.from("blob "+bytes.byteLength+"\0","utf8"); return createHash("sha1").update(header).update(bytes).digest("hex"); }

export async function verifyPunctuationTypographyDrafts({areaRoot=AREA_ROOT}={}) {
 const root=resolve(areaRoot),draftRoot=resolve(root,DRAFT_RELATIVE_ROOT);
 if(!isInside(root,draftRoot))fail("La ruta de borradores sale de Área 1.");
 const registry=parseJson(await readFile(resolve(draftRoot,"registry.json"),"utf8"),"registry.json");
 if(registry.schemaVersion!=="1.0.0"||registry.registryId!=="own-punctuation-typography-draft-v0.1.0-30-languages")fail("Versión o ID de registro incorrectos.");
 if(registry.status!=="staged-pending-review"||registry.candidateFamily!=="punctuation-typography"||
    registry.packageIntegration!==true||registry.runtimeIntegration!==false||
    registry.registeredFamilyResourceCount!==30||registry.registeredSampleCount!==180||
    registry.approvedSampleCount!==0||registry.readyOfflinePackageCount!==0) {
  fail("El lote debe estar registrado únicamente como recurso pendiente y fuera del runtime.");
 }
 if(registry.sourcePolicy!=="no-third-party-dataset-used"||registry.authorship!=="assistant-generated-original-sample"||registry.reviewStatus!=="pending-native-speaker-review"||registry.rightsReviewStatus!=="pending-formal-human-confirmation")fail("Procedencia, revisión o estado de derechos incorrectos.");
 if(registry.languageCount!==30||registry.samplesPerLanguage!==6||registry.totalSamples!==180||registry.totalFiles!==1||registry.gateGData30Effect!=="none")fail("Contadores o efecto sobre G-DATA-30 incorrectos.");
 if(JSON.stringify(registry.languageOrder)!==JSON.stringify(EXPECTED_LANGUAGES)||JSON.stringify(registry.sampleTypes)!==JSON.stringify(EXPECTED_SAMPLE_TYPES))fail("Lista oficial o tipos de muestra alterados.");
 if(!Array.isArray(registry.languages)||registry.languages.length!==30||JSON.stringify(registry.languages.map(x=>x.languageTag))!==JSON.stringify(EXPECTED_LANGUAGES))fail("Fichas de idiomas incompletas o fuera de orden.");
 const dataPath=resolve(draftRoot,registry.dataFile);
 if(!isInside(draftRoot,dataPath))fail("Ruta de datos fuera del directorio de borradores.");
 const bytes=await readFile(dataPath);
 if(bytes.byteLength!==registry.dataFileByteLength)fail("byteLength del archivo general no coincide.");
 const digest=createHash("sha256").update(bytes).digest("hex");
 if(digest!==registry.dataFileSha256)fail("SHA-256 general no coincide.");
 const blobSha=gitBlobSha1(bytes);
 if(blobSha!==registry.gitBlobSha1)fail("Git blob SHA-1 no coincide.");
 let source;try{source=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail("samples.jsonl no es UTF-8 válido.");}
 if(!source.endsWith("\n"))fail("samples.jsonl debe terminar en salto de línea.");
 const lines=source.slice(0,-1).split("\n");
 if(lines.length!==180||lines.some(line=>line.length===0))fail("Se esperaban exactamente 180 líneas JSONL no vacías.");
 let total=0,offset=0,packageRegisteredCount=0,registeredSampleCount=0;const perLanguage=[];
 for(const meta of registry.languages){
  const code=meta.languageTag;
  if(meta.variantTag!==code||meta.sampleCount!==6||meta.reviewStatus!=="pending-native-speaker-review"||meta.rightsReviewStatus!=="pending-formal-human-confirmation")fail(code+": estado/tag incorrecto.");
  if(!Array.isArray(meta.observedScripts)||meta.observedScripts.length===0||!["ltr","rtl"].includes(meta.direction)||!Array.isArray(meta.sampleIds)||meta.sampleIds.length!==6)fail(code+": metadata incompleta.");
  const languageLines=lines.slice(offset,offset+6);
  if(languageLines.length!==6)fail(code+": faltan líneas.");
  const parsed=languageLines.map((line,index)=>parseJson(line,code+" línea "+(index+1)));
  const ids=new Set(),sampleTypes=new Set();
  for(let i=0;i<parsed.length;i++){
   const row=parsed[i];
   if(JSON.stringify(Object.keys(row).sort())!==JSON.stringify(EXPECTED_FIELDS))fail(code+": campos inesperados en fila "+(i+1)+".");
   if(row.schemaVersion!=="1.0.0"||row.languageTag!==code||row.variantTag!==code)fail(code+": idioma/variante incorrectos.");
   if(JSON.stringify(row.observedScripts)!==JSON.stringify(meta.observedScripts)||row.direction!==meta.direction)fail(code+": escritura/dirección no coincide.");
   if(row.sampleType!==EXPECTED_SAMPLE_TYPES[i])fail(code+": orden de muestra incorrecto.");
   const expectedId=code+"-punct-"+String(i+1).padStart(3,"0");
   if(row.sampleId!==expectedId||ids.has(row.sampleId))fail(code+": ID ausente o duplicado.");
   if(typeof row.text!=="string"||!row.text.trim()||typeof row.noteEs!=="string"||!row.noteEs.trim())fail(code+": texto/nota vacíos.");
   if(row.authorship!=="assistant-generated-original-sample"||row.sourcePolicy!=="no-third-party-dataset-used"||row.reviewStatus!=="pending-native-speaker-review"||row.rightsReviewStatus!=="pending-formal-human-confirmation")fail(code+": marcas de procedencia o revisión alteradas.");
   const derived=codePoints(row.text);
   if(row.codePointCount!==derived.length||JSON.stringify(row.codePoints)!==JSON.stringify(derived))fail(code+": puntos de código incorrectos.");
   ids.add(row.sampleId);sampleTypes.add(row.sampleType);
  }
  if(sampleTypes.size!==6||EXPECTED_SAMPLE_TYPES.some(x=>!sampleTypes.has(x)))fail(code+": tipos de muestra incompletos.");
  if(JSON.stringify([...ids])!==JSON.stringify(meta.sampleIds))fail(code+": sampleIds no coinciden con índice.");
  const languageBytes=Buffer.from(languageLines.join("\n")+"\n","utf8");
  const languageSha=createHash("sha256").update(languageBytes).digest("hex");
  if(languageBytes.byteLength!==meta.byteLength||languageSha!==meta.sha256)fail(code+": SHA-256 o byteLength del subflujo no coincide.");

  const packageRoot=resolve(root,"data/own-language-packs/packages",code);
  if(!isInside(root,packageRoot))fail(code+": ruta del paquete fuera de Área 1.");
  const packageManifest=parseJson(await readFile(resolve(packageRoot,"manifest.json"),"utf8"),code+" manifest.json");
  if(packageManifest.schemaVersion!=="1.0.0"||packageManifest.baseLanguage!==code||
     packageManifest.ownerReference!=="project"||packageManifest.packageVersion!=="0.0.4"||
     !Array.isArray(packageManifest.resources))fail(code+": manifiesto activo incompatible con el staging v0.1.0.");
  const registered=packageManifest.resources.filter(resource=>resource&&resource.family===registry.candidateFamily);
  if(registered.length!==1)fail(code+": debe existir exactamente un recurso punctuation-typography registrado.");
  const resource=registered[0];
  const expectedResourceId="own-"+code+"-punctuation-typography-0.1.0";
  const expectedRelativePath="resources/"+expectedResourceId+".jsonl";
  if(resource.resourceId!==expectedResourceId||resource.relativePath!==expectedRelativePath||
     resource.format!=="jsonl"||resource.languageTag!==code||
     JSON.stringify(resource.variantTags)!==JSON.stringify([code])||
     JSON.stringify(resource.observedScripts)!==JSON.stringify(meta.observedScripts)||
     resource.direction!==meta.direction||resource.byteLength!==meta.byteLength||
     resource.sha256!==meta.sha256||resource.origin!=="project-authored"||
     resource.rightsHolderReference!=="project"||resource.privacyStatus!=="non-personal"||
     resource.review?.status!=="pending"||
     !Array.isArray(resource.review.reviewerReferences)||resource.review.reviewerReferences.length!==0||
     typeof resource.review.evidenceReference!=="string"||!resource.review.evidenceReference.startsWith("pending:")) {
    fail(code+": metadata del recurso registrado no coincide o no conserva revisión pendiente.");
  }
  const packageAssetPath=resolve(packageRoot,resource.relativePath);
  if(!isInside(packageRoot,packageAssetPath))fail(code+": recurso registrado fuera de la carpeta del paquete.");
  const packageAssetBytes=await readFile(packageAssetPath);
  const packageAssetSha=createHash("sha256").update(packageAssetBytes).digest("hex");
  if(packageAssetBytes.byteLength!==languageBytes.byteLength||packageAssetSha!==languageSha||
     !packageAssetBytes.equals(languageBytes)) {
    fail(code+": copia del paquete difiere del lote original o su SHA-256 no coincide.");
  }

  packageRegisteredCount+=1;
  registeredSampleCount+=parsed.length;
  perLanguage.push({
    language:code,sampleCount:6,byteLength:languageBytes.byteLength,sha256:languageSha,
    status:"package-integrity-verified-pending-review",
    packageVersion:packageManifest.packageVersion,resourceId:resource.resourceId,
    reviewStatus:meta.reviewStatus,rightsReviewStatus:meta.rightsReviewStatus,
    runtimeIntegrated:false
  });
  total+=parsed.length;offset+=6;
 }
 if(offset!==lines.length||total!==registry.totalSamples)fail("El total no coincide.");
 return {
  status:"STAGED_PENDING_REVIEW",languageCount:30,sampleCount:180,samplesPerLanguage:6,
  packageRegisteredCount,registeredSampleCount,approvedSampleCount:0,
  runtimeIntegratedSampleCount:0,empiricalCorpusContribution:0,readyOfflinePackageCount:0,
  gData30:"BLOCKED",gateEffect:"none",runtimeEffect:"none",
  dataFileSha256:digest,gitBlobSha1:blobSha,languages:perLanguage
 };
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){verifyPunctuationTypographyDrafts().then(result=>process.stdout.write(JSON.stringify(result,null,2)+"\n")).catch(error=>{process.stderr.write((error instanceof Error?error.message:String(error))+"\n");process.exitCode=1;});}
