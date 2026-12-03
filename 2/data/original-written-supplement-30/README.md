# DATA-92 — suplemento de escritos originales en 30 idiomas

Este directorio contiene 97 diarios creados dentro del proyecto, uno por cada tag del catálogo de Área 2: 30 códigos base y 67 variantes regionales.

- Archivo: `written-diary-supplement-30-data92.jsonl`
- Registro de lote: `registry.json`
- Géneros: un diario base y uno regional por tag, con dos párrafos por escrito.
- Procedencia: original asistido por IA, no humano/no gold, sin contenido de terceros ni fuente de traducción común.

El suplemento es independiente del inventario DATA-30 de 1.940 textos. Para procesarlo, ejecutar desde `2/`:

```sh
npm run prepare:original-diary-supplement-30
```

El preparador compara duplicados exactos contra los 1.940 textos existentes, ejecuta cada muestra con `acquireSourceText` y genera solo métricas; no incluye texto fuente, superficies ni IDs en el informe.

Ficha: [DATA-92 — suplemento de 97 diarios originales](../../docs/DATA_92_ORIGINAL_DIARY_SUPPLEMENT_30_LANGUAGES.md).
