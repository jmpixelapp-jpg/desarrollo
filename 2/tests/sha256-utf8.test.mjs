import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { sha256Bytes, sha256Utf8, utf8ByteLength } from "../dist/index.js";

test("coincide con el vector SHA-256 estándar para la cadena vacía", () => {
  assert.equal(sha256Utf8(""),"e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
});
test("coincide con el vector SHA-256 estándar para abc", () => {
  assert.equal(sha256Utf8("abc"),"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});
test("coincide con SHA-256 independiente para textos Unicode y bytes UTF-8", () => {
  for(const sample of ["ação","தமிழ்","ภาษาไทย","مرحبا","😀 narración","e\u0301"]){
    const bytes=Buffer.from(sample,"utf8");
    assert.equal(sha256Bytes(bytes),createHash("sha256").update(bytes).digest("hex"));
    assert.equal(sha256Utf8(sample),createHash("sha256").update(sample,"utf8").digest("hex"));
    assert.equal(utf8ByteLength(sample),Buffer.byteLength(sample,"utf8"));
  }
});
test("calcula bytes exactos incluidos BOM y CRLF",()=>{
  for(const bytes of [Buffer.from([0xef,0xbb,0xbf,0x7b,0x7d]),Buffer.from("línea\r\n","utf8")]){
    assert.equal(sha256Bytes(bytes),createHash("sha256").update(bytes).digest("hex"));
  }
});
test("reemplaza sustitutos aislados por U+FFFD en la variante de cadena",()=>{
  const malformed="a\ud800b",replacement="a\ufffdb";
  assert.equal(utf8ByteLength(malformed),5);assert.equal(sha256Utf8(malformed),sha256Utf8(replacement));
});
test("rechaza tipos incorrectos",()=>{
  assert.throws(()=>sha256Utf8(null),/requiere una cadena/);
  assert.throws(()=>sha256Bytes("abc"),/requiere Uint8Array/);
});
