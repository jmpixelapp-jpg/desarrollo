import ts from "typescript";
import { readdir, readFile } from "node:fs/promises";
import { dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = resolve(ROOT, "src");
const TRAINER = resolve(ROOT, "scripts/train-character-ngram-profiles.mjs");

/**
 * Finds executable access to host-dependent Unicode normalization methods.
 * AST traversal ignores comments and string/template contents, and catches
 * both property access and bracket access (for example text["normalize"]()).
 */
export function findHostNormalizationReferences(source, fileName = "inline.ts") {
  if (typeof source !== "string") {
    throw new TypeError("source debe ser una cadena.");
  }

  const scriptKind = /\.tsx?$/u.test(fileName) ? ts.ScriptKind.TS : ts.ScriptKind.JS;
  const sourceFile = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    scriptKind
  );
  const matches = [];

  function visit(node) {
    const dotAccess = ts.isPropertyAccessExpression(node) &&
      (node.name.text === "normalize" || node.name.text === "toLocaleLowerCase");
    const bracketAccess = ts.isElementAccessExpression(node) &&
      node.argumentExpression !== undefined &&
      (ts.isStringLiteral(node.argumentExpression) ||
        ts.isNoSubstitutionTemplateLiteral(node.argumentExpression)) &&
      (node.argumentExpression.text === "normalize" ||
        node.argumentExpression.text === "toLocaleLowerCase");

    if (dotAccess || bracketAccess) {
      const position = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
      matches.push(Object.freeze({
        line: position.line + 1,
        text: node.getText(sourceFile)
      }));
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return matches;
}

async function auditProject() {
  const violations = [];

  async function walk(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = resolve(directory, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith(".ts")) {
        const source = await readFile(fullPath, "utf8");
        for (const match of findHostNormalizationReferences(source, fullPath)) {
          violations.push({ file: relative(ROOT, fullPath), ...match });
        }
      }
    }
  }

  await walk(SOURCE);

  const trainer = await readFile(TRAINER, "utf8");
  for (const match of findHostNormalizationReferences(trainer, TRAINER)) {
    violations.push({ file: relative(ROOT, TRAINER), ...match });
  }

  if (violations.length > 0) {
    for (const item of violations) {
      process.stderr.write(
        item.file + ":" + item.line +
        ": acceso a normalización dependiente del host: " + item.text + "\n"
      );
    }
    process.exitCode = 1;
    return;
  }

  process.stdout.write(
    "Unicode normalization audit: no host normalization API access in production TypeScript or n-gram training.\n"
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await auditProject();
}
