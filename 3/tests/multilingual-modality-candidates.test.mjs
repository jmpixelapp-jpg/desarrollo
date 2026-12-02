import test from "node:test";
import assert from "node:assert/strict";
import { scanMultilingualModalityCandidates } from "../src/multilingual-modality-candidates.js";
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
test("does not match inside an English word",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text:"The canal is wide.",sourceFormat:"txt"});assert.equal(r.counts.candidates,0);});
test("does not promote lexical cues to semantic support",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text:"May arrives tomorrow.",sourceFormat:"txt"});assert.ok(r.candidates.every(x=>x.status==="lexical-candidate"));});
test("reports category counts",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text:"Puede venir. Debe salir.",sourceFormat:"txt"});assert.ok(r.counts.possibility>0);assert.ok(r.counts.obligation>0);});
test("rejects undetermined language",()=>assert.throws(()=>scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"und",text:"must",sourceFormat:"txt"})));

test("marks English may as cross-category ambiguous without choosing a reading",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text:"May arrive tomorrow.",sourceFormat:"txt"});const hits=r.candidates.filter(x=>x.lexeme.toLowerCase()==="may");assert.equal(hits.length,2);assert.ok(hits.every(x=>x.categoryAmbiguity==="cross-category-ambiguous"));});
test("marks Spanish puede as cross-category ambiguous without choosing a reading",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"es",text:"Puede venir.",sourceFormat:"txt"});const hits=r.candidates.filter(x=>x.lexeme.toLowerCase()==="puede");assert.equal(hits.length,2);assert.ok(hits.every(x=>x.categoryAmbiguity==="cross-category-ambiguous"));});
test("keeps a unique obligation cue separate from category collisions",()=>{const r=scanMultilingualModalityCandidates({projectId:"p",documentId:"d",revision:1,language:"en",text:"You must wait.",sourceFormat:"txt"});const hit=r.candidates.find(x=>x.lexeme==="must");assert.equal(hit.categoryAmbiguity,"single-category-lexical-cue");});
