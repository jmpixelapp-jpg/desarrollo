import test from 'node:test';
import assert from 'node:assert/strict';
import { createByteUtf16OffsetMap, mapByteOffsetToUtf16, mapUtf16OffsetToByte } from '../dist/byte-utf16-offset-map.js';
const bytesOf=(text)=>new TextEncoder().encode(text);
const utf32Bytes=(text,little=true)=>{
 const out=[];
 for(const character of text){
  const cp=character.codePointAt(0);
  if(little)out.push(cp&255,(cp>>>8)&255,(cp>>>16)&255,(cp>>>24)&255);
  else out.push((cp>>>24)&255,(cp>>>16)&255,(cp>>>8)&255,cp&255);
 }
 return new Uint8Array(out);
};
const offset=(r)=>{assert.equal(r.status,'complete',r.status==='rejected'?r.error.message:'');return r.offset;};

test('UTF-8: round-trip de ASCII, acentos, CJK y emoji',()=>{
 const text='Aé😀水—fin',bytes=bytesOf(text),built=createByteUtf16OffsetMap({bytes,encoding:'utf-8',checkpointIntervalBytes:256});
 assert.equal(built.status,'complete');
 const map=built.map;
 for(let b=0;b<=bytes.length;b++){
  const first=mapByteOffsetToUtf16(bytes,map,b);
  if(first.status==='complete')assert.equal(offset(mapUtf16OffsetToByte(bytes,map,first.offset)),b);
 }
 assert.equal(map.textLengthUtf16,text.length);
});
test('UTF-8: rechaza byte offset dentro de secuencia multibyte',()=>{
 const bytes=bytesOf('é'),map=createByteUtf16OffsetMap({bytes,encoding:'utf-8'}).map;
 assert.equal(mapByteOffsetToUtf16(bytes,map,1).status,'rejected');
 assert.equal(mapByteOffsetToUtf16(bytes,map,1).error.code,'byte-offset-inside-codepoint');
});
test('UTF-8: rechaza offset UTF-16 dentro del par sustituto del emoji',()=>{
 const bytes=bytesOf('a😀b'),map=createByteUtf16OffsetMap({bytes,encoding:'utf-8'}).map;
 const r=mapUtf16OffsetToByte(bytes,map,2);
 assert.equal(r.status,'rejected');assert.equal(r.error.code,'utf16-offset-inside-surrogate-pair');
});
test('UTF-8 con BOM: offset cero del texto apunta después del BOM',()=>{
 const payload=bytesOf('Hola😀'),bytes=new Uint8Array([0xef,0xbb,0xbf,...payload]);
 const map=createByteUtf16OffsetMap({bytes,encoding:'utf-8',bomLength:3}).map;
 assert.equal(offset(mapUtf16OffsetToByte(bytes,map,0)),3);
 assert.equal(offset(mapByteOffsetToUtf16(bytes,map,3)),0);
 assert.equal(mapByteOffsetToUtf16(bytes,map,1).status,'rejected');
});
test('UTF-16LE: valida pares sustitutos y conserva BOM en offsets absolutos',()=>{
 const bytes=new Uint8Array([0xff,0xfe,0x41,0x00,0x3d,0xd8,0x00,0xde,0x42,0x00]);
 const map=createByteUtf16OffsetMap({bytes,encoding:'utf-16le',bomLength:2}).map;
 assert.equal(offset(mapByteOffsetToUtf16(bytes,map,2)),0);
 assert.equal(offset(mapByteOffsetToUtf16(bytes,map,4)),1);
 assert.equal(offset(mapByteOffsetToUtf16(bytes,map,8)),3);
 assert.equal(offset(mapUtf16OffsetToByte(bytes,map,3)),8);
 assert.equal(mapUtf16OffsetToByte(bytes,map,2).status,'rejected');
});
test('UTF-16BE: mapea texto sin BOM',()=>{
 const bytes=new Uint8Array([0x00,0x41,0xd8,0x3d,0xde,0x00]),map=createByteUtf16OffsetMap({bytes,encoding:'utf-16be'}).map;
 assert.equal(offset(mapByteOffsetToUtf16(bytes,map,6)),3);
 assert.equal(offset(mapUtf16OffsetToByte(bytes,map,1)),2);
});
test('Windows-1252: cada byte tiene límite UTF-16 reversible',()=>{
 const bytes=new Uint8Array([0x41,0x80,0x96,0xff]),map=createByteUtf16OffsetMap({bytes,encoding:'windows-1252'}).map;
 for(let b=0;b<=bytes.length;b++)assert.equal(offset(mapUtf16OffsetToByte(bytes,map,offset(mapByteOffsetToUtf16(bytes,map,b)))),b);
});
test('rechaza UTF-8 truncado/inválido y UTF-16 impar',()=>{
 assert.equal(createByteUtf16OffsetMap({bytes:new Uint8Array([0xc3]),encoding:'utf-8'}).status,'rejected');
 assert.equal(createByteUtf16OffsetMap({bytes:new Uint8Array([0xc0,0xaf]),encoding:'utf-8'}).status,'rejected');
 assert.equal(createByteUtf16OffsetMap({bytes:new Uint8Array([0x41]),encoding:'utf-16le'}).status,'rejected');
});
test('rechaza BOM incompatible, intervalo inválido y otro buffer',()=>{
 assert.equal(createByteUtf16OffsetMap({bytes:new Uint8Array([0xef,0xbb,0xbf]),encoding:'utf-16le',bomLength:3}).status,'rejected');
 assert.equal(createByteUtf16OffsetMap({bytes:new Uint8Array(),encoding:'utf-8',checkpointIntervalBytes:4}).status,'rejected');
 const bytes=bytesOf('hola'),map=createByteUtf16OffsetMap({bytes,encoding:'utf-8'}).map;
 assert.equal(mapByteOffsetToUtf16(bytesOf('otro mas'),map,1).error.code,'invalid-offset-map');
});
test('checkpoints mantienen determinismo y acortan el recorrido',()=>{
 const text='a'.repeat(20_000)+'😀'+'b'.repeat(20_000),bytes=bytesOf(text);
 const a=createByteUtf16OffsetMap({bytes,encoding:'utf-8',checkpointIntervalBytes:1024}),b=createByteUtf16OffsetMap({bytes,encoding:'utf-8',checkpointIntervalBytes:1024});
 assert.equal(a.status,'complete');assert.deepEqual(a.map,b.map);assert.ok(a.map.checkpoints.length>30);
 const target=bytes.length-10,utf16=offset(mapByteOffsetToUtf16(bytes,a.map,target));
 assert.equal(offset(mapUtf16OffsetToByte(bytes,a.map,utf16)),target);
});
test('múltiples escrituras conservan límites sin normalizar Unicode',()=>{
 const text='English español português 中文 日本語 한국어 ไทย العربية עברית فارسی हिन्दी বাংলা اردو தமிழ்',bytes=bytesOf(text);
 const map=createByteUtf16OffsetMap({bytes,encoding:'utf-8',checkpointIntervalBytes:256}).map;
 let b=0,u=0;
 for(const scalar of text){
  assert.equal(offset(mapByteOffsetToUtf16(bytes,map,b)),u);
  assert.equal(offset(mapUtf16OffsetToByte(bytes,map,u)),b);
  b+=bytesOf(scalar).length;u+=scalar.length;
 }
 assert.equal(offset(mapByteOffsetToUtf16(bytes,map,b)),text.length);
 assert.equal(offset(mapUtf16OffsetToByte(bytes,map,text.length)),bytes.length);
});
test('rechaza checkpoints manipulados después de serialización',()=>{
 const bytes=bytesOf('a'.repeat(800)),map=createByteUtf16OffsetMap({bytes,encoding:'utf-8',checkpointIntervalBytes:256}).map;
 const altered={...map,checkpoints:[map.checkpoints[0],{byteOffset:500,utf16Offset:2},map.checkpoints.at(-1)]};
 const r=mapByteOffsetToUtf16(bytes,altered,600);
 assert.equal(r.status,'rejected');assert.equal(r.error.code,'invalid-offset-map');
 const underspaced={...map,checkpoints:[map.checkpoints[0],{byteOffset:100,utf16Offset:100},...map.checkpoints.slice(1)]};
 const tooClose=mapByteOffsetToUtf16(bytes,underspaced,600);
 assert.equal(tooClose.status,'rejected');assert.equal(tooClose.error.code,'invalid-offset-map');
});


