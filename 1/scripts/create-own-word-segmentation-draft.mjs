#!/usr/bin/env node
/**
 * Genera sondas candidatas originales de segmentación de palabras para 30
 * idiomas y cada variante declarada en sus manifiestos. Son propuestas de
 * límites para revisión humana; nunca se presentan como gold ni corpus real.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AREA_ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const DATA_ROOT=resolve(AREA_ROOT,"data/own-language-packs");
const OUTPUT_ROOT=resolve(DATA_ROOT,"drafts/word-segmentation-97-v0.1.0");
const EXPECTED_CODES=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const SAMPLE_KINDS=["short-narrative","short-observation"];
const SCRIPT_BY_LANGUAGE={
 en:["Latn"],zh:["Hans"],es:["Latn"],fr:["Latn"],de:["Latn"],ru:["Cyrl"],ja:["Hani","Hira","Kana"],
 pt:["Latn"],it:["Latn"],ar:["Arab"],ko:["Hang"],nl:["Latn"],hi:["Deva"],bn:["Beng"],ur:["Arab"],
 tr:["Latn"],pl:["Latn"],sv:["Latn"],fa:["Arab"],id:["Latn"],vi:["Latn"],el:["Grek"],he:["Hebr"],
 uk:["Cyrl"],ro:["Latn"],cs:["Latn"],th:["Thai"],da:["Latn"],no:["Latn"],ta:["Taml"]
};
const RTL=new Set(["ar","ur","fa","he"]);
const NO_SPACE=new Set(["zh","ja","th"]);

// Piezas originales compuestas directamente para el proyecto. La segmentación
// se marca como candidata y requiere revisión nativa por idioma/variante.
const BASE_PROBES={
 en:{joiner:" ",terminal:".",samples:[["The","lantern","flickered","beside","the","old","bridge"],["Mara","left","a","blue","notebook","near","the","window"]]},
 zh:{joiner:"",terminal:"。",samples:[["雨停了","小猫","走到","窗边"],["她","把","蓝色的","笔记本","放在","窗边"]],hant:[["雨停了","小貓","走到","窗邊"],["她","把","藍色的","筆記本","放在","窗邊"]]},
 es:{joiner:" ",terminal:".",samples:[["La","lámpara","tembló","junto","al","puente","antiguo"],["Mara","dejó","un","cuaderno","azul","cerca","de","la","ventana"]]},
 fr:{joiner:" ",terminal:".",samples:[["La","lampe","vacilla","près","du","vieux","pont"],["Mara","a","laissé","un","carnet","bleu","près","de","la","fenêtre"]]},
 de:{joiner:" ",terminal:".",samples:[["Die","Lampe","flackerte","neben","der","alten","Brücke"],["Mara","legte","ein","blaues","Heft","ans","Fenster"]]},
 ru:{joiner:" ",terminal:".",samples:[["Фонарь","мигнул","у","старого","моста"],["Мара","оставила","синюю","тетрадь","возле","окна"]]},
 ja:{joiner:"",terminal:"。",samples:[["古い","橋","の","そば","で","灯り","が","揺れた"],["マラ","は","青い","ノート","を","窓辺","に","置いた"]]},
 pt:{joiner:" ",terminal:".",samples:[["A","lanterna","piscou","perto","da","ponte","antiga"],["Mara","deixou","um","caderno","azul","perto","da","janela"]]},
 it:{joiner:" ",terminal:".",samples:[["La","lanterna","tremolò","vicino","al","vecchio","ponte"],["Mara","lasciò","un","quaderno","blu","vicino","alla","finestra"]]},
 ar:{joiner:" ",terminal:".",samples:[["ارتجف","المصباح","قرب","الجسر","القديم"],["تركت","مارا","دفترا","أزرق","قرب","النافذة"]]},
 ko:{joiner:" ",terminal:".",samples:[["오래된","다리","옆에서","등불이","흔들렸다"],["마라는","파란","공책을","창가에","두었다"]]},
 nl:{joiner:" ",terminal:".",samples:[["De","lantaarn","flikkerde","naast","de","oude","brug"],["Mara","legde","een","blauw","schrift","bij","het","raam"]]},
 hi:{joiner:" ",terminal:"।",samples:[["पुराने","पुल","के","पास","दीपक","टिमटिमाया"],["मारा","ने","खिड़की","के","पास","नीली","कॉपी","रखी"]]},
 bn:{joiner:" ",terminal:"।",samples:[["পুরোনো","সেতুর","পাশে","প্রদীপটি","জ্বলে","উঠল"],["মারা","জানালার","কাছে","নীল","খাতা","রাখল"]]},
 ur:{joiner:" ",terminal:"۔",samples:[["پرانے","پل","کے","پاس","چراغ","لرز","اٹھا"],["مارا","نے","نیلی","کاپی","کھڑکی","کے","پاس","رکھی"]]},
 tr:{joiner:" ",terminal:".",samples:[["Eski","köprünün","yanında","fener","titredi"],["Mara","mavi","defteri","pencerenin","yanına","bıraktı"]]},
 pl:{joiner:" ",terminal:".",samples:[["Latarnia","zamigotała","obok","starego","mostu"],["Mara","zostawiła","niebieski","notes","przy","oknie"]]},
 sv:{joiner:" ",terminal:".",samples:[["Lyktan","fladdrade","bredvid","den","gamla","bron"],["Mara","lämnade","en","blå","anteckningsbok","vid","fönstret"]]},
 fa:{joiner:" ",terminal:".",samples:[["چراغ","کنار","پل","قدیمی","لرزید"],["مارا","دفتر","آبی","را","کنار","پنجره","گذاشت"]]},
 id:{joiner:" ",terminal:".",samples:[["Lentera","berkedip","di","dekat","jembatan","tua"],["Mara","meletakkan","buku","catatan","biru","dekat","jendela"]]},
 vi:{joiner:" ",terminal:".",samples:[["Chiếc","đèn","lay","động","bên","cây","cầu","cũ"],["Mara","đặt","quyển","sổ","màu","xanh","gần","cửa","sổ"]]},
 el:{joiner:" ",terminal:".",samples:[["Το","φανάρι","τρεμόπαιξε","δίπλα","στην","παλιά","γέφυρα"],["Η","Μάρα","άφησε","ένα","μπλε","τετράδιο","κοντά","στο","παράθυρο"]]},
 he:{joiner:" ",terminal:".",samples:[["הפנס","הבהב","ליד","הגשר","הישן"],["מארה","הניחה","מחברת","כחולה","ליד","החלון"]]},
 uk:{joiner:" ",terminal:".",samples:[["Ліхтар","мигнув","біля","старого","мосту"],["Мара","залишила","синій","зошит","біля","вікна"]]},
 ro:{joiner:" ",terminal:".",samples:[["Felinarul","a","pâlpâit","lângă","podul","vechi"],["Mara","a","lăsat","un","caiet","albastru","lângă","fereastră"]]},
 cs:{joiner:" ",terminal:".",samples:[["Lucerna","zablikala","vedle","starého","mostu"],["Mara","položila","modrý","sešit","k","oknu"]]},
 th:{joiner:"",terminal:"",samples:[["โคมไฟ","สั่นไหว","ข้าง","สะพาน","เก่า"],["แม่","ซื้อ","ผลไม้","ที่","ตลาด","ตอนเช้า"]]},
 da:{joiner:" ",terminal:".",samples:[["Lygten","flimrede","ved","den","gamle","bro"],["Mara","lagde","en","blå","notesbog","ved","vinduet"]]},
 no:{joiner:" ",terminal:".",samples:[["Lykten","blinket","ved","den","gamle","brua"],["Mara","la","en","blå","notatbok","ved","vinduet"]]},
 ta:{joiner:" ",terminal:".",samples:[["பழைய","பாலத்தின்","அருகே","விளக்கு","மின்னியது"],["மாரா","நீலக்","குறிப்பேட்டை","ஜன்னலருகே","வைத்தாள்"]]}
};

function isHantTag(tag){return tag==="zh-Hant"||tag.startsWith("zh-Hant-")||tag==="zh-TW"||tag==="zh-HK";}
function scriptsFor(code,tag){
 if(code==="zh")return [isHantTag(tag)?"Hant":"Hans"];
 return SCRIPT_BY_LANGUAGE[code];
}
function tokensFor(code,tag){
 if(code!=="zh"||!isHantTag(tag))return BASE_PROBES[code].samples;
 return BASE_PROBES.zh.hant;
}
function makeRow(code,tag,sampleIndex){
 const source=BASE_PROBES[code];
 const words=tokensFor(code,tag)[sampleIndex];
 const segments=[];
 let offset=0;
 for(let index=0;index<words.length;index++){
  const word=words[index];
  if(typeof word!=="string"||!word)throw new Error("Token vacío en "+code+"/"+tag);
  const startUtf16=offset;
  offset+=word.length;
  segments.push({kind:"word",text:word,startUtf16,endUtf16:offset});
  if(index<words.length-1&&source.joiner){
   const start=offset;offset+=source.joiner.length;
   segments.push({kind:"separator",text:source.joiner,startUtf16:start,endUtf16:offset});
  }
 }
 if(sampleIndex===0||sampleIndex===1){
  if(source.terminal){
   const start=offset;offset+=source.terminal.length;
   segments.push({kind:"punctuation",text:source.terminal,startUtf16:start,endUtf16:offset});
  }
 }
 const text=segments.map(segment=>segment.text).join("");
 const wordSpans=segments.filter(segment=>segment.kind==="word").map(segment=>({
  startUtf16:segment.startUtf16,endUtf16:segment.endUtf16,text:segment.text
 }));
 const mode=NO_SPACE.has(code)?"script-specific-no-space-candidate":"space-delimited-unit-candidate";
 const sampleKind=SAMPLE_KINDS[sampleIndex];
 return {
  schemaVersion:"0.1.0",sampleId:tag+"-word-"+String(sampleIndex+1).padStart(3,"0"),
  languageCode:code,languageTag:code,variantTag:tag,scriptCodes:scriptsFor(code,tag),
  direction:RTL.has(code)?"rtl":"ltr",sampleKind,tokenizationMode:mode,text,segments,
  candidateWords:wordSpans.map(span=>span.text),candidateWordSpans:wordSpans,
  candidateBoundariesUtf16:wordSpans.flatMap(span=>[span.startUtf16,span.endUtf16]),
  offsetUnit:"utf16-code-unit",regionalDifferenceClaimed:false,
  authorship:"assistant-generated-original-draft",sourcePolicy:"no-third-party-dataset-used",
  reviewStatus:"pending-native-speaker-review",goldStatus:"not-gold",
  empiricalCorpusStatus:"not-empirical-corpus",humanAdjudicationRequired:true,
  packageIntegration:false
 };
}

export function validateWordSegmentationDraftText(source,registry,expectedRows){
 if(typeof source!=="string"||!registry||!Array.isArray(expectedRows))throw new Error("Entrada de validación inválida.");
 if(registry.schemaVersion!=="0.1.0"||registry.registryId!=="own-word-segmentation-drafts-v0.1.0-97"||
    registry.status!=="unregistered-draft"||registry.candidateFamily!=="word-segmentation"||
    registry.packageIntegration!==false||registry.gData30Effect!=="none"||
    registry.authorship!=="assistant-generated-original-draft"||
    registry.reviewStatus!=="pending-native-speaker-review"||
    registry.goldStatus!=="not-gold"||registry.empiricalCorpusStatus!=="not-empirical-corpus"){
  throw new Error("Registro no conserva el estado obligatorio de borrador.");
 }
 const lines=source.split("\n");
 if(lines.at(-1)!=="")throw new Error("JSONL debe terminar en LF.");
 lines.pop();
 if(lines.length!==expectedRows.length||lines.length!==registry.totalSamples)throw new Error("Cantidad de muestras incorrecta.");
 const parsed=lines.map((line,index)=>{try{return JSON.parse(line);}catch{throw new Error("JSONL inválido en línea "+(index+1));}});
 if(JSON.stringify(parsed)!==JSON.stringify(expectedRows))throw new Error("El JSONL no coincide con la generación esperada.");
 const ids=new Set(),tags=new Map();
 for(const row of parsed){
  if(ids.has(row.sampleId))throw new Error("sampleId duplicado: "+row.sampleId);
  ids.add(row.sampleId);
  if(!Array.isArray(row.segments)||row.segments.length===0)throw new Error("Segmentos ausentes en "+row.sampleId);
  let offset=0;
  const reconstructed=[];
  const wordSpans=[];
  for(const segment of row.segments){
   if(!["word","separator","punctuation"].includes(segment.kind)||typeof segment.text!=="string"||!segment.text||
      segment.startUtf16!==offset||segment.endUtf16!==offset+segment.text.length){
    throw new Error("Rango UTF-16 inválido en "+row.sampleId);
   }
   reconstructed.push(segment.text);
   if(segment.kind==="word")wordSpans.push({startUtf16:segment.startUtf16,endUtf16:segment.endUtf16,text:segment.text});
   offset=segment.endUtf16;
  }
  if(reconstructed.join("")!==row.text||offset!==row.text.length)throw new Error("Los segmentos no reconstruyen "+row.sampleId);
  if(JSON.stringify(wordSpans)!==JSON.stringify(row.candidateWordSpans)||
     JSON.stringify(wordSpans.map(x=>x.text))!==JSON.stringify(row.candidateWords)||
     JSON.stringify(wordSpans.flatMap(x=>[x.startUtf16,x.endUtf16]))!==JSON.stringify(row.candidateBoundariesUtf16)){
   throw new Error("Los límites de palabras no coinciden en "+row.sampleId);
  }
  if(row.offsetUnit!=="utf16-code-unit"||row.reviewStatus!=="pending-native-speaker-review"||
     row.goldStatus!=="not-gold"||row.empiricalCorpusStatus!=="not-empirical-corpus"||
     row.humanAdjudicationRequired!==true||row.regionalDifferenceClaimed!==false||row.packageIntegration!==false){
   throw new Error("Procedencia/estado no permitido en "+row.sampleId);
  }
  const group=tags.get(row.variantTag)||[];
  group.push(row);tags.set(row.variantTag,group);
 }
 if(tags.size!==registry.variantCount)throw new Error("Número de variantes incorrecto.");
 for(const [tag,group] of tags)if(group.length!==2||group[0].variantTag!==tag||group[1].variantTag!==tag)throw new Error("Se requieren dos muestras por variante: "+tag);
 return {rows:parsed,variantCount:tags.size,sampleCount:parsed.length};
}

export function buildOwnWordSegmentationDraft({registry,manifests}){
 if(!registry||registry.registryId!=="OWN-LANGUAGE-PACKS-30"||registry.requiredLanguageCount!==30||
    !Array.isArray(registry.packages)||registry.packages.length!==30)throw new Error("Registro maestro de idiomas inválido.");
 const codes=registry.packages.map(x=>x.baseLanguage);
 if(JSON.stringify(codes)!==JSON.stringify(EXPECTED_CODES))throw new Error("La lista de 30 idiomas no coincide con la lista oficial.");
 const variants=[],rows=[],seen=new Set();
 for(const entry of registry.packages){
  const code=entry.baseLanguage,manifest=manifests[code],base=BASE_PROBES[code];
  if(!manifest||manifest.baseLanguage!==code||!Array.isArray(manifest.targetVariantTags)||!base)throw new Error("Manifiesto o sondas ausentes para "+code);
  for(const tag of manifest.targetVariantTags){
   if(seen.has(tag))throw new Error("Etiqueta variante duplicada: "+tag);
   seen.add(tag);
   const scriptCodes=scriptsFor(code,tag);
   variants.push({baseLanguage:code,variantTag:tag,scriptCodes,direction:RTL.has(code)?"rtl":"ltr",
    sampleCount:2,tokenizationMode:NO_SPACE.has(code)?"script-specific-no-space-candidate":"space-delimited-unit-candidate",
    inheritedBaselineFrom:code,regionalDifferenceClaimed:false,
    reviewStatus:"pending-native-speaker-review",goldStatus:"not-gold",empiricalCorpusStatus:"not-empirical-corpus"});
   rows.push(makeRow(code,tag,0),makeRow(code,tag,1));
  }
 }
 if(variants.length!==97)throw new Error("Se esperaban 97 variantes y se encontraron "+variants.length);
 const text=rows.map(row=>JSON.stringify(row)).join("\n")+"\n";
 const bytes=Buffer.from(text,"utf8");
 const draftRegistry={
  schemaVersion:"0.1.0",registryId:"own-word-segmentation-drafts-v0.1.0-97",
  createdAt:"2026-12-01",status:"unregistered-draft",candidateFamily:"word-segmentation",
  sourcePolicy:"no-third-party-dataset-used",authorship:"assistant-generated-original-draft",
  reviewStatus:"pending-native-speaker-review",goldStatus:"not-gold",
  empiricalCorpusStatus:"not-empirical-corpus",humanAdjudicationRequired:true,
  languageCount:30,variantCount:variants.length,samplesPerVariant:2,totalSamples:rows.length,
  tokenizationModes:["space-delimited-unit-candidate","script-specific-no-space-candidate"],
  offsetUnit:"utf16-code-unit",regionalDifferenceClaimed:false,packageIntegration:false,
  gData30Effect:"none",dataFile:"samples.jsonl",dataFileByteLength:bytes.byteLength,
  dataFileSha256:createHash("sha256").update(bytes).digest("hex"),
  variants
 };
 validateWordSegmentationDraftText(text,draftRegistry,rows);
 return {text,rows,registry:draftRegistry};
}

async function main(){
 const master=JSON.parse(await readFile(resolve(DATA_ROOT,"registry.json"),"utf8"));
 const manifests={};
 for(const entry of master.packages){
  manifests[entry.baseLanguage]=JSON.parse(await readFile(resolve(DATA_ROOT,entry.manifestPath),"utf8"));
 }
 const result=buildOwnWordSegmentationDraft({registry:master,manifests});
 await mkdir(OUTPUT_ROOT,{recursive:true});
 const created=[];
 try{
  const dataPath=resolve(OUTPUT_ROOT,"samples.jsonl");
  await writeFile(dataPath,result.text,{flag:"wx"});created.push(dataPath);
  const registryPath=resolve(OUTPUT_ROOT,"registry.json");
  await writeFile(registryPath,JSON.stringify(result.registry,null,2)+"\n",{flag:"wx"});created.push(registryPath);
 }catch(error){
  await Promise.all(created.map(path=>rm(path,{force:true})));
  throw error;
 }
 process.stdout.write(JSON.stringify({status:"unregistered-draft-created",languages:result.registry.languageCount,
  variants:result.registry.variantCount,samples:result.registry.totalSamples,bytes:result.registry.dataFileByteLength,
  sha256:result.registry.dataFileSha256,gData30:result.registry.gData30Effect},null,2)+"\n");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 main().catch(error=>{
  process.stderr.write("Word segmentation draft failed: "+(error instanceof Error?error.message:String(error))+"\n");
  process.exitCode=1;
 });
}
