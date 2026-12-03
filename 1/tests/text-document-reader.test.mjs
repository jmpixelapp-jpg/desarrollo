import test from "node:test";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import { readTextDocument as read, mapByteOffsetToUtf16, mapUtf16OffsetToByte } from "../dist/index.js";
const bytes=(...values)=>new Uint8Array(values);
const utf8=text=>new TextEncoder().encode(text);
const utf32=(text,little=true)=>{
  const out=[];
  for(const character of text){
    const cp=character.codePointAt(0);
    if(little)out.push(cp&255,(cp>>>8)&255,(cp>>>16)&255,(cp>>>24)&255);
    else out.push((cp>>>24)&255,(cp>>>16)&255,(cp>>>8)&255,cp&255);
  }
  return new Uint8Array(out);
};

test("lee UTF-8 y preserva LF/CRLF",()=>{const text="Título\r\nlínea\nfin";const r=read({fileName:"novela.TXT",bytes:utf8(text)});assert.equal(r.status,"complete");assert.equal(r.document.text,text);});
test("retira BOM UTF-8 sin eliminar U+FEFF interno",()=>{const payload=utf8("A\uFEFFB");const r=read({fileName:"libro.md",bytes:new Uint8Array([239,187,191,...payload])});assert.equal(r.status,"complete");assert.equal(r.document.text,"A\uFEFFB");});
test("decodifica UTF-16LE",()=>{const r=read({fileName:"a.txt",bytes:bytes(255,254,65,0,61,216,0,222)});assert.equal(r.status,"complete");assert.equal(r.document.text,"A😀");});
test("decodifica UTF-16BE",()=>{const r=read({fileName:"a.md",bytes:bytes(254,255,0,65,216,61,222,0)});assert.equal(r.status,"complete");assert.equal(r.document.text,"A😀");});
test("rechaza UTF-8 malformado sin reemplazo",()=>{const r=read({fileName:"a.txt",bytes:bytes(65,195,40)});assert.equal(r.status,"rejected");assert.equal(r.error.code,"text-decoding-failed");});
test("Windows-1252 solo se utiliza si se declara",()=>{const r=read({fileName:"legacy.txt",bytes:bytes(80,114,101,99,105,111,32,128),encoding:"windows-1252"});assert.equal(r.status,"complete");assert.equal(r.document.text,"Precio €");});
test("rechaza conflicto entre BOM y configuración",()=>{const r=read({fileName:"a.txt",bytes:bytes(255,254,65,0),encoding:"utf-8"});assert.equal(r.error.code,"encoding-bom-conflict");});
test("rechaza formato no implementado y exceso de bytes",()=>{assert.equal(read({fileName:"a.pdf",bytes:bytes(1)}).error.code,"unsupported-text-format");assert.equal(read({fileName:"a.txt",bytes:bytes(1,2),maxBytes:1}).error.code,"source-byte-budget-exceeded");});
test("rechaza UTF-16 truncado",()=>{const r=read({fileName:"a.txt",bytes:bytes(255,254,65)});assert.equal(r.error.code,"text-decoding-failed");});
test("admite archivo Markdown vacío",()=>{const r=read({fileName:"a.markdown",bytes:bytes()});assert.equal(r.status,"complete");assert.equal(r.document.text,"");});

test("el snapshot expone el mapa reversible byte↔UTF-16",()=>{const original="Aé😀水";const source=utf8(original);const r=read({fileName:"mapa.txt",bytes:source});assert.equal(r.status,"complete");assert.equal(r.document.offsetMap.textLengthUtf16,original.length);assert.equal(r.document.offsetMap.byteLength,source.length);assert.equal(r.document.offsetMap.encoding,"utf-8");});


test("decodifica UTF-32LE con BOM, conserva U+FEFF interno y genera offsets exactos",()=>{
  const text="A😀水"+String.fromCharCode(0xfeff);
  const payload=utf32(text,true);
  const source=new Uint8Array([0xff,0xfe,0x00,0x00,...payload]);
  const result=read({fileName:"utf32-le.txt",bytes:source});
  assert.equal(result.status,"complete");
  assert.equal(result.document.encoding,"utf-32le");
  assert.equal(result.document.bom,"utf-32le");
  assert.equal(result.document.text,text);
  assert.equal(result.document.offsetMap.bomLength,4);
  assert.equal(result.document.offsetMap.textLengthUtf16,text.length);
  assert.equal(mapByteOffsetToUtf16(source,result.document.offsetMap,4).offset,0);
  assert.equal(mapByteOffsetToUtf16(source,result.document.offsetMap,12).offset,3);
  assert.equal(mapUtf16OffsetToByte(source,result.document.offsetMap,3).offset,12);
  assert.equal(mapUtf16OffsetToByte(source,result.document.offsetMap,2).status,"rejected");
});

test("decodifica UTF-32BE con BOM y verifica conversión byte↔UTF-16",()=>{
  const text="Inicio𐐷中文fin";
  const payload=utf32(text,false);
  const source=new Uint8Array([0x00,0x00,0xfe,0xff,...payload]);
  const result=read({fileName:"utf32-be.md",bytes:source});
  assert.equal(result.status,"complete");
  assert.equal(result.document.encoding,"utf-32be");
  assert.equal(result.document.bom,"utf-32be");
  assert.equal(result.document.text,text);
  assert.equal(mapByteOffsetToUtf16(source,result.document.offsetMap,source.length).offset,text.length);
  assert.equal(mapUtf16OffsetToByte(source,result.document.offsetMap,0).offset,4);
});

