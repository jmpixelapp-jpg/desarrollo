import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LANGUAGE_RUNTIME_PROFILE_EXPECTED_COUNT,
  LANGUAGE_RUNTIME_PROFILE_VERSION,
  listLanguageRuntimeProfiles,
  resolveLanguageRuntimeProfile
} from '../dist/language-runtime-profile.js';
import { LANGUAGE_CATALOG } from '../dist/language-catalog.js';

test('publica un perfil versionado por cada uno de los 30 idiomas base', () => {
  const profiles = listLanguageRuntimeProfiles();
  assert.equal(LANGUAGE_RUNTIME_PROFILE_VERSION, '1.0.0');
  assert.equal(LANGUAGE_RUNTIME_PROFILE_EXPECTED_COUNT, 30);
  assert.equal(profiles.length, 30);
  assert.equal(new Set(profiles.map((profile) => profile.baseLanguage)).size, 30);
  assert.deepEqual(profiles.map((profile) => profile.baseLanguage), LANGUAGE_CATALOG.map((entry) => entry.tag));
});


test('resuelve etiquetas base y variantes sin perder el locale solicitado', () => {
  for (const entry of LANGUAGE_CATALOG) {
    for (const tag of [entry.tag, ...entry.variants]) {
      const result = resolveLanguageRuntimeProfile(tag);
      assert.equal(result.status, 'resolved', tag);
      assert.equal(result.canonicalTag, tag, tag);
      assert.equal(result.baseLanguage, entry.tag, tag);
      assert.equal(result.isVariant, tag !== entry.tag, tag);
      assert.equal(result.profile.baseLanguage, entry.tag, tag);
      assert.ok(result.profile.knownLocaleTags.includes(tag), tag);
    }
  }
});


test('und, mul, idiomas no catalogados y variantes desconocidas no inventan perfiles', () => {
  for (const tag of ['und', 'mul', 'xx-US', 'pt-AO', 'en-US-u-ca-gregory']) {
    assert.equal(resolveLanguageRuntimeProfile(tag).status, 'not-resolved', tag);
  }
});


test('la política de normalización preserva siempre la fuente', () => {
  for (const profile of listLanguageRuntimeProfiles()) {
    assert.equal(profile.normalization.sourceMutation, 'never', profile.baseLanguage);
    assert.deepEqual(profile.normalization.reversibleProjectionForms, ['NFC', 'NFD']);
    assert.equal(profile.normalization.offsetMapModule, 'reversible-unicode-normalization');
    assert.equal(profile.normalization.graphemeAuditModule, 'unicode-grapheme-audit');
    assert.equal(profile.normalization.localeSpecificRules, 'not-implemented');
  }
});


test('separa segmentación estructural disponible de segmentación lingüística pendiente', () => {
  for (const profile of listLanguageRuntimeProfiles()) {
    assert.deepEqual(profile.segmentation.structuralBlocks.formats, ['txt', 'md']);
    assert.equal(profile.segmentation.structuralBlocks.module, 'structural-segmenter');
    assert.equal(profile.segmentation.structuralBlocks.state, 'implemented-generic');
    assert.equal(profile.segmentation.words, 'not-implemented');
    assert.equal(profile.segmentation.sentences, 'not-implemented');
    assert.equal(profile.segmentation.clauses, 'not-implemented');
    assert.equal(profile.segmentation.dialogue, 'not-implemented');
  }
});


test('marca requisitos de segmentación de escrituras sin espacios como pendientes', () => {
  for (const tag of ['zh', 'ja', 'ko', 'th']) {
    const result = resolveLanguageRuntimeProfile(tag);
    assert.equal(result.status, 'resolved');
    assert.ok(result.profile.segmentation.requiredValidation.includes('dictionary-or-statistical-word-segmentation'), tag);
  }
});


test('marca el requisito de orden lógico bidi para idiomas RTL', () => {
  for (const tag of ['ar', 'ur', 'fa', 'he']) {
    const result = resolveLanguageRuntimeProfile(tag);
    assert.equal(result.status, 'resolved');
    assert.equal(result.profile.defaultDirection, 'rtl');
    assert.ok(result.profile.segmentation.requiredValidation.includes('bidi-aware-logical-order'));
    assert.equal(result.profile.typography.visualOrderReconstruction, 'not-implemented');
  }
});


