import test from "node:test";
import assert from "node:assert/strict";
import { scanMultilingualModalityCandidates } from "../dist/multilingual-modality-candidates.js";
const fixtureOrigin="synthetic_test";
const samples=[
["en","You must wait.","obligation"],["zh","你必须等待。","obligation"],["es","Debes esperar.","obligation"],["fr","Il doit attendre.","obligation"],["de","Er muss warten.","obligation"],
["ru","Он должен ждать.","obligation"],["ja","待たなければならない。","obligation"],["pt","Você deve esperar.","obligation"],["it","Deve aspettare.","obligation"],["ar","يجب أن ينتظر.","obligation"],
["ko","기다려야 한다.","obligation"],["nl","Hij moet wachten.","obligation"],["hi","तुम्हें जाना चाहिए।","obligation"],["bn","তোমার অপেক্ষা করা উচিত।","obligation"],["ur","آپ کو انتظار کرنا چاہیے۔","obligation"],
["tr","Beklemek gerekir.","obligation"],["pl","On musi czekać.","obligation"],["sv","Han måste vänta.","obligation"],["fa","او باید صبر کند.","obligation"],["id","Dia harus menunggu.","obligation"],
["vi","Bạn phải đợi.","obligation"],["el","Πρέπει να περιμένει.","obligation"],["he","הוא חייב לחכות.","obligation"],["uk","Він повинен чекати.","obligation"],
["ro","El trebuie să aștepte.","obligation"],["cs","Musí čekat.","obligation"],["th","เขาต้องรอ","obligation"],["da","Han skal vente.","obligation"],
["no","Han må vente.","obligation"],["ta","நீங்கள் காத்திருக்க வேண்டும்.","obligation"]
];
test("fixture provenance is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));
for(const [language,text,kind] of samples)test("detects a supplied modality cue for "+language,()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language,text,sourceFormat:"txt"});assert.ok(r.candidates.some(x=>x.kind===kind));});
test("returns exact cue and sentence context",()=>{const text="Earlier. You must wait! Later.";const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:2,language:"en",text,sourceFormat:"txt"});const c=r.candidates.find(x=>x.lexeme==="must");assert.ok(c);assert.equal(text.slice(c.evidence.start,c.evidence.end),"must");assert.equal(c.contextEvidence.excerpt,"You must wait");assert.equal(text.slice(c.contextEvidence.start,c.contextEvidence.end),c.contextEvidence.excerpt);});
test("retains the complete sentence context when a modal cue is embedded in a clause",()=>{const text="The rule says you must wait and leave.";const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="must");assert.ok(hit);assert.equal(hit.contextEvidence.excerpt,text.slice(0,-1));assert.equal(text.slice(hit.contextEvidence.start,hit.contextEvidence.end),text.slice(0,-1));});
test("does not match inside an English word",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text:"The canal is wide.",sourceFormat:"txt"});assert.equal(r.counts.candidates,0);});
test("does not promote lexical cues to semantic support",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text:"May arrives tomorrow.",sourceFormat:"txt"});assert.ok(r.candidates.every(x=>x.status==="lexical-candidate"));});
test("reports category counts",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text:"Puede venir. Debe salir.",sourceFormat:"txt"});assert.ok(r.counts.possibility>0);assert.ok(r.counts.obligation>0);});
test("rejects undetermined language",()=>assert.throws(()=>scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"und",text:"must",sourceFormat:"txt"})));

test("marks English may as cross-category ambiguous without choosing a reading",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text:"May arrive tomorrow.",sourceFormat:"txt"});const hits=r.candidates.filter(x=>x.lexeme.toLowerCase()==="may");assert.equal(hits.length,2);assert.ok(hits.every(x=>x.categoryAmbiguity==="cross-category-ambiguous"));});
test("marks Spanish puede as cross-category ambiguous without choosing a reading",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text:"Puede venir.",sourceFormat:"txt"});const hits=r.candidates.filter(x=>x.lexeme.toLowerCase()==="puede");assert.equal(hits.length,2);assert.ok(hits.every(x=>x.categoryAmbiguity==="cross-category-ambiguous"));});
test("keeps a unique obligation cue separate from category collisions",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text:"You must wait.",sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="must");assert.equal(hit.categoryAmbiguity,"single-category-lexical-cue");});

