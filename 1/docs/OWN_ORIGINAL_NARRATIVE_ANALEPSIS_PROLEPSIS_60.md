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
