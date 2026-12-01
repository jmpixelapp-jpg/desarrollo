# Borradores lingüísticos no registrados

El índice `lexicon-v0.3.0/registry.json` cataloga 30 archivos (960 filas), con Git blob SHA-1 extraído del árbol de GitHub y longitud exacta. Los JSONL están en `packages/{code}/drafts/` y no forman parte de los manifiestos funcionales.

Son propuestas asistidas por IA, no corpus humanos ni gold; todas siguen pendientes de revisión nativa. No se importaron datasets externos para redactarlas.

Ejecutar desde `1/`: `npm run verify:lexicon-drafts`. El verificador comprueba identidad de objeto Git, byteLength, SHA-256 calculado por Node, filas, etiquetas y manifiestos activos.