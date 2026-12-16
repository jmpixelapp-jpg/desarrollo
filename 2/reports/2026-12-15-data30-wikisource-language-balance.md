# DATA-30 — auditoría de equilibrio de Wikisource

Fecha de actualización: 2026-12-16  
Ámbito: exclusivamente `2/`  
Manifiesto auditado: `data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json`

## Método y límites

El auditor `scripts/audit-wikisource-manifest-balance.mjs` mide páginas fijadas por idioma base y obras distintas agrupadas por edición Wikisource y primer segmento del título (por ejemplo, capítulos de una misma obra cuentan como páginas distintas, pero una sola obra). Valida idioma/tag base, edición, pageId/revisionId y revisión asistida por IA.

Esta auditoría mide el manifiesto, no el contenido descargado, preparado, admitido ni consumido por el optimizador. No infiere las 97 variantes regionales desde tags base. La agrupación por título es una clave reproducible de inventario, no una certificación bibliográfica.

## Fotografía vigente del manifiesto

- Versión: `2026-12-15-multilingual-wikisource-50-pages-39-works`.
- 50 páginas fijadas, 39 obras agrupadas y los 30 idiomas base.
- 20 de 30 idiomas tienen menos de dos páginas.
- 22 de 30 idiomas tienen menos de dos obras agrupadas.
- Bengalí concentra 12 páginas, pero solo 3 obras agrupadas.
- Checo y ucraniano tienen 2 páginas cada uno, pero una sola obra agrupada por idioma.
- Francés, hebreo, italiano, japonés, tamil, tailandés y chino tienen 2 páginas y 2 obras agrupadas; ningún otro idioma alcanza dos obras.

| Tag base | Páginas | Obras agrupadas |
|---|---:|---:|
| ar | 1 | 1 |
| bn | 12 | 3 |
| cs | 2 | 1 |
| da | 1 | 1 |
| de | 1 | 1 |
| el | 1 | 1 |
| en | 1 | 1 |
| es | 1 | 1 |
| fa | 1 | 1 |
| fr | 2 | 2 |
| he | 2 | 2 |
| hi | 1 | 1 |
| id | 1 | 1 |
| it | 2 | 2 |
| ja | 2 | 2 |
| ko | 1 | 1 |
| nl | 1 | 1 |
| no | 1 | 1 |
| pl | 1 | 1 |
| pt | 1 | 1 |
| ro | 1 | 1 |
| ru | 1 | 1 |
| sv | 1 | 1 |
| ta | 2 | 2 |
| th | 2 | 2 |
| tr | 1 | 1 |
| uk | 2 | 1 |
| ur | 1 | 1 |
| vi | 1 | 1 |
| zh | 2 | 2 |

## Calidad de transcripción

- 49 páginas no tienen estado de calidad registrado (`not-recorded`); esto no significa que hayan sido revisadas.
- 1 página está marcada explícitamente `unproofread-transcription`.
- El intake nativo excluye por defecto esta última categoría del conjunto de entrenamiento y conserva el recuento de exclusión en los metadatos.
- Los estados desconocidos fallan cerrados; no se convierten silenciosamente en estados aceptados.
- La revisión de derechos es asistida por IA y no equivale a revisión humana independiente ni certificación legal.

## Cobertura regional

El manifiesto actual solo contiene tags de idioma base. Por tanto, acredita cero variantes regionales específicas en esta fuente; no debe sumarse a una afirmación de cobertura 97/97.

## Fuentes complementarias: descubrimiento no es adquisición

El registro externo de Área 2 documenta Common Voice v27.0 con 33 locales publicados coincidentes con el catálogo revisado, pero los 33 están marcados `downloaded: false` e `imported: false` en la evidencia de descubrimiento. Es disponibilidad de catálogo, no corpus adquirido ni entrenamiento. Los paquetes publicados son grandes y la importación debe seguir siendo texto CC0, sin metadatos de hablantes.

PleIAs Common Corpus sigue bloqueado para adquisición de texto completo: el endpoint Dataset Viewer rechazó una lectura por límite de row-group; la inspección de footers no es adquisición de filas. No se cuentan sus tokens publicados como datos importados.

## Prioridad operativa siguiente

1. Aumentar obras independientes, no solo capítulos, en los 22 idiomas que están por debajo de dos obras.
2. Priorizar primero los idiomas con una sola página y una sola obra; no seguir aumentando el volumen bengalí antes de equilibrar el resto.
3. Incorporar Common Voice únicamente después de descarga verificable, validación de locale exacto, filtro CC0 y recibos privados de importación.
4. Mantener separados los contadores de descubrimiento, descarga, preparación, admisión y consumo real por fuente/idioma/tag.
5. Para cada nueva página, exigir pin exacto, evidencia de derechos por obra, licencia de transcripción, hash, NFC y estado de calidad explícito.
6. Ejecutar el trainer BPE nativo y conservar recibos agregados de consumo por fuente y evaluación held-out antes de atribuir aprendizaje o mejora.

## Histórico

La fotografía anterior de 47 páginas / 36 obras pertenecía al manifiesto `2026-12-14-multilingual-wikisource-47-pages-30-languages-36-works`. Fue reemplazada por la versión de 50 páginas / 39 obras indicada arriba. No mezclar ambas líneas base.

La auditoría no autoriza por sí sola datos, no aumenta el corpus y no prueba entrenamiento, comprensión ni preparación para producción.
