/**
 * Mapa compacto y reversible entre offsets de bytes y unidades UTF-16.
 * Solo los límites entre puntos de código son convertibles.
 */
export const MAX_OFFSET_MAP_SOURCE_BYTES = 64 * 1024 * 1024;
export const DEFAULT_OFFSET_MAP_CHECKPOINT_INTERVAL = 4096;
export const MAX_OFFSET_MAP_CHECKPOINT_INTERVAL = 1024 * 1024;

export type OffsetMapEncoding = "utf-8" | "utf-16le" | "utf-16be" | "utf-32le" | "utf-32be" | "windows-1252";
export interface ByteUtf16OffsetCheckpoint {
  readonly byteOffset: number;
  readonly utf16Offset: number;
}
export interface ByteUtf16OffsetMap {
  readonly version: 1;
  readonly encoding: OffsetMapEncoding;
  readonly bomLength: 0 | 2 | 3 | 4;
  readonly byteLength: number;
  readonly textLengthUtf16: number;
  readonly checkpointIntervalBytes: number;
  readonly checkpoints: readonly ByteUtf16OffsetCheckpoint[];
}
export type OffsetMapResult =
  | { readonly status: "complete"; readonly offset: number }
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };
export type OffsetMapBuildResult =
  | { readonly status: "complete"; readonly map: ByteUtf16OffsetMap }
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };
type Step = { readonly bytes: number; readonly units: 1 | 2 };
const encodings = new Set<OffsetMapEncoding>(["utf-8", "utf-16le", "utf-16be", "utf-32le", "utf-32be", "windows-1252"]);
const safe = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n);
const failBuild = (code: string, message: string): OffsetMapBuildResult => ({status:"rejected",error:{code,message}});
const failMap = (code: string, message: string): OffsetMapResult => ({status:"rejected",error:{code,message}});

