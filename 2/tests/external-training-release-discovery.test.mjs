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

test("DATA-128 admite nuevas páginas CC0 v27 verificadas por locale sin confundir publicación con importación", () => {
 const extra = [
  ["ar", "Arabic", "cmu5wom3z00ceo107guxtg4xa", "3.30 GB", 59439],
  ["fa", "Persian", "cmu5xazgy00finq074vaqo1b3", "10.46 GB", 58854],
  ["it", "Italian", "cmu5xagm300dyo1075qdhf20m", "9.82 GB", 925181],
  ["ja", "Japanese", "cmu5xbhnf00fmnq07z9p3aa70", "14.36 GB", 44606],
  ["pt", "Portuguese", "cmu5wui2w00e8nq07idithpm6", "4.85 GB", 43656],
  ["ru", "Russian", "cmu5x45pn00dao107j4o9w2yv", "6.61 GB", 48002],
  ["ta", "Tamil", "cmu5x7cbc00dqo1071wdidlpf", "8.58 GB", 118292]
 ];
 const expandedCatalog = { targets: [
  ...catalog.targets,
  ...extra.map(([tag]) => ({baseLanguage:tag,languageTag:tag}))
 ] };
 const expandedSource = structuredClone(source);
 expandedSource.releaseDiscovery.verifiedAt = "2026-12-07";
 expandedSource.releaseDiscovery.verifiedPublishedLocales.push(...extra.map(([tag,name,id,size,count]) => ({
  languageTag:tag,baseLanguage:tag,title:"Common Voice Scripted Speech 27.0 - "+name,
  evidenceKind:"dataset-detail",datasetId:id,
  datasetUrl:"https://mozilladatacollective.com/datasets/"+id,
  license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-07",
  packageSize:size,validatedSentenceCount:count,imported:false
 })));
 const result = summarizeCommonVoiceReleaseDiscovery(expandedSource, expandedCatalog);
 assert.equal(result.verifiedPublishedTargetTagCount, 10);
 assert.equal(result.verifiedBaseLanguageCount, 9);
 assert.deepEqual(result.detailPageVerifiedTags, ["ar","fa","it","ja","pt","ru","ta","th"]);
 assert.equal(result.localeEvidence.find(x=>x.languageTag==="ru").validatedSentenceCount,48002);
 assert.equal(result.localeEvidence.every(x=>x.imported === undefined),true);
 assert.ok(result.notYetVerifiedTargetTags.includes("ko"));
});
test("DATA-128 exige fecha ISO explícita para cada nueva evidencia", () => {
 const invalid = structuredClone(source);
 invalid.releaseDiscovery.verifiedPublishedLocales[0].verifiedAt = "today";
 assert.throws(() => summarizeCommonVoiceReleaseDiscovery(invalid,catalog), /evidencia Common Voice v27 contiene/u);
});
