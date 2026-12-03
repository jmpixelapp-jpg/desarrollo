import test from "node:test";
import assert from "node:assert/strict";
import { evaluateSourceAcquisitionGold } from "../dist/index.js";

const LANGUAGES = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];

function makeSnapshot(language, documentId, text = "x", revision = 1) {
  return {
    projectId: "project-own-data",
    documentId,
    revision,
    language,
    languageTag: language,
    sourceResourceId: "resource:" + documentId,
    sourceSha256: "a".repeat(64),
    text,
    sourceFormat: "txt"
  };
}

function makeCorpus(snapshots, families, annotations = []) {
  const documents = [];
  for (let index = 0; index < snapshots.length; index += 1) {
    const snapshot = snapshots[index];
    const languageTag = snapshot.languageTag ?? snapshot.language;
    const common = {
      language: snapshot.language,
      languageTag,
      sourceResourceId: snapshot.sourceResourceId,
      sourceSha256: snapshot.sourceSha256,
      revision: snapshot.revision,
      textLengthUtf16: snapshot.text.length
    };
    documents.push({
      ...common, documentId: snapshot.documentId,
      sourceId: "source-a", genreId: "genre-a", partition: "test"
    });
    documents.push({
      ...common, documentId: "train-" + snapshot.documentId,
      sourceId: "source-a", genreId: "genre-a", partition: "train"
    });
    documents.push({
      ...common, documentId: "dev-" + snapshot.documentId,
      sourceId: "source-b", genreId: "genre-b", partition: "dev"
    });
  }
  const coverage = [];
  for (const snapshot of snapshots) {
    for (const family of families) {
      const count = annotations.filter(item =>
        item.documentId === snapshot.documentId && item.family === family
      ).length;
      coverage.push({
        documentId: snapshot.documentId,
        family,
        expectedAnnotationCount: count,
        reviewedEmpty: count === 0
      });
    }
  }
  return {
    corpusId: "own-corpus-fixture",
    corpusVersion: "1.0.0",
    projectId: "project-own-data",
    origin: "project-created",
    creatorReferences: ["creator:project-team"],
    rightsGrantReference: "rights:project-owned",
    provenanceReference: "source-register:own-corpus-fixture",
    createdAt: "2026-11-30T10:00:00.000Z",
    documents,
    families,
    coverage,
    annotations,
    review: [...new Map(snapshots.map(snapshot => {
      const languageTag = snapshot.languageTag ?? snapshot.language;
      return [languageTag.toLowerCase(), { language: snapshot.language, languageTag }];
    })).values()].map(({ language, languageTag }) => ({
      language,
      languageTag,
      status: "approved",
      reviewerReferences: ["reviewer:" + languageTag + ":a", "reviewer:" + languageTag + ":b"],
      reviewedAt: "2026-11-30T11:00:00.000Z",
      evidenceReference: "review-record:" + languageTag,
      adjudicationReference: "adjudication:" + languageTag
    }))
  };
}

function annotation(documentId, language, languageTag, family, kind, start, end, excerpt, suffix = "a") {
  return {
    annotationId: documentId + ":" + family + ":" + suffix,
    documentId,
    revision: 1,
    language,
    languageTag,
    family,
    kind,
    start,
    end,
    excerpt
  };
}

test("compara spans exactos y calcula precision, recall y F1 sin ocultar FP/FN", () => {
  const snapshot = { ...makeSnapshot("en", "chapter-1", "Hi"), languageTag: "en-US" };
  const gold = [
    annotation("chapter-1", "en", "en-US", "grapheme", "grapheme", 0, 1, "H"),
    annotation("chapter-1", "en", "en-US", "grapheme", "not-a-grapheme", 1, 2, "i", "b")
  ];
  const result = evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots: [snapshot],
    goldCorpus: makeCorpus([snapshot], ["grapheme"], gold)
  });
  const metric = result.metrics[0];
  assert.equal(result.status, "complete");
  assert.equal(metric.truePositive, 1);
  assert.equal(metric.falsePositive, 1);
  assert.equal(metric.falseNegative, 1);
  assert.equal(metric.precision, 0.5);
  assert.equal(metric.recall, 0.5);
  assert.equal(metric.f1, 0.5);
  assert.equal(result.gateEffect, "none");
});

