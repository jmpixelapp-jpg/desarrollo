# DATA-62 — regresión integrada de presupuesto y cola UTF-16 en 97 variantes

**Fecha:** 2026-12-02 · **Área:** `2/` · **Prioridad:** DATA-30 P0 · **Paquete:** 0.27.0.

## Objetivo

Comprobar que una entrada extensa de cada uno de los 97 tags puede alcanzar un presupuesto reducido sin que la adquisición oculte el truncamiento, invente offsets ni incluya texto fuente en el reporte.

## Implementación

Se añade una regresión integrada a `tests/written-corpus-30.test.mjs`. Toma la narración larga ya existente de cada tag (30 códigos base + 67 regionales) y la procesa mediante `acquireSourceText` con `maxCodePoints: 32`, usando el catálogo local de variantes.

Para cada una de las 97 narraciones se exige:

- `status: partial`.
- `unprocessedRange` presente, con final igual a la longitud UTF-16 original.
- `processedTextUnits === unprocessedRange.start`, estrictamente menor que el largo total.
- Como máximo 32 puntos de código observados.
- Ningún texto fuente ni superficies literales expuestas en el recibo predeterminado.
- SHA-256 presente y cola literal preservada.
- El límite no corta un par sustituto UTF-16.

La prueba usa contenido original del proyecto y no añade nuevos textos ni altera el corpus. No cambia límites por defecto ni altera la adquisición de producción.

## Validación pendiente

**CI DATA-62 confirmada:** run [46830680276](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46830680276), HEAD `77d6c5f2dba46f8d7e09f6cacffe0fabd33d43f8`. Typecheck/build de Área 2: success; suite Área 2: **1.022/1.022 pass, 0 fail**; auditoría QA 30 idiomas / 97 variantes: success. El nuevo test ejecutó las 97 narraciones largas con `maxCodePoints: 32` y pasó todas las aserciones de parcialidad, rango UTF-16, cola literal, presupuesto y privacidad. El workflow global terminó failure por el build independiente de Área 3; por esa dependencia se omitieron la suite de Área 3 y la integración. No se modificó Área 3.

## Límite

Este caso demuestra el manejo técnico de presupuesto y cola para las narraciones largas actuales. No prueba por sí solo todos los límites de cada extractor ni certifica segmentación lingüística, calidad dialectal, autoría humana o gold. Los 582 escritos siguen siendo AI-assisted original project writing. G-DATA-30 y G-EXTRACT-30 no cambian; interpretación BLOQUEADA.
