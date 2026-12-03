# CLI de comprensión superficial de escrito completo

**Comando:** \`npm run document:understand -- [--input] <snapshot.json> [--pretty]\`

También acepta un snapshot JSON por stdin:

\`\`\`sh
cat snapshot.json | npm run document:understand
\`\`\`

El objeto debe incluir \`projectId\`, \`documentId\`, \`revision\`, \`language\`, \`text\` y \`sourceFormat\`. La salida es un informe JSON trazable, con evidencia y offsets del texto original. El comando no altera el manuscrito. La salida describe candidatos superficiales y mantiene las ambigüedades; no constituye comprensión semántica validada.
