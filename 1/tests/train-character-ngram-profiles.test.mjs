import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, stat, symlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  addCharacterNgramRecord,
  characterNgramTrainingUsage,
  createCharacterNgramAccumulator,
  finalizeCharacterNgramModel,
  mergeCharacterNgramModels,
  parseCharacterNgramTrainingOptions,
  normalizeCharacterModelText,
  scoreTextWithCharacterNgramProfile,
  scoreTextWithCharacterNgramProfiles,
  isCharacterNgramHoldoutRecord,
  trainCharacterNgramProfiles
} from "../scripts/train-character-ngram-profiles.mjs";
import { loadSourceRegistry } from "../scripts/acquire-tatoeba-corpus.mjs";

const manifestSha256 = "a".repeat(64);

function makeRecord(languageBase, sourceLanguageCode, text) {
  return {
    schemaVersion: "external-training-record/1.0.0",
    source: "tatoeba",
    languageBase,
    sourceLanguageCode,
    text,
    textSha256: createHash("sha256").update(text, "utf8").digest("hex"),
    license: "CC0 1.0",
    trainingPurpose: "model-training-only",
    split: "train"
  };
}

test("acumula frecuencias por forma en memoria y hashea una sola clave por n-grama distinto al finalizar", () => {
  const accumulator = createCharacterNgramAccumulator();
  addCharacterNgramRecord(accumulator, makeRecord("en", "eng", "aaa"));
  addCharacterNgramRecord(accumulator, makeRecord("en", "eng", "aa"));

  const bucket = accumulator.languages.get("en");
  assert.equal(bucket.counts.get(1).get("a"), 5);
  assert.equal(bucket.counts.get(2).get("aa"), 3);
  assert.equal(bucket.counts.get(3).get("aaa"), 1);
  assert.equal(bucket.counts.get(1).size, 1);
  assert.equal(bucket.counts.get(2).size, 1);
  assert.equal(bucket.counts.get(3).size, 1);

  const model = finalizeCharacterNgramModel(accumulator, { manifestSha256 });
  const profile = model.languages[0];
  const unigramKey = createHash("sha256").update("1" + String.fromCharCode(0) + "a", "utf8").digest("hex");
  const bigramKey = createHash("sha256").update("2" + String.fromCharCode(0) + "aa", "utf8").digest("hex");
  const trigramKey = createHash("sha256").update("3" + String.fromCharCode(0) + "aaa", "utf8").digest("hex");

  assert.equal(profile.orders["1"].countsBySha256[unigramKey], 5);
  assert.equal(profile.orders["2"].countsBySha256[bigramKey], 3);
  assert.equal(profile.orders["3"].countsBySha256[trigramKey], 1);
  assert.equal(JSON.stringify(model).includes('"countsBySha256": {"a"'), false);
  assert.equal(Object.keys(profile.orders["1"].countsBySha256).every(key => /^[a-f0-9]{64}$/u.test(key)), true);
});

test("merges statistical deltas without retaining literal n-grams or losing prior source counts",()=>{
  const firstAccumulator=createCharacterNgramAccumulator();
  addCharacterNgramRecord(firstAccumulator,{languageBase:"en",sourceLanguageCode:"eng",text:"quiet garden",source:"work-a@hash-a",license:"CC0-1.0"});
  addCharacterNgramRecord(firstAccumulator,{languageBase:"es",sourceLanguageCode:"spa",text:"jardín tranquilo",source:"obra-a@hash-a",license:"Public-Domain"});
  const first=finalizeCharacterNgramModel(firstAccumulator,{manifestSha256:"a".repeat(64)});
  const deltaAccumulator=createCharacterNgramAccumulator();
  addCharacterNgramRecord(deltaAccumulator,{languageBase:"en",sourceLanguageCode:"eng",text:"garden gate",source:"work-b@hash-b",license:"CC0-1.0"});
  const delta=finalizeCharacterNgramModel(deltaAccumulator,{manifestSha256:"b".repeat(64)});
  const merged=mergeCharacterNgramModels(first,delta,{manifestSha256:"c".repeat(64)});
  assert.equal(merged.languageCount,2);
  assert.equal(merged.totalRecords,3);
  assert.equal(merged.manifestSha256,"c".repeat(64));
  const english=merged.languages.find(item=>item.languageBase==="en");
  assert.equal(english.recordCount,2);
  assert.deepEqual(english.sources,["work-a@hash-a","work-b@hash-b"]);
  assert.ok(english.orders["1"].totalNgrams>first.languages.find(item=>item.languageBase==="en").orders["1"].totalNgrams);
  assert.ok(Object.keys(english.orders["1"].countsBySha256).every(key=>/^[a-f0-9]{64}$/u.test(key)));
  assert.equal(JSON.stringify(merged).includes("quiet garden"),false);
  assert.throws(()=>mergeCharacterNgramModels(first,{...delta,smoothing:{method:"additive",alpha:0.5}}),/incompatible delta/u);
});

