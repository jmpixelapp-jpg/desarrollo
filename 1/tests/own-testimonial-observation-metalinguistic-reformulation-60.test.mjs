import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { DATA_URL, validateBatch } from "../scripts/verify-own-testimonial-observation-metalinguistic-reformulation-60.mjs";

const raw = await readFile(DATA_URL, "utf8");
test("el lote cubre observación testimonial y reformulación metalingüística en 30 idiomas", () => {
 assert.deepEqual(validateBatch(raw), {records:60,languages:30,testimonialObservation:30,metalinguisticReformulation:30,uniqueIds:60});
});
test("rechaza identidad de testigo con span desplazado", () => {
 const lines=raw.trimEnd().split(/\r?\n/u), row=JSON.parse(lines[0]);
 row.evidentiality.witness.startUtf16+=1; lines[0]=JSON.stringify(row);
 assert.throws(()=>validateBatch(lines.join("\n")),/span distinto/u);
});
test("rechaza IDs duplicados", () => {
 const lines=raw.trimEnd().split(/\r?\n/u), row=JSON.parse(lines[1]);
 row.entryId=JSON.parse(lines[0]).entryId; lines[1]=JSON.stringify(row);
 assert.throws(()=>validateBatch(lines.join("\n")),/IDs duplicados/u);
});
test("rechaza término corregido con span desplazado", () => {
 const lines=raw.trimEnd().split(/\r?\n/u), i=lines.findIndex(x=>JSON.parse(x).sampleKind==="metalinguistic-reformulation"), row=JSON.parse(lines[i]);
 row.discourseRepair.correctedTerm.endUtf16-=1; lines[i]=JSON.stringify(row);
 assert.throws(()=>validateBatch(lines.join("\n")),/span distinto/u);
});