test("genera un informe separado para los 30 códigos base sin promediar ni validarlos", () => {
  const snapshots = LANGUAGES.map(language => makeSnapshot(language, "doc-" + language));
  const annotations = snapshots.map(snapshot =>
    annotation(snapshot.documentId, snapshot.language, snapshot.language, "grapheme", "grapheme", 0, 1, "x")
  );
  const result = evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots,
    goldCorpus: makeCorpus(snapshots, ["grapheme"], annotations)
  });
  assert.equal(result.metrics.length, 30);
  assert.equal(result.languageCoverage.length, 30);
  assert.ok(result.languageCoverage.every(item => item.status === "measured"));
  assert.ok(result.metrics.every(item => item.f1 === 1 && item.status === "complete"));
  assert.equal(result.gateEffect, "none");
  assert.equal(result.metrics.some(item => "globalAverage" in item), false);
});

test("mantiene variantes de un mismo idioma como grupos independientes", () => {
  const esES = { ...makeSnapshot("es", "chapter-es-es"), languageTag: "es-ES" };
  const esMX = { ...makeSnapshot("es", "chapter-es-mx"), languageTag: "es-MX" };
  const snapshots = [esES, esMX];
  const annotations = snapshots.map(snapshot =>
    annotation(snapshot.documentId, "es", snapshot.languageTag, "grapheme", "grapheme", 0, 1, "x")
  );
  const result = evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots,
    goldCorpus: makeCorpus(snapshots, ["grapheme"], annotations)
  });
  assert.deepEqual(result.metrics.map(item => item.languageTag).sort(), ["es-ES", "es-MX"]);
  assert.equal(result.metrics.length, 2);
});

test("rechaza un snapshot cuya variante no coincide con la gold", () => {
  const esES = { ...makeSnapshot("es", "chapter-variant"), languageTag: "es-ES" };
  const corpus = makeCorpus([esES], ["grapheme"], [
    annotation("chapter-variant", "es", "es-ES", "grapheme", "grapheme", 0, 1, "x")
  ]);
  const wrongSnapshot = { ...esES, languageTag: "es-MX" };
  assert.throws(() => evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots: [wrongSnapshot],
    goldCorpus: corpus
  }), /variante|coincide/);
});

test("cada variante necesita su propio mínimo de fuentes y géneros", () => {
  const es = { ...makeSnapshot("es", "chapter-es"), languageTag: "es-ES" };
  const en = { ...makeSnapshot("en", "chapter-en"), languageTag: "en-US" };
  const snapshots = [es, en];
  const annotations = snapshots.map(snapshot =>
    annotation(snapshot.documentId, snapshot.language, snapshot.languageTag, "grapheme", "grapheme", 0, 1, "x")
  );
  const corpus = makeCorpus(snapshots, ["grapheme"], annotations);
  const weakened = {
    ...corpus,
    documents: corpus.documents.filter(item =>
      item.languageTag !== "es-ES" || item.partition === "test"
    )
  };
  assert.throws(() => evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots,
    goldCorpus: weakened
  }), /cada variante es-es requiere/i);
});

test("una familia sin señales exige gold vacío adjudicado y no fabrica precision/recall", () => {
  const snapshot = makeSnapshot("ja", "chapter-ja", "文字だけ");
  const result = evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots: [snapshot],
    goldCorpus: makeCorpus([snapshot], ["quote-span"], [])
  });
  const metric = result.metrics[0];
  assert.equal(metric.goldCount, 0);
  assert.equal(metric.predictedCount, 0);
  assert.equal(metric.precision, null);
  assert.equal(metric.recall, null);
  assert.equal(metric.f1, null);
  assert.equal(metric.status, "complete");
});

test("propaga los límites del extractor y no etiqueta una métrica parcial como completa", () => {
  const snapshot = makeSnapshot("es", "long-chapter", "abcdef");
  const gold = [annotation("long-chapter", "es", "es", "grapheme", "grapheme", 0, 1, "a")];
  const result = evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots: [snapshot],
    goldCorpus: makeCorpus([snapshot], ["grapheme"], gold)
  }, { maxCodePoints: 1 });
  assert.equal(result.status, "partial");
  assert.equal(result.metrics[0].status, "partial");
  assert.equal(result.languageCoverage.find(item => item.language === "es").status, "partial");
  assert.ok(result.omissions.length > 0);
});

