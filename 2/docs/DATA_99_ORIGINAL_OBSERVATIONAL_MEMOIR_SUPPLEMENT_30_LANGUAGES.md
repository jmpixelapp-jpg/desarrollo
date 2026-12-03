# DATA-99 — 97 memorias observacionales originales en 30 idiomas

**Área:** 2 — obtención y preparación de datos propios  
**Dataset:** `AREA2-DATA99-ORIGINAL-OBSERVATIONAL-MEMOIR-SUPPLEMENT`  
**Fecha:** 2026-12-02  
**Estado:** fusionado en `main` mediante PR #90; adquisición técnica validada para 97/97 documentos.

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

## Validación CI confirmada

DATA-99 quedó integrado en `main` mediante [PR #90](https://github.com/jmpixelapp-jpg/desarrollo/pull/90); commit de integración: `a29d93860d02bd789e8ca6bb8498a7a09bb6f75b`.

Las dos ejecuciones del commit de la propuesta finalizaron correctamente:

- [Área 2→3, run #47028471628](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47028471628): build de Área 2 y Área 3 correctos; **Área 2 1.090/1.090**, **Área 3 2.266/2.266** e integración real **16/16**.
- [Integración transversal, run #47028471630](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47028471630): build de Áreas 1, 2 y 3 correctos; **Área 1 1.765/1.765**, **Área 2 1.090/1.090**, **Área 3 2.266/2.266** e integración transversal **23/23**. La auditoría de los 30 paquetes lingüísticos, la ingesta de recursos originales y la auditoría del corpus asistido por IA también pasaron.

Las dos pruebas específicas DATA-99 pasaron: 97 tags y 97 textos únicos; 97/97 adquisiciones completas y cero parciales. El preparador inspeccionó los **2.619 documentos anteriores** (DATA-30 y DATA-92 a DATA-98), encontró cero duplicados exactos y las comprobaciones confirmaron cero discrepancias de escritura/dirección. Se mantienen `gateEffect:none` y `interpretation:not-started`.

DATA-99 queda validado como **adquisición técnica completa**. No equivale a comprensión semántica, naturalidad nativa ni certificación humana.

## Diagnóstico provisional medido en DATA-99

| Idioma | Documentos | Candidatos léxicos provisionales | Grafemas | No resueltos | Porcentaje no resuelto |
|---|---:|---:|---:|---:|---:|
| Chino (zh) | 9 | 222 | 1.671 | 1.158 | 69,30 % |
| Japonés (ja) | 2 | 124 | 421 | 236 | 56,06 % |
| Tailandés (th) | 2 | 59 | 634 | 464 | 73,19 % |

Son métricas de segmentación provisional del extractor sobre los textos de DATA-99; no equivalen a porcentaje de palabras comprendidas ni a validación nativa. Mantener visibles los tramos no resueltos y no añadir fragmentos parciales para reducir artificialmente los contadores.

## Próxima continuidad

El corpus acumula ahora **2.716 escritos** (1.940 de DATA-30 y ocho suplementos DATA-92 a DATA-99 de 97 documentos cada uno). Continuar ampliando muestras originales en los 30 idiomas/97 tags, con más variedad de géneros y longitud. Priorizar los residuales de segmentación zh/ja/th a través de datos contextuales completos; no añadir fragmentos dudosos para bajar artificialmente los contadores.
