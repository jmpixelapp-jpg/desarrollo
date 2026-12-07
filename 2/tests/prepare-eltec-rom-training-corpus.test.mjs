import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import {
  decodeXmlEntities,
  extractTeiBodyParagraphs,
  gitBlobSha1,
  prepareEltecRomTrainingCorpus,
  validateEltecRomManifest
} from "../scripts/prepare-eltec-rom-training-corpus.mjs";

const COMMIT = "d88f336cbe1606d804621f8c7a5d5eb7b1e3176d";
const TREE = "2b9689ecc258982f43a954222e5f05f27253c738";
const LICENSE = "https://creativecommons.org/licenses/by/4.0/";
const README = [
  "Romanian Novel Collection (ELTeC-rom).",
  "All texts included in this collection are in the public domain.",
  "The textual markup is provided with a Creative Commons Attribution International 4.0 licence (CC BY)."
].join("\n");

const XML = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<TEI xmlns="http://www.tei-c.org/ns/1.0" xml:id="ROM001" xml:lang="ro">',
  "  <teiHeader><fileDesc>",
  "    <titleStmt><title>Știre de test</title><author>Autor de probă</author></titleStmt>",
  '    <publicationStmt><availability><licence target="' + LICENSE + '"/></availability></publicationStmt>',
  '    <sourceDesc><bibl type="firstEdition"><date>1894</date></bibl></sourceDesc>',
  "  </fileDesc></teiHeader>",
  "  <text><body><div type=\"chapter\">",
  "    <head>Capitolul I</head>",
  "    <p>Un text românesc cu &amp; semne și litere e&#x301; care trebuie normalizate corect.</p>",
  "    <p>Al doilea paragraf conține suficientă proză pentru verificarea extracției și a integrității.</p>",
  "    <p>Paragraful trei are o <hi rend=\"italic\">frase evidențiată</hi> și una <note>nota secreta care nu debe aparecer</note> în interior.</p>",
  "  </div></body></text>",
  "</TEI>"
].join("\n");

function response(body, status = 200) {
  const bytes = Buffer.from(body, "utf8");
  return {
    ok: status >= 200 && status < 300,
    status,
    async arrayBuffer() {
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    }
  };
}

function makeManifest(xml = XML) {
  const xmlBytes = Buffer.from(xml, "utf8");
  const readmeBytes = Buffer.from(README, "utf8");
  return {
    schemaVersion: "1.0.0",
    datasetId: "eltec-rom",
    repository: "COST-ELTeC/ELTeC-rom",
    release: "v0.9.0",
    commitSha: COMMIT,
    treeSha: TREE,
    datasetDoi: "10.5281/zenodo.4662599",
    baseLanguage: "ro",
    languageTag: "ro",
    markupLicense: "CC-BY-4.0",
    markupLicenseUrl: LICENSE,
    attribution: "Romanian Novel Collection (ELTeC-rom), edited by Roxana Patras; v0.9.0.",
    readme: {
      path: "README.md",
      gitBlobSha1: gitBlobSha1(readmeBytes),
      sizeBytes: readmeBytes.length
    },
    files: [{
      path: "level1/ROM001.xml",
      gitBlobSha1: gitBlobSha1(xmlBytes),
      sizeBytes: xmlBytes.length
    }]
  };
}

function createFetch(xml = XML, readme = README) {
  const calls = [];
  const fetchImpl = async url => {
    calls.push(url);
    const commitUrl = "https://api.github.com/repos/COST-ELTeC/ELTeC-rom/git/commits/" + COMMIT;
    const readmeUrl = "https://raw.githubusercontent.com/COST-ELTeC/ELTeC-rom/" + COMMIT + "/README.md";
    const xmlUrl = "https://raw.githubusercontent.com/COST-ELTeC/ELTeC-rom/" + COMMIT + "/level1/ROM001.xml";
    if (url === commitUrl) return response(JSON.stringify({ sha: COMMIT, tree: { sha: TREE } }));
    if (url === readmeUrl) return response(readme);
    if (url === xmlUrl) return response(xml);
    return response("not found", 404);
  };
  return { fetchImpl, calls };
}

test("DATA-241 decodifica entidades XML estándar y numéricas sin aceptar entidades externas", () => {
  assert.equal(decodeXmlEntities("&amp; &lt; &gt; &quot; &apos; &#233; &#xE9;"), "& < > \" ' é é");
  assert.throws(() => decodeXmlEntities("&externalEntity;"), /Entidad XML no permitida/u);
  assert.throws(() => decodeXmlEntities("&unterminated"), /sin terminar/u);
  assert.throws(() => decodeXmlEntities("&#xD800;"), /fuera de rango/u);
});

test("DATA-241 extrae párrafos del body TEI y normaliza Unicode en NFC", () => {
  const extracted = extractTeiBodyParagraphs(XML);
  assert.equal(extracted.language, "ro");
  assert.equal(extracted.paragraphs.length, 3);
  assert.match(extracted.text, /Un text românesc/u);
  assert.match(extracted.text, /é/u);
  assert.match(extracted.text, /frase evidențiată/u);
  assert.doesNotMatch(extracted.text, /nota secreta/u);
  assert.doesNotMatch(extracted.text, /Capitolul I/u);
});

