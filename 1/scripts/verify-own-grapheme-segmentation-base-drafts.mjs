import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, relative, resolve, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

const AREA_ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const DRAFT_ROOT=resolve(AREA_ROOT,"data/own-language-packs/drafts/grapheme-segmentation-base-30-v0.1.0");
const KINDS=["simple-script-run","combining-mark-sequence","script-specific-unit","punctuation-whitespace-probe","emoji-extended-grapheme-probe","mixed-script-probe"];
const FIELDS=["schemaVersion","sampleId","languageCode","languageTag","variantTag","sampleKind","text","candidateClusters","candidateBoundariesUtf16","offsetUnit","clusterCount","authorship","sourcePolicy","reviewStatus","goldStatus","empiricalCorpusStatus","reviewNoteEs"].sort();
function fail(message){throw new Error("[base-grapheme-drafts] "+message);}
function inside(root,candidate){const rel=relative(root,candidate);return rel!==""&&rel!==".."&&!rel.startsWith(".."+sep)&&!isAbsolute(rel);}
function validUtf16(value){for(let i=0;i<value.length;i++){const u=value.charCodeAt(i);if(u>=0xd800&&u<=0xdbff){const low=value.charCodeAt(i+1);if(!(low>=0xdc00&&low<=0xdfff))return false;i++;}else if(u>=0xdc00&&u<=0xdfff)return false;}return true;}
function parseJson(line,label){try{return JSON.parse(line);}catch(error){fail(label+" JSON inválido: "+String(error));}}
function boundariesFor(clusters){const result=[0];let offset=0;for(const x of clusters){offset+=x.length;result.push(offset);}return result;}
export function validateOwnBaseGraphemeDraftText(source,expectedPackages,registry){
 assert.equal(typeof source,"string");assert.ok(Array.isArray(expectedPackages));
 if(registry.schemaVersion!=="0.1.0"||registry.registryId!=="own-grapheme-segmentation-base-drafts-v0.1.0-30"||registry.status!=="unregistered-draft"||registry.candidateFamily!=="grapheme-segmentation"||registry.packageIntegration!==false||registry.goldStatus!=="not-gold"||registry.goldContribution!==0||registry.empiricalCorpusContribution!==0||registry.gData30Effect!=="none"||registry.authorship!=="assistant-authored-original-draft"||registry.sourcePolicy!=="no-third-party-dataset-used"||registry.reviewStatus!=="pending-native-speaker-review"||registry.languageCount!==30||registry.variantCount!==30||registry.samplesPerLanguage!==6||registry.totalSamples!==180||registry.offsetUnit!=="utf16-code-unit"||JSON.stringify(registry.sampleKinds)!==JSON.stringify(KINDS))fail("Registro incompatible o intento de promover borradores.");
 const codes=expectedPackages.map(x=>x.baseLanguage);
 if(codes.length!==30||new Set(codes).size!==30)fail("El registro maestro no contiene exactamente 30 códigos.");
 if(!Array.isArray(registry.languages)||registry.languages.length!==30||JSON.stringify(registry.languages.map(x=>x.languageCode))!==JSON.stringify(codes))fail("Los códigos del borrador no coinciden con registry.json.");
 const lines=source.split("\n");if(lines.at(-1)!=="")fail("JSONL debe terminar con LF.");lines.pop();
 if(lines.length!==180||lines.some(x=>!x))fail("Se requieren exactamente 180 filas no vacías.");
 const rows=lines.map((line,i)=>parseJson(line,"fila "+(i+1))),ids=new Set(),groups=new Map(codes.map(x=>[x,[]])),groupLines=new Map(codes.map(x=>[x,[]]));
 for(let i=0;i<rows.length;i++){
  const row=rows[i],code=codes[Math.floor(i/6)],kind=KINDS[i%6];
  if(!row||typeof row!=="object"||Array.isArray(row)||JSON.stringify(Object.keys(row).sort())!==JSON.stringify(FIELDS))fail("Campos inesperados/faltantes.");
  if(row.schemaVersion!=="0.1.0"||row.languageCode!==code||row.languageTag!==code||row.variantTag!==code||row.sampleKind!==kind)fail("Código, tag o clase fuera de orden en fila "+(i+1)+".");
  if(row.sampleId!==code+"-grapheme-"+String(i%6+1).padStart(3,"0")||ids.has(row.sampleId))fail("ID duplicado/incorrecto.");
  if(typeof row.text!=="string"||!row.text||row.text!==row.text.trim()||!validUtf16(row.text))fail("Texto vacío o UTF-16 inválido.");
  if(!Array.isArray(row.candidateClusters)||row.candidateClusters.length===0||row.candidateClusters.some(x=>typeof x!=="string"||!x||!validUtf16(x))||row.candidateClusters.join("")!==row.text)fail("Clusters no reconstruyen el texto.");
  if(JSON.stringify(row.candidateBoundariesUtf16)!==JSON.stringify(boundariesFor(row.candidateClusters))||row.candidateBoundariesUtf16[0]!==0||row.candidateBoundariesUtf16.at(-1)!==row.text.length)fail("Offsets UTF-16 incorrectos.");
  if(row.offsetUnit!=="utf16-code-unit"||row.clusterCount!==row.candidateClusters.length)fail("Unidad/contador incorrecto.");
  if(row.authorship!=="assistant-authored-original-draft"||row.sourcePolicy!=="no-third-party-dataset-used"||row.reviewStatus!=="pending-native-speaker-review"||row.goldStatus!=="not-gold"||row.empiricalCorpusStatus!=="not-empirical-corpus"||typeof row.reviewNoteEs!=="string"||!row.reviewNoteEs.trim())fail("Procedencia o revisión incorrecta.");
  ids.add(row.sampleId);groups.get(code).push(row);groupLines.get(code).push(lines[i]);
 }
 for(let i=0;i<codes.length;i++){
  const code=codes[i],group=groups.get(code),descriptor=registry.languages[i],subset=groupLines.get(code).join("\n")+"\n";
  if(group.length!==6||descriptor.sampleCount!==6)fail(code+": se requieren seis probes.");
  const size=Buffer.byteLength(subset,"utf8"),digest=createHash("sha256").update(subset).digest("hex");
  if(descriptor.byteLength!==size||descriptor.sha256!==digest)fail(code+": byteLength/SHA-256 del subconjunto no coincide.");
  if(descriptor.reviewStatus!=="pending-native-speaker-review"||descriptor.goldStatus!=="not-gold")fail(code+": estado de revisión inválido.");
 }
 return {rows,byteLength:Buffer.byteLength(source,"utf8")};
}
export async function verifyOwnBaseGraphemeDrafts({areaRoot=AREA_ROOT}={}){
 const root=resolve(areaRoot),draft=resolve(root,"data/own-language-packs/drafts/grapheme-segmentation-base-30-v0.1.0");
 const dataPath=resolve(draft,"samples.jsonl"),registryPath=resolve(draft,"registry.json"),masterPath=resolve(root,"data/own-language-packs/registry.json");
 if(!inside(root,draft)||!inside(draft,dataPath)||!inside(draft,registryPath))fail("Ruta fuera de Área 1.");
 const [dataBytes,registryBytes,masterBytes]=await Promise.all([readFile(dataPath),readFile(registryPath),readFile(masterPath)]);
 const source=new TextDecoder("utf-8",{fatal:true}).decode(dataBytes),registry=parseJson(registryBytes.toString("utf8"),"registry.json"),master=parseJson(masterBytes.toString("utf8"),"registry maestro");
 const checked=validateOwnBaseGraphemeDraftText(source,master.packages,registry),digest=createHash("sha256").update(dataBytes).digest("hex");
 if(dataBytes.byteLength!==registry.dataFileByteLength||digest!==registry.dataFileSha256)fail("byteLength/SHA-256 global no coincide.");
 return {status:"DRAFT_INTEGRITY_VERIFIED",languageCount:30,variantCount:30,sampleCount:180,samplesPerLanguage:6,sampleKinds:KINDS,byteLength:dataBytes.byteLength,sha256:digest,goldContribution:0,empiricalCorpusContribution:0,packageIntegration:false,readyOfflinePackageCount:0,gData30:"BLOCKED"};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){verifyOwnBaseGraphemeDrafts().then(x=>process.stdout.write(JSON.stringify(x,null,2)+"\n")).catch(error=>{process.stderr.write((error instanceof Error?error.message:String(error))+"\n");process.exitCode=1;});}
