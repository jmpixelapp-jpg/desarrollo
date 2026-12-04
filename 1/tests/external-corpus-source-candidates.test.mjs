import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const registryUrl = new URL("../data/external-corpus/source-candidate-review.json", import.meta.url);

async function loadCandidates() {
  return JSON.parse(await readFile(registryUrl, "utf8"));
}

test("los candidatos de fuentes externas permanecen separados de los corpus aprobados", async () => {
  const registry = await loadCandidates();
  assert.equal(registry.schemaVersion, "external-corpus-candidate-review/1.0.0");
  assert.equal(registry.purpose, "training-only");
  assert.equal(registry.status, "candidate-metadata-only-no-acquisition");
  assert.equal(registry.candidates.length, 19);

  const ids = registry.candidates.map((candidate) => candidate.candidateId);
  assert.equal(new Set(ids).size, ids.length);

  for (const candidate of registry.candidates) {
    assert.ok(candidate.source, candidate.candidateId);
    assert.ok(candidate.projectLanguageBase, candidate.candidateId);
    assert.match(candidate.url, /^https:\/\//u, candidate.candidateId);
    assert.notEqual(candidate.status, "approved-for-training");
    assert.notEqual(candidate.status, "downloaded");
    assert.notEqual(candidate.status, "imported");
    assert.notEqual(candidate.status, "trained");
  }
});

test("HPLT conserva el límite entre licencia CC0 de empaquetado y derechos del texto", async () => {
  const { candidates } = await loadCandidates();
  const hplt = candidates.filter((candidate) => candidate.source === "HPLT v2.0");
  assert.deepEqual(
    hplt.map((candidate) => candidate.projectLanguageBase).sort(),
    ["fa", "id", "ko", "ro", "tr", "vi"]
  );

  for (const candidate of hplt) {
    assert.equal(candidate.packageLicense, "CC0-1.0 packaging only");
    assert.match(candidate.underlyingTextRights, /not granted or warranted/iu);
    assert.match(candidate.status, /^blocked-/u);
    assert.ok(candidate.cleanedArchiveSize);
    assert.ok(candidate.cleanedDocuments);
    assert.ok(candidate.cleanedWords);
  }
});

test("MaCoCu y Mihai no se elevan a corpus de entrenamiento general sin revisión", async () => {
  const { candidates } = await loadCandidates();
  const macocu = candidates.find((candidate) => candidate.candidateId === "macocu-genre-tr");
  const mihai = candidates.find((candidate) => candidate.candidateId === "mihai-ro-tts");

  assert.equal(macocu.format, "JSONL.GZ");
  assert.equal(macocu.archiveSize, "13.46 GB");
  assert.match(macocu.status, /awaiting-document-rights/u);
  assert.match(macocu.underlyingTextRights, /notice-and-takedown|notice/u);

  assert.equal(mihai.task, "TTS scripted speech");
  assert.match(mihai.status, /not-suitable-as-general-language-corpus/u);
  assert.match(mihai.contentScope, /one speaker/u);
});


test("HPLT v3 registra Tamil y Urdu como candidatos bloqueados por derechos del texto fuente", async () => {
  const { candidates } = await loadCandidates();
  const hplt = candidates.filter((candidate) => candidate.source === "HPLT Monolingual Datasets 3.0" && ["ta", "ur"].includes(candidate.projectLanguageBase));
  assert.deepEqual(
    hplt.map((candidate) => candidate.projectLanguageBase).sort(),
    ["ta", "ur"]
  );

  const tamil = hplt.find((candidate) => candidate.projectLanguageBase === "ta");
  const urdu = hplt.find((candidate) => candidate.projectLanguageBase === "ur");
  assert.equal(tamil.sourceLocale, "tam_Taml");
  assert.equal(tamil.sortedArchiveSize, "17.94 GB");
  assert.equal(tamil.documents, "11.27M");
  assert.equal(tamil.tokens, "9.03B");
  assert.equal(urdu.sourceLocale, "urd_Arab");
  assert.equal(urdu.sortedArchiveSize, "10.05 GB");
  assert.equal(urdu.documents, "7.21M");
  assert.equal(urdu.tokens, "6.13B");

  for (const candidate of hplt) {
    assert.equal(candidate.packageLicense, "CC0-1.0 packaging only");
    assert.match(candidate.underlyingTextRights, /not granted or warranted/iu);
    assert.match(candidate.status, /^blocked-/u);
    assert.ok(candidate.languageMapUrl.startsWith("https://data.hplt-project.org/three/"));
  }
});


test("HPLT v3 amplía los idiomas sin paquete Common Voice exacto y mantiene variedades/scripts separados", async () => {
  const { candidates } = await loadCandidates();
  const hplt = candidates.filter((candidate) => [
    "hplt-v3-no-bokmal",
    "hplt-v3-no-nynorsk",
    "hplt-v3-sv",
    "hplt-v3-zh-hans",
    "hplt-v3-zh-hant"
  ].includes(candidate.candidateId));
  assert.equal(hplt.length, 5);
  const byId = new Map(hplt.map((candidate) => [candidate.candidateId, candidate]));

  const checks = [
    ["hplt-v3-no-bokmal", "nob_Latn", 75045286971, 36487123, 51155082868],
    ["hplt-v3-no-nynorsk", "nno_Latn", 2240496096, 1509659, 1587730934],
    ["hplt-v3-sv", "swe_Latn", 168795124727, 97717372, 111783273471],
    ["hplt-v3-zh-hans", "cmn_Hans", 5402586694656, 2213652648, 2972084260448],
    ["hplt-v3-zh-hant", "cmn_Hant", 245606215268, 113442082, 147201685060]
  ];

  for (const [id, locale, bytes, documents, tokens] of checks) {
    const candidate = byId.get(id);
    assert.ok(candidate, id);
    assert.equal(candidate.sourceLocale, locale);
    assert.equal(candidate.sortedArchiveBytes, bytes);
    assert.equal(candidate.documents, documents);
    assert.equal(candidate.tokens, tokens);
    assert.equal(candidate.packageLicense, "CC0-1.0 packaging only");
    assert.match(candidate.underlyingTextRights, /not granted or warranted/iu);
    assert.match(candidate.status, /^blocked-/u);
    assert.equal(candidate.url, "https://hplt-project.org/datasets/v3.0");
    assert.ok(candidate.languageMapUrl.startsWith("https://data.hplt-project.org/three/sorted/"));
  }

  assert.notEqual(byId.get("hplt-v3-no-bokmal").sourceLocale, byId.get("hplt-v3-no-nynorsk").sourceLocale);
  assert.notEqual(byId.get("hplt-v3-zh-hans").sourceLocale, byId.get("hplt-v3-zh-hant").sourceLocale);
  assert.match(byId.get("hplt-v3-no-nynorsk").matchType, /explicit-variant-mapping/u);
  assert.match(byId.get("hplt-v3-zh-hans").matchType, /script-mapping/u);
  assert.match(byId.get("hplt-v3-zh-hant").matchType, /script-mapping/u);
});

test("registra alternativas adicionales Tamil/Urdu sin aprobarlas por la licencia del contenedor", async () => {
  const { candidates } = await loadCandidates();
  const byId = new Map(candidates.map(candidate => [candidate.candidateId, candidate]));

  for (const [id, language, locale, size, digest] of [
    ["indiccorp-v2-ta", "ta", "tam_Taml", 11800000000, "1097ca76c20bcf76403176f56240a962c7f4165f81c3b7dd71985b1f6e89d0fa"],
    ["indiccorp-v2-ur", "ur", "urd_Arab", 5590000000, "d284688d372412f1bb0a918af192d395a436bd57e6b0b2a5de16c66ceedc2389"]
  ]) {
    const candidate = byId.get(id);
    assert.ok(candidate, id);
    assert.equal(candidate.projectLanguageBase, language);
    assert.equal(candidate.sourceLocale, locale);
    assert.equal(candidate.fileBytes, size);
    assert.equal(candidate.fileSha256, digest);
    assert.match(candidate.packageLicense, /CC0-1\.0/u);
    assert.match(candidate.underlyingTextRights, /not yet established per source document/iu);
    assert.match(candidate.status, /^blocked-/u);
  }

  const tamil = byId.get("mozhi-ai-tamil-corpus");
  assert.equal(tamil.packageLicense, "CC-BY-SA-4.0 aggregate; per-row license field reported");
  assert.equal(tamil.documents, "8,682");
  assert.equal(tamil.approximateRows, "547K");
  assert.equal(tamil.sourceLicenseDistribution["CC-0"], "8,155 documents");
  assert.equal(tamil.sourceLicenseDistribution["CC-BY-SA-4.0"], "488 documents");
  assert.equal(tamil.sourceLicenseDistribution["public-domain"], "39 documents");
  assert.ok(tamil.sourceFields.includes("url"));
  assert.match(tamil.status, /^blocked-/u);

  const urdu = byId.get("alif-urdu-preview");
  assert.equal(urdu.rows, 5000);
  assert.equal(urdu.packageLicense, "CC-BY-SA-4.0");
  assert.deepEqual(urdu.fields, ["Data", "Category", "Source"]);
  assert.ok(urdu.contentSources.includes("Common Crawl"));
  assert.match(urdu.underlyingTextRights, /does not establish a complete per-row/iu);
  assert.match(urdu.status, /^blocked-/u);
});

