import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  DATA196_CORPUS_ID, DATA196_POLICY_ID, DATA196_REVIEW_REFERENCE,
  DATA196_SOURCE_ID, parseProjectGutenberg13175
} from "../scripts/acquire-project-gutenberg-danish-development.mjs";
import {
  DATA194_PROFILE_RELATIVE_PATH,
  auditAuthorizedDevelopmentProfile,
  trainAuthorizedDevelopmentProfile
} from "../scripts/train-authorized-development-profile.mjs";

function rawFixture(body = "Dette er dansk tekst med æ, ø og å. ".repeat(800)) {
  return [
    "The Project Gutenberg eBook of Ved Vejen",
    "Title: Ved Vejen",
    "Author: Herman Bang",
    "Release date: August 13, 2004 [eBook #13175]",
    "                Most recently updated: October 28, 2024",
    "Language: Danish",
    "Credits: Produced by Steen and Heidi Christensen and Distributed Proofreaders Europe",
    "",
    "*** START OF THE PROJECT GUTENBERG EBOOK VED VEJEN ***",
    "",
    "HERMAN BANG",
    "VED VEJEN",
    "Kjøbenhavn",
    "1886",
    "",
    "I",
    body,
    "*** END OF THE PROJECT GUTENBERG EBOOK VED VEJEN ***",
    "",
    "START: FULL LICENSE",
    "Project Gutenberg License"
  ].join("\n");
}
function summary() {
  return {
    sourceId: DATA196_SOURCE_ID, baseLanguage: "da", languageTag: "da", sourceLocale: "da",
    complete: true, omissionCount: 0, languageFit: "consistent",
    scriptFit: "consistent", directionFit: "consistent"
  };
}
function manifest() {
  return {
    schemaVersion: "1.0.0",
    corpusId: DATA196_CORPUS_ID,
    purpose: "internal-component-development",
    policyId: DATA196_POLICY_ID,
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
        reviewerReference: DATA196_REVIEW_REFERENCE,
        legalBasis: "Lei 9.610/1998 art. 41; term ended 31 December 1982."
      },
      license: {
        datasetRendition: "PROJECT-GUTENBERG-EBOOK-13175",
        ebookId: 13175,
        licenseUrl: "https://www.gutenberg.org/policy/license",
        landingPage: "https://www.gutenberg.org/ebooks/13175",
        attributionRetainedInMetadata: true
      },
      retrieval: { relativePath: "prepared-da.txt" }
    }
  };
}

test("parser DATA-196 valida identidad del eBook y extrae el cuerpo", () => {
  const parsed = parseProjectGutenberg13175(rawFixture());
  assert.ok(parsed.codePoints > 20_000);
  assert.match(parsed.text, /HERMAN BANG/u);
  assert.match(parsed.text, /Kjøbenhavn/u);
  assert.match(parsed.text, /dansk tekst med æ, ø og å/u);
  assert.doesNotMatch(parsed.text, /Project Gutenberg License/u);
});

test("parser DATA-196 rechaza título, autor, idioma, ID o licencia alterados", () => {
  const cases = [
    ["Title: Ved Vejen", "Title: Other book"],
    ["Author: Herman Bang", "Author: Other author"],
    ["Language: Danish", "Language: English"],
    ["eBook #13175", "eBook #13176"],
    ["START: FULL LICENSE", "LICENSE OMITTED"]
  ];
  for (const [before, after] of cases) {
    assert.throws(() => parseProjectGutenberg13175(rawFixture().replace(before, after)));
  }
});

test("DATA-196 entrena y vuelve a auditar el perfil con el permiso específico del eBook 13175", async t => {
  const workspace = await mkdtemp(join(tmpdir(), "data196-pg-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  const sourceRoot = join(workspace, DATA196_SOURCE_ID);
  await mkdir(sourceRoot);
  const bytes = Buffer.from("Dette er dansk tekst med æ, ø og å. ".repeat(800), "utf8");
  const { createHash } = await import("node:crypto");
  const mf = manifest();
  mf.resource.retrieval.byteLength = bytes.length;
  mf.resource.retrieval.sha256 = createHash("sha256").update(bytes).digest("hex");
  await writeFile(join(sourceRoot, "prepared-da.txt"), bytes);
  await writeFile(join(sourceRoot, "manifest.json"), JSON.stringify(mf));
  const trained = await trainAuthorizedDevelopmentProfile({ workspace, summaries: [summary()] });
  assert.equal(trained.status, "trained-private-profile");
  assert.equal(trained.trainedSourceCount, 1);
  assert.equal(trained.trainedLanguageCount, 1);
  const profile = JSON.parse(await readFile(resolve(workspace, DATA194_PROFILE_RELATIVE_PATH), "utf8"));
  assert.equal(profile.trainingSources[0].sourceCorpusId, DATA196_CORPUS_ID);
  assert.equal(profile.trainingSources[0].sourcePolicyId, DATA196_POLICY_ID);
  assert.equal(profile.trainingSources[0].transcriptionLicense, "PROJECT-GUTENBERG-LICENSE-EBOOK-13175");
  assert.equal(profile.privacy.rawTextStored, false);
  assert.equal(profile.privacy.literalNgramStringsStored, false);
  const verified = await auditAuthorizedDevelopmentProfile({
    workspace, summaries: [summary()], expectedSha256: trained.profileSha256
  });
  assert.equal(verified.status, "profile-audit-passed");
});

test("DATA-196 deniega el entrenamiento si el identificador del eBook cambia", async t => {
  const workspace = await mkdtemp(join(tmpdir(), "data196-pg-deny-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  const sourceRoot = join(workspace, DATA196_SOURCE_ID);
  await mkdir(sourceRoot);
  const bytes = Buffer.from("Dette er dansk tekst med æ, ø og å. ".repeat(800), "utf8");
  const { createHash } = await import("node:crypto");
  const mf = manifest();
  mf.resource.retrieval.byteLength = bytes.length;
  mf.resource.retrieval.sha256 = createHash("sha256").update(bytes).digest("hex");
  mf.resource.license.ebookId = 13176;
  await writeFile(join(sourceRoot, "prepared-da.txt"), bytes);
  await writeFile(join(sourceRoot, "manifest.json"), JSON.stringify(mf));
  await assert.rejects(
    () => trainAuthorizedDevelopmentProfile({ workspace, summaries: [summary()] }),
    /DATA-196|autorización|derechos|revisión/iu
  );
});
