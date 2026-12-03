import { createByteUtf16OffsetMap, type ByteUtf16OffsetMap } from "./byte-utf16-offset-map.js";
import { snapshotUint8Array } from "./uint8-array-snapshot.js";
/** Lector binario local y estricto para TXT y Markdown. No transforma el contenido. */
export const MAX_TEXT_SOURCE_BYTES = 64 * 1024 * 1024;
export const MAX_TEXT_SOURCE_UNITS = 64 * 1024 * 1024;
export type TextDocumentFormat = "txt" | "md";
export type TextDocumentEncoding = "utf-8" | "utf-16le" | "utf-16be" | "utf-32le" | "utf-32be" | "windows-1252";
export type TextDocumentBom = "utf-8" | "utf-16le" | "utf-16be" | "utf-32le" | "utf-32be" | "none";
export interface TextDocumentReadInput {
  readonly fileName: string; readonly bytes: Uint8Array; readonly encoding?: TextDocumentEncoding;
  readonly maxBytes?: number; readonly maxTextUnits?: number;
}
export interface TextDocumentSnapshot {
  readonly fileName: string; readonly sourceFormat: TextDocumentFormat; readonly encoding: TextDocumentEncoding;
  readonly bom: TextDocumentBom; readonly byteLength: number; readonly textLengthUtf16: number; readonly text: string;
  readonly offsetMap: ByteUtf16OffsetMap;
}
export type TextDocumentReadResult =
  | { readonly status: "complete"; readonly document: TextDocumentSnapshot; readonly warnings: readonly string[] }
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };
type BomDetection = { readonly kind: TextDocumentBom; readonly byteLength: number };
const ALLOWED = new Set<TextDocumentEncoding>(["utf-8","utf-16le","utf-16be","utf-32le","utf-32be","windows-1252"]);
const CP1252 = [
  0x20ac,0x0081,0x201a,0x0192,0x201e,0x2026,0x2020,0x2021,0x02c6,0x2030,0x0160,0x2039,0x0152,0x008d,0x017d,0x008f,
  0x0090,0x2018,0x2019,0x201c,0x201d,0x2022,0x2013,0x2014,0x02dc,0x2122,0x0161,0x203a,0x0153,0x009d,0x017e,0x0178
] as const;
function reject(code:string,message:string):TextDocumentReadResult { return {status:"rejected",error:{code,message}}; }
function decode1252(bytes:Uint8Array):string {
  const chunks:string[]=[];
  for(let offset=0;offset<bytes.length;offset+=8192){
    const units:number[]=[];
    for(let i=offset;i<Math.min(bytes.length,offset+8192);i++){
      const b=bytes[i]??0; units.push(b>=0x80&&b<=0x9f?CP1252[b-0x80]!:b);
    }
    chunks.push(String.fromCharCode(...units));
  }
  return chunks.join("");
}
function decode32(bytes:Uint8Array,littleEndian:boolean):string {
  if(bytes.length%4!==0)throw new Error("UTF-32 requiere grupos completos de cuatro bytes.");
  const chunks:string[]=[];
  for(let offset=0;offset<bytes.length;offset+=8192*4){
    const units:number[]=[];
    const end=Math.min(bytes.length,offset+8192*4);
    for(let at=offset;at<end;at+=4){
      const scalar=littleEndian
        ? (bytes[at]!|(bytes[at+1]!<<8)|(bytes[at+2]!<<16)|(bytes[at+3]!<<24))>>>0
        : ((bytes[at]!<<24)|(bytes[at+1]!<<16)|(bytes[at+2]!<<8)|bytes[at+3]!)>>>0;
      if(scalar>0x10ffff||(scalar>=0xd800&&scalar<=0xdfff))throw new Error("Scalar UTF-32 fuera del rango Unicode.");
      if(scalar<=0xffff)units.push(scalar);
      else {
        const value=scalar-0x10000;
        units.push(0xd800+(value>>>10),0xdc00+(value&0x3ff));
      }
    }
    chunks.push(String.fromCharCode(...units));
  }
  return chunks.join("");
}
function detectFormat(name:string):TextDocumentFormat|null {
  const n=name.trim().toLowerCase();
  if(n.endsWith(".txt"))return "txt";
  if(n.endsWith(".md")||n.endsWith(".markdown"))return "md";
  return null;
}
function detectBom(bytes:Uint8Array):BomDetection {
  // UTF-32LE comparte el prefijo FF FE con UTF-16LE: comprobar primero cuatro bytes.
  if(bytes.length>=4&&bytes[0]===0xff&&bytes[1]===0xfe&&bytes[2]===0x00&&bytes[3]===0x00)
    return {kind:"utf-32le",byteLength:4};
  if(bytes.length>=4&&bytes[0]===0x00&&bytes[1]===0x00&&bytes[2]===0xfe&&bytes[3]===0xff)
    return {kind:"utf-32be",byteLength:4};
  if(bytes.length>=3&&bytes[0]===0xef&&bytes[1]===0xbb&&bytes[2]===0xbf)return {kind:"utf-8",byteLength:3};
  if(bytes.length>=2&&bytes[0]===0xff&&bytes[1]===0xfe)return {kind:"utf-16le",byteLength:2};
  if(bytes.length>=2&&bytes[0]===0xfe&&bytes[1]===0xff)return {kind:"utf-16be",byteLength:2};
  return {kind:"none",byteLength:0};
}
/** UTF-8 estricto por defecto; no adivina codificaciones heredadas ni repara bytes inválidos. */
function readTextDocumentUnchecked(input:unknown):TextDocumentReadResult {
  if(typeof input!=="object"||input===null||Array.isArray(input))return reject("invalid-input","La solicitud debe ser un objeto.");
  const v=input as Record<string,unknown>,name=v.fileName,rawBytes=v.bytes;
  if(typeof name!=="string"||!name.trim()||name.length>512)return reject("invalid-file-name","Nombre de archivo inválido.");
  const format=detectFormat(name);
  if(!format)return reject("unsupported-text-format","Solo se admiten .txt, .md y .markdown.");
  if(v.encoding!==undefined&&(typeof v.encoding!=="string"||!ALLOWED.has(v.encoding as TextDocumentEncoding)))
    return reject("unsupported-encoding","Codificación no permitida.");
  const maxBytes=v.maxBytes??MAX_TEXT_SOURCE_BYTES,maxUnits=v.maxTextUnits??MAX_TEXT_SOURCE_UNITS;
  if(!Number.isSafeInteger(maxBytes)||Number(maxBytes)<1||Number(maxBytes)>MAX_TEXT_SOURCE_BYTES||
     !Number.isSafeInteger(maxUnits)||Number(maxUnits)<1||Number(maxUnits)>MAX_TEXT_SOURCE_UNITS)
    return reject("invalid-read-limits","Límites inválidos o superiores al máximo del paquete.");
  const captured=snapshotUint8Array(rawBytes,Number(maxBytes));
  if(captured.status!=="complete")return reject(captured.error.code,captured.error.message);
  const bytes=captured.bytes;
  const bom=detectBom(bytes),requested=v.encoding as TextDocumentEncoding|undefined;
  const detected:TextDocumentEncoding=bom.kind==="none"?"utf-8":bom.kind;
  if(requested!==undefined&&bom.kind!=="none"&&requested!==detected)
    return reject("encoding-bom-conflict","La codificación solicitada contradice el BOM del archivo.");
  const encoding=requested??detected,payload=new Uint8Array(bytes.buffer,bom.byteLength,bytes.byteLength-bom.byteLength);
  let text:string;
  try {
    text=encoding==="windows-1252"?decode1252(payload):encoding==="utf-32le"?decode32(payload,true):encoding==="utf-32be"?decode32(payload,false):new TextDecoder(encoding,{fatal:true,ignoreBOM:true}).decode(payload);
  } catch {
    return reject("text-decoding-failed","Bytes inválidos o truncados para "+encoding+"; no se sustituyeron caracteres.");
  }
  if(text.length>Number(maxUnits))return reject("decoded-text-budget-exceeded","El texto decodificado supera el límite de unidades UTF-16.");
  const mapped=createByteUtf16OffsetMap({bytes,encoding,bomLength:bom.byteLength});
  if(mapped.status!=="complete")return reject("offset-map-build-failed",mapped.error.message);
  if(mapped.map.textLengthUtf16!==text.length)return reject("offset-map-length-mismatch","El mapa byte↔UTF-16 no coincide con la longitud del texto decodificado.");
  const warnings:string[]=[];
  if(bom.kind==="none"&&requested===undefined)warnings.push("Sin BOM: se aplicó UTF-8 estricto; no se adivinó otra codificación.");
  if(requested==="windows-1252")warnings.push("Windows-1252 fue declarado explícitamente; confirme su procedencia.");
  return {status:"complete",document:{fileName:name,sourceFormat:format,encoding,bom:bom.kind,byteLength:bytes.byteLength,textLengthUtf16:text.length,text,offsetMap:mapped.map},warnings};
}


/**
 * Public reader boundary: untrusted object accessors/proxies must not escape
 * the documented result union as thrown exceptions.
 */
export function readTextDocument(input:unknown):TextDocumentReadResult {
  try {
    return readTextDocumentUnchecked(input);
  } catch {
    return reject(
      "invalid-input",
      "La solicitud del lector no pudo inspeccionarse de forma segura."
    );
  }
}
