# DATA-98 — 97 entrevistas originales en 30 idiomas

**Área:** 2 — obtención y preparación de datos propios  
**Dataset:** `AREA2-DATA98-ORIGINAL-INTERVIEW-SUPPLEMENT`  
**Fecha de creación:** 2026-12-02  
**Estado:** incorporado a `main` mediante PR #89; adquisición técnica validada en CI para 97/97 documentos.

## Cobertura y diseño

- 30 idiomas base y 67 variantes regionales: los 97 tags del catálogo oficial.
- Una entrevista original por tag, con cuatro turnos de pregunta y respuesta distribuidos en dos párrafos.
- Géneros `original-oral-history-interview-1` y `original-variant-oral-history-interview-1`.
- Temas distintos por tag: archivos ferroviarios, oficios, bibliotecas, navegación, mantenimiento comunitario, conservación, seguridad, huertos, agua, herramientas y memoria local.
- Cada pieza se compuso directamente en el idioma y la escritura declarados para su tag. No se usó una fuente común traducida ni texto de terceros.

## Procedencia y límites

Contenido original del proyecto asistido por IA: `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`, `productIntakeEligible:false`. No es escritura humana certificada, revisión nativa ni gold. La asignación de tags regionales identifica objetivos de adquisición, pero no certifica naturalidad dialectal.

## Archivos y ejecución

- Datos: `data/original-written-interview-supplement-30/written-interview-supplement-30-data98.jsonl`
- Registro: `data/original-written-interview-supplement-30/registry.json`
- Preparador: `scripts/prepare-original-interview-supplement-30.mjs`
- Pruebas: `tests/original-interview-supplement-30.test.mjs`
- Comando: `npm run prepare:original-interview-supplement-30`
- Informe agregado: `reports/data98-original-interview-supplement-acquisition.json`

El preparador valida UTF-8, esquema, cuatro turnos, dos párrafos, catálogo 30/97, reparto 30/67, unicidad de IDs y textos, procedencia, script/dirección, deduplicación exacta contra los 1.940 escritos DATA-30 y DATA-92 a DATA-97 (582 documentos; 2.522 previos), y adquisición completa de cada registro mediante `acquireSourceText`. El informe no contiene textos, superficies ni IDs de documentos.

## Criterios de aceptación

- 97/97 tags presentes, 30 idiomas base, 67 variantes.
- 97 IDs de documento, 97 IDs de fuente y 97 textos únicos.
- 97/97 adquisiciones completas, cero parciales y cero discrepancias de escritura/dirección.
- Cero duplicados exactos frente a los 2.522 documentos anteriores.
- Mantener `gateEffect:none` y `interpretation:not-started`.

## Validación CI confirmada

DATA-98 quedó integrado en `main` mediante [PR #89](https://github.com/jmpixelapp-jpg/desarrollo/pull/89); commit de integración: `cb9506c95861876d2c514440554ba01da1f7fd3c`.

En las ejecuciones del commit de la propuesta:

- **DATA-98:** las dos pruebas específicas pasaron (97 tags / 97 textos únicos y adquisición de 97/97 tags). El preparador confirmó 97 documentos completos, 0 parciales, 2.522 documentos previos inspeccionados para deduplicación, 0 duplicados exactos, 0 discrepancias de escritura y 0 discrepancias de dirección.
- **Área 2:** build y suite completa correctos; **1.088/1.088** pruebas pasaron en las ejecuciones [Área 2→3 #47026404098](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47026404098) y [transversal #47026404054](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47026404054). La auditoría del corpus asistido por IA también pasó.
- **Integración:** las pruebas reales Área 2→3 pasaron **16/16**; las pruebas transversales pasaron **23/23**.
- **Áreas ajenas a esta entrega:** la suite de Área 3 tuvo un fallo independiente en `retains the complete sentence context when a modal cue is embedded in a clause` (2.259/2.260). No se modificó ningún archivo de Área 3 para resolverlo ni se alteraron las señales de adquisición de Área 2.

DATA-98 queda validado como **adquisición técnica completa**. Esta condición no equivale a comprensión semántica, naturalidad nativa ni certificación humana; `goldStatus:not-gold`, `gateEffect:none` e `interpretation:not-started` permanecen sin cambios.

## Diagnóstico y próxima continuidad

El preparador registró señales agregadas para los idiomas con segmentación provisional más alta en este lote:

| Idioma | Documentos | Candidatos léxicos provisionales | Grafemas | No resueltos | Porcentaje no resuelto |
|---|---:|---:|---:|---:|---:|
| Chino (zh) | 9 | 104 | 1.080 | 753 | 69,72 % |
| Japonés (ja) | 2 | 83 | 322 | 182 | 56,52 % |
| Tailandés (th) | 2 | 30 | 441 | 325 | 73,70 % |

Son contadores del extractor provisional en DATA-98, no porcentajes de palabras comprendidas. Las diferencias frente a otros lotes no prueban por sí solas una mejora general. En chino, japonés y tailandés mantener visibles los tramos no resueltos; no incorporar fragmentos morfológicos o secuencias parciales solo para reducir contadores.

**Siguiente trabajo de Área 2:** seguir ampliando el corpus original en los 30 idiomas/97 tags y usar los diagnósticos para priorizar ejemplos más extensos en escrituras con mayor residuo. Mantener procedencia sintética explícita, deduplicación contra todos los lotes previos y adquisición íntegra por `acquireSourceText`. No iniciar interpretación ni cambiar gates en esta etapa.
