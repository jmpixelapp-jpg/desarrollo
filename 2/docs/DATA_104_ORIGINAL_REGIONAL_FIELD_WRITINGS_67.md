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
