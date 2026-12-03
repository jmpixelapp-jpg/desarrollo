import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { execFile as execFileCallback } from "node:child_process";
import {
  acquireSourceText,
  decodeSourceTextUtf8,
  resolveDeclaredSourceVariant
} from "../scripts/observe-source-text.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

const execFile = promisify(execFileCallback);
const SCRIPT_PATH = fileURLToPath(new URL("../scripts/observe-source-text.mjs", import.meta.url));

const LANGUAGE_SAMPLES = [
  ["en", "The cat waits.", "latin"],
  ["zh", "中文故事。", "han"],
  ["es", "El niño llegó.", "latin"],
  ["fr", "Élève calme.", "latin"],
  ["de", "Die Straße.", "latin"],
  ["ru", "Привет, мир.", "cyrillic"],
  ["ja", "日本語かなカナ。", "han"],
  ["pt", "Coração aberto.", "latin"],
  ["it", "L'azione continua.", "latin"],
  ["ar", "مرحبا بالعالم؟", "arabic"],
  ["ko", "한국어 문장.", "hangul"],
  ["nl", "De jongen wacht.", "latin"],
  ["hi", "नमस्ते दुनिया।", "devanagari"],
  ["bn", "বাংলা ভাষা।", "bengali"],
  ["ur", "اردو زبان۔", "arabic"],
  ["tr", "Türkçe öykü.", "latin"],
  ["pl", "Żółć rośnie.", "latin"],
  ["sv", "Åäö står här.", "latin"],
  ["fa", "فارسی زبان۔", "arabic"],
  ["id", "Bahasa cerita.", "latin"],
  ["vi", "Tiếng Việt hay.", "latin"],
  ["el", "Ελληνικά λόγια.", "greek"],
  ["he", "שלום עולם!", "hebrew"],
  ["uk", "Україна живе.", "cyrillic"],
  ["ro", "Știință nouă.", "latin"],
  ["cs", "Příliš žluťoučký.", "latin"],
  ["th", "ภาษาไทยวันนี้.", "thai"],
  ["da", "Rødgrød smager.", "latin"],
  ["no", "Bokmål tekst.", "latin"],
  ["ta", "தமிழ் மொழி.", "tamil"]
];

test("el recorrido directo integrado produce señales específicas para los 30 idiomas base", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(LANGUAGE_SAMPLES.length, 30);
  let candidateProfileCount = 0;
  let scriptOnlyProfileCount = 0;
  for (const [language, text, expectedScript] of LANGUAGE_SAMPLES) {
    const variantTag = catalog.packages.get(language).targetVariantTags[0];
    const report = await acquireSourceText({
      language, variantTag, projectId: "qa-direct-acquisition",
      documentId: "qa-" + language, text, catalog
    });
    assert.equal(report.status, "complete", language);
    assert.equal(report.declaredLanguage, language, language);
    assert.equal(report.declaredVariant, variantTag, language);
    assert.equal(report.languageFit.status, "consistent", language);
    assert.ok(report.signals.source.scripts[expectedScript] > 0, language);
    assert.ok(report.signals.graphemes.clusterCount > 0, language);
    assert.ok(report.signals.structure.lines > 0, language);
    assert.ok(report.signals.textUnits.units > 0, language);
    assert.ok(report.signals.punctuation.markCount > 0, language);
    const icu = report.signals.textUnits.icuSegmentation;
    if (["zh", "ja", "th"].includes(language)) {
      assert.equal(icu.status, "complete", language);
      assert.ok(icu.locale, language);
      assert.ok(icu.wordLikeSegments > 0, language);
      assert.equal(JSON.stringify(icu).includes(text), false, language);
    } else {
      assert.equal(icu.status, "not-applicable", language);
      assert.equal(icu.wordLikeSegments, 0, language);
    }
    const orthographic = report.signals.orthographicEvidence;
    assert.equal(orthographic.processingStatus, "complete", language);
    assert.equal(orthographic.processedTextUnits, text.length, language);
    assert.equal(orthographic.assessment.language, language, language);
    assert.ok(orthographic.assessment.profileId.startsWith(language + "-"), language);
    assert.ok(Array.isArray(orthographic.assessment.matchedMarkerCodePoints), language);
    assert.ok(orthographic.assessment.matchedMarkerCodePoints.every(Number.isSafeInteger), language);
    assert.equal(JSON.stringify(orthographic).includes(text), false, language);
    if (orthographic.assessment.evidenceMode === "script-profile-only") {
      scriptOnlyProfileCount += 1;
      assert.equal(orthographic.assessment.status, "script-profile-only", language);
    } else {
      candidateProfileCount += 1;
      assert.ok(["markers-observed", "no-marker-observed"].includes(orthographic.assessment.status), language);
    }
    assert.equal(report.sourceTextIncluded, false, language);
    assert.equal(Object.hasOwn(report, "observation"), false, language);
  }
  assert.equal(candidateProfileCount, 16);
  assert.equal(scriptOnlyProfileCount, 14);
});

