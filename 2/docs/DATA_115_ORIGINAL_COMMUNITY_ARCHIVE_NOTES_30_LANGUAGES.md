# DATA-115 — escritos sobre custodia de archivos comunitarios en 30 idiomas

**Fecha:** 3 de diciembre de 2026. **Área:** 2. **Estado:** adquisición técnica 30/30; 27 integrados y 3 CJK en staging pendiente.

## Entrega

DATA-115 contiene 30 escritos originales sobre conservación de archivos comunitarios: uno por idioma base (`en`, `zh`, `es`, `fr`, `de`, `ru`, `ja`, `pt`, `it`, `ar`, `ko`, `nl`, `hi`, `bn`, `ur`, `tr`, `pl`, `sv`, `fa`, `id`, `vi`, `el`, `he`, `uk`, `ro`, `cs`, `th`, `da`, `no`, `ta`). Cada registro tiene tres párrafos y metadatos explícitos de idioma, escritura, dirección, fuente y procedencia.

Los textos se redactaron directamente en cada idioma; no son traducciones de una semilla compartida. Los escenarios incluyen mapas urbanos, diarios meteorológicos, registros portuarios, libros escolares, cuadernos de reparación y catálogos locales.

## Separación del corpus

| Grupo | Documentos | Ubicación | Tratamiento |
|---|---:|---|---|
| Idiomas base no CJK | 27 | `data/original-written-community-archive-notes-30/community-archive-notes-data115.jsonl` | Integrados en el inventario `original-written-*` |
| CJK base zh / ja / th | 3 | `data/staged-community-archive-notes-cjk-30/community-archive-notes-cjk-data115-pending.jsonl` | Staging; no participa todavía en el auditor/minero global CJK |
| **Total del lote** | **30** | Dos JSONL versionados | Los 30 se someten a adquisición |

La separación evita que el auditor dinámico de residuos CJK contabilice 418 documentos mientras el minero compartido aún mantiene su lista explícita de fuentes con 415. Las tres piezas CJK no se eliminan ni se descartan: permanecen en staging, con procedencia e IDs conservados, hasta que la integración del minero/registro compartido pueda hacerse coordinadamente sin pisar las ramas concurrentes.

## Flujo ejecutable

- Preparador: `scripts/prepare-original-community-archive-notes-30.mjs`.
- Prueba de extremo a extremo: `tests/original-community-archive-notes-30.test.mjs`.
- Ejecución desde `2/`: `node scripts/prepare-original-community-archive-notes-30.mjs`.
- El preparador valida los 30 idiomas, los 30 IDs de documento/fuente, textos distintos, esquema, tres párrafos, escritura/dirección y procedencia. Después ejecuta la auditoría global sobre los 27 documentos integrados y llama a `acquireSourceText` para los 30, incluidos los tres CJK en staging.
- El informe agrega métricas por idioma/lote, incluye SHA-256 de ambos JSONL y omite textos, spans, IDs y hashes individuales.

## Resultado técnico comprobado

La primera ejecución CI del preparador procesó **30/30 documentos completos**. Métricas observadas en esa ejecución: 25.350 puntos de código, 24.182 grafemas, 8.079 unidades de texto y 865 grafemas no resueltos en total. Los no resueltos se concentran en CJK, como cabe esperar en esta fase: zh 216, ja 210 y th 439; los demás idiomas tuvieron cero en esta medición del lote. El informe final debe volver a ejecutar el mismo preparador con el staging separado y confirmar el inventario integrado de 27 documentos.

Estos datos prueban el recorrido técnico de adquisición de estos textos; no demuestran naturalidad nativa, corrección dialectal, calidad semántica ni cobertura regional.

## Procedencia y límites

**Procedencia:** escritura sintética original asistida por IA, creada para el proyecto. No es escritura humana certificada, corpus gold ni anotación revisada por hablantes nativos. No se utilizó contenido de terceros ni se atribuye autoría/consentimiento humano. No es elegible para producto y requiere revisión lingüística independiente antes de usarse como evidencia de calidad.

DATA-115 no altera DATA-30 principal, los objetivos regionales 67, Tatoeba/Common Voice, el léxico ni las puertas G-DATA-30/G-EXTRACT-30. No inicia interpretación narrativa. La adquisición técnica del lote no autoriza pasar a la fase de interpretación de los 30 idiomas.
