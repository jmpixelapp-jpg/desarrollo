import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const areaRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const sourceRoot = join(areaRoot, "src");
const sourceExtensions = new Set([".ts", ".js", ".mjs", ".cjs"]);
const importPattern = /(?:\bfrom\s*|\bimport\s*\(|\bimport\s*|\brequire\s*\()\s*["']([^"']+)["']/gu;

function extractImportSpecifiers(source) {
  return [...source.matchAll(importPattern)].map(match => match[1]);
}

async function collectSourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const absolute = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectSourceFiles(absolute));
    else if (entry.isFile() && sourceExtensions.has(entry.name.slice(entry.name.lastIndexOf(".")))) {
      files.push(absolute);
    }
  }
  return files;
}

test("el detector reconoce imports estáticos, re-exports, dinámicos y CommonJS", () => {
  const source = [
    'import "third-party-a";',
    'import value from "third-party-b";',
    'export { value } from "third-party-c";',
    'const loaded = import("third-party-d");',
    'const required = require("third-party-e");',
    'import own from "./own.js";',
    'import native from "node:fs";'
  ].join("\\n");
  assert.deepEqual(extractImportSpecifiers(source), [
    "third-party-a", "third-party-b", "third-party-c",
    "third-party-d", "third-party-e", "./own.js", "node:fs"
  ]);
});

test("el código funcional de Área 3 no importa paquetes ni módulos externos", async () => {
  const files = await collectSourceFiles(sourceRoot);
  assert.ok(files.length > 0, "Debe existir código fuente que auditar.");

  const violations = [];
  for (const file of files) {
    const source = await readFile(file, "utf8");
    for (const match of source.matchAll(importPattern)) {
      const specifier = match[1];
      if (!specifier.startsWith("./") &&
          !specifier.startsWith("../") &&
          !specifier.startsWith("node:")) {
        violations.push(relative(areaRoot, file) + " -> " + specifier);
      }
    }
  }

  assert.deepEqual(
    violations,
    [],
    "Dependencias funcionales externas prohibidas detectadas. Usa módulos propios relativos o APIs nativas explícitas de Node.js:\n" +
      violations.join("\n")
  );
});