test("rechaza spans gold cuyo excerpt no reproduce exactamente el snapshot", () => {
  const snapshot = makeSnapshot("pt", "chapter-pt", "Olá");
  const gold = [annotation("chapter-pt", "pt", "pt", "grapheme", "grapheme", 0, 1, "X")];
  assert.throws(() => evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots: [snapshot],
    goldCorpus: makeCorpus([snapshot], ["grapheme"], gold)
  }), /no coincide exactamente/);
});

test("rechaza gold sin aprobación, doble revisión o adjudicación", () => {
  const snapshot = makeSnapshot("en", "chapter-review");
  const corpus = makeCorpus([snapshot], ["grapheme"], [
    annotation("chapter-review", "en", "en", "grapheme", "grapheme", 0, 1, "x")
  ]);
  assert.throws(() => evaluateSourceAcquisitionGold({
    projectId: "project-own-data", snapshots: [snapshot],
    goldCorpus: { ...corpus, review: corpus.review.map(item => ({ ...item, status: "pending" })) }
  }), /revisión gold aprobada/);
  assert.throws(() => evaluateSourceAcquisitionGold({
    projectId: "project-own-data", snapshots: [snapshot],
    goldCorpus: { ...corpus, review: corpus.review.map(item => ({ ...item, reviewerReferences: ["reviewer:only-one"] })) }
  }), /dos revisores/);
  assert.throws(() => evaluateSourceAcquisitionGold({
    projectId: "project-own-data", snapshots: [snapshot],
    goldCorpus: { ...corpus, review: corpus.review.map(item => ({ ...item, adjudicationReference: "" })) }
  }), /adjudicationReference/);
});

test("rechaza snapshots de otra revisión y documentos fuera de la partición test", () => {
  const snapshot = makeSnapshot("fr", "chapter-fr");
  const corpus = makeCorpus([snapshot], ["grapheme"], [
    annotation("chapter-fr", "fr", "fr", "grapheme", "grapheme", 0, 1, "x")
  ]);
  assert.throws(() => evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots: [{ ...snapshot, revision: 2 }],
    goldCorpus: corpus
  }), /no coincide/);
  assert.throws(() => evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots: [{ ...snapshot, documentId: "train-chapter-fr" }],
    goldCorpus: corpus
  }), /ajeno a la partición test/);
});

test("exige revisión, dos revisores y adjudicación separados para cada variante", () => {
  const esES = { ...makeSnapshot("es", "chapter-es-es"), languageTag: "es-ES" };
  const esMX = { ...makeSnapshot("es", "chapter-es-mx"), languageTag: "es-MX" };
  const snapshots = [esES, esMX];
  const annotations = snapshots.map(snapshot =>
    annotation(snapshot.documentId, "es", snapshot.languageTag, "grapheme", "grapheme", 0, 1, "x")
  );
  const corpus = makeCorpus(snapshots, ["grapheme"], annotations);
  assert.throws(() => evaluateSourceAcquisitionGold({
    projectId: "project-own-data", snapshots,
    goldCorpus: { ...corpus, review: corpus.review.slice(0, 1) }
  }), /Cada variante BCP 47 del corpus necesita/);
});

test("rechaza un SHA-256 o recurso de origen distinto al manifiesto", () => {
  const snapshot = makeSnapshot("en", "chapter-provenance");
  const gold = [annotation("chapter-provenance", "en", "en", "grapheme", "grapheme", 0, 1, "x")];
  const corpus = makeCorpus([snapshot], ["grapheme"], gold);
  assert.throws(() => evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots: [{ ...snapshot, sourceSha256: "b".repeat(64) }],
    goldCorpus: corpus
  }), /procedencia|provenance|identidad/i);
  assert.throws(() => evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots: [{ ...snapshot, sourceResourceId: "other-resource" }],
    goldCorpus: corpus
  }), /procedencia|provenance|identidad/i);
});

