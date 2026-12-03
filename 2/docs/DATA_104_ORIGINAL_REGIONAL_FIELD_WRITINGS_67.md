# DATA-104 — 67 escritos originales para los tags regionales

**Fecha:** 3 de diciembre de 2026. **Área:** 2 — obtención y preparación de escritos en 30 idiomas y 97 tags.

## Contenido

Se añaden 67 documentos nuevos, uno por cada tag regional no base del catálogo. Los textos se compusieron directamente para los locales declarados, con escenarios y vocabulario de contexto regional; no son reetiquetados ni traducciones del texto base. Cada escrito tiene tres párrafos.

## Archivos y comando

- Datos: `data/original-written-regional-field-supplement-30/written-regional-field-supplement-data104.jsonl`
- Registro: `data/original-written-regional-field-supplement-30/registry.json`
- Preparador: `scripts/prepare-original-regional-variant-supplement-67.mjs`
- Pruebas: `tests/original-regional-variant-supplement-67.test.mjs`
- Informe: `reports/data104-original-regional-field-acquisition.json`
- Ejecutar: `npm --prefix 2 run prepare:original-regional-variant-supplement-67`

## Validación

El preparador exige 67/67 tags regionales, relación correcta con idioma base, escritura y dirección, 3 párrafos y longitud mínima; IDs y textos únicos; procedencia sintética explícita; deduplicación contra DATA-30 y DATA-92 a DATA-103; y adquisición completa mediante `acquireSourceText`. No expone manuscritos, superficies ni spans en su informe.

## Procedencia y límites

Son textos originales del proyecto asistidos por IA, no escritura humana certificada ni gold. Las elecciones regionales son muestras de desarrollo, no certificación por hablantes nativos. Los 67 registros se guardan como suplemento y no se suman automáticamente al inventario principal DATA-30 ni cambian gates.

**Estado inicial:** contenido, preparador y pruebas incorporados en la rama; adquisición y CI pendientes hasta que la ejecución confirme los resultados.


## Verificación automática del alcance regional

El catálogo oficial contiene 67 tags no base. DATA-104 incluye exactamente uno por tag: en-US, en-GB, en-CA, en-AU; zh-Hans, zh-Hant, zh-Hans-CN, zh-Hant-TW, zh-Hant-HK, zh-CN, zh-TW, zh-HK; es-ES, es-MX, es-AR, es-419; fr-FR, fr-CA, fr-BE; de-DE, de-AT, de-CH; ru-RU, ru-UA; ja-JP; pt-BR, pt-PT; it-IT, it-CH; ar-EG, ar-SA, ar-MA, ar-AE; ko-KR, ko-KP; nl-NL, nl-BE; hi-IN; bn-BD, bn-IN; ur-PK, ur-IN; tr-TR; pl-PL; sv-SE, sv-FI; fa-IR, fa-AF; id-ID; vi-VN; el-GR, el-CY; he-IL; uk-UA; ro-RO, ro-MD; cs-CZ; th-TH; da-DK; no-NO, nb, nb-NO, nn, nn-NO; ta-IN, ta-LK, ta-SG.

Cada documento declara `variantWritingStatus: original-variant-specific-draft`. La etiqueta expresa intención de composición propia; no implica certificación dialectal por hablantes nativos.

**Preflight de contenido:** 67 textos distintos, cada uno con tres párrafos; el mínimo de longitud es 246 puntos de código por documento y 74 por párrafo. El resultado de adquisición completa aún depende de la CI.


## Resultado de adquisición y CI — 3 de diciembre de 2026

Workflow Área 2→3 [#47048865830](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47048865830): success. Los tests DATA-104 fueron el **639** (integridad/alcance regional) y el **640** (adquisición completa). La suite de Área 2 terminó con **1.107/1.107 pass, 0 fail**; Área 3 con **2.303/2.303 pass, 0 fail**; integración real Área 2→3 con **16/16 pass**.

- 67/67 variantes adquiridas, 0 parciales.
- 67 IDs de documento, 67 IDs de fuente y 67 textos únicos.
- Deduplicación exacta contra **2.795 escritos anteriores** (DATA-30 y DATA-92–DATA-103).
- 0 discrepancias de escritura y 0 de dirección.
- **47.615 puntos de código**, **45.643 grafemas**, **16.025 unidades**.
- **2.072 grafemas no resueltos**: zh 1.546, ja 169, th 357. Son señales de segmentación provisional, no medidas de comprensión.

### Minería CJK con DATA-103 y DATA-104

La ejecución minó 399 documentos CJK, con partición por documento:

| Idioma | Documentos | Train | Holdout | Candidatos elegibles |
|---|---:|---:|---:|---:|
| Chino (zh) | 273 | 226 | 47 | 3 |
| Japonés (ja) | 63 | 55 | 8 | 9 |
| Tailandés (th) | 63 | 44 | 19 | 80 |

El minero **no inserta candidatos automáticamente**. Especialmente en tailandés, varias propuestas son secuencias/fracciones y necesitan revisión manual; no se incorporan solo por bajar el contador.

Informe agregado y por variante: `reports/data104-original-regional-field-acquisition-summary.json`.

La CI confirma adquisición técnica y cobertura de los tags objetivo. No certifica naturalidad dialectal, revisión por hablantes nativos ni comprensión narrativa.
