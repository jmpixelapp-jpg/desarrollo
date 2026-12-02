# Léxico contextual original — 6 conceptos × 30 idiomas (v0.1.0)

**Lote:** `CONTEXTUAL-LEXICON-180-2026-12-02`  
**Archivo:** `data/own-language-packs/drafts/own-contextual-lexicon-6x30-v0.1.0.jsonl`  
**Estado:** borrador original asistido; fuera de manifiestos activos.

## Contenido incorporado

Se añadieron **180 entradas nuevas**, seis por cada uno de los 30 idiomas base. Cada registro contiene lema, clase gramatical, definición contextual redactada en la lengua indicada, una oración original de uso, dominio semántico, escritura/dirección, declaración de autoría y estado de revisión.

| Concepto | Tipo | Dominio |
|---|---|---|
| `COMPASS` | Sustantivo | Orientación |
| `HAND_LANTERN` | Sustantivo | Herramientas e iluminación |
| `FOOTPRINT_MARK` | Sustantivo | Movimiento y huellas |
| `DOOR_HINGE` | Sustantivo | Objetos y estructuras |
| `WATER_RIPPLE` | Sustantivo | Agua y movimiento |
| `WHISPER` | Verbo | Comunicación |

Son conceptos no incluidos en los tres recursos léxicos previos (16 + 32 + 32 por idioma). El verificador compara también IDs, conceptos y lemas con los 80 registros anteriores de cada lengua y exige cero solapamientos. El campo `glossEs` funciona como ancla de identificación semántica; las definiciones y los ejemplos están redactados directamente en el idioma objetivo y no se generan traduciendo una oración pivote.

## Cobertura

| Código | Idioma | Entradas |
|---|---|---:|
| en | Inglés | 6 |
| zh | Chino mandarín | 6 |
| es | Español | 6 |
| fr | Francés | 6 |
| de | Alemán | 6 |
| ru | Ruso | 6 |
| ja | Japonés | 6 |
| pt | Portugués | 6 |
| it | Italiano | 6 |
| ar | Árabe | 6 |
| ko | Coreano | 6 |
| nl | Neerlandés | 6 |
| hi | Hindi | 6 |
| bn | Bengalí | 6 |
| ur | Urdu | 6 |
| tr | Turco | 6 |
| pl | Polaco | 6 |
| sv | Sueco | 6 |
| fa | Persa | 6 |
| id | Indonesio | 6 |
| vi | Vietnamita | 6 |
| el | Griego | 6 |
| he | Hebreo | 6 |
| uk | Ucraniano | 6 |
| ro | Rumano | 6 |
| cs | Checo | 6 |
| th | Tailandés | 6 |
| da | Danés | 6 |
| no | Noruego | 6 |
| ta | Tamil | 6 |
| **Total** | **30 idiomas** | **180** |

## Controles y estados

El verificador exige 180 filas, 30 idiomas, seis conceptos únicos por lengua, lema y clase gramatical, definición/ejemplo presentes, perfiles de escritura y dirección, IDs únicos, procedencia propia y estados de revisión sin aprobar. Compara el contenido con los 80 registros léxicos anteriores por idioma (core v0.1, expansión activa v0.2 y borrador v0.3) y rechaza solapamientos de ID, concepto o lema. Calcula SHA-256 y byteLength sobre los bytes UTF-8 exactos.

- Revisión por hablantes competentes: pendiente.
- Derechos y privacidad: pendientes de comprobación.
- Corpus humano empírico: 0.
- Gold adjudicado: 0.
- Integración a manifiestos activos: false.
- Efecto en READY_OFFLINE/G-DATA-30: ninguno.

No se afirma que las formas sean variantes regionales ni que estén validadas por hablantes nativos. La revisión humana deberá poder corregir lemas, definiciones y ejemplos sin perder el historial de esta versión preliminar.

## Verificación reproducible

- Script: `scripts/verify-own-contextual-lexicon-180.mjs`
- Pruebas: `tests/own-contextual-lexicon-180.test.mjs`
- Comando: `npm --prefix 1 run verify:contextual-lexicon-180`

El archivo permanece en `drafts/`; no se alteran `manifest.json` ni los recursos activos de Área 2. La integración requerirá ampliar primero el contrato compartido de ingestión y completar revisión lingüística y de derechos.


## CI CONTEXTUAL-LEXICON-180 #46782440924 — resultado (2026-12-02)

Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46782440924  
Commit de contenido y verificación probado: `e804563974d6b01ef17fd0f39165595ef867bbab`.

- Type-check/build de Áreas 1, 2 y 3: PASS.
- Área 1: **1131/1131 pruebas PASS**; incluye las cuatro pruebas nuevas del lote contextual.
- Área 2: **936/936 PASS**.
- Auditoría de corpus QA 30 idiomas / 97 variantes: PASS.
- Integración real 1→2→3: **23/23 PASS**.
- Área 3: **1412/1413**; un fallo en `3/tests/narrative-temporal-relation-candidates.test.mjs:59`, test de simultaneidad para hindi (`hi`, esperado 1, observado 0).
- Workflow general: **FAILURE** únicamente por esa prueba de Área 3. No atribuirlo al lote léxico y no modificar archivos de `3/`.

**Cierre de esta entrega:** 180 entradas contextuales nuevas verificadas por Área 1, seis por cada idioma base; el comprobador contrasta IDs, conceptos y lemas frente a los 80 elementos léxicos anteriores de cada idioma. Los datos continúan fuera de manifiestos y con revisión/derechos/privacidad pendientes.
