import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildUnicodeTextPropertyDataModule } from "../scripts/generate-unicode-text-property-data.mjs";
import * as p from "../dist/unicode-text-properties.js";
import {
  UNICODE_MARK_CODE_POINT_COUNT,UNICODE_MARK_CODE_POINT_RANGES,
  UNICODE_NUMBER_CODE_POINT_COUNT,UNICODE_NUMBER_CODE_POINT_RANGES,
  UNICODE_PUNCTUATION_CODE_POINT_COUNT,UNICODE_PUNCTUATION_CODE_POINT_RANGES,
  UNICODE_SYMBOL_CODE_POINT_COUNT,UNICODE_SYMBOL_CODE_POINT_RANGES,
  UNICODE_CURRENCY_SYMBOL_CODE_POINT_COUNT,UNICODE_CURRENCY_SYMBOL_CODE_POINT_RANGES,
  UNICODE_CLOSING_PUNCTUATION_CODE_POINT_COUNT,UNICODE_CLOSING_PUNCTUATION_CODE_POINT_RANGES,
  UNICODE_WHITE_SPACE_CODE_POINT_COUNT,UNICODE_WHITE_SPACE_CODE_POINT_RANGES,
 UNICODE_BIDI_CONTROL_CODE_POINT_COUNT,UNICODE_BIDI_CONTROL_CODE_POINT_RANGES
} from "../dist/unicode-text-property-data.js";
const ROOT=resolve(fileURLToPath(new URL("../",import.meta.url))),UCD=resolve(ROOT,"data/reference/ucd/18.0.0");
function merge(rows){const out=[];for(const [a,b] of [...rows].sort((x,y)=>x[0]-y[0])){const last=out.at(-1);if(last&&a<=last[1]+1)last[1]=Math.max(last[1],b);else out.push([a,b]);}return out;}
function expectedCategories(source){
 const out={mark:[],number:[],punctuation:[],symbol:[],currency:[],closing:[]};let first=null;
 for(const line of source.split(/\r?\n/u)){if(!line)continue;const f=line.split(";"),p=parseInt(f[0],16),name=f[1];let gc=f[2],a=p,b=p;
  if(name.endsWith(", First>")){first={start:p,gc,base:name.slice(0,-8)};continue;}
  if(name.endsWith(", Last>")){assert.ok(first);assert.equal(name.slice(0,-7),first.base);assert.equal(gc,first.gc);a=first.start;b=p;gc=first.gc;first=null;}
  if(gc.startsWith("M"))out.mark.push([a,b]);if(gc.startsWith("N"))out.number.push([a,b]);if(gc.startsWith("P"))out.punctuation.push([a,b]);if(gc.startsWith("S"))out.symbol.push([a,b]);if(gc==="Sc")out.currency.push([a,b]);if(gc==="Pe"||gc==="Pf")out.closing.push([a,b]);
 }assert.equal(first,null);return Object.fromEntries(Object.entries(out).map(([k,v])=>[k,merge(v)]));
}
function expectedPropListProperty(source,property){const rows=[];for(const line of source.split(/\r?\n/u)){const body=line.split("#",1)[0].trim();if(!body)continue;const [range,prop]=body.split(";").map(x=>x.trim());if(prop!==property)continue;const [a,b=a]=range.split("..");rows.push([parseInt(a,16),parseInt(b,16)]);}return merge(rows);}
test("Unicode 18 text-property tables are reproduced byte-for-byte",async()=>{
 const [unicodeData,propList,generated]=await Promise.all([readFile(resolve(UCD,"UnicodeData.txt"),"utf8"),readFile(resolve(UCD,"PropList.txt"),"utf8"),readFile(resolve(ROOT,"src/unicode-text-property-data.ts"),"utf8")]);
 assert.equal(buildUnicodeTextPropertyDataModule({unicodeData,propList}),generated);
});
test("Mark/Number/Punctuation/Symbol/Sc/PePf exactly match UnicodeData",async()=>{
 const expected=expectedCategories(await readFile(resolve(UCD,"UnicodeData.txt"),"utf8"));
 const actual={mark:UNICODE_MARK_CODE_POINT_RANGES,number:UNICODE_NUMBER_CODE_POINT_RANGES,punctuation:UNICODE_PUNCTUATION_CODE_POINT_RANGES,symbol:UNICODE_SYMBOL_CODE_POINT_RANGES,currency:UNICODE_CURRENCY_SYMBOL_CODE_POINT_RANGES,closing:UNICODE_CLOSING_PUNCTUATION_CODE_POINT_RANGES};
 const counts={mark:[2580,333],number:[2247,148],punctuation:[860,200],symbol:[8760,245],currency:[67,21],closing:[88,87]};
 for(const k of Object.keys(actual)){assert.deepEqual(actual[k],expected[k],k);assert.equal(actual[k].length,counts[k][1]);assert.equal(actual[k].reduce((n,[a,b])=>n+b-a+1,0),counts[k][0]);}
 assert.equal(UNICODE_MARK_CODE_POINT_COUNT,2580);assert.equal(UNICODE_NUMBER_CODE_POINT_COUNT,2247);assert.equal(UNICODE_PUNCTUATION_CODE_POINT_COUNT,860);assert.equal(UNICODE_SYMBOL_CODE_POINT_COUNT,8760);assert.equal(UNICODE_CURRENCY_SYMBOL_CODE_POINT_COUNT,67);assert.equal(UNICODE_CLOSING_PUNCTUATION_CODE_POINT_COUNT,88);
});
test("White_Space exactly matches the 25 Unicode 18 code points",async()=>{
 const expected=expectedPropListProperty(await readFile(resolve(UCD,"PropList.txt"),"utf8"),"White_Space");
 assert.deepEqual(UNICODE_WHITE_SPACE_CODE_POINT_RANGES,expected);assert.equal(UNICODE_WHITE_SPACE_CODE_POINT_COUNT,25);assert.equal(expected.length,10);
});
test("project lookup helpers classify common scripts, symbols and combining marks",()=>{
 assert.equal(p.UNICODE_TEXT_PROPERTIES_VERSION,"18.0.0");
 assert.equal(p.isUnicodeMarkCodePoint(0x0301),true);
 assert.equal(p.isUnicodeNumberCodePoint(0x2163),true);
 assert.equal(p.isUnicodePunctuationCodePoint(0x060c),true);
 assert.equal(p.isUnicodeSymbolCodePoint(0x1f600),true);
 assert.equal(p.isUnicodeCurrencySymbolCodePoint(0x20ac),true);
 assert.equal(p.isUnicodeClosingPunctuationCodePoint(0x3009),true);
 assert.equal(p.isUnicodeWhiteSpaceCodePoint(0x00a0),true);
 assert.equal(p.isUnicodeWhiteSpaceCodePoint(0x200b),false);
 assert.equal(p.isUnicodeLetterMarkNumberCodePoint(0x2163),true);
 assert.equal(p.isUnicodeLetterMarkCluster("e\u0301"),true);
 assert.equal(p.isUnicodeLetterMarkCluster("क\u200c"),true);
 assert.equal(p.isUnicodeLetterMarkCluster("a\u200cb"),false);
 assert.equal(p.isUnicodeLetterMarkSequence("e\u0301"),true);
 assert.equal(p.isUnicodeLetterMarkSequence("a-b"),false);
 assert.equal(p.isUnicodeWhiteSpaceSequence("\u00a0"),true);
 assert.equal(p.isUnicodePunctuationSequence("؟"),true);
 assert.equal(p.isUnicodeSymbolSequence("€"),true);
 assert.equal(p.isUnicodeCurrencySymbolSequence("€"),true);
 assert.equal(p.containsUnicodeMark("d\u0307"),true);
 assert.equal(p.stripUnicodeMarks("d\u0307i"),"di");
 assert.equal(p.stripUnicodeMarks("í"),"i");
 assert.equal(p.stripUnicodeMarks("d\u0307í"),"di");
});


test("Bidi_Control equals the complete Unicode 18.0.0 PropList property",async()=>{
 const source=await readFile(resolve(UCD,"PropList.txt"),"utf8");
 const expected=expectedPropListProperty(source,"Bidi_Control");
 assert.deepEqual(UNICODE_BIDI_CONTROL_CODE_POINT_RANGES,expected);
 assert.equal(UNICODE_BIDI_CONTROL_CODE_POINT_COUNT,12);
 assert.equal(expected.length,4);
 assert.equal(expected.reduce((n,[a,b])=>n+b-a+1,0),12);
 for(const point of [0x061c,0x200e,0x200f,0x202a,0x202b,0x202c,0x202d,0x202e,0x2066,0x2067,0x2068,0x2069]){
  assert.equal(p.isUnicodeBidiControlCodePoint(point),true,"U+"+point.toString(16));
 }
 for(const point of [0x200c,0x200d,0x202f,0x2060,0x2065]){
  assert.equal(p.isUnicodeBidiControlCodePoint(point),false,"U+"+point.toString(16));
 }
});
