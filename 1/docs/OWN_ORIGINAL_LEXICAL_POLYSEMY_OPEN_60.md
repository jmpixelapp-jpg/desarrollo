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
