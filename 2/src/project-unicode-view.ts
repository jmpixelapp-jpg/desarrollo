export const PROJECT_UNICODE_VIEW_VERSION = "0.1.0" as const;
export const MAX_PROJECT_UNICODE_VIEW_TEXT_UNITS = 25_000_000;

export interface ProjectUnicodeViewOptions {
  readonly collapseWhitespace?: boolean;
  readonly language?: string;
}

export interface ProjectUnicodeView {
  readonly value: string;
  readonly originalStarts: readonly number[];
  readonly originalEnds: readonly number[];
  readonly normalizationVersion: typeof PROJECT_UNICODE_VIEW_VERSION;
  readonly normalizationScope: "project-canonical-subset";
  readonly limitations: readonly string[];
}

const DECOMPOSITIONS = new Map<number, readonly number[]>([
  [0x00c0,[0x41,0x300]],[0x00c1,[0x41,0x301]],[0x00c2,[0x41,0x302]],[0x00c3,[0x41,0x303]],[0x00c4,[0x41,0x308]],[0x00c5,[0x41,0x30a]],
  [0x00c7,[0x43,0x327]],[0x00c8,[0x45,0x300]],[0x00c9,[0x45,0x301]],[0x00ca,[0x45,0x302]],[0x00cb,[0x45,0x308]],
  [0x00cc,[0x49,0x300]],[0x00cd,[0x49,0x301]],[0x00ce,[0x49,0x302]],[0x00cf,[0x49,0x308]],[0x00d1,[0x4e,0x303]],
  [0x00d2,[0x4f,0x300]],[0x00d3,[0x4f,0x301]],[0x00d4,[0x4f,0x302]],[0x00d5,[0x4f,0x303]],[0x00d6,[0x4f,0x308]],
  [0x00d9,[0x55,0x300]],[0x00da,[0x55,0x301]],[0x00db,[0x55,0x302]],[0x00dc,[0x55,0x308]],[0x00dd,[0x59,0x301]],
  [0x00e0,[0x61,0x300]],[0x00e1,[0x61,0x301]],[0x00e2,[0x61,0x302]],[0x00e3,[0x61,0x303]],[0x00e4,[0x61,0x308]],[0x00e5,[0x61,0x30a]],
  [0x00e7,[0x63,0x327]],[0x00e8,[0x65,0x300]],[0x00e9,[0x65,0x301]],[0x00ea,[0x65,0x302]],[0x00eb,[0x65,0x308]],
  [0x00ec,[0x69,0x300]],[0x00ed,[0x69,0x301]],[0x00ee,[0x69,0x302]],[0x00ef,[0x69,0x308]],[0x00f1,[0x6e,0x303]],
  [0x00f2,[0x6f,0x300]],[0x00f3,[0x6f,0x301]],[0x00f4,[0x6f,0x302]],[0x00f5,[0x6f,0x303]],[0x00f6,[0x6f,0x308]],
  [0x00f9,[0x75,0x300]],[0x00fa,[0x75,0x301]],[0x00fb,[0x75,0x302]],[0x00fc,[0x75,0x308]],[0x00fd,[0x79,0x301]],[0x00ff,[0x79,0x308]],
  [0x0100,[0x41,0x304]],[0x0101,[0x61,0x304]],[0x0102,[0x41,0x306]],[0x0103,[0x61,0x306]],[0x0104,[0x41,0x328]],[0x0105,[0x61,0x328]],
  [0x0106,[0x43,0x301]],[0x0107,[0x63,0x301]],[0x010c,[0x43,0x30c]],[0x010d,[0x63,0x30c]],
  [0x0112,[0x45,0x304]],[0x0113,[0x65,0x304]],[0x0118,[0x45,0x328]],[0x0119,[0x65,0x328]],[0x011a,[0x45,0x30c]],[0x011b,[0x65,0x30c]],
  [0x0128,[0x49,0x303]],[0x0129,[0x69,0x303]],[0x012e,[0x49,0x328]],[0x012f,[0x69,0x328]],[0x0130,[0x49,0x307]],
  [0x0143,[0x4e,0x301]],[0x0144,[0x6e,0x301]],[0x0147,[0x4e,0x30c]],[0x0148,[0x6e,0x30c]],
  [0x014c,[0x4f,0x304]],[0x014d,[0x6f,0x304]],[0x0150,[0x4f,0x30b]],[0x0151,[0x6f,0x30b]],
  [0x0158,[0x52,0x30c]],[0x0159,[0x72,0x30c]],[0x015a,[0x53,0x301]],[0x015b,[0x73,0x301]],
  [0x015e,[0x53,0x327]],[0x015f,[0x73,0x327]],[0x0160,[0x53,0x30c]],[0x0161,[0x73,0x30c]],
  [0x0168,[0x55,0x303]],[0x0169,[0x75,0x303]],[0x016a,[0x55,0x304]],[0x016b,[0x75,0x304]],
  [0x0178,[0x59,0x308]],[0x0179,[0x5a,0x301]],[0x017a,[0x7a,0x301]],[0x017d,[0x5a,0x30c]],[0x017e,[0x7a,0x30c]],
  [0x0386,[0x391,0x301]],[0x0388,[0x395,0x301]],[0x0389,[0x397,0x301]],[0x038a,[0x399,0x301]],[0x038c,[0x39f,0x301]],[0x038e,[0x3a5,0x301]],[0x038f,[0x3a9,0x301]],
  [0x03ac,[0x3b1,0x301]],[0x03ad,[0x3b5,0x301]],[0x03ae,[0x3b7,0x301]],[0x03af,[0x3b9,0x301]],[0x03cc,[0x3bf,0x301]],[0x03cd,[0x3c5,0x301]],[0x03ce,[0x3c9,0x301]],
  [0x0401,[0x415,0x308]],[0x0451,[0x435,0x308]],[0x2126,[0x3a9]],[0x212a,[0x4b]],[0x212b,[0xc5]]
]);

