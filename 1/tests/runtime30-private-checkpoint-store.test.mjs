import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,rm,writeFile} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  encryptRuntime30Checkpoint,
  decryptRuntime30Checkpoint,
  pullRuntime30Checkpoint,
  pushRuntime30Checkpoint
} from "../scripts/runtime30-private-checkpoint-store.mjs";

const key=Buffer.alloc(32,7).toString("base64");
const payload=JSON.stringify({schema:"private-test",weights:[0.1,0.2],sourceLedger:["source-a"]});
const temp=await mkdtemp(path.join(os.tmpdir(),"runtime30-encrypted-store-"));
test("encrypts and authenticates private checkpoints with AES-256-GCM",()=>{
  const encrypted=encryptRuntime30Checkpoint(payload,key);
  assert.equal(encrypted.includes("private-test"),false);
  assert.deepEqual(JSON.parse(decryptRuntime30Checkpoint(encrypted,key)),JSON.parse(payload));
  assert.throws(()=>decryptRuntime30Checkpoint(encrypted,Buffer.alloc(32,8).toString("base64")),/authentication failed/u);
  const tampered=JSON.parse(encrypted);
  tampered.ciphertext=tampered.ciphertext.slice(0,-4)+"AAAA";
  assert.throws(()=>decryptRuntime30Checkpoint(JSON.stringify(tampered),key),/digest mismatch/u);
});
test("pulls an authenticated encrypted object into a private file and treats 404 as first run",async()=>{
  const outputPath=path.join(temp,"restored.json");
  const encrypted=encryptRuntime30Checkpoint(payload,key);
  const missing=await pullRuntime30Checkpoint({
    url:"https://private.example/checkpoint",token:"token-value-that-is-long-enough",key,outputPath,
    fetchImpl:async()=>new Response(null,{status:404})
  });
  assert.deepEqual(missing,{found:false});
  const pulled=await pullRuntime30Checkpoint({
    url:"https://private.example/checkpoint",token:"token-value-that-is-long-enough",key,outputPath,
    fetchImpl:async(_url,init)=>{
      assert.equal(init.method,"GET");
      assert.equal(init.headers.authorization,"Bearer token-value-that-is-long-enough");
      return new Response(encrypted,{status:200});
    }
  });
  assert.equal(pulled.found,true);
  assert.deepEqual(JSON.parse(await readFile(outputPath,"utf8")),JSON.parse(payload));
});
test("pushes only authenticated ciphertext to the configured HTTPS endpoint",async()=>{
  const inputPath=path.join(temp,"checkpoint.json");
  await writeFile(inputPath,payload,{mode:0o600});
  let uploaded="";
  const result=await pushRuntime30Checkpoint({
    url:"https://private.example/checkpoint",token:"token-value-that-is-long-enough",key,inputPath,
    fetchImpl:async(_url,init)=>{
      assert.equal(init.method,"PUT");
      assert.equal(init.headers.authorization,"Bearer token-value-that-is-long-enough");
      uploaded=init.body;
      return new Response(null,{status:204});
    }
  });
  assert.equal(result.uploaded,true);
  assert.equal(uploaded.includes("private-test"),false);
  assert.deepEqual(JSON.parse(decryptRuntime30Checkpoint(uploaded,key)),JSON.parse(payload));
});
test("stores only encrypted checkpoint blobs in a separate private GitHub repository",async()=>{
  const inputPath=path.join(temp,"github-checkpoint.json");
  const outputPath=path.join(temp,"github-restored.json");
  await writeFile(inputPath,payload,{mode:0o600});
  const url="https://api.github.com/repos/owner/runtime30-private-checkpoints/contents/runtime30/checkpoint-bundle.json";
  let putBody;
  const pushed=await pushRuntime30Checkpoint({
    url,token:"github-fine-grained-token-with-sufficient-length",key,inputPath,
    fetchImpl:async(url,init)=>{
      if(init.method==="GET"&&url==="https://api.github.com/repos/owner/runtime30-private-checkpoints"){
        return new Response(JSON.stringify({private:true}),{status:200});
      }
      if(init.method==="GET")return new Response(JSON.stringify({sha:"existing-blob-sha"}),{status:200});
      assert.equal(init.method,"PUT");
      assert.equal(init.headers.accept,"application/vnd.github+json");
      putBody=JSON.parse(init.body);
      assert.equal(putBody.sha,"existing-blob-sha");
      assert.equal(putBody.branch,"main");
      return new Response(JSON.stringify({content:{sha:"new-blob-sha"}}),{status:200});
    }
  });
  assert.equal(pushed.uploaded,true);
  const storedEnvelope=Buffer.from(putBody.content,"base64").toString("utf8");
  assert.equal(storedEnvelope.includes("private-test"),false);
  const restored=await pullRuntime30Checkpoint({
    url,token:"github-fine-grained-token-with-sufficient-length",key,outputPath,
    fetchImpl:async(url,init)=>{
      assert.equal(init.method,"GET");
      if(url==="https://api.github.com/repos/owner/runtime30-private-checkpoints"){
        return new Response(JSON.stringify({private:true}),{status:200});
      }
      assert.equal(init.headers.accept,"application/vnd.github.raw+json");
      return new Response(storedEnvelope,{status:200});
    }
  });
  assert.equal(restored.found,true);
  assert.deepEqual(JSON.parse(await readFile(outputPath,"utf8")),JSON.parse(payload));
});
test("refuses GitHub checkpoint transfers unless repository metadata confirms private visibility",async()=>{
  let contentRequests=0;
  await assert.rejects(()=>pullRuntime30Checkpoint({
    url:"https://api.github.com/repos/owner/public-checkpoints/contents/runtime30/checkpoint.json",
    token:"github-fine-grained-token-with-sufficient-length",key,
    outputPath:path.join(temp,"must-not-exist.json"),
    fetchImpl:async(url,init)=>{
      assert.equal(init.method,"GET");
      if(url==="https://api.github.com/repos/owner/public-checkpoints"){
        return new Response(JSON.stringify({private:false}),{status:200});
      }
      contentRequests++;
      return new Response("should not be fetched",{status:200});
    }
  }),/must be verified private/u);
  assert.equal(contentRequests,0);
});

test("rejects non-HTTPS endpoints, malformed keys and repository-local plaintext paths",async()=>{
  assert.throws(()=>encryptRuntime30Checkpoint(payload,Buffer.alloc(16).toString("base64")),/exactly 32 random bytes/u);
  await assert.rejects(()=>pullRuntime30Checkpoint({
    url:"http://private.example/checkpoint",token:"token-value-that-is-long-enough",key,
    outputPath:path.join(temp,"not-written.json")
  }),/requires HTTPS/u);
  await assert.rejects(()=>pullRuntime30Checkpoint({
    url:"https://private.example/checkpoint",token:"token-value-that-is-long-enough",key,
    outputPath:path.resolve("1/private-checkpoint.json"),
    fetchImpl:async()=>new Response(encryptRuntime30Checkpoint(payload,key),{status:200})
  }),/outside the Git repository/u);
});
test("removes private test files",async()=>{await rm(temp,{recursive:true,force:true});});
