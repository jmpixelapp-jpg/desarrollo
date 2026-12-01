# Borradores lingüísticos no registrados

El índice `lexicon-v0.3.0/registry.json` cataloga 30 archivos (960 filas), con Git blob SHA-1 extraído del árbol de GitHub y longitud exacta. Los JSONL están en `packages/{code}/drafts/` y no forman parte de los manifiestos funcionales.

Son propuestas asistidas por IA, no corpus humanos ni gold; todas siguen pendientes de revisión nativa. No se importaron datasets externos para redactarlas.

Ejecutar desde `1/`: `npm run verify:lexicon-drafts`. El verificador comprueba identidad de objeto Git, byteLength, SHA-256 calculado por Node, filas, etiquetas y manifiestos activos.

`punctuation-typography-v0.1.0/` contiene 180 muestras originales en seis casos por cada uno de los 30 idiomas base. Sigue sin registrar en paquetes, con revisión lingüística nativa y derechos pendientes. No es corpus ni gold. Ejecutar `npm run verify:punctuation-drafts`.


## Validación cruzada del léxico v0.3.0

El verificador de v0.3.0 aplica también el contrato JSONL compartido a los 30 lotes y a los 60 recursos activos. Compara conceptos y IDs entre borradores y contenido activo y rechaza cualquier solapamiento; además, exige mantener los 960 registros fuera de los manifiestos. La prueba de regresión modifica una copia temporal de un paquete para simular un concepto repetido y exige que el verificador lo rechace.

La validación de estructura e integridad no convierte los 960 registros en vocabulario empírico ni aprobado. Continúan siendo originales asistidos por IA con revisión nativa pendiente. El script realiza build antes de importar el contrato compartido; ejecutarlo como `npm run verify:lexicon-drafts`.


## Verificación cruzada de léxico v0.3.0 — CI 2026-12-01

Ejecución: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46583625793 (commit probado 2dcef9ca558359839924ccaf901c0814aa13e013).

Type-check/build de las tres áreas: correcto. Área 1: **988/991**; las pruebas nuevas de validación de borradores, los 30 idiomas, el contrato léxico compartido y la mutación negativa de solapamiento pasaron. Tres pruebas ajenas a este cambio siguen fallando en referencias CLDR/UCD (320, 961, 963). Área 2: **855/855**. Área 3: **1185/1190**, con cinco fallos del catálogo de variantes (595, 600, 601, 602, 617). Integración entre áreas: **21/21**. Workflow global: **FAILURE**, no verde.

El verificador confirma 30 archivos de borrador con 32 filas por idioma (960), 60 recursos activos con 48 filas por idioma (1.440), y cero solapamientos de conceptId entre v0.3.0 y el contenido activo. La prueba negativa cambia una copia temporal de un concepto activo a BREAD y confirma que el verificador lo rechaza. v0.3.0 sigue fuera de manifiestos, revisión nativa pendiente; no aumenta la cobertura ni sustituye la integración pendiente con Área 2.
