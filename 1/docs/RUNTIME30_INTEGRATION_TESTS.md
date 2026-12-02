# RUNTIME-30 — prueba integrada de los 30 idiomas

**Fecha del último avance:** 2026-12-01  
**Área:** 1 — runtime lingüístico / ingesta  
**Rama:** `main`  
**Commit de la suite ampliada:** [`f090ab1db59556424e55fa9f650c54fcc8a658ce`](https://github.com/jmpixelapp-jpg/desarrollo/commit/f090ab1db59556424e55fa9f650c54fcc8a658ce)  
**CI final:** [Cross-area contract integration #4306](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564) — `success`

## Propósito

Comprobar que el código de la carpeta 1 ejecuta entradas para los 30 idiomas base a través de APIs públicas, genera salida estructurada y conserva el texto original con offsets UTF-16 correctos. Se trata de pruebas técnicas del runtime, no de demostrar comprensión o calidad lingüística gold.

## Cambio publicado

Archivo: `1/tests/runtime-30-integration.test.mjs`.

La suite contiene dos cohortes de 30 muestras sintéticas originales redactadas específicamente para QA:
- **Cohorte A — 30 muestras ordinarias:** una por idioma base.
- **Cohorte B — 30 casos Unicode complejos:** una por idioma con rasgos ortográficos, combinantes, script o tipografía más exigentes.

Total: **60 muestras originales**, **60 casos por idioma** y **180 recorridos de segmentación** (cada muestra × grafema, palabra y oración). Las muestras no se copiaron de libros, corpus, diccionarios ni fuentes de terceros.

## Pipeline probado

1. `segmentTextDocument` lee y estructura la muestra TXT.
2. `buildCanonicalTextDocumentModel` construye el documento canónico con mapa byte↔UTF-16.
3. `profileUnicodeScriptAndDirection` comprueba los scripts y la dirección observada. Mantiene `language.tag = und` porque este perfil no detecta idioma.
4. `segmentCanonicalDocumentLanguage` recorre el documento en tres granularidades: `grapheme`, `word` y `sentence`.
5. Cada caso verifica estado completo, reconstrucción literal, cobertura sin huecos ni omisiones, spans UTF-16 contiguos, equivalencia con `text.slice()`, locale exacto sin fallback silencioso para word/sentence y script/dirección esperados.

## Matriz por idioma

| Código | Idioma | Cohorte A (script) | Cohorte B (caso complejo) | Resultado |
|---|---|---|---|---|
| `en` | Inglés | Latn | Diacríticos descompuestos y cedilla | PASS |
| `zh` | Chino mandarín | Hani | Han tradicional y puntuación CJK | PASS |
| `es` | Español | Latn | Signos interrogativos/exclamativos y combinantes | PASS |
| `fr` | Francés | Latn | Ligaduras tipográficas y acentos combinantes | PASS |
| `de` | Alemán | Latn | Umlauts y ß | PASS |
| `ru` | Ruso | Cyrl | Ё/ё y signos cirílicos | PASS |
| `ja` | Japonés | Hani + Hira | Han + Hiragana + Katakana en un bloque | PASS; dirección parcialmente determinada |
| `pt` | Portugués | Latn | Acentos, tilde y puntuación | PASS |
| `it` | Italiano | Latn | Apóstrofo tipográfico y acentos | PASS |
| `ar` | Árabe | Arab | Harakat y vocalización | PASS |
| `ko` | Coreano | Hang | Jamo conjoining y Hangul compuesto | PASS |
| `nl` | Neerlandés | Latn | Diacríticos y diéresis | PASS |
| `hi` | Hindi | Deva | Conjuntos consonánticos y matras | PASS |
| `bn` | Bengalí | Beng | Conjuntos consonánticos y vocales dependientes | PASS |
| `ur` | Urdu | Arab | Marcas vocálicas/diacríticas y RTL | PASS |
| `tr` | Turco | Latn | I/İ/ı/i y diacríticos turcos | PASS |
| `pl` | Polaco | Latn | Letras acentuadas y grupos consonánticos | PASS |
| `sv` | Sueco | Latn | Å/Ä/Ö | PASS |
| `fa` | Persa | Arab | ZWNJ, diacríticos y RTL | PASS |
| `id` | Indonesio | Latn | Ortografía y puntuación narrativa | PASS |
| `vi` | Vietnamita | Latn | Tonos precompuestos y combinantes | PASS |
| `el` | Griego | Grek | Acentos y puntuación griega | PASS |
| `he` | Hebreo | Hebr | Niqqud y RTL | PASS |
| `uk` | Ucraniano | Cyrl | Ґ/ї y diacríticos | PASS |
| `ro` | Rumano | Latn | Ș/Ț y signos diacríticos | PASS |
| `cs` | Checo | Latn | Diacríticos y grupos consonánticos | PASS |
| `th` | Tailandés | Thai | Escritura continua sin espacios entre palabras | PASS |
| `da` | Danés | Latn | Æ/Ø/Å | PASS |
| `no` | Noruego | Latn | Æ/Ø/Å | PASS |
| `ta` | Tamil | Taml | Vocales dependientes y combinantes | PASS |

## Validación final observada

Workflow [Cross-area contract integration #4306](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564), commit [`f090ab1db59556424e55fa9f650c54fcc8a658ce`](https://github.com/jmpixelapp-jpg/desarrollo/commit/f090ab1db59556424e55fa9f650c54fcc8a658ce), conclusión general `success`.

| Validación | Resultado |
|---|---:|
| Typecheck/build Área 1 | PASS |
| Typecheck/build Área 2 | PASS |
| Auditoría de los 30 paquetes propios | PASS |
| Verificación de muestras originales base 30/30 | PASS |
| Ingestión local de recursos propios en Área 2 | PASS |
| Typecheck/build Área 3 | PASS |
| Interpretación de muestras sintéticas en 30 idiomas | PASS |
| Suite Área 1 | **1112/1112** |
| Suite Área 2 | **932/932** |
| Suite Área 3 | **1372/1372** |
| Integración real 1→2→3 | **22/22** |
| Conclusión del workflow | **success** |

Se corrigió una expectativa demasiado fuerte en el test japonés: la muestra con Han/Hiragana/Katakana devuelve `partially-determined` para dirección porque el perfil detecta letras no clasificadas. El test ahora exige preservar ese estado conservador, no falsear LTR. Tras la corrección, los 30 casos complejos pasaron y Área 1 cerró 1112/1112.

## Qué demuestra / qué no demuestra

**Demuestra:** que dos muestras por cada idioma base atravesaron el pipeline público y el modelo canónico en Node.js 22 CI; que las 180 ejecuciones de segmentación reconstruyeron los textos sin huecos ni errores de offset; que se respetaron los scripts y la abstención de dirección cuando el perfil no puede determinarla con certeza.

**No demuestra:** calidad lingüística certificada por personas, precisión/recall gold, detección automática de idioma o variante, cobertura de las 97 etiquetas regionales, comprensión, traducción, análisis morfológico/sintáctico, OCR, transliteración completa, bidi visual completo ni paridad entre todas las plataformas. Una prueba sintética por idioma sigue siendo un smoke test técnico, aunque cubra más de una forma ortográfica.

La segmentación de palabra/oración usa `Intl.Segmenter` del runtime y depende de ICU/CLDR. La CI prueba Node 22; no certifica paridad en Android WebView, Electron, Windows o macOS. No se añadió ninguna dependencia funcional externa.

## Estado y próximos pasos

- Catálogo base: 30/30.
- Cohortes técnicas aprobadas: 2 por idioma base (60/60 muestras).
- Segmentaciones técnicas aprobadas: 180/180.
- Aceptación integral RUNTIME-30: pendiente; no promover contador completo.
- Variantes regionales probadas individualmente por esta suite: 0/97.
- Detección automática: pendiente; la API de perfil de escritura mantiene `und`.
- Evaluación humana/gold: pendiente.

Siguientes acciones: ampliar controles negativos, ambiguos y mixtos; probar tags regionales por separado; endurecer controles bidi y límites de párrafo/documento; evaluar estabilidad ICU entre plataformas; implementar capacidades propias todavía pendientes. Mantener el orden RUNTIME-30 → DATA-30 → COMPRENSIÓN-30.


## Nota de validación posterior — CI #4319 (snapshot documental)

El snapshot documental `20a13fbb23501a224e161330a32f867a14fd1dac` activó [Cross-area contract integration #4319](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46774137211), que concluyó `failure` por un error de sintaxis externo a Carpeta 1: `3/tests/character-motivation-goal-alignment-audit.test.mjs:73`, `SyntaxError: missing ) after argument list`. En ese workflow, Área 1 volvió a pasar **1112/1112**, Área 2 **932/932** y la integración cruzada **22/22**; Área 3 registró **1375/1376** y un fallo de carga del módulo. No se modificó ninguna ruta fuera de `1/` para corregirlo.

La validación integral verde del commit de código [`f090ab1db59556424e55fa9f650c54fcc8a658ce`](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564) sigue siendo evidencia válida para el runtime y las pruebas de Área 1 (workflow #4306 `success`). La CI posterior #4319 no debe presentarse como verde ni atribuirse al cambio de Carpeta 1. El estado global de `main` queda pendiente de que Área 3 repare y vuelva a validar ese test.

## Extensión a variantes catalogadas — CI #46802028793 (2026-12-02)

Se añadió al archivo `tests/runtime-30-integration.test.mjs` un test integrado sobre `LANGUAGE_CATALOG`: verifica 30 tags base + 67 variantes = 97 tags únicos. Para cada tag, reutiliza una muestra sintética propia del idioma base y ejecuta el documento canónico en granularidad `word` y `sentence`.

Por cada recorrido se exige:
- estado `complete`, bloque completo y cero omisiones/huecos;
- tag declarado idéntico al solicitado;
- `requestedTag === resolvedTag` y `resolution === exact` (sin fallback);
- reconstrucción literal del texto y spans UTF-16 contiguos comprobados con `slice()`.

**CI del commit** `711df27e8628c8e06c1088b5ca27d846c596a5fe`: [workflow #46802028793](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46802028793). Typecheck/build de Carpeta 1: **success**. Suite completa de Carpeta 1: **success**.

**Límite explícito:** se reutiliza una muestra sintética del idioma base para cada tag asociado. Esto prueba que el pipeline acepta y resuelve exactamente el locale catalogado y conserva texto/offsets; no demuestra diferencias dialectales, gramática regional, corpus humano, precisión gold ni aceptación RUNTIME-30. Las 67 variantes siguen pendientes de revisión lingüística específica y fixtures regionales propios.
