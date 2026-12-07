import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {buildRows,splitFor,MOT_SOURCES,MOT_SPLITS,validateTarListing,parseAndHashDocumentBytes} from "../scripts/acquire-mot-pd-multilingual.mjs";

const source=MOT_SOURCES.find(x=>x.tag==="el");
const doc={
 content_type:"article",site_language:"ell",
 url:"https://www.voanews.com/a/example/123.html",
 paragraphs:[
  "Αυτή είναι μια αρκετά μεγάλη πρώτη παράγραφος ειδήσεων που περιέχει πραγματικό ελληνικό κείμενο για τη δοκιμή της συνέχειας.",
  "Η δεύτερη παράγραφος συνεχίζει το άρθρο και παρέχει πρόσθετες πληροφορίες για το γεγονός και το ιστορικό του.",
  "Η τρίτη παράγραφος περιλαμβάνει περισσότερες λεπτομέρειες και ολοκληρώνει το μικρό δείγμα κειμένου που χρησιμοποιείται στη δοκιμή."
 ]
};

test("MOT registry covers the eight missing base languages and uses pinned release assets",()=>{
 assert.deepEqual(MOT_SOURCES.map(x=>x.tag),["el","fa","id","ko","th","tr","ur","vi"]);
 assert.equal(new Set(MOT_SOURCES.map(x=>x.asset)).size,8);
 assert.deepEqual(MOT_SPLITS,["train","dev","test"]);
});

test("MOT document is mapped to a single deterministic held-out split",()=>{
 const a=splitFor("el:article-123"),b=splitFor("el:article-123");
 assert.equal(a,b);
 assert.ok(MOT_SPLITS.includes(a));
});

test("creates Greek article-continuation examples with public-domain and CC BY 4.0 provenance",()=>{
 const result=buildRows(doc,source,"article-123","a".repeat(64));
 assert.ok(result);
 assert.equal(result.rows.length,2);
 assert.equal(result.split,splitFor("el:article-123"));
 for(const row of result.rows){
  assert.equal(row.task,"generation");
  assert.equal(row.sourceLanguageTag,"el");
  assert.equal(row.targetLanguageTag,"el");
  assert.equal(row.provenance.rightsBasis,"public-domain");
  assert.equal(row.provenance.collectionLicense,"CC BY 4.0");
  assert.equal(row.provenance.sha256,"a".repeat(64));
  assert.equal(row.provenance.sourceUrl,doc.url);
  assert.equal(row.supervision.reviewStatus,"machine-derived");
 }
});

test("raw document SHA-256 is computed over exact source bytes, not reserialized JSON",()=>{
 const raw=Buffer.from('{\n  "content_type": "article",\n  "site_language": "ell"\n}\n',"utf8");
 const parsed=parseAndHashDocumentBytes(raw);
 assert.deepEqual(parsed.document,{content_type:"article",site_language:"ell"});
 assert.equal(parsed.sha256,createHash("sha256").update(raw).digest("hex"));
 assert.notEqual(parsed.sha256,createHash("sha256").update(JSON.stringify(parsed.document)).digest("hex"));
});

test("rejects malformed UTF-8 and invalid JSON at the raw document boundary",()=>{
 assert.throws(()=>parseAndHashDocumentBytes(Buffer.from([0x7b,0x22,0x78,0x22,0x3a,0xff,0x7d])),/invalid UTF-8/u);
 assert.throws(()=>parseAndHashDocumentBytes(Buffer.from("{not-json","utf8")),/JSON/u);
});

test("rejects non-article, wrong-language, and short documents",()=>{
 assert.ok(!buildRows({...doc,content_type:"photo"},source,"x","a".repeat(64))?.length);
 assert.ok(!buildRows({...doc,site_language:"eng"},source,"x","a".repeat(64))?.length);
 assert.ok(!buildRows({...doc,paragraphs:["short","also short"]},source,"x","a".repeat(64))?.length);
});

test("archive preflight permits only regular files and directories",()=>{
 assert.equal(validateTarListing(["-rw-r--r-- user/group 12 2026-12-07 00:00 article.json","drwxr-xr-x user/group 0 2026-12-07 00:00 folder/"],2),true);
});
test("archive preflight rejects symbolic links, hard links and special files before extraction",()=>{
 for(const line of [
  "lrwxrwxrwx user/group 0 2026-12-07 00:00 escape -> ../../outside",
  "hrw-r--r-- user/group 0 2026-12-07 00:00 alias link to ../../outside",
  "crw-r--r-- user/group 0 2026-12-07 00:00 device"
 ]) assert.throws(()=>validateTarListing([line],1),/links\/special files are forbidden/);
 assert.throws(()=>validateTarListing(["-rw-r--r-- file"],2),/listing count mismatch/);
});
