# DATA-97 — suplemento de ensayos argumentativos originales en 30 idiomas

Contiene 97 ensayos argumentativos originales de dos párrafos: 30 tags base y 67 variantes regionales, una pieza por tag.

- Datos: `written-argumentative-essay-supplement-30-data97.jsonl`
- Registro: `registry.json`
- Procedencia: escrito original asistido por IA; no humano/no gold; sin textos de terceros.
- Estructura argumental: postura, razones, contrapunto práctico y propuesta equilibrada.
- Cada pieza se redactó individualmente para su tag, sin texto fuente común ni cadena de traducción.
- Independiente de DATA-30 y de los suplementos DATA-92 a DATA-96.

El preparador `scripts/prepare-original-argumentative-essay-supplement-30.mjs` valida catálogo, IDs, duplicados exactos, procedencia, estructura y adquisición con `acquireSourceText`. Comando desde `2/`: `npm run prepare:original-argumentative-essay-supplement-30`.
