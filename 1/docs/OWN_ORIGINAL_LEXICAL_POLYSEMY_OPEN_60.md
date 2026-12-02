# OWN-BASE-LEXICAL-POLYSEMY-OPEN-60 — 30 idiomas

**Fecha:** 2026-12-02  
**Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-original-lexical-polysemy-open-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), fuera de paquetes activos.

## Contenido incorporado

Se añadieron 60 oraciones originales, dos por cada uno de los 30 idiomas base, para contextualizar dos usos relacionados del lexema equivalente a **abrir**:

- **30 usos de apertura física:** abrir una puerta lateral antes del amanecer.
- **30 usos de extensión institucional:** abrir/iniciar formalmente una reunión o sesión mediante un saludo breve.

Cada lengua aporta un par ligado por `polysemyGroupId` y por el mismo lema registrado. La variación flexiva y las construcciones verbales pluriverbales se conservan en `surfaceForm`; el span marca la forma superficial exacta dentro de cada oración.

Esta familia registra una extensión contextual candidata desde el acto físico de abrir hacia el comienzo formal de un evento. No afirma que todos los idiomas codifiquen el significado con idéntica estructura morfológica ni que la extensión tenga la misma historia etimológica.

Idiomas cubiertos: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta.

## Contrato y verificación

Cada fila contiene ID, grupo de polisemia, idioma/tag, escritura ISO 15924, dirección, lema, sentido contextual, forma superficial, span UTF-16, oración y procedencia.

Verificador: `scripts/verify-own-lexical-polysemy-open-60.mjs`  
Pruebas: `tests/own-lexical-polysemy-open-60.test.mjs`  
Comando: `npm run verify:lexical-polysemy-open`

El control comprueba 60 filas, cobertura 30/30, dos sentidos por idioma, identidad del lema y grupo entre ambos contextos, unicidad de IDs/oraciones, scripts/dirección, procedencia y offsets exactos UTF-16.

## Límites

Los ejemplos son borradores originales asistidos por IA y redactados directamente en cada lengua; no son traducciones ni texto copiado de terceros. La idiomaticidad, el análisis de polisemia y la preferencia por una forma más usual (por ejemplo, verbos específicos de inauguración frente al verbo general «abrir») requieren revisión de hablantes competentes. Revisión humana, derechos y privacidad pendientes; no son corpus humano/empírico, gold, aprobados ni integrados. El lote suma únicamente CONTENIDO-30; no modifica DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.


## Resultado CI — OWN-BASE-LEXICAL-POLYSEMY-OPEN-60 (2026-12-02)

Workflow [#46833051162](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46833051162), commit probado `0e4a4b3c04c33addda9d9daec6519bfb3a57816d`:

- Carpeta 1 type-check/build **PASS**; suite completa **1334/1334 PASS**.
- Verificador de DATA-65: 60 filas, 30/30 idiomas, 30 usos de apertura física y 30 usos institucionales; JSONL UTF-8 97.532 bytes; SHA-256 `202cdfe5cb629208bfa34d7538a3541227185a143a804887db46ad2795d132cd`.
- Carpeta 2 build y suite **PASS**, 1023/1023; auditoría de paquetes lingüísticos, verificación de muestras base, ingesta local y QA 30/97 **PASS**.
- Workflow global **FAILURE** por errores TypeScript de Carpeta 3, entre ellos `multilingual-clause-graph-audit.ts`, `multilingual-clause-relation-audit.ts`, `multilingual-dependency-relation-audit.ts`, `multilingual-modality-candidates.ts`, `multilingual-negation-candidates.ts` y módulos de conocimiento/estado/timeline de personajes. Interpretación cruzada, suite F3 e integración omitidas; no se modificó esa área.

La CI acredita integridad de datos, build y regresión de Carpeta 1; no sustituye revisión de hablantes, adecuación semántica, derechos ni privacidad.