test('puntuación se preserva sin reescritura por locale', () => {
  for (const profile of listLanguageRuntimeProfiles()) {
    assert.equal(profile.punctuation.state, 'preserve-only');
    assert.equal(profile.punctuation.sourceMutation, 'never');
    assert.equal(profile.punctuation.localeRules, 'not-assigned');
    assert.equal(profile.punctuation.normalization, 'no-substitution');
  }
});


test('transliteración no se declara disponible sin esquema y pruebas', () => {
  for (const profile of listLanguageRuntimeProfiles()) {
    assert.equal(profile.transliteration.state, 'not-implemented');
    assert.deepEqual(profile.transliteration.schemes, []);
    assert.equal(profile.transliteration.reversible, 'not-validated');
  }
});


test('no declara fuentes léxicas ni licencias que no estén registradas', () => {
  for (const profile of listLanguageRuntimeProfiles()) {
    assert.equal(profile.resources.state, 'no-resources-registered');
    assert.deepEqual(profile.resources.resourceIds, []);
    assert.equal(profile.resources.thirdPartyDependencies, 'none');
    assert.equal(profile.resources.licenceReview, 'not-applicable-until-resource-added');
    assert.equal(profile.resources.checksumPolicy, 'required-before-resource-registration');
  }
});


test('tipografía declara scripts/dirección de catálogo sin prometer fuentes ni line breaking', () => {
  for (const profile of listLanguageRuntimeProfiles()) {
    assert.deepEqual(profile.typography.scripts, profile.scripts);
    assert.equal(profile.typography.defaultDirection, profile.defaultDirection);
    assert.equal(profile.typography.blockDirectionProfile, 'partial-generic');
    assert.equal(profile.typography.lineBreaking, 'not-validated');
    assert.equal(profile.typography.fontMetrics, 'host-provided');
  }
});


test('perfiles y estructuras anidadas son inmutables', () => {
  assert.ok(Object.isFrozen(listLanguageRuntimeProfiles()));
  for (const profile of listLanguageRuntimeProfiles()) {
    assert.ok(Object.isFrozen(profile));
    assert.ok(Object.isFrozen(profile.knownLocaleTags));
    assert.ok(Object.isFrozen(profile.normalization));
    assert.ok(Object.isFrozen(profile.segmentation));
    assert.ok(Object.isFrozen(profile.segmentation.requiredValidation));
    assert.ok(Object.isFrozen(profile.punctuation));
    assert.ok(Object.isFrozen(profile.transliteration));
    assert.ok(Object.isFrozen(profile.typography));
    assert.ok(Object.isFrozen(profile.resources));
    assert.ok(Object.isFrozen(profile.resources.resourceIds));
  }
});


test('serializa perfiles de forma determinista y solo expone datos JSON planos', () => {
  const profiles = listLanguageRuntimeProfiles();
  const first = JSON.stringify(profiles);
  const second = JSON.stringify(listLanguageRuntimeProfiles());

  assert.equal(first, second);

  const assertPlainJsonValue = (value, path = '$') => {
    if (value === undefined) assert.fail('undefined no es serializable en ' + path);
    if (typeof value === 'function' || typeof value === 'symbol' || typeof value === 'bigint') {
      assert.fail('tipo no serializable en ' + path + ': ' + typeof value);
    }
    if (value instanceof Map || value instanceof Set || value instanceof Date || value instanceof RegExp) {
      assert.fail('objeto runtime no permitido en ' + path + ': ' + value.constructor.name);
    }

    if (Array.isArray(value)) {
      value.forEach((item, index) => assertPlainJsonValue(item, path + '[' + index + ']'));
      return;
    }

    if (value !== null && typeof value === 'object') {
      assert.equal(Object.getPrototypeOf(value), Object.prototype, 'objeto no plano en ' + path);
      for (const [key, nested] of Object.entries(value)) {
        assertPlainJsonValue(nested, path + '.' + key);
      }
      return;
    }

    assert.ok(value === null || ['string', 'number', 'boolean'].includes(typeof value), 'valor JSON inválido en ' + path);
    if (typeof value === 'number') assert.ok(Number.isFinite(value), 'número no finito en ' + path);
  };

  assertPlainJsonValue(profiles);
  assert.deepEqual(JSON.parse(first), profiles);
});


