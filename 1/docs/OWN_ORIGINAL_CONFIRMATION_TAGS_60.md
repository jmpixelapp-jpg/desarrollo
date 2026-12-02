# DATA-75 — Preguntas confirmatorias con marcador final (60 muestras / 30 idiomas)

**Lote:** `OWN-BASE-CONFIRMATION-TAGS-60-2026-12-02`  
**Fecha:** 2026-12-02 UTC  
**Estado:** borrador original asistido por IA; no aprobado ni integrado.

## Alcance

Se añadieron dos construcciones por cada uno de los 30 idiomas base: 30 aserciones afirmativas y 30 negativas seguidas de una expresión final que solicita confirmar o corregir la proposición. Se registran tanto marcadores independientes como partículas que pueden estar unidas a la aserción.

No se fuerza una oposición morfológica común entre formas positivas y negativas. El lote no afirma que las lenguas compartan sintaxis, prosodia, registro o fuerza pragmática.

## Archivo y anotación

- Datos: `data/own-language-packs/drafts/own-original-confirmation-tags-60-v0.1.0.jsonl`.
- Campos: perfil declarado, polaridad, aserción, marcador, intención confirmatoria y spans UTF-16.
- Cobertura: 60 filas, 30 idiomas, 30 afirmativas y 30 negativas.
- Integración: `packageIntegration: false`; no se alteran manifiestos, catálogos ni paquetes activos.

## Verificación

Desde `1/`:

```sh
npm run verify:confirmation-tags
node --test tests/own-confirmation-tags-60.test.mjs
```

La comprobación mecánica valida JSONL, perfiles, cobertura, unicidad, procedencia, estados de revisión y offsets UTF-16 de oración, aserción y marcador. No certifica naturalidad, entonación ni equivalencia pragmática.

## Procedencia, límites y revisión

Las 60 muestras son redacción original asistida por IA para Motor Literario, compuesta directamente en cada lengua objetivo; no se copiaron ni importaron corpus, diccionarios, traducciones o datasets de terceros. La similitud de intención es una guía de diseño, no una afirmación de traducción literal.

Siguen pendientes revisión por hablantes competentes de cada lengua/variante, registro, prosodia, derechos y privacidad. No son corpus humanos/empíricos, no son gold, no constituyen adquisición de datos reales validados ni deben usarse como evidencia de precisión lingüística. No actualizan DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.

**CI del commit:** pendiente hasta consultar GitHub Actions; no declarar PASS anticipadamente.


## Validación CI — workflow #46841259277

La ejecución sobre el commit f2309f7a64fa2c07985d99bd302b22149967926e confirmó:

- Typecheck/build de Carpeta 1: PASS.
- Suite completa de Carpeta 1: 1.428/1.428 PASS, 0 fallos.
- Verificador DATA-75: 60 registros, 30/30 idiomas, 30 afirmativos y 30 negativos; 95.374 bytes UTF-8; SHA-256 3949b12851e3f83f0ff0730e3ef58a91b14a3a6d92bf7d90522585c2fb3aad29.

El workflow global terminó en FAILURE por errores TypeScript en el build independiente de Carpeta 3 (módulos narrativos). La suite de Carpeta 3 y la integración cruzada se omitieron. Los resultados satisfactorios de Carpeta 1 se mantienen diferenciados de ese fallo ajeno.
