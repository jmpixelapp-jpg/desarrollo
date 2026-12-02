# OWN-BASE-CONCESSIVE-PURPOSE-60 — concesión y finalidad

**Fecha:** 2026-12-02  
**Rama:** `main`  
**Lote:** `OWN-BASE-CONCESSIVE-PURPOSE-60-2026-12-02`  
**Archivo:** `data/own-language-packs/drafts/own-original-concessive-purpose-60-v0.1.0.jsonl`

## Contenido producido

Se añadieron **60 oraciones originales asistidas por IA**, exactamente dos por cada uno de los 30 idiomas base:

- **30 cláusulas concesivas/contrastivas:** presentan una circunstancia adversa (el camino mojado) que no impide que la persona guía continúe caminando. Se marca el conector o la forma concesiva candidata.
- **30 cláusulas finales/de propósito:** presentan la finalidad de llevar una lámpara para que el grupo pueda ver el camino. Se marca el nexo o construcción final candidata.

Los textos se redactaron directamente en las lenguas objetivo: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta. No se tradujeron desde una lengua pivote ni se copiaron textos o datasets de terceros.

## Contrato por registro

Cada fila incluye idioma/tag base, variante, escritura, dirección, familia sintáctica, tipo de relación, oración, conector marcado, spans UTF-16 de oración y conector, nota de análisis en español, procedencia y estado de revisión.

- `concessive-clause`: `relation: concessive`, conector `concessive-connector`.
- `purpose-clause`: `relation: purpose`, conector `purpose-connector`.

Las anotaciones representan una construcción candidata en una oración, no el inventario completo de conectores ni todas las estrategias de cada lengua. Algunas lenguas expresan concesión o finalidad mediante formas ligadas, partículas, conjunciones o construcciones complejas; no se fuerza un marcador idéntico entre idiomas.

## Cobertura

| Idioma | Código | Concesiva | Finalidad |
|---|---|---:|---:|
| Inglés | en | 1 | 1 |
| Chino mandarín | zh | 1 | 1 |
| Español | es | 1 | 1 |
| Francés | fr | 1 | 1 |
| Alemán | de | 1 | 1 |
| Ruso | ru | 1 | 1 |
| Japonés | ja | 1 | 1 |
| Portugués | pt | 1 | 1 |
| Italiano | it | 1 | 1 |
| Árabe | ar | 1 | 1 |
| Coreano | ko | 1 | 1 |
| Neerlandés | nl | 1 | 1 |
| Hindi | hi | 1 | 1 |
| Bengalí | bn | 1 | 1 |
| Urdu | ur | 1 | 1 |
| Turco | tr | 1 | 1 |
| Polaco | pl | 1 | 1 |
| Sueco | sv | 1 | 1 |
| Persa (farsi) | fa | 1 | 1 |
| Indonesio | id | 1 | 1 |
| Vietnamita | vi | 1 | 1 |
| Griego | el | 1 | 1 |
| Hebreo | he | 1 | 1 |
| Ucraniano | uk | 1 | 1 |
| Rumano | ro | 1 | 1 |
| Checo | cs | 1 | 1 |
| Tailandés | th | 1 | 1 |
| Danés | da | 1 | 1 |
| Noruego | no | 1 | 1 |
| Tamil | ta | 1 | 1 |
| **Total** | **30** | **30** | **30** |

Ocho registros usan escritura de dirección RTL: dos cada uno para ar, ur, fa y he.

## Validación

El verificador `scripts/verify-own-concessive-purpose-60.mjs` comprueba:
- 60 filas JSONL válidas, IDs y oraciones únicos;
- 30 idiomas con una concesiva y una de finalidad por idioma;
- escritura y dirección declaradas;
- spans UTF-16 exactos para la oración y el conector;
- procedencia, estado candidato y ausencia de integración en manifiestos.

Comandos:
- `npm run verify:concessive-purpose`
- `node --test tests/own-concessive-purpose-60.test.mjs`

La prevalidación estructural sobre el archivo recuperado desde `main` dio 60 filas, 60 IDs únicos, 60 oraciones únicas, cobertura 30/30, 30/30 por tipo y cero errores en spans de oración/conector. La confirmación automatizada en CI queda pendiente.

## Procedencia y límites

El lote declara `assistant-authored-original-draft`, redacción directa en la lengua objetivo, `translatedFrom: null`, `externalTextCopied: false` y `no-third-party-dataset-used`. La revisión por hablantes competentes, los derechos y la privacidad siguen pendientes. Estos registros **no son corpus humano/empírico, gold, traducción profesional ni validación nativa**. `packageIntegration: false`; no se modifican manifiestos ni recursos activos.

La verificación de spans y cobertura no certifica naturalidad, semántica discursiva, orden de cláusulas, registro, dialecto ni exhaustividad. Todas las clasificaciones son candidatas y requieren revisión lingüística competente.


## Validación CI reproducida

CI [#46803023046](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46803023046), commit probado `3c1838e67b9359f536506c8e2f335f6af617be59`:
- Typecheck/build de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1168/1168 PASS**, 0 fallos.
- Pasaron los cuatro tests nuevos: cobertura 30/30, span UTF-16 alterado rechazado, ID duplicado rechazado y registro ausente rechazado.

El workflow global terminó **FAILURE** porque el typecheck de Carpeta 3 falló; las pruebas e integración posteriores de esa área se omitieron. El resultado de Carpeta 1 sí es verde. Los datos continúan como borrador IA, con revisión nativa, derechos y privacidad pendientes.
