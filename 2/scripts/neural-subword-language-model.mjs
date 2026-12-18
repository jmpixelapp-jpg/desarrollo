import { createHash } from "node:crypto";
import {
  createMultilingualSubwordEncoder,
  encodeMultilingualSubwordText,
  decodeMultilingualSubwordTokens
} from "./multilingual-subword-tokenizer.mjs";
import { getNeuralCharacterSourceFamily } from "./neural-character-language-model.mjs";

const BOS = 0;
const EOS = 2;

function assert(condition, message) {
  if (!condition) throw new TypeError(message);
}

/**
 * Compute one global clipping factor for every Transformer gradient tensor.
 * The returned scale is shared by all layers, preserving their relative
 * directions; the helper never mutates parameters or gradient buffers.
 */
export function measureGlobalGradientClip(gradientArrays, maximumNorm = 1) {
  assert(Array.isArray(gradientArrays) && gradientArrays.length > 0,
    "Se requieren tensores de gradiente para clipping global.");
  assert(Number.isFinite(maximumNorm) && maximumNorm > 0,
    "El umbral de clipping global debe ser positivo y finito.");
  // Scaled sum-of-squares (LASSQ) avoids overflowing intermediate squares.
  let scale = 0;
  let sumSquares = 1;
  for (const values of gradientArrays) {
    assert(ArrayBuffer.isView(values) && !(values instanceof DataView),
      "Cada gradiente global debe ser un arreglo numérico tipado.");
    for (const value of values) {
      assert(Number.isFinite(value), "El gradiente global contiene valores no finitos.");
      const magnitude = Math.abs(value);
      if (magnitude === 0) continue;
      if (scale < magnitude) {
        const ratio = scale / magnitude;
        sumSquares = 1 + sumSquares * ratio * ratio;
        scale = magnitude;
      } else {
        const ratio = magnitude / scale;
        sumSquares += ratio * ratio;
      }
    }
  }
  const gradientNorm = scale === 0 ? 0 : scale * Math.sqrt(sumSquares);
  assert(Number.isFinite(gradientNorm),
    "La norma L2 global del gradiente excede el rango numérico finito.");
  return {
    gradientNorm,
    clipScale: gradientNorm === 0 ? 1 : Math.min(1, maximumNorm / gradientNorm),
    clipped: gradientNorm > maximumNorm
  };
}
function randomGenerator(seed) {
  let state = (seed >>> 0) || 1;
  const random = () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
  random.getState = () => state >>> 0;
  random.setState = value => {
    assert(Number.isSafeInteger(value) && value > 0 && value <= 0xffffffff,
      "Estado aleatorio BPE inválido para reanudar.");
    state = value >>> 0;
  };
  return random;
}
function softmax(logits) {
  let max = -Infinity;
  for (const value of logits) max = Math.max(max, value);
  const output = new Float64Array(logits.length);
  let total = 0;
  for (let i = 0; i < logits.length; i += 1) {
    output[i] = Math.exp(Math.max(-40, logits[i] - max));
    total += output[i];
  }
  for (let i = 0; i < output.length; i += 1) output[i] /= total;
  return output;
}
function matrix(rows, columns, random, scale) {
  const values = new Float64Array(rows * columns);
  for (let i = 0; i < values.length; i += 1) values[i] = (random() * 2 - 1) * scale;
  return values;
}
function tokenizerEncodingFingerprint(tokenizer) {
  const identity = JSON.stringify({
    version: tokenizer.version,
    vocabulary: tokenizer.vocabulary,
    merges: tokenizer.merges,
    tokenText: tokenizer.tokenText
  });
  return createHash("sha256").update(identity, "utf8").digest("hex");
}

function encodeDocuments(tokenizer, documents) {
  const encoder = createMultilingualSubwordEncoder(tokenizer);
  const tokenizerFingerprint = tokenizerEncodingFingerprint(tokenizer);
  const textEncoder = new TextEncoder();
  return documents.map(document => {
    const tokenIds = encoder.encode(document.text, { addSpecialTokens: false });
    const tokenByteLengths = tokenIds.map(id => {
      const symbol = tokenizer.vocabulary[id];
      if (symbol?.startsWith("b:")) return 1;
      if (symbol === "<BOS>" || symbol === "<UNK>" || symbol === "<EOS>") return 0;
      const rendered = tokenizer.tokenText?.[symbol];
      assert(typeof rendered === "string", "El token BPE carece de representación UTF-8 verificable.");
      return textEncoder.encode(rendered).length;
    });
    return { ...document, tokenizerFingerprint, tokenIds, tokenByteLengths };
  });
}

/**
 * Encode a validated document partition once so independent model/evaluation
 * consumers can reuse token IDs without changing sample selection.
 */
export function encodeNeuralSubwordDocuments(tokenizer, documents) {
  assert(tokenizer?.format === "data30-multilingual-character-bpe-byte-fallback",
    "Tokenizador BPE DATA-30 inválido.");
  assert(Array.isArray(documents) && documents.every(item =>
    item && typeof item.text === "string" &&
    typeof item.language === "string" && typeof item.variant === "string"),
  "Los documentos BPE necesitan texto, idioma y variante.");
  return encodeDocuments(tokenizer, documents);
}

/** Restrict the training convenience API to the train partition. */
export function encodeNeuralSubwordTrainingDocuments(tokenizer, documents) {
  assert(Array.isArray(documents) && documents.every(item => item?.split === "train"),
    "Solo se pueden codificar documentos train con el helper de entrenamiento.");
  return encodeNeuralSubwordDocuments(tokenizer, documents);
}

const ENCODED_DOCUMENT_IDENTITY_FIELDS = Object.freeze([
  "documentId", "sourceRecordId", "sourceVersion", "sourceLicense", "sourceSha256", "provenanceId", "sampleLimit"
]);

function resolveEncodedDocuments(tokenizer, documents, supplied) {
  if (supplied === undefined) return encodeDocuments(tokenizer, documents);
  const expectedTokenizerFingerprint = tokenizerEncodingFingerprint(tokenizer);
  assert(Array.isArray(supplied) && supplied.length === documents.length,
    "El cache BPE no coincide con el número de documentos.");
  const textEncoder = new TextEncoder();
  for (let index = 0; index < documents.length; index += 1) {
    const source = documents[index];
    const encoded = supplied[index];
    const identityMatches = ENCODED_DOCUMENT_IDENTITY_FIELDS.every(field =>
      (encoded?.[field] ?? null) === (source[field] ?? null));
    const tokenIdsAreValid = Array.isArray(encoded?.tokenIds) &&
      encoded.tokenIds.every(id => Number.isSafeInteger(id) && id >= 3 && id < tokenizer.vocabulary.length);
    const tokenByteLengthsAreValid = Array.isArray(encoded?.tokenByteLengths) &&
      encoded.tokenByteLengths.every(length => Number.isSafeInteger(length) && length > 0);
    const encodedByteLength = tokenByteLengthsAreValid
      ? encoded.tokenByteLengths.reduce((total, length) => total + length, 0)
      : -1;
    // A matching UTF-8 byte total is not enough: different token IDs can
    // encode different text with the same byte length. Verify the actual
    // round-trip before any optimizer consumes a caller-supplied cache.
    const roundTripsToSourceText = tokenIdsAreValid &&
      decodeMultilingualSubwordTokens(tokenizer, encoded.tokenIds) === source.text;
    const mismatchReasons = [];
    if (!encoded) mismatchReasons.push("registro-ausente");
    else {
      if (encoded.tokenizerFingerprint !== expectedTokenizerFingerprint) mismatchReasons.push("huella-tokenizer");
      if (encoded.text !== source.text) mismatchReasons.push("texto");
      if (encoded.language !== source.language) mismatchReasons.push("idioma");
      if (encoded.variant !== source.variant) mismatchReasons.push("variante");
      if (encoded.split !== source.split) mismatchReasons.push("particion");
      if (encoded.sourceId !== source.sourceId) mismatchReasons.push("sourceId");
      if (!identityMatches) mismatchReasons.push("metadatos-procedencia");
      if (!tokenIdsAreValid) mismatchReasons.push("ids-token-invalidos");
      if (!tokenByteLengthsAreValid) mismatchReasons.push("longitudes-byte-invalidas");
      if (!roundTripsToSourceText) mismatchReasons.push("reconstruccion-texto");
      if (!Array.isArray(encoded.tokenIds) || !Array.isArray(encoded.tokenByteLengths) ||
          encoded.tokenIds.length !== encoded.tokenByteLengths.length) mismatchReasons.push("longitudes-de-cache");
      if (encodedByteLength !== textEncoder.encode(source.text).byteLength) mismatchReasons.push("bytes-utf8");
    }
    if (mismatchReasons.length > 0) {
      throw new TypeError("El cache BPE no corresponde al documento train original (posición " +
        (index + 1) + "; validaciones fallidas: " + mismatchReasons.join(", ") + ").");
    }
  }
  return supplied;
}

/**
 * Measure the actual UTF-8 byte-fallback burden of a tokenizer on a document
 * partition. The optional encoded cache is validated before it is measured.
 * Reports are aggregate-only and retain no source text.
 */
