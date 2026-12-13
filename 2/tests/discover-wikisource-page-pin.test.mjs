import test from "node:test";
import assert from "node:assert/strict";
import {
  buildWikisourceBareMetadataUrl,
  discoverWikisourcePagePin,
  normalizeWikisourcePinMetadata
} from "../scripts/discover-wikisource-page-pin.mjs";

const metadata = {
  id: 12345,
  title: "Pan Tadeusz (wyd. 1834)",
  latest: { id: 987654, timestamp: "2026-12-12T12:00:00Z" },
  content_model: "wikitext",
  license: {
    title: "Creative Commons Attribution-ShareAlike 4.0",
    url: "https://creativecommons.org/licenses/by-sa/4.0/"
  }
};

test("builds exact edition REST metadata URLs without reading text", () => {
  assert.equal(buildWikisourceBareMetadataUrl("pl", "Pan Tadeusz (wyd. 1834)"),
    "https://pl.wikisource.org/w/rest.php/v1/page/Pan%20Tadeusz%20(wyd.%201834)/bare");
  assert.throws(() => buildWikisourceBareMetadataUrl("pl.wikipedia", "Page"), /idioma Wikisource/u);
  assert.throws(() => buildWikisourceBareMetadataUrl("pl", " Page "), /título exacto/u);
});

test("normalizes exact page, revision and transcription-license metadata only", () => {
  const result = normalizeWikisourcePinMetadata(metadata, "pl", "Pan Tadeusz (wyd. 1834)");
  assert.equal(result.pageId, 12345);
  assert.equal(result.revisionId, 987654);
  assert.equal(result.transcriptionLicenseUrl, "https://creativecommons.org/licenses/by-sa/4.0/");
  assert.equal(result.metadataOnly, true);
  assert.equal(result.pageHtmlFetched, false);
  assert.equal(result.pageTextRead, false);
  assert.equal(result.trainingAdmitted, false);
  assert.throws(() => normalizeWikisourcePinMetadata({...metadata,title:"Pan Tadeusz"}, "pl", "Pan Tadeusz (wyd. 1834)"), /título canónico/u);
  assert.throws(() => normalizeWikisourcePinMetadata({...metadata,license:{...metadata.license,url:"http://creativecommons.org/licenses/by-sa/4.0/"}}, "pl", "Pan Tadeusz (wyd. 1834)"), /Creative Commons/u);
});

test("live pin discovery reads only the exact edition bare metadata endpoint", async () => {
  const calls = [];
  const result = await discoverWikisourcePagePin({
    language: "pl",
    pageTitle: "Pan Tadeusz (wyd. 1834)",
    fetchImpl: async (url, options) => {
      calls.push({url,options});
      return {
        ok: true, status: 200, url,
        headers: {get(name) {
          if (name === "content-type") return "application/json; charset=utf-8";
          if (name === "content-length") return "300";
          return null;
        }},
        text: async () => JSON.stringify(metadata)
      };
    }
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, buildWikisourceBareMetadataUrl("pl", "Pan Tadeusz (wyd. 1834)"));
  assert.equal(calls[0].options.redirect, "error");
  assert.equal(result.pageTextRead, false);
  assert.equal(result.revisionId, 987654);
});

test("rejects off-origin responses and non-JSON metadata", async () => {
  await assert.rejects(() => discoverWikisourcePagePin({
    language: "pl", pageTitle: "Pan Tadeusz (wyd. 1834)",
    fetchImpl: async url => ({ok:true,status:200,url:"https://en.wikisource.org/redirect",headers:{get:()=> "application/json"},text:async()=>JSON.stringify(metadata)})
  }), /redirigió fuera/u);
  await assert.rejects(() => discoverWikisourcePagePin({
    language: "pl", pageTitle: "Pan Tadeusz (wyd. 1834)",
    fetchImpl: async url => ({ok:true,status:200,url,headers:{get:()=> "text/html"},text:async()=>"<html/>"})
  }), /no devolvió JSON/u);
});
