import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const file = resolve(root, "data/own-language-packs/drafts/own-original-qualified-agreement-disagreement-60-v0.1.0.jsonl");
const lines = readFileSync(file, "utf8").trim().split(/\r?\n/);
const rows = lines.map((line, i) => { try { return JSON.parse(line); } catch { throw new Error("JSON inválido en línea " + (i + 1)); } });
const expected = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const ids = new Set(), sentences = new Set(), counts = new Map();
for (const r of rows) {
 if (r.batchId !== "OWN-BASE-QUALIFIED-AGREEMENT-DISAGREEMENT-60-2026-12-02") throw new Error("batchId incorrecto");
 if (!expected.includes(r.languageCode)) throw new Error("idioma inesperado: " + r.languageCode);
 if (ids.has(r.entryId) || sentences.has(r.sentence)) throw new Error("ID u oración duplicados");
 ids.add(r.entryId); sentences.add(r.sentence); counts.set(r.languageCode,(counts.get(r.languageCode)||0)+1);
 if (!["qualified-agreement","respectful-disagreement"].includes(r.sampleKind)) throw new Error("tipo inválido");
 if (r.sentenceSpan.text !== r.sentence || r.sentenceSpan.startUtf16 !== 0 || r.sentenceSpan.endUtf16 !== r.sentence.length) throw new Error("sentenceSpan incorrecto: "+r.entryId);
 const s=r.stanceCueSpan;
 if (!s || r.sentence.slice(s.startUtf16,s.endUtf16)!==s.text || s.startUtf16<0 || s.endUtf16<=s.startUtf16) throw new Error("stanceCueSpan incorrecto: "+r.entryId);
 if (r.authorship.status!=="assistant-authored-original-draft" || r.authorship.translatedFrom!==null || r.authorship.externalTextCopied!==false || r.sourcePolicy!=="no-third-party-dataset-used") throw new Error("procedencia incorrecta");
 if (r.review.goldStatus!=="not-gold" || r.review.empiricalCorpusStatus!=="not-empirical-corpus" || r.packageIntegration!==false) throw new Error("estado de revisión/integración incorrecto");
}
if(rows.length!==60 || ids.size!==60 || sentences.size!==60 || counts.size!==30 || [...counts.values()].some(n=>n!==2)) throw new Error("cobertura: se esperan 60 filas, dos por cada uno de 30 idiomas");
const a=rows.filter(r=>r.sampleKind==="qualified-agreement").length, d=rows.filter(r=>r.sampleKind==="respectful-disagreement").length;
if(a!==30||d!==30) throw new Error("distribución incorrecta");
console.log(JSON.stringify({ok:true,records:rows.length,languages:counts.size,qualifiedAgreement:a,respectfulDisagreement:d,uniqueIds:ids.size,uniqueSentences:sentences.size,spanErrors:0,packageIntegration:false},null,2));
