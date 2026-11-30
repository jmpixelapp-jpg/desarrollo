import test from "node:test";
import assert from "node:assert/strict";
import { readTextDocument as read } from "../dist/index.js";
const bytes=(...values)=>new Uint8Array(values);
const utf8=text=>new TextEncoder().encode(text);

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
