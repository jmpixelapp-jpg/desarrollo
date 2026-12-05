/**
 * Single source of truth for the private original-source intake workspace.
 * Keep preparation, auditing, JSONL persistence and coverage reporting aligned.
 */
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));

export const DEFAULT_SOURCE_INTAKE_WORKSPACE = resolve(
  SCRIPT_DIRECTORY,
  "../.private-source-intake-v2"
);