test("detects Turkish possibility suffix as an exact morphological candidate",()=>{const text="Bu işi yapabilir.";const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"tr",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="abilir");assert.ok(hit);assert.equal(hit.kind,"possibility");assert.equal(hit.cueMorphology,"suffix-form");assert.equal(text.slice(hit.evidence.start,hit.evidence.end),"abilir");});
test("detects Turkish obligation suffix as an exact morphological candidate",()=>{const text="Eve gitmeli.";const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"tr",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="meli");assert.ok(hit);assert.equal(hit.kind,"obligation");assert.equal(hit.cueMorphology,"suffix-form");});
test("does not match Turkish suffix marker when followed by another letter",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"tr",text:"Bu iş yapılabilirlik değildir.",sourceFormat:"txt"});assert.equal(r.candidates.filter(x=>x.cueMorphology==="suffix-form").length,0);});
test("keeps ordinary Turkish modal words classified as lexical forms",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"tr",text:"Beklemek gerekir.",sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="gerekir");assert.equal(hit.cueMorphology,"lexical-form");});

test("marks Chinese 可以 embedded in a continuous phrase as requiring lexical context",()=>{const text="他可以来。";const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"zh",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="可以");assert.ok(hit);assert.equal(hit.matchContext,"word-internal-context-required");});
test("marks Japanese 可能 embedded in a compound as requiring lexical context",()=>{const text="可能性がある。";const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"ja",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="可能");assert.ok(hit);assert.equal(hit.matchContext,"word-internal-context-required");});
test("marks Thai ได้ attached to a verb as requiring lexical context",()=>{const text="เขาทำได้";const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"th",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="ได้");assert.ok(hit);assert.equal(hit.matchContext,"word-internal-context-required");});
test("standalone English must has word-boundary context",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text:"You must wait.",sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="must");assert.equal(hit.matchContext,"word-boundary-or-prefix");});

test("prefers complete French peut-être over embedded peut permission cue",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"fr",text:"Il viendra peut-être demain.",sourceFormat:"txt"});const hits=r.candidates.filter(x=>x.evidence.start===r.candidates.find(y=>y.lexeme==="peut-être")?.evidence.start);assert.equal(hits.length,1);assert.equal(hits[0].lexeme,"peut-être");assert.equal(hits[0].kind,"possibility");});
test("retains legitimate cross-category ambiguity for standalone French peut",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"fr",text:"Il peut venir.",sourceFormat:"txt"});const hits=r.candidates.filter(x=>x.lexeme==="peut");assert.equal(hits.length,2);assert.ok(hits.every(x=>x.categoryAmbiguity==="cross-category-ambiguous"));});

test("prefers Thai full permission expression over its initial ได้ substring",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"th",text:"เขาได้รับอนุญาตให้เข้า",sourceFormat:"txt"});const phrase=r.candidates.find(x=>x.lexeme==="ได้รับอนุญาต");assert.ok(phrase);assert.equal(phrase.kind,"permission");assert.equal(r.candidates.some(x=>x.lexeme==="ได้"),false);});
test("prefers Vietnamese được phép over its embedded được cue",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"vi",text:"Bạn được phép vào.",sourceFormat:"txt"});const phrase=r.candidates.find(x=>x.lexeme==="được phép");assert.ok(phrase);assert.equal(phrase.kind,"permission");assert.equal(r.candidates.some(x=>x.lexeme==="được"),false);});
test("preserves identical-span Chinese possibility and permission candidates",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"zh",text:"你可以来。",sourceFormat:"txt"});const hits=r.candidates.filter(x=>x.lexeme==="可以");assert.deepEqual(new Set(hits.map(x=>x.kind)),new Set(["possibility","permission"]));assert.ok(hits.every(x=>x.categoryAmbiguity==="cross-category-ambiguous"));});

test("suppresses later-starting Thai subcue inside a longer permission expression",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"th",text:"เขาได้รับอนุญาตให้เข้า",sourceFormat:"txt"});const phrase=r.candidates.find(x=>x.lexeme==="ได้รับอนุญาต");assert.ok(phrase);assert.equal(phrase.kind,"permission");assert.equal(r.candidates.some(x=>x.lexeme==="อนุญาต"),false);assert.equal(r.candidates.some(x=>x.lexeme==="ได้"),false);});
test("keeps distinct adjacent modal expressions instead of suppressing them",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text:"You may and must leave.",sourceFormat:"txt"});assert.ok(r.candidates.some(x=>x.lexeme==="may"&&x.kind==="possibility"));assert.ok(r.candidates.some(x=>x.lexeme==="must"&&x.kind==="obligation"));});

