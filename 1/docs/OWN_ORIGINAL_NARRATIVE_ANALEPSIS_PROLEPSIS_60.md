# OWN-BASE-NARRATIVE-ANALEPSIS-PROLEPSIS-60 — 30 idiomas

**Fecha:** 2026-12-02  
**Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-original-narrative-analepsis-prolepsis-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), fuera de paquetes activos.

## Contenido incorporado

La tanda añade 60 microescenas originales, exactamente dos por cada idioma base:

- **30 analepsis (retrospecciones/flashbacks):** la escena marco recupera un acontecimiento anterior mediante una señal de memoria y vuelve explícitamente a la escena inicial.
- **30 prolepsis (anticipaciones narrativas):** la voz narrativa adelanta un acontecimiento posterior al momento de la escena. Es anticipación explícita, no una simple referencia deíctica a mañana.

Idiomas cubiertos: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta.

## Contrato y verificación

Cada registro incluye ID, idioma/tag, escritura ISO 15924, dirección, tipo de estructura, relación temporal entre escena marco y evento, texto narrativo, spans UTF-16 para señal temporal y evento, y span de regreso al marco cuando corresponde.

Verificador: `scripts/verify-own-narrative-analepsis-prolepsis-60.mjs`  
Pruebas: `tests/own-narrative-analepsis-prolepsis-60.test.mjs`  
Comando: `npm run verify:narrative-analepsis-prolepsis`

La verificación comprueba 60 filas, dos por idioma, 30/30 de cada clase, IDs únicos, coherencia entre relación temporal y retorno de marco, metadatos de escritura/dirección y reconstrucción exacta de todos los spans UTF-16.

## Límites

Los ejemplos son borradores originales asistidos por IA, compuestos directamente en cada lengua, no traducciones ni texto copiado. Revisión por hablantes competentes, derechos y privacidad pendientes; no son corpus humano/empírico, gold, recursos aprobados ni paquetes integrados. La interpretación estructural es candidata y debe revisarse lingüísticamente. Este lote incrementa únicamente CONTENIDO-30; no altera DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.


## CI — DATA-63 (2026-12-02)

Workflow [Cross-area contract integration #46831673900](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46831673900), commit probado `d6aeb1755926c88823e6e0adf9d45222e11341f0`:

- Carpeta 1 type-check/build: **PASS**.
- Suite completa Carpeta 1: **1319/1319 PASS**, cero fallos.
- El verificador ejecutado por CI confirmó 60 registros, 30/30 idiomas, 30 analepsis y 30 prolepsis; UTF-8 113.773 bytes; SHA-256 `be42ba5c635e3290e8955b64025d261ead32b5aa243fb955351214e12f6d404b`.
- Carpeta 2 build y suite: **PASS**, 1022/1022.
- Auditoría QA de 30 idiomas/97 variantes, verificación de muestras base e ingesta local: **PASS**.
- Workflow global: **FAILURE** por el type-check/build de Carpeta 3; su suite y la integración cruzada quedaron omitidas. Los errores TS están en archivos de Carpeta 3 (incluidos `multilingual-modality-candidates.ts`, `multilingual-negation-candidates.ts` y módulos narrativos). No corregir desde Carpeta 1 ni editar esa área.

Este resultado sí certifica la compilación y regresión automatizada de Carpeta 1 para el commit indicado; no sustituye la revisión lingüística nativa, de derechos y privacidad de los borradores.
