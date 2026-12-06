> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** el estado `pending-native-linguistic-review` de los candidatos CJK es un estado de esquema legado. La clasificación de candidatos y su aptitud lingüística se evalúan mediante IA conforme a DATA-189, con confianza y abstención; no se exige revisión nativa humana. No promover automáticamente candidatos léxicos ni confundir evaluación IA con adjudicación gold.

# DATA-114 — cola de revisión CJK con evidencia separada por variante regional

**Fecha:** 3 de diciembre de 2026  
**Área:** `2/` — minería CJK y revisión del corpus  
**Estado:** integrado en `main` mediante [PR #113](https://github.com/jmpixelapp-jpg/desarrollo/pull/113), merge `be26e85ad022cd92d4b40ded335a1d35cf654001`. La propuesta inicial #112 se cerró como sustituida; la PR #113 rebasó el cambio sobre el `main` actualizado.

## Brecha que corrige

El minero CJK agrupaba la evidencia de candidatos por idioma base (`zh`, `ja`, `th`). Eso permitía que una superficie alcanzara los mínimos al mezclar variantes, aunque no tuviera evidencia suficiente dentro de una variante concreta. No se podía distinguir la recurrencia de `zh-Hans` de `zh-Hant`, `ja` de `ja-JP` o `th` de `th-TH`.

## Entrega técnica

`mine-cjk-residual-candidates.mjs` mantiene el resultado histórico `languages` y añade `byTag`, usando el `variantTag` real de cada documento y el registro de objetivos 30/97. Por tag calcula el reparto documental train/holdout/partial y los candidatos elegibles en dos canales independientes: límites exactos (`exactBoundaryNgram`) y segmentos completos ICU (`icuWholeWord`). El límite de candidatos también se configura por tag, separado del límite por idioma.

`build-cjk-residual-review-queue.mjs` mantiene `languages` y añade `byTag`. Verifica que las filas por tag sumen el total de origen y que los subtotales por tags concilien con cada idioma base. La misma superficie en dos variantes se conserva como evidencia de filas diferentes; el solapamiento de canales solo se marca dentro del mismo tag.

## Resultado medido sobre el corpus integrado

El workflow de Área 2 procesó los **415 documentos CJK**: 283 chinos, 66 japoneses y 66 tailandeses. La partición documental produjo **337 documentos train y 78 holdout**, sin parciales. La salida incluye las 13 etiquetas CJK del catálogo, incluso cuando un tag no tiene candidatos elegibles.

| Tag | Documentos | Train | Holdout | N-gramas elegibles | ICU whole-word elegibles |
|---|---:|---:|---:|---:|---:|
| `ja` | 35 | 33 | 2 | 0 | 0 |
| `ja-JP` | 31 | 25 | 6 | 4 | 4 |
| `th` | 35 | 25 | 10 | 10 | 8 |
| `th-TH` | 31 | 21 | 10 | 2 | 0 |
| `zh` | 35 | 25 | 10 | 0 | 4 |
| `zh-CN` | 31 | 25 | 6 | 0 | 1 |
| `zh-Hans` | 31 | 28 | 3 | 0 | 1 |
| `zh-Hans-CN` | 31 | 27 | 4 | 0 | 2 |
| `zh-Hant` | 31 | 28 | 3 | 0 | 0 |
| `zh-Hant-HK` | 31 | 27 | 4 | 0 | 0 |
| `zh-Hant-TW` | 31 | 25 | 6 | 0 | 0 |
| `zh-HK` | 31 | 23 | 8 | 0 | 1 |
| `zh-TW` | 31 | 25 | 6 | 0 | 0 |

### Hallazgo de cobertura regional

Al agrupar por idioma base, los mínimos producen **43 candidatos n-grama** y **179 candidatos ICU whole-word**. Al exigir que cada tag regional alcance por sí mismo los mismos mínimos, la suma de menciones elegibles baja a **16 n-gramas y 21 candidatos ICU**. Son recuentos por canal y sumados entre tags, no un total de candidatos únicos combinados; una superficie puede solaparse entre canales.

Esta diferencia es la señal que buscaba DATA-114: parte de la recurrencia que aparecía en `zh`, `ja` o `th` dependía de agrupar escrituras regionales. No debe presentarse como evidencia suficiente de que la superficie pertenece a cada una de esas variantes.

El informe agregado persistido `reports/data114-cjk-candidate-review-by-tag-ci.json` contiene las cifras por tag y los resultados CI, pero no las superficies candidatas. La cola operativa mantiene las superficies necesarias para revisión, sin incluir pasajes completos, IDs, rutas ni hashes de origen.

## Validación CI

- Área 2 → Área 3 [workflow #47160757751](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47160757751): `success`; Área 2 **1.143/1.143**, Área 3 **2.303/2.303**, integración **16/16**.
- Integración transversal [workflow #47160757639](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47160757639): `success`; Área 1 **1.965/1.965**, Área 2 **1.143/1.143**, Área 3 **2.303/2.303**, integración **23/23**.
- Las pruebas cubren la cohorte real 13 tags/415 documentos, conciliación de documentos y train/holdout, separación de evidencia `zh-Hans`/`zh-Hant`, filtros, offsets y privacidad.

## Ejecución

```bash
npm --prefix 2 run mine:cjk-residual-candidates:with-review-queue
npm --prefix 2 test
```

## Política y límites

- No hay inserción automática al léxico: `automaticLexiconInsertion = false`, `approvedLexiconInsertions = 0`.
- Todos los candidatos mantienen estado `pending-native-linguistic-review`; requieren clasificación competente como palabra, nombre propio, compuesto, fragmento o artefacto antes de cualquier promoción.
- Los canales n-grama e ICU son independientes; la cobertura ICU no demuestra segmentación morfológica correcta.
- Los escritos de origen son asistidos por IA, no corpus humano certificado ni gold. La recurrencia por tag es evidencia para priorizar revisión, no prueba de naturalidad dialectal o validez léxica.
- No se cambian DATA-30 ni sus puertas: `G-DATA-30 = 0/30` y `G-EXTRACT-30 = 0/30`.