import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { sha256Utf8, utf8ByteLength } from "../dist/index.js";

test("coincide con el vector SHA-256 estándar para la cadena vacía", () => {
  assert.equal(
    sha256Utf8(""),
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
  );
});

test("coincide con el vector SHA-256 estándar para abc", () => {
  assert.equal(
    sha256Utf8("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );
});

test("codifica correctamente textos UTF-8 multibyte y pares suplementarios", () => {
  const samples = ["ação", "தமிழ்", "ภาษาไทย", "مرحبا", "😀 narración", "e\u0301"];
  for (const sample of samples) {
    const expected = createHash("sha256").update(sample, "utf8").digest("hex");
    assert.equal(sha256Utf8(sample), expected, sample);
    assert.equal(utf8ByteLength(sample), Buffer.byteLength(sample, "utf8"), sample);
  }
});

test("reemplaza sustitutos aislados por U+FFFD sin romper el cálculo UTF-8", () => {
  const malformed = "a\ud800b";
  const replacement = "a\ufffdb";
  assert.equal(utf8ByteLength(malformed), 5);
  assert.equal(sha256Utf8(malformed), sha256Utf8(replacement));
});

test("rechaza entradas que no sean cadenas", () => {
  assert.throws(() => sha256Utf8(null), /requiere una cadena/);
});
