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

## Adquisición, calidad y trazabilidad — validación pendiente

El lote se reincorpora sobre el `main` actualizado para conservar los cambios paralelos posteriores a DATA-109. La adquisición y la minería CJK se deben volver a comprobar en esta rama limpia; los resultados de una rama divergente no se atribuyen a esta ejecución.

**Estado inicial:** preflight estructural 30/30. Adquisición mediante `acquireSourceText`, deduplicación global, minería CJK, generación de la cola de revisión y suites CI pendientes.

## Procedencia y límites

Los textos son escritura original asistida por IA: no son textos humanos certificados, testimonios auténticos, corpus gold ni muestras revisadas por hablantes nativos. No usan contenido de terceros. Se mantienen separados de DATA-30 principal, del entrenamiento externo y del producto. No cambian gates ni inician interpretación.

**Criterio de aceptación:** 30/30 adquisiciones completas, 0 parciales, 0 discrepancias de script/dirección, unicidad global y auditoría global aprobada. La validación lingüística humana/nativa permanece pendiente.
