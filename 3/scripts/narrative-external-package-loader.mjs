import {constants as fsConstants} from "node:fs";
import {open,realpath} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {validateNarrativeNeuralRightsReviewedExternalPackage} from "../dist/narrative-neural-external-package.js";
import {TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE} from "../dist/multilingual-corpus-target-variants.js";

const REPOSITORY_ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../..");
export const MAX_EXTERNAL_NARRATIVE_PACKAGE_BYTES=128*1024*1024;
export const MAX_EXTERNAL_NARRATIVE_PACKAGE_RECORDS=100000;

function isWithin(parent,candidate){
 const relative=path.relative(path.resolve(parent),path.resolve(candidate));
 return relative===""||(relative!==".."&&!relative.startsWith(".."+path.sep)&&!path.isAbsolute(relative));
}

/** Load only a private, rights-reviewed JSONL package; never prints or returns raw file bytes. */
export async function loadRightsReviewedNarrativePackage(filename,options={}){
 if(typeof filename!=="string"||!filename.trim())return Object.freeze({examples:Object.freeze([]),report:null});
 const repositoryRoot=await realpath(path.resolve(options.repositoryRoot??REPOSITORY_ROOT));
 const resolved=path.resolve(filename);
 // Reject lexical in-repository paths even when the target does not exist;
 // the canonical check below additionally blocks symlinked parent directories.
 if(isWithin(repositoryRoot,resolved))throw new Error("El paquete narrativo externo debe permanecer fuera del repositorio.");
 let canonical;
 try{canonical=await realpath(resolved);}
 catch(error){throw error;}
 // Check the canonical target, not the caller-supplied path: a symlinked parent
 // directory must not make a repository file appear to be an external package.
 if(isWithin(repositoryRoot,canonical))throw new Error("El paquete narrativo externo debe permanecer fuera del repositorio.");
 // O_NOFOLLOW closes the final-component symlink race between realpath and open.
 const handle=await open(canonical,fsConstants.O_RDONLY|(fsConstants.O_NOFOLLOW??0));
 let bytes;
 try{
  const info=await handle.stat();
  if(!info.isFile())throw new Error("El paquete narrativo externo debe ser un archivo regular privado, no un enlace simbólico.");
  if(info.size<=0||info.size>MAX_EXTERNAL_NARRATIVE_PACKAGE_BYTES)throw new RangeError("El paquete narrativo externo excede el límite de tamaño.");
  bytes=await handle.readFile();
  if(bytes.length!==info.size)throw new Error("El tamaño del paquete cambió durante la lectura.");
 }finally{await handle.close();}
 const source=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
 const lines=source.split(/\r?\n/u);
 if(lines.at(-1)==="")lines.pop();
 if(lines.length===0||lines.length>MAX_EXTERNAL_NARRATIVE_PACKAGE_RECORDS)throw new RangeError("El paquete debe contener entre 1 y 100.000 registros.");
 const rows=[];
 for(let index=0;index<lines.length;index++){
  if(!lines[index].trim())throw new Error("Línea vacía en paquete externo: "+(index+1)+".");
  try{rows.push(JSON.parse(lines[index]));}
  catch{throw new Error("JSON inválido en paquete externo, línea "+(index+1)+".");}
 }
 const accepted=validateNarrativeNeuralRightsReviewedExternalPackage(rows);
 for(let index=0;index<accepted.length;index++){
  const item=accepted[index];
  const allowedTags=TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[item.language];
  if(!allowedTags||!allowedTags.includes(item.variant)){
   throw new Error("Tag de idioma/variante fuera del catálogo 30/97 en línea "+(index+1)+".");
  }
 }
 const sources=new Set(accepted.map(item=>item.provenance.sourceId));
 const works=new Set(accepted.map(item=>item.provenance.workId));
 const languages=new Set(accepted.map(item=>item.language));
 const variants=new Set(accepted.map(item=>item.variant));
 const tasks=accepted.reduce((counts,item)=>(counts[item.task]=(counts[item.task]??0)+1,counts),{});
 const splits=accepted.reduce((counts,item)=>(counts[item.provenance.split]=(counts[item.provenance.split]??0)+1,counts),{});
 const licenses=accepted.reduce((counts,item)=>(counts[item.provenance.licenseId]=(counts[item.provenance.licenseId]??0)+1,counts),{});
 return Object.freeze({
  examples:accepted,
  report:Object.freeze({
   status:"rights-reviewed-external-narrative-package-admitted",
   records:accepted.length,sourceCount:sources.size,workCount:works.size,
   languageCount:languages.size,variantCount:variants.size,
   taskCounts:Object.freeze(tasks),splitCounts:Object.freeze(splits),
   textLicenseCounts:Object.freeze(licenses),
   rightsPolicy:"per-work, per-rights-layer reviewed permissions; separate annotation rights; exact 30/97 catalog tags",
   rawTextLogged:false,rawBytesPersisted:false
  })
 });
}