test("rechaza huecos en la matriz de cobertura y anotaciones sin su fila de cobertura", () => {
  const snapshot = makeSnapshot("de", "chapter-de");
  const gold = [annotation("chapter-de", "de", "de", "grapheme", "grapheme", 0, 1, "x")];
  const corpus = makeCorpus([snapshot], ["grapheme"], gold);
  assert.throws(() => evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots: [snapshot],
    goldCorpus: { ...corpus, coverage: [] }
  }), /cada familia para cada documento test/);
});

test("rechaza getters y códigos/variantes no pertenecientes al catálogo", () => {
  const snapshot = makeSnapshot("en", "chapter-safe");
  const corpus = makeCorpus([snapshot], ["grapheme"], [
    annotation("chapter-safe", "en", "en", "grapheme", "grapheme", 0, 1, "x")
  ]);
  const hostile = { projectId: "project-own-data", snapshots: [snapshot], goldCorpus: corpus };
  Object.defineProperty(hostile, "snapshots", { enumerable: true, get() { throw new Error("no ejecutar"); } });
  assert.throws(() => evaluateSourceAcquisitionGold(hostile), /getters/);
  assert.throws(() => evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots: [snapshot],
    goldCorpus: makeCorpus([{ ...snapshot, languageTag: "xx-US" }], ["grapheme"], [
      annotation("chapter-safe", "en", "xx-US", "grapheme", "grapheme", 0, 1, "x")
    ])
  }), /coincidir con el idioma base/);
});


test("mide spans de secuencias numéricas sin interpretar su significado", () => {
  const snapshot = makeSnapshot("ar", "arabic-year", "٢٠٢٦");
  const gold = [annotation("arabic-year", "ar", "ar", "numeric-sequence", "arabic-indic", 0, 4, "٢٠٢٦")];
  const result = evaluateSourceAcquisitionGold({
    projectId: "project-own-data", snapshots: [snapshot],
    goldCorpus: makeCorpus([snapshot], ["numeric-sequence"], gold)
  });
  assert.equal(result.version, "0.4.0");
  assert.equal(result.sourceSurfaceVersion, "0.7.1");
  assert.equal(result.metrics[0].family, "numeric-sequence");
  assert.equal(result.metrics[0].truePositive, 1);
  assert.equal(result.metrics[0].falsePositive, 0);
  assert.equal(result.metrics[0].falseNegative, 0);
  assert.equal(result.metrics[0].f1, 1);
  assert.equal(result.gateEffect, "none");
});

test("el evaluador marca parcialidad si se agota el presupuesto numérico", () => {
  const snapshot = makeSnapshot("en", "numbered-lines", "1 2");
  const gold = [
    annotation("numbered-lines", "en", "en", "numeric-sequence", "ascii", 0, 1, "1"),
    annotation("numbered-lines", "en", "en", "numeric-sequence", "ascii", 2, 3, "2", "b")
  ];
  const result = evaluateSourceAcquisitionGold({
    projectId: "project-own-data", snapshots: [snapshot],
    goldCorpus: makeCorpus([snapshot], ["numeric-sequence"], gold)
  }, { maxNumericCandidates: 1 });
  assert.equal(result.status, "partial");
  assert.equal(result.metrics[0].status, "partial");
  assert.equal(result.metrics[0].truePositive, 1);
  assert.equal(result.metrics[0].falseNegative, 1);
});


test("evalúa marcas de puntuación como familia gold con spans y roles literales", () => {
  const snapshot = makeSnapshot("es", "chapter-punctuation", "Hola, mundo?");
  const gold = [
    annotation("chapter-punctuation", "es", "es", "punctuation-mark", "separator", 4, 5, ","),
    annotation("chapter-punctuation", "es", "es", "punctuation-mark", "interrogative", 11, 12, "?","b")
  ];
  const result = evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots: [snapshot],
    goldCorpus: makeCorpus([snapshot], ["punctuation-mark"], gold)
  });
  const metric = result.metrics[0];
  assert.equal(metric.family, "punctuation-mark");
  assert.equal(metric.truePositive, 2);
  assert.equal(metric.falsePositive, 0);
  assert.equal(metric.falseNegative, 0);
  assert.equal(metric.f1, 1);
  assert.equal(metric.status, "complete");
});

