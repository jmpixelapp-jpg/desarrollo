import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGE_CATALOG, resolveLanguageTag } from '../dist/language-catalog.js';

test('resuelve cada variante BCP 47 declarada una sola vez y hacia su idioma base', () => {
  const seen = new Set();
  for (const entry of LANGUAGE_CATALOG) {
    for (const tag of [entry.tag, ...entry.variants]) {
      const key = tag.toLowerCase();
      assert.equal(seen.has(key), false, 'etiqueta duplicada: ' + tag);
      seen.add(key);
      const result = resolveLanguageTag(tag);
      assert.equal(result.status, 'catalogued', tag);
      assert.equal(result.canonicalTag, tag, tag);
      assert.equal(result.baseLanguage, entry.tag, tag);
      assert.equal(result.profile, entry, tag);
    }
  }
});