test("normaliza mayúsculas con reglas de locale para preservar la ortografía turca y azerí", () => {
  assert.equal(normalizeCharacterModelText("I İ", "tr"), "ı i");
  assert.equal(normalizeCharacterModelText("I İ", "az"), "ı i");
  assert.equal(normalizeCharacterModelText("ΟΣ", "el"), "οσ");
  assert.equal(normalizeCharacterModelText("Straße", "de"), "strasse");
  assert.equal(normalizeCharacterModelText("ﬁ", "en"), "fi");
  assert.equal(normalizeCharacterModelText("Cafe" + String.fromCodePoint(0x0301), "fr"), "café");
  assert.throws(() => normalizeCharacterModelText("Texto", "not-a-language"), /languageBase/u);
});

test("los 30 locales del registro Tatoeba admiten normalización Unicode en Node", async () => {
  const { tatoeba } = await loadSourceRegistry();
  assert.equal(tatoeba.languageCodes.length, 30);
  for (const language of tatoeba.languageCodes) {
    assert.doesNotThrow(() => normalizeCharacterModelText("I İ Σ", language.base), language.base);
  }
});

test("entrena perfiles por idioma con n-gramas hasheados y sin guardar frases", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "character-ngram-model-"));
  const outputPath = path.join(outputRoot, "profile.json");
  const rows = [
    makeRecord("en", "eng", "The small room is quiet."),
    makeRecord("en", "eng", "A quiet room has a window."),
    makeRecord("es", "spa", "La habitación pequeña está tranquila.")
  ];

  try {
    const options = parseCharacterNgramTrainingOptions([
      "--manifest=" + path.join(outputRoot, "manifest.json"),
      "--output=" + outputPath,
      "--alpha=0.1"
    ]);
    const result = await trainCharacterNgramProfiles(options, {
      consumeExternalTrainingRecords: async (_manifest, onRecord) => {
        for (const row of rows) await onRecord(row);
        return {
          status: "consumed",
          fileCount: 2,
          recordCount: rows.length,
          totalVerifiedBytes: 1234,
          manifestSha256
        };
      }
    });

    assert.equal(result.status, "trained");
    assert.equal(result.readerRecordsVerified, 3);
    assert.equal(result.recordsUsedForTraining, 3);
    assert.equal(result.languagesTrained, 2);
    assert.deepEqual(result.recordsByLanguage, { en: 2, es: 1 });
    assert.deepEqual(result.recordsBySource, { tatoeba: 3 });
    assert.equal(result.rawSentencesStored, false);
    assert.equal(result.rawSentencesPrinted, false);
    assert.equal(result.ngramStringsStored, false);
    assert.equal(result.neuralModelTrained, false);

    const serialized = await readFile(outputPath, "utf8");
    if (process.platform !== "win32") {
      assert.equal((await stat(outputRoot)).mode & 0o777, 0o700);
      assert.equal((await stat(outputPath)).mode & 0o777, 0o600);
    }
    assert.equal(
      createHash("sha256").update(serialized, "utf8").digest("hex"),
      result.modelSha256
    );
    assert.equal(serialized.includes("The small room is quiet."), false);
    assert.equal(serialized.includes("La habitación pequeña está tranquila."), false);
    const model = JSON.parse(serialized);
    assert.equal(model.schemaVersion, "unicode-character-ngram-profile/1.1.0");
    assert.equal(model.modelType, "hashed-unicode-character-ngram-frequency-profile");
    assert.equal(model.manifestSha256, manifestSha256);
    assert.equal(model.languageCount, 2);

    for (const language of model.languages) {
      assert.deepEqual(Object.keys(language.orders).sort(), ["1", "2", "3"]);
      for (const order of Object.values(language.orders)) {
        for (const key of Object.keys(order.countsBySha256)) {
          assert.match(key, /^[a-f0-9]{64}$/u);
        }
      }
    }

    const knownScore = scoreTextWithCharacterNgramProfile(model, "en", "The small room is quiet.");
    const unknownScore = scoreTextWithCharacterNgramProfile(model, "en", "zzxqv qxzv");
    assert.ok(Number.isFinite(knownScore.score));
    assert.ok(Number.isFinite(unknownScore.score));
    assert.ok(knownScore.score > unknownScore.score);
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});

