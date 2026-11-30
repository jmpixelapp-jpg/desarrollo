import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Sha256 } from '../dist/sha256.js';

const bytes = (length, seed = 17) => {
  const result = new Uint8Array(length);
  let state = seed >>> 0;
  for (let index = 0; index < length; index++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    result[index] = state >>> 24;
  }
  return result;
};
const nativeHash = (value) => createHash('sha256').update(value).digest('hex');

test('coincide con los vectores SHA-256 oficiales para entrada vacía y abc', () => {
  assert.equal(new Sha256().digestHex(), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(new Sha256().update(new TextEncoder().encode('abc')).digestHex(),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});


test('procesa correctamente longitudes alrededor de cada frontera de bloque', () => {
  for (const length of [1, 7, 55, 56, 57, 63, 64, 65, 119, 120, 127, 128, 129, 1024]) {
    const input = bytes(length, length + 9);
    assert.equal(new Sha256().update(input).digestHex(), nativeHash(input), `length=${length}`);
  }
});


test('acepta fragmentos de un byte y tamaños variables sin depender de alineación', () => {
  const input = bytes(256 * 1024 + 37);
  const hasher = new Sha256();
  for (let offset = 0; offset < input.length; offset++) {
    hasher.update(input.subarray(offset, offset + 1));
  }
  assert.equal(hasher.digestHex(), nativeHash(input));
});


test('mantiene digest correcto en entrada larga dividida en bloques no alineados', () => {
  const input = bytes(5 * 1024 * 1024 + 113);
  const hasher = new Sha256();
  const sizes = [1, 63, 64, 65, 4093, 65535, 131071];
  let offset = 0;
  let index = 0;
  while (offset < input.length) {
    const length = Math.min(sizes[index % sizes.length], input.length - offset);
    hasher.update(input.subarray(offset, offset + length));
    offset += length;
    index++;
  }
  assert.equal(hasher.digestHex(), nativeHash(input));
});


test('coincide con el vector de un millón de letras a', () => {
  const chunk = new Uint8Array(1000).fill(0x61);
  const hasher = new Sha256();
  for (let index = 0; index < 1000; index++) hasher.update(chunk);
  assert.equal(hasher.digestHex(), 'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0');
});


test('devuelve copias inmutables del digest y prohíbe actualizar tras finalizar', () => {
  const hasher = new Sha256().update(new TextEncoder().encode('stable'));
  const first = hasher.digest();
  first.fill(0);
  assert.notDeepEqual(hasher.digest(), first);
  assert.equal(hasher.digestHex(), nativeHash(new TextEncoder().encode('stable')));
  assert.throws(() => hasher.update(new Uint8Array([1])), /después de finalizar/u);
  assert.throws(() => new Sha256().update('not bytes'), TypeError);
});
