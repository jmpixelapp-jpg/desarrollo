import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { compareCombinedAuthorizedDevelopmentFile } from "../scripts/compare-combined-authorized-development-text.mjs";
import {
  combineAuthorizedDevelopmentProfiles,
  DATA197_CORPUS_ID,
  DATA197_DATA185_POLICY,
  DATA197_DATA196_POLICY,
  DATA197_PROFILE_PATH,
  DATA197_POLICY_ID
} from "../scripts/train-combined-authorized-development-profile.mjs";
import { DATA196_SOURCE_ID } from "../scripts/acquire-project-gutenberg-danish-development.mjs";

const DATA185_CORPUS = "AREA2-DATA185-LICENSED-DEVELOPMENT-CORPUS";
const DATA196_CORPUS = "AREA2-DATA196-PG-DANISH-DEVELOPMENT-CORPUS";
const PG_REVIEW = "DATA196-PG13175-BR-LIFETIME-70-2026-12-05";

function makeSummary(sourceId, baseLanguage, {
  languageFit = "consistent",
  scriptFit = "consistent",
  directionFit = "consistent",
  complete = true,
  omissionCount = 0
} = {}) {
  return {
    sourceId, baseLanguage, languageTag: baseLanguage, sourceLocale: baseLanguage,
    complete, omissionCount, languageFit, scriptFit, directionFit
  };
}
function data185Manifest(sourceId, language, text) {
  const bytes = Buffer.from(text, "utf8");
  return {
    schemaVersion: "1.0.0",
    corpusId: DATA185_CORPUS,
    purpose: "internal-component-development",
    policyId: DATA197_DATA185_POLICY,
    sourceId,
    usage: {
      development: true, training: true, runtime: false,
      product: false, gold: false, redistribution: false
    },
    resource: {
      documentId: "DATA163-" + sourceId.toUpperCase(),
      sourceWorkId: "WORK-" + sourceId.toUpperCase(),
      title: "Synthetic source identity for trainer tests",
      author: "Historical Author",
      baseLanguage: language,
      languageTag: language,
      originalLanguageTag: language,
      sourceQuality: "scan-backed transcription",
      rights: {
        status: "reviewed-for-development-scope",
        workBasis: "public-domain",
        editionBasis: "public-domain",
        transcriptionBasis: "CC0-1.0",
        jurisdictionCode: "BR",
        reviewerReference: "DATA163-TEST-REVIEW",
        reviewedAt: "2026-12-05T00:00:00.000Z",
        legalBasis: "Lei 9.610/1998 art. 41 test fixture"
      },
      license: {
        datasetRendition: "CC0-1.0",
        attributionRetainedInMetadata: true
      },
      retrieval: {
        relativePath: "prepared.txt",
        byteLength: bytes.length,
        sha256: createHash("sha256").update(bytes).digest("hex")
      }
    }
  };
}
function data196Manifest(text) {
  const bytes = Buffer.from(text, "utf8");
  return {
    schemaVersion: "1.0.0",
    corpusId: DATA196_CORPUS,
    purpose: "internal-component-development",
    policyId: DATA197_DATA196_POLICY,
    sourceId: DATA196_SOURCE_ID,
    usage: {
      development: true, training: true, runtime: false,
      product: false, gold: false, redistribution: false
    },
    resource: {
      documentId: DATA196_SOURCE_ID,
      sourceWorkId: "HERMAN-BANG-VED-VEJEN-1886",
      sourceProvider: "Project Gutenberg",
      title: "Ved Vejen",
      author: "Herman Bang",
      baseLanguage: "da",
      languageTag: "da",
      originalLanguageTag: "da",
      rights: {
        status: "reviewed-for-development-scope",
        workBasis: "public-domain-brazil-author-term",
        editionBasis: "public-domain-underlying-work-not-exact-print-edition",
        transcriptionBasis: "PROJECT-GUTENBERG-LICENSE-EBOOK-13175",
        jurisdictionCode: "BR",
        reviewerReference: PG_REVIEW,
        legalBasis: "Lei 9.610/1998 art. 41; term ended 31 December 1982."
      },
      license: {
        datasetRendition: "PROJECT-GUTENBERG-EBOOK-13175",
        ebookId: 13175,
        licenseUrl: "https://www.gutenberg.org/policy/license",
        landingPage: "https://www.gutenberg.org/ebooks/13175",
        attributionRetainedInMetadata: true
      },
      retrieval: {
        relativePath: "prepared-da.txt",
        byteLength: bytes.length,
        sha256: createHash("sha256").update(bytes).digest("hex")
      }
    }
  };
}
async function addSource(workspace, sourceId, fileName, text, manifest) {
  const root = join(workspace, sourceId);
  await mkdir(root, { recursive: true });
  await writeFile(join(root, fileName), text, { flag: "wx" });
  await writeFile(join(root, "manifest.json"), JSON.stringify(manifest, null, 2), { flag: "wx" });
}
async function fixtureWorkspaces({ includeMixed = false, duplicate = false } = {}) {
  const data185 = await mkdtemp(join(tmpdir(), "data197-d185-"));
  const data196 = await mkdtemp(join(tmpdir(), "data197-d196-"));
  const combined = await mkdtemp(join(tmpdir(), "data197-combined-"));
  const enId = "en-leaves-grass-1855-pd-cc0";
  const enText = ("The people gathered beneath a wide sky. Each person described the work, " +
    "the river, the road and the changing seasons. ").repeat(180);
  await addSource(data185, enId, "prepared.txt", enText, data185Manifest(enId, "en", enText));
  const summaries185 = [makeSummary(enId, "en")];
  if (includeMixed) {
    const esId = "es-tomochic-1911-pd-cc0";
    const esText = ("La comunidad observó el río y registró los cambios del agua. ").repeat(200);
    await addSource(data185, esId, "prepared.txt", esText, data185Manifest(esId, "es", esText));
    summaries185.push(makeSummary(esId, "es", { scriptFit: "mixed" }));
  }
  const daText = ("Dette er dansk tekst med æ, ø og å. Landsbyen samledes ved vejen. ").repeat(220);
  const daId = duplicate ? enId : DATA196_SOURCE_ID;
  await addSource(data196, daId, "prepared-da.txt", daText,
    data196Manifest(daText));
  return {
    data185, data196, combined, summaries185,
    summary196: makeSummary(daId, "da")
  };
}
async function cleanup(t, fixtures) {
  t.after(async () => {
    await Promise.all([
      rm(fixtures.data185, { recursive: true, force: true }),
      rm(fixtures.data196, { recursive: true, force: true }),
      rm(fixtures.combined, { recursive: true, force: true })
    ]);
  });
}
function auditFns(fixtures) {
  return {
    audit185: async () => ({ status: "audit-passed", audit: fixtures.summaries185 }),
    audit196: async () => ({ status: "audit-passed", audit: fixtures.summary196 })
  };
}

