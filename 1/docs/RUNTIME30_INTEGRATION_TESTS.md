# RUNTIME-30 — prueba integrada de 30 idiomas

**Fecha:** 2026-12-01  
**Área:** 1 — runtime lingüístico / ingesta  
**Rama:** `main`  
**Commit de la prueba:** [`d776f4afbbf6dc7c89b7e0c0c47d6e4eb9b29949`](https://github.com/jmpixelapp-jpg/desarrollo/commit/d776f4afbbf6dc7c89b7e0c0c47d6e4eb9b29949)  
**CI:** [Cross-area contract integration #4279](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46772163478) — `success`

## Propósito

Comprobar que el código existente de la carpeta 1 no se limite a aceptar etiquetas: debe ejecutar una entrada en cada idioma base a través de APIs públicas, generar salida estructurada y conservar fielmente el texto y sus offsets UTF-16.

## Cambio publicado

Archivo: `tests/runtime-30-integration.test.mjs`.

La suite contiene 30 casos de idioma y un control final del catálogo. Las muestras son frases originales redactadas para QA, una por cada idioma base, en el orden oficial del proyecto. No se copiaron libros, corpus, diccionarios ni frases de terceros.

## Pipeline probado

1. `segmentTextDocument` lee y estructura la muestra TXT.
2. `buildCanonicalTextDocumentModel` construye el documento canónico con mapa byte↔UTF-16.
3. `profileUnicodeScriptAndDirection` comprueba la escritura y dirección esperadas; conserva `language.tag = und` porque esta operación no detecta idioma.
4. `segmentCanonicalDocumentLanguage` recorre el documento en tres granularidades: `grapheme`, `word` y `sentence`.
5. El test verifica reconstrucción exacta, cobertura completa, segmentos contiguos, spans UTF-16 absolutos, correspondencia entre cada span y `text.slice()`, locale resuelto sin fallback y ausencia de omisiones.

Resultado: **30 idiomas × 3 granularidades = 90 recorridos**.

## Matriz de casos

| Código | Idioma | Escritura esperada | Dirección |
|---|---|---|---|
| `en` | Inglés | Latn | LTR |
| `zh` | Chino mandarín | Hani | LTR |
| `es` | Español | Latn | LTR |
| `fr` | Francés | Latn | LTR |
| `de` | Alemán | Latn | LTR |
| `ru` | Ruso | Cyrl | LTR |
| `ja` | Japonés | Hani + Hira | LTR |
| `pt` | Portugués | Latn | LTR |
| `it` | Italiano | Latn | LTR |
| `ar` | Árabe | Arab | RTL |
| `ko` | Coreano | Hang | LTR |
| `nl` | Neerlandés | Latn | LTR |
| `hi` | Hindi | Deva | LTR |
| `bn` | Bengalí | Beng | LTR |
| `ur` | Urdu | Arab | RTL |
| `tr` | Turco | Latn | LTR |
| `pl` | Polaco | Latn | LTR |
| `sv` | Sueco | Latn | LTR |
| `fa` | Persa | Arab | RTL |
| `id` | Indonesio | Latn | LTR |
| `vi` | Vietnamita | Latn | LTR |
| `el` | Griego | Grek | LTR |
| `he` | Hebreo | Hebr | RTL |
| `uk` | Ucraniano | Cyrl | LTR |
| `ro` | Rumano | Latn | LTR |
| `cs` | Checo | Latn | LTR |
| `th` | Tailandés | Thai | LTR |
| `da` | Danés | Latn | LTR |
| `no` | Noruego | Latn | LTR |
| `ta` | Tamil | Taml | LTR |

## Validación observada

En el workflow #4279:
- typecheck independiente de Área 1: `success`;
- build independiente de Área 1: `success`;
- suite `npm test --prefix 1`: `success`;
- typecheck/build y suites de las Áreas 2 y 3: `success`;
- paso de integración real entre las áreas: `success`;
- conclusión general del workflow: `success`.

La suite Área 1 se ejecuta por el script `npm test`, que incluye `node --test tests/*.test.mjs`; por ello la nueva prueba forma parte del conjunto completo y no se ejecuta como un script aislado. El workflow utiliza Node.js 22.

## Qué demuestra / qué no demuestra

**Demuestra:** que en el entorno de CI, una muestra por cada idioma base atravesó el pipeline público de documento canónico; que los scripts/direcciones declarados en el test se observaron; que grafemas, palabras y oraciones reconstruyeron el texto original sin pérdida ni desplazamiento de offsets.

**No demuestra:** precisión de segmentación lingüística comparable con revisión humana; detección de idioma o variante; cobertura de las 97 etiquetas regionales; análisis morfológico/sintáctico, cláusulas o diálogo; OCR; transliteración; resolución bidi visual completa; corpus empírico humano ni gold adjudicado. Una muestra sintética por idioma es un smoke test, no un benchmark representativo.

La segmentación de palabra/oración actual usa `Intl.Segmenter` del runtime y depende de ICU/CLDR. La CI prueba Node 22; no certifica paridad en Android WebView, Electron, Windows o macOS. No se añadió ninguna dependencia funcional externa.

## Estado y próximos pasos

- Catálogo: 30/30.
- Smoke test del recorrido técnico: 30/30.
- Aceptación integral RUNTIME-30: pendiente; no promover contador completo.
- Variantes regionales probadas individualmente por esta suite: 0/97.
- Detección automática: pendiente; la API de perfil de escritura mantiene `und`.

Siguientes acciones: ampliar casos difíciles/ambiguos y negativos por idioma, probar tags regionales por separado, cubrir escrituras mixtas y marcas combinantes, evaluar estabilidad ICU entre plataformas y completar operaciones propias por idioma. Mantener el orden de fases RUNTIME-30 → DATA-30 → COMPRENSIÓN-30.
