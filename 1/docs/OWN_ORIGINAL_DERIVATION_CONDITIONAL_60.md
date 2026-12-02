# Derivación y subordinación condicional — 30 idiomas

**Lote:** `OWN-BASE-DERIV-COND-60-2026-12-01` · **Versión:** 0.1.0 · **Fecha:** 2026-12-01  
**Archivo:** `data/own-language-packs/drafts/own-original-derivation-conditional-60-v0.1.0.jsonl`  
**Commit del archivo:** `451cf65d4be2030d58e0e4e3093245f1078d620c`

## Contenido producido

Se añadieron **60 registros**, dos por cada uno de los 30 idiomas base:

| Familia | Registros | Contenido |
|---|---:|---|
| Morfología | 30 | Derivación, composición, nominalización o formación adjetival según los recursos de cada lengua. |
| Sintaxis | 30 | Oración condicional con nexo, subordinada, principal y relación candidata. |

La formación de palabras se representa de manera tipológica: sufijos donde existen, composición, patrones de raíz y esquema, reduplicación/afijación o nominalización. No se fuerza un único modelo de morfología para las 30 lenguas.

## Cobertura

`ar` · `bn` · `cs` · `da` · `de` · `el` · `en` · `es` · `fa` · `fr` · `he` · `hi` · `id` · `it` · `ja` · `ko` · `nl` · `no` · `pl` · `pt` · `ro` · `ru` · `sv` · `ta` · `th` · `tr` · `uk` · `ur` · `vi` · `zh`

Cada fila incluye tag e identidad lingüística, escritura, dirección, familia, clase, contenido directamente en la lengua objetivo y estado candidato. La autoría se declara como borrador original asistido; `translatedFrom: null`, `externalTextCopied: false` y `no-third-party-dataset-used`. Revisión nativa, derechos y privacidad siguen pendientes; no es corpus humano, gold ni recurso integrado.

## Verificación post-publicación

- Recuperación de `main` y parseo JSONL: **60/60**.
- Idiomas: **30/30**, dos registros por idioma.
- IDs únicos: **60/60**.
- Spans UTF-16 de conector, subordinada y principal: **PASS**.
- Bytes UTF-8: **73,364**.
- SHA-256: `19febea4a927de459b72c475748f00e87de8ed5955f3aa18a022e3bb866d9ecf`.

No se ejecutaron typecheck/build/CI porque la entrega modifica datos, no runtime. La comprobación estructural no equivale a revisión lingüística humana.

## Próxima ampliación

Añadir cláusulas relativas y completivas, pares mínimos sintácticos, formas derivadas adicionales y patrones de concordancia por idioma. Después, crear más contextos discursivos sin reutilizar el mismo texto ni presentar ejemplos candidatos como reglas aprobadas.