test("DATA-197 combina DATA-185 y DATA-196 en un solo perfil estadístico privado", async t => {
  const fixtures = await fixtureWorkspaces();
  await cleanup(t, fixtures);
  const result = await combineAuthorizedDevelopmentProfiles({
    data185Workspace: fixtures.data185,
    data196Workspace: fixtures.data196,
    workspace: fixtures.combined,
    ...auditFns(fixtures)
  });
  assert.equal(result.status, "combined-profile-trained-and-audited");
  assert.equal(result.candidateSourceCount, 2);
  assert.equal(result.candidateBaseLanguageCount, 2);
  assert.deepEqual(result.candidateBaseLanguages, ["da", "en"]);
  assert.equal(result.trainedSourceCount, 2);
  assert.equal(result.trainedLanguageCount, 2);
  assert.deepEqual(result.trainedLanguages, ["da", "en"]);
  assert.equal(result.excludedSourceCount, 0);
  assert.equal(result.profileAuditStatus, "profile-audit-passed");
  assert.match(result.profileSha256, /^[a-f0-9]{64}$/u);
  const index = JSON.parse(await readFile(join(fixtures.combined, "index.json"), "utf8"));
  assert.equal(index.corpusId, DATA197_CORPUS_ID);
  assert.equal(index.policyId, DATA197_POLICY_ID);
  assert.equal(index.usage.originalProjectCorpusCredit, false);
  assert.equal(index.usage.runtime, false);
  assert.equal(index.usage.neuralModelWeightUpdate, false);
  assert.equal(index.sourceCount, 2);
  const profile = JSON.parse(await readFile(join(fixtures.combined, DATA197_PROFILE_PATH), "utf8"));
  assert.equal(profile.trainingSources.length, 2);
  assert.deepEqual(profile.languages.map(x => x.languageBase), ["da", "en"]);
  assert.equal(profile.privacy.rawTextStored, false);
  assert.equal(profile.privacy.literalNgramStringsStored, false);
  assert.equal(JSON.stringify(profile).includes("Dette er dansk tekst"), false);
  assert.equal(JSON.stringify(profile).includes("The people gathered"), false);
});

