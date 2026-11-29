export const MAX_NARRATIVE_STRUCTURE_INFERENCE_TEXT_UNITS = 5_000_000;
export const MAX_NARRATIVE_STRUCTURE_CANDIDATES = 5_000;
export interface NarrativeStructureInferenceInput { readonly text: string; readonly baseOffset?: number; readonly maxCandidates?: number; }
export interface NarrativeStructureCandidate {
  readonly id: string; readonly kind: "ornamental-separator" | "numbered-sequence" | "isolated-heading";
  readonly start: number; readonly end: number; readonly text: string; readonly confidence: number;
  readonly evidence: readonly string[]; readonly sequencePosition?: number;\n  readonly contextBefore?: string; readonly contextAfter?: string; readonly contextualSignals?: readonly string[];
}
export interface NarrativeStructureInferenceResult {
  readonly candidates: readonly NarrativeStructureCandidate[]; readonly status: "complete" | "limit-reached";
  readonly sourceLength: number; readonly inspectedLines: number;
}
interface Line { start: number; end: number; text: string; }
function getLines(text: string): Line[] {
  const out: Line[]=[];
  for (const m of text.matchAll(/[^\r\n]+/gu)) {
    const raw=m.index??0, bom=raw===0&&m[0].startsWith("\uFEFF"), value=bom?m[0].slice(1):m[0];
    if(value.trim()) out.push({start:raw+(bom?1:0),end:raw+m[0].length,text:value});
  }
  return out;
}
function separated(gap:string):boolean{return /(?:\r\n|\r|\n)[ \t]*(?:\r\n|\r|\n)/u.test(gap);}
function ordinal(s:string):number|null{
  if(/^\d{1,4}$/u.test(s))return Number(s);
  const r=s.toUpperCase(); if(!/^[IVXLCDM]{1,8}$/u.test(r))return null;
  const v:Record<string,number>={I:1,V:5,X:10,L:50,C:100,D:500,M:1000};let n=0;
  for(let i=0;i<r.length;i++){const a=v[r[i]!]!,b=v[r[i+1]!]??0;n+=a<b?-a:a;} return n>0?n:null;
}
function numbered(s:string):{number:number}|null{
  const m=s.trim().match(/^([0-9]{1,4}|[IVXLCDM]{1,8})[.)—–:-]\s+(.{2,100})$/iu);
  if(!m||!/\p{Lu}/u.test(m[2]!)||/[.!?…]$/u.test(m[2]!.trim()))return null;
  const n=ordinal(m[1]!);return n===null?null:{number:n};
}
function ornamental(s:string):boolean{const v=s.trim().replace(/\s/gu,"");return v.length>=3&&v.length<=12&&/^(?:\*{3,}|-{3,}|_{3,}|—{2,}|–{2,}|·{3,})$/u.test(v);}
export function inferNarrativeStructure(input:NarrativeStructureInferenceInput):NarrativeStructureInferenceResult{
  if(!input||typeof input!=="object"||typeof input.text!=="string"||input.text.length>MAX_NARRATIVE_STRUCTURE_INFERENCE_TEXT_UNITS||
    (input.baseOffset!==undefined&&(!Number.isSafeInteger(input.baseOffset)||input.baseOffset<0||input.baseOffset>Number.MAX_SAFE_INTEGER-input.text.length))||
    (input.maxCandidates!==undefined&&(!Number.isSafeInteger(input.maxCandidates)||input.maxCandidates<1||input.maxCandidates>MAX_NARRATIVE_STRUCTURE_CANDIDATES)))throw new Error("Entrada inválida para inferencia estructural.");
  const text=input.text,base=input.baseOffset??0,limit=input.maxCandidates??MAX_NARRATIVE_STRUCTURE_CANDIDATES,lines=getLines(text);
  const candidates:NarrativeStructureCandidate[]=[],nums:{line:Line;number:number;segment:number}[]=[];let status:"complete"|"limit-reached"="complete",segment=0;
  const add=(x:NarrativeStructureCandidate)=>{if(candidates.length>=limit){status="limit-reached";return false;}candidates.push(x);return true;};
  for(let i=0;i<lines.length;i++){
    const line=lines[i]!,value=line.text.trim();
    if(ornamental(value)){
      const before=paragraphContext(text,lines,i,-1),after=paragraphContext(text,lines,i,1);
      const signals=separatorSignals(before,after);
      if(!add({id:"separator:"+(base+line.start),kind:"ornamental-separator",start:base+line.start,end:base+line.end,text:value,confidence:.72,
        evidence:["Línea compuesta por glifos ornamentales habituales."],contextBefore:before,contextAfter:after,contextualSignals:signals}))break;
      segment++;continue;
    }
    const prev=lines[i-1],next=lines[i+1],isolated=(!prev||separated(text.slice(prev.end,line.start)))&&(!next||separated(text.slice(line.end,next.start)));
    const num=numbered(value);if(num&&isolated){if(nums.length>=limit){status="limit-reached";break;}nums.push({line,number:num.number,segment});continue;}
    const letters=value.match(/[\p{L}\p{M}]/gu)??[],words=value.match(/[\p{L}\p{M}\p{N}]+/gu)??[];
    if(isolated&&letters.length>=3&&!/\p{Ll}/u.test(value)&&words.length<=10&&value.length<=80&&!/[.!?…]$/u.test(value)&&!/^\d+[.)]/u.test(value)){
      if(!add({id:"heading:"+(base+line.start),kind:"isolated-heading",start:base+line.start,end:base+line.end,text:value,confidence:.55,evidence:["Línea breve aislada por líneas en blanco.","Mayúsculas compatibles con rótulo, pero no concluyentes."]}))break;
    }
  }
  for(let i=0;i<nums.length;){let end=i+1;while(end<nums.length&&nums[end]!.segment===nums[end-1]!.segment&&nums[end]!.number===nums[end-1]!.number+1)end++;
    if(end-i>=2)for(let j=i;j<end;j++){const x=nums[j]!;if(!add({id:"sequence:"+(base+x.line.start),kind:"numbered-sequence",start:base+x.line.start,end:base+x.line.end,text:x.line.text.trim(),confidence:.66,sequencePosition:x.number,evidence:["Encabezado numerado aislado.","Ordinal consecutivo dentro del mismo tramo estructural.","La secuencia también podría corresponder a una lista; requiere revisión."]}))break;}
    i=end;
  }
  candidates.sort((a,b)=>a.start-b.start||a.end-b.end);
  return {candidates,status,sourceLength:text.length,inspectedLines:lines.length};
}
