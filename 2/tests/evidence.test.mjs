import test from "node:test";
import assert from "node:assert/strict";
import {
  DOCUMENT_LANGUAGE_CODES,
  validateDocumentSnapshot,
  validateOperationRequest
} from "../dist/index.js";

function request(options = {}) {
  return {
    requestId: "request-json-validation",
    projectId: "project-json-validation",
    documentIds: ["chapter-1"],
    operation: "narrative-entity-recurrence",
    options
  };
}

test("accepts plain JSON options and null-prototype records", () => {
  const options = Object.assign(Object.create(null), {
    entityCatalog: [{ id: "mara", aliases: ["La viajera"] }],
    flags: [true, false, null, 4, "texto"]
  });
  assert.doesNotThrow(() => validateOperationRequest(request(options)));
});

test("rejects sparse arrays instead of silently skipping missing elements", () => {
  const sparse = new Array(2);
  sparse[1] = "visible";
  assert.throws(
    () => validateOperationRequest(request({ entityCatalog: sparse })),
    /JSON serializables/u
  );
});

test("rejects arrays with custom properties", () => {
  const values = ["valid"];
  values.extra = "not-json";
  assert.throws(
    () => validateOperationRequest(request({ values })),
    /JSON serializables/u
  );
});

test("rejects getters without invoking them", () => {
  let getterCalls = 0;
  const options = {};
  Object.defineProperty(options, "entityCatalog", {
    enumerable: true,
    configurable: true,
    get() {
      getterCalls += 1;
      return [];
    }
  });

  assert.throws(
    () => validateOperationRequest(request(options)),
    /JSON serializables/u
  );
  assert.equal(getterCalls, 0);
});

test("rejects top-level accessors before reading their values", () => {
  let getterCalls = 0;
  const input = request();
  Object.defineProperty(input, "options", {
    enumerable: true,
    configurable: true,
    get() {
      getterCalls += 1;
      return {};
    }
  });

  assert.throws(() => validateOperationRequest(input), /JSON serializables/u);
  assert.equal(getterCalls, 0);
});

test("rejects symbol keys, non-enumerable fields and non-JSON prototypes", () => {
  const symbolOptions = { visible: true };
  symbolOptions[Symbol("hidden")] = "value";
  assert.throws(
    () => validateOperationRequest(request(symbolOptions)),
    /JSON serializables/u
  );

  const hiddenOptions = {};
  Object.defineProperty(hiddenOptions, "hidden", {
    value: "value",
    enumerable: false
  });
  assert.throws(
    () => validateOperationRequest(request(hiddenOptions)),
    /JSON serializables/u
  );

  assert.throws(
    () => validateOperationRequest(request({ createdAt: new Date(0) })),
    /JSON serializables/u
  );
});

test("rejects cycles but permits a shared object referenced from two properties", () => {
  const cyclic = {};
  cyclic.self = cyclic;
  assert.throws(
    () => validateOperationRequest(request(cyclic)),
    /JSON serializables/u
  );

  const shared = { enabled: true };
  assert.doesNotThrow(() => validateOperationRequest(request({
    first: shared,
    second: shared
  })));
});

test("rejects values exceeding the bounded array size and nesting depth", () => {
  assert.throws(
    () => validateOperationRequest(request({ values: new Array(10_001).fill(1) })),
    /JSON serializables/u
  );

  let nested = "leaf";
  for (let index = 0; index < 18; index += 1) nested = { next: nested };
  assert.throws(
    () => validateOperationRequest(request({ nested })),
    /JSON serializables/u
  );
});

test("enforces aggregate node and UTF-16 string budgets", () => {
  const manyNodes = Array.from({ length: 10 }, () => new Array(10_000).fill(null));
  assert.throws(
    () => validateOperationRequest(request({ manyNodes })),
    /JSON serializables/u
  );

  const oversizedText = "x".repeat(2_000_001);
  assert.throws(
    () => validateOperationRequest(request({ oversizedText })),
    /JSON serializables/u
  );
});

test("rejects non-finite numbers and functions in nested options", () => {
  assert.throws(
    () => validateOperationRequest(request({ score: Number.NaN })),
    /JSON serializables/u
  );
  assert.throws(
    () => validateOperationRequest(request({ callback() {} })),
    /JSON serializables/u
  );
});


test("mantiene separado el snapshot legacy del catálogo de 30 idiomas de adquisición", () => {
  assert.equal(DOCUMENT_LANGUAGE_CODES.length, 30);
  const legacyLanguages = ["es", "pt", "en", "und"];
  for (const language of legacyLanguages) {
    assert.doesNotThrow(() => validateDocumentSnapshot({
      projectId: "project-legacy-language",
      documentId: "document-" + language,
      revision: 1,
      language,
      text: "Original del proyecto.",
      sourceFormat: "txt"
    }), language);
  }
  for (const language of DOCUMENT_LANGUAGE_CODES.filter(code => !legacyLanguages.includes(code))) {
    assert.throws(() => validateDocumentSnapshot({
      projectId: "project-legacy-language",
      documentId: "document-" + language,
      revision: 1,
      language,
      text: "Original del proyecto.",
      sourceFormat: "txt"
    }), /Idioma documental no admitido/u, language);
  }
  assert.throws(() => validateDocumentSnapshot({
    projectId: "project-legacy-language",
    documentId: "document-unknown",
    revision: 1,
    language: "xx",
    text: "Texto.",
    sourceFormat: "txt"
  }), /Idioma documental no admitido/u);
});