test("UTF-32 sin BOM requiere codificación declarada",()=>{
  const text="Hello";
  const payload=utf32(text,true);
  const implicit=read({fileName:"utf32.txt",bytes:payload});
  const explicit=read({fileName:"utf32.txt",bytes:payload,encoding:"utf-32le"});
  assert.equal(implicit.status,"complete");
  assert.equal(implicit.document.encoding,"utf-8");
  assert.notEqual(implicit.document.text,text);
  assert.equal(explicit.status,"complete");
  assert.equal(explicit.document.text,text);
});

test("rechaza UTF-32 truncado, sustitutos aislados y valores fuera de Unicode",()=>{
  const truncated=read({fileName:"bad.txt",bytes:new Uint8Array([0xff,0xfe,0x00,0x00,0x41,0x00,0x00])});
  const surrogate=read({fileName:"bad.txt",bytes:new Uint8Array([0xff,0xfe,0x00,0x00,0x00,0x00,0x00,0xd8])});
  const outOfRange=read({fileName:"bad.txt",bytes:new Uint8Array([0xff,0xfe,0x00,0x00,0x00,0x00,0x11,0x00])});
  assert.equal(truncated.status,"rejected");
  assert.equal(surrogate.status,"rejected");
  assert.equal(outOfRange.status,"rejected");
  assert.equal(truncated.error.code,"text-decoding-failed");
  assert.equal(surrogate.error.code,"text-decoding-failed");
  assert.equal(outOfRange.error.code,"text-decoding-failed");
});

test("rechaza un BOM UTF-32 que contradice una codificación UTF-16 solicitada",()=>{
  const source=new Uint8Array([0xff,0xfe,0x00,0x00,0x41,0x00,0x00,0x00]);
  const result=read({fileName:"bom-conflict.txt",bytes:source,encoding:"utf-16le"});
  assert.equal(result.status,"rejected");
  assert.equal(result.error.code,"encoding-bom-conflict");
});


test("captura los bytes reales aunque subarray haya sido sobrescrito", () => {
  const source = utf8("Actual");
  Object.defineProperty(source, "subarray", {
    value: () => utf8("Forged")
  });
  const result = read({ fileName: "snapshot.txt", bytes: source });
  assert.equal(result.status, "complete");
  assert.equal(result.document.text, "Actual");
  assert.equal(result.document.byteLength, 6);
});

test("el presupuesto se comprueba con la longitud intrínseca, no con byteLength propio", () => {
  const source = utf8("bytes");
  Object.defineProperty(source, "byteLength", { value: 1 });
  const result = read({ fileName: "budget.txt", bytes: source, maxBytes: 2 });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "source-byte-budget-exceeded");
});

test("acepta Uint8Array de otro realm y conserva su contenido", () => {
  const foreign = runInNewContext('new Uint8Array([65, 66, 67])');
  const result = read({ fileName: "foreign.txt", bytes: foreign });
  assert.equal(result.status, "complete");
  assert.equal(result.document.text, "ABC");
});

test("rechaza SharedArrayBuffer de otro realm", () => {
  const foreignSharedBuffer = runInNewContext("new SharedArrayBuffer(4)");
  const view = new Uint8Array(foreignSharedBuffer);
  view.set(utf8("Test"));
  const result = read({ fileName: "shared.txt", bytes: view });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "shared-byte-buffer-not-supported");
});

test("rechaza una vista cuyo ArrayBuffer ya fue desconectado", () => {
  const detached = new Uint8Array([65, 66, 67]);
  structuredClone(detached.buffer, { transfer: [detached.buffer] });
  const result = read({ fileName: "detached.txt", bytes: detached });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-byte-buffer");
});

test("rechaza ArrayBuffer redimensionables cuando el host los admite", t => {
  if (Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "resizable")?.get === undefined) {
    t.skip("El host no expone ArrayBuffer redimensionables.");
    return;
  }
  const buffer = new ArrayBuffer(4, { maxByteLength: 8 });
  const result = read({ fileName: "resizable.txt", bytes: new Uint8Array(buffer) });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "resizable-byte-buffer-not-supported");
});


test("el lector contiene getters y proxies que lanzan excepciones", () => {
  const input = {
    fileName: "valid.txt",
    bytes: utf8("Must not throw")
  };
  Object.defineProperty(input, "fileName", {
    enumerable: true,
    get() { throw new Error("private property exception"); }
  });
  const getterResult = read(input);
  assert.equal(getterResult.status, "rejected");
  assert.equal(getterResult.error.code, "invalid-input");
  assert.equal(getterResult.error.message.includes("private property exception"), false);

  const proxy = new Proxy({}, {
    get(_target, property) {
      if (property === "fileName") throw new Error("proxy property trap");
      return undefined;
    }
  });
  const proxyResult = read(proxy);
  assert.equal(proxyResult.status, "rejected");
  assert.equal(proxyResult.error.code, "invalid-input");
});
