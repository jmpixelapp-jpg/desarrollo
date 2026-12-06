import test from "node:test";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { mkdtemp, writeFile, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { extractValidatedSentencesFromTarGz, acquireCommonVoiceMdc, buildMdcApiUrl } from "../scripts/acquire-common-voice-mdc.mjs";

function tarHeader(name,{size=0,type="0"}={}){
  const header=Buffer.alloc(512);
  header.write(name,0,100,"utf8");
  header.write("0000644\0",100,8,"ascii");
  header.write("0000000\0",108,8,"ascii");
  header.write("0000000\0",116,8,"ascii");
  header.write(size.toString(8).padStart(11,"0")+"\0",124,12,"ascii");
  header.write("00000000000\0",136,12,"ascii");
  header.fill(32,148,156);
  header[156]=type.charCodeAt(0);
  header.write("ustar\0",257,6,"ascii");
  header.write("00",263,2,"ascii");
  let checksum=0;
  for(const value of header)checksum+=value;
  header.write(checksum.toString(8).padStart(6,"0")+"\0 ",148,8,"ascii");
  return header;
}
function tarEntry(name,bytes,{type="0"}={}){
  const data=Buffer.from(bytes);
  const header=tarHeader(name,{size:data.length,type});
  const padding=Buffer.alloc((512-(data.length%512))%512);
  return Buffer.concat([header,data,padding]);
}
function buildTar(entries){
  return gzipSync(Buffer.concat([
    ...entries,
    Buffer.alloc(1024)
  ]));
}

test("extracts only the exact locale validated_sentences.tsv from a gzip TAR",async()=>{
  const directory=await mkdtemp(join(tmpdir(),"data189-tar-ok-"));
  try{
    const archive=join(directory,"source.tar.gz");
    const tsv=Buffer.from(
      "sentence_id\tsentence\tvariant\tsentence_domain\tsource\tis_used\tclips_count\n"+
      "1\tFrase validada.\tnn-NO\tgeneral\tlocal\ttrue\t2\n","utf8"
    );
    const bytes=buildTar([
      tarEntry("cv-corpus-27.0-2026-09-11/",Buffer.alloc(0),{type:"5"}),
      tarEntry("cv-corpus-27.0-2026-09-11/nn/",Buffer.alloc(0),{type:"5"}),
      tarEntry("cv-corpus-27.0-2026-09-11/nn/clips/example.mp3",Buffer.from("audio")),
      tarEntry("cv-corpus-27.0-2026-09-11/nn/validated_sentences.tsv",tsv)
    ]);
    await writeFile(archive,bytes);
    const result=await extractValidatedSentencesFromTarGz(archive,{expectedLocale:"nn-NO"});
    assert.equal(result.byteLength,tsv.length);
    assert.equal(result.sha256,(await import("node:crypto")).createHash("sha256").update(tsv).digest("hex"));
    assert.deepEqual(result.bytes,tsv);
    assert.ok(result.expandedBytes>tsv.length);
    assert.equal(result.bytes.toString("utf8").includes("example.mp3"),false);
  }finally{
    await rm(directory,{recursive:true,force:true});
  }
});

test("rejects a TAR whose validated sentence file belongs to a different locale",async()=>{
  const directory=await mkdtemp(join(tmpdir(),"data189-tar-locale-"));
  try{
    const archive=join(directory,"source.tar.gz");
    await writeFile(archive,buildTar([
      tarEntry("cv-corpus/nn/validated_sentences.tsv",Buffer.from("header\n"))
    ]));
    await assert.rejects(
      extractValidatedSentencesFromTarGz(archive,{expectedLocale:"en-US"}),
      /no se encontró un único validated_sentences.tsv/u
    );
  }finally{
    await rm(directory,{recursive:true,force:true});
  }
});

test("rejects TAR path traversal, links and checksum corruption",async()=>{
  const directory=await mkdtemp(join(tmpdir(),"data189-tar-hostile-"));
  try{
    const traversal=join(directory,"traversal.tar.gz");
    await writeFile(traversal,buildTar([
      tarEntry("../nn/validated_sentences.tsv",Buffer.from("header\n"))
    ]));
    await assert.rejects(
      extractValidatedSentencesFromTarGz(traversal,{expectedLocale:"nn-NO"}),
      /ruta insegura/u
    );

    const linked=join(directory,"linked.tar.gz");
    await writeFile(linked,buildTar([
      tarEntry("cv-corpus/nn/clips/link.mp3",Buffer.alloc(0),{type:"2"})
    ]));
    await assert.rejects(
      extractValidatedSentencesFromTarGz(linked,{expectedLocale:"nn-NO"}),
      /enlace duro\/simbólico/u
    );

    const invalid=tarHeader("cv-corpus/nn/validated_sentences.tsv",{size:1});
    invalid[0]^=1;
    const corrupt=join(directory,"corrupt.tar.gz");
    await writeFile(corrupt,gzipSync(Buffer.concat([invalid,Buffer.from("x"),Buffer.alloc(511),Buffer.alloc(1024)])));
    await assert.rejects(
      extractValidatedSentencesFromTarGz(corrupt,{expectedLocale:"nn-NO"}),
      /checksum/u
    );
  }finally{
    await rm(directory,{recursive:true,force:true});
  }
});


test("MDC API endpoints stay beneath the documented /api base path",()=>{
  assert.equal(buildMdcApiUrl("/datasets/example-id").href,"https://mozilladatacollective.com/api/datasets/example-id");
  assert.equal(buildMdcApiUrl("/datasets/example-id/metadata").href,"https://mozilladatacollective.com/api/datasets/example-id/metadata");
});


test("authenticated MDC v27 intake validates API, checksum, text-only filter and private staging end to end",async()=>{
  const directory=await mkdtemp(join(tmpdir(),"data189-api-e2e-"));
  try{
    const datasetId="cmu5ox9rt00ylmh073m7dl7ij";
    const languageTag="nn-NO";
    const datasetUrl="https://mozilladatacollective.com/datasets/"+datasetId;
    const filename="cv-corpus-27.0-nn-NO.tar.gz";
    const tsv=Buffer.from(
      "sentence_id\tsentence\tvariant\tsentence_domain\tsource\tis_used\tclips_count\n"+
      "001\tUna oración original de ejemplo.\tnn-NO\tgeneral\tlocal\ttrue\t2\n"+
      "002\tEsta fila no debe importarse.\tnn-NO\tgeneral\tlocal\tfalse\t4\n"+
      "003\tEsta fila no tiene clips.\tnn-NO\tgeneral\tlocal\ttrue\t0\n","utf8"
    );
    const archive=buildTar([
      tarEntry("cv-corpus-27.0-2026-09-11/",Buffer.alloc(0),{type:"5"}),
      tarEntry("cv-corpus-27.0-2026-09-11/nn/",Buffer.alloc(0),{type:"5"}),
      tarEntry("cv-corpus-27.0-2026-09-11/nn/clips/private-audio.mp3",Buffer.from("do-not-persist-audio")),
      tarEntry("cv-corpus-27.0-2026-09-11/nn/validated_sentences.tsv",tsv)
    ]);
    const checksum=createHash("sha256").update(archive).digest("hex");
    const details={
      id:datasetId,datasetUrl,locale:"nn-NO",
      licenseAbbreviation:"CC0-1.0",task:"ASR",
      filename,sizeBytes:archive.length,checksum,
      name:"Common Voice Scripted Speech 27.0 - Norwegian Nynorsk",
      shortDescription:"Common Voice Scripted Speech 27.0 - Norwegian Nynorsk",
      longDescription:"Common Voice Scripted Speech 27.0 - Norwegian Nynorsk"
    };
    const croissant={
      version:"27.0",inLanguage:"nn-NO",
      license:"https://creativecommons.org/publicdomain/zero/1.0/",
      url:datasetUrl
    };
    const signedUrl="https://storage.example.invalid/private-common-voice.tar.gz?signature=test";
    const download={
      downloadUrl:signedUrl,
      expiresAt:new Date(Date.now()+5*60*1000).toISOString(),
      sizeBytes:String(archive.length),
      contentType:"application/gzip",
      filename,
      checksum
    };
    const requested=[];
    const fetchImpl=async(input,init={})=>{
      const url=new URL(String(input));
      requested.push({url:url.href,method:init.method??"GET",authorization:init.headers?.Authorization??null});
      if(url.origin==="https://mozilladatacollective.com"&&url.pathname==="/api/datasets/"+datasetId){
        return new Response(JSON.stringify(details),{status:200,headers:{"content-type":"application/json"}});
      }
      if(url.origin==="https://mozilladatacollective.com"&&url.pathname==="/api/datasets/"+datasetId+"/metadata"){
        return new Response(JSON.stringify(croissant),{status:200,headers:{"content-type":"application/json"}});
      }
      if(url.origin==="https://mozilladatacollective.com"&&url.pathname==="/api/datasets/"+datasetId+"/download"&&init.method==="POST"){
        return new Response(JSON.stringify(download),{status:200,headers:{"content-type":"application/json"}});
      }
      if(url.href===signedUrl){
        assert.equal(init.headers?.Authorization,undefined,"API key must not be forwarded to the signed storage URL");
        return new Response(archive,{status:200,headers:{"content-length":String(archive.length)}});
      }
      throw new Error("Unexpected test fetch: "+url.href);
    };
    const privateRoot=join(directory,"private-training");
    const report=await acquireCommonVoiceMdc({
      datasetId,languageTag,apiKey:"unit-test-secret",
      confirmTermsAccepted:true,privateRoot,fetchImpl
    });
    assert.deepEqual(requested.map(x=>x.url),[
      "https://mozilladatacollective.com/api/datasets/"+datasetId,
      "https://mozilladatacollective.com/api/datasets/"+datasetId+"/metadata",
      "https://mozilladatacollective.com/api/datasets/"+datasetId+"/download",
      signedUrl
    ]);
    assert.equal(requested[0].authorization,"Bearer unit-test-secret");
    assert.equal(requested[1].authorization,"Bearer unit-test-secret");
    assert.equal(requested[2].authorization,"Bearer unit-test-secret");
    assert.equal(report.targetLanguageTag,"nn-NO");
    assert.equal(report.datasetLocale,"nn-NO");
    assert.equal(report.downloadedPackageSha256,checksum);
    assert.equal(report.sourceCandidateRows,3);
    assert.equal(report.rowsExcludedByProviderFlags,2);
    assert.equal(report.eligibleSentenceRows,1);
    assert.equal(report.acceptedTrainingRecords,1);
    assert.equal(report.modelBaseLanguageCount,1);
    assert.deepEqual(report.provisionallyTrainedBaseLanguages,[]);
    assert.deepEqual(report.lowVolumeBaseLanguages,["no"]);
    assert.equal(report.audioIncluded,false);
    assert.equal(report.speakerIdentifiersIncluded,false);
    assert.equal(report.demographicMetadataIncluded,false);
    assert.equal(report.packageRetained,false);
    assert.equal(report.rawTsvRetained,false);
    assert.equal(report.data30InventoryEffect,"none");
    assert.equal(report.productRuntimeIntake,false);

    const localDirectory=join(privateRoot,"mozilla-common-voice","v27.0","nn-NO");
    const files=(await readdir(localDirectory)).sort();
    assert.deepEqual(files,[
      "character-ngram-profiles.json",
      "preparation-report.json",
      "prepared-training.jsonl"
    ]);
    const prepared=await readFile(join(localDirectory,"prepared-training.jsonl"),"utf8");
    assert.match(prepared,/Una oración original de ejemplo/u);
    assert.doesNotMatch(prepared,/Esta fila no debe importarse|Esta fila no tiene clips|private-audio/u);
    const reportJson=await readFile(join(localDirectory,"preparation-report.json"),"utf8");
    assert.doesNotMatch(reportJson,/Una oración original de ejemplo|private-audio|sourceRecordId|textSha256/u);
    assert.match(reportJson,/"sentence_id"/u,"the report may name excluded fields, but must not contain sentence IDs or source text");
    assert.equal(buildMdcApiUrl("/datasets/"+datasetId).pathname,"/api/datasets/"+datasetId);
  }finally{
    await rm(directory,{recursive:true,force:true});
  }
});
