# DATA-95 — suplemento de microcrónicas originales en 30 idiomas

Contiene 97 microcrónicas originales de dos párrafos: 30 tags base y 67 variantes regionales, una por tag.

- Datos: `written-microstory-supplement-30-data95.jsonl`
- Registro: `registry.json`
- Procedencia: escrito original asistido por IA; no humano/no gold; sin textos de terceros.
- Las 97 piezas se redactaron individualmente para sus tags, sin texto fuente común ni cadena de traducción.
- Independiente de DATA-30, DATA-92, DATA-93 y DATA-94.

El preparador `scripts/prepare-original-microstory-supplement-30.mjs` valida catálogo, IDs, duplicados exactos, procedencia, estructura y adquisición con `acquireSourceText`. Comando desde `2/`: `npm run prepare:original-microstory-supplement-30`.