test('UTF-32LE: mapea puntos de código y excluye un BOM de cuatro bytes',()=>{
 const payload=utf32Bytes('A😀水',true),bytes=new Uint8Array([0xff,0xfe,0x00,0x00,...payload]);
 const built=createByteUtf16OffsetMap({bytes,encoding:'utf-32le',bomLength:4});
 assert.equal(built.status,'complete');
 const map=built.map;
 assert.equal(map.bomLength,4);
 assert.equal(offset(mapByteOffsetToUtf16(bytes,map,4)),0);
 assert.equal(offset(mapByteOffsetToUtf16(bytes,map,8)),1);
 assert.equal(offset(mapByteOffsetToUtf16(bytes,map,12)),3);
 assert.equal(offset(mapUtf16OffsetToByte(bytes,map,3)),12);
 assert.equal(offset(mapUtf16OffsetToByte(bytes,map,4)),16);
 assert.equal(mapByteOffsetToUtf16(bytes,map,6).error.code,'byte-offset-inside-codepoint');
 assert.equal(mapUtf16OffsetToByte(bytes,map,2).error.code,'utf16-offset-inside-surrogate-pair');
 assert.equal(mapByteOffsetToUtf16(bytes,map,1).status,'rejected');
});

test('UTF-32BE: round-trip de un texto mixto con BOM',()=>{
 const payload=utf32Bytes('A𐐷中文😀',false),bytes=new Uint8Array([0x00,0x00,0xfe,0xff,...payload]);
 const built=createByteUtf16OffsetMap({bytes,encoding:'utf-32be',bomLength:4});
 assert.equal(built.status,'complete');
 const map=built.map;
 let byte=4,utf16=0;
 for(const scalar of ['A','𐐷','中','文','😀']){
  assert.equal(offset(mapByteOffsetToUtf16(bytes,map,byte)),utf16);
  byte+=4;utf16+=scalar.length;
 }
 assert.equal(offset(mapByteOffsetToUtf16(bytes,map,byte)),utf16);
 assert.equal(offset(mapUtf16OffsetToByte(bytes,map,utf16)),byte);
});

test('UTF-32 rechaza sustitutos, scalar fuera de rango y secuencias truncadas',()=>{
 for(const data of [
  new Uint8Array([0x00,0xd8,0x00,0x00]),
  new Uint8Array([0x00,0x00,0x11,0x00]),
  new Uint8Array([0x41,0x00,0x00])
 ]) {
  const result=createByteUtf16OffsetMap({bytes:data,encoding:'utf-32le'});
  assert.equal(result.status,'rejected');
  assert.equal(result.error.code,'invalid-or-truncated-sequence');
 }
});

test('UTF-32 valida BOM de endianness y checkpoints serializados',()=>{
 const bytes=new Uint8Array([0xff,0xfe,0x00,0x00,0x41,0x00,0x00,0x00]);
 const good=createByteUtf16OffsetMap({bytes,encoding:'utf-32le',bomLength:4});
 assert.equal(good.status,'complete');
 assert.equal(createByteUtf16OffsetMap({bytes,encoding:'utf-32be',bomLength:4}).status,'rejected');
 const altered={...good.map,bomLength:2};
 assert.equal(mapByteOffsetToUtf16(bytes,altered,4).status,'rejected');
});