const WHITESPACE_RANGES: readonly (readonly [number,number])[] = Object.freeze([
  [0x0009,0x000d],[0x0020,0x0020],[0x0085,0x0085],[0x00a0,0x00a0],
  [0x1680,0x1680],[0x2000,0x200a],[0x2028,0x2029],[0x202f,0x202f],
  [0x205f,0x205f],[0x3000,0x3000]
]);

function isWhitespace(codePoint:number):boolean {
  return WHITESPACE_RANGES.some(([start,end])=>codePoint>=start&&codePoint<=end);
}

function asciiLower(value:string):string {
  let output="";
  for(let index=0;index<value.length;index+=1){
    const code=value.charCodeAt(index);
    output+=String.fromCharCode(code>=0x41&&code<=0x5a?code+0x20:code);
  }
  return output;
}

function foldCase(codePoint:number,language:string|undefined):readonly number[] {
  if(language==="tr"){
    if(codePoint===0x0049) return [0x0131];
    if(codePoint===0x0130) return [0x0069];
  }
  if(codePoint>=0x0041&&codePoint<=0x005a) return [codePoint+0x20];
  if((codePoint>=0x00c0&&codePoint<=0x00d6)||(codePoint>=0x00d8&&codePoint<=0x00de)) return [codePoint+0x20];
  if(codePoint===0x00df||codePoint===0x1e9e) return [0x73,0x73];
  if(codePoint===0x017f) return [0x73];
  if(codePoint>=0x0391&&codePoint<=0x03a1) return [codePoint+0x20];
  if(codePoint>=0x03a3&&codePoint<=0x03ab) return [codePoint+0x20];
  if(codePoint===0x03c2) return [0x03c3];
  if(codePoint>=0x0410&&codePoint<=0x042f) return [codePoint+0x20];
  if(codePoint>=0x0400&&codePoint<=0x040f) return [codePoint+0x50];
  if(codePoint===0x0132) return [0x0133];
  if(codePoint===0x013f) return [0x0140];
  if(codePoint===0x0141) return [0x0142];
  if(codePoint===0x014a) return [0x014b];
  return [codePoint];
}

