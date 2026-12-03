import { readdir, readFile } from "node:fs/promises";
import { dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = resolve(ROOT, "src");
const TRAINER = resolve(ROOT, "scripts/train-character-ngram-profiles.mjs");
const HOST_NORMALIZATION_CALL = new RegExp("\\\\.normalize\\\\s*\\\\(|\\\\.toLocaleLowerCase\\\\s*\\\\(", "u");
const violations = [];

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(fullPath);
    } else if (entry.isFile() && entry.name.endsWith(".ts")) {
      const content = await readFile(fullPath, "utf8");
      const lines = content.split(/\\r?\\n/u);
      for (let index = 0; index < lines.length; index++) {
        if (HOST_NORMALIZATION_CALL.test(lines[index])) {
          violations.push({ file: relative(ROOT, fullPath), line: index + 1, text: lines[index].trim() });
        }
      }
    }
  }
}

await walk(SOURCE);
const trainer = await readFile(TRAINER, "utf8");
for (const [index, line] of trainer.split(/\\r?\\n/u).entries()) {
  if (HOST_NORMALIZATION_CALL.test(line)) {
    violations.push({ file: relative(ROOT, TRAINER), line: index + 1, text: line.trim() });
  }
}
if (violations.length) {
  for (const item of violations) process.stderr.write(
    item.file + ":" + item.line + ": transformación dependiente del host: " + item.text + "\\n"
  );
  process.exitCode = 1;
} else {
  process.stdout.write("Unicode normalization audit: no host .normalize() or .toLocaleLowerCase() calls in production TypeScript or n-gram training.\\n");
}
