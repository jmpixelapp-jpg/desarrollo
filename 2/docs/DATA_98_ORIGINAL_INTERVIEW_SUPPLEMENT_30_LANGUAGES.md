# DATA-98 — 97 entrevistas originales en 30 idiomas

**Área:** 2 — obtención y preparación de datos propios  
**Dataset:** `AREA2-DATA98-ORIGINAL-INTERVIEW-SUPPLEMENT`  
**Fecha de creación:** 2026-12-02  
**Estado inicial:** corpus y preparador implementados; validación de CI pendiente.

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

## Estado de CI

Pendiente de ejecutar y confirmar sobre el commit que incorpora DATA-98. No declarar los textos como procesados completos hasta que el preparador y las pruebas pasen en CI.

## Próxima continuidad

Usar el informe por idioma para comparar la cobertura de señales ortográficas y unidades de texto. En chino, japonés y tailandés mantener visibles los tramos no resueltos; no incorporar fragmentos morfológicos o secuencias parciales solo para reducir contadores.
