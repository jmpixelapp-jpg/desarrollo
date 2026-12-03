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

## Adquisición, calidad y trazabilidad — validación CI

**Estado:** adquisición técnica y minería conservadora aprobadas en el HEAD `fe10b9045e146987930c42727eb880880c240012`, PR #106.

- `acquireSourceText`: **30/30 completos**, 0 parciales.
- 30/30 idiomas base, 30 IDs de documento, 30 IDs de fuente y 30 textos únicos.
- 0 discrepancias de escritura/script y 0 discrepancias de dirección.
- Señales agregadas: 24.854 puntos de código, 23.706 grafemas, 8.074 unidades de texto y 900 grafemas no resueltos.
- Los 900 grafemas no resueltos se distribuyen en zh 230, ja 232 y th 438; los otros 27 idiomas registran 0 en esta señal. Son residuos del segmentador y no errores lingüísticos demostrados.
- Minería CJK ejecutada: 418 documentos (zh 284, ja 67, th 67); partición train/holdout zh 234/50, ja 58/9, th 47/20. Candidatos elegibles para revisión manual: zh 3 n-gramas y 148 palabras ICU; ja 12 y 12; th 32 y 25. Ningún candidato se incorpora automáticamente al léxico.
- Auditoría global estructural/procedencia: `success`; inventario antes/después del lote: 2.989 → 3.019 documentos.
- SHA-256 del JSONL: `f4d37ad196301d2e1fda42ab256e55ae0b879608a863176c8a3e772742ba1c81`; tamaño: 59.670 bytes.
- Pruebas CI del HEAD: Área 2 **1.137/1.137**, Área 3 **2.303/2.303**, integración real 2→3 **16/16**; workflow Área 2→3 #47132440063 `success`. Auditoría global y minería CJK: `success`.
- El workflow transversal 1→2→3 #47132440305 terminó con dos fallos en Área 1, ambos relativos a segmentación de comillas de cierre; Área 1 1.943/1.945. En esa misma ejecución, Área 2 1.137/1.137, Área 3 2.303/2.303 y las 23 integraciones transversales pasaron.
- Informe de recibo agregado: `reports/data110-community-service-stories-acquisition-summary.json`.

La primera ejecución detectó una expectativa antigua del auditor CJK (415 documentos); el inventario real pasó a 418 al incluir DATA-110 (zh 284, ja 67, th 67). Se actualizaron las expectativas del test sin modificar ni relajar el algoritmo. La segunda ejecución pasó la suite completa.

## Procedencia y límites

Los textos son escritura original asistida por IA: no son textos humanos certificados, testimonios auténticos, corpus gold ni muestras revisadas por hablantes nativos. No usan contenido de terceros. Se mantienen separados de DATA-30 principal, del entrenamiento externo y del producto. No cambian gates ni inician interpretación.

**Criterio de aceptación técnico cumplido en CI:** 30/30 adquisiciones completas, 0 parciales, 0 discrepancias de script/dirección, unicidad global y auditoría global aprobada. La validación lingüística humana/nativa permanece pendiente.