function readStep(bytes: Uint8Array, at: number, encoding: OffsetMapEncoding): Step | null {
  if (at >= bytes.length) return null;
  if (encoding === "windows-1252") return {bytes:1,units:1};
  if (encoding === "utf-32le" || encoding === "utf-32be") {
    if (at + 4 > bytes.length) return null;
    const scalar = encoding === "utf-32le"
      ? (bytes[at]! | (bytes[at+1]! << 8) | (bytes[at+2]! << 16) | (bytes[at+3]! << 24)) >>> 0
      : ((bytes[at]! << 24) | (bytes[at+1]! << 16) | (bytes[at+2]! << 8) | bytes[at+3]!) >>> 0;
    if (scalar > 0x10ffff || (scalar >= 0xd800 && scalar <= 0xdfff)) return null;
    return {bytes:4,units:scalar > 0xffff ? 2 : 1};
  }
  if (encoding === "utf-8") {
    const first=bytes[at]!;
    if(first<=0x7f)return {bytes:1,units:1};
    let size:number,scalar:number;
    if(first>=0xc2&&first<=0xdf){size=2;scalar=first&0x1f;}
    else if(first>=0xe0&&first<=0xef){size=3;scalar=first&0x0f;}
    else if(first>=0xf0&&first<=0xf4){size=4;scalar=first&0x07;}
    else return null;
    if(at+size>bytes.length)return null;
    for(let i=1;i<size;i++){const next=bytes[at+i]!;if((next&0xc0)!==0x80)return null;scalar=(scalar<<6)|(next&0x3f);}
    if((size===2&&scalar<0x80)||(size===3&&scalar<0x800)||(size===4&&scalar<0x10000)||
       scalar>0x10ffff||(scalar>=0xd800&&scalar<=0xdfff))return null;
    return {bytes:size,units:scalar>0xffff?2:1};
  }
  if(at+2>bytes.length)return null;
  const unit=encoding==="utf-16le"
    ? bytes[at]!|(bytes[at+1]!<<8)
    : (bytes[at]!<<8)|bytes[at+1]!;
  if(unit>=0xdc00&&unit<=0xdfff)return null;
  if(unit>=0xd800&&unit<=0xdbff){
    if(at+4>bytes.length)return null;
    const low=encoding==="utf-16le"
      ? bytes[at+2]!|(bytes[at+3]!<<8)
      : (bytes[at+2]!<<8)|bytes[at+3]!;
    if(low<0xdc00||low>0xdfff)return null;
    return {bytes:4,units:2};
  }
  return {bytes:2,units:1};
}
function validBom(bytes:Uint8Array,encoding:OffsetMapEncoding,bom:0|2|3|4):boolean {
  if(bom===0)return true;
  if(encoding==="utf-32le")return bom===4&&bytes[0]===0xff&&bytes[1]===0xfe&&bytes[2]===0x00&&bytes[3]===0x00;
  if(encoding==="utf-32be")return bom===4&&bytes[0]===0x00&&bytes[1]===0x00&&bytes[2]===0xfe&&bytes[3]===0xff;
  if(encoding==="utf-8")return bom===3&&bytes[0]===0xef&&bytes[1]===0xbb&&bytes[2]===0xbf;
  if(encoding==="utf-16le")return bom===2&&bytes[0]===0xff&&bytes[1]===0xfe;
  if(encoding==="utf-16be")return bom===2&&bytes[0]===0xfe&&bytes[1]===0xff;
  return false;
}
/** Genera checkpoints compactos sin una tabla por byte o carácter. */
export function createByteUtf16OffsetMap(input:unknown):OffsetMapBuildResult {
  if(typeof input!=="object"||input===null||Array.isArray(input))return failBuild("invalid-input","Se requiere un objeto.");
  const v=input as Record<string,unknown>,bytes=v.bytes,encoding=v.encoding,bom=v.bomLength??0;
  const interval=v.checkpointIntervalBytes??DEFAULT_OFFSET_MAP_CHECKPOINT_INTERVAL;
  if(!(bytes instanceof Uint8Array))return failBuild("invalid-byte-buffer","El origen debe ser Uint8Array.");
  if(typeof encoding!=="string"||!encodings.has(encoding as OffsetMapEncoding))return failBuild("unsupported-encoding","Codificación no admitida.");
  if(bytes.length>MAX_OFFSET_MAP_SOURCE_BYTES)return failBuild("source-byte-budget-exceeded","El archivo supera 64 MiB.");
  if(!(bom===0||bom===2||bom===3||bom===4)||!validBom(bytes,encoding as OffsetMapEncoding,bom))return failBuild("invalid-bom","El BOM no coincide con la codificación declarada.");
  if(!safe(interval)||interval<256||interval>MAX_OFFSET_MAP_CHECKPOINT_INTERVAL)return failBuild("invalid-checkpoint-interval","El intervalo debe estar entre 256 bytes y 1 MiB.");
  const selected=encoding as OffsetMapEncoding,points:ByteUtf16OffsetCheckpoint[]=[{byteOffset:bom,utf16Offset:0}];
  let byteOffset=bom,utf16Offset=0,next=bom+interval;
  while(byteOffset<bytes.length){
    const step=readStep(bytes,byteOffset,selected);
    if(!step)return failBuild("invalid-or-truncated-sequence",`Secuencia ${selected} inválida o truncada en el byte ${byteOffset}.`);
    byteOffset+=step.bytes;utf16Offset+=step.units;
    if(byteOffset>=next&&byteOffset<bytes.length){points.push({byteOffset,utf16Offset});while(next<=byteOffset)next+=interval;}
  }
  if(points[points.length-1]?.byteOffset!==byteOffset)points.push({byteOffset,utf16Offset});
  return {status:"complete",map:Object.freeze({
    version:1,encoding:selected,bomLength:bom,byteLength:bytes.length,textLengthUtf16:utf16Offset,
    checkpointIntervalBytes:interval,checkpoints:Object.freeze(points.map(p=>Object.freeze(p)))
  })};
}
function validMap(map:unknown,bytes:Uint8Array):map is ByteUtf16OffsetMap {
  if(typeof map!=="object"||map===null||Array.isArray(map))return false;
  const m=map as Record<string,unknown>;
  if(m.version!==1||typeof m.encoding!=="string"||!encodings.has(m.encoding as OffsetMapEncoding)||
    !safe(m.bomLength)||![0,2,3,4].includes(m.bomLength)||m.byteLength!==bytes.length||
    !safe(m.textLengthUtf16)||m.textLengthUtf16<0||!safe(m.checkpointIntervalBytes)||
    m.checkpointIntervalBytes<256||m.checkpointIntervalBytes>MAX_OFFSET_MAP_CHECKPOINT_INTERVAL||
    !Array.isArray(m.checkpoints)||m.checkpoints.length===0||m.checkpoints.length>300_000)return false;
  const bom=m.bomLength as 0|2|3|4,encoding=m.encoding as OffsetMapEncoding;
  if(!validBom(bytes,encoding,bom))return false;
  let prevByte=-1,prevUtf16=-1;
  for(const raw of m.checkpoints as unknown[]){
    if(typeof raw!=="object"||raw===null||Array.isArray(raw))return false;
    const p=raw as Record<string,unknown>;
    if(!safe(p.byteOffset)||!safe(p.utf16Offset)||p.byteOffset<bom||p.byteOffset>bytes.length||
      p.utf16Offset<0||p.utf16Offset>m.textLengthUtf16)return false;
    if(prevByte>=0&&(p.byteOffset<=prevByte||p.utf16Offset<=prevUtf16||
      (p.byteOffset!==bytes.length&&p.byteOffset-prevByte<m.checkpointIntervalBytes)||
      p.byteOffset-prevByte>m.checkpointIntervalBytes+4))return false;
    prevByte=p.byteOffset;prevUtf16=p.utf16Offset;
  }
  const first=m.checkpoints[0] as Record<string,unknown>,last=m.checkpoints[m.checkpoints.length-1] as Record<string,unknown>;
  return first.byteOffset===bom&&first.utf16Offset===0&&last.byteOffset===bytes.length&&last.utf16Offset===m.textLengthUtf16;
}
function findByte(map:ByteUtf16OffsetMap,target:number):ByteUtf16OffsetCheckpoint {
  let low=0,high=map.checkpoints.length-1;
  while(low<high){const mid=Math.ceil((low+high)/2);if(map.checkpoints[mid]!.byteOffset<=target)low=mid;else high=mid-1;}
  return map.checkpoints[low]!;
}
function findUtf16(map:ByteUtf16OffsetMap,target:number):ByteUtf16OffsetCheckpoint {
  let low=0,high=map.checkpoints.length-1;
  while(low<high){const mid=Math.ceil((low+high)/2);if(map.checkpoints[mid]!.utf16Offset<=target)low=mid;else high=mid-1;}
  return map.checkpoints[low]!;
}
/** Convierte byte offset absoluto; rechaza posiciones dentro de una secuencia. */
export function mapByteOffsetToUtf16(bytes:Uint8Array,map:ByteUtf16OffsetMap,target:number):OffsetMapResult {
  if(!(bytes instanceof Uint8Array)||!validMap(map,bytes))return failMap("invalid-offset-map","El mapa no es válido para este buffer.");
  if(!safe(target)||target<map.bomLength||target>map.byteLength)return failMap("byte-offset-out-of-range","Byte offset fuera del texto o dentro del BOM.");
  const cp=findByte(map,target);let b=cp.byteOffset,u=cp.utf16Offset;
  while(b<target){const step=readStep(bytes,b,map.encoding);if(!step||b+step.bytes>target)return failMap("byte-offset-inside-codepoint","El byte offset divide un carácter codificado.");b+=step.bytes;u+=step.units;}
  return b===target?{status:"complete",offset:u}:failMap("byte-offset-not-boundary","Byte offset no alineado a un carácter.");
}
/** Convierte UTF-16 a byte; rechaza la mitad de un par sustituto. */
export function mapUtf16OffsetToByte(bytes:Uint8Array,map:ByteUtf16OffsetMap,target:number):OffsetMapResult {
  if(!(bytes instanceof Uint8Array)||!validMap(map,bytes))return failMap("invalid-offset-map","El mapa no es válido para este buffer.");
  if(!safe(target)||target<0||target>map.textLengthUtf16)return failMap("utf16-offset-out-of-range","Offset UTF-16 fuera del texto.");
  const cp=findUtf16(map,target);let b=cp.byteOffset,u=cp.utf16Offset;
  while(u<target){const step=readStep(bytes,b,map.encoding);if(!step||u+step.units>target)return failMap("utf16-offset-inside-surrogate-pair","El offset divide un punto de código suplementario.");b+=step.bytes;u+=step.units;}
  return u===target?{status:"complete",offset:b}:failMap("utf16-offset-not-boundary","Offset UTF-16 no alineado a un carácter.");
}
