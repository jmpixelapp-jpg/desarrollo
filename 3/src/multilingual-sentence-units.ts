import type {DocumentSnapshot,EngineLanguage,TextEvidence} from "./contracts.js";

export const MULTILINGUAL_SENTENCE_UNITS_VERSION="0.1.0" as const;
export const MAX_MULTILINGUAL_SENTENCE_UNITS=2_000_000;
type SupportedLanguage=Exclude<EngineLanguage,"und">;
export interface MultilingualSentenceUnit {
 readonly unitId:string;readonly ordinal:number;readonly language:SupportedLanguage;
 readonly evidence:TextEvidence;readonly boundaryAfter?:TextEvidence;
 readonly boundaryKind:"terminal-punctuation"|"line-break"|"document-end";
 readonly status:"orthographic-unit-not-proposition";
}
export interface MultilingualSentenceSegmentationReport {
 readonly version:typeof MULTILINGUAL_SENTENCE_UNITS_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;readonly language:SupportedLanguage;
 readonly units:readonly MultilingualSentenceUnit[];
 readonly counts:Readonly<{units:number;terminalPunctuationBoundaries:number;lineBreakBoundaries:number;documentEndBoundaries:number;utf16Units:number}>;
 readonly limitations:readonly string[];
}
const LANGUAGES=new Set<SupportedLanguage>(["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"]);
const TERMINAL=new Set([".","!","?","。","！","？","؟","۔","।","॥","…"]);
const CLOSERS=new Set(["»","”","’","“","‘","›","》","〉","'",'"',")","]","}","】","」","』","〕"]);
const QUOTE_PAIRS=new Map([["「","」"],["『","』"],["“","”"],["‘","’"],["«","»"],["„","“"],["‚","‘"],["《","》"],["〈","〉"],["‹","›"]]);
function evidence(snapshot:DocumentSnapshot,start:number,end:number):TextEvidence{
 return Object.freeze({projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start,end,excerpt:snapshot.text.slice(start,end)});
}
function isDecimalPoint(text:string,index:number):boolean{
 return text[index]==="."&&index>0&&index+1<text.length&&/\p{N}/u.test(text[index-1]!)&&/\p{N}/u.test(text[index+1]!);
}
/**
 * Deterministic orthographic segmentation for the 30 configured language codes.
 * Units are not clauses or propositions; boundaries remain inspectable evidence.
 */
export function segmentMultilingualSentenceUnits(snapshot:DocumentSnapshot):MultilingualSentenceSegmentationReport{
 if(!snapshot||typeof snapshot.text!=="string"||typeof snapshot.projectId!=="string"||!snapshot.projectId.trim()||
  typeof snapshot.documentId!=="string"||!snapshot.documentId.trim()||!Number.isSafeInteger(snapshot.revision)||snapshot.revision<0)
  throw new TypeError("Snapshot documental inválido.");
 if(!LANGUAGES.has(snapshot.language as SupportedLanguage))throw new RangeError("Se requiere uno de los 30 idiomas objetivo.");
 if(snapshot.text.length>MAX_MULTILINGUAL_SENTENCE_UNITS)throw new RangeError("El documento supera el límite de 2.000.000 unidades UTF-16.");
 const text=snapshot.text,units:MultilingualSentenceUnit[]=[];
 let cursor=0,ordinal=0,terminalCount=0,lineCount=0,endCount=0;
 const quoteStack:string[]=[];
 let inSymmetricDoubleQuote=false;
 const emit=(rawStart:number,rawEnd:number,boundaryStart:number,boundaryEnd:number,kind:MultilingualSentenceUnit["boundaryKind"])=>{
  let start=rawStart,end=rawEnd;
  while(start<end&&/\s/u.test(text[start]!))start++;
  while(end>start&&/\s/u.test(text[end-1]!))end--;
  if(start>=end)return;
  const boundaryAfter=boundaryEnd>boundaryStart?evidence(snapshot,boundaryStart,boundaryEnd):undefined;
  units.push(Object.freeze({unitId:snapshot.language+":"+start+":"+end,ordinal:ordinal++,language:snapshot.language as SupportedLanguage,
   evidence:evidence(snapshot,start,end),...(boundaryAfter?{boundaryAfter}:{}),boundaryKind:kind,status:"orthographic-unit-not-proposition"}));
  if(kind==="terminal-punctuation")terminalCount++;else if(kind==="line-break")lineCount++;else endCount++;
 };
 for(let i=0;i<text.length;){
  const ch=text[i]!;
  if(ch==='\\"'){
   let precedingBackslashes=0;
   for(let j=i-1;j>=0&&text[j]==="\\";j--)precedingBackslashes++;
   if(precedingBackslashes%2===0)inSymmetricDoubleQuote=!inSymmetricDoubleQuote;
   i++;continue;
  }
  // Close an already-open pair before interpreting the same glyph as a
  // possible opener (e.g. German „...“ where “ is also an opener elsewhere).
  if(quoteStack.length>0&&ch===quoteStack[quoteStack.length-1]){quoteStack.pop();i++;continue;}
  const pairedCloser=QUOTE_PAIRS.get(ch);
  if(pairedCloser){quoteStack.push(pairedCloser);i++;continue;}
  if(ch==="\r"||ch==="\n"){
   if(inSymmetricDoubleQuote){i++;continue;}
   let breakEnd=i+1;if(ch==="\r"&&text[breakEnd]==="\n")breakEnd++;
   emit(cursor,i,i,breakEnd,"line-break");cursor=breakEnd;i=breakEnd;continue;
  }
  if(TERMINAL.has(ch)&&quoteStack.length===0&&!inSymmetricDoubleQuote&&!isDecimalPoint(text,i)){
   let boundaryEnd=i+1;
   while(boundaryEnd<text.length&&TERMINAL.has(text[boundaryEnd]!))boundaryEnd++;
   while(boundaryEnd<text.length&&CLOSERS.has(text[boundaryEnd]!))boundaryEnd++;
   emit(cursor,i,i,boundaryEnd,"terminal-punctuation");cursor=boundaryEnd;i=boundaryEnd;continue;
  }
  i++;
 }
 emit(cursor,text.length,text.length,text.length,"document-end");
 return Object.freeze({version:MULTILINGUAL_SENTENCE_UNITS_VERSION,projectId:snapshot.projectId,documentId:snapshot.documentId,
  revision:snapshot.revision,language:snapshot.language as SupportedLanguage,units:Object.freeze(units),
  counts:Object.freeze({units:units.length,terminalPunctuationBoundaries:terminalCount,lineBreakBoundaries:lineCount,documentEndBoundaries:endCount,utf16Units:text.length}),
  limitations:Object.freeze(["Los segmentos son unidades ortográficas aproximadas, no cláusulas, proposiciones ni oraciones sintácticas validadas.",
   "La puntuación puede aparecer en abreviaturas, decimales, enumeraciones, citas, diálogos, poesía o usos expresivos; no se resuelven esos contextos.",
   "Los saltos de línea se tratan como límites de unidad aunque puedan ser solo formato.",
   "No se infieren relaciones entre segmentos, sujetos, predicados, entidades, eventos, negación, modalidad ni significado.",
   "Se conservan offsets UTF-16 y evidencia literal del snapshot; el texto no se modifica.",
   "La disponibilidad de segmentación ortográfica para 30 códigos no demuestra comprensión ni validación lingüística en esos idiomas."])});
}
