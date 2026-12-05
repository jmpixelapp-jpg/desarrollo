#!/usr/bin/env node
/**
 * Prepara un workspace privado, vacío y reversible para recibir corpus propio.
 * No genera documentos, no escribe contenido narrativo y nunca sobrescribe archivos.
 */
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DEFAULT_SOURCE_CORPUS_TARGET_CATALOG, loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { EMPTY_CREATOR_TRUST_STORE, CREATOR_TRUST_STORE_RELATIVE_PATH } from "./human-authorship-attestation.mjs";

const SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));
const DEFAULT_AREA1_ROOT = resolve(SCRIPT_DIRECTORY, "../../1");
const DEFAULT_TARGET_CATALOG = DEFAULT_SOURCE_CORPUS_TARGET_CATALOG;
const DEFAULT_WORKSPACE = resolve(SCRIPT_DIRECTORY, "../.private-source-intake-v2");
const LANGUAGE_CODES = Object.freeze([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);
const FAMILIES = Object.freeze(["literary-corpus","dialogue-corpus"]);
const WORKSPACE_ID = "motor-literario/original-source-intake-workspace";
const WORKSPACE_VERSION = "0.2.0";

function isWithin(root,candidate) {
  const path=relative(root,candidate);
  return path==="" || (path!==".." && !path.startsWith(".."+sep) && !isAbsolute(path));
}
function safeRelativePath(value,label) {
  if(typeof value!=="string"||value.length===0||value.includes("\\")||value.includes(":")||
     value.split("/").some(part=>part===""||part==="."||part==="..")) {
    throw new Error(label+" no es una ruta relativa segura.");
  }
  return value;
}
async function readFileStrict(root,relativePath,label,maxBytes=2*1024*1024) {
  safeRelativePath(relativePath,label);
  const rootReal=await realpath(root);
  const path=resolve(rootReal,relativePath);
  if(!isWithin(rootReal,path)) throw new Error(label+" sale de la raíz permitida.");
  const info=await lstat(path,{bigint:true});
  if(info.isSymbolicLink()||!info.isFile()||info.size<=0n||info.size>BigInt(maxBytes)) {
    throw new Error(label+" debe ser un archivo regular no vacío dentro del límite.");
  }
  const real=await realpath(path);
  if(!isWithin(rootReal,real)) throw new Error(label+" resuelve fuera de la raíz permitida.");
  const bytes=await readFile(path);
  let text;
  try { text=new TextDecoder("utf-8",{fatal:true}).decode(bytes); }
  catch { throw new Error(label+" no contiene UTF-8 válido."); }
  if(text.startsWith("\uFEFF")) throw new Error(label+" no admite BOM UTF-8.");
  return {bytes,text};
}
function parseJson(text,label) {
  try { return JSON.parse(text); }
  catch { throw new Error(label+" no contiene JSON válido."); }
}
async function loadArea1Catalog(area1Root) {
  const registryFile=await readFileStrict(area1Root,"data/own-language-packs/registry.json","registro maestro Área 1");
  const registry=parseJson(registryFile.text,"registro maestro Área 1");
  if(registry?.schemaVersion!=="1.0.0"||registry?.registryId!=="OWN-LANGUAGE-PACKS-30"||
     registry?.requiredLanguageCount!==30||!Array.isArray(registry.packages)||registry.packages.length!==30) {
    throw new Error("El registro maestro de Área 1 no contiene exactamente 30 paquetes.");
  }
  const packages=new Map();
  for(const item of registry.packages) {
    const code=item?.baseLanguage;
    if(!LANGUAGE_CODES.includes(code)||packages.has(code)) throw new Error("El registro maestro contiene un idioma inválido o duplicado.");
    const manifestPath=safeRelativePath(item.manifestPath,"manifestPath");
    const file=await readFileStrict(area1Root,"data/own-language-packs/"+manifestPath,"manifiesto "+code);
    const manifest=parseJson(file.text,"manifiesto "+code);
    if(manifest?.baseLanguage!==code||!Array.isArray(manifest.targetVariantTags)||
       manifest.targetVariantTags.length===0||manifest.targetVariantTags.some(tag=>
         typeof tag!=="string"||tag.trim()!==tag||tag.length>128||tag.split("-")[0].toLowerCase()!==code)) {
      throw new Error("El manifiesto de "+code+" no declara tags BCP 47 válidos.");
    }
    if(new Set(manifest.targetVariantTags.map(tag=>tag.toLowerCase())).size!==manifest.targetVariantTags.length) {
      throw new Error("El manifiesto de "+code+" contiene tags duplicados.");
    }
    packages.set(code,{baseLanguage:code,manifestPath,targetVariantTags:[...manifest.targetVariantTags]});
  }
  if(packages.size!==30) throw new Error("No se pudieron cargar los 30 manifiestos.");
  const targets=[];
  for(const code of LANGUAGE_CODES) {
    const item=packages.get(code);
    if(!item) throw new Error("Falta el paquete requerido: "+code+".");
    for(const tag of item.targetVariantTags) targets.push({
      baseLanguage:code,languageTag:tag,manifestPath:item.manifestPath
    });
  }
  const unique=new Set(targets.map(item=>item.languageTag.toLowerCase()));
  if(unique.size!==targets.length||targets.length!==97) {
    throw new Error("El workspace espera exactamente los 97 tags únicos actuales; encontrados "+targets.length+".");
  }
  return Object.freeze({
    baseLanguageCount:packages.size,
    targetVariantCount:targets.length,
    packages:Object.freeze(LANGUAGE_CODES.map(code=>Object.freeze(packages.get(code)))),
    targets:Object.freeze(targets.map(item=>Object.freeze(item)))
  });
}
function createResourceTemplate(target,family) {
  return {
    resourceId:"REEMPLAZAR_ID_UNICO_DEL_RECURSO",
    family,
    relativePath:"corpora/"+target.languageTag+"/"+family+".jsonl",
    format:"jsonl",
    byteLength:null,
    sha256:null,
    languageTag:target.languageTag,
    variantTags:[target.languageTag],
    observedScripts:[],
    direction:null,
    origin:"project-authored",
    rightsHolderReference:"project",
    rightsGrantReference:null,
    creatorReference:null,
    sourceReference:null,
    createdAt:null,
    privacyStatus:null,
    authorshipDeclaration:{
      schemaVersion:"1.0.0",
      classification:null,
      humanAuthored:null,
      aiAssistance:null,
      creatorReference:null,
      declarationReference:null,
      declaredAt:null,
      signature:{
        algorithm:"Ed25519",
        keyId:null,
        valueBase64:null
      }
    },
    review:{
      status:"pending",
      reviewerReferences:[],
      evidenceReference:null
    }
  };
}
function createReadme() {
  return [
    "# Recepción privada de originales — Área 2",
    "",
    "Este directorio es un staging local. Los archivos de manuscritos no se suben al repositorio.",
    "El generador crea carpetas y plantillas vacías; no crea, traduce, completa ni inventa corpus.",
    "",
    "## Cobertura preparada",
    "",
    "- 30 idiomas base y 97 tags tomados del catálogo propio y versionado de Área 2.",
    "- Dos familias separadas por tag: literary-corpus y dialogue-corpus.",
    "- 194 espacios de recepción vacíos. Un archivo documents.jsonl de cero bytes significa NOT RECEIVED.",
    "",
    "## Cómo completar un espacio",
    "",
    "1. Un autor interno crea un documento original en el idioma y variante indicados; no se acepta traducción de obras ajenas ni texto de terceros.",
    "2. Edita resource.json copiando resource.template.json y completa bytes, SHA-256, escritura, dirección, creador, obra original, derechos, privacidad y revisión.",
    "3. Completa authorshipDeclaration con schemaVersion=1.0.0, classification=human-original, humanAuthored=true, aiAssistance=none, creatorReference coincidente con el recurso, declarationReference interno y declaredAt ISO-8601.",
    "4. Añade una línea JSON por documento original a documents.jsonl, sin normalizar ni traducir el texto.",
    "5. El documento declara sourceOrigin=original, recordKind=single-language y goldBaseLanguages=[idioma base].",
    "6. Cada fila debe acreditar rightsBasis=author-owned, rightsStatus=approved, privacyStatus=approved y sus referencias internas.",
    "7. Para cada tag/familia se exigen como mínimo tres documentos, tres fuentes, dos titulares internos, dos géneros y las particiones development, validation y test.",
    "8. Cada documentId debe ser único globalmente en los 194 slots. Una misma sourceId no puede cruzar particiones. No se permite duplicar el texto dentro del mismo tag ni entre literatura y diálogo.",
    "",
    "## Campos JSONL comunes",
    "",
    "schemaVersion, documentId, variantTag, script, direction, genre, sourceId, sourceOwnerId, rightsGrantReference, partition, text, sourceOrigin, recordKind, goldBaseLanguages, rightsBasis, dataClassification, piiDisposition, sourceAvailable, rightsStatus, rightsReviewReference, privacyStatus, privacyReviewReference, goldReviewStatus y goldAdjudicated.",
    "",
    "En dialogue-corpus se añade turnCount (mínimo 2). No se añaden campos gold adjudicados a literary/dialogue.",
    "",
    "Valores de origen: sourceOrigin=original, recordKind=single-language, rightsBasis=author-owned, sourceAvailable=true, rightsStatus=approved, privacyStatus=approved, goldReviewStatus=pending y goldAdjudicated=false.",
    "",
    "## Firma de autoría y registro local de confianza",
    "",
    "La declaración authorshipDeclaration debe incluir una firma Ed25519 del payload exacto de sus siete campos, con signature.algorithm=Ed25519, signature.keyId y signature.valueBase64.",
    "El registro authority/creator-trust-store.json contiene únicamente claves públicas aprobadas por el responsable del proyecto. Su plantilla comienza vacía; el responsable incorpora cada clave tras verificar la asociación keyId/creatorReference por un canal independiente.",
    "Nunca introducir claves privadas en el workspace, repositorio o informe. El autor firma localmente fuera del proyecto y comparte solo su clave pública y la declaración firmada.",
    "La firma prueba posesión de una clave previamente confiada y la integridad de la declaración; por sí sola no prueba identidad civil, humanidad del autor ni competencia lingüística.",
    "",
    "resource.review inicia en pending. La aprobación exige dos revisores independientes y evidencia de revisión. Las firmas de revisión son una etapa adicional separada de la firma de autoría.",
    "",
    "## Auditoría previa",
    "",
    "Desde la raíz del repositorio: npm --prefix 2 run audit:original-intake -- --project-id ID --workspace 2/.private-source-intake-v2",
    "",
    "El preflight comprueba UTF-8, bytes, SHA-256, esquema, cobertura, extracción y firma de autoría contra el registro local de claves públicas; no autentica identidad humana ni revisiones ni admite recursos al producto.",
    "Área 2 puede preparar y auditar originales sin leer ni modificar Área 1. La aprobación y las firmas siguen siendo controles separados; no se crean autores, revisores, permisos ni firmas automáticamente.",
    "",
    "## Prohibiciones y privacidad",
    "",
    "No incluir textos asistidos por IA como si fueran humanos. No usar corpus, obras, traducciones, ejemplos, licencias ni fuentes de terceros. No guardar claves privadas, contratos ni datos personales aquí.",
    "No registrar plantillas vacías en manifest.resources. No promover material pending a corpus aprobado o gold. No cambia G-DATA-30, G-EXTRACT-30 ni la puerta de interpretación."
  ].join("\n")+"\n";
}
async function ensureDirectory(root,relativePath) {
  const safe=safeRelativePath(relativePath,"directorio generado");
  const path=resolve(root,safe);
  if(!isWithin(root,path)) throw new Error("El directorio generado sale del workspace.");
  let existed=true;
  try { await lstat(path,{bigint:true}); }
  catch(error) { if(error?.code==="ENOENT")existed=false; else throw error; }
  await mkdir(path,{recursive:true});
  const info=await lstat(path,{bigint:true});
  const real=await realpath(path);
  if(info.isSymbolicLink()||!info.isDirectory()||!isWithin(root,real)) {
    throw new Error("Directorio inseguro en el workspace: "+relativePath+".");
  }
  return existed?"preserved":"created";
}
async function ensureNewFile(root,relativePath,content) {
  const safe=safeRelativePath(relativePath,"archivo generado");
  const path=resolve(root,safe);
  if(!isWithin(root,path)) throw new Error("El archivo generado sale del workspace.");
  try {
    const info=await lstat(path,{bigint:true});
    const real=await realpath(path);
    if(info.isSymbolicLink()||!info.isFile()||!isWithin(root,real)) {
      throw new Error("Archivo existente inseguro: "+relativePath+".");
    }
    return "preserved";
  } catch(error) {
    if(error?.code!=="ENOENT") throw error;
  }
  await mkdir(dirname(path),{recursive:true});
  await writeFile(path,content,{encoding:"utf8",flag:"wx",mode:0o600});
  return "created";
}
function canonicalPlan(catalog) {
  const targets=catalog.targets.map(target=>({
    baseLanguage:target.baseLanguage,
    languageTag:target.languageTag,
    manifestPath:target.manifestPath,
    families:FAMILIES.map(family=>({
      family,
      documentsPath:"targets/"+target.languageTag+"/"+family+"/documents.jsonl",
      resourcePath:"targets/"+target.languageTag+"/"+family+"/resource.json",
      resourceTemplatePath:"targets/"+target.languageTag+"/"+family+"/resource.template.json",
      status:"awaiting-original-source"
    }))
  }));
  return {
    workspaceId:WORKSPACE_ID,
    schemaVersion:WORKSPACE_VERSION,
    status:"template-only-not-data",
    createdAt:new Date().toISOString(),
    baseLanguageCount:catalog.baseLanguageCount,
    targetVariantCount:catalog.targetVariantCount,
    familyCount:FAMILIES.length,
    slotCount:targets.length*FAMILIES.length,
    targets
  };
}
function assertExistingPlan(existing,expected) {
  if(existing?.workspaceId!==WORKSPACE_ID||existing?.schemaVersion!==WORKSPACE_VERSION||
     existing?.baseLanguageCount!==expected.baseLanguageCount||
     existing?.targetVariantCount!==expected.targetVariantCount||
     existing?.slotCount!==expected.slotCount||
     !Array.isArray(existing.targets)||existing.targets.length!==expected.targets.length) {
    throw new Error("El workspace existente no coincide con la versión/cobertura actual; no se sobrescribió.");
  }
  const old=existing.targets.map(item=>item.languageTag+"|"+item.baseLanguage).sort();
  const fresh=expected.targets.map(item=>item.languageTag+"|"+item.baseLanguage).sort();
  if(JSON.stringify(old)!==JSON.stringify(fresh)) throw new Error("Los tags del catálogo vigente cambiaron; workspace preservado.");
  for(const target of existing.targets) {
    const expectedTarget=expected.targets.find(item=>item.languageTag===target.languageTag);
    if(!expectedTarget||!Array.isArray(target.families)||
       JSON.stringify(target.families.map(item=>item.family).sort())!==JSON.stringify([...FAMILIES].sort())) {
      throw new Error("El plan existente contiene una estructura de familias inesperada; workspace preservado.");
    }
  }
}
export async function prepareOriginalSourceIntake({area1Root=null,catalogPath=DEFAULT_TARGET_CATALOG,workspace=DEFAULT_WORKSPACE}={}) {
  const catalog=area1Root?await loadArea1Catalog(await realpath(resolve(area1Root))):await loadArea2SourceCorpusTargetCatalog(catalogPath);
  const workspacePath=resolve(workspace);
  await mkdir(workspacePath,{recursive:true});
  const workspaceInfo=await lstat(workspacePath,{bigint:true});
  const workspaceReal=await realpath(workspacePath);
  if(workspaceInfo.isSymbolicLink()||!workspaceInfo.isDirectory()) throw new Error("workspace debe ser un directorio real, no simbólico.");
  const plan=canonicalPlan(catalog);
  const planPath=resolve(workspaceReal,"intake-plan.json");
  let existingPlan=null;
  try {
    const planInfo=await lstat(planPath,{bigint:true});
    if(planInfo.isSymbolicLink()||!planInfo.isFile()) throw new Error("intake-plan.json existente no es un archivo regular.");
    const bytes=await readFile(planPath);
    existingPlan=parseJson(new TextDecoder("utf-8",{fatal:true}).decode(bytes),"intake-plan.json existente");
    assertExistingPlan(existingPlan,plan);
  } catch(error) {
    if(error?.code!=="ENOENT") throw error;
    const contents=await readdir(workspaceReal);
    if(contents.length>0) throw new Error("El workspace ya contiene archivos y no tiene intake-plan.json; se preservó sin cambios.");
    await writeFile(planPath,JSON.stringify(plan,null,2)+"\n",{encoding:"utf8",flag:"wx",mode:0o600});
  }
  const counts={slotDirectoriesCreated:0,documentFilesCreated:0,metadataTemplatesCreated:0,authorityFilesCreated:0,filesPreserved:0};
  for(const target of catalog.targets) {
    for(const family of FAMILIES) {
      const prefix="targets/"+target.languageTag+"/"+family;
      const directoryStatus=await ensureDirectory(workspaceReal,prefix);
      if(directoryStatus==="created")counts.slotDirectoriesCreated+=1;
      const dataStatus=await ensureNewFile(workspaceReal,prefix+"/documents.jsonl","");
      if(dataStatus==="created") counts.documentFilesCreated+=1; else counts.filesPreserved+=1;
      const template=JSON.stringify(createResourceTemplate(target,family),null,2)+"\n";
      const templateStatus=await ensureNewFile(workspaceReal,prefix+"/resource.template.json",template);
      if(templateStatus==="created") counts.metadataTemplatesCreated+=1; else counts.filesPreserved+=1;
    }
  }
  const authorityStatus=await ensureDirectory(workspaceReal,"authority");
  if(authorityStatus==="created")counts.authorityFilesCreated+=0;
  const trustStoreStatus=await ensureNewFile(
    workspaceReal,
    CREATOR_TRUST_STORE_RELATIVE_PATH,
    JSON.stringify(EMPTY_CREATOR_TRUST_STORE,null,2)+"\n"
  );
  if(trustStoreStatus==="created")counts.authorityFilesCreated+=1;
  else counts.filesPreserved+=1;
  const readmeStatus=await ensureNewFile(workspaceReal,"README.md",createReadme());
  if(readmeStatus==="preserved") counts.filesPreserved+=1;
  return Object.freeze({
    workspaceId:WORKSPACE_ID,
    version:WORKSPACE_VERSION,
    status:"workspace-prepared-no-corpus-created",
    workspace:workspaceReal,
    catalogSource:catalog.catalogSource??"area1-compatibility",
    baseLanguageCount:catalog.baseLanguageCount,
    targetVariantCount:catalog.targetVariantCount,
    familyCount:FAMILIES.length,
    slotCount:catalog.targets.length*FAMILIES.length,
    counts:Object.freeze(counts),
    corpusDocumentsCreated:0,
    contentGenerated:false,
    gateEffect:"none",
    productIntakeEligible:false
  });
}
function parseArguments(argv) {
  const result={area1Root:null,catalogPath:DEFAULT_TARGET_CATALOG,workspace:DEFAULT_WORKSPACE,help:false,catalogExplicit:false};
  for(let index=0;index<argv.length;index+=1) {
    const token=argv[index];
    if(token==="--help"||token==="-h"){result.help=true;continue;}
    if(token!=="--area1-root"&&token!=="--catalog"&&token!=="--output"&&token!=="--workspace") throw new Error("Argumento no reconocido: "+token);
    const value=argv[index+1];
    if(typeof value!=="string"||value.length===0||value.startsWith("--")) throw new Error("Falta el valor de "+token+".");
    index+=1;
    if(token==="--area1-root")result.area1Root=resolve(value);
    else if(token==="--catalog"){result.catalogPath=resolve(value);result.catalogExplicit=true;}
    else result.workspace=resolve(value);
  }
  if(result.area1Root&&result.catalogExplicit)throw new Error("Usa --catalog o --area1-root, no ambos.");
  return result;
}
function helpText() {
  return [
    "Prepara el staging privado para originales literarios/dialogales internos.",
    "Uso: npm --prefix 2 run prepare:original-intake -- [--catalog RUTA] [--workspace RUTA]",
    "Usa por defecto el catálogo propio de Área 2; crea 30 idiomas, 97 tags y 194 slots vacíos.",
    "No requiere Área 1. --area1-root se conserva como compatibilidad con workspaces anteriores.",
    "Nunca crea texto ni sobrescribe archivos.",
    "Workspace por defecto: 2/.private-source-intake-v2 (ignorado por Git). El workspace v1 se conserva sin sobrescribir."
  ].join("\n");
}
export async function main(argv=process.argv.slice(2)) {
  const args=parseArguments(argv);
  if(args.help){process.stdout.write(helpText()+"\n");return 0;}
  const report=await prepareOriginalSourceIntake(args);
  process.stdout.write(JSON.stringify(report,null,2)+"\n");
  return 0;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  main().then(code=>{process.exitCode=code;}).catch(error=>{
    process.stderr.write((error instanceof Error?error.message:String(error))+"\n");
    process.exitCode=1;
  });
}
