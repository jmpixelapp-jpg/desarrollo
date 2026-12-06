> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** las menciones a «revisión nativa/humana» en esta ficha describen una limitación o estado histórico, no una puerta vigente. La evaluación lingüística corresponde al asistente de IA según DATA-189 y debe quedar registrada por idioma/variante. Si esta ficha no aporta esa evidencia, no se debe inferir que la evaluación ya se ejecutó: permanece pendiente. La asistencia de IA en la autoría no convierte el material en escritura humana; la procedencia y clase de datos se conservan. Los controles de derechos, privacidad y procedencia son independientes.

# DATA-110 — escritos originales de servicios comunitarios en 30 idiomas

**Fecha de preparación:** 3 de diciembre de 2026. **Área:** 2 — corpus, adquisición, calidad y trazabilidad.

## Entrega de contenido

Lote de 30 escritos originales, uno por cada idioma base del catálogo oficial. Cada documento contiene tres párrafos y describe un escenario distinto de un servicio comunitario: radio local, espacio de refugio climático, biblioteca móvil, reloj público, taller de reparación, estación meteorológica, objetos perdidos, restauración de manglar, cine vecinal, energía solar, archivo local, jardín de retención de lluvia, conservación de una बावड़ी, ferry fluvial, taller textil, depósito de ayuda, estación ferroviaria, puesto forestal, baño histórico, cooperativa agrícola, mercado flotante, panadería insular, banco de semillas, sala de lectura escolar, clínica rural, tranvía, biblioteca de templo, parque eólico, cámara frigorífica portuaria y cooperativa de teñido.

Los 30 textos se redactaron directamente en sus idiomas; no se tradujo una semilla común. La cobertura del lote es de 30 tags base, no de 67 variantes regionales.

## Archivos y ejecución

- Datos: `data/original-written-community-service-stories-30/community-service-stories-data110.jsonl`
- Registro: `data/original-written-community-service-stories-30/registry.json`
- Preflight estructural: `reports/data110-original-community-service-content-preflight.json`
- Preparador: `scripts/prepare-original-community-service-stories-30.mjs`
- Pruebas: `tests/original-community-service-stories-30.test.mjs`
- Comando: `npm --prefix 2 run prepare:original-community-service-stories-30`

El preparador verifica el catálogo, cobertura exacta, IDs, unicidad, estructura, procedencia y deduplicación global; luego llama a `acquireSourceText` por documento y genera métricas por idioma, hash SHA-256 del JSONL y un informe sin contenido ni identificadores de manuscrito.

## Preflight estructural

- Registros: 30/30; idiomas/tags base: 30/30.
- IDs de documento, IDs de fuente y textos únicos: 30/30.
- Tres párrafos por documento: 30/30.
- Puntos de código totales: 24854.
- Mínimo de puntos de código por documento: 289.
- Mínimo de puntos de código por párrafo: 90.

Estos controles prueban estructura e integridad; no demuestran naturalidad nativa, exactitud cultural ni revisión humana.

## Adquisición, calidad y trazabilidad — CI aprobada

**Estado:** adquisición técnica aprobada sobre `main` actual, PR #109, HEAD `400be9ab6705f8ec91c3585e29fdd2076ca20f35`.

- `acquireSourceText`: **30/30 completos**, 0 parciales, 0 discrepancias de escritura/script y 0 de dirección.
- 30/30 idiomas base; 30 IDs de documento, 30 IDs de fuente y 30 textos únicos.
- Inventario global tras DATA-115 y DATA-136 restauración: **3.076** documentos únicos (incluye los 30 DATA-110; excluye los 3 CJK DATA-115 en staging).
- Señales del lote: 24.854 puntos de código, 23.706 grafemas, 8.074 unidades de texto y 900 grafemas no resueltos (zh 230, ja 232, th 438).
- SHA-256 del JSONL: `f4d37ad196301d2e1fda42ab256e55ae0b879608a863176c8a3e772742ba1c81`; 59.670 bytes.
- La cohorte CJK sincronizada con DATA-136 restauración incluye 421 documentos tras DATA-110 (zh 285, ja 68, th 68). La minería CI particionó zh 235/50, ja 58/10 y th 48/20 train/holdout. Candidatos elegibles: n-gramas zh 3, ja 15, th 33; palabras completas ICU zh 150, ja 15, th 25.
- Auditoría CJK: 9.043 tramos y 47.024 grafemas no resueltos; 0 offsets incorrectos y 0 tramos sin cobertura ICU. Son señales del segmentador, no errores lingüísticos confirmados.
- Cola CJK generada por el comando estándar: 194 superficies únicas, 38 coincidencias entre canales y 0 inserciones léxicas aprobadas. La evidencia de train/holdout se conserva, sin rutas/IDs/textos fuente en el reporte derivado.
- Inserción léxica automática: desactivada. Los candidatos continúan pendientes de revisión lingüística; interpretación de producto bloqueada.
- CI Área 2→3 #47148550607: `success`; Área 2 **1.144/1.144**, Área 3 **2.303/2.303**, integración **16/16**.
- CI transversal #47148550547: `success`; Área 1 **1.953/1.953**, Área 2 **1.144/1.144**, Área 3 **2.303/2.303**, integración **23/23**.
- Recibos agregados: `reports/data110-community-service-stories-acquisition-summary.json` y `reports/data110-cjk-residual-quality-ci.json`.

## Procedencia y límites

Los textos son escritura original asistida por IA: no son textos humanos certificados, testimonios auténticos, corpus gold ni muestras revisadas por hablantes nativos. No usan contenido de terceros. Se mantienen separados de DATA-30 principal, del entrenamiento externo y del producto. No cambian gates ni inician interpretación.

**Criterio de aceptación:** 30/30 adquisiciones completas, 0 parciales, 0 discrepancias de script/dirección, unicidad global y auditoría global aprobada. La validación lingüística humana/nativa permanece pendiente.


### Actualización de inventario y cohorte

DATA-110 se integra como 30 escritos de idioma base. DATA-136 restauración aporta otros 30 escritos base. Ambos lotes incluyen zh/ja/th y sus documentos CJK forman parte de la cohorte activa compartida. DATA-115 añade 27 escritos no CJK activos; sus tres CJK permanecen en staging y no se cuentan. El inventario actualizado es de 3.076 escritos, con 1.940 documentos en el núcleo DATA-30. Todo este material es asistido por IA, no gold ni escritura humana certificada.

## DATA-146 — métricas de observación ortográfica especializadas

El resumen de adquisición DATA-110 agrega ahora las dos capas observadoras conectadas en DATA-142/DATA-143 por documento, idioma y total. Para cada capa guarda estado `complete/partial/notApplicable/unavailable`, unidades UTF-16 procesadas, marcas, clusters que contienen marcas, asociación estructural y contadores por familia. El preparador falla de forma cerrada si una capa falta, si la versión no está declarada, si el recuento de familias no suma el total, si la asociación no concilia o si una capa completa no cubre el UTF-16 del texto.

En este lote la ruta de perfiles es de 4 documentos RTL completos (ar, ur, fa, he) y 26 no aplicables; y 3 documentos índicos completos (hi, bn, ta) y 27 no aplicables. La cobertura de ambas capas debe quedar completa, sin documentos parciales o no disponibles. Los informes no incluyen manuscritos, IDs, hashes de contenido ni spans.