function decompose(codePoint:number,depth=0):readonly number[] {
  if(depth>4) return [codePoint];
  const sIndex=codePoint-0xac00;
  const nCount=21*28, sCount=19*nCount;
  if(sIndex>=0&&sIndex<sCount){
    const l=0x1100+Math.floor(sIndex/nCount);
    const v=0x1161+Math.floor((sIndex%nCount)/28);
    const t=sIndex%28;
    return t===0?[l,v]:[l,v,0x11a7+t];
  }
  const mapped=DECOMPOSITIONS.get(codePoint);
  if(!mapped) return [codePoint];
  return mapped.flatMap(item=>decompose(item,depth+1));
}

function appendCodePoint(cp:number,start:number,end:number,parts:string[],starts:number[],ends:number[]):void {
  let value:string;
  if(cp<=0xffff) value=String.fromCharCode(cp);
  else {
    const adjusted=cp-0x10000;
    value=String.fromCharCode(0xd800+(adjusted>>10),0xdc00+(adjusted&0x3ff));
  }
  parts.push(value);
  for(let i=0;i<value.length;i++){starts.push(start);ends.push(end);}
}

/**
 * Vista de búsqueda reversible. Aplica solo tablas internas enumeradas,
 * sin delegar la segmentación ni la normalización a funciones del runtime.
 * Conserva mapas UTF-16 por unidad de salida; no altera la fuente original.
 */
export function createProjectUnicodeView(text:string,options:ProjectUnicodeViewOptions={}):ProjectUnicodeView {
  if(typeof text!=="string") throw new TypeError("text debe ser una cadena.");
  if(text.length>MAX_PROJECT_UNICODE_VIEW_TEXT_UNITS) throw new RangeError("text supera el límite de la vista Unicode.");
  if(!options||typeof options!=="object"||Array.isArray(options)) throw new TypeError("options debe ser un objeto.");
  const language=options.language;
  if(language!==undefined&&typeof language!=="string") throw new TypeError("language debe ser una cadena.");
  const primaryLanguage=language===undefined?undefined:asciiLower(language.split("-")[0]!);
  const collapse=options.collapseWhitespace===true;
  const parts:string[]=[], starts:number[]=[], ends:number[]=[];
  let pending:{start:number;end:number}|undefined;
  let offset=0;
  while(offset<text.length){
    const first=text.charCodeAt(offset);
    let cp=first, width=1;
    if(first>=0xd800&&first<=0xdbff&&offset+1<text.length){
      const second=text.charCodeAt(offset+1);
      if(second>=0xdc00&&second<=0xdfff){
        cp=0x10000+((first-0xd800)*0x400)+(second-0xdc00);
        width=2;
      }
    }
    const start=offset, end=offset+width;
    offset=end;
    if(collapse&&isWhitespace(cp)){
      if(parts.length>0){
        if(pending) pending.end=end;
        else pending={start,end};
      }
      continue;
    }
    if(pending){
      appendCodePoint(0x20,pending.start,pending.end,parts,starts,ends);
      pending=undefined;
    }
    const decomposed=primaryLanguage==="tr"&&cp===0x0130?[0x0069]:decompose(cp);
    for(const item of decomposed){
      for(const folded of foldCase(item,primaryLanguage)) appendCodePoint(folded,start,end,parts,starts,ends);
    }
  }
  return Object.freeze({
    value:parts.join(""),
    originalStarts:Object.freeze(starts),
    originalEnds:Object.freeze(ends),
    normalizationVersion:PROJECT_UNICODE_VIEW_VERSION,
    normalizationScope:"project-canonical-subset" as const,
    limitations:Object.freeze([
      "La descomposición cubre pares seleccionados de Latin-1, Latin Extended-A, tonos griegos, Ё y Hangul; no implementa NFC/NFD Unicode completos.",
      "El case-fold cubre ASCII, Latin-1, rangos griegos/cirílicos seleccionados y ß→ss; otros caracteres se preservan literalmente.",
      "No reordena marcas combinantes por clase canónica; los pares no enumerados pueden no coincidir aunque sean canónicamente equivalentes."
    ])
  });
}

export function normalizeProjectLookupKey(value:string,options:ProjectUnicodeViewOptions={}):string {
  return createProjectUnicodeView(value,options).value;
}
