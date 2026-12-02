# OWN-BASE-APOLOGY-GRATITUDE-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-apology-gratitude-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base × 2 actos pragmáticos = 60 registros.

## Contenido

- 30 disculpas por una acción propia, con reconocimiento de la incidencia y compromiso explícito de reparación futura (`apology-with-repair-commitment`).
- 30 expresiones de agradecimiento que reconocen una ayuda concreta de otra persona (`gratitude-for-assistance`).

Idiomas: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no, ta. Se escribió cada ejemplo directamente en la lengua objetivo; no se generó mediante traducción de una frase única.

## Integridad

Cada fila incluye la oración completa, metadatos de autoría y procedencia, estado `candidate`, variante base y offsets UTF-16. Las disculpas anotan marcador del acto, contenido de responsabilidad y compromiso de reparación. Los agradecimientos anotan el marcador de gratitud y la acción beneficiosa reconocida.

Prevalidación de generación: **60 registros**, **30/30 idiomas**, **60 IDs únicos**, **60 oraciones únicas** y **210 spans UTF-16 exactos** (4 × 30 disculpas y 3 × 30 agradecimientos).

## Verificación

- Verificador: `scripts/verify-own-apology-gratitude-60.mjs`.
- Pruebas: `tests/own-apology-gratitude-60.test.mjs`.
- Comando: `npm run verify:apology-gratitude`.

La validación estructural no equivale a validación pragmática o lingüística humana. Son borradores originales asistidos por IA; revisión nativa/regional, derechos y privacidad pendientes. No son corpus empírico, gold ni paquetes aprobados o integrados.


## CI confirmada — workflow #46816780039

El workflow [Cross-area contract integration #46816780039](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46816780039), sobre el commit que contiene la tanda, terminó en **success**. Área 1: type-check/build PASS y **1224/1224** pruebas PASS (incluye los cuatro tests nuevos). Área 2: **1013/1013**; Área 3: **1556/1556**; integración cruzada: **23/23**. Esto acredita la validación automatizada del repositorio para ese commit, no una aprobación lingüística nativa de los borradores.
