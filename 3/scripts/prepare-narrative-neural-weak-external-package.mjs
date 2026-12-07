#!/usr/bin/env node
import { readFile, writeFile, mkdir, realpath, stat } from "node:fs/promises";
import { dirname, relative, resolve, sep, isAbsolute as pathIsAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { prepareNarrativeNeuralWeakExternalPackage } from "../dist/index.js";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
async function assertOutsideRepository(filename, label) {
  const absolute = resolve(filename);
  const repositoryRealPath = await realpath(REPO_ROOT);
  let ancestor = dirname(absolute);
  let canonicalTarget;
  while (true) {
    try {
      const realAncestor = await realpath(ancestor);
      canonicalTarget = resolve(realAncestor, relative(ancestor, absolute));
      break;
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
      const parent = dirname(ancestor);
      if (parent === ancestor) throw error;
      ancestor = parent;
    }
  }
  const rel = relative(repositoryRealPath, canonicalTarget);
  const inside = rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !pathIsAbsolute(rel));
  if (inside) throw new TypeError(label + " debe guardarse fuera del repositorio.");
  return absolute;
}

export async function preparePrivateWeakPackage(inputPath, outputPath, reportPath, generatedAt) {
  if (![inputPath, outputPath, reportPath].every(value => typeof value === "string" && value.trim())) {
    throw new TypeError("Se requieren rutas de entrada, paquete de salida e informe privado.");
  }
  if (resolve(outputPath) === resolve(reportPath) || resolve(inputPath) === resolve(outputPath)) {
    throw new TypeError("Las rutas de corpus y artefactos deben ser distintas.");
  }
  const input = await assertOutsideRepository(inputPath, "El paquete fuente");
  const output = await assertOutsideRepository(outputPath, "El paquete débil");
  const reportFile = await assertOutsideRepository(reportPath, "El informe débil");
  if (new Set([input, output, reportFile]).size !== 3) {
    throw new TypeError("La entrada, el paquete débil y el informe deben usar rutas distintas.");
  }
  const inputStat = await stat(input);
  if (!inputStat.isFile() || inputStat.size < 2 || inputStat.size > 512 * 1024 * 1024) {
    throw new RangeError("El paquete de fragmentos privados debe ser un archivo de hasta 512 MiB.");
  }
  const raw = await readFile(input, "utf8");
  const fragments = raw.split(/\r?\n/u).filter(line => line.trim()).map((line, index) => {
    try { return JSON.parse(line); }
    catch { throw new SyntaxError("JSONL inválido en la línea " + (index + 1) + "."); }
  });
  const prepared = prepareNarrativeNeuralWeakExternalPackage(fragments, generatedAt);
  await mkdir(dirname(output), { recursive: true, mode: 0o700 });
  await mkdir(dirname(reportFile), { recursive: true, mode: 0o700 });
  const jsonl = prepared.examples.map(example => JSON.stringify(example)).join("\n") + "\n";
  await writeFile(output, jsonl, { encoding: "utf8", mode: 0o600, flag: "wx" });
  await writeFile(reportFile, JSON.stringify(prepared.report, null, 2) + "\\n", {
    encoding: "utf8", mode: 0o600, flag: "wx"
  });
  return prepared.report;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [inputPath, outputPath, reportPath] = process.argv.slice(2);
  const generatedAt = process.env.COMPRENSION30_GENERATED_AT ?? new Date().toISOString().slice(0, 10);
  const report = await preparePrivateWeakPackage(inputPath, outputPath, reportPath, generatedAt);
  process.stdout.write(JSON.stringify({
    status: report.status,
    sourceFragments: report.sourceFragments,
    examples: report.examples,
    examplesByTask: report.examplesByTask,
    labelQuality: report.labelQuality,
    labelDistributionByTask: report.labelDistributionByTask
  }) + "\\n");
}