test("la adquisición directa limita la evidencia ortográfica al prefijo realmente procesado", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const text = "El niño llegó al puerto y dejó una nota.";
  const report = await acquireSourceText({
    language: "es",
    variantTag: "es-MX",
    projectId: "qa-partial-orthographic-evidence",
    documentId: "qa-es-partial",
    text,
    options: { maxCodePoints: 1 },
    catalog
  });
  assert.equal(report.status, "partial");
  assert.equal(report.signals.orthographicEvidence.processingStatus, "partial");
  assert.equal(
    report.signals.orthographicEvidence.processedTextUnits,
    report.processedTextUnits
  );
  assert.equal(report.signals.orthographicEvidence.assessment.language, "es");
  assert.equal(report.sourceTextIncluded, false);
  assert.equal(JSON.stringify(report.signals.orthographicEvidence).includes(text), false);
});

test("cuenta grafemas y puntos de código no reconocidos sin exponer sus superficies", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const text = "汉语书车门学习体国爱爱情时空";
  const input = {
    language: "zh",
    variantTag: "zh-CN",
    projectId: "qa-unresolved-graphemes",
    documentId: "qa-zh-unresolved",
    text,
    catalog
  };
  const aggregate = await acquireSourceText(input);
  const detailed = await acquireSourceText({ ...input, includeSpans: true });
  const clusters = detailed.observation.graphemeSegmentation.clusters;
  const unresolved = detailed.observation.textUnits.unresolvedRuns;
  const expectedGraphemes = clusters.filter(cluster =>
    unresolved.some(run => cluster.start >= run.start && cluster.end <= run.end)
  ).length;
  const expectedCodePoints = unresolved.reduce(
    (sum, run) => sum + Array.from(run.surface).length, 0
  );
  assert.equal(aggregate.signals.textUnits.unresolvedGraphemeCount, expectedGraphemes);
  assert.equal(aggregate.signals.textUnits.unresolvedCodePointCount, expectedCodePoints);
  assert.ok(expectedGraphemes > 0);
  assert.ok(expectedGraphemes >= aggregate.signals.textUnits.unresolvedRuns);
  assert.equal(aggregate.sourceTextIncluded, false);
  assert.equal(JSON.stringify(aggregate).includes("汉语书车门学习体国爱爱情时空"), false);
});

test("el catálogo local valida individualmente los 97 tags sin asignar reglas regionales inexistentes", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(catalog.baseLanguageCount, 30);
  assert.equal(catalog.targetVariantCount, 97);
  assert.equal(catalog.targets.length, 97);
  for (const target of catalog.targets) {
    const resolved = resolveDeclaredSourceVariant(catalog, target.baseLanguage, target.languageTag);
    assert.equal(resolved.baseLanguage, target.baseLanguage);
    assert.equal(resolved.variantTag, target.languageTag);
    if (target.baseLanguage === "zh" && target.languageTag !== "zh") {
      assert.equal(resolved.variantProfileStatus, "project-authored-script-specific-rules");
    } else {
      assert.equal(resolved.variantProfileStatus, "base-language-rules-only");
    }
  }
  assert.equal(resolveDeclaredSourceVariant(catalog, "es", "ES-mx").variantTag, "es-MX");
  assert.throws(
    () => resolveDeclaredSourceVariant(catalog, "pt", "es-MX"),
    /no está registrada/
  );
  assert.throws(
    () => resolveDeclaredSourceVariant(catalog, "xx", "xx"),
    /30 idiomas/
  );
});

test("la adquisición directa informa el contraste ortográfico simplificado/tradicional", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const simplified = "汉语书车门学习体国爱爱情时空";
  const report = await acquireSourceText({
    language: "zh",
    variantTag: "zh-CN",
    projectId: "qa-zh-variant",
    documentId: "qa-zh-simplified",
    text: simplified,
    catalog
  });
  assert.equal(report.variantProfileStatus, "project-authored-script-specific-rules");
  assert.equal(report.variantAssessment.profile.expectedChineseOrthography, "simplified");
  assert.equal(report.variantAssessment.status, "consistent");
  assert.ok(report.variantAssessment.matchingMarkerCount > 0);
  assert.equal(report.variantAssessment.baseLanguageOrthographicEvidence.status, "script-profile-only");
  assert.equal(JSON.stringify(report).includes(simplified), false);
});

