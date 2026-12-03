# DATA-93 — suplemento de diálogos originales en 30 idiomas

Contiene 97 diálogos nuevos de dos párrafos: uno por cada tag del catálogo (30 idiomas base y 67 variantes).

- JSONL: `written-dialogue-supplement-30-data93.jsonl`
- Registro: `registry.json`
- Procedencia: escrito original asistido por IA, no humano/no gold, sin contenido de terceros.
- Se mantiene separado de DATA-30 y DATA-92; no modifica puertas ni inicia interpretación.

El preparador `scripts/prepare-original-dialogue-supplement-30.mjs` verifica cobertura, IDs, duplicados, procedencia y adquisición por `acquireSourceText`.