test("evalúa candidatos eojeol coreanos como familia gold independiente", () => {
  const text = "나는 학교에 간다.";
  const snapshot = makeSnapshot("ko", "chapter-ko-eojeol", text);
  const gold = [
    annotation(snapshot.documentId, "ko", "ko", "eojeol-candidate", "eojeol", 0, 2, "나는"),
    annotation(snapshot.documentId, "ko", "ko", "eojeol-candidate", "eojeol", 3, 6, "학교에", "b"),
    annotation(snapshot.documentId, "ko", "ko", "eojeol-candidate", "eojeol", 7, 9, "간다", "c")
  ];
  const result = evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots: [snapshot],
    goldCorpus: makeCorpus([snapshot], ["eojeol-candidate"], gold)
  });
  const metric = result.metrics[0];
  assert.equal(metric.family, "eojeol-candidate");
  assert.equal(metric.goldCount, 3);
  assert.equal(metric.predictedCount, 3);
  assert.equal(metric.truePositive, 3);
  assert.equal(metric.falsePositive, 0);
  assert.equal(metric.falseNegative, 0);
  assert.equal(metric.f1, 1);
  assert.equal(metric.status, "complete");
  assert.equal(result.gateEffect, "none");
});

test("propaga el presupuesto de marcas al estado parcial de la métrica gold", () => {
  const text = "Hola, mundo? Adiós!";
  const snapshot = makeSnapshot("es", "chapter-punctuation-budget", text);
  const gold = [
    annotation(snapshot.documentId, "es", "es", "punctuation-mark", "separator", 4, 5, ","),
    annotation(snapshot.documentId, "es", "es", "punctuation-mark", "interrogative", 11, 12, "?","b"),
    annotation(snapshot.documentId, "es", "es", "punctuation-mark", "sentence-terminal", 18, 19, "!","c")
  ];
  const result = evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots: [snapshot],
    goldCorpus: makeCorpus([snapshot], ["punctuation-mark"], gold)
  }, { maxPunctuationMarks: 1 });
  const metric = result.metrics[0];
  assert.equal(result.status, "partial");
  assert.equal(metric.status, "partial");
  assert.equal(metric.truePositive, 1);
  assert.equal(metric.falseNegative, 2);
  assert.equal(metric.predictedCount, 1);
});

test("rechaza fechas UTC imposibles en la revisión gold aunque Date.parse las normalice", () => {
  const snapshot = makeSnapshot("es", "chapter-invalid-review-date", "Hola");
  const corpus = makeCorpus([snapshot], ["grapheme"], [
    annotation("chapter-invalid-review-date", "es", "es", "grapheme", "grapheme", 0, 1, "H")
  ]);
  const invalid = {
    ...corpus,
    review: corpus.review.map(item => ({
      ...item,
      reviewedAt: "2026-02-31T11:00:00Z"
    }))
  };
  assert.throws(() => evaluateSourceAcquisitionGold({
    projectId: "project-own-data",
    snapshots: [snapshot],
    goldCorpus: invalid
  }), /fecha de calendario inexistente/u);
});

test("acepta marcas UTC válidas con y sin fracción decimal tras la validación de calendario", () => {
  const snapshot = makeSnapshot("en", "chapter-valid-review-date", "Hi");
  const corpus = makeCorpus([snapshot], ["grapheme"], [
    annotation("chapter-valid-review-date", "en", "en", "grapheme", "grapheme", 0, 1, "H")
  ]);
  for (const reviewedAt of ["2026-11-30T11:00:00Z", "2026-11-30T11:00:00.1Z", "2026-11-30T11:00:00.12Z"]) {
    const candidate = {
      ...corpus,
      review: corpus.review.map(item => ({ ...item, reviewedAt }))
    };
    assert.doesNotThrow(() => evaluateSourceAcquisitionGold({
      projectId: "project-own-data",
      snapshots: [snapshot],
      goldCorpus: candidate
    }), reviewedAt);
  }
});
