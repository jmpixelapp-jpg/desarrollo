# OWN-BASE-DIRECTIVES-REQUESTS-60 — directivas y peticiones corteses

**Fecha:** 2026-12-02  
**Rama:** `main`  
**Lote:** `OWN-BASE-DIRECTIVES-REQUESTS-60-2026-12-02`  
**Archivo:** `data/own-language-packs/drafts/own-original-directives-requests-60-v0.1.0.jsonl`

## Contenido producido

Se añadieron **60 enunciados originales asistidos por IA**, exactamente dos para cada uno de los 30 idiomas base:

- **30 directivas/imperativos:** instrucciones breves para colocar una lámpara junto a una puerta. Se marca la forma verbal o el núcleo predicativo que expresa la instrucción en el ejemplo.
- **30 peticiones corteses:** solicitudes dirigidas a un interlocutor para realizar la misma acción. Se marca la fórmula de cortesía o construcción modal/interrogativa que expresa la petición.

Las expresiones se redactaron directamente en las lenguas objetivo: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta. No se tradujeron desde una lengua pivote ni se copiaron textos o datasets externos.

## Contrato por registro

Cada fila incluye idioma/tag base, variante base, escritura, dirección, familia sintáctica, tipo de acto de habla, oración, expresión pragmática marcada, spans UTF-16 de la oración y de la expresión, nota de análisis en español, procedencia y estado de revisión.

La anotación distingue entre:
- `imperative-directive`: `speechAct: directive`, expresión marcada como `directive-predicate`.
- `polite-request`: `speechAct: request`, expresión marcada como `polite-request-formula-or-modal`.

Los marcadores no pretenden ser inventarios exhaustivos ni describir todos los niveles de cortesía de cada lengua. En idiomas donde la directiva puede expresarse sin morfología imperativa exclusiva, se marca el núcleo verbal/predicativo candidato. La fuerza pragmática depende del contexto.

## Cobertura

| Idioma | Código | Directiva | Petición |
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

Se mantienen las direcciones RTL para árabe, urdu, persa y hebreo (8 filas en total).

## Validación

El verificador `scripts/verify-own-directives-requests-60.mjs` comprueba:
- 60 filas JSONL válidas, IDs y oraciones únicos;
- 30 idiomas con exactamente una directiva y una petición cada uno;
- códigos de escritura y direcciones declaradas;
- spans UTF-16 exactos de oración y expresión marcada;
- procedencia de borrador propio asistido por IA y estados de revisión;
- ausencia de integración accidental en los paquetes funcionales.

Comandos:
- `npm run verify:directives-requests`
- `node --test tests/own-directives-requests-60.test.mjs`

## Procedencia y límites

Cada fila declara `assistant-authored-original-draft`, redacción directa en la lengua objetivo, `translatedFrom: null`, `externalTextCopied: false` y `no-third-party-dataset-used`. La revisión por hablantes competentes, los derechos y la privacidad permanecen pendientes. Los registros son candidatos sintéticos: **no son corpus humano/empírico, gold, traducción profesional, validación nativa ni recursos aprobados**. `packageIntegration: false`; no se modificaron manifiestos.

La validación estructural y de offsets no certifica naturalidad, adecuación sociolingüística, registro, dialecto ni exhaustividad. Las formas imperativas pueden variar por género, número, formalidad y relación social; estas muestras son un primer punto candidato, no una regla general de cada lengua.


## Validación CI reproducida

CI [#46802614579](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46802614579), commit probado `301f8b17fbc7465acaef59f766cde124a9520bd0`:
- Typecheck/build de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1164/1164 PASS**, 0 fallos.
- Pasaron los cuatro tests nuevos del lote: cobertura 30/30, span UTF-16 alterado rechazado, ID duplicado rechazado y registro ausente rechazado.

El workflow global terminó **FAILURE** porque el typecheck de Carpeta 3 falló; las pruebas e integración posteriores de esa área se omitieron. Este fallo no se atribuye a Carpeta 1. El lote permanece como borrador asistido por IA, sin revisión lingüística, derechos o privacidad aprobados.
