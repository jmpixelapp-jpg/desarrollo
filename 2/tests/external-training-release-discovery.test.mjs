import test from "node:test";
import assert from "node:assert/strict";
import { summarizeCommonVoiceReleaseDiscovery } from "../scripts/audit-external-training-coverage.mjs";

const catalog = { targets: [
 { baseLanguage: "en", languageTag: "en" },
 { baseLanguage: "ko", languageTag: "ko" },
 { baseLanguage: "ko", languageTag: "ko-KR" },
 { baseLanguage: "th", languageTag: "th" },
 { baseLanguage: "th", languageTag: "th-TH" },
 { baseLanguage: "no", languageTag: "no" },
 { baseLanguage: "no", languageTag: "no-NO" },
 { baseLanguage: "no", languageTag: "nb" },
 { baseLanguage: "no", languageTag: "nb-NO" },
 { baseLanguage: "no", languageTag: "nn" },
 { baseLanguage: "no", languageTag: "nn-NO" }
] };

const source = { verifiedRelease: "v27.0", releaseDiscovery: {
 release: "v27.0", verifiedAt: "2026-12-03", verifiedPublishedLocales: [
 { languageTag: "th", baseLanguage: "th", title: "Common Voice Scripted Speech 27.0 - Thai",
   evidenceKind: "dataset-detail", datasetId: "cmu5x5tj000f2nq0755h8qcy5",
   datasetUrl: "https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5",
   license: "CC0-1.0", release: "v27.0", verifiedAt: "2026-12-03", packageSize: "8.38 GB",
   validatedSentenceCount: 64491, imported: false },
 { languageTag: "nb-NO", baseLanguage: "no", title: "Common Voice Scripted Speech 27.0 - Norwegian Bokmål",
   evidenceKind: "catalog-listing", datasetId: null, catalogUrl: "https://mozilladatacollective.com/datasets?page=16",
   license: "CC0-1.0", release: "v27.0", verifiedAt: "2026-12-03", packageSize: "52.40 MB", imported: false },
 { languageTag: "nn-NO", baseLanguage: "no", title: "Common Voice Scripted Speech 27.0 - Norwegian Nynorsk",
   evidenceKind: "catalog-listing", datasetId: null, catalogUrl: "https://mozilladatacollective.com/datasets?page=16",
   license: "CC0-1.0", release: "v27.0", verifiedAt: "2026-12-03", packageSize: "38.95 MB", imported: false }
],
 nonEquivalentCandidates: [
  {
   languageTag: "ko",
   title: "Community CV Korean Test 25.0 - Noise-Augmented (SCAI)",
   evidenceKind: "catalog-search-result",
   datasetVersion: "25.0",
   license: "CC0-1.0",
   catalogUrl: "https://mozilladatacollective.com/datasets?page=4&q=Common+Voice",
   excludedFromScriptedSpeechV27: true,
   reason: "recurso comunitario de prueba de versión distinta; no equivale a Scripted Speech v27.0"
  }
 ]
} };

test("DATA-126 distingue publicación oficial de importación por tag exacto", () => {
 const result = summarizeCommonVoiceReleaseDiscovery(source, catalog);
 assert.equal(result.status, "partial-official-catalog-evidence");
 assert.deepEqual(result.verifiedPublishedTargetTags, ["nb-NO", "nn-NO", "th"]);
 assert.deepEqual(result.verifiedBaseLanguages, ["no", "th"]);
 assert.deepEqual(result.verifiedRegionalTags, ["nb-NO", "nn-NO"]);
 assert.deepEqual(result.detailPageVerifiedTags, ["th"]);
 assert.deepEqual(result.listingOnlyTags, ["nb-NO", "nn-NO"]);
 assert.deepEqual(result.notYetVerifiedTargetTags, ["en", "ko", "ko-KR", "nb", "nn", "no", "no-NO", "th-TH"]);
 assert.equal(result.localeEvidence.find(item => item.languageTag === "th").validatedSentenceCount, 64491);
 assert.equal(result.localeEvidence.every(item => item.readyForPerLocaleAttestation === (item.evidenceKind === "dataset-detail")), true);
 assert.equal(result.excludedNonEquivalentCandidateCount, 1);
 assert.equal(result.excludedNonEquivalentCandidates[0].languageTag, "ko");
 assert.equal(result.excludedNonEquivalentCandidates[0].datasetVersion, "25.0");
 assert.equal(result.excludedNonEquivalentCandidates[0].excludedFromScriptedSpeechV27, true);
});

test("DATA-126 no trata etiquetas publicadas como importadas ni como cobertura completa", () => {
 const result = summarizeCommonVoiceReleaseDiscovery(source, catalog);
 assert.equal(result.verifiedPublishedTargetTagCount, 3);
 assert.equal(result.notYetVerifiedTargetTags.length, 8);
 assert.equal(result.localeEvidence.every(item => item.imported === undefined), true);
});

test("DATA-126 rechaza asignaciones base/tag inventadas o URLs fuera del proveedor", () => {
 const wrongBase = structuredClone(source);
 wrongBase.releaseDiscovery.verifiedPublishedLocales[1].baseLanguage = "nb";
 assert.throws(() => summarizeCommonVoiceReleaseDiscovery(wrongBase, catalog), /locale duplicada, ajena al catálogo o mal declarada/u);
 const untrustedUrl = structuredClone(source);
 untrustedUrl.releaseDiscovery.verifiedPublishedLocales[0].datasetUrl = "https://example.org/dataset";
 assert.throws(() => summarizeCommonVoiceReleaseDiscovery(untrustedUrl, catalog), /Mozilla Data Collective/u);
});

test("DATA-126 impide convertir un listado de catálogo en una página individual", () => {
 const invalid = structuredClone(source);
 invalid.releaseDiscovery.verifiedPublishedLocales[1].datasetId = "pretend-id";
 assert.throws(() => summarizeCommonVoiceReleaseDiscovery(invalid, catalog), /listado, sin fingir una página/u);
});

test("DATA-127 no permite que un candidato de otra versión se cuele como evidencia v27", () => {
 const wrongVersion = structuredClone(source);
 wrongVersion.releaseDiscovery.nonEquivalentCandidates[0].datasetVersion = "v27.0";
 assert.throws(() => summarizeCommonVoiceReleaseDiscovery(wrongVersion, catalog), /debe estar excluido explícitamente/u);
 const notExcluded = structuredClone(source);
 notExcluded.releaseDiscovery.nonEquivalentCandidates[0].excludedFromScriptedSpeechV27 = false;
 assert.throws(() => summarizeCommonVoiceReleaseDiscovery(notExcluded, catalog), /debe estar excluido explícitamente/u);
 const badHost = structuredClone(source);
 badHost.releaseDiscovery.nonEquivalentCandidates[0].catalogUrl = "https://example.org/datasets";
 assert.throws(() => summarizeCommonVoiceReleaseDiscovery(badHost, catalog), /listado oficial de Mozilla/u);
});
