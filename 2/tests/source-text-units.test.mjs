import test from "node:test";
import assert from "node:assert/strict";
import { observeNarrativeSourceSurface, observeNarrativeTextUnits } from "../dist/index.js";

function snapshot(language, text, overrides = {}) {
  return {
    projectId: "project-units",
    documentId: "document-units",
    revision: 4,
    language,
    text,
    sourceFormat: "txt",
    ...overrides
  };
}

const LANGUAGE_SAMPLES = [
  ["en", "The cat."],
  ["zh", "我爱猫。"],
  ["es", "El gato."],
  ["fr", "Le chat."],
  ["de", "Die Katze."],
  ["ru", "Кот дома."],
  ["ja", "私は猫です。"],
  ["pt", "O gato."],
  ["it", "Il gatto."],
  ["ar", "القط."],
  ["ko", "고양이 집."],
  ["nl", "De kat."],
  ["hi", "बिल्ली।"],
  ["bn", "বিড়াল।"],
  ["ur", "بلی۔"],
  ["tr", "Kedi."],
  ["pl", "Kot."],
  ["sv", "Katten."],
  ["fa", "گربه."],
  ["id", "Kucing."],
  ["vi", "Tôi yêu mèo."],
  ["el", "Η γάτα."],
  ["he", "חתול."],
  ["uk", "Кіт."],
  ["ro", "Pisica."],
  ["cs", "Kočka."],
  ["th", "ฉันรักแมว"],
  ["da", "Katten."],
  ["no", "Katten."],
  ["ta", "பூனை."]
];

test("acepta los 30 códigos y reconstruye exactamente cada texto", () => {
  assert.equal(LANGUAGE_SAMPLES.length, 30);
  for (const [language, text] of LANGUAGE_SAMPLES) {
    const result = observeNarrativeTextUnits(snapshot(language, text));
    assert.equal(result.status, "complete", language);
    assert.equal(result.declaredLanguage, language, language);
    assert.equal(result.units.map(unit => unit.surface).join(""), text, language);
    assert.equal(result.processedTextUnits, text.length, language);
    assert.ok(result.units.every(unit => unit.end > unit.start), language);
    for (const unit of result.units) {
      assert.equal(text.slice(unit.start, unit.end), unit.surface, language);
    }
  }
});

test("DATA-121 reconoce kana japonés descompuesto mediante comparación NFC sin reescribir la fuente", () => {
  const decomposedKana = "か" + String.fromCodePoint(0x3099);
  const text = decomposedKana;
  const result = observeNarrativeTextUnits(snapshot("ja", text));
  assert.deepEqual(result.wordCandidates.map(unit => unit.surface), [text]);
  assert.equal(result.unresolvedRuns.length, 0);
  assert.deepEqual(
    [result.wordCandidates[0].start, result.wordCandidates[0].end],
    [0, text.length]
  );
  assert.equal(text.slice(result.wordCandidates[0].start, result.wordCandidates[0].end), text);
  assert.equal(result.units.map(unit => unit.surface).join(""), text);
  assert.equal(result.version, "0.7.0");
});

test("DATA-121 conserva offsets UTF-16 tras un carácter suplementario y kana descompuesto", () => {
  const decomposedKana = "か" + String.fromCodePoint(0x3099);
  const text = "😀" + decomposedKana;
  const result = observeNarrativeSourceSurface(snapshot("ja", text));
  const candidate = result.textUnits.wordCandidates[0];
  assert.equal(candidate.surface, decomposedKana);
  assert.deepEqual([candidate.start, candidate.end], [2, 2 + decomposedKana.length]);
  assert.equal(text.slice(candidate.start, candidate.end), candidate.surface);
  assert.equal(result.textUnits.units.map(unit => unit.surface).join(""), text);
  assert.equal(result.textUnits.status, "complete");
});

test("DATA-137 expone candidatos ICU como canal paralelo sin alterar units ni unresolvedRuns", () => {
  const cases = [
    ["zh", "😀圖書館"],
    ["ja", "😀山中の物語"],
    ["th", "😀ดาวใหม่ในเมือง"]
  ];
  for (const [language, text] of cases) {
    const result = observeNarrativeTextUnits(snapshot(language, text));
    assert.equal(result.icuWordSegmentationStatus, "complete", language);
    assert.ok(result.icuWordSegmenterLocale, language);
    assert.ok(result.icuWordSegments.length > 0, language);
    assert.ok(result.icuWordCandidates.length > 0, language);
    assert.equal(result.units.map(unit => unit.surface).join(""), text, language);
    assert.ok(result.icuWordSegments.every(segment => {
      assert.equal(text.slice(segment.start, segment.end), segment.surface, language);
      return segment.end > segment.start;
    }), language);
    assert.ok(result.icuWordCandidates.every(candidate =>
      result.unresolvedRuns.some(run =>
        candidate.start >= run.start && candidate.end <= run.end
      )
    ), language);
    assert.equal(result.wordCandidates.some(candidate =>
      result.icuWordCandidates.some(icu => icu.start === candidate.start && icu.end === candidate.end)
    ), false, language);
    assert.ok(result.warnings.some(warning => warning.includes("dependiente de ICU")), language);
  }
});