test('todas las variantes catalogadas apuntan al mismo perfil base sin mutarlo', () => {
  for (const entry of LANGUAGE_CATALOG) {
    const base = resolveLanguageRuntimeProfile(entry.tag);
    assert.equal(base.status, 'resolved');
    for (const variant of entry.variants) {
      const resolved = resolveLanguageRuntimeProfile(variant);
      assert.equal(resolved.status, 'resolved');
      assert.equal(resolved.profile, base.profile);
      assert.equal(resolved.isVariant, true);
    }
  }
});


test('ningún perfil se marca como capacidad lingüística completa', () => {
  for (const profile of listLanguageRuntimeProfiles()) {
    assert.equal(profile.readiness, 'metadata-only');
    assert.ok(profile.limitations.length > 0);
    assert.ok(profile.segmentation.requiredValidation.length > 0);
  }
});


test('lista y resolución no exponen estado mutable global', () => {
  const first = listLanguageRuntimeProfiles();
  const resolved = resolveLanguageRuntimeProfile('pt-BR');
  assert.equal(resolved.status, 'resolved');
  assert.equal(first[7], resolved.profile);
  assert.equal(Object.isFrozen(first[7]), true);
  assert.throws(() => {
    first[7].normalization.reversibleProjectionForms.push('NFC');
  }, TypeError);
});
) => {
    if (value === undefined) assert.fail(`undefined no es serializable en ${path}`);
    if (typeof value === 'function' || typeof value === 'symbol' || typeof value === 'bigint') {
      assert.fail(`tipo no serializable en ${path}: ${typeof value}`);
    }
    if (value instanceof Map || value instanceof Set || value instanceof Date || value instanceof RegExp) {
      assert.fail(`objeto runtime no permitido en ${path}: ${value.constructor.name}`);
    }

    if (Array.isArray(value)) {
      value.forEach((item, index) => assertPlainJsonValue(item, `${path}[${index}]`));
      return;
    }

    if (value !== null && typeof value === 'object') {
      assert.equal(Object.getPrototypeOf(value), Object.prototype, `objeto no plano en ${path}`);
      for (const [key, nested] of Object.entries(value)) {
        assertPlainJsonValue(nested, `${path}.${key}`);
      }
      return;
    }

    assert.ok(value === null || ['string', 'number', 'boolean'].includes(typeof value), `valor JSON inválido en ${path}`);
    if (typeof value === 'number') assert.ok(Number.isFinite(value), `número no finito en ${path}`);
  };

  assertPlainJsonValue(profiles);
  assert.deepEqual(JSON.parse(first), profiles);
});


test('todas las variantes catalogadas apuntan al mismo perfil base sin mutarlo', () => {
  for (const entry of LANGUAGE_CATALOG) {
    const base = resolveLanguageRuntimeProfile(entry.tag);
    assert.equal(base.status, 'resolved');
    for (const variant of entry.variants) {
      const resolved = resolveLanguageRuntimeProfile(variant);
      assert.equal(resolved.status, 'resolved');
      assert.equal(resolved.profile, base.profile);
      assert.equal(resolved.isVariant, true);
    }
  }
});


test('ningún perfil se marca como capacidad lingüística completa', () => {
  for (const profile of listLanguageRuntimeProfiles()) {
    assert.equal(profile.readiness, 'metadata-only');
    assert.ok(profile.limitations.length > 0);
    assert.ok(profile.segmentation.requiredValidation.length > 0);
  }
});


test('lista y resolución no exponen estado mutable global', () => {
  const first = listLanguageRuntimeProfiles();
  const resolved = resolveLanguageRuntimeProfile('pt-BR');
  assert.equal(resolved.status, 'resolved');
  assert.equal(first[7], resolved.profile);
  assert.equal(Object.isFrozen(first[7]), true);
  assert.throws(() => {
    first[7].normalization.reversibleProjectionForms.push('NFC');
  }, TypeError);
});
