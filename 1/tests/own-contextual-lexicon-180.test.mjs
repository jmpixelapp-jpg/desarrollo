import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateOwnContextualLexicon180, verifyOwnContextualLexicon180 } from "../scripts/verify-own-contextual-lexicon-180.mjs";

const DATA_PATH=resolve(dirname(fileURLToPath(import.meta.url)),"../data/own-language-packs/drafts/own-contextual-lexicon-6x30-v0.1.0.jsonl");

test("180 entradas de léxico contextual cubren seis conceptos en cada uno de los 30 idiomas",async()=>{
 const result=await verifyOwnContextualLexicon180();
 assert.equal(result.languageCount,30);
 assert.equal(result.entryCount,180);
 assert.equal(result.entriesPerLanguage,6);
 assert.equal(result.duplicateIdsAgainstPrior,0);
 assert.equal(result.duplicateConceptsAgainstPrior,0);
 assert.equal(result.duplicateLemmasAgainstPrior,0);
 assert.equal(result.packageIntegration,false);
 assert.equal(result.nativeSpeakerReviewPending,true);
 assert.equal(result.empiricalCorpusCount,0);
 assert.match(result.sha256,/^[a-f0-9]{64}$/u);
});

test("cada concepto nuevo incluye definición y ejemplo dentro de su idioma",async()=>{
 const rows=validateOwnContextualLexicon180(await readFile(DATA_PATH,"utf8"));
 assert.equal(rows.length,180);
 assert.ok(rows.every(row=>row.contextDefinition.length>=18&&row.exampleText.length>=16));
 assert.ok(rows.every(row=>row.authorship.writtenDirectlyInTargetLanguage===true));
});

test("el validador rechaza un lote incompleto",async()=>{
 const source=(await readFile(DATA_PATH,"utf8")).trimEnd().split("\n").slice(0,-1).join("\n")+"\n";
 assert.throws(()=>validateOwnContextualLexicon180(source),/expected 180/u);
});

test("el validador rechaza un concepto ajeno al lote",async()=>{
 const rows=(await readFile(DATA_PATH,"utf8")).trimEnd().split("\n").map(line=>JSON.parse(line));
 rows[0].conceptId="WATER";
 const source=rows.map(row=>JSON.stringify(row)).join("\n")+"\n";
 assert.throws(()=>validateOwnContextualLexicon180(source),/unknown concept/u);
});
