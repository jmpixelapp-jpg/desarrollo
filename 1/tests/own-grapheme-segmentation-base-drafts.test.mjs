import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateOwnBaseGraphemeDraftText, verifyOwnBaseGraphemeDrafts } from "../scripts/verify-own-grapheme-segmentation-base-drafts.mjs";
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const DRAFT=resolve(ROOT,"data/own-language-packs/drafts/grapheme-segmentation-base-30-v0.1.0");
async function load(){const [source,registryText,masterText]=await Promise.all([readFile(resolve(DRAFT,"samples.jsonl"),"utf8"),readFile(resolve(DRAFT,"registry.json"),"utf8"),readFile(resolve(ROOT,"data/own-language-packs/registry.json"),"utf8")]);return {source,registry:JSON.parse(registryText),packages:JSON.parse(masterText).packages};}
test("verifica seis sondas para cada uno de los 30 códigos base",async()=>{const r=await verifyOwnBaseGraphemeDrafts();assert.equal(r.status,"DRAFT_INTEGRITY_VERIFIED");assert.equal(r.languageCount,30);assert.equal(r.sampleCount,180);assert.equal(r.samplesPerLanguage,6);assert.equal(r.goldContribution,0);assert.equal(r.empiricalCorpusContribution,0);assert.equal(r.packageIntegration,false);assert.equal(r.gData30,"BLOCKED");assert.match(r.sha256,/^[a-f0-9]{64}$/u);});
test("reconstruye texto desde clusters y offsets UTF-16",async()=>{const {source}=await load(),rows=source.trimEnd().split("\n").map(JSON.parse);assert.equal(rows.length,180);for(const row of rows){assert.equal(row.text,row.candidateClusters.join(""));assert.equal(row.candidateBoundariesUtf16[0],0);assert.equal(row.candidateBoundariesUtf16.at(-1),row.text.length);assert.equal(row.clusterCount,row.candidateClusters.length);}});
test("rechaza offsets UTF-16 modificados",async()=>{const {source,registry,packages}=await load(),rows=source.trimEnd().split("\n").map(JSON.parse);rows[0].candidateBoundariesUtf16[1]++;assert.throws(()=>validateOwnBaseGraphemeDraftText(rows.map(JSON.stringify).join("\n")+"\n",packages,registry),/Offsets UTF-16 incorrectos/u);});
test("rechaza lote incompleto y nunca lo promueve a gold",async()=>{const {source,registry,packages}=await load(),lines=source.trimEnd().split("\n");assert.throws(()=>validateOwnBaseGraphemeDraftText(lines.slice(0,-1).join("\n")+"\n",packages,registry),/exactamente 180 filas/u);assert.equal(registry.goldStatus,"not-gold");assert.equal(registry.packageIntegration,false);});
