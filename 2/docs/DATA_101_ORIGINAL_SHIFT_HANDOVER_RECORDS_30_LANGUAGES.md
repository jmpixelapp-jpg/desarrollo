# DATA-101 — 97 registros originales de relevo de turno en 30 idiomas

**Área:** 2 — obtención y preparación de datos propios  
**Dataset:** `AREA2-DATA101-ORIGINAL-SHIFT-HANDOVER-RECORDS`  
**Fecha:** 2026-12-02  
**Estado inicial:** corpus y registro preparados; preparador, pruebas y CI pendientes.

## Cobertura y formato

- 30 idiomas base y 67 variantes regionales: los 97 tags del catálogo.
- Un registro independiente por tag, tres párrafos por documento.
- Estructura: incidencia concreta detectada al entregar un turno; comprobaciones y acciones realizadas; estado de cierre o tareas pendientes para el siguiente turno.
- Temas distintos por tag: llaves, cerraduras, equipos, cableado, inventarios, puertas, mapas, botiquines, herramientas, dispositivos y mantenimiento de espacios.

## Procedencia y límites

Textos originales del proyecto asistidos por IA: `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`, `productIntakeEligible:false`. No son escritura humana certificada, revisión nativa ni gold. La variante regional identifica el tag de destino, no certifica naturalidad dialectal.

## Archivos

- Datos: `data/original-written-handover-supplement-30/written-handover-supplement-30-data101.jsonl`
- Registro: `data/original-written-handover-supplement-30/registry.json`
- Preparador: `scripts/prepare-original-shift-handover-records-30.mjs`
- Pruebas: `tests/original-shift-handover-records-30.test.mjs`
- Comando: `npm run prepare:original-shift-handover-records-30`
- Informe: `reports/data101-original-shift-handover-record-acquisition.json`

## Criterios de aceptación

- 97/97 tags presentes; 30 idiomas base y 67 variantes.
- 97 IDs de documento, 97 IDs de fuente y 97 textos únicos.
- Tres párrafos por texto, mínimo 25 puntos de código por párrafo y 150 por registro.
- Deduplicación SHA-256 contra DATA-30 y DATA-92 a DATA-100: 2.813 documentos previos.
- 97/97 adquisiciones completas; cero parciales; cero discrepancias de escritura y dirección.
- Informe sin texto fuente, superficies ni IDs.
- `gateEffect:none`; `interpretation:not-started`.

## Estado CI

Pendiente. No declarar adquisición completa hasta que el preparador, las dos pruebas específicas y las integraciones pasen en CI.

## Próxima continuidad

Continuar ampliando textos completos en los 30 idiomas, especialmente contextos originales en zh/ja/th. Conservar los residuos de segmentación y no dividir secuencias dudosas para reducir artificialmente los contadores.
