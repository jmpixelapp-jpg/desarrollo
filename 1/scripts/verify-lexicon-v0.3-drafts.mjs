import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { validateLanguageLexiconJsonl, validateLanguageLexiconCollection } from "../dist/language-lexicon-jsonl.js";
const DEFAULT_ROOT=fileURLToPath(new URL("../data/own-language-packs/",import.meta.url));
const LANGUAGES=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const CONCEPTS=["BREAD","MILK","EGG","SALT","SUGAR","FRUIT","VEGETABLE","MEAT","CLOTHING","SHOE","TABLE","CHAIR","BED","KITCHEN","SCHOOL","TEACHER","STUDENT","DOCTOR","MARKET","MONEY","MORNING","EVENING","WEEK","MONTH","YEAR","TODAY","TOMORROW","YESTERDAY","LOVE","FEAR","ANGER","HOPE"];
const NL=String.fromCharCode(10);
function fail(message){throw new Error("[lexicon-v0.3.0-drafts] "+message);}
function json(text,label){try{return JSON.parse(text);}catch(e){fail(label+" JSON inválido: "+(e instanceof Error?e.message:String(e)));}}
function jsonl(bytes,label){let text;try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail(label+" no es UTF-8 válido.");}if(!text.endsWith(NL))fail(label+" debe terminar con salto de línea.");const lines=text.slice(0,-1).split(NL);if(lines.some(x=>!x.trim()))fail(label+" contiene líneas vacías.");return lines.map((x,i)=>json(x,label+" línea "+(i+1)));}
function inside(root,path){return path!==root&&path.slice(root.length).startsWith(sep);}
function gitBlobSha1(bytes){return createHash("sha1").update("blob "+bytes.byteLength+String.fromCharCode(0),"utf8").update(bytes).digest("hex");}
async function activeRows(packageRoot,resource,count){const root=resolve(packageRoot),path=resolve(root,resource.relativePath);if(!inside(root,path))fail("Ruta de recurso activa inválida: "+resource.resourceId);const bytes=await readFile(path);if(bytes.byteLength!==resource.byteLength)fail("byteLength activo incorrecto: "+resource.resourceId);if(createHash("sha256").update(bytes).digest("hex")!==resource.sha256)fail("SHA-256 activo incorrecto: "+resource.resourceId);const rows=jsonl(bytes,resource.resourceId);if(rows.length!==count)fail("Recuento activo incorrecto: "+resource.resourceId);return rows;}
export async function verifyLexiconV030Drafts({packageRoot=DEFAULT_ROOT}={}){
 const root=resolve(packageRoot),index=json(await readFile(join(root,"drafts","lexicon-v0.3.0","registry.json"),"utf8"),"registry");
 if(index.schemaVersion!=="1.0.0"||index.registryId!=="own-lexicon-draft-v0.3.0-30-languages"||index.status!=="unregistered-draft"||index.packageIntegration!==false)fail("Registro o estado de integración incorrectos.");
 if(index.hashPolicy?.pinnedIdentity!=="git-blob-sha1"||index.hashPolicy?.runtimeDigest!=="sha256")fail("Política de hash incorrecta.");
 if(index.sourcePolicy!=="no-third-party-dataset-used"||index.authorship!=="assistant-generated-original-draft"||index.reviewStatus!=="pending-native-speaker-review")fail("Procedencia/revisión incorrecta.");
 if(index.languageCount!==30||index.entriesPerLanguage!==32||index.totalEntries!==960||index.totalFiles!==30||!Array.isArray(index.entries)||index.entries.length!==30)fail("Totales de índice incorrectos.");
 const byCode=new Map();for(const item of index.entries){if(!LANGUAGES.includes(item.languageTag)||byCode.has(item.languageTag))fail("Idioma duplicado/desconocido.");byCode.set(item.languageTag,item);}
 let drafts=0,active=0,activeResources=0,activeDraftConceptOverlapCount=0;
 for(const code of LANGUAGES){
  const item=byCode.get(code),relative="packages/"+code+"/drafts/own-expanded-lexicon-0.3.0.jsonl";
  if(!item||item.variantTag!==code||item.relativePath!==relative||item.entryCount!==32||item.packageManifestReference!==false||!/^[a-f0-9]{40}$/.test(item.gitBlobSha1))fail(code+": entrada del índice inválida.");
  const path=resolve(root,item.relativePath);if(!inside(root,path))fail(code+": ruta del borrador fuera de la raíz.");
  const bytes=await readFile(path);if(bytes.byteLength!==item.byteLength)fail(code+": byteLength no coincide.");
  if(gitBlobSha1(bytes)!==item.gitBlobSha1)fail(code+": Git blob SHA-1 no coincide.");
  const sha256=createHash("sha256").update(bytes).digest("hex");if(!/^[a-f0-9]{64}$/.test(sha256))fail(code+": SHA-256 runtime inválido.");
  const rows=jsonl(bytes,item.relativePath);if(rows.length!==32)fail(code+": se esperaban 32 filas.");
  const draftValidation=validateLanguageLexiconJsonl({text:rows.map(row=>JSON.stringify(row)).join(NL)+NL,baseLanguage:code,targetVariantTags:[code]});
  if(draftValidation.status!=="valid")fail(code+": borrador no supera el contrato léxico JSONL: "+draftValidation.error.code);
  const concepts=new Set();
  for(const row of rows){if(row.schemaVersion!=="1.0.0"||row.languageTag!==code||row.variantTag!==code)fail(code+": tag o esquema incorrecto.");if(!CONCEPTS.includes(row.conceptId)||concepts.has(row.conceptId))fail(code+": concepto inválido/duplicado.");concepts.add(row.conceptId);if(row.entryId!==code+"-"+row.conceptId.toLowerCase()+"-003")fail(code+": entryId incorrecto.");if(typeof row.lemma!=="string"||!row.lemma||typeof row.glossEs!=="string"||!row.glossEs||typeof row.definitionEs!=="string"||!row.definitionEs)fail(code+": contenido léxico incompleto.");if(row.authorship!=="assistant-generated-original-draft"||row.sourcePolicy!=="no-third-party-dataset-used"||row.reviewStatus!=="pending-native-speaker-review")fail(code+": marcas del borrador incorrectas.");}
  if(concepts.size!==32||CONCEPTS.some(x=>!concepts.has(x)))fail(code+": faltan conceptos.");drafts+=rows.length;
  const manifest=json(await readFile(join(root,"packages",code,"manifest.json"),"utf8"),code+"/manifest");if(manifest.packageVersion!=="0.0.4"||!Array.isArray(manifest.resources)||manifest.resources.length!==4)fail(code+": manifiesto activo incorrecto.");
  if(manifest.resources.some(x=>x.resourceId==="own-"+code+"-lexicon-expanded-0.3.0"||x.relativePath==="drafts/own-expanded-lexicon-0.3.0.jsonl"))fail(code+": borrador registrado por error.");
  const punctuation=manifest.resources.filter(x=>x.family==="punctuation-typography");
  if(punctuation.length!==1||punctuation[0].review?.status!=="pending"||
     punctuation[0].languageTag!==code||JSON.stringify(punctuation[0].variantTags)!==JSON.stringify([code])||
     punctuation[0].runtimeIntegrated===true)fail(code+": recurso tipográfico pendiente incorrecto.");
  const lexicons=manifest.resources.filter(x=>x.family==="lexicon");if(lexicons.length!==2)fail(code+": cantidad de recursos léxicos activos incorrecta.");let activeForCode=0;
  const activeGroups=[];
  for(const resource of lexicons){
   const activeRowsForResource=await activeRows(join(root,"packages",code),resource,resource.resourceId.includes("core")?16:32);
   const activeValidation=validateLanguageLexiconJsonl({text:activeRowsForResource.map(row=>JSON.stringify(row)).join(NL)+NL,baseLanguage:code,targetVariantTags:resource.variantTags});
   if(activeValidation.status!=="valid")fail(code+": recurso activo "+resource.resourceId+" no supera contrato léxico: "+activeValidation.error.code);
   activeForCode+=activeRowsForResource.length;
   activeGroups.push({resourceId:resource.resourceId,entries:activeValidation.entries});
  }
  const activeCollection=validateLanguageLexiconCollection(activeGroups);
  if(activeCollection.status!=="valid")fail(code+": recursos léxicos activos duplicados: "+activeCollection.error.code);
  const activeConcepts=new Set(activeGroups.flatMap(group=>group.entries.map(entry=>entry.conceptId)));
  for(const entry of draftValidation.status==="valid"?draftValidation.entries:[]){
   if(activeConcepts.has(entry.conceptId)){activeDraftConceptOverlapCount++;fail(code+": solapamiento de conceptId del borrador con léxico activo: "+entry.conceptId);}
  }
  if(activeForCode!==48)fail(code+": se esperaban 48 filas activas; observadas "+activeForCode+".");active+=activeForCode;activeResources+=lexicons.length;
 }
 if(drafts!==960||active!==1440||activeResources!==60)fail("Totales agregados incorrectos.");
 return {status:"verified-unregistered-draft",languageCount:30,draftFileCount:30,draftEntryCount:drafts,activeLexiconResourceCount:activeResources,activeLexiconEntryCount:active,activeDraftConceptOverlapCount,packageManifestVersion:"0.0.4",packageIntegration:false,punctuationResourceCount:30,punctuationReviewStatus:"pending"};
}
async function main(){const result=await verifyLexiconV030Drafts();if(process.argv.includes("--json"))console.log(JSON.stringify(result,null,2));else console.log("Verificados 30 borradores / 960 filas; activos: 1.440 filas en 60 recursos.");}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(error=>{console.error(error instanceof Error?error.message:String(error));process.exitCode=1;});
