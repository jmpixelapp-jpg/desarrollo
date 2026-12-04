# DATA-115 CJK — staging pendiente de registro compartido

Este directorio conserva tres documentos de DATA-115 en chino (`zh`), japonés (`ja`) y tailandés (`th`). Son textos sintéticos originales del proyecto, redactados directamente en sus idiomas y etiquetados con procedencia AI; no son textos humanos certificados, gold ni revisados por hablantes nativos.

## Por qué están en staging

El auditor global `audit-cjk-residual-patterns.mjs` recorre todos los directorios `original-written-*`, mientras que el minero `mine-cjk-residual-candidates.mjs` utiliza una lista explícita de archivos. El minero compartido aún no incluye este archivo DATA-115 y varias PR paralelas están modificando esos mismos consumidores. Incorporar los tres aquí de forma prematura haría divergir el recuento del auditor (418) y el del minero (415), provocando una CI inconsistente.

Por ello esta carpeta **no** comienza con `original-written-`: no se incorpora al inventario global ni a la minería CJK hasta que se actualicen en coordinación la allowlist del minero, sus pruebas, la cola de revisión y los informes por tag. Los textos permanecen versionados; no se borran ni se excluyen del preparador DATA-115.

## Registro

- Dataset ID: `AREA2-DATA115-ORIGINAL-COMMUNITY-ARCHIVE-NOTES-30`
- Archivo: `community-archive-notes-cjk-data115-pending.jsonl`
- Registros: 3, uno por tag base `zh`, `ja`, `th`.
- Revisión pendiente: inclusión en el minero CJK compartido con train/holdout por documento y salida por tag.
- Inserción automática al léxico: desactivada.
- Puertas de producto: sin cambios; interpretación narrativa bloqueada.
