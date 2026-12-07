import test from "node:test";
import assert from "node:assert/strict";
import {selectBalancedSentences,MAX_SENTENCES_PER_BASE_LANGUAGE} from "../scripts/acquire-tatoeba-cc0-original-sentences.mjs";

test("caps each base language independently and preserves all represented languages",()=>{
 const groups=new Map([
  ["en",Array.from({length:1500},(_,i)=>({id:String(i+1),text:"en"}))],
  ["ta",[{id:"ta-1",text:"ta"}]],
  ["zh",Array.from({length:1200},(_,i)=>({id:"z"+(i+1),text:"zh"}))]
 ]);
 const selected=selectBalancedSentences(groups,100);
 assert.deepEqual([...selected.keys()],["en","ta","zh"]);
 assert.equal(selected.get("en").length,100);
 assert.equal(selected.get("ta").length,1);
 assert.equal(selected.get("zh").length,100);
 assert.equal(groups.get("en").length,1500);
});

test("default per-language cap is bounded for the CPU pilot",()=>{
 assert.equal(MAX_SENTENCES_PER_BASE_LANGUAGE,1000);
});

test("selection order is deterministic across repeated acquisitions",()=>{
 const groups=new Map([["en",Array.from({length:40},(_,i)=>({id:String(i+1)}))]]);
 assert.deepEqual(selectBalancedSentences(groups,12),selectBalancedSentences(groups,12));
});

test("rejects invalid cap configuration",()=>{
 assert.throws(()=>selectBalancedSentences(new Map(),0),/límite positivo/u);
 assert.throws(()=>selectBalancedSentences([],10),/mapa de idiomas/u);
});
