# DATA-33 — Observador propio de puntuación 0.1.0

**Código:** `src/source-punctuation-observations.ts`  
**API:** `observeNarrativePunctuation(snapshot, options?)`  
**Integración:** `observeNarrativeSourceSurface(snapshot, options?)`, propiedad `punctuation`.

## Alcance

Recupera signos como spans literales sobre la instantánea original. Cada marca conserva código de punto, rol tipográfico candidato, fragmento exacto y offsets UTF-16. Los roles diferencian terminación, interrogación, separadores, comillas, delimitadores, guiones, elipsis, barras y otras marcas. No determina si un signo es correcto ni atribuye voz o diálogo.

La tabla es interna, explícita y parcial; no representa toda la categoría Unicode de puntuación ni todas las convenciones regionales. No detecta idioma o variante. No normaliza ni corrige el texto. El productor no usa dependencias ni programas funcionales de terceros.

## Regresión específica griega

U+037E (Greek question mark) se clasifica como `interrogative`; U+003B (punto y coma ASCII) sigue como `separator`. Ambos casos se verifican de forma independiente.

## Presupuestos

`maxTextUnits`, `maxCodePoints` y `maxMarks` limitan el recorrido. Al detenerse, devuelve `status: partial` y `unprocessedRange` con el primer offset UTF-16 pendiente. La capa combinada expone `maxPunctuationMarks` y propaga estado/rango parciales.

## Evidencia y límites

Las pruebas nuevas recorren fixtures técnicos propios de los 30 códigos y verifican `text.slice(start,end) === surface`. Las muestras son sintéticas y no constituyen corpus humano, gold ni evaluación lingüística. No acreditan las 97 variantes ni abren RUNTIME-30, G-DATA-30 o G-EXTRACT-30.