test("DATA-137 limita el canal ICU al prefijo procesado sin cortar offsets ni cambiar estado principal", () => {
  const text = "😀圖書館整理資料";
  const result = observeNarrativeTextUnits(snapshot("zh", text), { maxTextUnits: 5 });
  assert.equal(result.status, "partial");
  assert.equal(result.icuWordSegmentationStatus, "partial");
  assert.ok(result.icuWordSegments.every(segment => segment.end <= result.processedTextUnits));
  assert.ok(result.icuWordCandidates.every(candidate => candidate.end <= result.processedTextUnits));
  assert.equal(result.units.map(unit => unit.surface).join(""), text.slice(0, result.processedTextUnits));
  assert.ok(result.omissions.some(item => item.includes("canal auxiliar ICU")));
});

test("DATA-138 no interrumpe la adquisición primaria si ICU no puede inicializarse", () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(descriptor);
  try {
    Object.defineProperty(Intl, "Segmenter", {
      configurable: true,
      writable: true,
      value: class {
        constructor() { throw new RangeError("ICU initialization failure"); }
      }
    });
    const text = "未知!未知!";
    const result = observeNarrativeTextUnits(snapshot("zh", text));
    assert.equal(result.status, "complete");
    assert.equal(result.icuWordSegmentationStatus, "unavailable");
    assert.deepEqual(result.icuWordSegments, []);
    assert.deepEqual(result.icuWordCandidates, []);
    assert.equal(result.units.map(unit => unit.surface).join(""), text);
    assert.ok(result.warnings.some(warning => warning.includes("no pudo inicializarse")));
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
});

test("DATA-138 conserva spans ICU validados y deja la adquisición completa ante fallo de iteración", () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(descriptor);
  try {
    Object.defineProperty(Intl, "Segmenter", {
      configurable: true,
      writable: true,
      value: class {
        resolvedOptions() { return { locale: "zh" }; }
        segment() {
          return {
            [Symbol.iterator]() {
              let first = true;
              return {
                next() {
                  if (first) {
                    first = false;
                    return { done: false, value: { index: 0, segment: "未知", isWordLike: true } };
                  }
                  throw new Error("ICU iterator failure");
                }
              };
            }
          };
        }
      }
    });
    const text = "未知!未知!";
    const result = observeNarrativeTextUnits(snapshot("zh", text));
    assert.equal(result.status, "complete");
    assert.equal(result.icuWordSegmentationStatus, "partial");
    assert.equal(result.icuWordSegmenterLocale, "zh");
    assert.deepEqual(result.icuWordSegments.map(item => item.surface), ["未知"]);
    assert.deepEqual(result.icuWordCandidates.map(item => item.surface), ["未知"]);
    assert.equal(result.units.map(unit => unit.surface).join(""), text);
    assert.ok(result.omissions.some(item => item.includes("se interrumpió")));
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
});

