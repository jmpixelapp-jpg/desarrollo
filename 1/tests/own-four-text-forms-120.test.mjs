import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const rows=fs.readFileSync(new URL('../data/own-language-packs/drafts/own-original-four-text-forms-120-v0.1.0.jsonl',import.meta.url),'utf8').trim().split(/\r?\n/).map(JSON.parse);
test('120 records cover all 30 languages',()=>{assert.equal(rows.length,120);assert.equal(new Set(rows.map(x=>x.languageCode)).size,30)});
test('four forms have 30 samples each',()=>{for(const k of ['descriptive-observation','procedural-instruction','micro-narrative-event','direct-speech-dialogue'])assert.equal(rows.filter(x=>x.sampleKind===k).length,30)});
test('IDs and sentences are unique',()=>{assert.equal(new Set(rows.map(x=>x.entryId)).size,120);assert.equal(new Set(rows.map(x=>x.sentence)).size,120)});
test('UTF-16 spans cover exact text',()=>{for(const x of rows){assert.equal(x.sentenceSpan.startUtf16,0);assert.equal(x.sentenceSpan.endUtf16,x.sentence.length);assert.equal(x.sentence.slice(x.sentenceSpan.startUtf16,x.sentenceSpan.endUtf16),x.sentenceSpan.text)}});
test('draft metadata prevents premature integration',()=>{for(const x of rows){assert.equal(x.packageIntegration,false);assert.equal(x.review.goldStatus,'not-gold');assert.equal(x.review.empiricalCorpusStatus,'not-empirical-corpus');assert.equal(x.authorship.externalTextCopied,false)}});