test("emite progreso de entrenamiento solo con contadores sin frases ni n-gramas", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "character-ngram-progress-"));
  const rows = Array.from({ length: 1000 }, (_, index) =>
    makeRecord("en", "eng", "Progress fixture sentence " + index + ".")
  );
  const progress = [];
  try {
    const options = parseCharacterNgramTrainingOptions([
      "--manifest=" + path.join(outputRoot, "manifest.json"),
      "--output=" + path.join(outputRoot, "profile.json")
    ]);
    const result = await trainCharacterNgramProfiles(options, {
      onTrainingProgress: (entry) => progress.push(entry),
      consumeExternalTrainingRecords: async (_manifest, onRecord) => {
        for (const row of rows) await onRecord(row);
        return {
          status: "consumed",
          fileCount: 1,
          recordCount: rows.length,
          totalVerifiedBytes: 12000,
          manifestSha256
        };
      }
    });
    assert.equal(result.recordsUsedForTraining, 1000);
    assert.equal(progress.length, 1);
    assert.equal(progress[0].event, "character-ngram-training-progress");
    assert.equal(progress[0].recordsUsed, 1000);
    assert.equal(progress[0].languagesSeen, 1);
    assert.equal(progress[0].currentLanguage, "en");
    assert.equal(progress[0].recordsForCurrentLanguage, 1000);
    assert.equal(JSON.stringify(progress).includes("Progress fixture sentence"), false);
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});

test("el scorer multilenguaje con caché coincide con el scorer individual", () => {
  const accumulator = createCharacterNgramAccumulator();
  const rows = [
    makeRecord("en", "eng", "The quiet harbour."),
    makeRecord("es", "spa", "El puerto tranquilo."),
    makeRecord("tr", "tur", "Işık İSTANBUL kıyısında."),
    makeRecord("el", "ell", "ΟΣ και η θάλασσα.")
  ];
  for (const row of rows) addCharacterNgramRecord(accumulator,row);
  const model = finalizeCharacterNgramModel(accumulator,{manifestSha256});
  const sample = "I İ Σ — El puerto tranquilo junto al harbour.";
  const cached = scoreTextWithCharacterNgramProfiles(model,sample);
  assert.deepEqual(cached.map(item=>item.languageBase),["el","en","es","tr"]);
  for (const result of cached) {
    const reference = scoreTextWithCharacterNgramProfile(model,result.languageBase,sample);
    assert.equal(result.score,reference.score,result.languageBase+": score");
    assert.deepEqual(result.perOrder,reference.perOrder,result.languageBase+": per-order scores");
    assert.equal(result.codePoints,reference.codePoints,result.languageBase+": Unicode code points");
  }
  assert.throws(() => scoreTextWithCharacterNgramProfiles({},sample),/Perfil no admitido/u);
});

