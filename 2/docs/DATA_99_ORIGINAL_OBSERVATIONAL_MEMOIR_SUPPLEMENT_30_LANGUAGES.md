# DATA-99 — 97 memorias observacionales originales en 30 idiomas

**Área:** 2 — obtención y preparación de datos propios  
**Dataset:** `AREA2-DATA99-ORIGINAL-OBSERVATIONAL-MEMOIR-SUPPLEMENT`  
**Fecha:** 2026-12-02  
**Estado inicial:** lote, registro, preparador y pruebas preparados; CI pendiente.

## Cobertura

- 30 idiomas base y 67 variantes regionales: 97 tags oficiales.
- Una memoria observacional original por tag.
- Tres párrafos por texto: observación situada; método de comprobación; reflexión y entrega del registro.
- 48.542 puntos de código agregados antes de serialización; 97 textos distintos.
- Temas por tag: cartografía local, archivos, mantenimiento, huertos, bibliotecas, rutas, herramientas, datos meteorológicos, registros comunitarios y conservación.

## Procedencia y límites

Textos originales del proyecto asistidos por IA: `humanAuthored:false`, `thirdPartyContentUsed:false`, `goldStatus:not-gold`, `productIntakeEligible:false`. No son escritura humana certificada, revisión nativa ni gold. La variante regional es una unidad objetivo independiente, no una certificación de dialecto.

## Archivos

- Datos: `data/original-written-memoir-supplement-30/written-memoir-supplement-30-data99.jsonl`
- Registro: `data/original-written-memoir-supplement-30/registry.json`
- Preparador: `scripts/prepare-original-observational-memoir-supplement-30.mjs`
- Pruebas: `tests/original-observational-memoir-supplement-30.test.mjs`
- Comando: `npm run prepare:original-observational-memoir-supplement-30`
- Informe: `reports/data99-original-observational-memoir-supplement-acquisition.json`

## Criterios de aceptación

- 97/97 tags; 30 idiomas base y 67 variantes.
- 97 IDs de documento, 97 IDs de fuente y 97 textos únicos.
- Tres párrafos, mínimo 150 puntos de código por texto.
- Deduplicación exacta contra DATA-30 y DATA-92 a DATA-98: 2.619 documentos previos.
- 97/97 adquisiciones completas; cero documentos parciales; cero discrepancias de escritura y dirección.
- Informe agregado sin texto fuente, superficies ni IDs.
- `gateEffect:none`; `interpretation:not-started`.

## Estado CI

Pendiente de la ejecución asociada al commit que incorpore DATA-99. No marcar como adquisición completa hasta que preparador y suite pasen.

## Próxima continuidad

Ampliar muestras originales en los 30 idiomas/97 tags, con más variedad de géneros y longitud. Priorizar los residuales de segmentación zh/ja/th a través de datos contextuales completos; no añadir fragmentos dudosos para bajar artificialmente los contadores.