export function summarizeNeuralSubwordEncodingCoverage(tokenizer, documents, suppliedEncodedDocuments) {
  assert(Array.isArray(documents) && documents.every(item =>
    item && typeof item.text === "string" && typeof item.language === "string" &&
    typeof item.variant === "string"),
  "La medición BPE necesita documentos con texto, idioma y variante.");
  const encoded = resolveEncodedDocuments(tokenizer, documents, suppliedEncodedDocuments);
  const createTotals = () => ({
    documents: 0, tokens: 0, byteFallbackTokens: 0,
    utf8Bytes: 0, byteFallbackBytes: 0
  });
  const overall = createTotals();
  const languages = new Map();
  const variants = new Map();
  const languageVariants = new Map();
  const encoder = new TextEncoder();
  const add = (totals, document, encodedDocument) => {
    const fallbackTokens = encodedDocument.tokenIds.reduce((count, id) =>
      count + (tokenizer.vocabulary[id]?.startsWith("b:") ? 1 : 0), 0);
    const utf8Bytes = encoder.encode(document.text).byteLength;
    const encodedBytes = encodedDocument.tokenByteLengths.reduce((sum, count) => sum + count, 0);
    assert(encodedBytes === utf8Bytes,
      "La medición BPE detectó una discrepancia entre bytes UTF-8 y tokens codificados.");
    totals.documents += 1;
    totals.tokens += encodedDocument.tokenIds.length;
    totals.byteFallbackTokens += fallbackTokens;
    totals.utf8Bytes += utf8Bytes;
    totals.byteFallbackBytes += fallbackTokens;
  };
  for (let index = 0; index < documents.length; index += 1) {
    const document = documents[index];
    const encodedDocument = encoded[index];
    add(overall, document, encodedDocument);
    if (!languages.has(document.language)) languages.set(document.language, createTotals());
    if (!variants.has(document.variant)) variants.set(document.variant, createTotals());
    const languageVariant = document.language + "/" + document.variant;
    if (!languageVariants.has(languageVariant)) languageVariants.set(languageVariant, createTotals());
    add(languages.get(document.language), document, encodedDocument);
    add(variants.get(document.variant), document, encodedDocument);
    add(languageVariants.get(languageVariant), document, encodedDocument);
  }
  const finish = totals => ({
    ...totals,
    byteFallbackTokenRate: totals.tokens > 0 ? totals.byteFallbackTokens / totals.tokens : 0,
    byteFallbackByteRate: totals.utf8Bytes > 0 ? totals.byteFallbackBytes / totals.utf8Bytes : 0
  });
  const sorted = map => Object.fromEntries([...map].sort(([a], [b]) => a.localeCompare(b))
    .map(([key, totals]) => [key, finish(totals)]));
  return {
    overall: finish(overall),
    byLanguage: sorted(languages),
    byVariant: sorted(variants),
    byLanguageVariant: sorted(languageVariants)
  };
}
function makeSamples(encoded, contextLength, perDocumentLimit, maxSamples, perLocaleLimit, perLanguageLimit,
  balanceSourceFamilies = false, perExternalLocaleLimit = perLocaleLimit,
  samplingUnit = "token-position-v1") {
  assert(samplingUnit === "token-position-v1" || samplingUnit === "utf8-byte-window-v1",
    "Política de muestreo de evaluación desconocida.");
  const byLocale = new Map();
  let documentOrdinal = 0;
  for (const document of encoded) {
    if (!document.tokenIds.length) { documentOrdinal += 1; continue; }
    const locale = document.language + "/" + document.variant;
    // Stable fallback identity prevents same-locale documents from collapsing
    // into one fingerprint when upstream sources omit document IDs.
    const documentIdentity = document.documentId ?? document.sourceRecordId ?? locale + "#" + documentOrdinal;
    documentOrdinal += 1;
    if (!byLocale.has(locale)) byLocale.set(locale, new Map());
    const sources = byLocale.get(locale);
    const source = document.sourceId ?? "unspecified";
    if (!sources.has(source)) sources.set(source, []);
    const bucket = sources.get(source);
    if (samplingUnit === "utf8-byte-window-v1") {
      const totalBytes = document.tokenByteLengths.reduce((sum, length) => sum + length, 0);
      const count = Math.min(perDocumentLimit, totalBytes);
      let tokenIndex = 0, tokenStart = 0;
      for (let i = 0; i < count; i += 1) {
        const byteStart = Math.floor(i * totalBytes / count);
        const byteEnd = Math.floor((i + 1) * totalBytes / count);
        while (tokenIndex < document.tokenIds.length - 1 &&
          byteStart >= tokenStart + document.tokenByteLengths[tokenIndex]) {
          tokenStart += document.tokenByteLengths[tokenIndex];
          tokenIndex += 1;
        }
        const context = Array.from({ length: contextLength }, (_, offset) => {
          const index = tokenIndex - contextLength + offset;
          return index < 0 ? BOS : document.tokenIds[index];
        });
        const targetTokenBytes = document.tokenByteLengths[tokenIndex];
        const windowBytes = byteEnd - byteStart;
        assert(Number.isSafeInteger(targetTokenBytes) && targetTokenBytes > 0 &&
          Number.isSafeInteger(windowBytes) && windowBytes > 0,
        "La ventana UTF-8 debe apuntar a un token objetivo con bytes positivos.");
        // Extrapolate the sampled token NLL across the fixed byte window. The
        // same window coordinates remain comparable across tokenizer versions.
        const lossWeight = windowBytes / targetTokenBytes;
        assert(Number.isFinite(lossWeight) && lossWeight > 0, "Peso de pérdida UTF-8 inválido.");
        bucket.push({
          context, target: document.tokenIds[tokenIndex], locale, source,
          targetUtf8Bytes: windowBytes, lossWeight, samplingUnit,
          documentId: documentIdentity,
          byteWindowStart: byteStart, byteWindowEnd: byteEnd
        });
      }
      continue;
    }
    const count = Math.min(perDocumentLimit, document.tokenIds.length + 1);
    for (let i = 0; i < count; i += 1) {
      const position = (count === 1 ? document.tokenIds.length : Math.round(i * document.tokenIds.length / (count - 1)));
      const context = Array.from({ length: contextLength }, (_, offset) => {
        const index = position - contextLength + offset;
        return index < 0 ? BOS : document.tokenIds[index];
      });
      const target = position === document.tokenIds.length ? EOS : document.tokenIds[position];
      const targetUtf8Bytes = position === document.tokenIds.length ? 0 : document.tokenByteLengths[position];
      bucket.push({ context, target, locale, source, targetUtf8Bytes, samplingUnit });
    }
  }

  // Split each base-language budget across that language's exact variants.
  // Dividing by all 97 locale tags penalizes languages with fewer variants.
  const localeCountByLanguage = new Map();
  const sourceFamilyBucketCountByLanguage = new Map();
  const licensedExternalLocaleCountByLanguage = new Map();
  for (const [locale, sources] of byLocale) {
    const language = locale.split("/", 1)[0];
    localeCountByLanguage.set(language, (localeCountByLanguage.get(language) ?? 0) + 1);
    if (balanceSourceFamilies && [...sources.keys()].some(source =>
      getNeuralCharacterSourceFamily(source) === "licensed-external")) {
      licensedExternalLocaleCountByLanguage.set(language,
        (licensedExternalLocaleCountByLanguage.get(language) ?? 0) + 1);
    }
    // Source-family admission is required only when family balancing is
    // enabled. Ordinary source round-robin must remain usable for unclassified
    // fixtures and intake candidates without promoting them to a family.
    const bucketCount = balanceSourceFamilies
      ? new Set([...sources.keys()].map(getNeuralCharacterSourceFamily)).size
      : 1;
    sourceFamilyBucketCountByLanguage.set(language,
      (sourceFamilyBucketCountByLanguage.get(language) ?? 0) + bucketCount);
  }
  const globalLanguageBudget = Math.max(1, Math.floor(maxSamples / Math.max(1, localeCountByLanguage.size)));
  const desiredLanguageQuota = Math.min(perLanguageLimit, globalLanguageBudget);
  const localeSampleQuotasByLanguage = Object.fromEntries([...localeCountByLanguage].sort((a, b) =>
    a[0].localeCompare(b[0])).map(([language, count]) => [
      language, Math.min(balanceSourceFamilies ? Math.max(perLocaleLimit, perExternalLocaleLimit) : perLocaleLimit,
        balanceSourceFamilies ? desiredLanguageQuota : Math.max(1, Math.ceil(desiredLanguageQuota / count)))
    ]));

  // Interleave sources within each exact locale. When enabled, balance
  // licensed-external against project-original before interleaving source IDs.
  // This keeps many small project shards from drowning out one independent feed.
  const localeSamples = new Map();
  for (const [locale, sources] of byLocale) {
    const names = [...sources.keys()].sort();
    const interleaved = [];
    if (balanceSourceFamilies) {
      const namesByFamily = new Map();
      for (const source of names) {
        const family = getNeuralCharacterSourceFamily(source);
        if (!namesByFamily.has(family)) namesByFamily.set(family, []);
        namesByFamily.get(family).push(source);
      }
      const samplesByFamily = new Map();
      for (const [family, familySources] of [...namesByFamily].sort(([left], [right]) =>
        left.localeCompare(right))) {
        const familySamples = [];
        for (let cursor = 0; ; cursor += 1) {
          let added = false;
          for (const source of familySources) {
            const sample = sources.get(source)[cursor];
            if (!sample) continue;
            familySamples.push(sample);
            added = true;
          }
          if (!added) break;
        }
        samplesByFamily.set(family, familySamples);
      }
      const families = [...samplesByFamily.keys()].sort();
      for (let cursor = 0; ; cursor += 1) {
        let added = false;
        for (const family of families) {
          const sample = samplesByFamily.get(family)[cursor];
          if (sample) { interleaved.push(sample); added = true; }
        }
        if (!added) break;
      }
    } else {
      for (let cursor = 0; ; cursor += 1) {
        let added = false;
        for (const source of names) {
          const sample = sources.get(source)[cursor];
          if (sample) { interleaved.push(sample); added = true; }
        }
        if (!added) break;
      }
    }
    const language = locale.split("/", 1)[0];
    localeSamples.set(locale, balanceSourceFamilies
      ? interleaved
      : interleaved.slice(0, localeSampleQuotasByLanguage[language]));
  }

  // Pool regional variants by base language. With family balancing on,
  // licensed text may exist only on the base tag while project-authored text
  // also exists on regional tags. Balance families after combining variants,
  // not before, or those regional-only samples dilute the independent feed.
  const localesByLanguage = new Map();
  for (const [locale, samples] of localeSamples) {
    const language = locale.split("/", 1)[0];
    if (!localesByLanguage.has(language)) localesByLanguage.set(language, new Map());
    localesByLanguage.get(language).set(locale, samples);
  }
  const languageSamples = new Map();
  for (const [language, localeMap] of localesByLanguage) {
    const locales = [...localeMap.keys()].sort();
    if (balanceSourceFamilies) {
      const localeBucketsByFamily = new Map();
      for (const locale of locales) {
        const familiesAtLocale = new Map();
        for (const sample of localeMap.get(locale)) {
          const family = getNeuralCharacterSourceFamily(sample.source);
          if (!familiesAtLocale.has(family)) familiesAtLocale.set(family, []);
          familiesAtLocale.get(family).push(sample);
        }
        for (const [family, samples] of familiesAtLocale) {
          if (!localeBucketsByFamily.has(family)) localeBucketsByFamily.set(family, new Map());
          // Licensed external corpora have their own explicit locale ceiling.
          // Project-original and unclassified sources retain the normal cap.
          // The base-language quota remains the hard total optimizer budget.
          const familyLocaleLimit = family === "licensed-external"
            ? perExternalLocaleLimit : perLocaleLimit;
          localeBucketsByFamily.get(family).set(locale, samples.slice(0, familyLocaleLimit));
        }
      }
      const familySamples = new Map();
      for (const [family, familyLocales] of [...localeBucketsByFamily].sort(([a], [b]) =>
        a.localeCompare(b))) {
        const familyLocaleIds = [...familyLocales.keys()].sort();
        const samples = [];
        for (let cursor = 0; ; cursor += 1) {
          let added = false;
          for (const locale of familyLocaleIds) {
            const sample = familyLocales.get(locale)[cursor];
            if (!sample) continue;
            samples.push(sample);
            added = true;
          }
          if (!added) break;
        }
        familySamples.set(family, samples);
      }
      const families = [...familySamples.keys()].sort();
      const interleaved = [];
      for (let cursor = 0; interleaved.length < desiredLanguageQuota; cursor += 1) {
        let added = false;
        for (const family of families) {
          const sample = familySamples.get(family)[cursor];
          if (!sample) continue;
          interleaved.push(sample);
          added = true;
          if (interleaved.length >= desiredLanguageQuota) break;
        }
        if (!added) break;
      }
      languageSamples.set(language, interleaved);
    } else {
      const interleaved = [];
      for (let cursor = 0; ; cursor += 1) {
        let added = false;
        for (const locale of locales) {
          const sample = localeMap.get(locale)[cursor];
          if (sample) { interleaved.push(sample); added = true; }
        }
        if (!added) break;
      }
      languageSamples.set(language, interleaved);
    }
  }

  // Allocate a separate equal maximum to each base language. Availability
  // shortages in one language must not reduce another language's quota.
  // Unused capacity is intentionally left unused rather than over-weighting
  // high-resource languages; new data should raise the scarce-language cap.
  const languages = [...languageSamples.keys()].sort();
  const availableSamplesByLanguage = Object.fromEntries(languages.map(language => [
    language, languageSamples.get(language).length
  ]));
  // Cap each language independently. A single low-resource language must
  // never impose its availability as the ceiling for all other languages:
  // allocate round-robin up to each language's own supply and the global
  // per-language budget, then let well-resourced languages use the remaining
  // optimizer capacity without duplicating/oversampling scarce examples.
  const perLanguageSampleQuotas = Object.fromEntries(languages.map(language => [
    language, Math.min(perLanguageLimit, globalLanguageBudget,
      availableSamplesByLanguage[language])
  ]));
  const commonLanguageQuota = Math.min(...Object.values(perLanguageSampleQuotas));
  const selected = [];
  const selectedSamplesByLanguage = Object.fromEntries(languages.map(language => [language, 0]));
  for (let cursor = 0; selected.length < maxSamples; cursor += 1) {
    let added = false;
    for (const language of languages) {
      if (cursor >= perLanguageSampleQuotas[language]) continue;
      const sample = languageSamples.get(language)[cursor];
      if (!sample) continue;
      selected.push(sample);
      selectedSamplesByLanguage[language] += 1;
      added = true;
      if (selected.length >= maxSamples) break;
    }
    if (!added) break;
  }
  return {
    samples: selected,
    availableSamplesByLanguage,
    selectedSamplesByLanguage,
    perLanguageSampleQuotas,
    unusedSampleBudget: Math.max(0, maxSamples - selected.length),
    localeCountByLanguage: Object.fromEntries([...localeCountByLanguage].sort((a,b)=>a[0].localeCompare(b[0]))),
    sourceFamilyBucketCountByLanguage: Object.fromEntries([...sourceFamilyBucketCountByLanguage]
      .sort((a,b)=>a[0].localeCompare(b[0]))),
    licensedExternalLocaleCountByLanguage: Object.fromEntries([...licensedExternalLocaleCountByLanguage]
      .sort((a,b)=>a[0].localeCompare(b[0]))),
    commonLanguageQuota,
    globalLanguageBudget,
    perLocaleSampleQuotasByLanguage: localeSampleQuotasByLanguage,
    configuredPerLocaleSampleLimit: perLocaleLimit,
    configuredPerExternalLocaleSampleLimit: perExternalLocaleLimit,
    configuredPerLanguageLimit: perLanguageLimit,
    configuredPerDocumentLimit: perDocumentLimit,
    balanceSourceFamilies
  };
}
function forward(model, context) {
  const features = new Float64Array(model.contextLength * model.embeddingSize);
  for (let p = 0; p < context.length; p += 1) {
    const source = context[p] * model.embeddingSize;
    for (let d = 0; d < model.embeddingSize; d += 1) {
      features[p * model.embeddingSize + d] = model.embeddings[source + d];
    }
  }
  const hidden = new Float64Array(model.hiddenSize);
  for (let h = 0; h < model.hiddenSize; h += 1) {
    let value = model.inputBias[h];
    const offset = h * features.length;
    for (let j = 0; j < features.length; j += 1) value += model.inputWeights[offset + j] * features[j];
    hidden[h] = Math.tanh(value);
  }
  const logits = new Float64Array(model.vocabularySize);
  for (let token = 0; token < model.vocabularySize; token += 1) {
    let value = model.outputBias[token];
    const offset = token * model.hiddenSize;
    for (let h = 0; h < model.hiddenSize; h += 1) value += model.outputWeights[offset + h] * hidden[h];
    logits[token] = value;
  }
  return { features, hidden, probabilities: softmax(logits) };
}
function createMlpGradientBuffers(model) {
  return {
    outputWeights: new Float64Array(model.outputWeights.length),
    outputBias: new Float64Array(model.outputBias.length),
    inputWeights: new Float64Array(model.inputWeights.length),
    inputBias: new Float64Array(model.inputBias.length),
    embeddings: new Float64Array(model.embeddings.length),
    hidden: new Float64Array(model.hiddenSize),
    features: new Float64Array(model.contextLength * model.embeddingSize)
  };
}
function trainStep(model, sample, learningRate, gradientClipNorm, gradients) {
  const { context, target } = sample;
  const pass = forward(model, context);
  const errors = pass.probabilities;
  const loss = -Math.log(Math.max(1e-12, errors[target]));
  errors[target] -= 1;
  const { outputWeights, outputBias, inputWeights, inputBias, embeddings, hidden, features } = gradients;
  outputWeights.fill(0);
  outputBias.set(errors);
  inputWeights.fill(0);
  inputBias.fill(0);
  embeddings.fill(0);
  hidden.fill(0);
  features.fill(0);

  // Backpropagate against the same pre-update parameter snapshot. The former
  // in-loop SGD update mixed old and new output weights while calculating the
  // hidden gradient, and clipped each hidden unit independently rather than
  // controlling the norm of the complete MLP update.
  for (let token = 0; token < model.vocabularySize; token += 1) {
    const gradient = errors[token];
    const offset = token * model.hiddenSize;
    for (let h = 0; h < model.hiddenSize; h += 1) {
      hidden[h] += model.outputWeights[offset + h] * gradient;
      outputWeights[offset + h] = gradient * pass.hidden[h];
    }
  }
  for (let h = 0; h < model.hiddenSize; h += 1) {
    const gradient = hidden[h] * (1 - pass.hidden[h] ** 2);
    inputBias[h] = gradient;
    const offset = h * pass.features.length;
    for (let j = 0; j < pass.features.length; j += 1) {
      features[j] += model.inputWeights[offset + j] * gradient;
      inputWeights[offset + j] = gradient * pass.features[j];
    }
  }
  for (let p = 0; p < context.length; p += 1) {
    const tokenOffset = context[p] * model.embeddingSize;
    for (let d = 0; d < model.embeddingSize; d += 1) {
      embeddings[tokenOffset + d] += features[p * model.embeddingSize + d];
    }
  }

  const clipping = measureGlobalGradientClip(
    [outputWeights, outputBias, inputWeights, inputBias, embeddings], gradientClipNorm
  );
  const scale = clipping.clipScale;
  const apply = (parameters, values) => {
    for (let i = 0; i < parameters.length; i += 1) {
      parameters[i] -= learningRate * values[i] * scale;
    }
  };
  apply(model.outputWeights, outputWeights);
  apply(model.outputBias, outputBias);
  apply(model.inputWeights, inputWeights);
  apply(model.inputBias, inputBias);
  apply(model.embeddings, embeddings);
  return { loss, gradientNorm: clipping.gradientNorm, clipped: clipping.clipped };
}
function score(model, samples) {
  let loss = 0, effectiveSamples = 0, correctWeight = 0, unknownTargets = 0, targetUtf8Bytes = 0;
  for (const sample of samples) {
    const probabilities = forward(model, sample.context).probabilities;
    let best = 0;
    for (let i = 1; i < probabilities.length; i += 1) if (probabilities[i] > probabilities[best]) best = i;
    const weight = sample.lossWeight ?? 1;
    if (best === sample.target) correctWeight += weight;
    if (sample.target === 1) unknownTargets += 1;
    loss -= Math.log(Math.max(1e-12, probabilities[sample.target])) * weight;
    effectiveSamples += weight;
    targetUtf8Bytes += sample.targetUtf8Bytes ?? 0;
  }
  const crossEntropy = effectiveSamples > 0 ? loss / effectiveSamples : 0;
  return {
    samples: samples.length, effectiveSamples, crossEntropy, perplexity: Math.exp(Math.min(20, crossEntropy)),
    nextTokenAccuracy: effectiveSamples > 0 ? correctWeight / effectiveSamples : 0, unknownTargets,
    targetUtf8Bytes,
    bitsPerByte: targetUtf8Bytes > 0 ? loss / Math.LN2 / targetUtf8Bytes : null,
    ...summarizeSamplePositionIdentity(samples)
  };
}
function createSubwordTrainingFingerprint(modelType, tokenizer, documents, config, checkpointId) {
  const { epochs: _ignoredEpochs, ...fingerprintConfig } = config;
  const hash = createHash("sha256");
  hash.update(JSON.stringify({
    modelType,
    checkpointId,
    tokenizerVersion: tokenizer.version,
    vocabulary: tokenizer.vocabulary,
    merges: tokenizer.merges ?? null,
    tokenText: tokenizer.tokenText ?? null,
    config: fingerprintConfig
  }));
  for (const document of documents) {
    hash.update("\n").update(JSON.stringify({
      text: document.text.normalize("NFC"),
      language: document.language,
      variant: document.variant,
      split: document.split ?? null,
      documentId: document.documentId ?? null,
      sourceId: document.sourceId ?? "unspecified",
      sourceRecordId: document.sourceRecordId ?? null,
      sourceVersion: document.sourceVersion ?? null,
      sourceLicense: document.sourceLicense ?? null,
      sourceSha256: document.sourceSha256 ?? null,
      provenanceId: document.provenanceId ?? null,
      sampleLimit: document.sampleLimit ?? null
    }));
  }
  return hash.digest("hex");
}

