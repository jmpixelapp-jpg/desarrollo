import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const rows=fs.readFileSync(new URL('../data/own-language-packs/drafts/own-original-motion-toward-away-60-v0.1.0.jsonl',import.meta.url),'utf8').trim().split(/\r?\n/).map(JSON.parse);
test('60 samples cover 30 base languages',()=>{assert.equal(rows.length,60);assert.equal(new Set(rows.map(x=>x.languageCode)).size,30)});
test('toward and away roles are balanced',()=>{assert.equal(rows.filter(x=>x.semanticRole==='motion-toward-goal').length,30);assert.equal(rows.filter(x=>x.semanticRole==='motion-away-from-landmark').length,30)});
test('identifiers and sentences are unique',()=>{assert.equal(new Set(rows.map(x=>x.entryId)).size,60);assert.equal(new Set(rows.map(x=>x.sentence)).size,60)});
test('each language has a paired scenario',()=>{for(const c of new Set(rows.map(x=>x.languageCode))){const p=rows.filter(x=>x.languageCode===c);assert.equal(p.length,2);assert.equal(new Set(p.map(x=>x.sharedScenarioId)).size,1)}});
test('UTF-16 spans match complete sentences',()=>{for(const x of rows){assert.equal(x.sentenceSpan.startUtf16,0);assert.equal(x.sentenceSpan.endUtf16,x.sentence.length);assert.equal(x.sentenceSpan.text,x.sentence)}});
test('AI draft provenance and non-integration are explicit',()=>{for(const x of rows){assert.equal(x.packageIntegration,false);assert.equal(x.review.goldStatus,'not-gold');assert.equal(x.review.empiricalCorpusStatus,'not-empirical-corpus');assert.equal(x.authorship.externalTextCopied,false);assert.equal(x.authorship.translatedFrom,null)}});
