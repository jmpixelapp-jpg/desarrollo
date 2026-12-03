# DATA-96 — suplemento de cartas comunitarias originales en 30 idiomas

Contiene 97 cartas originales de dos párrafos: 30 tags base y 67 variantes regionales, una por tag.

- Datos: `written-letter-supplement-30-data96.jsonl`
- Registro: `registry.json`
- Procedencia: escrito original asistido por IA; no humano/no gold; sin textos de terceros.
- Cada carta se redactó individualmente para su tag, sin texto fuente común ni cadena de traducción.
- Independiente de DATA-30 y de los suplementos DATA-92, DATA-93, DATA-94 y DATA-95.

El preparador `scripts/prepare-original-letter-supplement-30.mjs` valida catálogo, IDs, duplicados exactos, procedencia, estructura y adquisición con `acquireSourceText`. Comando desde `2/`: `npm run prepare:original-letter-supplement-30`.
