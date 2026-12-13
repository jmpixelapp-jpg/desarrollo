import { createHash } from "node:crypto";
const ALLOWED_LICENSES = new Set(["public-domain","cc0-1.0","cc-by-3.0","cc-by-4.0","cc-by-sa-3.0","cc-by-sa-4.0"]);
const sha256 = value => createHash("sha256").update(value,"utf8").digest("hex");
const invariant = (value,message) => { if(!value) throw new Error("DATA-30 Wikisource admission: "+message); };

export function admitWikisourceTrainingDocuments(rows,{expectedLanguages,expectedVariants,existingTrainingHashes=new Set(),heldOutHashes=new Set()}={}) {
  invariant(Array.isArray(rows)&&rows.length>0,"corpus vacío.");
  invariant(Array.isArray(expectedLanguages)&&expectedLanguages.length===30,"catálogo de 30 idiomas requerido.");
  invariant(Array.isArray(expectedVariants)&&expectedVariants.length===97,"catálogo de 97 variantes requerido.");
  const documents=[],seen=new Set(),byLanguage=new Map(),seenDocumentIds=new Set(),seenPageRevisions=new Set();
  const datasetVersion=rows[0]?.datasetVersion;
  for(const [index,row] of rows.entries()) {
    const language=row?.baseLanguage,variant=row?.languageTag;
    invariant(row?.datasetId==="wikimedia-wikisource"&&typeof row.datasetVersion==="string"&&row.datasetVersion===datasetVersion&&/^[a-z0-9-]{8,100}$/u.test(row.datasetVersion),"dataset/versión inválidos en fila "+(index+1)+".");
    invariant(typeof language==="string"&&expectedLanguages.includes(language)&&variant===language&&expectedVariants.includes(variant)&&row.languageTagWasExplicit===true,"idioma/tag fuera del catálogo o sin revisión exacta en fila "+(index+1)+".");
    const textIsString=typeof row.text==="string";
    const textCodePoints=textIsString?Array.from(row.text).length:0;
    const hashFormatValid=typeof row.textSha256==="string"&&/^[a-f0-9]{64}$/u.test(row.textSha256);
    const hashMatches=textIsString&&hashFormatValid&&sha256(row.text)===row.textSha256;
    invariant(textIsString&&textCodePoints>=500&&hashFormatValid&&hashMatches,
      "texto o SHA-256 inválido en fila "+(index+1)+" (codePoints="+textCodePoints+", minimum=500, hashFormatValid="+hashFormatValid+", hashMatches="+hashMatches+").");
    let sourceUrl;
    try { sourceUrl = new URL(row.sourceUrl); } catch { sourceUrl = null; }
    invariant(sourceUrl?.protocol==="https:"&&sourceUrl.hostname===language+".wikisource.org"&&!sourceUrl.username&&!sourceUrl.password&&typeof row.sourceRecordId==="string"&&row.sourceRecordId.length>0,"procedencia HTTPS de la edición fijada/ID ausente en fila "+(index+1)+".");
    invariant(ALLOWED_LICENSES.has(row.license)&&(row.wikisource?.workLicense==="public-domain"||row.wikisource?.workLicense==="cc0-1.0"),"licencia de obra/transcripción no admitida en fila "+(index+1)+".");
    invariant(row.wikisource?.rightsReview?.status==="approved"&&row.wikisource.rightsReview.reviewMethod==="assistant-ai-evidence-review"&&row.wikisource.rightsReview.reviewAssurance==="assistant-ai-reviewed-not-human-or-legal-certification"&&typeof row.wikisource.rightsReview.evidenceUrl==="string"&&row.wikisource.rightsReview.evidenceUrl.startsWith("https://"),"revisión IA/evidencia incompleta en fila "+(index+1)+".");
    const pin=row.wikisource?.reviewedSourcePin;
    invariant(pin?.status==="exact-match"&&Number.isSafeInteger(row.wikisource?.pageId)&&row.wikisource.pageId>0&&Number.isSafeInteger(row.wikisource?.revisionId)&&row.wikisource.revisionId>0&&pin.expectedPageId===row.wikisource.pageId&&pin.expectedRevisionId===row.wikisource.revisionId&&pin.expectedTranscriptionLicenseId===row.license&&row.wikisource?.sourceEdition===language,"pin de página/revisión/licencia/edición inválido en fila "+(index+1)+".");
    const attributionRequired=["cc-by-3.0","cc-by-4.0","cc-by-sa-3.0","cc-by-sa-4.0"].includes(row.license);
    invariant(row.attributionRequired===attributionRequired,"indicador de atribución incorrecto en fila "+(index+1)+".");
    if(attributionRequired) invariant(row.attribution&&row.attribution.creator===row.creator&&row.attribution.title===row.title&&row.attribution.sourceUrl===row.sourceUrl&&row.attribution.license===row.license,"atribución incompleta en fila "+(index+1)+".");
    const hash=row.textSha256;
    invariant(!heldOutHashes.has(hash),"solapamiento con calibración/test.");
    invariant(!seen.has(hash)&&!existingTrainingHashes.has(hash),"texto duplicado.");
    seen.add(hash);
    invariant(typeof row.documentId==="string"&&row.documentId.length>0&&!seenDocumentIds.has(row.documentId),"documentId ausente o duplicado.");
    const pageRevisionKey=language+":"+row.wikisource.pageId+":"+row.wikisource.revisionId;
    invariant(!seenPageRevisions.has(pageRevisionKey),"pageId/revisionId duplicado.");
    seenDocumentIds.add(row.documentId);
    seenPageRevisions.add(pageRevisionKey);
    documents.push({text:row.text,language,variant,split:"train",documentId:row.documentId,sourceId:"wikimedia-wikisource",sampleLimit:8});
    byLanguage.set(language,(byLanguage.get(language)??0)+1);
  }
  invariant(byLanguage.size===30&&expectedLanguages.every(language=>byLanguage.has(language)),"no hay páginas únicas para los 30 idiomas base.");
  return {documents,datasetVersion:rows[0].datasetVersion,licenseCounts:rows.reduce((counts,row)=>{counts[row.license]=(counts[row.license]??0)+1;return counts;},{}),byLanguage:Object.fromEntries([...byLanguage].sort(([a],[b])=>a.localeCompare(b)))};
}

export function assertWikisourceOptimizerSamples(documents, training, modelName = "model") {
  const sourceId = "wikimedia-wikisource";
  const samplesBySource = training?.samplesBySource ?? {};
  const samplesByLocaleAndSource = training?.samplesByLocaleAndSource ?? {};
  const languages = [...new Set(documents.map(item => item.language))].sort();
  const samplesByLanguage = Object.fromEntries(languages.map(language => {
    const key = language + "/" + language + "|" + sourceId;
    return [language, samplesByLocaleAndSource[key] ?? 0];
  }));
  const missing = Object.entries(samplesByLanguage).filter(([, count]) => !(count > 0)).map(([language]) => language);
  if (!documents.length || !(samplesBySource[sourceId] > 0) || missing.length) {
    throw new Error(modelName + " no consumió muestras reales de Wikisource para todos los idiomas admitidos: " + missing.join(", "));
  }
  return { samples: samplesBySource[sourceId], samplesByLanguage };
}
