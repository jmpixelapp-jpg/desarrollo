import test from "node:test";
import assert from "node:assert/strict";
import { discoverUnpcTeiArchives, parseUnpcTeiArchiveLinks } from "../scripts/discover-unpc-parallel-corpus.mjs";

const page = (rows) => rows.map(([lang,chunk]) =>
  '<a href="/dgacm/sites/www.un.org.dgacm/files/files/UNCORPUS/UNv1.0-TEI.'+lang+'.tar.gz.'+chunk+'">part</a>'
).join("");

test("UNPC discovery accepts only exact official TEI chunks and requires complete contiguous language sets", () => {
  const html = page([
    ["ar","00"],["ar","01"],["en","00"],["en","01"],["es","00"],["es","01"],
    ["fr","00"],["fr","01"],["ru","00"],["ru","01"],["zh","00"]
  ]) + '<a href="https://evil.example/UNv1.0-TEI.en.tar.gz.02">bad host</a>' +
    '<a href="/UNv1.0.testsets.tar.gz">evaluation only</a>' +
    '<a href="http://www.un.org/UNv1.0-TEI.en.tar.gz.02">insecure</a>';
  const report = parseUnpcTeiArchiveLinks(html);
  assert.deepEqual(report.presentLanguages, ["ar","en","es","fr","ru","zh"]);
  assert.deepEqual(report.missingLanguages, []);
  assert.equal(report.archiveCount, 6);
  assert.equal(report.chunkCount, 11);
  assert.equal(report.metadataOnly, true);
  assert.equal(report.downloadPerformed, false);
  assert.equal(report.trainingAdmitted, false);
  assert.ok(report.archives.every(item => item.chunks[0].chunk === 0));
});

test("UNPC discovery rejects gaps and duplicate chunk identities", () => {
  const gap = parseUnpcTeiArchiveLinks(page([
    ["ar","00"],["ar","02"],["en","00"],["es","00"],["fr","00"],["ru","00"],["zh","00"]
  ]));
  assert.deepEqual(gap.invalidChunkSequences, ["ar"]);
  assert.throws(() => parseUnpcTeiArchiveLinks(page([["en","00"],["en","00"]])),
    /chunk duplicado/u);
});

test("UNPC discovery rejects untrusted source pages and non-HTTPS archive links", () => {
  assert.throws(() => parseUnpcTeiArchiveLinks("<a></a>", "http://www.un.org/download"),
    /HTTPS en un host oficial/u);
  const report = parseUnpcTeiArchiveLinks(
    '<a href="http://www.un.org/UNv1.0-TEI.en.tar.gz.00">bad</a>'
  );
  assert.deepEqual(report.presentLanguages, []);
  assert.equal(report.missingLanguages.length, 6);
});

test("UNPC live discovery fetches only the official page and records no acquisition", async () => {
  const calls = [];
  const html = page([["ar","00"],["en","00"],["es","00"],["fr","00"],["ru","00"],["zh","00"]]);
  const report = await discoverUnpcTeiArchives({
    fetchImpl: async (url, options) => {
      calls.push({url,options});
      return {ok:true,status:200,url, text:async()=>html, headers:{get:()=>null}};
    }
  });
  assert.deepEqual(calls.map(item=>item.url), ["https://www.un.org/dgacm/en/content/uncorpus/Download"]);
  assert.equal(report.status, "official-download-links-discovered-metadata-only");
  assert.equal(report.downloadPerformed, false);
  assert.equal(report.textOrXmlRead, false);
  assert.equal(report.chunkCount, 6);
});


test("UNPC live discovery refuses redirects to hosts outside the UN domain", async () => {
  await assert.rejects(() => discoverUnpcTeiArchives({
    fetchImpl: async () => ({
      ok: false, status: 302, url: "https://www.un.org/dgacm/en/content/uncorpus/Download",
      headers: { get: () => "https://evil.example/archives" }
    })
  }), /redirect fuera de los hosts oficiales/u);
});
