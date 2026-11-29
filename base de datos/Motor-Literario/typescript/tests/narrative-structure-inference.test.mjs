import test from "node:test";
import assert from "node:assert/strict";
import {inferNarrativeStructure,MAX_NARRATIVE_STRUCTURE_CANDIDATES,MAX_NARRATIVE_STRUCTURE_INFERENCE_TEXT_UNITS} from "../dist/motor-literario.js";
test("secuencia numerada consecutiva y offsets absolutos",()=>{const text="1. La partida\n\nTexto narrativo.\n\n2. El regreso";const r=inferNarrativeStructure({text,baseOffset:300});assert.deepEqual(r.candidates.filter(x=>x.kind==="numbered-sequence").map(x=>x.sequencePosition),[1,2]);for(const x of r.candidates)assert.equal(text.slice(x.start-300,x.end-300),x.text);});
test("no infiere ordinales aislados ni números dentro de párrafos",()=>{const r=inferNarrativeStructure({text:"1. Una lista\n2. Otra lista\n\nLa historia continúa con 3. personajes."});assert.deepEqual(r.candidates.filter(x=>x.kind==="numbered-sequence"),[]);});
test("detecta separadores ornamentales",()=>{const r=inferNarrativeStructure({text:"Texto.\n\n* * *\n\nTexto posterior."});assert.equal(r.candidates[0].kind,"ornamental-separator");});
test("mayúsculas aisladas son hipótesis de confianza baja",()=>{const r=inferNarrativeStructure({text:"LA ÚLTIMA PUERTA\n\nLa noche cayó."});assert.equal(r.candidates[0].kind,"isolated-heading");assert.equal(r.candidates[0].confidence,.55);});
test("limita resultados y declara truncamiento",()=>{const r=inferNarrativeStructure({text:"***\n\n***\n\n***",maxCandidates:2});assert.equal(r.candidates.length,2);assert.equal(r.status,"limit-reached");});
test("valida límites y no muta el texto",()=>{assert.throws(()=>inferNarrativeStructure({text:"x",baseOffset:-1}));assert.throws(()=>inferNarrativeStructure({text:"x",maxCandidates:MAX_NARRATIVE_STRUCTURE_CANDIDATES+1}));assert.throws(()=>inferNarrativeStructure({text:"x".repeat(MAX_NARRATIVE_STRUCTURE_INFERENCE_TEXT_UNITS+1)}));const s="I. Inicio\n\nII. Continuación";inferNarrativeStructure({text:s});assert.equal(s,"I. Inicio\n\nII. Continuación");});

test("el separador conserva contexto anterior y posterior e indicios temporales",()=>{
  const text="La puerta se cerró.\n\n***\n\nAl día siguiente, llegaron al puerto.";
  const result=inferNarrativeStructure({text});
  const separator=result.candidates.find(x=>x.kind==="ornamental-separator");
  assert.ok(separator);
  assert.match(separator.contextBefore??"",/puerta se cerró/u);
  assert.match(separator.contextAfter??"",/Al día siguiente/u);
  assert.ok(separator.contextualSignals?.some(x=>/temporal/u.test(x)));
});
test("un separador reinicia la secuencia ordinal para evitar unir tramos distintos",()=>{
  const text="1. La partida\n\nTexto.\n\n***\n\n2. El regreso\n\nTexto final.\n\n3. El viaje";
  const result=inferNarrativeStructure({text});
  const sequences=result.candidates.filter(x=>x.kind==="numbered-sequence");
  assert.deepEqual(sequences.map(x=>x.sequencePosition),[2,3]);
  assert.ok(sequences.every(x=>x.confidence===0.66));
});

test("rechaza ordinales cero y romanos no canónicos",()=>{
  const text="0. Cero\n\nIIII. Cuatro mal formado";
  const result=inferNarrativeStructure({text});
  assert.deepEqual(result.candidates.filter(x=>x.kind==="numbered-sequence"),[]);
});

test("reconoce ordinales romanos canónicos consecutivos",()=>{
  const result=inferNarrativeStructure({text:"I. El comienzo\n\nTexto intermedio.\n\nII. La continuación"});
  assert.deepEqual(result.candidates.filter(x=>x.kind==="numbered-sequence").map(x=>x.sequencePosition),[1,2]);
});
