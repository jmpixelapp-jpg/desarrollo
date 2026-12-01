import test from "node:test";
import assert from "node:assert/strict";
import { scanArea1Packages } from "../scripts/ingest-own-language-data.mjs";
import { fileURLToPath } from "node:url";

const area1Root=fileURLToPath(new URL("../../1",import.meta.url));

test("ingiere los 30 lexicon JSONL reales como borradores pendientes, sin exponer palabras",async()=>{
  const result=await scanArea1Packages({area1Root,projectId:"live-area1-lexicon-audit"});
  assert.equal(result.area1ManifestCount,30);
  assert.equal(result.expectedLanguageCount,30);
  assert.equal(result.expectedVariantCount,97);
  assert.equal(result.lexiconResourceCount,30);
  assert.equal(result.lexiconEntryCount,480);
  assert.equal(result.pendingLexiconResourceCount,30);
  assert.equal(result.approvedLexiconResourceCount,0);
  assert.equal(result.corpusResourceCount,0);
  assert.equal(result.documentCount,0);
  assert.equal(result.gateEffect,"none");
  assert.equal(result.status,"partial");
  assert.equal(result.variants.length,97);
  assert.equal(result.variants.filter(row=>row.lexiconEntryCount===16).length,30);
  assert.equal(result.variants.filter(row=>row.lexiconEntryCount===0).length,67);
  assert.ok(result.languages.every(row=>row.lexiconEntryCount===16));
  assert.ok(result.resources.filter(row=>row.family==="lexicon").every(row=>
    row.status==="pending-review"&&row.entryCount===16&&row.resourceReviewStatus==="pending"
  ));
  const output=JSON.stringify(result);
  assert.equal(output.includes("hogar"),false);
  assert.equal(output.includes("agua"),false);
  assert.equal(output.includes("Espacio asociado"),false);
});
