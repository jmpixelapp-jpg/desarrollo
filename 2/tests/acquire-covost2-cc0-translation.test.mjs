import test from "node:test";
import assert from "node:assert/strict";
import {COVOST_PIN,DIRECTIONS,LOCALES,makeTranslationRow,normalizeCoVoSTSplit,parseEscapedTsvLine} from "../scripts/acquire-covost2-cc0-translation.mjs";

test("pins CoVoST 2 upstream and restricts acquisition to the four missing target languages plus English",()=>{
 assert.match(COVOST_PIN,/^[a-f0-9]{40}$/u);
 assert.deepEqual(LOCALES,["en","fa","id","ta","tr"]);
 assert.deepEqual(DIRECTIONS,[["fa","en"],["id","en"],["ta","en"],["tr","en"],["en","fa"],["en","id"],["en","ta"],["en","tr"]]);
});

test("parses TSV escapes without interpreting quotes as CSV quoting",()=>{
 assert.deepEqual(parseEscapedTsvLine("path\\tname\\ttext"),["path\tname\ttext"]);
 assert.deepEqual(parseEscapedTsvLine("clip\\\\name\tuna frase"),["clip\\name","una frase"]);
 assert.deepEqual(parseEscapedTsvLine("a\tb\tc"),["a","b","c"]);
});

test("normalizes CoVoST train_covost into train and rejects unknown split labels",()=>{
 assert.equal(normalizeCoVoSTSplit("train"),"train");
 assert.equal(normalizeCoVoSTSplit("train_covost"),"train");
 assert.equal(normalizeCoVoSTSplit("dev"),"dev");
 assert.equal(normalizeCoVoSTSplit("test"),"test");
 assert.equal(normalizeCoVoSTSplit("invalidated"),null);
});

test("emits source-annotated CC0 parallel translation rows with archive provenance and no speaker metadata",()=>{
 const row=makeTranslationRow({
  sourceTag:"fa",targetTag:"en",sourceText:"سلام دنیا",targetText:"Hello world",
  split:"train",documentId:"fa-en:clip_001.mp3",
  sourceArchiveSha:"a".repeat(64),translationArchiveSha:"b".repeat(64)
 });
 assert.equal(row.task,"translation");
 assert.equal(row.sourceLanguageTag,"fa");
 assert.equal(row.targetLanguageTag,"en");
 assert.equal(row.provenance.rightsBasis,"CC0-1.0");
 assert.equal(row.provenance.sourceArchiveSha256,"a".repeat(64));
 assert.equal(row.provenance.translationArchiveSha256,"b".repeat(64));
 assert.equal(row.supervision.kind,"parallel-translation");
 assert.equal(row.supervision.reviewStatus,"source-annotated");
 assert.equal("client_id" in row,false);
 assert.equal("audio" in row,false);
 assert.equal("speaker" in row,false);
});

test("rejects invalid language pair, empty text and invalid split",()=>{
 assert.throws(()=>makeTranslationRow({sourceTag:"en",targetTag:"en",sourceText:"a",targetText:"b",split:"train",documentId:"x"}),/Invalid CoVoST translation row input/);
 assert.throws(()=>makeTranslationRow({sourceTag:"fa",targetTag:"en",sourceText:" ",targetText:"b",split:"train",documentId:"x"}),/Invalid CoVoST translation row input/);
 assert.throws(()=>makeTranslationRow({sourceTag:"fa",targetTag:"en",sourceText:"a",targetText:"b",split:"holdout",documentId:"x"}),/Invalid CoVoST translation row input/);
});
