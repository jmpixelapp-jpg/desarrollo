# DATA-77 — avisos públicos originales para 30 idiomas y 97 tags

**Fecha:** 2026-12-02  
**Carpeta autorizada:** `2/`  
**Shard:** `data/original-written-corpus-30/written-corpus-30-data77.jsonl`  
**Estado de adquisición:** implementación integrada; CI pendiente de verificación.

## Alcance

El lote contiene 97 avisos públicos compuestos de forma independiente: uno por cada tag base o regional del catálogo de 30 idiomas. Se añade una familia documental diferenciada (`public-notice-corpus`) y dos géneros para distinguir tags base y regionales.

| Idioma base | Tags | Tags incluidos |
|---|---:|---|
| en | 5 | `en`, `en-US`, `en-GB`, `en-CA`, `en-AU` |
| zh | 9 | `zh`, `zh-Hans`, `zh-Hant`, `zh-Hans-CN`, `zh-Hant-TW`, `zh-Hant-HK`, `zh-CN`, `zh-TW`, `zh-HK` |
| es | 5 | `es`, `es-ES`, `es-MX`, `es-AR`, `es-419` |
| fr | 4 | `fr`, `fr-FR`, `fr-CA`, `fr-BE` |
| de | 4 | `de`, `de-DE`, `de-AT`, `de-CH` |
| ru | 3 | `ru`, `ru-RU`, `ru-UA` |
| ja | 2 | `ja`, `ja-JP` |
| pt | 3 | `pt`, `pt-BR`, `pt-PT` |
| it | 3 | `it`, `it-IT`, `it-CH` |
| ar | 5 | `ar`, `ar-EG`, `ar-SA`, `ar-MA`, `ar-AE` |
| ko | 3 | `ko`, `ko-KR`, `ko-KP` |
| nl | 3 | `nl`, `nl-NL`, `nl-BE` |
| hi | 2 | `hi`, `hi-IN` |
| bn | 3 | `bn`, `bn-BD`, `bn-IN` |
| ur | 3 | `ur`, `ur-PK`, `ur-IN` |
| tr | 2 | `tr`, `tr-TR` |
| pl | 2 | `pl`, `pl-PL` |
| sv | 3 | `sv`, `sv-SE`, `sv-FI` |
| fa | 3 | `fa`, `fa-IR`, `fa-AF` |
| id | 2 | `id`, `id-ID` |
| vi | 2 | `vi`, `vi-VN` |
| el | 3 | `el`, `el-GR`, `el-CY` |
| he | 2 | `he`, `he-IL` |
| uk | 2 | `uk`, `uk-UA` |
| ro | 3 | `ro`, `ro-RO`, `ro-MD` |
| cs | 2 | `cs`, `cs-CZ` |
| th | 2 | `th`, `th-TH` |
| da | 2 | `da`, `da-DK` |
| no | 6 | `no`, `no-NO`, `nb`, `nb-NO`, `nn`, `nn-NO` |
| ta | 4 | `ta`, `ta-IN`, `ta-LK`, `ta-SG` |

## Estructura y validaciones

- 97 registros JSONL; tags, document IDs, source IDs y textos únicos.
- 30 registros base y 67 regionales; cobertura exacta 97/97.
- Dos párrafos por aviso y mínimo de 100 puntos de código Unicode.
- Asociación validada con el catálogo local de targets, baseLanguage, variantTag, scriptTag y direction.
- Procedencia explícita: `assistant-generated-original-project-writing`; `humanAuthored:false`; `thirdPartyContentUsed:false`; `translationSource:null`; `sharedSeedReference:null`; `goldStatus:not-gold`; `productIntakeEligible:false`.
- El texto entra por `acquireSourceText`; el informe contiene métricas y hashes, no los textos fuente.

## Impacto en el inventario

| Métrica | Antes (DATA-76) | Después (DATA-77) |
|---|---:|---:|
| Documentos | 1.843 | 1.940 |
| Base | 570 | 600 |
| Regionales | 1.273 | 1.340 |
| Documentos por tag | 19 | 20 |
| Avisos públicos | 0 | 97 |

## Límites de la evidencia

Son textos originales asistidos por IA, no autoría humana certificada ni corpus gold. Las variantes se escriben separadamente para cada tag, pero no prueban por sí solas naturalidad dialectal o uso nativo. No se incorpora contenido de terceros. La incorporación no cambia G-DATA-30, G-EXTRACT-30 ni habilita interpretación.

## CI

Pendiente de confirmar la ejecución de typecheck/build, suite completa de Carpeta 2 y adquisición integrada de los 1.940 registros. Se considerará adquisición confirmada únicamente si el informe refleja 1.940/1.940 completos, 0 parciales, 0 duplicados, 0 mismatches de escritura/dirección y cobertura 97/97 de avisos.
