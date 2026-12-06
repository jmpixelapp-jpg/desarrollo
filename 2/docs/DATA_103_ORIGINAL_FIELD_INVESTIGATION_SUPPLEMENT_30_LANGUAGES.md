> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** las menciones a «revisión nativa/humana» en esta ficha describen una limitación o estado histórico, no una puerta vigente. La evaluación lingüística corresponde al asistente de IA según DATA-189 y debe quedar registrada por idioma/variante. Si esta ficha no aporta esa evidencia, no se debe inferir que la evaluación ya se ejecutó: permanece pendiente. La asistencia de IA en la autoría no convierte el material en escritura humana; la procedencia y clase de datos se conservan. Los controles de derechos, privacidad y procedencia son independientes.

# DATA-103 — 30 escritos originales de investigación de campo

**Fecha:** 3 de diciembre de 2026. **Área:** 2 — obtención y preparación de datos.

## Contenido

Se incorporan 30 escritos originales, uno por cada idioma base del catálogo: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta. Cada documento contiene tres párrafos: observación de una incidencia, comprobación y registro de resultados. Cada texto se compuso directamente en su idioma; no es traducción de una semilla común.

## Archivos y ejecución

- Datos: data/original-written-field-investigation-supplement-30/written-field-investigation-supplement-data103.jsonl
- Registro: data/original-written-field-investigation-supplement-30/registry.json
- Preparador: scripts/prepare-original-field-investigation-supplement-30.mjs
- Pruebas: tests/original-field-investigation-supplement-30.test.mjs
- Informe: reports/data103-original-field-investigation-acquisition.json
- Comando: npm --prefix 2 run prepare:original-field-investigation-supplement-30

## Validación

El preparador exige exactamente 30 idiomas base, IDs y textos únicos, tres párrafos por texto, longitud mínima por párrafo, coincidencia de escritura/dirección y deduplicación exacta contra DATA-30 y DATA-92 a DATA-102. Cada escrito atraviesa acquireSourceText; los parciales y desajustes provocan fallo. El informe agrega métricas globales y por idioma sin texto fuente, superficies, IDs ni spans.

## Procedencia y límites

Los textos son originales del proyecto asistidos por IA; no son escritura humana certificada, revisión nativa ni gold. La adquisición completa acredita el recorrido técnico, no comprensión semántica ni naturalidad nativa. DATA-103 permanece como suplemento separado, no eleva gates y no inicia interpretación narrativa.

**Estado inicial:** los archivos y pruebas se incorporan en esta rama; la adquisición y CI aún deben ejecutarse.
## Resultado medido en CI — 3 de diciembre de 2026

Workflow Área 2→3 [47047072306](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47047072306): success. Las pruebas DATA-103 fueron los tests 626 y 627; Área 2 terminó con 1.104/1.104 pass, Área 3 con 2.303/2.303 pass e integración real 2→3 con 16/16 pass.

- 30/30 documentos completos, 0 parciales.
- 30 IDs de documento, 30 IDs de fuente y 30 textos únicos.
- Deduplicación comprobada contra 2.765 escritos previos (DATA-30 y DATA-92 a DATA-102).
- 0 discrepancias de escritura y 0 de dirección.
- 21.026 puntos de código, 20.077 grafemas y 7.058 unidades.
- 741 grafemas no resueltos, concentrados en zh (178/257), ja (184/280) y th (379/476). Son señales del segmentador provisional, no palabras comprendidas.

Informe agregado sin textos ni IDs: reports/data103-original-field-investigation-acquisition-summary.json.

## Integración al minero CJK

Se amplió el catálogo de fuentes del minero para incluir DATA-103. La prueba nueva exige 389 documentos CJK en total (265 zh, 62 ja y 62 th), partición documental y ausencia de inserción automática al léxico. La CI de esta ampliación sigue pendiente tras el cambio del minero.