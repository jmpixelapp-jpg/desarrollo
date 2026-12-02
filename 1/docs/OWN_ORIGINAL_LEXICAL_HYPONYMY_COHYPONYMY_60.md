# OWN-BASE-LEXICAL-HYPONYMY-COHYPONYMY-60 — 30 idiomas

**Fecha:** 2026-12-02  
**Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-original-lexical-hyponymy-cohyponymy-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), fuera de paquetes activos.

## Contenido incorporado

Se añadieron 60 oraciones originales, dos por cada uno de los 30 idiomas base:

- **30 relaciones de hiponimia:** el término más específico (hipónimo, pera) se incluye dentro de una categoría más amplia (hiperónimo, fruta).
- **30 pares de cohipónimos:** dos términos de nivel similar (pera y manzana) comparten un mismo hiperónimo (fruta).

La relación taxonómica no equivale a meronimia: una pera no es una parte física de la categoría fruta, ni una manzana es una parte de una pera. Tampoco equivale a sinonimia ni a antonimia.

Idiomas cubiertos: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta.

## Contrato y verificación

Cada fila incluye ID, idioma/tag, escritura ISO 15924, dirección, familia, tipo de relación, conceptos, hiperónimo compartido cuando aplica, expresiones de superficie, roles semánticos, spans UTF-16, oración y procedencia.

Verificador: `scripts/verify-own-lexical-hyponymy-cohyponymy-60.mjs`  
Pruebas: `tests/own-lexical-hyponymy-cohyponymy-60.test.mjs`  
Comando: `npm run verify:lexical-hyponymy-cohyponymy`

La verificación comprueba 60 filas, dos por idioma, 30/30 ejemplos de cada relación, identificadores y oraciones únicos, integridad de pares, correspondencia de roles, metadatos de escritura/dirección y offsets UTF-16 para oración y expresiones.

## Límites

Los ejemplos son borradores originales asistidos por IA, redactados directamente en cada lengua; no son traducciones ni texto copiado. La naturalidad, equivalencia taxonómica local y adecuación de los términos requieren revisión por hablantes competentes. Revisión humana, derechos y privacidad pendientes; no son corpus humano/empírico, gold, aprobados ni integrados. Este lote suma únicamente CONTENIDO-30; no modifica DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.


## Resultado CI — OWN-BASE-LEXICAL-HYPONYMY-COHYPONYMY-60 (2026-12-02)

Workflow [#46832377741](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46832377741), commit probado `83add5d90fa09103569856c002fd24adee8304bc`:

- Carpeta 1 type-check/build **PASS**; suite completa **1326/1326 PASS**.
- El verificador del lote confirmó 60 filas, 30/30 idiomas, 30 hiponimias y 30 pares de cohipónimos. JSONL UTF-8: 87.547 bytes; SHA-256: `9530a86312e07dc04bf329307639842a05cb76ae41f4c84b09c93ce73a4629a3`.
- Carpeta 2 build y suite **PASS**, 1023/1023; auditoría de paquetes lingüísticos, muestras base, ingesta local y QA 30/97 **PASS**.
- Workflow global **FAILURE** por errores TS de Carpeta 3 (módulos de modalidad, negación, marcos de predicado y análisis narrativo). La interpretación cruzada, la suite de Carpeta 3 y la integración quedaron omitidas. No se modificó esa área.

La CI acredita estructura, offsets, build y regresión de Carpeta 1; no sustituye revisión de hablantes, naturalidad ni adecuación taxonómica local, derechos o privacidad.