test("DATA-138 resuelve muchos fragmentos CJK en una pasada ordenada sin perder candidatos", () => {
  const repetitions = 8_000;
  const text = "未知!".repeat(repetitions);
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(descriptor);
  try {
    Object.defineProperty(Intl, "Segmenter", {
      configurable: true,
      writable: true,
      value: class {
        resolvedOptions() { return { locale: "zh" }; }
        segment() {
          const items = [];
          for (let index = 0; index < repetitions; index += 1) {
            const start = index * 3;
            items.push(
              { index: start, segment: "未知", isWordLike: true },
              { index: start + 2, segment: "!", isWordLike: false }
            );
          }
          return items;
        }
      }
    });
    const result = observeNarrativeTextUnits(snapshot("zh", text));
    assert.equal(result.status, "complete");
    assert.equal(result.unresolvedRuns.length, repetitions);
    assert.equal(result.icuWordSegments.length, repetitions);
    assert.equal(result.icuWordCandidates.length, repetitions);
    assert.equal(result.units.map(unit => unit.surface).join(""), text);
    for (const candidate of result.icuWordCandidates) {
      assert.equal(text.slice(candidate.start, candidate.end), candidate.surface);
    }
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
});

test("crea candidatos ortográficos delimitados por espacios y puntuación", () => {
  const text = "The quick fox, runs!";
  const result = observeNarrativeTextUnits(snapshot("en", text));
  assert.deepEqual(result.units.map(unit => [unit.kind, unit.surface]), [
    ["orthographic-token-candidate", "The"],
    ["whitespace", " "],
    ["orthographic-token-candidate", "quick"],
    ["whitespace", " "],
    ["orthographic-token-candidate", "fox"],
    ["punctuation", ","],
    ["whitespace", " "],
    ["orthographic-token-candidate", "runs"],
    ["punctuation", "!"]
  ]);
});

test("mantiene apóstrofos y guiones internos dentro de un candidato ortográfico", () => {
  const text = "don't re-enter";
  const result = observeNarrativeTextUnits(snapshot("en", text));
  assert.deepEqual(result.wordCandidates.map(unit => unit.surface), ["don't", "re-enter"]);
});

test("usa coincidencia más larga del léxico provisional chino sin inventar el resto", () => {
  const text = "我爱猫，他在山中。";
  const result = observeNarrativeTextUnits(snapshot("zh", text));
  assert.deepEqual(result.units.map(unit => [unit.kind, unit.surface]), [
    ["lexicon-word-candidate", "我"],
    ["lexicon-word-candidate", "爱"],
    ["lexicon-word-candidate", "猫"],
    ["punctuation", "，"],
    ["lexicon-word-candidate", "他"],
    ["lexicon-word-candidate", "在"],
    ["unresolved-script-run", "山中"],
    ["punctuation", "。"]
  ]);
  assert.equal(result.unresolvedRuns[0].surface, "山中");
  assert.equal(result.algorithmCoverage, "provisional-internal-lexicon");
});

test("reconoce cuatro candidatos chinos recurrentes de los escritos propios", () => {
  const text = "下午维修上午確認";
  const result = observeNarrativeTextUnits(snapshot("zh", text));
  assert.deepEqual(result.wordCandidates.map(unit => unit.surface), [
    "下午", "维修", "上午", "確認"
  ]);
  assert.equal(result.unresolvedRuns.length, 0);
  assert.equal(result.units.map(unit => unit.surface).join(""), text);
  assert.ok(result.wordCandidates.every(unit =>
    unit.basis === "internal-provisional-lexicon"));
});

test("DATA-89 reconoce 35 candidatos chinos recurrentes con offsets y superficie exactos", () => {
  const terms = ["日期","位置","管理","保留","整理","照片","工作","時間","不同","回答","使用","记录","記錄","发现","發現","檢查","資料","完成","通知","入口","是否","登记","核对","核對","人员","确认","编号","編號","公告","上次","市場","找到","说明","需要","沒有"];
  const text = terms.join(" ");
  const result = observeNarrativeTextUnits(snapshot("zh", text));
  assert.deepEqual(result.wordCandidates.map(unit => unit.surface), terms);
  assert.equal(result.unresolvedRuns.length, 0);
  assert.equal(result.units.map(unit => unit.surface).join(""), text);
  assert.ok(result.wordCandidates.every(unit => unit.basis === "internal-provisional-lexicon"));
  for (const unit of result.wordCandidates) {
    assert.equal(text.slice(unit.start, unit.end), unit.surface);
  }
});

test("DATA-89 conserva un tramo chino desconocido entre dos coincidencias", () => {
  const text = "日期彗星陌生词位置";
  const result = observeNarrativeTextUnits(snapshot("zh", text));
  assert.deepEqual(result.units.map(unit => [unit.kind, unit.surface]), [
    ["lexicon-word-candidate", "日期"],
    ["unresolved-script-run", "彗星陌生词"],
    ["lexicon-word-candidate", "位置"]
  ]);
  assert.equal(result.units.map(unit => unit.surface).join(""), text);
});
test("DATA-90 reconoce doce candidatos chinos minados en tramos residuales", () => {
  const terms = ["十二月","一次","記下","检查","负责","下次","重新","设备","同一","存放","尺寸","避免"];
  const text = terms.join(" ");
  const result = observeNarrativeTextUnits(snapshot("zh", text));
  assert.deepEqual(result.wordCandidates.map(unit => unit.surface), terms);
  assert.equal(result.unresolvedRuns.length, 0);
  assert.equal(result.units.map(unit => unit.surface).join(""), text);
  for (const unit of result.wordCandidates) {
    assert.equal(text.slice(unit.start, unit.end), unit.surface);
    assert.equal(unit.basis, "internal-provisional-lexicon");
  }
});

test("DATA-90 mantiene texto chino no cubierto entre nuevas coincidencias", () => {
  const text = "十二月彗星陌生词避免";
  const result = observeNarrativeTextUnits(snapshot("zh", text));
  assert.deepEqual(result.units.map(unit => [unit.kind, unit.surface]), [
    ["lexicon-word-candidate", "十二月"],
    ["unresolved-script-run", "彗星陌生词"],
    ["lexicon-word-candidate", "避免"]
  ]);
  assert.equal(result.units.map(unit => unit.surface).join(""), text);
});
test("DATA-91 reconoce ocho candidatos japoneses minados del residuo con spans exactos", () => {
  const terms = ["確認","古い","小さな","いる","する","地図","場所","午前"];
  const text = terms.join(" ");
  const result = observeNarrativeTextUnits(snapshot("ja", text));
  assert.deepEqual(result.wordCandidates.map(unit => unit.surface), terms);
  assert.equal(result.unresolvedRuns.length, 0);
  assert.equal(result.units.map(unit => unit.surface).join(""), text);
  for (const unit of result.wordCandidates) {
    assert.equal(text.slice(unit.start, unit.end), unit.surface);
    assert.equal(unit.basis, "internal-provisional-lexicon");
  }
});

test("DATA-91 conserva japonés desconocido entre candidatos nuevos", () => {
  const text = "確認未知語古い";
  const result = observeNarrativeTextUnits(snapshot("ja", text));
  assert.deepEqual(result.units.map(unit => [unit.kind, unit.surface]), [
    ["lexicon-word-candidate", "確認"],
    ["unresolved-script-run", "未知語"],
    ["lexicon-word-candidate", "古い"]
  ]);
  assert.equal(result.units.map(unit => unit.surface).join(""), text);
});
test("reconoce candidatos japoneses provisionales sin confundirlos con interpretación", () => {
  const text = "私は猫です。";
  const result = observeNarrativeTextUnits(snapshot("ja", text));
  assert.deepEqual(result.wordCandidates.map(unit => unit.surface), ["私", "は", "猫", "です"]);
  assert.equal(result.units.at(-1).surface, "。");
  assert.ok(result.warnings.some(warning => warning.includes("léxico interno")));
});

test("conserva el punto medio japonés dentro de un tramo ortográfico no resuelto", () => {
  const text = "マリー・キュリー";
  const result = observeNarrativeTextUnits(snapshot("ja", text));
  assert.deepEqual(result.units.map(unit => [unit.kind, unit.surface]), [
    ["unresolved-script-run", text]
  ]);
});

test("el observador integrado conserva el punto medio japonés en su salida de unidades", () => {
  const text = "マリー・キュリー";
  const result = observeNarrativeSourceSurface(snapshot("ja", text));
  assert.deepEqual(result.textUnits.units.map(unit => [unit.kind, unit.surface]), [
    ["unresolved-script-run", text]
  ]);
});

test("mantiene las marcas japonesas de repetición adheridas al tramo precedente", () => {
  for (const text of ["人々", "人〻", "人〱"]) {
    const result = observeNarrativeTextUnits(snapshot("ja", text));
    assert.deepEqual(result.units.map(unit => [unit.kind, unit.surface]), [
      ["lexicon-word-candidate", text]
    ]);
    assert.equal(result.units.map(unit => unit.surface).join(""), text);
  }

  for (const text of ["時々", "時ゞ"]) {
    const result = observeNarrativeTextUnits(snapshot("ja", text));
    assert.deepEqual(result.unresolvedRuns.map(unit => unit.surface), [text]);
    assert.equal(result.units.some(unit => unit.kind === "punctuation"), false);
  }
});

test("el observador integrado preserva el sufijo de repetición japonés", () => {
  const text = "人々";
  const result = observeNarrativeSourceSurface(snapshot("ja", text));
  assert.deepEqual(result.textUnits.wordCandidates.map(unit => unit.surface), [text]);
  assert.equal(result.textUnits.units.map(unit => unit.surface).join(""), text);
});

test("DATA-121 conserva separadores de espacio cero tailandeses entre candidatos léxicos", () => {
  const separator = String.fromCodePoint(0x200b);
  const text = "ตรวจ" + separator + "เวลา";
  const result = observeNarrativeSourceSurface(snapshot("th", text));
  assert.deepEqual(result.textUnits.units.map(unit => [unit.kind, unit.surface]), [
    ["lexicon-word-candidate", "ตรวจ"],
    ["whitespace", separator],
    ["lexicon-word-candidate", "เวลา"]
  ]);
  for (const unit of result.textUnits.units) {
    assert.equal(text.slice(unit.start, unit.end), unit.surface);
  }
  assert.equal(result.textUnits.units.map(unit => unit.surface).join(""), text);
  assert.equal(result.textUnits.status, "complete");
});

test("procesa coincidencias tailandesas a través de grafemas con marcas combinantes", () => {
  const text = "ฉันรักแมว";
  const result = observeNarrativeTextUnits(snapshot("th", text));
  assert.deepEqual(result.wordCandidates.map(unit => unit.surface), ["ฉัน", "รัก", "แมว"]);
  assert.equal(result.unresolvedRuns.length, 0);
});

test("DATA-88 reconoce cinco candidatos tailandeses recurrentes sin perder offsets ni superficie", () => {
  const text = "ตรวจเวลา บันทึกเอกสารข้อมูล";
  const result = observeNarrativeTextUnits(snapshot("th", text));
  assert.deepEqual(result.wordCandidates.map(unit => unit.surface), [
    "ตรวจ", "เวลา", "บันทึก", "เอกสาร", "ข้อมูล"
  ]);
  assert.equal(result.unresolvedRuns.length, 0);
  assert.equal(result.units.map(unit => unit.surface).join(""), text);
  assert.ok(result.wordCandidates.every(unit =>
    unit.basis === "internal-provisional-lexicon"));
  for (const unit of result.wordCandidates) {
    assert.equal(text.slice(unit.start, unit.end), unit.surface);
  }
});

test("DATA-88 conserva un tramo tailandés desconocido entre candidatos reconocidos", () => {
  const text = "ตรวจดาวใหม่เวลา";
  const result = observeNarrativeTextUnits(snapshot("th", text));
  assert.deepEqual(result.units.map(unit => [unit.kind, unit.surface]), [
    ["lexicon-word-candidate", "ตรวจ"],
    ["unresolved-script-run", "ดาวใหม่"],
    ["lexicon-word-candidate", "เวลา"]
  ]);
  assert.equal(result.units.map(unit => unit.surface).join(""), text);
});

test("mantiene los marcadores tailandeses ๆ y ฯ unidos al tramo precedente", () => {
  const repeated = observeNarrativeTextUnits(snapshot("th", "แมวๆ"));
  assert.equal(repeated.units.length, 1);
  assert.equal(repeated.units[0].surface, "แมวๆ");
  assert.equal(repeated.units[0].kind, "lexicon-word-candidate");

  const abbreviated = observeNarrativeTextUnits(snapshot("th", "กรุงเทพฯ"));
  assert.equal(abbreviated.units.length, 1);
  assert.equal(abbreviated.units[0].surface, "กรุงเทพฯ");
  assert.equal(abbreviated.units[0].kind, "unresolved-script-run");
});

test("reconoce cinco candidatos japoneses repetidos sin inventar segmentación para el resto", () => {
  const text = "写真を記録した担当者の名前と番号";
  const result = observeNarrativeTextUnits(snapshot("ja", text));
  assert.deepEqual(result.wordCandidates.map(unit => unit.surface), [
    "写真", "を", "記録", "担当者", "の", "名前", "と", "番号"
  ]);
  assert.deepEqual(result.unresolvedRuns.map(unit => unit.surface), ["した"]);
  assert.equal(result.units.map(unit => unit.surface).join(""), text);
  assert.ok(result.wordCandidates.every(unit =>
    unit.basis === "internal-provisional-lexicon"));
  assert.ok(result.warnings.some(warning => warning.includes("léxico interno")));
});

test("reconoce seis candidatos nominales japoneses de la segunda tanda", () => {
  const text = "状態、資料室、入口、前回、午後、駅前";
  const result = observeNarrativeTextUnits(snapshot("ja", text));
  assert.deepEqual(result.wordCandidates.map(unit => unit.surface), [
    "状態", "資料室", "入口", "前回", "午後", "駅前"
  ]);
  assert.equal(result.unresolvedRuns.length, 0);
  assert.equal(result.units.map(unit => unit.surface).join(""), text);
  assert.ok(result.wordCandidates.every(unit =>
    unit.basis === "internal-provisional-lexicon"));
});

test("conserva secuencias desconocidas junto a coincidencias léxicas japonesas", () => {
  const text = "山中の物語";
  const result = observeNarrativeTextUnits(snapshot("ja", text));
  assert.deepEqual(result.units.map(unit => [unit.kind, unit.surface]), [
    ["unresolved-script-run", "山中"],
    ["lexicon-word-candidate", "の"],
    ["lexicon-word-candidate", "物語"]
  ]);
  assert.equal(result.unresolvedRuns.length, 1);
});

test("etiqueta vietnamita como sílabas ortográficas y no como palabras confirmadas", () => {
  const result = observeNarrativeTextUnits(snapshot("vi", "Tôi yêu mèo."));
  assert.deepEqual(result.wordCandidates.map(unit => [unit.kind, unit.surface]), [
    ["syllable-candidate", "Tôi"],
    ["syllable-candidate", "yêu"],
    ["syllable-candidate", "mèo"]
  ]);
  assert.equal(result.strategy, "space-delimited-syllabic");
  assert.ok(result.warnings.some(warning => warning.includes("sílabas")));
});

test("clasifica los grupos coreanos delimitados por espacios como candidatos eojeol", () => {
  const text = "나는 학교에 간다.";
  const result = observeNarrativeTextUnits(snapshot("ko", text));
  assert.deepEqual(result.eojeolCandidates.map(unit => unit.surface), ["나는", "학교에", "간다"]);
  assert.deepEqual(result.units.filter(unit => unit.kind === "eojeol-candidate").map(unit => unit.surface),
    ["나는", "학교에", "간다"]);
  assert.deepEqual(result.eojeolCandidates.map(unit => [unit.start, unit.end]), [[0, 2], [3, 6], [7, 9]]);
  assert.equal(result.counts.eojeolCandidates, 3);
  assert.equal(result.algorithmCoverage, "eojeol-candidates-only");
  assert.equal(result.strategy, "space-delimited-orthographic-unit");
  assert.ok(result.eojeolCandidates.every(unit => unit.candidate));
  assert.ok(result.warnings.some(warning => warning.includes("eojeol")));
});

test("el observador integrado conserva candidatos eojeol y sus offsets originales", () => {
  const text = "나는 학교에 간다.";
  const result = observeNarrativeSourceSurface(snapshot("ko", text));
  assert.deepEqual(result.textUnits.eojeolCandidates.map(unit => [unit.surface, unit.start, unit.end]), [
    ["나는", 0, 2], ["학교에", 3, 6], ["간다", 7, 9]
  ]);
  assert.equal(result.textUnits.counts.eojeolCandidates, 3);
  assert.equal(result.textUnits.status, "complete");
});

test("separa los signos de cierre de frase genéricos usados por la escritura tamil", () => {
  const text = "அவன் வந்தான்\u0964 அவள் சென்றாள்\u0965";
  const result = observeNarrativeTextUnits(snapshot("ta", text));
  assert.deepEqual(result.units.map(unit => [unit.kind, unit.surface]), [
    ["orthographic-token-candidate", "அவன்"],
    ["whitespace", " "],
    ["orthographic-token-candidate", "வந்தான்"],
    ["punctuation", "\u0964"],
    ["whitespace", " "],
    ["orthographic-token-candidate", "அவள்"],
    ["whitespace", " "],
    ["orthographic-token-candidate", "சென்றாள்"],
    ["punctuation", "\u0965"]
  ]);
});

test("preserva U+0BE4 y U+0BE5 reservados sin tratarlos como puntuación tamil", () => {
  const text = "அவன் வந்தான்\u0be4 அவள் சென்றாள்\u0be5";
  const result = observeNarrativeTextUnits(snapshot("ta", text));
  assert.deepEqual(result.units.map(unit => [unit.kind, unit.surface]), [
    ["orthographic-token-candidate", "அவன்"],
    ["whitespace", " "],
    ["orthographic-token-candidate", "வந்தான்\u0be4"],
    ["whitespace", " "],
    ["orthographic-token-candidate", "அவள்"],
    ["whitespace", " "],
    ["orthographic-token-candidate", "சென்றாள்\u0be5"]
  ]);
  assert.equal(result.counts.punctuation, 0);
  assert.ok(result.warnings.some(warning => warning.includes("U+0BE4 y U+0BE5")));
  assert.equal(result.units.map(unit => unit.surface).join(""), text);
});

test("preserva dirección visual y diacríticos de secuencias árabes y hebreas", () => {
  for (const [language, text] of [["ar", "مَرْحَبًا"], ["he", "שָׁלוֹם"]]) {
    const result = observeNarrativeTextUnits(snapshot(language, text));
    assert.equal(result.units.map(unit => unit.surface).join(""), text, language);
    assert.equal(result.units[0].start, 0, language);
    assert.equal(result.units[0].end, text.length, language);
  }
});

test("preserva ZWNJ dentro de unidades persas y urdu sin dividir el texto fuente", () => {
  const cases = [
    ["fa", "می\u200cخواهم"],
    ["fa", "فارسی\u200cزبان"],
    ["ur", "غیر\u200cسرکاری"]
  ];
  for (const [language, text] of cases) {
    const result = observeNarrativeSourceSurface(snapshot(language, text));
    assert.equal(result.textUnits.units.map(unit => unit.surface).join(""), text, language);
    assert.equal(result.textUnits.wordCandidates.length, 1, language);
    assert.deepEqual(
      [result.textUnits.wordCandidates[0].start, result.textUnits.wordCandidates[0].end],
      [0, text.length],
      language
    );
  }
});

test("preserva marcas de formato y dirección sin clasificarlas como puntuación", () => {
  const cases = [
    ["fa", "\u200eفارسی\u2060زبان\u200f"],
    ["ar", "\u2067العربية\u2069"],
    ["he", "\u200eעברית\u200f"]
  ];
  for (const [language, text] of cases) {
    const result = observeNarrativeTextUnits(snapshot(language, text));
    assert.equal(result.units.map(unit => unit.surface).join(""), text, language);
    assert.equal(result.wordCandidates.length, 1, language);
    assert.equal(result.units.some(unit => unit.kind === "punctuation"), false, language);
  }
});

test("trata ZERO WIDTH SPACE como separador explícito sin eliminarlo", () => {
  const text = "ฉัน\u200bรัก";
  const result = observeNarrativeTextUnits(snapshot("th", text));
  assert.deepEqual(result.units.map(unit => [unit.kind, unit.surface]), [
    ["lexicon-word-candidate", "ฉัน"],
    ["whitespace", "\u200b"],
    ["lexicon-word-candidate", "รัก"]
  ]);
  assert.equal(result.units.map(unit => unit.surface).join(""), text);
  assert.equal(result.units[1].start, 3);
  assert.equal(result.units[1].end, 4);
});

test("mantiene separadores y caracteres suplementarios con offsets UTF-16 absolutos", () => {
  const text = "😀 cat";
  const result = observeNarrativeTextUnits(snapshot("en", text));
  assert.deepEqual(result.units.map(unit => [unit.start, unit.end, unit.surface]), [
    [0, 2, "😀"], [2, 3, " "], [3, 6, "cat"]
  ]);
});

test("el presupuesto maxUnits declara el inicio del primer segmento omitido", () => {
  const text = "uno dos tres";
  const result = observeNarrativeTextUnits(snapshot("es", text), { maxUnits: 2 });
  assert.equal(result.status, "partial");
  assert.deepEqual(result.units.map(unit => unit.surface), ["uno", " "]);
  assert.deepEqual(result.unprocessedRange, { start: 4, end: text.length });
  assert.equal(result.processedTextUnits, 4);
});

test("el presupuesto de texto no corta un grafema", () => {
  const text = "a\u0301bc";
  const result = observeNarrativeTextUnits(snapshot("en", text), { maxTextUnits: 1 });
  assert.equal(result.status, "partial");
  assert.deepEqual(result.units, []);
  assert.deepEqual(result.unprocessedRange, { start: 0, end: text.length });
});

test("el presupuesto de puntos de código conserva la cola sin producir spans falsos", () => {
  const text = "a\u0301bc";
  const result = observeNarrativeTextUnits(snapshot("en", text), { maxCodePoints: 2 });
  assert.equal(result.status, "partial");
  assert.deepEqual(result.units, []);
  assert.deepEqual(result.unprocessedRange, { start: 0, end: text.length });
});

test("un texto vacío no produce unidades ficticias", () => {
  const result = observeNarrativeTextUnits(snapshot("ta", ""));
  assert.equal(result.status, "complete");
  assert.deepEqual(result.units, []);
  assert.deepEqual(result.wordCandidates, []);
  assert.equal(result.processedTextUnits, 0);
});

test("rechaza idioma, getters y presupuestos inválidos", () => {
  assert.throws(() => observeNarrativeTextUnits(snapshot("xx", "abc")), /catálogo de 30 idiomas/);
  assert.throws(() => observeNarrativeTextUnits(snapshot("en", "abc"), { maxUnits: 0 }), /maxUnits/);
  assert.throws(() => observeNarrativeTextUnits(snapshot("en", "abc"), { maxCodePoints: 0 }), /maxCodePoints/);
  assert.throws(() => observeNarrativeTextUnits(snapshot("en", "abc"), { maxTextUnits: 0 }), /maxTextUnits/);
  const hostile = snapshot("en", "abc");
  Object.defineProperty(hostile, "text", { enumerable: true, get() { throw new Error("no ejecutar"); } });
  assert.throws(() => observeNarrativeTextUnits(hostile), /propiedad ausente o ejecutable/);
});


test("las estrategias de segmentación proceden de perfiles ejecutables para los 30 idiomas", () => {
  const expected = new Map([
    ["zh", "provisional-longest-match-with-unresolved-runs"],
    ["ja", "provisional-longest-match-with-unresolved-runs"],
    ["th", "provisional-longest-match-with-unresolved-runs"],
    ["vi", "space-delimited-syllabic"],
    ["ko", "space-delimited-orthographic-unit"]
  ]);
  for (const [language, text] of LANGUAGE_SAMPLES) {
    const result = observeNarrativeTextUnits(snapshot(language, text));
    assert.equal(result.strategy, expected.get(language) ?? "whitespace-orthographic", language);
    assert.equal(result.languageProfileVersion, "0.1.0", language);
    assert.match(result.languageProfileId, new RegExp("^" + language + "-"), language);
    assert.equal(result.units.map(unit => unit.surface).join(""), text, language);
    if (language !== "ko") assert.equal(result.eojeolCandidates.length, 0, language);
  }
});

test("DATA-138 descarta un span ICU fuera de orden o que no coincide con el texto fuente", () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(descriptor);
  try {
    Object.defineProperty(Intl, "Segmenter", {
      configurable: true,
      writable: true,
      value: class {
        resolvedOptions() { return { locale: "zh" }; }
        segment() {
          return [
            { index: 0, segment: "未知", isWordLike: true },
            { index: 1, segment: "未知", isWordLike: true }
          ];
        }
      }
    });
    const text = "未知!未知!";
    const result = observeNarrativeTextUnits(snapshot("zh", text));
    assert.equal(result.status, "complete");
    assert.equal(result.icuWordSegmentationStatus, "partial");
    assert.deepEqual(result.icuWordSegments.map(item => [item.start, item.end, item.surface]), [
      [0, 2, "未知"]
    ]);
    assert.deepEqual(result.icuWordCandidates.map(item => item.surface), ["未知"]);
    assert.equal(result.units.map(unit => unit.surface).join(""), text);
    assert.ok(result.warnings.some(warning => warning.includes("spans validados")));
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
});


test("DATA-140 segmenta la puntuación propia de griego y hebreo sin romper spans ortográficos", () => {
  const greek = "Καλημέρα·κόσμε.";
  const greekResult = observeNarrativeTextUnits(snapshot("el", greek));
  assert.deepEqual(
    greekResult.units.map(unit => unit.surface),
    ["Καλημέρα", "·", "κόσμε", "."]
  );
  assert.deepEqual(
    greekResult.wordCandidates.map(unit => unit.surface),
    ["Καλημέρα", "κόσμε"]
  );
  assert.equal(greekResult.units.map(unit => unit.surface).join(""), greek);

  const hebrew = "תל־אביב׃ מִלָּה׀";
  const hebrewResult = observeNarrativeTextUnits(snapshot("he", hebrew));
  assert.deepEqual(
    hebrewResult.units.map(unit => unit.surface),
    ["תל־אביב", "׃", " ", "מִלָּה", "׀"]
  );
  assert.deepEqual(
    hebrewResult.wordCandidates.map(unit => unit.surface),
    ["תל־אביב", "מִלָּה"]
  );
  assert.equal(hebrewResult.units.map(unit => unit.surface).join(""), hebrew);

  for (const [language, text, result] of [
    ["el", greek, greekResult],
    ["he", hebrew, hebrewResult]
  ]) {
    assert.equal(result.status, "complete", language);
    assert.equal(result.processedTextUnits, text.length, language);
    for (const unit of result.units) {
      assert.equal(text.slice(unit.start, unit.end), unit.surface, language);
    }
  }

  for (const [language, text, punctuation] of [
    ["ar", "سَلَام، عَالَم؟", ["،", "؟"]],
    ["ur", "سلام، دنیا۔", ["،", "۔"]],
    ["fa", "سلام، جهان؟", ["،", "؟"]]
  ]) {
    const result = observeNarrativeTextUnits(snapshot(language, text));
    assert.equal(result.status, "complete", language);
    assert.deepEqual(
      result.units.filter(unit => unit.kind === "punctuation").map(unit => unit.surface),
      punctuation,
      language
    );
    assert.equal(result.units.map(unit => unit.surface).join(""), text, language);
    for (const unit of result.units) {
      assert.equal(text.slice(unit.start, unit.end), unit.surface, language);
    }
  }
});
