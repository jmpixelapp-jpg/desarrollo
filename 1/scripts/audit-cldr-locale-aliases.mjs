#!/usr/bin/env node
/**
 * Auditor determinista de alias y herencia CLDR para los cuatro tags sin archivo directo.
 * Solo inspecciona datos externos fijados; no detecta idioma en manuscritos.
 */
import { lstat, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = resolve(areaRoot, "data/reference/cldr/49");
const supplemental = resolve(root, "common/supplemental");
const main = resolve(root, "common/main");

async function readXml(path) {
  const absolute = resolve(root, path);
  const stat = await lstat(absolute);
  if (!stat.isFile() || stat.isSymbolicLink()) throw new Error("No es un archivo regular: " + path);
  return new TextDecoder("utf-8", { fatal: true }).decode(await readFile(absolute));
}

function likelyTarget(xml, from) {
  const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = xml.match(new RegExp('<likelySubtag\\s+from="' + escaped + '"\\s+to="([^"]+)"\\s*/>'));
  return match?.[1] ?? null;
}

function hasLocalPayload(xml) {
  const afterIdentity = xml.split("</identity>")[1];
  if (afterIdentity === undefined) throw new Error("XML no contiene cierre </identity>.");
  return afterIdentity.replace(/<\/ldml>\s*$/, "").trim().length > 0;
}

async function inspectLocale(name) {
  const path = "common/main/" + name + ".xml";
  try {
    const xml = await readXml(path);
    return { path, exists: true, bytes: new TextEncoder().encode(xml).byteLength, hasLocalPayload: hasLocalPayload(xml) };
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      return { path, exists: false, bytes: 0, hasLocalPayload: false };
    }
    throw error;
  }
}

async function mainTask() {
  const likely = await readXml("common/supplemental/likelySubtags.xml");
  const metadata = await readXml("common/supplemental/supplementalMetadata.xml");
  const targets = {
    zhCN: likelyTarget(likely, "zh"),
    zhTW: likelyTarget(likely, "zh_TW"),
    zhHK: likelyTarget(likely, "zh_HK"),
    noNO: likelyTarget(likely, "no")
  };
  if (targets.zhCN !== "zh_Hans_CN" || targets.zhTW !== "zh_Hant_TW" ||
      targets.zhHK !== "zh_Hant_HK" || targets.noNO !== "no_Latn_NO") {
    throw new Error("Las reglas likely-subtags no coinciden con el snapshot CLDR 49.");
  }
  if (!metadata.includes('<languageAlias type="no_bokmal" replacement="nb"') ||
      !metadata.includes('<languageAlias type="no_nynorsk" replacement="nn"')) {
    throw new Error("No se encontraron aliases explícitos de Bokmål/Nynorsk.");
  }

  const names = ["zh", "zh_CN", "zh_Hans", "zh_Hans_CN", "zh_TW", "zh_Hant", "zh_Hant_TW", "zh_HK", "zh_Hant_HK", "no", "no_NO", "nb_NO", "nn_NO"];
  const locales = {};
  for (const name of names) locales[name] = await inspectLocale(name);
  const expected = {
    zh: { exists: true, hasLocalPayload: true },
    zh_CN: { exists: false, hasLocalPayload: false },
    zh_Hans: { exists: true, hasLocalPayload: false },
    zh_Hans_CN: { exists: true, hasLocalPayload: false },
    zh_TW: { exists: false, hasLocalPayload: false },
    zh_Hant: { exists: true, hasLocalPayload: true },
    zh_Hant_TW: { exists: true, hasLocalPayload: false },
    zh_HK: { exists: false, hasLocalPayload: false },
    zh_Hant_HK: { exists: true, hasLocalPayload: true },
    no: { exists: true, hasLocalPayload: true },
    no_NO: { exists: false, hasLocalPayload: false },
    nb_NO: { exists: true, hasLocalPayload: false },
    nn_NO: { exists: true, hasLocalPayload: false }
  };
  for (const [name, state] of Object.entries(expected)) {
    if (locales[name].exists !== state.exists ||
        locales[name].hasLocalPayload !== state.hasLocalPayload) {
      throw new Error(name + ": estado de herencia esperado distinto del snapshot.");
    }
  }

  const result = {
    sourceCommit: "96e54b273d2da4ec6fbad350ba19ff23fa24a588",
    requestedTags: ["zh-CN", "zh-TW", "zh-HK", "no-NO"],
    likelyTargets: targets,
    explicitNorwegianAliases: { "no-bokmal": "nb", "no-nynorsk": "nn" },
    directRegionalContent: {
      "zh-CN": false, "zh-TW": false, "zh-HK": true, "no-NO": false
    },
    localeFiles: locales
  };
  console.log(JSON.stringify(result, null, 2));
}

mainTask().catch((error) => {
  console.error("CLDR alias/inheritance audit failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
