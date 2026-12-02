# DATA-38 — controles Unicode invisibles y spans de escritura 0.3.0

**Área:** 2 — adquisición de datos textuales  
**Prioridad:** P0 — preservar forma literal y unidades antes de interpretar  
**Módulo:** `src/source-text-units.ts`  
**API:** `observeNarrativeTextUnits(snapshot, options?)`  
**Ruta integrada:** `observeNarrativeSourceSurface(snapshot, options?)` → `textUnits`

## Brecha corregida

La clasificación previa usaba todo U+2000–U+206F como si fuese puntuación. Ese intervalo también contiene controles de formato invisibles, que no deben convertirse en marcas de puntuación ni cortar spans de texto. La versión 0.3.0 introduce una exclusión explícita, manteniendo el carácter literal:

- U+200C ZWNJ y U+200D ZWJ: controles de unión; no se tratan como puntuación.
- U+200E LRM y U+200F RLM: marcas direccionales; se preservan dentro del span.
- U+202A–U+202E: controles de embedding/override bidi; no son puntuación.
- U+2060–U+206F: controles de formato/unión/aislamiento; no son puntuación.
- U+FEFF: BOM/zero-width no-break; no es puntuación.
- U+200B ZERO WIDTH SPACE: se conserva como separador explícito de ancho cero, de modo que los límites y el texto original siguen trazables.

U+200C ya se agrupa con el grafema anterior por el segmentador propio. La corrección de unidades evita que los controles aislados de bidi y unión que están dentro del rango general de puntuación se conviertan en separadores falsos.

## Casos de regresión propios

- Persa: `می‌خواهم` y `فارسی‌زبان` mantienen ZWNJ dentro de una sola unidad ortográfica candidata.
- Urdu: `غیر‌سرکاری` conserva su ZWNJ y un único span.
- Persa/árabe/hebreo: secuencias con LRM, RLM, WORD JOINER y bidi isolates se reconstruyen literalmente y no producen unidades de puntuación por esos controles.
- Tailandés: un ZERO WIDTH SPACE entre candidatos de superficie se conserva como unidad separadora, con offsets UTF-16 exactos.

Los ejemplos son fixtures técnicos originales. No son corpus humano, gold ni evidencia de precisión léxica o de variantes dialectales.

## Contrato y límites

No se normaliza ni elimina ningún control. Las unidades conservan `surface === text.slice(start, end)`, offsets UTF-16 y orden original. Los códigos de idioma declarados no se infieren a partir de la escritura. El tratamiento de un control no interpreta su función gramatical.

La versión no añade dependencias externas ni modifica otras carpetas. No convierte spans en palabras confirmadas, ni realiza morfología, sintaxis o interpretación.

## Validación pendiente

El paquete se actualiza a 0.12.89 y se agregan tres pruebas a la suite de `2/`. La validación de typecheck/build y suite completa debe registrarse desde CI del commit que contiene estos cambios. Los contadores oficiales no cambian por esta corrección: RUNTIME-30, G-DATA-30 y G-EXTRACT-30 permanecen bajo sus puertas empíricas independientes.
