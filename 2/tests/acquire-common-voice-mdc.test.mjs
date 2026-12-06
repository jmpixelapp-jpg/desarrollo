import test from "node:test";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { extractValidatedSentencesFromTarGz } from "../scripts/acquire-common-voice-mdc.mjs";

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
