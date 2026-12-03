# CLI de comprensión superficial de escrito completo

**Comando:** \`npm run document:understand -- [--input] <snapshot.json> [--pretty]\`

También acepta un snapshot JSON por stdin:

\`\`\`sh
cat snapshot.json | npm run document:understand
\`\`\`

El objeto debe incluir \`projectId\`, \`documentId\`, \`revision\`, \`language\`, \`text\` y \`sourceFormat\`. La salida es un informe JSON trazable, con evidencia y offsets del texto original. El comando no altera el manuscrito. La salida describe candidatos superficiales y mantiene las ambigüedades; no constituye comprensión semántica validada.

## Procesamiento de varios capítulos

El CLI acepta un snapshot individual, un array de snapshots o un objeto con \`snapshots\` / \`documents\`. Cada documento se interpreta por separado y conserva su proyecto, ID, revisión, idioma y evidencias. El informe de lote agrega métricas por idioma sin fusionar identidades ni inferir continuidad entre documentos.

En lotes, `byLanguage` agrega también `narrativeSentences`, `narrativeSignals` y `narrativeEventCandidates` del motor narrativo de 30 idiomas, sin consolidar personajes ni eventos entre documentos.

Los totales por idioma también incluyen `temporalRelationCandidates`, `unresolvedTemporalCues` y `ambiguousTemporalRelations`, para que el resumen no oculte marcadores sin referente o enlaces temporales ambiguos.