test("DATA-241 bloquea DTD, XML mal formado y cambio de idioma", () => {
  const dtd = '<!DOCTYPE TEI [<!ENTITY x SYSTEM "file:///etc/passwd">]><TEI xml:lang="ro"><text><body><p>&x;</p></body></text></TEI>';
  assert.throws(() => extractTeiBodyParagraphs(dtd), /DTD y entidades externas/u);
  assert.throws(
    () => extractTeiBodyParagraphs('<TEI xml:lang="ro"><text><body><p>texto</body></text></TEI>'),
    /no balanceada/u
  );
  assert.throws(
    () => extractTeiBodyParagraphs(XML.replace('xml:lang="ro"', 'xml:lang="en"')),
    /se esperaba ro/u
  );
  assert.throws(
    () => extractTeiBodyParagraphs(XML.replace("&amp;", "&unknown;")),
    /Entidad XML no permitida/u
  );
});

test("DATA-241 valida el manifiesto pinneado y rechaza rutas o hashes inválidos", () => {
  const manifest = makeManifest();
  assert.equal(validateEltecRomManifest(manifest).fileCount, 1);
  assert.throws(
    () => validateEltecRomManifest({ ...manifest, commitSha: "main" }),
    /pin Git/u
  );
  assert.throws(
    () => validateEltecRomManifest({
      ...manifest,
      files: [{ ...manifest.files[0], path: "../outside.xml" }]
    }),
    /Entrada no válida/u
  );
  assert.equal(validateEltecRomManifest({
    ...manifest,
    files: [{ ...manifest.files[0], gitBlobSha1: "0".repeat(40) }]
  }).fileCount, 1, "El validador estructural comprueba formato; el importador verifica el hash remoto.");
});

test("DATA-241 prepara un candidato externo privado sin alterar el inventario DATA-30 propio", async t => {
  const root = await mkdtemp(join(tmpdir(), "data241-eltec-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifest = makeManifest();
  const { fetchImpl, calls } = createFetch();
  const outputRoot = join(root, "private", "release");
  const report = await prepareEltecRomTrainingCorpus({
    manifest,
    fetchImpl,
    outputRoot,
    minimumDocumentCodePoints: 1
  });

  assert.equal(report.status, "prepared-external-literary-data-candidate");
  assert.equal(report.documentsPrepared, 1);
  assert.equal(report.manifestDocuments, 1);
  assert.equal(report.byBaseLanguage.ro, 1);
  assert.equal(report.byExactLanguageTag.ro, 1);
  assert.equal(report.data30OwnedCorpusEffect, "none-external-source-only");
  assert.equal(report.regionalVariantCoverage, "not-inferred-from-base-language-ro");
  assert.equal(report.independentGoldValidation, false);
  assert.equal(calls.length, 3);

  const jsonl = await readFile(join(outputRoot, "prepared-training.jsonl"), "utf8");
  const record = JSON.parse(jsonl.trim());
  assert.equal(record.languageTag, "ro");
  assert.equal(record.document.title, "Știre de test");
  assert.equal(record.document.creator, "Autor de probă");
  assert.equal(record.document.firstEditionYear, 1894);
  assert.equal(record.rights.collectionMarkupLicense, "CC-BY-4.0");
  assert.equal(record.rights.attributionRequired, true);
  assert.match(record.rights.runtime30TrainingEligibility, /blocked-by-area1/u);
  assert.match(report.runtime30TrainingEligibility, /blocked-by-area1/u);
  assert.match(record.rights.attribution, /ELTeC-rom/u);
  assert.match(record.content.sha256, /^[a-f0-9]{64}$/u);
  assert.match(record.text, /Un text românesc/u);
  const aggregate = await readFile(join(outputRoot, "aggregate-report.json"), "utf8");
  assert.doesNotMatch(aggregate, /Un text românesc/u);
});

test("DATA-241 rechaza un Git blob SHA-1 falsificado con tamaño correcto", async () => {
  const manifest = makeManifest();
  manifest.files[0].gitBlobSha1 = "0".repeat(40);
  const { fetchImpl } = createFetch();
  await assert.rejects(
    () => prepareEltecRomTrainingCorpus({
      manifest,
      fetchImpl,
      minimumDocumentCodePoints: 1
    }),
    /Git blob SHA-1 no coincide/u
  );
});

test("DATA-241 rechaza un archivo cuya identidad Git no coincide", async () => {
  const manifest = makeManifest();
  const { fetchImpl } = createFetch(XML + "\n ");
  await assert.rejects(
    () => prepareEltecRomTrainingCorpus({
      manifest,
      fetchImpl,
      minimumDocumentCodePoints: 1
    }),
    /Tamaño inesperado|Git blob SHA-1/u
  );
});

test("DATA-241 nunca sobrescribe un workspace privado existente", async t => {
  const root = await mkdtemp(join(tmpdir(), "data241-existing-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const outputRoot = join(root, "existing");
  await mkdir(outputRoot, { recursive: true });
  await writeFile(join(outputRoot, "sentinel.txt"), "keep", "utf8");
  const manifest = makeManifest();
  const { fetchImpl } = createFetch();
  await assert.rejects(
    () => prepareEltecRomTrainingCorpus({
      manifest,
      fetchImpl,
      outputRoot,
      minimumDocumentCodePoints: 1
    }),
    /ya existe/u
  );
  assert.equal(await readFile(join(outputRoot, "sentinel.txt"), "utf8"), "keep");
});
