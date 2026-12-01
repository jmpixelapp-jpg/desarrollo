# Estado de Fase 1 — runtime de los 30 idiomas

**Corte:** 2026-12-01. **Rama:** `main`. **Estado global:** en progreso; RUNTIME-30 no se declara cerrado.

## Resultado nuevo verificado

La suite pública `tests/runtime-30-integration.test.mjs` cubre **dos muestras originales de QA por cada uno de los 30 idiomas base**: una frase ordinaria y una frase/caso Unicode más exigente. Cada una recorre `segmentTextDocument` → `buildCanonicalTextDocumentModel` → perfil Unicode de escritura/dirección → `segmentCanonicalDocumentLanguage` en grafema, palabra y oración.

- Muestras: **60/60** (30 ordinarias + 30 complejas).
- Recorridos de segmentación: **180** (60 muestras × 3 granularidades).
- Por muestra: reconstrucción exacta, cobertura completa, spans contiguos UTF-16, correspondencia `text.slice()`, locale exacto en word/sentence y ausencia de texto omitido.
- Casos complejos: signos y diacríticos, marcas combinantes, vocalización árabe/hebreo, jamo coreano, mezcla Han/Hiragana/Katakana, escrituras índicas, ZWNJ persa, tonos vietnamitas y escritura tailandesa sin espacios.
- La muestra japonesa mixta Han/Hiragana/Katakana devuelve `partially-determined` en el perfil direccional; se conserva esa abstención del runtime en lugar de imponer LTR.

