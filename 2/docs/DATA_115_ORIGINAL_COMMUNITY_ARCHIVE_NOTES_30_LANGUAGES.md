# DATA-115 — escritos originales sobre custodia de archivos comunitarios en 30 idiomas

**Fecha:** 3 de diciembre de 2026. **Área:** 2. **Estado:** entrega en rama aislada; pendiente de CI.

## Entrega

DATA-115 añade 30 escritos originales sobre situaciones distintas de conservación de archivos comunitarios: un documento por idioma base (`en`, `zh`, `es`, `fr`, `de`, `ru`, `ja`, `pt`, `it`, `ar`, `ko`, `nl`, `hi`, `bn`, `ur`, `tr`, `pl`, `sv`, `fa`, `id`, `vi`, `el`, `he`, `uk`, `ro`, `cs`, `th`, `da`, `no`, `ta`). Cada texto contiene tres párrafos y metadatos explícitos de idioma, escritura, dirección, fuente y procedencia.

Los textos se redactaron directamente en cada idioma para esta entrega. No son traducciones de una misma semilla. La variedad de escenarios incluye mapas urbanos, diarios meteorológicos, registros portuarios, libros escolares, cuadernos de reparación y catálogos locales.

## Flujo ejecutable

- Recurso: `data/original-written-community-archive-notes-30/community-archive-notes-data115.jsonl`.
- Preparador: `scripts/prepare-original-community-archive-notes-30.mjs`.
- Prueba de extremo a extremo: `tests/original-community-archive-notes-30.test.mjs`.
- Ejecución local, desde la carpeta `2/`: `node scripts/prepare-original-community-archive-notes-30.mjs`.
- El preparador valida el esquema, los 30 tags base, tres párrafos por escrito, IDs únicos, hashes únicos y procedencia; luego ejecuta la auditoría de todos los recursos `original-written-*` para detectar duplicados cruzados y llama a `acquireSourceText` en los 30 textos.
- El informe agrega métricas de adquisición por idioma y por lote, guarda SHA-256 del JSONL y omite textos, spans, IDs e hashes individuales.

## Resultado y límites

El estado CI y las métricas medidas deben copiarse aquí después de ejecutar la suite sobre este commit. Un resultado 30/30 de DATA-115 solo prueba que estos 30 documentos atraviesan el extractor técnico; no demuestra naturalidad nativa, cobertura dialectal ni comprensión semántica.

**Procedencia:** contenido original sintético asistido por IA y creado para el proyecto. No es escritura humana certificada, corpus gold ni anotación revisada por hablantes nativos. No contiene material de terceros ni atribuye autoría humana o consentimiento. Requiere revisión lingüística independiente antes de usarse como evidencia de calidad. No es elegible para el producto.

**No altera:** DATA-30 principal, las 67 variantes regionales, los conjuntos externos Tatoeba/Common Voice, el léxico, las puertas G-DATA-30/G-EXTRACT-30 ni el orden de fases. La interpretación narrativa permanece sin iniciar.
