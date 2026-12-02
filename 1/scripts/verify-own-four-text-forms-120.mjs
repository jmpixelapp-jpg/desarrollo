import fs from 'node:fs';
import assert from 'node:assert/strict';
const rows=fs.readFileSync(new URL('../data/own-language-packs/drafts/own-original-four-text-forms-120-v0.1.0.jsonl',import.meta.url),'utf8').trim().split(/\r?\n/).map(JSON.parse);
const codes=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"]; const kinds=["descriptive-observation","procedural-instruction","micro-narrative-event","direct-speech-dialogue"];
assert.equal(rows.length,120); assert.equal(new Set(rows.map(x=>x.languageCode)).size,30); assert.deepEqual([...new Set(rows.map(x=>x.languageCode))].sort(),[...codes].sort());
assert.equal(new Set(rows.map(x=>x.entryId)).size,120); assert.equal(new Set(rows.map(x=>x.sentence)).size,120);
for(const k of kinds) assert.equal(rows.filter(x=>x.sampleKind===k).length,30);
for(const x of rows){assert.equal(x.sentenceSpan.startUtf16,0);assert.equal(x.sentenceSpan.endUtf16,x.sentence.length);assert.equal(x.sentence.slice(x.sentenceSpan.startUtf16,x.sentenceSpan.endUtf16),x.sentenceSpan.text);assert.equal(x.packageIntegration,false);assert.equal(x.annotationStatus,'candidate');assert.equal(x.review.goldStatus,'not-gold');assert.equal(x.review.empiricalCorpusStatus,'not-empirical-corpus');assert.equal(x.authorship.externalTextCopied,false);assert.equal(x.authorship.translatedFrom,null);}
console.log('DATA-94 OK: 120 rows; 30 languages; four balanced text forms; unique IDs/sentences; UTF-16 spans and draft metadata valid.');
