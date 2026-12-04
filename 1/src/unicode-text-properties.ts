import {
  UNICODE_MARK_CODE_POINT_RANGES,UNICODE_NUMBER_CODE_POINT_RANGES,
  UNICODE_PUNCTUATION_CODE_POINT_RANGES,UNICODE_SYMBOL_CODE_POINT_RANGES,
  UNICODE_CURRENCY_SYMBOL_CODE_POINT_RANGES,UNICODE_CLOSING_PUNCTUATION_CODE_POINT_RANGES,
  UNICODE_WHITE_SPACE_CODE_POINT_RANGES,UNICODE_BIDI_CONTROL_CODE_POINT_RANGES,UNICODE_TEXT_PROPERTY_DATA_VERSION
} from "./unicode-text-property-data.js";
import { isUnicodeLetterCodePoint } from "./unicode-script-properties.js";
import { normalizeUnicodeCanonical } from "./unicode-canonical-normalization.js";
export const UNICODE_TEXT_PROPERTIES_VERSION=UNICODE_TEXT_PROPERTY_DATA_VERSION;
type Range=readonly [number,number];
function contains(ranges:readonly Range[],point:number):boolean{
 if(!Number.isSafeInteger(point)||point<0||point>0x10ffff)return false;
 let low=0,high=ranges.length-1;
 while(low<=high){const middle=(low+high)>>>1;const [start,end]=ranges[middle]!;
  if(point<start)high=middle-1;else if(point>end)low=middle+1;else return true;
 }return false;
}
function everyScalar(value:string,predicate:(point:number)=>boolean):boolean{
 if(typeof value!=="string"||value.length===0)return false;
 for(const scalar of value){const point=scalar.codePointAt(0);if(point===undefined||!predicate(point))return false;}return true;
}
export function isUnicodeMarkCodePoint(p:number):boolean{return contains(UNICODE_MARK_CODE_POINT_RANGES,p);}
export function isUnicodeNumberCodePoint(p:number):boolean{return contains(UNICODE_NUMBER_CODE_POINT_RANGES,p);}
export function isUnicodePunctuationCodePoint(p:number):boolean{return contains(UNICODE_PUNCTUATION_CODE_POINT_RANGES,p);}
export function isUnicodeSymbolCodePoint(p:number):boolean{return contains(UNICODE_SYMBOL_CODE_POINT_RANGES,p);}
export function isUnicodeCurrencySymbolCodePoint(p:number):boolean{return contains(UNICODE_CURRENCY_SYMBOL_CODE_POINT_RANGES,p);}
export function isUnicodeClosingPunctuationCodePoint(p:number):boolean{return contains(UNICODE_CLOSING_PUNCTUATION_CODE_POINT_RANGES,p);}
export function isUnicodeWhiteSpaceCodePoint(p:number):boolean{return contains(UNICODE_WHITE_SPACE_CODE_POINT_RANGES,p);}
export function isUnicodeLetterMarkCodePoint(p:number):boolean{return isUnicodeLetterCodePoint(p)||isUnicodeMarkCodePoint(p);}
export function isUnicodeLetterMarkNumberCodePoint(p:number):boolean{return isUnicodeLetterMarkCodePoint(p)||isUnicodeNumberCodePoint(p);}
export function isUnicodeLetterMarkSequence(s:string):boolean{return everyScalar(s,isUnicodeLetterMarkCodePoint);}
export function isUnicodeLetterMarkCluster(s:string):boolean{
 if(typeof s!=="string"||s.length===0)return false;let hasLetterMark=false,offset=0;
 while(offset<s.length){const p=s.codePointAt(offset);if(p===undefined)return false;const width=p>0xffff?2:1;
  if(p===0x200c){if(offset+width!==s.length)return false;offset+=width;continue;}
  if(!isUnicodeLetterMarkCodePoint(p))return false;hasLetterMark=true;offset+=width;
 }return hasLetterMark;
}
export function isUnicodeWhiteSpaceSequence(s:string):boolean{return everyScalar(s,isUnicodeWhiteSpaceCodePoint);}
export function isUnicodePunctuationSequence(s:string):boolean{return everyScalar(s,isUnicodePunctuationCodePoint);}
export function isUnicodeSymbolSequence(s:string):boolean{return everyScalar(s,isUnicodeSymbolCodePoint);}
export function isUnicodeCurrencySymbolSequence(s:string):boolean{return everyScalar(s,isUnicodeCurrencySymbolCodePoint);}
export function containsUnicodeMark(s:string):boolean{if(typeof s!=="string")return false;for(const c of s){const p=c.codePointAt(0);if(p!==undefined&&isUnicodeMarkCodePoint(p))return true;}return false;}
export function stripUnicodeMarks(s:string):string{const decomposed=normalizeUnicodeCanonical(s,"NFD");let out="";for(const c of decomposed){const p=c.codePointAt(0);if(p===undefined||!isUnicodeMarkCodePoint(p))out+=c;}return out;}

export function isUnicodeBidiControlCodePoint(p:number):boolean{return contains(UNICODE_BIDI_CONTROL_CODE_POINT_RANGES,p);}
