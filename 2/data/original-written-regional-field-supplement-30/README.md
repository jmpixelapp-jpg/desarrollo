# DATA-104 — 67 escritos originales para variantes regionales

Este suplemento incorpora un escrito de investigación de campo para cada uno de los 67 tags regionales no base del catálogo 30/97. Cada texto se compuso directamente para el locale declarado; no se obtuvo traduciendo el escrito base ni una semilla común.

Ejecutar: `npm --prefix 2 run prepare:original-regional-variant-supplement-67`.

El preparador comprueba cobertura exacta de 67 tags, idioma base, script/dirección, tres párrafos, IDs/textos únicos, procedencia y deduplicación contra DATA-30 y DATA-92 a DATA-103. Cada registro atraviesa `acquireSourceText`; los parciales y mismatch causan fallo. El informe no contiene textos, superficies, IDs ni spans.

Los textos son originales del proyecto asistidos por IA; no son escritura humana certificada, revisión nativa ni gold. La adquisición técnica no certifica dialecto, naturalidad o comprensión. DATA-104 permanece separado del inventario DATA-30 y no eleva gates.


Preflight: 67/67 tags regionales únicos, 67 textos únicos y tres párrafos por documento (mínimo medido: 246 puntos de código por texto, 74 por párrafo). Cada registro indica `original-variant-specific-draft`; esta etiqueta no sustituye validación por hablantes nativos. Ejecutar el comando anterior para la adquisición real y las métricas por variante.


## Resultado de adquisición CI

Área 2→3 run #47048865830: 67/67 documentos completos, 0 parciales, 0 discrepancias de escritura/dirección, deduplicación contra 2.795 documentos previos. Métricas: 47.615 codepoints, 45.643 grafemas, 16.025 unidades y 2.072 grafemas no resueltos (zh 1.546, ja 169, th 357). Informe: reports/data104-original-regional-field-acquisition-summary.json.