test("evalúa un holdout reproducible por hash y no conserva texto de evaluación", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "character-ngram-holdout-"));
  const outputPath = path.join(outputRoot, "profile.json");
  const rows = [];
  for (let index = 0; index < 120; index++) {
    rows.push(makeRecord("en", "eng", "English held-out evaluation sentence " + index + "."));
    rows.push(makeRecord("es", "spa", "Frase española de evaluación reservada " + index + "."));
  }
  let readerCalls = 0;
  try {
    const options = parseCharacterNgramTrainingOptions([
      "--manifest=" + path.join(outputRoot, "manifest.json"),
      "--output=" + outputPath,
      "--holdout-percent=20"
    ]);
    const result = await trainCharacterNgramProfiles(options, {
      consumeExternalTrainingRecords: async (_manifest, onRecord) => {
        readerCalls++;
        for (const row of rows) await onRecord(row);
        return { status:"consumed", fileCount:2, recordCount:rows.length, totalVerifiedBytes:25000, manifestSha256 };
      }
    });
    assert.equal(readerCalls, 2);
    assert.equal(result.readerRecordsVerified, rows.length);
    assert.equal(result.evaluationReaderRecordsVerified, rows.length);
    assert.equal(result.eligibleRecordsInPartition, rows.length);
    assert.equal(result.recordsUsedForTraining + result.heldOutEvaluation.recordsEvaluated, rows.length);
    assert.equal(result.heldOutEvaluation.status, "complete");
    assert.equal(result.heldOutEvaluation.method, "deterministic-exact-text-sha256-holdout");
    assert.equal(result.heldOutEvaluation.sourcePartition, "train-only-manifest-internal-withheld-slice");
    assert.equal(result.heldOutEvaluation.languagesExpected, 2);
    assert.equal(result.heldOutEvaluation.languagesEvaluated, 2);
    assert.ok(result.heldOutEvaluation.recordsEvaluated > 0);
    assert.equal(result.heldOutEvaluation.rawSentencesStored, false);
    assert.equal(result.heldOutEvaluation.rawSentencesPrinted, false);
    assert.equal(result.heldOutEvaluation.independentGoldValidation, false);
    assert.equal(result.heldOutEvaluation.languageAssignmentCount, 0);
    assert.ok(result.heldOutEvaluation.top1Accuracy >= 0 && result.heldOutEvaluation.top1Accuracy <= 1);
    assert.ok(result.heldOutEvaluation.top3Recall >= 0 && result.heldOutEvaluation.top3Recall <= 1);
    assert.deepEqual(result.heldOutEvaluation.perLanguage.map((item) => item.languageBase), ["en","es"]);
    const duplicateEn = makeRecord("en","eng","Identical repeated sample.");
    const duplicateEs = makeRecord("es","spa","Identical repeated sample.");
    assert.equal(isCharacterNgramHoldoutRecord(duplicateEn,20),isCharacterNgramHoldoutRecord(duplicateEs,20));
    assert.throws(() => isCharacterNgramHoldoutRecord(duplicateEn,0),/entre 1 y 50/u);
    assert.throws(() => parseCharacterNgramTrainingOptions([
      "--manifest="+path.join(outputRoot,"manifest.json"),"--holdout-percent=51"
    ]),/holdout-percent/u);
    const serialized = await readFile(outputPath,"utf8");
    assert.equal(serialized.includes("English held-out evaluation sentence"),false);
    assert.equal(serialized.includes("Frase española de evaluación reservada"),false);
    assert.equal(JSON.stringify(result.heldOutEvaluation).includes("English held-out evaluation sentence"),false);
    assert.equal(JSON.stringify(result.heldOutEvaluation).includes("Frase española de evaluación reservada"),false);
  } finally {
    await rm(outputRoot,{recursive:true,force:true});
  }
});

test("el límite por idioma reduce las filas usadas sin omitir la verificación completa del lector", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "character-ngram-limit-"));
  const rows = [
    makeRecord("en", "eng", "First English sample."),
    makeRecord("en", "eng", "Second English sample."),
    makeRecord("es", "spa", "Primera muestra española.")
  ];

  try {
    const options = parseCharacterNgramTrainingOptions([
      "--manifest=" + path.join(outputRoot, "manifest.json"),
      "--output=" + path.join(outputRoot, "limited.json"),
      "--max-per-language=1"
    ]);
    const result = await trainCharacterNgramProfiles(options, {
      consumeExternalTrainingRecords: async (_manifest, onRecord) => {
        for (const row of rows) await onRecord(row);
        return {
          status: "consumed",
          fileCount: 2,
          recordCount: 3,
          totalVerifiedBytes: 100,
          manifestSha256
        };
      }
    });

    assert.equal(result.readerRecordsVerified, 3);
    assert.equal(result.recordsUsedForTraining, 2);
    assert.deepEqual(result.recordsByLanguage, { en: 1, es: 1 });
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});

