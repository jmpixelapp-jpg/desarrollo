# Estado de Fase 1 — runtime de los 30 idiomas

**Corte:** 2026-12-01. **Rama:** `main`. **Estado global:** en progreso; RUNTIME-30 no se declara cerrado.

## Resultado nuevo verificado

Se publicó `tests/runtime-30-integration.test.mjs` en el commit [`d776f4afbbf6dc7c89b7e0c0c47d6e4eb9b29949`](https://github.com/jmpixelapp-jpg/desarrollo/commit/d776f4afbbf6dc7c89b7e0c0c47d6e4eb9b29949).

La ejecución integrada validada por GitHub Actions [Cross-area contract integration #4279](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46772163478) terminó en `success`. En ese mismo workflow:
- typecheck y build independientes de Área 1: `success`;
- suite `npm test --prefix 1` (incluye `node --test tests/*.test.mjs` y benchmark configurado): `success`;
- integración cruzada de las tres áreas: `success`.

La prueba nueva procesa **30/30 idiomas base × tres granularidades (grafema, palabra y oración)** mediante el camino público de Área 1: lectura/segmentación TXT → modelo canónico → perfil Unicode de escritura/dirección → segmentación lingüística del documento. En cada caso verifica salida no vacía/estructurada para el texto de muestra, reconstrucción literal exacta, continuidad de offsets UTF-16, correspondencia de cada span con `text.slice()`, locale sin fallback silencioso y ausencia de texto omitido. Para cada idioma comprueba además la escritura y dirección esperadas.

## Matriz individual de ejecución técnica

| # | Código | Idioma | Escritura comprobada | Dirección | Resultado CI |
|---:|---|---|---|---|---|
| 1 | `en` | Inglés | Latn | LTR | PASS (muestra técnica) |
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

**Alcance del resultado:** PASS significa que una muestra sintética original de ese idioma recorrió correctamente el pipeline técnico probado. No significa precisión lingüística certificada, corpus empírico, gold humano, comprensión, traducción ni cobertura de todas las variantes.

## Contadores que deben mantenerse separados

- Catálogo base declarado: **30/30**.
- Recorrido técnico de smoke test integrado: **30/30** en esta CI (90 ejecuciones de segmentación: 30 idiomas × 3 granularidades).
- Aceptación integral RUNTIME-30: **pendiente; no sumar 30/30 aceptados**.
- Variantes regionales probadas individualmente por esta nueva suite: **0/97**.
- Detección automática de idioma: **no implementada por esta prueba**; el perfil de escritura conserva `language.tag = und`.
- Corpus gold y evaluación humana por idioma: **no aportados por estas muestras**.

## Límites actuales

1. Las muestras se redactaron específicamente para pruebas de Motor Literario; son fixtures sintéticos originales, no documentos humanos ni corpus representativo.
2. La segmentación de palabra/oración usa `Intl.Segmenter` del runtime anfitrión y depende de ICU/CLDR. Este CI prueba el entorno Node 22 del workflow; no certifica igualdad de resultados en Android WebView, Electron, Windows o macOS.
3. El perfil de escritura reconoce las escrituras esperadas, pero no identifica idioma: árabe, urdu y persa siguen separados por locale declarado, no por detección.
4. No se cierra aquí morfología, sintaxis, cláusulas, diálogo, transliteración, OCR, bidi visual completo, dialectos ni variantes.
5. Los tests sintéticos no permiten medir precisión/recall, falsos positivos/negativos ni calidad lingüística humana.

## Próximo trabajo de RUNTIME-30

1. Ampliar muestras positivas, negativas, adversas y ambiguas por idioma y por escritura, sin depender de una sola frase.
2. Probar cada variante aceptada por el catálogo, separando idioma base y tag regional.
3. Añadir pruebas de casos difíciles: combinantes, vocalización, jamo, Han/Hiragana/Katakana, Thai sin espacios, diacríticos, puntuación regional, texto mixed y controles bidi.
4. Revisar si el runtime debe sustituir la dependencia de ICU/CLDR por algoritmos propios; no añadir paquetes funcionales de terceros.
5. Integrar resultados de cada operación en la matriz sin convertir una prueba de humo en aprobación de calidad.
6. Mantener separados RUNTIME-30, DATA-30 y COMPRENSIÓN-30.

No aumentar el contador de aceptación integral hasta tener código, tests específicos, integración y evidencia de límites para todos los criterios del documento de responsabilidad.