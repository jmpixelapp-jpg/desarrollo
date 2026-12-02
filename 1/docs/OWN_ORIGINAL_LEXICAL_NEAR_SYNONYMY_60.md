# OWN-BASE-LEXICAL-NEAR-SYNONYMY-60 — 30 idiomas

**Fecha:** 2026-12-02  
**Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-original-lexical-near-synonymy-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), fuera de paquetes activos.

## Contenido incorporado

Se añadieron 60 pares contextuales, dos por cada uno de los 30 idiomas base:

- **30 pares para inicio/emprendimiento de un viaje** antes del amanecer.
- **30 pares para finalización de un informe** antes del mediodía.

Cada par ofrece dos oraciones alternativas que expresan un marco semántico próximo. Se anotan las formas superficiales completas y sus spans; cuando una alternativa usa una construcción pluriverbal, se conserva completa. La categoría deliberadamente es **sinonimia aproximada contextual**, no identidad absoluta: las alternativas pueden diferir en aspecto, registro, foco del evento o matiz de resultado.

Idiomas cubiertos: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta.

## Contrato y verificación

Cada fila incluye ID, grupo, idioma/tag, escritura ISO 15924, dirección, marco semántico, dos expresiones, dos oraciones alternativas, spans UTF-16 y nota de matiz.

Verificador: `scripts/verify-own-lexical-near-synonymy-60.mjs`  
Pruebas: `tests/own-lexical-near-synonymy-60.test.mjs`  
Comando: `npm run verify:lexical-near-synonymy`

La verificación comprueba 60 filas, 30/30 idiomas, un par por marco semántico en cada idioma, 120 oraciones alternativas, unicidad de IDs/oraciones, scripts/dirección, correspondencia entre expresión y ejemplo, procedencia y offsets UTF-16.

## Límites

Los textos son borradores originales asistidos por IA, redactados directamente en cada lengua, no traducciones ni contenido copiado. La naturalidad, la proximidad semántica y las preferencias de uso local requieren revisión por hablantes competentes. La sinonimia no se afirma como absoluta. Revisión humana, derechos y privacidad pendientes; no son corpus humano/empírico, gold, aprobados ni integrados. El lote suma únicamente CONTENIDO-30; no modifica DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.