function assertCheckpointOptions(options, modelType) {
  const checkpointId = options.checkpointId ?? modelType;
  assert(typeof checkpointId === "string" && /^[a-z0-9][a-z0-9._-]{0,127}$/iu.test(checkpointId),
    "checkpointId BPE inválido.");
  assert(options.onEpochCheckpoint === undefined || typeof options.onEpochCheckpoint === "function",
    "onEpochCheckpoint BPE debe ser una función síncrona.");
  return { checkpointId, resumeCheckpoint: options.resumeCheckpoint ?? null, onEpochCheckpoint: options.onEpochCheckpoint };
}

function restoreCheckpointWeights(saved, entries, label) {
  const restored = {};
  for (const [key, expectedLength] of Object.entries(entries)) {
    const values = saved[key];
    assert(Array.isArray(values) && values.length === expectedLength && values.every(Number.isFinite),
      "Pesos incompatibles en checkpoint BPE: " + label + "." + key);
    restored[key] = Float64Array.from(values);
  }
  return restored;
}

function validateSubwordResumeCheckpoint(checkpoint, { modelType, checkpointId, trainingFingerprint,
  tokenizer, config, expectedNextEpoch }) {
  assert(checkpoint && typeof checkpoint === "object" &&
    checkpoint.schemaVersion === "data30-neural-subword-epoch-checkpoint/1.0.0" &&
    checkpoint.modelType === modelType && checkpoint.checkpointId === checkpointId &&
    checkpoint.trainingFingerprint === trainingFingerprint &&
    checkpoint.tokenizerVersion === tokenizer.version,
  "El checkpoint BPE no coincide con el corpus, tokenizador, candidato o configuración.");
  assert(Number.isSafeInteger(checkpoint.nextEpoch) && checkpoint.nextEpoch >= 1 &&
    checkpoint.nextEpoch <= expectedNextEpoch &&
    Number.isSafeInteger(checkpoint.randomState) && checkpoint.randomState > 0 &&
    checkpoint.randomState <= 0xffffffff,
  "Estado de época o generador aleatorio del checkpoint BPE inválido.");
  const saved = checkpoint.model;
  const expectedArchitecture = modelType === "data30-neural-subword-language-model"
    ? "bpe-token-embedding-context-tanh-softmax-autoregressive"
    : "one-block-one-head-causal-self-attention-residual-tanh-feedforward-bpe-autoregressive";
  assert(saved && saved.format === modelType && saved.version === "0.1.0-experimental" &&
    saved.architecture === expectedArchitecture &&
    saved.tokenizerVersion === tokenizer.version &&
    saved.vocabularySize === tokenizer.vocabulary.length &&
    Array.isArray(saved.training?.lossByEpoch) &&
    saved.training.lossByEpoch.length === checkpoint.nextEpoch &&
    saved.training.lossByEpoch.every(Number.isFinite),
  "Modelo, arquitectura o historial del checkpoint BPE inválido.");
  const { epochs: _savedEpochs, ...savedConfig } = saved.config ?? {};
  const { epochs: _currentEpochs, ...currentConfig } = config;
  assert(JSON.stringify(savedConfig) === JSON.stringify(currentConfig),
    "Los hiperparámetros del checkpoint BPE no coinciden.");
  return saved;
}
function samplesForDocuments(tokenizer, model, documents, options = {}) {
  const encoded = resolveEncodedDocuments(tokenizer, documents, options.encodedDocuments);
  const maxSamples = options.maxSamples ?? 5000;
  return makeSamples(encoded, model.contextLength, options.perDocumentLimit ?? 12,
    maxSamples, options.perLocaleSampleLimit ?? 64, options.perLanguageSampleLimit ?? maxSamples,
    false, options.perExternalLocaleSampleLimit ?? options.perLocaleSampleLimit ?? 64,
    options.samplingUnit ?? "token-position-v1").samples;
}
function summarizeSamplePositionIdentity(samples) {
  const byteWindows = samples.filter(sample => sample.samplingUnit === "utf8-byte-window-v1");
  if (byteWindows.length === 0) return {
    samplingUnit: "token-position-v1", byteWindowCount: 0, byteWindowPositionFingerprint: null
  };
  const identity = byteWindows.map(sample => [
    sample.documentId, sample.locale, sample.byteWindowStart, sample.byteWindowEnd
  ]);
  const fingerprint = createHash("sha256").update(JSON.stringify(identity), "utf8").digest("hex");
  return {
    samplingUnit: "utf8-byte-window-v1",
    byteWindowCount: byteWindows.length,
    byteWindowPositionFingerprint: fingerprint
  };
}
export function trainNeuralSubwordLanguageModel(tokenizer, trainingDocuments, options = {}) {
  assert(tokenizer?.format === "data30-multilingual-character-bpe-byte-fallback", "Tokenizador BPE DATA-30 inválido.");
  assert(Array.isArray(trainingDocuments) && trainingDocuments.length > 0 &&
    trainingDocuments.every(item => item.split === "train" && typeof item.text === "string" &&
      typeof item.language === "string" && typeof item.variant === "string"),
  "El modelo subléxico solo admite documentos train con idioma y variante.");
  const config = {
    embeddingSize: options.embeddingSize ?? 8,
    hiddenSize: options.hiddenSize ?? 16,
    contextLength: options.contextLength ?? 4,
    epochs: options.epochs ?? 1,
    learningRate: options.learningRate ?? 0.025,
    gradientClipNorm: options.gradientClipNorm ?? 5,
    maxSamples: options.maxSamples ?? 5000,
    perDocumentLimit: options.perDocumentLimit ?? 12,
    perLocaleSampleLimit: options.perLocaleSampleLimit ?? 64,
    perExternalLocaleSampleLimit: options.perExternalLocaleSampleLimit ?? options.perLocaleSampleLimit ?? 64,
    perLanguageSampleLimit: options.perLanguageSampleLimit ?? options.maxSamples ?? 5000,
    seed: options.seed ?? 30121026,
    balanceSourceFamilies: options.balanceSourceFamilies === true,
    samplingPolicyVersion: "per-language-availability-round-robin-v2"
  };
  assert(Number.isSafeInteger(config.embeddingSize) && config.embeddingSize >= 4 && config.embeddingSize <= 32, "embeddingSize inválido.");
  assert(Number.isSafeInteger(config.hiddenSize) && config.hiddenSize >= 8 && config.hiddenSize <= 64, "hiddenSize inválido.");
  assert(Number.isSafeInteger(config.contextLength) && config.contextLength >= 2 && config.contextLength <= 64, "contextLength debe estar entre 2 y 64 tokens.");
  assert(Number.isSafeInteger(config.epochs) && config.epochs >= 1 && config.epochs <= 100, "epochs inválidos.");
  assert(Number.isFinite(config.learningRate) && config.learningRate > 0 && config.learningRate <= 0.1, "learningRate inválido.");
  assert(Number.isFinite(config.gradientClipNorm) && config.gradientClipNorm > 0 &&
    config.gradientClipNorm <= 100, "gradientClipNorm debe estar entre 0 y 100.");
  assert(Number.isSafeInteger(config.perLanguageSampleLimit) && config.perLanguageSampleLimit >= 1 &&
    config.perLanguageSampleLimit <= 100000, "perLanguageSampleLimit inválido.");
  assert(Number.isSafeInteger(config.perExternalLocaleSampleLimit) &&
    config.perExternalLocaleSampleLimit >= 1 && config.perExternalLocaleSampleLimit <= 1000,
  "perExternalLocaleSampleLimit inválido.");
  const checkpointOptions = assertCheckpointOptions(options, "data30-neural-subword-language-model");
  const encodedDocuments = resolveEncodedDocuments(tokenizer, trainingDocuments, options.encodedDocuments);
  const sampleSelection = makeSamples(encodedDocuments, config.contextLength,
    config.perDocumentLimit, config.maxSamples, config.perLocaleSampleLimit, config.perLanguageSampleLimit,
    config.balanceSourceFamilies, config.perExternalLocaleSampleLimit);
  const samples = sampleSelection.samples;
  assert(samples.length >= 100, "Muestras insuficientes para el modelo subléxico.");
  const trainingFingerprint = createSubwordTrainingFingerprint(
    "data30-neural-subword-language-model", tokenizer, trainingDocuments, config, checkpointOptions.checkpointId
  );
  const inputDocumentsByLanguage = Object.fromEntries([...trainingDocuments.reduce((counts, item) => {
    counts.set(item.language, (counts.get(item.language) ?? 0) + 1); return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  const tokenizedTokensByLanguage = Object.fromEntries([...encodedDocuments.reduce((counts, item) => {
    counts.set(item.language, (counts.get(item.language) ?? 0) + item.tokenIds.length); return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  const random = randomGenerator(config.seed);
  const createInitialModel = () => ({
    format: "data30-neural-subword-language-model",
    version: "0.1.0-experimental",
    architecture: "bpe-token-embedding-context-tanh-softmax-autoregressive",
    tokenizerVersion: tokenizer.version,
    vocabularySize: tokenizer.vocabulary.length,
    contextLength: config.contextLength,
    embeddingSize: config.embeddingSize,
    hiddenSize: config.hiddenSize,
    embeddings: matrix(tokenizer.vocabulary.length, config.embeddingSize, random, 0.08),
    inputWeights: matrix(config.hiddenSize, config.embeddingSize * config.contextLength, random, 0.06),
    inputBias: new Float64Array(config.hiddenSize),
    outputWeights: matrix(tokenizer.vocabulary.length, config.hiddenSize, random, 0.04),
    outputBias: new Float64Array(tokenizer.vocabulary.length),
    config,
    training: {
      documents: trainingDocuments.length,
      documentsByLanguage: inputDocumentsByLanguage,
      tokenizedTokensByLanguage,
      samples: samples.length,
      availableSamplesByLanguage: sampleSelection.availableSamplesByLanguage,
      selectedSamplesByLanguage: sampleSelection.selectedSamplesByLanguage,
      perLanguageSampleQuotas: sampleSelection.perLanguageSampleQuotas,
      unusedSampleBudget: sampleSelection.unusedSampleBudget,
      localeCountByLanguage: sampleSelection.localeCountByLanguage,
      sourceFamilyBucketCountByLanguage: sampleSelection.sourceFamilyBucketCountByLanguage,
      commonLanguageSampleQuota: sampleSelection.commonLanguageQuota,
      globalLanguageSampleBudget: sampleSelection.globalLanguageBudget,
      perLocaleSampleQuotasByLanguage: sampleSelection.perLocaleSampleQuotasByLanguage,
      configuredPerLocaleSampleLimit: sampleSelection.configuredPerLocaleSampleLimit,
      configuredPerExternalLocaleSampleLimit: sampleSelection.configuredPerExternalLocaleSampleLimit,
      licensedExternalLocaleCountByLanguage: sampleSelection.licensedExternalLocaleCountByLanguage,
      configuredPerLanguageSampleLimit: sampleSelection.configuredPerLanguageLimit,
      configuredPerDocumentSampleLimit: sampleSelection.configuredPerDocumentLimit,
      sourceFamilyBalancingEnabled: sampleSelection.balanceSourceFamilies,
      epochs: config.epochs,
      gradientClipNorm: config.gradientClipNorm,
      lossByEpoch: [],
      gradientNormByEpoch: [],
      clippedStepsByEpoch: []
    }
  });
  let model = createInitialModel(), startEpoch = 0;
  if (checkpointOptions.resumeCheckpoint !== null) {
    const saved = validateSubwordResumeCheckpoint(checkpointOptions.resumeCheckpoint, {
      modelType: "data30-neural-subword-language-model", checkpointId: checkpointOptions.checkpointId,
      trainingFingerprint, tokenizer, config, expectedNextEpoch: config.epochs
    });
    model = {
      ...saved, config,
      ...restoreCheckpointWeights(saved, {
        embeddings: tokenizer.vocabulary.length * config.embeddingSize,
        inputWeights: config.hiddenSize * config.embeddingSize * config.contextLength,
        inputBias: config.hiddenSize,
        outputWeights: tokenizer.vocabulary.length * config.hiddenSize,
        outputBias: tokenizer.vocabulary.length
      }, "mlp"),
      training: {
        ...saved.training, epochs: config.epochs,
        lossByEpoch: [...saved.training.lossByEpoch],
        gradientNormByEpoch: [...(saved.training.gradientNormByEpoch ?? [])],
        clippedStepsByEpoch: [...(saved.training.clippedStepsByEpoch ?? [])]
      }
    };
    random.setState(checkpointOptions.resumeCheckpoint.randomState);
    startEpoch = checkpointOptions.resumeCheckpoint.nextEpoch;
  }
  const gradientBuffers = createMlpGradientBuffers(model);
  for (let epoch = startEpoch; epoch < config.epochs; epoch += 1) {
    const order = samples.map((_, index) => index);
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let loss = 0, gradientNormSum = 0, maximumGradientNorm = 0, clippedSteps = 0;
    for (const index of order) {
      const step = trainStep(model, samples[index], config.learningRate, config.gradientClipNorm, gradientBuffers);
      loss += step.loss;
      gradientNormSum += step.gradientNorm;
      maximumGradientNorm = Math.max(maximumGradientNorm, step.gradientNorm);
      if (step.clipped) clippedSteps += 1;
    }
    model.training.lossByEpoch.push(loss / samples.length);
    model.training.gradientNormByEpoch.push({
      mean: gradientNormSum / samples.length, maximum: maximumGradientNorm
    });
    model.training.clippedStepsByEpoch.push(clippedSteps);
    if (checkpointOptions.onEpochCheckpoint) {
      checkpointOptions.onEpochCheckpoint({
        schemaVersion: "data30-neural-subword-epoch-checkpoint/1.0.0",
        modelType: "data30-neural-subword-language-model",
        checkpointId: checkpointOptions.checkpointId,
        tokenizerVersion: tokenizer.version,
        trainingFingerprint,
        nextEpoch: epoch + 1,
        randomState: random.getState(),
        model: JSON.parse(serializeNeuralSubwordLanguageModel(model))
      });
    }
  }
  model.training.checkpointingEnabled = Boolean(checkpointOptions.onEpochCheckpoint || checkpointOptions.resumeCheckpoint);
  model.training.resumedFromEpoch = startEpoch;
  model.training.completedEpochs = model.training.lossByEpoch.length;
  model.training.checkpointFingerprint = trainingFingerprint;
  model.training.languages = [...new Set(trainingDocuments.map(item => item.language))].sort();
  model.training.variants = [...new Set(trainingDocuments.map(item => item.variant))].sort();
  model.training.samplesBySource = Object.fromEntries([...samples.reduce((counts, sample) => {
    counts.set(sample.source, (counts.get(sample.source) ?? 0) + 1); return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesByLanguage = Object.fromEntries([...samples.reduce((counts, sample) => {
    const language = sample.locale.split("/", 1)[0];
    counts.set(language, (counts.get(language) ?? 0) + 1); return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesByLocale = Object.fromEntries([...samples.reduce((counts, sample) => {
    counts.set(sample.locale, (counts.get(sample.locale) ?? 0) + 1); return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesByLocaleAndSource = Object.fromEntries([...samples.reduce((counts, sample) => {
    const key = sample.locale + "|" + sample.source;
    counts.set(key, (counts.get(key) ?? 0) + 1); return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesByLanguageAndSource = Object.fromEntries([...samples.reduce((counts, sample) => {
    const language = sample.locale.split("/", 1)[0];
    const key = language + "|" + sample.source;
    counts.set(key, (counts.get(key) ?? 0) + 1); return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  if (config.balanceSourceFamilies) {
    model.training.samplesBySourceFamily = Object.fromEntries([...samples.reduce((counts, sample) => {
      const family = getNeuralCharacterSourceFamily(sample.source);
      counts.set(family, (counts.get(family) ?? 0) + 1); return counts;
    }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
    model.training.samplesByLocaleAndSourceFamily = Object.fromEntries([...samples.reduce((counts, sample) => {
      const family = getNeuralCharacterSourceFamily(sample.source);
      const key = sample.locale + "|" + family;
      counts.set(key, (counts.get(key) ?? 0) + 1); return counts;
    }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  }
  model.training.sourceFamilyBalancing = config.balanceSourceFamilies;
  model.training.samplingStrategy = config.balanceSourceFamilies
    ? "round-robin-by-base-language-source-family-across-variants-tokenized-bpe-v4"
    : "round-robin-by-base-language-exact-locale-and-source-tokenized-bpe-v2";
  return model;
}
export function evaluateNeuralSubwordLanguageModel(tokenizer, model, documents, options = {}) {
  assert(model?.format === "data30-neural-subword-language-model" && model.tokenizerVersion === tokenizer.version,
    "Modelo subléxico o versión de tokenizador incompatible.");
  assert(Array.isArray(documents) && documents.every(item => typeof item.text === "string"), "Documentos de evaluación inválidos.");
  return score(model, samplesForDocuments(tokenizer, model, documents, options));
}
export function evaluateNeuralSubwordLanguageModelGroups(tokenizer, model, documents, keyFor, options = {}) {
  const supplied = options.encodedDocuments === undefined
    ? undefined : resolveEncodedDocuments(tokenizer, documents, options.encodedDocuments);
  const encodedByDocument = supplied
    ? new Map(documents.map((document, index) => [document, supplied[index]])) : null;
  const groups = new Map();
  for (const document of documents) {
    const key = keyFor(document);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(document);
  }
  const maxSamplesPerGroup = options.maxSamplesPerGroup ?? 256;
  return Object.fromEntries([...groups].sort((a, b) => a[0].localeCompare(b[0])).map(([key, rows]) => {
    const metrics = evaluateNeuralSubwordLanguageModel(tokenizer, model, rows, {
      ...options, ...(encodedByDocument ? { encodedDocuments: rows.map(row => encodedByDocument.get(row)) } : {}),
      maxSamples: maxSamplesPerGroup
    });
    return [key, {
      ...metrics,
      documents: rows.length,
      samplesPerDocument: rows.length > 0 ? metrics.samples / rows.length : 0,
      sampleLimit: maxSamplesPerGroup
    }];
  }));
}
export function generateNeuralSubwordText(tokenizer, model, prompt, options = {}) {
  assert(model?.format === "data30-neural-subword-language-model" && model.tokenizerVersion === tokenizer.version,
    "Modelo subléxico o tokenizador incompatible.");
  const maxTokens = options.maxTokens ?? 64;
  const temperature = options.temperature ?? 0.85;
  const encoded = encodeMultilingualSubwordText(tokenizer, prompt, { addSpecialTokens: false });
  let context = Array.from({ length: model.contextLength }, (_, i) =>
    encoded[encoded.length - model.contextLength + i] ?? BOS);
  const random = randomGenerator(options.seed ?? 30121026);
  const generated = [];
  for (let step = 0; step < maxTokens; step += 1) {
    const probabilities = forward(model, context).probabilities;
    const scaled = new Float64Array(probabilities.length);
    let total = 0;
    for (let i = 0; i < probabilities.length; i += 1) {
      scaled[i] = Math.pow(probabilities[i], 1 / temperature);
      if (i === BOS || i === 1 || (i === EOS && generated.length === 0)) scaled[i] = 0;
      total += scaled[i];
    }
    assert(total > 0 && Number.isFinite(total), "Distribución subléxica inválida.");
    let sample = random() * total, selected = EOS;
    for (let i = 0; i < scaled.length; i += 1) {
      sample -= scaled[i];
      if (sample <= 0) { selected = i; break; }
    }
    if (selected === EOS) break;
    generated.push(selected);
    context = [...context.slice(1), selected];
  }
  return prompt + decodeMultilingualSubwordTokens(tokenizer, generated);
}

export function serializeNeuralSubwordLanguageModel(model) {
  assert(model?.format === "data30-neural-subword-language-model", "Checkpoint subléxico inválido.");
  return JSON.stringify({
    ...model,
    embeddings: Array.from(model.embeddings),
    inputWeights: Array.from(model.inputWeights),
    inputBias: Array.from(model.inputBias),
    outputWeights: Array.from(model.outputWeights),
    outputBias: Array.from(model.outputBias)
  });
}

function transformerForward(model, context) {
  const { embeddingSize: d, contextLength: t, hiddenSize: ff, vocabularySize: v } = model;
  const x = new Float64Array(t * d);
  const q = new Float64Array(d), k = new Float64Array(t * d), value = new Float64Array(t * d);
  for (let p = 0; p < t; p += 1) {
    const tokenOffset = context[p] * d;
    for (let j = 0; j < d; j += 1) {
      x[p * d + j] = model.embeddings[tokenOffset + j] + model.positionEmbeddings[p * d + j];
    }
  }
  const qOffset = (t - 1) * d;
  for (let out = 0; out < d; out += 1) {
    let qSum = 0;
    for (let input = 0; input < d; input += 1) {
      qSum += x[qOffset + input] * model.queryWeights[input * d + out];
    }
    q[out] = qSum;
  }
  for (let p = 0; p < t; p += 1) {
    for (let out = 0; out < d; out += 1) {
      let kSum = 0, vSum = 0;
      for (let input = 0; input < d; input += 1) {
        const source = x[p * d + input];
        kSum += source * model.keyWeights[input * d + out];
        vSum += source * model.valueWeights[input * d + out];
      }
      k[p * d + out] = kSum;
      value[p * d + out] = vSum;
    }
  }
  const scores = new Float64Array(t);
  const scale = 1 / Math.sqrt(d);
  for (let p = 0; p < t; p += 1) {
    let dot = 0;
    for (let j = 0; j < d; j += 1) dot += q[j] * k[p * d + j];
    scores[p] = dot * scale;
  }
  let maxScore = -Infinity;
  for (const score of scores) maxScore = Math.max(maxScore, score);
  const attention = new Float64Array(t);
  let attentionTotal = 0;
  for (let p = 0; p < t; p += 1) {
    attention[p] = Math.exp(Math.max(-40, scores[p] - maxScore));
    attentionTotal += attention[p];
  }
  for (let p = 0; p < t; p += 1) attention[p] /= attentionTotal;
  const attended = new Float64Array(d);
  for (let p = 0; p < t; p += 1) {
    for (let j = 0; j < d; j += 1) attended[j] += attention[p] * value[p * d + j];
  }
  const residual = new Float64Array(d);
  for (let j = 0; j < d; j += 1) residual[j] = x[qOffset + j] + attended[j];
  const ffHidden = new Float64Array(ff);
  for (let h = 0; h < ff; h += 1) {
    let sum = model.feedForwardBias[h];
    for (let j = 0; j < d; j += 1) sum += residual[j] * model.feedForwardIn[j * ff + h];
    ffHidden[h] = Math.tanh(sum);
  }
  const ffOutput = new Float64Array(d);
  for (let j = 0; j < d; j += 1) {
    let sum = model.feedForwardOutBias[j];
    for (let h = 0; h < ff; h += 1) sum += ffHidden[h] * model.feedForwardOut[h * d + j];
    ffOutput[j] = sum;
  }
  const state = new Float64Array(d);
  for (let j = 0; j < d; j += 1) state[j] = residual[j] + ffOutput[j];
  const logits = new Float64Array(v);
  for (let token = 0; token < v; token += 1) {
    let sum = model.outputBias[token];
    for (let j = 0; j < d; j += 1) sum += state[j] * model.outputWeights[token * d + j];
    logits[token] = sum;
  }
  return { x, q, k, value, attention, attended, residual, ffHidden, ffOutput, state, probabilities: softmax(logits) };
}
function transformerTrainStep(model, sample, learningRate) {
  const { context, target } = sample;
  const cache = transformerForward(model, context);
  const d = model.embeddingSize, t = model.contextLength, ff = model.hiddenSize, v = model.vocabularySize;
  const dLogits = cache.probabilities;
  const loss = -Math.log(Math.max(1e-12, dLogits[target]));
  dLogits[target] -= 1;
  const dState = new Float64Array(d);
  const dOutputWeights = new Float64Array(model.outputWeights.length);
  for (let token = 0; token < v; token += 1) {
    for (let j = 0; j < d; j += 1) {
      dOutputWeights[token * d + j] = dLogits[token] * cache.state[j];
      dState[j] += model.outputWeights[token * d + j] * dLogits[token];
    }
  }
  const dFeedForwardOut = new Float64Array(model.feedForwardOut.length);
  const dFeedForwardOutBias = new Float64Array(d);
  const dFeedForwardHidden = new Float64Array(ff);
  const dResidual = new Float64Array(d);
  for (let j = 0; j < d; j += 1) {
    dFeedForwardOutBias[j] = dState[j];
    dResidual[j] = dState[j];
    for (let h = 0; h < ff; h += 1) {
      dFeedForwardOut[h * d + j] = cache.ffHidden[h] * dState[j];
      dFeedForwardHidden[h] += model.feedForwardOut[h * d + j] * dState[j];
    }
  }
  const dFeedForwardIn = new Float64Array(model.feedForwardIn.length);
  const dFeedForwardBias = new Float64Array(ff);
  for (let h = 0; h < ff; h += 1) {
    const dz = dFeedForwardHidden[h] * (1 - cache.ffHidden[h] ** 2);
    dFeedForwardBias[h] = dz;
    for (let j = 0; j < d; j += 1) {
      dFeedForwardIn[j * ff + h] = cache.residual[j] * dz;
      dResidual[j] += model.feedForwardIn[j * ff + h] * dz;
    }
  }
  const dAttention = new Float64Array(d);
  const dAttentionWeights = new Float64Array(t);
  for (let p = 0; p < t; p += 1) {
    for (let j = 0; j < d; j += 1) dAttentionWeights[p] += dResidual[j] * cache.value[p * d + j];
  }
  let weightedAttentionGradient = 0;
  for (let p = 0; p < t; p += 1) weightedAttentionGradient += cache.attention[p] * dAttentionWeights[p];
  const dScores = new Float64Array(t);
  for (let p = 0; p < t; p += 1) dScores[p] = cache.attention[p] * (dAttentionWeights[p] - weightedAttentionGradient);
  const dQuery = new Float64Array(d);
  const dKey = new Float64Array(t * d);
  const dValue = new Float64Array(t * d);
  const scale = 1 / Math.sqrt(d);
  for (let p = 0; p < t; p += 1) {
    for (let j = 0; j < d; j += 1) {
      dQuery[j] += dScores[p] * cache.k[p * d + j] * scale;
      dKey[p * d + j] = dScores[p] * cache.q[j] * scale;
      dValue[p * d + j] = cache.attention[p] * dResidual[j];
    }
  }
  const dQueryWeights = new Float64Array(model.queryWeights.length);
  const dKeyWeights = new Float64Array(model.keyWeights.length);
  const dValueWeights = new Float64Array(model.valueWeights.length);
  const dX = new Float64Array(t * d);
  const lastOffset = (t - 1) * d;
  for (let j = 0; j < d; j += 1) dX[lastOffset + j] += dResidual[j];
  for (let input = 0; input < d; input += 1) {
    for (let output = 0; output < d; output += 1) {
      dQueryWeights[input * d + output] = cache.x[lastOffset + input] * dQuery[output];
      dX[lastOffset + input] += model.queryWeights[input * d + output] * dQuery[output];
    }
  }
  for (let p = 0; p < t; p += 1) {
    for (let input = 0; input < d; input += 1) {
      for (let output = 0; output < d; output += 1) {
        dKeyWeights[input * d + output] += cache.x[p * d + input] * dKey[p * d + output];
        dValueWeights[input * d + output] += cache.x[p * d + input] * dValue[p * d + output];
        dX[p * d + input] += model.keyWeights[input * d + output] * dKey[p * d + output] +
          model.valueWeights[input * d + output] * dValue[p * d + output];
      }
    }
  }
  // Clip the complete Transformer gradient. A single outlier in one script
  // must not destabilize embeddings, attention and feed-forward weights.
  // dX is applied independently to both token and position embeddings.
  // Count it twice in the global norm because these are two parameter tensors
  // receiving the same gradient, not one shared parameter block.
  const gradientArrays = [dX, dX, dOutputWeights, dLogits, dFeedForwardOut,
    dFeedForwardOutBias, dFeedForwardIn, dFeedForwardBias,
    dQueryWeights, dKeyWeights, dValueWeights];
  const clipping = measureGlobalGradientClip(
    gradientArrays, model.config.gradientClipNorm
  );
  const { clipScale } = clipping;
  const apply = (parameter, gradient) => {
    for (let i = 0; i < parameter.length; i += 1) {
      parameter[i] -= learningRate * gradient[i] * clipScale;
    }
  };
  for (let p = 0; p < t; p += 1) {
    const tokenOffset = context[p] * d;
    for (let j = 0; j < d; j += 1) {
      const gradient = dX[p * d + j] * clipScale;
      model.embeddings[tokenOffset + j] -= learningRate * gradient;
      model.positionEmbeddings[p * d + j] -= learningRate * gradient;
    }
  }
  apply(model.outputWeights, dOutputWeights);
  apply(model.outputBias, dLogits);
  apply(model.feedForwardOut, dFeedForwardOut);
  apply(model.feedForwardOutBias, dFeedForwardOutBias);
  apply(model.feedForwardIn, dFeedForwardIn);
  apply(model.feedForwardBias, dFeedForwardBias);
  apply(model.queryWeights, dQueryWeights);
  apply(model.keyWeights, dKeyWeights);
  apply(model.valueWeights, dValueWeights);
  return { loss, gradientNorm: clipping.gradientNorm, clipped: clipping.clipped };
}
export function trainNeuralSubwordTransformer(tokenizer, trainingDocuments, options = {}) {
  assert(tokenizer?.format === "data30-multilingual-character-bpe-byte-fallback", "Tokenizador BPE DATA-30 inválido.");
  assert(Array.isArray(trainingDocuments) && trainingDocuments.length > 0 &&
    trainingDocuments.every(item => item.split === "train" && typeof item.text === "string" &&
      typeof item.language === "string" && typeof item.variant === "string"),
  "El Transformer solo admite documentos train con idioma y variante.");
  const config = {
    embeddingSize: options.embeddingSize ?? 8, hiddenSize: options.hiddenSize ?? 16,
    contextLength: options.contextLength ?? 4, epochs: options.epochs ?? 1,
    learningRate: options.learningRate ?? 0.015, gradientClipNorm: options.gradientClipNorm ?? 1,
    maxSamples: options.maxSamples ?? 3000,
    perDocumentLimit: options.perDocumentLimit ?? 8, perLocaleSampleLimit: options.perLocaleSampleLimit ?? 40,
    perExternalLocaleSampleLimit: options.perExternalLocaleSampleLimit ?? options.perLocaleSampleLimit ?? 40,
    perLanguageSampleLimit: options.perLanguageSampleLimit ?? options.maxSamples ?? 3000,
    seed: options.seed ?? 30121027,
    balanceSourceFamilies: options.balanceSourceFamilies === true,
    samplingPolicyVersion: "per-language-availability-round-robin-v2"
  };
  assert(Number.isSafeInteger(config.embeddingSize) && config.embeddingSize >= 4 && config.embeddingSize <= 32, "embeddingSize inválido.");
  assert(Number.isSafeInteger(config.hiddenSize) && config.hiddenSize >= 8 && config.hiddenSize <= 64, "hiddenSize inválido.");
  assert(Number.isSafeInteger(config.contextLength) && config.contextLength >= 2 && config.contextLength <= 64, "contextLength debe estar entre 2 y 64 tokens.");
  assert(Number.isSafeInteger(config.epochs) && config.epochs >= 1 && config.epochs <= 100, "epochs inválidos.");
  assert(Number.isFinite(config.gradientClipNorm) && config.gradientClipNorm > 0 &&
    config.gradientClipNorm <= 100, "gradientClipNorm debe estar entre 0 y 100.");
  assert(Number.isSafeInteger(config.perLanguageSampleLimit) && config.perLanguageSampleLimit >= 1 &&
    config.perLanguageSampleLimit <= 100000, "perLanguageSampleLimit inválido.");
  const checkpointOptions = assertCheckpointOptions(options, "data30-neural-subword-transformer");
  const encodedDocuments = resolveEncodedDocuments(tokenizer, trainingDocuments, options.encodedDocuments);
  const sampleSelection = makeSamples(encodedDocuments, config.contextLength,
    config.perDocumentLimit, config.maxSamples, config.perLocaleSampleLimit, config.perLanguageSampleLimit,
    config.balanceSourceFamilies, config.perExternalLocaleSampleLimit);
  const samples = sampleSelection.samples;
  assert(samples.length >= 100, "Muestras insuficientes para el Transformer.");
  const trainingFingerprint = createSubwordTrainingFingerprint(
    "data30-neural-subword-transformer", tokenizer, trainingDocuments, config, checkpointOptions.checkpointId
  );
  const inputDocumentsByLanguage = Object.fromEntries([...trainingDocuments.reduce((counts, item) => {
    counts.set(item.language, (counts.get(item.language) ?? 0) + 1); return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  const tokenizedTokensByLanguage = Object.fromEntries([...encodedDocuments.reduce((counts, item) => {
    counts.set(item.language, (counts.get(item.language) ?? 0) + item.tokenIds.length); return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  const random = randomGenerator(config.seed);
  const d = config.embeddingSize, v = tokenizer.vocabulary.length;
  const createInitialModel = () => ({
    format: "data30-neural-subword-transformer",
    version: "0.1.0-experimental",
    architecture: "one-block-one-head-causal-self-attention-residual-tanh-feedforward-bpe-autoregressive",
    tokenizerVersion: tokenizer.version, vocabularySize: v, contextLength: config.contextLength,
    embeddingSize: d, hiddenSize: config.hiddenSize,
    embeddings: matrix(v, d, random, 0.08),
    positionEmbeddings: matrix(config.contextLength, d, random, 0.02),
    queryWeights: matrix(d, d, random, 1 / Math.sqrt(d)),
    keyWeights: matrix(d, d, random, 1 / Math.sqrt(d)),
    valueWeights: matrix(d, d, random, 1 / Math.sqrt(d)),
    feedForwardIn: matrix(d, config.hiddenSize, random, 1 / Math.sqrt(d)),
    feedForwardBias: new Float64Array(config.hiddenSize),
    feedForwardOut: matrix(config.hiddenSize, d, random, 1 / Math.sqrt(config.hiddenSize)),
    feedForwardOutBias: new Float64Array(d),
    outputWeights: matrix(v, d, random, 0.04),
    outputBias: new Float64Array(v),
    config, training: {
      documents: trainingDocuments.length,
      documentsByLanguage: inputDocumentsByLanguage,
      tokenizedTokensByLanguage,
      samples: samples.length,
      availableSamplesByLanguage: sampleSelection.availableSamplesByLanguage,
      selectedSamplesByLanguage: sampleSelection.selectedSamplesByLanguage,
      perLanguageSampleQuotas: sampleSelection.perLanguageSampleQuotas,
      unusedSampleBudget: sampleSelection.unusedSampleBudget,
      localeCountByLanguage: sampleSelection.localeCountByLanguage,
      sourceFamilyBucketCountByLanguage: sampleSelection.sourceFamilyBucketCountByLanguage,
      commonLanguageSampleQuota: sampleSelection.commonLanguageQuota,
      globalLanguageSampleBudget: sampleSelection.globalLanguageBudget,
      perLocaleSampleQuotasByLanguage: sampleSelection.perLocaleSampleQuotasByLanguage,
      configuredPerLocaleSampleLimit: sampleSelection.configuredPerLocaleSampleLimit,
      configuredPerExternalLocaleSampleLimit: sampleSelection.configuredPerExternalLocaleSampleLimit,
      licensedExternalLocaleCountByLanguage: sampleSelection.licensedExternalLocaleCountByLanguage,
      configuredPerLanguageSampleLimit: sampleSelection.configuredPerLanguageLimit,
      configuredPerDocumentSampleLimit: sampleSelection.configuredPerDocumentLimit,
      sourceFamilyBalancingEnabled: sampleSelection.balanceSourceFamilies,
      epochs: config.epochs,
      gradientClipNorm: config.gradientClipNorm,
      lossByEpoch: [],
      gradientNormByEpoch: [],
      clippedStepsByEpoch: []
    }
  });
  let model = createInitialModel(), startEpoch = 0;
  if (checkpointOptions.resumeCheckpoint !== null) {
    const saved = validateSubwordResumeCheckpoint(checkpointOptions.resumeCheckpoint, {
      modelType: "data30-neural-subword-transformer", checkpointId: checkpointOptions.checkpointId,
      trainingFingerprint, tokenizer, config, expectedNextEpoch: config.epochs
    });
    model = {
      ...saved, config,
      ...restoreCheckpointWeights(saved, {
        embeddings: v * d,
        positionEmbeddings: config.contextLength * d,
        queryWeights: d * d,
        keyWeights: d * d,
        valueWeights: d * d,
        feedForwardIn: d * config.hiddenSize,
        feedForwardBias: config.hiddenSize,
        feedForwardOut: config.hiddenSize * d,
        feedForwardOutBias: d,
        outputWeights: v * d,
        outputBias: v
      }, "transformer"),
      training: {
        ...saved.training,
        epochs: config.epochs,
        gradientClipNorm: config.gradientClipNorm,
        lossByEpoch: [...saved.training.lossByEpoch],
        gradientNormByEpoch: Array.isArray(saved.training.gradientNormByEpoch)
          ? [...saved.training.gradientNormByEpoch]
          : Array(saved.training.lossByEpoch.length).fill(null),
        clippedStepsByEpoch: Array.isArray(saved.training.clippedStepsByEpoch)
          ? [...saved.training.clippedStepsByEpoch]
          : Array(saved.training.lossByEpoch.length).fill(null)
      }
    };
    random.setState(checkpointOptions.resumeCheckpoint.randomState);
    startEpoch = checkpointOptions.resumeCheckpoint.nextEpoch;
  }
  for (let epoch = startEpoch; epoch < config.epochs; epoch += 1) {
    const order = samples.map((_, index) => index);
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let loss = 0;
    let gradientNormTotal = 0;
    let clippedSteps = 0;
    let maximumGradientNorm = 0;
    for (const index of order) {
      const step = transformerTrainStep(model, samples[index], config.learningRate);
      loss += step.loss;
      gradientNormTotal += step.gradientNorm;
      maximumGradientNorm = Math.max(maximumGradientNorm, step.gradientNorm);
      if (step.clipped) clippedSteps += 1;
    }
    model.training.lossByEpoch.push(loss / samples.length);
    model.training.gradientNormByEpoch.push({
      mean: gradientNormTotal / samples.length,
      maximum: maximumGradientNorm
    });
    model.training.clippedStepsByEpoch.push(clippedSteps);
    if (checkpointOptions.onEpochCheckpoint) {
      checkpointOptions.onEpochCheckpoint({
        schemaVersion: "data30-neural-subword-epoch-checkpoint/1.0.0",
        modelType: "data30-neural-subword-transformer",
        checkpointId: checkpointOptions.checkpointId,
        tokenizerVersion: tokenizer.version,
        trainingFingerprint,
        nextEpoch: epoch + 1,
        randomState: random.getState(),
        model: JSON.parse(serializeNeuralSubwordTransformer(model))
      });
    }
  }
  model.training.checkpointingEnabled = Boolean(checkpointOptions.onEpochCheckpoint || checkpointOptions.resumeCheckpoint);
  model.training.resumedFromEpoch = startEpoch;
  model.training.completedEpochs = model.training.lossByEpoch.length;
  model.training.checkpointFingerprint = trainingFingerprint;
  model.training.languages = [...new Set(trainingDocuments.map(item => item.language))].sort();
  model.training.variants = [...new Set(trainingDocuments.map(item => item.variant))].sort();
  model.training.samplesBySource = Object.fromEntries([...samples.reduce((counts, sample) => {
    counts.set(sample.source, (counts.get(sample.source) ?? 0) + 1); return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesByLanguage = Object.fromEntries([...samples.reduce((counts, sample) => {
    const language = sample.locale.split("/", 1)[0];
    counts.set(language, (counts.get(language) ?? 0) + 1); return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesByLocale = Object.fromEntries([...samples.reduce((counts, sample) => {
    counts.set(sample.locale, (counts.get(sample.locale) ?? 0) + 1); return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesByLocaleAndSource = Object.fromEntries([...samples.reduce((counts, sample) => {
    const key = sample.locale + "|" + sample.source;
    counts.set(key, (counts.get(key) ?? 0) + 1); return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesByLanguageAndSource = Object.fromEntries([...samples.reduce((counts, sample) => {
    const language = sample.locale.split("/", 1)[0];
    const key = language + "|" + sample.source;
    counts.set(key, (counts.get(key) ?? 0) + 1); return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  if (config.balanceSourceFamilies) {
    model.training.samplesBySourceFamily = Object.fromEntries([...samples.reduce((counts, sample) => {
      const family = getNeuralCharacterSourceFamily(sample.source);
      counts.set(family, (counts.get(family) ?? 0) + 1); return counts;
    }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
    model.training.samplesByLocaleAndSourceFamily = Object.fromEntries([...samples.reduce((counts, sample) => {
      const family = getNeuralCharacterSourceFamily(sample.source);
      const key = sample.locale + "|" + family;
      counts.set(key, (counts.get(key) ?? 0) + 1); return counts;
    }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  }
  model.training.sourceFamilyBalancing = config.balanceSourceFamilies;
  model.training.samplingStrategy = config.balanceSourceFamilies
    ? "round-robin-by-base-language-source-family-across-variants-tokenized-bpe-transformer-v4"
    : "round-robin-by-base-language-exact-locale-and-source-tokenized-bpe-transformer-v2";
  return model;
}
export function evaluateNeuralSubwordTransformer(tokenizer, model, documents, options = {}) {
  assert(model?.format === "data30-neural-subword-transformer" && model.tokenizerVersion === tokenizer.version,
    "Transformer o versión de tokenizador incompatible.");
  const samples = samplesForDocuments(tokenizer, model, documents, options);
  let loss = 0, effectiveSamples = 0, correctWeight = 0, unknownTargets = 0, targetUtf8Bytes = 0;
  for (const sample of samples) {
    const probabilities = transformerForward(model, sample.context).probabilities;
    let best = 0;
    for (let i = 1; i < probabilities.length; i += 1) if (probabilities[i] > probabilities[best]) best = i;
    const weight = sample.lossWeight ?? 1;
    if (best === sample.target) correctWeight += weight;
    if (sample.target === 1) unknownTargets += 1;
    loss -= Math.log(Math.max(1e-12, probabilities[sample.target])) * weight;
    effectiveSamples += weight;
    targetUtf8Bytes += sample.targetUtf8Bytes ?? 0;
  }
  const crossEntropy = effectiveSamples > 0 ? loss / effectiveSamples : 0;
  return {
    samples: samples.length, effectiveSamples, crossEntropy, perplexity: Math.exp(Math.min(20, crossEntropy)),
    nextTokenAccuracy: effectiveSamples > 0 ? correctWeight / effectiveSamples : 0, unknownTargets,
    targetUtf8Bytes,
    bitsPerByte: targetUtf8Bytes > 0 ? loss / Math.LN2 / targetUtf8Bytes : null,
    ...summarizeSamplePositionIdentity(samples)
  };
}
export function evaluateNeuralSubwordTransformerGroups(tokenizer, model, documents, keyFor, options = {}) {
  const supplied = options.encodedDocuments === undefined
    ? undefined : resolveEncodedDocuments(tokenizer, documents, options.encodedDocuments);
  const encodedByDocument = supplied
    ? new Map(documents.map((document, index) => [document, supplied[index]])) : null;
  const groups = new Map();
  for (const document of documents) {
    const key = keyFor(document);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(document);
  }
  const maxSamplesPerGroup = options.maxSamplesPerGroup ?? 128;
  return Object.fromEntries([...groups].sort((a, b) => a[0].localeCompare(b[0])).map(([key, rows]) => {
    const metrics = evaluateNeuralSubwordTransformer(tokenizer, model, rows, {
      ...options, ...(encodedByDocument ? { encodedDocuments: rows.map(row => encodedByDocument.get(row)) } : {}),
      maxSamples: maxSamplesPerGroup
    });
    return [key, {
      ...metrics,
      documents: rows.length,
      samplesPerDocument: rows.length > 0 ? metrics.samples / rows.length : 0,
      sampleLimit: maxSamplesPerGroup
    }];
  }));
}
export function generateNeuralSubwordTransformerText(tokenizer, model, prompt, options = {}) {
  assert(model?.format === "data30-neural-subword-transformer" && model.tokenizerVersion === tokenizer.version,
    "Transformer o tokenizador incompatible.");
  const maxTokens = options.maxTokens ?? 48, temperature = options.temperature ?? 0.85;
  const encoded = encodeMultilingualSubwordText(tokenizer, prompt, { addSpecialTokens: false });
  let context = Array.from({ length: model.contextLength }, (_, i) =>
    encoded[encoded.length - model.contextLength + i] ?? BOS);
  const random = randomGenerator(options.seed ?? 30121027);
  const generated = [];
  for (let step = 0; step < maxTokens; step += 1) {
    const probabilities = transformerForward(model, context).probabilities;
    const scaled = new Float64Array(probabilities.length);
    let total = 0;
    for (let i = 0; i < probabilities.length; i += 1) {
      scaled[i] = i === BOS || i === 1 || (i === EOS && generated.length === 0)
        ? 0 : Math.pow(probabilities[i], 1 / temperature);
      total += scaled[i];
    }
    assert(total > 0 && Number.isFinite(total), "Distribución del Transformer inválida.");
    let sample = random() * total, selected = EOS;
    for (let i = 0; i < scaled.length; i += 1) {
      sample -= scaled[i];
      if (sample <= 0) { selected = i; break; }
    }
    if (selected === EOS) break;
    generated.push(selected);
    context = [...context.slice(1), selected];
  }
  return prompt + decodeMultilingualSubwordTokens(tokenizer, generated);
}
export function serializeNeuralSubwordTransformer(model) {
  assert(model?.format === "data30-neural-subword-transformer", "Checkpoint Transformer inválido.");
  const typed = ["embeddings", "positionEmbeddings", "queryWeights", "keyWeights", "valueWeights",
    "feedForwardIn", "feedForwardBias", "feedForwardOut", "feedForwardOutBias", "outputWeights", "outputBias"];
  return JSON.stringify(Object.fromEntries(Object.entries(model).map(([key, value]) =>
    [key, typed.includes(key) ? Array.from(value) : value])));
}
