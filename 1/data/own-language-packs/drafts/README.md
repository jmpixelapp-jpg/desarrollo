# Borradores lingüísticos no registrados

El índice `lexicon-v0.3.0/registry.json` cataloga 30 archivos (960 filas), con Git blob SHA-1 extraído del árbol de GitHub y longitud exacta. Los JSONL están en `packages/{code}/drafts/` y no forman parte de los manifiestos funcionales.

Son propuestas asistidas por IA, no corpus humanos ni gold; todas siguen pendientes de revisión nativa. No se importaron datasets externos para redactarlas.

Ejecutar desde `1/`: `npm run verify:lexicon-drafts`. El verificador comprueba identidad de objeto Git, byteLength, SHA-256 calculado por Node, filas, etiquetas y manifiestos activos.

`punctuation-typography-v0.1.0/` contiene 180 muestras originales en seis casos por cada uno de los 30 idiomas base. Sigue sin registrar en paquetes, con revisión lingüística nativa y derechos pendientes. No es corpus ni gold. Ejecutar `npm run verify:punctuation-drafts`.


## Validación cruzada del léxico v0.3.0

El verificador de v0.3.0 aplica también el contrato JSONL compartido a los 30 lotes y a los 60 recursos activos. Compara conceptos y IDs entre borradores y contenido activo y rechaza cualquier solapamiento; además, exige mantener los 960 registros fuera de los manifiestos. La prueba de regresión modifica una copia temporal de un paquete para simular un concepto repetido y exige que el verificador lo rechace.

La validación de estructura e integridad no convierte los 960 registros en vocabulario empírico ni aprobado. Continúan siendo originales asistidos por IA con revisión nativa pendiente. El script realiza build antes de importar el contrato compartido; ejecutarlo como `npm run verify:lexicon-drafts`.
