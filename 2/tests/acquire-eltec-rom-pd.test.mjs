import test from "node:test";
import assert from "node:assert/strict";
import {
  ELTEC_COMMIT, extractTeiParagraphs, parseMetadataTsv,
  documentSplit, buildContinuationRows
} from "../scripts/acquire-eltec-rom-pd.mjs";

const xml=`<?xml version="1.0" encoding="UTF-8"?>
<TEI xmlns="http://www.tei-c.org/ns/1.0" xml:lang="ro">
  <text><body>
    <p>Primul paragraf românesc este suficient de lung pentru a deveni context valid.</p>
    <p>Al doilea paragraf conține text românesc verificabil și continuă narațiunea originală.</p>
    <p>Al treilea paragraf încheie fragmentul și păstrează diacriticele românești.</p>
  </body></text>
</TEI>`;

test("extracts Romanian TEI paragraphs and decodes XML entities",()=>{
  const paragraphs=extractTeiParagraphs(xml.replace("narațiunea","narațiunea &amp;"));
  assert.equal(paragraphs.length,3);
  assert.ok(paragraphs[1].includes("&"));
  assert.ok(paragraphs[0].includes("românesc"));
});

test("parses only Romanian metadata and extracts the first-edition year",()=>{
  const tsv="filename\tlanguage\tfirst-edition\treference-year\nROM001\tro\t1894\t1894\nENG001\ten\t1890\t1890\nROM002\tro\tNA\t1912";
  const rows=parseMetadataTsv(tsv);
  assert.equal(rows.length,2);
  assert.equal(rows[0].firstEditionYear,1894);
  assert.equal(rows[1].firstEditionYear,null);
});

test("assigns a deterministic document-level split",()=>{
  assert.equal(documentSplit("ROM001"),documentSplit("ROM001"));
  assert.ok(["train","dev","test"].includes(documentSplit("ROM001")));
});

test("creates weakly supervised PD continuation rows with exact provenance and split",()=>{
  const rows=buildContinuationRows({
    xml,
    metadata:{filename:"ROM001",firstEditionYear:1894,title:"Roșcan Haiducul", "author-name":"Anonymous"}
  });
  assert.equal(rows.length,2);
  assert.ok(rows.every(row=>row.task==="generation"));
  assert.ok(rows.every(row=>row.sourceLanguageTag==="ro"&&row.targetLanguageTag==="ro"));
  assert.ok(rows.every(row=>row.provenance.rightsBasis==="public-domain"));
  assert.ok(rows.every(row=>row.provenance.collectionLicense==="CC-BY-4.0"));
  assert.ok(rows.every(row=>row.provenance.sha256.length===64));
  assert.ok(rows.every(row=>row.provenance.split===documentSplit("ROM001")));
  assert.ok(rows.every(row=>row.supervision.reviewStatus==="machine-derived"));
  assert.ok(rows.every(row=>row.supervision.kind==="continuation"));
  assert.equal(rows[0].provenance.sourceUrl, "https://github.com/COST-ELTeC/ELTeC-rom/blob/"+ELTEC_COMMIT+"/level1/ROM001.xml");
});

test("refuses documents without a verified pre-1929 first-edition year",()=>{
  assert.deepEqual(buildContinuationRows({xml,metadata:{filename:"ROM001",firstEditionYear:null}}),[]);
  assert.deepEqual(buildContinuationRows({xml,metadata:{filename:"ROM001",firstEditionYear:1935}}),[]);
});
