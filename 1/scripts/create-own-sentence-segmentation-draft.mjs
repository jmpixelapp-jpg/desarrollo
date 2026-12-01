#!/usr/bin/env node
/**
 * Produce candidate sentence-boundary probes for every declared BCP 47 tag.
 * All text and boundaries are AI-authored drafts, never gold or empirical data.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AREA_ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const DATA_ROOT=resolve(AREA_ROOT,"data/own-language-packs");
const OUTPUT_ROOT=resolve(DATA_ROOT,"drafts/sentence-segmentation-97-v0.1.0");
const EXPECTED_CODES=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const RTL=new Set(["ar","ur","fa","he"]);
const SCRIPT_BY_LANGUAGE={
 en:["Latn"],zh:["Hans"],es:["Latn"],fr:["Latn"],de:["Latn"],ru:["Cyrl"],ja:["Hani","Hira","Kana"],
 pt:["Latn"],it:["Latn"],ar:["Arab"],ko:["Hang"],nl:["Latn"],hi:["Deva"],bn:["Beng"],ur:["Arab"],
 tr:["Latn"],pl:["Latn"],sv:["Latn"],fa:["Arab"],id:["Latn"],vi:["Latn"],el:["Grek"],he:["Hebr"],
 uk:["Cyrl"],ro:["Latn"],cs:["Latn"],th:["Thai"],da:["Latn"],no:["Latn"],ta:["Taml"]
};
const TEXT={
 en:[["The lantern flickered beside the old bridge.","Mara left a blue notebook near the window."],["Rain reached the empty courtyard.","A small bird waited under the roof."]],
 zh:[["雨停了，小猫走到窗边。","她把蓝色的笔记本放在窗边。"],["夜色渐深，桥上的灯亮了。","远处传来一阵轻轻的钟声。"]],
 es:[["La lámpara tembló junto al puente antiguo.","Mara dejó un cuaderno azul cerca de la ventana."],["La lluvia cubrió el patio vacío.","Un pájaro pequeño esperó bajo el techo."]],
 fr:[["La lampe vacilla près du vieux pont.","Mara a laissé un carnet bleu près de la fenêtre."],["La pluie a couvert la cour vide.","Un petit oiseau attendait sous le toit."]],
 de:[["Die Lampe flackerte neben der alten Brücke.","Mara legte ein blaues Heft ans Fenster."],["Der Regen erreichte den leeren Hof.","Ein kleiner Vogel wartete unter dem Dach."]],
 ru:[["Фонарь мигнул у старого моста.","Мара оставила синюю тетрадь возле окна."],["Дождь накрыл пустой двор.","Маленькая птица ждала под крышей."]],
 ja:[["古い橋のそばで灯りが揺れた。","マラは青いノートを窓辺に置いた。"],["雨が止んだ。","小さな鳥が屋根の下で待っていた。"]],
 pt:[["A lanterna piscou perto da ponte antiga.","Mara deixou um caderno azul perto da janela."],["A chuva cobriu o pátio vazio.","Um pássaro pequeno esperou sob o telhado."]],
 it:[["La lanterna tremolò vicino al vecchio ponte.","Mara lasciò un quaderno blu vicino alla finestra."],["La pioggia raggiunse il cortile vuoto.","Un piccolo uccello attese sotto il tetto."]],
 ar:[["ارتجف المصباح قرب الجسر القديم.","تركت مارا دفترا أزرق قرب النافذة."],["غطى المطر الساحة الفارغة.","انتظر طائر صغير تحت السقف."]],
 ko:[["오래된 다리 옆에서 등불이 흔들렸다.","마라는 파란 공책을 창가에 두었다."],["비가 빈 마당을 적셨다.","작은 새 한 마리가 지붕 아래에서 기다렸다."]],
 nl:[["De lantaarn flikkerde naast de oude brug.","Mara legde een blauw schrift bij het raam."],["De regen bereikte de lege binnenplaats.","Een kleine vogel wachtte onder het dak."]],
 hi:[["पुराने पुल के पास दीपक टिमटिमाया।","मारा ने खिड़की के पास नीली कॉपी रखी।"],["बारिश खाली आँगन तक पहुँची।","एक छोटा पक्षी छत के नीचे रुका।"]],
 bn:[["পুরোনো সেতুর পাশে প্রদীপটি জ্বলে উঠল।","মারা জানালার কাছে নীল খাতা রাখল।"],["বৃষ্টি খালি উঠোনে এসে পড়ল।","একটি ছোট পাখি ছাদের নিচে অপেক্ষা করল।"]],
 ur:[["پرانے پل کے پاس چراغ لرز اٹھا۔","مارا نے نیلی کاپی کھڑکی کے پاس رکھی۔"],["بارش خالی صحن تک پہنچی۔","ایک چھوٹا پرندہ چھت کے نیچے انتظار کرتا رہا۔"]],
 tr:[["Eski köprünün yanında fener titredi.","Mara mavi defteri pencerenin yanına bıraktı."],["Yağmur boş avluya ulaştı.","Küçük bir kuş çatının altında bekledi."]],
 pl:[["Latarnia zamigotała obok starego mostu.","Mara zostawiła niebieski notes przy oknie."],["Deszcz dotarł na pusty dziedziniec.","Mały ptak czekał pod dachem."]],
 sv:[["Lyktan fladdrade bredvid den gamla bron.","Mara lämnade en blå anteckningsbok vid fönstret."],["Regnet nådde den tomma gården.","En liten fågel väntade under taket."]],
 fa:[["چراغ کنار پل قدیمی لرزید۔","مارا دفتر آبی را کنار پنجره گذاشت۔"],["باران به حیاط خالی رسید۔","پرنده کوچکی زیر سقف منتظر ماند۔"]],
 id:[["Lentera berkedip di dekat jembatan tua.","Mara meletakkan buku catatan biru dekat jendela."],["Hujan mencapai halaman yang kosong.","Seekor burung kecil menunggu di bawah atap."]],
 vi:[["Chiếc đèn lay động bên cây cầu cũ.","Mara đặt quyển sổ màu xanh gần cửa sổ."],["Cơn mưa phủ kín sân vắng.","Một con chim nhỏ chờ dưới mái nhà."]],
 el:[["Το φανάρι τρεμόπαιξε δίπλα στην παλιά γέφυρα.","Η Μάρα άφησε ένα μπλε τετράδιο κοντά στο παράθυρο."],["Η βροχή έφτασε στην άδεια αυλή.","Ένα μικρό πουλί περίμενε κάτω από τη στέγη."]],
 he:[["הפנס הבהב ליד הגשר הישן.","מארה הניחה מחברת כחולה ליד החלון."],["הגשם הגיע לחצר הריקה.","ציפור קטנה חיכתה מתחת לגג."]],
 uk:[["Ліхтар мигнув біля старого мосту.","Мара залишила синій зошит біля вікна."],["Дощ дістався порожнього подвір'я.","Маленький птах чекав під дахом."]],
 ro:[["Felinarul a pâlpâit lângă podul vechi.","Mara a lăsat un caiet albastru lângă fereastră."],["Ploaia a ajuns în curtea goală.","O pasăre mică aștepta sub acoperiș."]],
 cs:[["Lucerna zablikala vedle starého mostu.","Mara položila modrý sešit k oknu."],["Déšť dorazil na prázdný dvůr.","Malý pták čekal pod střechou."]],
 th:[["โคมไฟส่องสว่างข้างสะพานเก่า","มาราวางสมุดสีน้ำเงินไว้ใกล้หน้าต่าง"],["ฝนตกลงบนลานที่ว่างเปล่า","นกตัวเล็กรออยู่ใต้หลังคา"]],
 da:[["Lygten flimrede ved den gamle bro.","Mara lagde en blå notesbog ved vinduet."],["Regnen nåede den tomme gård.","En lille fugl ventede under taget."]],
 no:[["Lykten blinket ved den gamle brua.","Mara la en blå notatbok ved vinduet."],["Regnet nådde den tomme gården.","En liten fugl ventet under taket."]],
 ta:[["பழைய பாலத்தின் அருகே விளக்கு மின்னியது.","மாரா நீலக் குறிப்பேட்டை ஜன்னலருகே வைத்தாள்."],["மழை காலியான முற்றத்தை அடைந்தது.","ஒரு சிறிய பறவை கூரையின் கீழ் காத்திருந்தது."]]
};
const HANT=[
 [["雨停了，小貓走到窗邊。","她把藍色的筆記本放在窗邊。"],["夜色漸深，橋上的燈亮了。","遠處傳來一陣輕輕的鐘聲。"]]
];
function scriptsForWritingSystem(tag){return (tag==="zh-Hant"||tag.startsWith("zh-Hant-")||tag==="zh-TW"||tag==="zh-HK")?"Hant":"Hans";}
function scriptsFor(code,tag){
 if(code==="zh")return ["Hani"];
 return SCRIPT_BY_LANGUAGE[code];
}
function joinerFor(code){return code==="zh"||code==="ja"?"":" ";}
function makeSample(code,tag,index){
 const pairs=code==="zh"&&scriptsForWritingSystem(tag)==="Hant"?HANT[0]:TEXT[code];
 const sentences=pairs[index];
 const joiner=joinerFor(code);
 const segments=[];
 let offset=0;
 for(let i=0;i<sentences.length;i++){
  const sentence=sentences[i];
  if(!sentence)throw new Error("Oración vacía: "+tag);
  const start=offset;offset+=sentence.length;
  segments.push({kind:"sentence",index:i,startUtf16:start,endUtf16:offset,text:sentence});
  if(i===0&&joiner){
   const separatorStart=offset;offset+=joiner.length;
   segments.push({kind:"separator",startUtf16:separatorStart,endUtf16:offset,text:joiner});
  }
 }
 const text=segments.map(segment=>segment.text).join("");
 const sentenceSpans=segments.filter(segment=>segment.kind==="sentence").map(segment=>({
  index:segment.index,startUtf16:segment.startUtf16,endUtf16:segment.endUtf16,text:segment.text
 }));
 return {
  schemaVersion:"0.1.0",sampleId:tag+"-sentence-"+String(index+1).padStart(3,"0"),
  baseLanguage:code,languageTag:code,variantTag:tag,scriptCodes:scriptsFor(code,tag),...(code==="zh"?{writingSystem:scriptsForWritingSystem(tag)}:{}),
  direction:RTL.has(code)?"rtl":"ltr",sampleKind:index===0?"short-narrative":"short-observation",
  text,segments,candidateSentenceSpans:sentenceSpans,
  candidateSentenceBoundariesUtf16:sentenceSpans.slice(0,-1).map(span=>({
   afterUtf16:span.endUtf16,beforeUtf16:sentenceSpans[sentenceSpans.indexOf(span)+1].startUtf16,
   separator:text.slice(span.endUtf16,sentenceSpans[sentenceSpans.indexOf(span)+1].startUtf16)
  })),
  sentenceBoundaryMethod:"assistant-authored-manual-boundary-candidate",
  sentenceBoundaryReviewStatus:"pending-native-speaker-review",
  regionalDifferenceClaimed:false,authorship:"assistant-generated-original-draft",
  sourcePolicy:"no-third-party-dataset-used",reviewStatus:"pending-native-speaker-review",
  goldStatus:"not-gold",empiricalCorpusStatus:"not-empirical-corpus",
  humanAdjudicationRequired:true,packageIntegration:false
 };
}
export function buildOwnSentenceSegmentationDraft({registry,manifests}){
 if(!registry||registry.registryId!=="OWN-LANGUAGE-PACKS-30"||registry.requiredLanguageCount!==30||
    !Array.isArray(registry.packages)||registry.packages.length!==30)throw new Error("Registro maestro inválido.");
 const codes=registry.packages.map(item=>item.baseLanguage);
 if(JSON.stringify(codes)!==JSON.stringify(EXPECTED_CODES))throw new Error("Lista de idiomas no coincide con el orden oficial.");
 const variants=[],rows=[],seen=new Set();
 for(const entry of registry.packages){
  const code=entry.baseLanguage,manifest=manifests[code];
  if(!manifest||manifest.baseLanguage!==code||!Array.isArray(manifest.targetVariantTags)||!TEXT[code]){
   throw new Error("Manifiesto o textos originales ausentes para "+code);
  }
  for(const tag of manifest.targetVariantTags){
   if(seen.has(tag))throw new Error("Variante duplicada: "+tag);
   seen.add(tag);
   const scripts=scriptsFor(code,tag);
   variants.push({baseLanguage:code,variantTag:tag,scriptCodes:scripts,...(code==="zh"?{writingSystem:scriptsForWritingSystem(tag)}:{}),direction:RTL.has(code)?"rtl":"ltr", 
    sampleCount:2,sentenceCountPerSample:2,separator:joinerFor(code),
    inheritedBaselineFrom:code,regionalDifferenceClaimed:false,
    reviewStatus:"pending-native-speaker-review",goldStatus:"not-gold",empiricalCorpusStatus:"not-empirical-corpus"});
   rows.push(makeSample(code,tag,0),makeSample(code,tag,1));
  }
 }
 if(variants.length!==97||rows.length!==194)throw new Error("Cobertura esperada: 97 variantes/194 muestras.");
 const text=rows.map(row=>JSON.stringify(row)).join("\n")+"\n";
 const bytes=Buffer.from(text,"utf8");
 const outputRegistry={
  schemaVersion:"0.1.0",registryId:"own-sentence-segmentation-drafts-v0.1.0-97",
  createdAt:"2026-12-01",status:"unregistered-draft",candidateFamily:"sentence-segmentation",
  sourcePolicy:"no-third-party-dataset-used",authorship:"assistant-generated-original-draft",
  reviewStatus:"pending-native-speaker-review",goldStatus:"not-gold",empiricalCorpusStatus:"not-empirical-corpus",
  humanAdjudicationRequired:true,languageCount:30,variantCount:97,samplesPerVariant:2,
  sentencesPerSample:2,totalSamples:194,totalCandidateSentenceSpans:388,
  separatorPolicy:"Whitespace is preserved as its own segment when present; Chinese/Japanese sentence-final punctuation separates spans without inserted spaces; Thai boundaries are explicitly candidate-only.",
  regionalDifferenceClaimed:false,packageIntegration:false,gData30Effect:"none",
  dataFile:"samples.jsonl",dataFileByteLength:bytes.byteLength,
  variants
 };
 validateOwnSentenceSegmentationDraft(text,outputRegistry,rows);
 return {text,rows,registry:outputRegistry};
}
export function validateOwnSentenceSegmentationDraft(text,registry,expectedRows){
 if(typeof text!=="string"||!registry||!Array.isArray(expectedRows))throw new Error("Entrada inválida.");
 if(registry.registryId!=="own-sentence-segmentation-drafts-v0.1.0-97"||
    registry.status!=="unregistered-draft"||registry.candidateFamily!=="sentence-segmentation"||
    registry.authorship!=="assistant-generated-original-draft"||
    registry.reviewStatus!=="pending-native-speaker-review"||registry.goldStatus!=="not-gold"||
    registry.empiricalCorpusStatus!=="not-empirical-corpus"||registry.packageIntegration!==false||
    registry.gData30Effect!=="none")throw new Error("El registro debe preservar el estado de borrador.");
 const lines=text.split("\n");
 if(lines.at(-1)!=="")throw new Error("JSONL debe terminar en LF.");
 lines.pop();
 if(lines.length!==expectedRows.length||lines.length!==registry.totalSamples)throw new Error("Conteo de muestras incorrecto.");
 const parsed=lines.map((line,i)=>{try{return JSON.parse(line);}catch{throw new Error("JSONL inválido en línea "+(i+1));}});
 if(JSON.stringify(parsed)!==JSON.stringify(expectedRows))throw new Error("El JSONL no coincide con las muestras esperadas.");
 const ids=new Set(),tags=new Map();
 for(const row of parsed){
  if(ids.has(row.sampleId))throw new Error("sampleId duplicado: "+row.sampleId);
  ids.add(row.sampleId);
  if(!Array.isArray(row.segments)||!Array.isArray(row.candidateSentenceSpans)||row.candidateSentenceSpans.length!==2)throw new Error("Se requieren dos spans por muestra: "+row.sampleId);
  let offset=0;const reconstructed=[];const spans=[];
  for(const segment of row.segments){
   if(!["sentence","separator"].includes(segment.kind)||typeof segment.text!=="string"||!segment.text||
      segment.startUtf16!==offset||segment.endUtf16!==offset+segment.text.length)throw new Error("Segmento no contiguo o offset UTF-16 inválido: "+row.sampleId);
   reconstructed.push(segment.text);
   if(segment.kind==="sentence")spans.push({index:segment.index,startUtf16:segment.startUtf16,endUtf16:segment.endUtf16,text:segment.text});
   offset=segment.endUtf16;
  }
  if(reconstructed.join("")!==row.text||offset!==row.text.length)throw new Error("Los segmentos no reconstruyen el texto: "+row.sampleId);
  if(JSON.stringify(spans)!==JSON.stringify(row.candidateSentenceSpans))throw new Error("Los spans no coinciden: "+row.sampleId);
  if(row.candidateSentenceBoundariesUtf16.length!==1||
     row.candidateSentenceBoundariesUtf16[0].afterUtf16!==spans[0].endUtf16||
     row.candidateSentenceBoundariesUtf16[0].beforeUtf16!==spans[1].startUtf16||
     row.candidateSentenceBoundariesUtf16[0].separator!==row.text.slice(spans[0].endUtf16,spans[1].startUtf16))throw new Error("La frontera propuesta no coincide: "+row.sampleId);
  if(row.sentenceBoundaryMethod!=="assistant-authored-manual-boundary-candidate"||
     row.sentenceBoundaryReviewStatus!=="pending-native-speaker-review"||
     row.reviewStatus!=="pending-native-speaker-review"||row.goldStatus!=="not-gold"||
     row.empiricalCorpusStatus!=="not-empirical-corpus"||row.humanAdjudicationRequired!==true||
     row.regionalDifferenceClaimed!==false||row.packageIntegration!==false)throw new Error("Procedencia/estado incorrecto: "+row.sampleId);
  const group=tags.get(row.variantTag)||[];group.push(row);tags.set(row.variantTag,group);
 }
 if(tags.size!==registry.variantCount)throw new Error("Conteo de variantes incorrecto.");
 for(const [tag,group] of tags)if(group.length!==2)throw new Error("Se requieren dos muestras por variante: "+tag);
 return {variantCount:tags.size,sampleCount:parsed.length,sentenceSpanCount:parsed.reduce((sum,row)=>sum+row.candidateSentenceSpans.length,0)};
}
async function main(){
 const registry=JSON.parse(await readFile(resolve(DATA_ROOT,"registry.json"),"utf8"));
 const manifests={};
 for(const entry of registry.packages)manifests[entry.baseLanguage]=JSON.parse(await readFile(resolve(DATA_ROOT,entry.manifestPath),"utf8"));
 const result=buildOwnSentenceSegmentationDraft({registry,manifests});
 await mkdir(OUTPUT_ROOT,{recursive:true});const created=[];
 try{
  const dataPath=resolve(OUTPUT_ROOT,"samples.jsonl");await writeFile(dataPath,result.text,{flag:"wx"});created.push(dataPath);
  const indexPath=resolve(OUTPUT_ROOT,"registry.json");await writeFile(indexPath,JSON.stringify(result.registry,null,2)+"\n",{flag:"wx"});created.push(indexPath);
 }catch(error){await Promise.all(created.map(path=>rm(path,{force:true})));throw error;}
 process.stdout.write(JSON.stringify({status:"unregistered-draft-created",languages:30,variants:97,samples:194,sentenceSpans:388,bytes:result.registry.dataFileByteLength},null,2)+"\n");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 main().catch(error=>{process.stderr.write("Sentence segmentation draft failed: "+(error instanceof Error?error.message:String(error))+"\n");process.exitCode=1;});
}
