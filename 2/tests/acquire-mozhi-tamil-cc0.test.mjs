import test from "node:test";
import assert from "node:assert/strict";
import {buildTamilRows,splitFor,REVISION,DATASET} from "../scripts/acquire-mozhi-tamil-cc0.mjs";

const text="தமிழ் மொழி உலகின் தொன்மையான செம்மொழிகளில் ஒன்றாகும். இது இலக்கியம், கல்வி, அறிவியல் மற்றும் சமூக வாழ்வில் நீண்ட வரலாற்றைக் கொண்டுள்ளது.\n\nதமிழ் இலக்கியங்கள் பல காலகட்டங்களில் உருவாக்கப்பட்டு தலைமுறைகளுக்கு பரவியுள்ளன. மொழியின் சொற்களும் இலக்கண அமைப்புகளும் அதன் பண்பாட்டு வரலாற்றை வெளிப்படுத்துகின்றன.\n\nஇன்றைய காலத்திலும் தமிழ் பல நாடுகளில் பேசப்பட்டு எழுதப்படுகிறது. கல்வி, ஊடகம், இணையம் மற்றும் தொழில்நுட்பத்தில் தமிழ் பயன்பாடு தொடர்ந்து வளர்கிறது.";
const row={id:"a".repeat(64),text,source:"hf:ai4bharat/IndicCorpV2",license:"CC-0",url:"https://example.org/tamil-article",word_count:50};

test("pins Mozhi Tamil corpus revision and filters to IndicCorpV2 source",()=>{
 assert.equal(DATASET,"mozhi-ai/tamil-corpus");
 assert.equal(REVISION,"a800e57");
 assert.equal(buildTamilRows({...row,source:"wikipedia"},"2026-05-01.parquet","b".repeat(64)),null);
});

test("rejects every non-CC0 row even though the aggregate dataset is CC-BY-SA",()=>{
 for(const license of ["CC-BY-SA-4.0","public-domain","ODC-BY",""])assert.equal(buildTamilRows({...row,license},"2026-05-01.parquet","b".repeat(64)),null);
});

test("creates Tamil continuation rows only from source-verified CC0 records",()=>{
 const result=buildTamilRows(row,"2026-05-01.parquet","b".repeat(64));
 assert.ok(result);
 assert.ok(["train","dev","test"].includes(result.split));
 assert.equal(result.split,splitFor(row.id));
 assert.ok(result.rows.length>=2);
 for(const item of result.rows){
  assert.equal(item.task,"generation");
  assert.equal(item.sourceLanguageTag,"ta");
  assert.equal(item.targetLanguageTag,"ta");
  assert.equal(item.provenance.rightsBasis,"CC0-1.0");
  assert.equal(item.provenance.collectionLicense,"CC-BY-SA-4.0 dataset; only individual rows marked CC-0 from IndicCorpV2 are admitted");
  assert.equal(item.provenance.sourceId,"mozhi-ai-tamil-corpus-CC0-IndicCorpV2-only");
  assert.equal(item.provenance.sha256.length,64);
  assert.equal(item.provenance.shardSha256,"b".repeat(64));
  assert.equal(item.supervision.reviewStatus,"machine-derived");
 }
});

test("rejects text that is too short or has insufficient Tamil-script content",()=>{
 assert.equal(buildTamilRows({...row,text:"This is English text only and not Tamil at all. ".repeat(5)},"x","b".repeat(64)),null);
 assert.equal(buildTamilRows({...row,text:"தமிழ்."},"x","b".repeat(64)),null);
});

test("accepts Parquet rows without an id column using a deterministic content hash",()=>{
 const {id,...rowWithoutId}=row;
 const first=buildTamilRows(rowWithoutId,"2026-05-01.parquet","b".repeat(64));
 const second=buildTamilRows(rowWithoutId,"2026-05-01.parquet","b".repeat(64));
 assert.ok(first);
 assert.equal(first.rows[0].provenance.documentId,second.rows[0].provenance.documentId);
 assert.equal(first.rows[0].provenance.sha256,second.rows[0].provenance.sha256);
 assert.equal(first.rows[0].provenance.documentId,first.rows[0].provenance.sha256);
});