**Validación final:** commit [`f090ab1db59556424e55fa9f650c54fcc8a658ce`](https://github.com/jmpixelapp-jpg/desarrollo/commit/f090ab1db59556424e55fa9f650c54fcc8a658ce); GitHub Actions [Cross-area contract integration #4306](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564), resultado general `success`. Typecheck/build de las tres áreas: `success`. Suites: Área 1 **1112/1112**, Área 2 **932/932**, Área 3 **1372/1372**; integración real 1→2→3 **22/22**. Auditoría de paquetes, verificación de muestras e ingestión de recursos locales: `success`.

El resultado prueba el recorrido técnico en Node.js 22 CI, no aceptación lingüística completa.

## Matriz individual de ejecución técnica

| # | Código | Idioma | Escritura comprobada | Dirección | Resultado CI |
|---:|---|---|---|---|---|
| 1 | `en` | Inglés | Latn | LTR | PASS (2 muestras técnicas) |
| 2 | `zh` | Chino mandarín | Hani | LTR | PASS (muestra técnica) |
| 3 | `es` | Español | Latn | LTR | PASS (muestra técnica) |
| 4 | `fr` | Francés | Latn | LTR | PASS (muestra técnica) |
| 5 | `de` | Alemán | Latn | LTR | PASS (muestra técnica) |
| 6 | `ru` | Ruso | Cyrl | LTR | PASS (muestra técnica) |
| 7 | `ja` | Japonés | Hani + Hira | LTR | PASS (muestra técnica) |
| 8 | `pt` | Portugués | Latn | LTR | PASS (muestra técnica) |
| 9 | `it` | Italiano | Latn | LTR | PASS (muestra técnica) |
| 10 | `ar` | Árabe | Arab | RTL | PASS (muestra técnica) |
| 11 | `ko` | Coreano | Hang | LTR | PASS (muestra técnica) |
| 12 | `nl` | Neerlandés | Latn | LTR | PASS (muestra técnica) |
| 13 | `hi` | Hindi | Deva | LTR | PASS (muestra técnica) |
| 14 | `bn` | Bengalí | Beng | LTR | PASS (muestra técnica) |
| 15 | `ur` | Urdu | Arab | RTL | PASS (muestra técnica) |
| 16 | `tr` | Turco | Latn | LTR | PASS (muestra técnica) |
| 17 | `pl` | Polaco | Latn | LTR | PASS (muestra técnica) |
| 18 | `sv` | Sueco | Latn | LTR | PASS (muestra técnica) |
| 19 | `fa` | Persa | Arab | RTL | PASS (muestra técnica) |
| 20 | `id` | Indonesio | Latn | LTR | PASS (muestra técnica) |
| 21 | `vi` | Vietnamita | Latn | LTR | PASS (muestra técnica) |
| 22 | `el` | Griego | Grek | LTR | PASS (muestra técnica) |
| 23 | `he` | Hebreo | Hebr | RTL | PASS (muestra técnica) |
| 24 | `uk` | Ucraniano | Cyrl | LTR | PASS (muestra técnica) |
| 25 | `ro` | Rumano | Latn | LTR | PASS (muestra técnica) |
| 26 | `cs` | Checo | Latn | LTR | PASS (muestra técnica) |
| 27 | `th` | Tailandés | Thai | LTR | PASS (muestra técnica) |
| 28 | `da` | Danés | Latn | LTR | PASS (muestra técnica) |
| 29 | `no` | Noruego | Latn | LTR | PASS (muestra técnica) |
| 30 | `ta` | Tamil | Taml | LTR | PASS (muestra técnica) |

**Alcance del resultado:** PASS significa que las dos muestras sintéticas originales de ese idioma recorrieron correctamente el pipeline técnico probado. No significa precisión lingüística certificada, corpus empírico, gold humano, comprensión, traducción ni cobertura de todas las variantes. En japonés, el perfil de la muestra mixta no fuerza la dirección: informa `partially-determined`.

## Contadores que deben mantenerse separados

- Catálogo base declarado: **30/30**.
- Idiomas base con dos cohortes de smoke test técnico: **30/30**.
- Muestras sintéticas ejecutadas: **60/60**.
- Recorridos de segmentación: **180/180** (grafema, palabra y oración para cada muestra).
- Aceptación integral RUNTIME-30: **pendiente; no sumar 30/30 aceptados**.
- Variantes regionales probadas individualmente por esta suite: **0/97**.
- Detección automática de idioma: **no implementada por estas pruebas**; el perfil de escritura conserva `language.tag = und`.
- Corpus gold y evaluación humana por idioma: **no aportados por estas muestras**.
- CI #4306: Área 1 1112/1112; Área 2 932/932; Área 3 1372/1372; integración cruzada 22/22; workflow `success`.


## Límites actuales

1. Las 60 muestras se redactaron específicamente para pruebas de Motor Literario; son fixtures sintéticos originales, no documentos humanos ni corpus representativo.
2. La segmentación de palabra/oración usa `Intl.Segmenter` del runtime anfitrión y depende de ICU/CLDR. Este CI prueba el entorno Node 22; no certifica igualdad de resultados en Android WebView, Electron, Windows o macOS.
3. El perfil de escritura reconoce scripts, pero no identifica idioma: árabe, urdu y persa siguen separados por locale declarado, no por detección. Para texto mixto japonés puede devolver `partially-determined`; no se debe forzar dirección.
4. No se cierra aquí morfología, sintaxis, cláusulas, diálogo, transliteración, OCR, bidi visual completo, dialectos ni variantes.
5. Los tests sintéticos no permiten medir precisión/recall, falsos positivos/negativos ni calidad lingüística humana.
6. Los 97 tags regionales no están probados individualmente por este recorrido.

## Próximo trabajo de RUNTIME-30

1. Ampliar muestras negativas, ambiguas, mixtas, largas y adversas por idioma; la primera tanda de dos muestras por idioma ya está verde en CI.
2. Probar cada variante aceptada por el catálogo, separando idioma base y tag regional.
3. Profundizar en controles bidi, límites de párrafo/frase, regionalización de puntuación, texto mixto y secuencias Unicode más largas; los primeros casos de combinantes, vocalización, jamo, japonés mixto y Thai ya pasan.
4. Revisar si el runtime debe sustituir la dependencia de ICU/CLDR por algoritmos propios; no añadir paquetes funcionales de terceros.
5. Integrar resultados de cada operación en la matriz sin convertir una prueba de humo en aprobación de calidad.
6. Mantener separados RUNTIME-30, DATA-30 y COMPRENSIÓN-30.

No aumentar el contador de aceptación integral hasta tener código, tests específicos, integración y evidencia de límites para todos los criterios del documento de responsabilidad. El estado 30/30 aquí se refiere solo a recorrido técnico con dos fixtures por idioma.

## Nota de validación posterior — CI #4319 (snapshot documental)

El snapshot documental `20a13fbb23501a224e161330a32f867a14fd1dac` activó [Cross-area contract integration #4319](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46774137211), que concluyó `failure` por un error de sintaxis externo a Carpeta 1: `3/tests/character-motivation-goal-alignment-audit.test.mjs:73`, `SyntaxError: missing ) after argument list`. En ese workflow, Área 1 volvió a pasar **1112/1112**, Área 2 **932/932** y la integración cruzada **22/22**; Área 3 registró **1375/1376** y un fallo de carga del módulo. No se modificó ninguna ruta fuera de `1/` para corregirlo.

La validación integral verde del commit de código [`f090ab1db59556424e55fa9f650c54fcc8a658ce`](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46773457564) sigue siendo evidencia válida para el runtime y las pruebas de Área 1 (workflow #4306 `success`). La CI posterior #4319 no debe presentarse como verde ni atribuirse al cambio de Carpeta 1. El estado global de `main` queda pendiente de que Área 3 repare y vuelva a validar ese test.