> **ACLARACIÓN DATA-189 — 2026-12-06:** cualquier frase que indique «sin revisión nativa/humana» describe que no se ejecutó esa revisión en el snapshot; no establece un requisito vigente. La evaluación lingüística corresponde al asistente de IA por idioma/tag según DATA-189. Hasta registrar esa evaluación, no afirmar calidad lingüística, dialecto ni naturalidad validados. Se conserva la procedencia asistida por IA, no humana y no gold; la evaluación IA no cambia la autoría.

# DATA-110 — escritos originales de servicios comunitarios

30 escritos originales del proyecto, uno por cada idioma base, redactados directamente en el idioma objetivo y no a partir de una semilla traducida.

- Dataset: `AREA2-DATA110-ORIGINAL-COMMUNITY-SERVICE-STORIES-30`
- Archivo: `community-service-stories-data110.jsonl`
- Registro: `registry.json`
- Preparador: `npm --prefix 2 run prepare:original-community-service-stories-30`

Procedencia: originales asistidos por IA; no son escritura humana certificada, corpus gold, revisión nativa autenticada ni material elegible para producto. No utilizan contenido de terceros.

El preparador valida cobertura 30/30, tags base exactos, unicidad de IDs/fuentes/textos, tres párrafos, procedencia y compatibilidad de script/dirección. Ejecuta `acquireSourceText` sobre los 30 documentos y comprueba la auditoría global.

Los tres documentos CJK DATA-110 (zh/ja/th) forman parte del minero activo. No confundirlos con los tres documentos CJK DATA-115 que permanecen en staging separado. DATA-30 core permanece en 1.940 documentos; este suplemento no cambia las puertas ni inicia interpretación.