test("el informe predeterminado no expone superficies del manuscrito; la inclusión es explícita", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const text = "The private manuscript sentinel is only source input.";
  const base = {
    language: "en", variantTag: "en-US", projectId: "qa-privacy",
    documentId: "qa-private-document", text, catalog
  };
  const aggregate = await acquireSourceText(base);
  const serialized = JSON.stringify(aggregate);
  assert.equal(aggregate.sourceTextIncluded, false);
  assert.equal(Object.hasOwn(aggregate, "observation"), false);
  assert.equal(serialized.includes("private manuscript sentinel"), false);
  assert.match(aggregate.sourceFingerprintSha256, /^[a-f0-9]{64}$/u);

  const explicit = await acquireSourceText({ ...base, includeSpans: true });
  assert.equal(Object.hasOwn(explicit, "observation"), true);
  assert.equal(explicit.observation.observations.some(item =>
    text.slice(item.start, item.end) === item.surface
  ), true);
  assert.equal(explicit.observation.observations.map(item => item.surface).join(""), text);
});

test("la decodificación UTF-8 falla de forma cerrada y conserva caracteres sin normalización", () => {
  const original = "Tiếng Việt — e\u0301";
  const bytes = new TextEncoder().encode(original);
  assert.equal(decodeSourceTextUtf8(bytes), original);
  assert.throws(() => decodeSourceTextUtf8(Uint8Array.from([0xc3, 0x28])), /UTF-8 válido/);
  assert.throws(
    () => decodeSourceTextUtf8(new TextEncoder().encode("\uFEFFtexto")),
    /BOM UTF-8/
  );
});

test("el CLI procesa un archivo UTF-8 local y escribe solo el informe", async t => {
  const directory = await mkdtemp(join(tmpdir(), "area2-source-cli-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const inputPath = join(directory, "capitulo.txt");
  await writeFile(inputPath, "El niño llegó al puerto.", "utf8");
  const { stdout, stderr } = await execFile(process.execPath, [
    SCRIPT_PATH,
    "--language", "es",
    "--variant", "es-MX",
    "--project-id", "qa-cli-project",
    "--document-id", "qa-cli-document",
    "--input", inputPath,
    "--pretty"
  ]);
  assert.equal(stderr, "");
  const report = JSON.parse(stdout);
  assert.equal(report.tool, "area2-direct-source-text-acquisition");
  assert.equal(report.declaredLanguage, "es");
  assert.equal(report.declaredVariant, "es-MX");
  assert.equal(report.status, "complete");
  assert.equal(report.sourceTextIncluded, false);
  assert.equal(report.variantProfileStatus, "base-language-rules-only");
  assert.equal(report.variantAssessment.status, "not-profiled");
  assert.equal(report.variantAssessment.profile.languageTag, "es-MX");
  assert.equal(report.variantAssessment.baseLanguageOrthographicEvidence.status, "markers-observed");
  assert.ok(report.variantAssessment.baseLanguageOrthographicEvidence.matchedMarkerCodePoints.includes(0x00f1));
  assert.equal(report.signals.orthographicEvidence.assessment.status, "markers-observed");
  assert.ok(report.signals.orthographicEvidence.assessment.matchedMarkerCodePoints.includes(0x00f1));
  assert.equal(stdout.includes("El niño llegó al puerto."), false);
});

test("rechaza argumentos repetidos, ausentes y valores fuera de rango", async () => {
  const { parseSourceTextCliArguments } = await import("../scripts/observe-source-text.mjs");
  assert.throws(() => parseSourceTextCliArguments(["--language", "es"]), /obligatoria/);
  assert.throws(() => parseSourceTextCliArguments([
    "--language", "es", "--language", "pt", "--variant", "es",
    "--project-id", "p", "--document-id", "d", "--input", "-"
  ]), /repetida/);
  assert.throws(() => parseSourceTextCliArguments([
    "--language", "es", "--variant", "es", "--project-id", "p",
    "--document-id", "d", "--input", "-", "--max-code-points", "0"
  ]), /rango permitido/);
});
