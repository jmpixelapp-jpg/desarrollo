import { lstat, readFile, realpath } from "node:fs/promises";
import { basename, dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
const SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_SOURCE_CORPUS_TARGET_CATALOG = resolve(SCRIPT_DIRECTORY, "../data/source-corpus-intake/target-registry.json");
export const SOURCE_CORPUS_TARGET_REGISTRY_ID = "AREA2-OWN-SOURCE-CORPUS-TARGETS-30-97";
export const SOURCE_CORPUS_TARGET_CATALOG_VERSION = "1.0.0";
export const SOURCE_CORPUS_LANGUAGE_CODES = Object.freeze(["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"]);
const CANONICAL_PATH = "data/source-corpus-intake/target-registry.json";
function within(root,candidate){const p=relative(root,candidate);return p===""||(p!==".."&&!p.startsWith(".."+sep)&&!isAbsolute(p));}
function baseForTag(tag){const primary=tag.split("-")[0].toLowerCase();return primary==="nb"||primary==="nn"?"no":primary;}
export async function loadArea2SourceCorpusTargetCatalog(catalogPath=DEFAULT_SOURCE_CORPUS_TARGET_CATALOG){
 const absolute=resolve(catalogPath),root=await realpath(dirname(absolute)),path=resolve(root,basename(absolute));
 if(!within(root,path))throw new Error("El catálogo de objetivos sale de su raíz autorizada.");
 const info=await lstat(path,{bigint:true});
 if(info.isSymbolicLink()||!info.isFile()||info.size<=0n||info.size>1048576n)throw new Error("El catálogo de objetivos debe ser archivo regular, no vacío y de tamaño permitido.");
 const actual=await realpath(path);if(!within(root,actual))throw new Error("El catálogo de objetivos resuelve fuera de su raíz.");
 const bytes=await readFile(path);let text;
 try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{throw new Error("El catálogo de objetivos no contiene UTF-8 válido.");}
 if(text.startsWith("\uFEFF"))throw new Error("El catálogo de objetivos no admite BOM UTF-8.");
 let registry;try{registry=JSON.parse(text);}catch{throw new Error("El catálogo de objetivos no contiene JSON válido.");}
 if(registry?.schemaVersion!==SOURCE_CORPUS_TARGET_CATALOG_VERSION||registry?.registryId!==SOURCE_CORPUS_TARGET_REGISTRY_ID||
    registry?.purpose!=="target-configuration-only-no-corpus"||registry?.provenance!=="project-owned-target-configuration"||
    registry?.thirdPartyContentUsed!==false||registry?.contentGenerated!==false||
    registry?.requiredLanguageCount!==30||registry?.requiredVariantCount!==97||
    !Array.isArray(registry.languages)||registry.languages.length!==30)throw new Error("El catálogo de Área 2 no declara el contrato exacto de 30 idiomas y 97 variantes.");
 const packages=new Map(),targets=[];
 for(let i=0;i<SOURCE_CORPUS_LANGUAGE_CODES.length;i++){
  const code=SOURCE_CORPUS_LANGUAGE_CODES[i],item=registry.languages[i];
  if(item?.baseLanguage!==code||packages.has(code)||!Array.isArray(item.targetVariantTags)||item.targetVariantTags.length===0)throw new Error("El catálogo de Área 2 contiene un idioma ausente, desordenado o duplicado.");
  const tags=item.targetVariantTags;
  if(tags.some(tag=>typeof tag!=="string"||tag.trim()!==tag||tag.length>128||baseForTag(tag)!==code||!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/iu.test(tag))||
     new Set(tags.map(tag=>tag.toLowerCase())).size!==tags.length)throw new Error("El catálogo de Área 2 contiene tags BCP 47 inválidos o duplicados para "+code+".");
  const entry=Object.freeze({baseLanguage:code,manifestPath:CANONICAL_PATH,targetVariantTags:Object.freeze([...tags])});
  packages.set(code,entry);
  for(const tag of tags)targets.push(Object.freeze({baseLanguage:code,languageTag:tag,manifestPath:CANONICAL_PATH}));
 }
 if(packages.size!==30||targets.length!==97||new Set(targets.map(x=>x.languageTag.toLowerCase())).size!==97)throw new Error("El catálogo de Área 2 debe contener exactamente 30 idiomas y 97 tags únicos.");
 return Object.freeze({catalogSource:"area2-local-target-registry",baseLanguageCount:packages.size,targetVariantCount:targets.length,packages,targets:Object.freeze(targets)});
}
