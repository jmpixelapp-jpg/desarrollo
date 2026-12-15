import test from "node:test";
import assert from "node:assert/strict";
import { chmod, mkdtemp, mkdir, rm, writeFile, stat, symlink } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  resolvePrivateNarrativeCorpusFile,
  preparePrivateNarrativeArtifactDirectory
} from "../scripts/narrative-neural-private-storage.mjs";

test("accepts a restricted external package only outside the repository", async t => {
  const root = await mkdtemp(join(tmpdir(), "comprension30-private-root-"));
  const external = await mkdtemp(join(tmpdir(), "comprension30-private-data-"));
  t.after(async () => { await rm(root,{recursive:true,force:true}); await rm(external,{recursive:true,force:true}); });
  const file = join(external,"package.jsonl");
  await writeFile(file,'{"private":true}\n',{mode:0o600});
  const resolved = await resolvePrivateNarrativeCorpusFile(file,root);
  assert.equal(resolved,file);
  await assert.rejects(resolvePrivateNarrativeCorpusFile(root,root),/fuera del repositorio/u);
});

test("rejects external package files with group or world permissions", async t => {
  const root = await mkdtemp(join(tmpdir(), "comprension30-private-root-"));
  const external = await mkdtemp(join(tmpdir(), "comprension30-private-data-"));
  t.after(async () => { await rm(root,{recursive:true,force:true}); await rm(external,{recursive:true,force:true}); });
  const file = join(external,"package.jsonl");
  await writeFile(file,'{"private":true}\n',{mode:0o600});
  if (process.platform !== "win32") {
    await chmod(file,0o644);
    await assert.rejects(resolvePrivateNarrativeCorpusFile(file,root),/permisos privados/u);
  }
});

test("creates a 0700 artifact directory outside the repository", async t => {
  const root = await mkdtemp(join(tmpdir(), "comprension30-private-root-"));
  const external = await mkdtemp(join(tmpdir(), "comprension30-private-output-"));
  t.after(async () => { await rm(root,{recursive:true,force:true}); await rm(external,{recursive:true,force:true}); });
  const output = join(external,"checkpoints");
  const resolved = await preparePrivateNarrativeArtifactDirectory(output,root);
  assert.equal(resolved,output);
  const metadata = await stat(output);
  assert.equal(metadata.isDirectory(),true);
  if (process.platform !== "win32") assert.equal(metadata.mode & 0o077,0);
  await assert.rejects(preparePrivateNarrativeArtifactDirectory(join(root,"artifacts"),root),/fuera del repositorio/u);
});


test("rejects a symlink as the private artifact directory", async t => {
  if (process.platform === "win32") return t.skip("Symlink permissions vary on Windows.");
  const root = await mkdtemp(join(tmpdir(), "comprension30-private-root-"));
  const external = await mkdtemp(join(tmpdir(), "comprension30-private-output-"));
  t.after(async () => { await rm(root,{recursive:true,force:true}); await rm(external,{recursive:true,force:true}); });
  const target = join(external,"real-checkpoints");
  const link = join(external,"linked-checkpoints");
  await mkdir(target,{mode:0o700});
  await symlink(target,link,"dir");
  await assert.rejects(preparePrivateNarrativeArtifactDirectory(link,root),/directorio real, no un enlace simbólico/u);
});
