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
  assert.equal(registry.candidates.length, 10);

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
  const hplt = candidates.filter((candidate) => candidate.source === "HPLT Monolingual Datasets 3.0");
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
