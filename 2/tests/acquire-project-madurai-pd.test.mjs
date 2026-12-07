import test from "node:test";
import assert from "node:assert/strict";
import { extractTamilBlocks, buildTamilContinuationRows } from "../scripts/acquire-project-madurai-pd.mjs";

const source={id:"pmuni0001",title:"Tirukkural",author:"Tiruvalluvar",split:"train",url:"https://projectmadurai.org/pm_etexts/utf8/pmuni0001.html",marker:"tiruvaLLuvar"};
const html=`<!doctype html><html><head><meta charset="utf-8"><title>Project Madurai</title></head><body>
<h1>tirukuRaL of tiruvaLLuvar</h1>
<p>© Project Madurai 1998-2000</p>
<p>You are welcome to freely distribute this file, provided this header page is kept intact.</p>
<p>அகர முதல எழுத்தெல்லாம் ஆதி பகவன் முதற்றே உலகு.</p>
<p>கற்றதனால் ஆய பயனென்கொல் வாலறிவன் நற்றாள் தொழாஅர் எனின்.</p>
<p>மலர்மிசை ஏகினான் மாணடி சேர்ந்தார் நிலமிசை நீடுவாழ் வார்.</p>
<p>வேண்டுதல் வேண்டாமை இலானடி சேர்ந்தார்க்கு யாண்டும் இடும்பை இல.</p>
<p>இருள்சேர் இருவினையும் சேரா இறைவன் பொருள்சேர் புகழ்புரிந்தார் மாட்டு.</p>
<p>பொறிவாயில் ஐந்தவித்தான் பொய்தீர் ஒழுக்க நெறிநின்றார் நீடுவாழ் வார்.</p>
<p>தனக்குவமை இல்லாதான் தாள்சேர்ந்தார்க் கல்லால் மனக்கவலை மாற்றல் அரிது.</p>
<p>அறவாழி அந்தணன் தாள்சேர்ந்தார்க் கல்லால் பிறவாழி நீந்தல் அரிது.</p>
</body></html>`;

test("extracts Unicode Tamil blocks and excludes English credits",()=>{
  const blocks=extractTamilBlocks(html);
  assert.ok(blocks.length>=2);
  assert.ok(blocks.every(x=>/[\u0B80-\u0BFF]/u.test(x)));
  assert.ok(!blocks.join(" ").includes("Project Madurai"));
});

test("creates PD continuation rows with header-preservation provenance",()=>{
  const rows=buildTamilContinuationRows({html,source});
  assert.ok(rows.length>=1);
  assert.ok(rows.every(row=>row.task==="generation"));
  assert.ok(rows.every(row=>row.sourceLanguageTag==="ta"&&row.targetLanguageTag==="ta"));
  assert.ok(rows.every(row=>row.provenance.rightsBasis==="permission-to-redistribute-candidate"));
  assert.ok(rows.every(row=>row.provenance.documentId==="pmuni0001"));
  assert.ok(rows.every(row=>row.provenance.split==="train"));
  assert.ok(rows.every(row=>row.provenance.sha256.length===64));
  assert.ok(rows.every(row=>row.supervision.reviewStatus==="machine-derived"));
});

test("accepts legacy header encoding without a Unicode copyright glyph when redistribution terms and author are present",()=>{
  const legacyHeader=html.replace("© Project Madurai 1998-2000","C: Project Madurai 1998-2000");
  assert.ok(buildTamilContinuationRows({html:legacyHeader,source}).length>=1);
});

test("rejects pages without free-distribution header or expected author marker",()=>{
  assert.deepEqual(buildTamilContinuationRows({html:html.replace("header page is kept intact","header removed"),source}),[]);
  assert.deepEqual(buildTamilContinuationRows({html:html.replace("tiruvaLLuvar","unknown author"),source}),[]);
});