test("prefers full Danish permission expression må gerne over embedded må",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"da",text:"Du må gerne gå.",sourceFormat:"txt"});const phrase=r.candidates.find(x=>x.lexeme==="må gerne");assert.ok(phrase);assert.equal(phrase.kind,"permission");assert.equal(r.candidates.some(x=>x.lexeme==="må"),false);});
test("prefers full Thai possibility expression เป็นไปได้ over embedded ได้",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"th",text:"เรื่องนี้เป็นไปได้",sourceFormat:"txt"});const phrase=r.candidates.find(x=>x.lexeme==="เป็นไปได้");assert.ok(phrase);assert.equal(phrase.kind,"possibility");assert.equal(r.candidates.some(x=>x.lexeme==="ได้"),false);});
test("does not treat a Latin-script prefix inside a word as a nested cue",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"da",text:"Måske kommer han.",sourceFormat:"txt"});assert.equal(r.candidates.some(x=>x.lexeme==="må"),false);});

test("flags known English non-modal homographs without deciding their use",()=>{for(const lexeme of ["can","may","must"]){const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text:"The "+lexeme+" is on the shelf.",sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme.toLowerCase()===lexeme);assert.ok(hit);assert.equal(hit.lexicalContextRisk,"known-nonmodal-homograph-possible");assert.equal(hit.status,"lexical-candidate");}});
test("does not add the English homograph warning to unrelated language cues",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text:"Puede venir.",sourceFormat:"txt"});assert.ok(r.candidates.every(x=>x.lexicalContextRisk==="no-specific-homograph-flag"));});

test("preserves UTF-16 offsets after astral Unicode characters",()=>{
 const text="😀You must wait.";
 const report=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text,sourceFormat:"txt"});
 const hit=report.candidates.find(x=>x.lexeme==="must");
 assert.ok(hit);
 assert.equal(hit.evidence.start,6);
 assert.equal(text.slice(hit.evidence.start,hit.evidence.end),"must");
});

test("rejects oversized modality scans and inherited language keys",()=>{
 assert.throws(()=>scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text:"x".repeat(2_000_001),sourceFormat:"txt"}),/2\.000\.000/u);
 assert.throws(()=>scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"toString",text:"may",sourceFormat:"txt"}),/30 idiomas/u);
});

test("rejects noncanonical document identifiers",()=>{
 assert.throws(()=>scanMultilingualModalityCandidates({projectId:" p ",documentId:"d",revision:1,language:"en",text:"must",sourceFormat:"txt"}),/Snapshot documental inválido/u);
});


test("marks Portuguese pode as possibility-permission ambiguity without choosing a reading",()=>{
 const text="Pode entrar.";
 const report=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"pt",text,sourceFormat:"txt"});
 const hits=report.candidates.filter(x=>x.lexeme.toLowerCase()==="pode");
 assert.equal(hits.length,2);
 assert.deepEqual(new Set(hits.map(x=>x.kind)),new Set(["possibility","permission"]));
 assert.ok(hits.every(x=>x.categoryAmbiguity==="cross-category-ambiguous"));
 assert.ok(hits.every(x=>x.status==="lexical-candidate"));
});
test("keeps Portuguese poder as a verb form distinct from modal pode",()=>{
 const text="O poder mudou tudo.";
 const report=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"pt",text,sourceFormat:"txt"});
 assert.equal(report.candidates.some(x=>x.lexeme.toLowerCase()==="pode"),false);
});

test("uses Unicode sentence terminators to isolate modal context",()=>{const text="前文。You must wait！後文。";const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="must");assert.ok(hit);assert.equal(hit.contextEvidence.excerpt,"You must wait");assert.equal(text.slice(hit.contextEvidence.start,hit.contextEvidence.end),"You must wait");});


test("recognizes Arabic, Indic and ellipsis sentence terminators in modal context",()=>{for(const mark of ["۔","।","॥","…"]){const text="Before"+mark+"You must wait"+mark+"After";const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text,sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="must");assert.ok(hit,mark);assert.equal(hit.contextEvidence.excerpt,"You must wait",mark);assert.equal(text.slice(hit.contextEvidence.start,hit.contextEvidence.end),"You must wait",mark);}});