test("DATA-197 preserves quality exclusions instead of forcing mixed sources into training", async t => {
  const fixtures = await fixtureWorkspaces({ includeMixed: true });
  await cleanup(t, fixtures);
  const result = await combineAuthorizedDevelopmentProfiles({
    data185Workspace: fixtures.data185,
    data196Workspace: fixtures.data196,
    workspace: fixtures.combined,
    ...auditFns(fixtures)
  });
  assert.equal(result.candidateSourceCount, 3);
  assert.equal(result.trainedSourceCount, 2);
  assert.equal(result.trainedLanguageCount, 2);
  assert.equal(result.excludedSourceCount, 1);
  assert.equal(result.exclusions[0].sourceId, "es-tomochic-1911-pd-cc0");
  assert.deepEqual(result.exclusions[0].reasonCodes, ["script-fit-not-consistent"]);
});

test("DATA-197 rejects cross-corpus duplicate source IDs and cleans the partial workspace", async t => {
  const fixtures = await fixtureWorkspaces({ duplicate: true });
  await cleanup(t, fixtures);
  await assert.rejects(
    () => combineAuthorizedDevelopmentProfiles({
      data185Workspace: fixtures.data185,
      data196Workspace: fixtures.data196,
      workspace: fixtures.combined,
      ...auditFns(fixtures)
    }),
    /sourceId duplicado/u
  );
});


test("DATA-198 compara un archivo entrante contra el perfil combinado después de reauditarlo", async t => {
  const fixtures = await fixtureWorkspaces();
  await cleanup(t, fixtures);
  await combineAuthorizedDevelopmentProfiles({
    data185Workspace: fixtures.data185,
    data196Workspace: fixtures.data196,
    workspace: fixtures.combined,
    ...auditFns(fixtures)
  });
  const incomingText = ("The village kept a careful record of the river, the seasons and the work. ").repeat(50);
  const inputPath = join(fixtures.combined, "incoming-private-diagnostic.txt");
  await writeFile(inputPath, incomingText, "utf8");

  const result = await compareCombinedAuthorizedDevelopmentFile({
    workspace: fixtures.combined,
    textFile: inputPath
  });

  assert.equal(result.status, "combined-reference-profile-comparison-only");
  assert.equal(result.profileAuditStatus, "combined-profile-audit-passed");
  assert.equal(result.candidateSourceCount, 2);
  assert.equal(result.trainedSourceCount, 2);
  assert.equal(result.trainedLanguageCount, 2);
  assert.deepEqual(result.trainedLanguages, ["da", "en"]);
  assert.equal(result.comparison.languageDetection, false);
  assert.equal(result.comparison.languageAssignment, false);
  assert.equal(result.comparison.regionalVariantInference, false);
  assert.equal(result.comparison.calibratedProbability, false);
  assert.equal(result.comparison.comparedLanguageCount, 2);
  assert.ok(result.comparison.comparisons.every(item => Number.isFinite(item.score)));
  assert.equal(JSON.stringify(result).includes(incomingText.slice(0, 80)), false);
});

test("DATA-198 rechaza un perfil combinado alterado antes de puntuar un documento", async t => {
  const fixtures = await fixtureWorkspaces();
  await cleanup(t, fixtures);
  const trained = await combineAuthorizedDevelopmentProfiles({
    data185Workspace: fixtures.data185,
    data196Workspace: fixtures.data196,
    workspace: fixtures.combined,
    ...auditFns(fixtures)
  });
  const profilePath = join(fixtures.combined, DATA197_PROFILE_PATH);
  await writeFile(profilePath, '{"changed":true}\n', "utf8");
  const inputPath = join(fixtures.combined, "incoming-private-diagnostic.txt");
  await writeFile(inputPath, "A small text for a comparison.", "utf8");
  await assert.rejects(
    compareCombinedAuthorizedDevelopmentFile({
      workspace: fixtures.combined,
      textFile: inputPath
    }),
    /SHA-256|hash|perfil/iu
  );
  assert.match(trained.profileSha256, /^[a-f0-9]{64}$/u);
});
