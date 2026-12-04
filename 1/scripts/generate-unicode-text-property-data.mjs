import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const UCD=resolve(ROOT,"data/reference/ucd/18.0.0");
const OUTPUT=resolve(ROOT,"src/unicode-text-property-data.ts");
function mergeRanges(input){const sorted=[...input].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),out=[];for(const [a,b] of sorted){const last=out.at(-1);if(last&&a<=last[1]+1)last[1]=Math.max(last[1],b);else out.push([a,b]);}return out;}
function parseUnicode(source){
 const out={mark:[],number:[],punctuation:[],symbol:[],currency:[],closing:[]};let first=null,previous=-1;
 for(const [i,line] of source.split(/\r?\n/u).entries()){
  if(!line)continue;const f=line.split(";");if(f.length<3)throw new Error("UnicodeData truncada "+(i+1));
  const cp=parseInt(f[0],16),name=f[1],gc=f[2];if(!Number.isInteger(cp)||cp<0||cp>0x10ffff||cp<=previous)throw new Error("UnicodeData desordenada "+(i+1));previous=cp;
  let a=cp,b=cp,category=gc;
  if(name.endsWith(", First>")){if(first)throw new Error("First anidado");first={start:cp,gc,base:name.slice(0,-8)};continue;}
  if(name.endsWith(", Last>")){if(!first||name.slice(0,-7)!==first.base||gc!==first.gc||cp<first.start)throw new Error("First/Last inválido");a=first.start;b=cp;category=first.gc;first=null;}
  else if(first)throw new Error("First sin Last inmediato");
  if(category.startsWith("M"))out.mark.push([a,b]);if(category.startsWith("N"))out.number.push([a,b]);
  if(category.startsWith("P"))out.punctuation.push([a,b]);if(category.startsWith("S"))out.symbol.push([a,b]);
  if(category==="Sc")out.currency.push([a,b]);if(category==="Pe"||category==="Pf")out.closing.push([a,b]);
 }
 if(first)throw new Error("First sin Last");return Object.fromEntries(Object.entries(out).map(([k,v])=>[k,mergeRanges(v)]));
}
function parsePropListProperty(source, propertyName){
 if(!source.startsWith("# PropList-18.0.0.txt"))throw new Error("PropList Unicode version mismatch");
 const ranges=[];for(const [i,line] of source.split(/\r?\n/u).entries()){const body=line.split("#",1)[0].trim();if(!body)continue;const f=body.split(";").map(x=>x.trim());if(f.length<2)throw new Error("PropList row "+(i+1));if(f[1]!==propertyName)continue;const [x,y=x]=f[0].split("..");ranges.push([parseInt(x,16),parseInt(y,16)]);}return mergeRanges(ranges);
}
export function buildUnicodeTextPropertyDataModule({unicodeData,propList}){
 const p=parseUnicode(unicodeData),w=parsePropListProperty(propList,"White_Space"),bidi=parsePropListProperty(propList,"Bidi_Control");
 const expected={mark:[2580,333],number:[2247,148],punctuation:[860,200],symbol:[8760,245],currency:[67,21],closing:[88,87]};
 for(const [key,[points,rangeCount]] of Object.entries(expected)){const rs=p[key];if(rs.length!==rangeCount||rs.reduce((n,[a,b])=>n+b-a+1,0)!==points)throw new Error("Unicode category count mismatch: "+key);}
 if(w.length!==10||w.reduce((n,[a,b])=>n+b-a+1,0)!==25)throw new Error("White_Space count mismatch");
 if(bidi.length!==4||bidi.reduce((n,[a,b])=>n+b-a+1,0)!==12)throw new Error("Bidi_Control count mismatch");
 const rows=rs=>rs.map(([a,b])=>"  Object.freeze([0x"+a.toString(16).toUpperCase()+", 0x"+b.toString(16).toUpperCase()+"] as const)").join(",\n");
 return [
  "/**"," * Generated Unicode 18.0.0 General_Category, White_Space and Bidi_Control ranges.",
  " * Sources: UnicodeData.txt and PropList.txt under data/reference/ucd/18.0.0.",
  " * Generator: scripts/generate-unicode-text-property-data.mjs."," */",
  'export const UNICODE_TEXT_PROPERTY_DATA_VERSION = "18.0.0" as const;',"",
  "export const UNICODE_MARK_CODE_POINT_COUNT = 2580 as const;",
  "export const UNICODE_MARK_CODE_POINT_RANGES: readonly (readonly [number, number])[] = Object.freeze([",rows(p.mark),"]);","",
  "export const UNICODE_NUMBER_CODE_POINT_COUNT = 2247 as const;",
  "export const UNICODE_NUMBER_CODE_POINT_RANGES: readonly (readonly [number, number])[] = Object.freeze([",rows(p.number),"]);","",
  "export const UNICODE_PUNCTUATION_CODE_POINT_COUNT = 860 as const;",
  "export const UNICODE_PUNCTUATION_CODE_POINT_RANGES: readonly (readonly [number, number])[] = Object.freeze([",rows(p.punctuation),"]);","",
  "export const UNICODE_SYMBOL_CODE_POINT_COUNT = 8760 as const;",
  "export const UNICODE_SYMBOL_CODE_POINT_RANGES: readonly (readonly [number, number])[] = Object.freeze([",rows(p.symbol),"]);","",
  "export const UNICODE_CURRENCY_SYMBOL_CODE_POINT_COUNT = 67 as const;",
  "export const UNICODE_CURRENCY_SYMBOL_CODE_POINT_RANGES: readonly (readonly [number, number])[] = Object.freeze([",rows(p.currency),"]);","",
  "export const UNICODE_CLOSING_PUNCTUATION_CODE_POINT_COUNT = 88 as const;",
  "export const UNICODE_CLOSING_PUNCTUATION_CODE_POINT_RANGES: readonly (readonly [number, number])[] = Object.freeze([",rows(p.closing),"]);","",
  "export const UNICODE_WHITE_SPACE_CODE_POINT_COUNT = 25 as const;",
  "export const UNICODE_WHITE_SPACE_CODE_POINT_RANGES: readonly (readonly [number, number])[] = Object.freeze([",rows(w),"]);","",
  "export const UNICODE_BIDI_CONTROL_CODE_POINT_COUNT = 12 as const;",
  "export const UNICODE_BIDI_CONTROL_CODE_POINT_RANGES: readonly (readonly [number, number])[] = Object.freeze([",rows(bidi),"]);",""
 ].join("\n");
}
async function main(){
 const [unicodeData,propList]=await Promise.all([readFile(resolve(UCD,"UnicodeData.txt"),"utf8"),readFile(resolve(UCD,"PropList.txt"),"utf8")]);
 const generated=buildUnicodeTextPropertyDataModule({unicodeData,propList});
 if(process.argv.includes("--check")){const current=await readFile(OUTPUT,"utf8");if(current.replace(/\r\n/gu,"\n")!==generated)throw new Error("unicode-text-property-data.ts desactualizado");process.stdout.write("Unicode text property data: reproducción exacta UCD 18.0.0.\n");return;}
 await writeFile(OUTPUT,generated,"utf8");process.stdout.write("Unicode text property data generado desde UCD 18.0.0.\n");
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(error=>{process.stderr.write(String(error)+"\n");process.exitCode=1;});