test("el modelo es reproducible para el mismo manifiesto y los mismos registros", () => {
  const accumulatorA = createCharacterNgramAccumulator();
  const accumulatorB = createCharacterNgramAccumulator();
  const rows = [
    makeRecord("en", "eng", "A bright star."),
    makeRecord("es", "spa", "Una estrella brillante.")
  ];

  for (const row of rows) {
    addCharacterNgramRecord(accumulatorA, row);
    addCharacterNgramRecord(accumulatorB, row);
  }
  assert.deepEqual(
    finalizeCharacterNgramModel(accumulatorA, { manifestSha256, alpha: 0.1 }),
    finalizeCharacterNgramModel(accumulatorB, { manifestSha256, alpha: 0.1 })
  );
});

test("rechaza destinos de modelo dentro de carpetas versionadas del repositorio", () => {
  const projectDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const repositoryRoot = path.resolve(projectDirectory, "..");
  const trackedOutput = path.join(repositoryRoot, "2", "data", "model.json");

  assert.throws(
    () => parseCharacterNgramTrainingOptions([
      "--manifest=/private/manifest.json",
      "--output=" + trackedOutput
    ]),
    /data\/external-corpus\/acquired/u
  );
});

test("rechaza una salida de perfil cuyo symlink físico apunta a carpetas versionadas antes de leer registros", async (t) => {
  if (process.platform === "win32") {
    t.skip("La creación de symlinks en Windows depende de permisos de desarrollador.");
    return;
  }

  const root = await mkdtemp(path.join(os.tmpdir(), "character-ngram-output-symlink-"));
  const alias = path.join(root, "model-alias");
  const projectDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const repositoryRoot = path.resolve(projectDirectory, "..");
  let readerCalls = 0;
  try {
    await symlink(path.join(repositoryRoot, "1", "docs"), alias, "dir");
    const options = parseCharacterNgramTrainingOptions([
      "--manifest=" + path.join(root, "manifest.json"),
      "--output=" + path.join(alias, "profile.json")
    ]);
    await assert.rejects(
      trainCharacterNgramProfiles(options, {
        consumeExternalTrainingRecords: async () => {
          readerCalls++;
          return { status: "consumed", fileCount: 0, recordCount: 0, totalVerifiedBytes: 0, manifestSha256 };
        }
      }),
      /destino físico Tatoeba apunta a una carpeta versionada/u
    );
    assert.equal(readerCalls, 0);
    await assert.rejects(
      readFile(path.join(repositoryRoot, "1", "docs", "profile.json")),
      { code: "ENOENT" }
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("la ayuda declara que el perfil no es un LLM y no guarda oraciones", () => {
  const usage = characterNgramTrainingUsage();
  assert.match(usage, /no es un LLM/u);
  assert.match(usage, /no imprime ni guarda oraciones originales/u);
});


test("los perfiles estadísticos y los empates del scorer son deterministas por orden ordinal",()=>{
  const rows=[
    makeRecord("zh","zho","语言结构和语境。"),
    makeRecord("es","spa","La casa observa el contexto."),
    makeRecord("en","eng","The house observes context."),
    makeRecord("es","spa","La casa observa el contexto.")
  ];
  const forward=createCharacterNgramAccumulator();
  for(const row of rows)addCharacterNgramRecord(forward,{languageBase:row.languageBase,sourceLanguageCode:row.sourceLanguageCode,text:row.text,source:row.source,license:row.license});
  const reverse=createCharacterNgramAccumulator();
  for(const row of [...rows].reverse())addCharacterNgramRecord(reverse,{languageBase:row.languageBase,sourceLanguageCode:row.sourceLanguageCode,text:row.text,source:row.source,license:row.license});
  const left=finalizeCharacterNgramModel(forward,{manifestSha256});
  const right=finalizeCharacterNgramModel(reverse,{manifestSha256});
  assert.deepEqual(left,right,"profile serialization must not depend on record insertion order");
  const tied=createCharacterNgramAccumulator();
  addCharacterNgramRecord(tied,{languageBase:"es",sourceLanguageCode:"spa",text:"identical sample",source:"s",license:"CC0-1.0"});
  addCharacterNgramRecord(tied,{languageBase:"en",sourceLanguageCode:"eng",text:"identical sample",source:"s",license:"CC0-1.0"});
  const profile=finalizeCharacterNgramModel(tied,{manifestSha256});
  const candidates=scoreTextWithCharacterNgramProfiles(profile,"identical sample");
  assert.deepEqual(candidates.map(item=>item.languageBase),["en","es"],
    "equal statistical scores must use stable ordinal language ordering");
});
