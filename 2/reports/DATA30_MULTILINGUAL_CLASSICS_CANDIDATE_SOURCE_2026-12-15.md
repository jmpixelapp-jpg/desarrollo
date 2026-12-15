# DATA-30 — fuente candidata de literatura multilingüe (15-12-2026)

## Descubrimiento fijado

Se identificó el repositorio público tideswellgroup/multilingual-classics-markdown, fijado de forma inmutable al commit 9b46e42725b2a7409d057eed93498682a3801099.

- Inventario upstream declarado: 144 obras en 66 locales.
- Licencia de la colección/contribución del repositorio: CC0 1.0.
- SHA-1 Git del manifiesto upstream: 0b9990527dbcce9a55ca2a84542506c7fc6aece5.
- Archivos candidatos con etiqueta exacta presente en el registro DATA-30: **96**.
- Locales exactos representados: **35**.
- Idiomas base representados: **27/30**.
- Idiomas objetivo ausentes en esta fuente: **id, ro, da**.
- Tags regionales exactos cubiertos: **35/97**; no se infieren variantes.

## Límite de derechos: no está autorizado entrenar

El repositorio declara cada obra como “Public domain in the United States”. Su CC0 cubre la selección, organización, metadatos, representación Markdown y notas que aporta el repositorio; expresamente no extiende derechos que no posee. Esto **no demuestra por sí solo** que cada obra/edición esté en dominio público en Brasil ni que no subsista una capa editorial moderna.

Por ello, los 96 registros se incorporan sólo como candidatos metadata-only:

- decisión de cada registro: hold-until-brazil-rights-and-editorial-layer-review;
- no se descargó texto fuente;
- no se autorizó entrenamiento;
- no se modifica el inventario de escritos originales DATA-30;
- no se presenta la revisión como humana independiente ni como certificación jurídica.

Antes de adquirir cada texto se exige identificar autoría, edición concreta, fecha de publicación, situación de derechos en Brasil y licencia de cualquier capa editorial/transcripción. También debe verificarse el SHA-1 Git del archivo en el commit fijado.

## Distribución por idioma

| Idioma base | Obras candidatas | Tags objetivo cubiertos |
|---|---:|---:|
| en | 7 | 4/5 |
| zh | 8 | 2/9 |
| es | 7 | 2/5 |
| fr | 5 | 2/4 |
| de | 6 | 2/4 |
| ru | 3 | 1/3 |
| ja | 5 | 1/2 |
| pt | 6 | 2/3 |
| it | 3 | 1/3 |
| ar | 3 | 1/5 |
| ko | 4 | 1/3 |
| nl | 2 | 1/3 |
| hi | 3 | 1/2 |
| bn | 3 | 1/3 |
| ur | 3 | 1/3 |
| tr | 1 | 1/2 |
| pl | 3 | 1/2 |
| sv | 2 | 1/3 |
| fa | 3 | 1/3 |
| id | 0 | 0/2 |
| vi | 3 | 1/2 |
| el | 1 | 1/3 |
| he | 3 | 1/2 |
| uk | 3 | 1/2 |
| ro | 0 | 0/3 |
| cs | 2 | 1/2 |
| th | 3 | 1/2 |
| da | 0 | 0/2 |
| no | 1 | 1/6 |
| ta | 3 | 1/4 |

La fuente aporta material potencial especialmente útil para bengalí, urdu, hindi, árabe, persa, tamil, tailandés, vietnamita, chino, coreano, hebreo y varias lenguas europeas. Sin embargo, cantidad de obras candidatas no equivale a texto adquirido, calidad certificada ni muestras consumidas por el optimizador.

## Implementación en 2/

- Catálogo metadata-only: data/source-corpus-intake/multilingual-classics-metadata-candidate-catalog-2026-12-15.json.
- Auditor determinista: scripts/audit-multilingual-classics-candidates.mjs.
- Regresiones: tests/audit-multilingual-classics-candidates.test.mjs.
- Informe agregado: reports/multilingual-classics-candidate-audit-2026-12-15.json.

Comando: npm --prefix 2 run audit:multilingual-classics-candidates

La auditoría valida tags exactos, IDs y rutas únicas, pins Git blob, procedencia HTTPS, declaración de derechos y bloqueo de entrenamiento. No descarga ni publica textos.
