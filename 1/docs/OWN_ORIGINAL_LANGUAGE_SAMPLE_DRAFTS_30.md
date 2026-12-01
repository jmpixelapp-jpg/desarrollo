# Colección de muestras textuales originales — 30 idiomas (v0.1.0)

**Área:** 1 — Ingesta  
**LNG:** 011B, material preliminar para revisión y futura preparación de corpus  
**Fecha:** 2026-12-01  
**Rama:** `main`  
**Política:** PROPIO-01  
**Estado:** 90 muestras originales en borrador; ninguna aprobada como corpus empírico ni como gold.

## 1. Qué se creó

Se redactaron tres textos breves distintos para cada idioma base del catálogo: una descripción, una micro-narración y un diálogo de dos turnos. El lote contiene **30 idiomas × 3 muestras = 90 registros JSONL**. Los textos se compusieron expresamente para el proyecto, sin copiar ni importar corpus, diccionarios, ejemplos o traducciones de terceros.

Archivo: `data/own-language-packs/drafts/own-original-language-samples-30-v0.1.0.jsonl`.

Los registros incluyen ID estable, código/tag base, nombre del idioma, escritura(s) de referencia, dirección, tipo de muestra, tema, texto, declaración de autoría asistida y estados separados de revisión.

## 2. Cobertura exacta

| Código | Idioma | Muestras |
|---|---|---:|
| en | Inglés | 3 |
| zh | Chino mandarín (borrador en escritura simplificada) | 3 |
| es | Español | 3 |
| fr | Francés | 3 |
| de | Alemán | 3 |
| ru | Ruso | 3 |
| ja | Japonés | 3 |
| pt | Portugués | 3 |
| it | Italiano | 3 |
| ar | Árabe | 3 |
| ko | Coreano | 3 |
| nl | Neerlandés | 3 |
| hi | Hindi | 3 |
| bn | Bengalí | 3 |
| ur | Urdu | 3 |
| tr | Turco | 3 |
| pl | Polaco | 3 |
| sv | Sueco | 3 |
| fa | Persa (farsi) | 3 |
| id | Indonesio | 3 |
| vi | Vietnamita | 3 |
| el | Griego | 3 |
| he | Hebreo | 3 |
| uk | Ucraniano | 3 |
| ro | Rumano | 3 |
| cs | Checo | 3 |
| th | Tailandés | 3 |
| da | Danés | 3 |
| no | Noruego (borrador Bokmål) | 3 |
| ta | Tamil | 3 |
| **Total** | **30 idiomas base** | **90** |

El lote cubre solamente los 30 tags base. No cubre las 67 variantes regionales adicionales del alcance maestro (97 tags en total).

## 3. Qué demuestra y qué no demuestra

**Demuestra:** que existe un primer conjunto de textos redactados para cada uno de los 30 idiomas base; los 90 registros se pueden almacenar en UTF-8 JSONL y auditar por ID, idioma, tipo, bytes y SHA-256 mediante un verificador propio.

**No demuestra:** calidad nativa, corrección dialectal, exhaustividad léxica, cobertura de variantes, independencia de fuentes humanas, corpus empírico, derecho definitivo de explotación, anotación lingüística ni calidad gold. Los tres textos por idioma son demasiado pequeños para satisfacer los umbrales de corpus de `LANGUAGE_CORPUS_JSONL.md`.

## 4. Separación de aceptación

Los datos permanecen en `data/own-language-packs/drafts/`; no se modifican los 30 manifiestos ni sus `resources[]`. Cada fila lleva:

- `assistant-authored-original-draft`;
- `nativeSpeakerStatus: pending`;
- `rightsStatus: pending-human-review`;
- `privacyStatus: pending`;
- `goldStatus: not-gold`;
- `empiricalCorpusStatus: not-empirical-corpus`.

No se asigna ficticiamente una cesión de derechos ni se afirma revisión por hablantes nativos. La aprobación requiere revisión competente real, revisión de derechos y privacidad, y, para corpus/gold, fuentes y titulares independientes, documentos auténticos, géneros y particiones sin fuga.

## 5. Verificación reproducible

Verificador propio: `scripts/verify-own-original-language-samples.mjs`.  
Prueba automatizada: `tests/own-original-language-samples.test.mjs`.  
Comando: `npm --prefix 1 run verify:original-language-samples`.

El verificador exige 90 filas parseables, tres muestras distintas por cada uno de los 30 códigos, las tres clases de texto, tags iguales al código base, escritura declarada, dirección correcta para los cuatro idiomas RTL y estados de revisión no aprobados. Calcula byteLength y SHA-256 directamente sobre los bytes del archivo.

La prueba automatizada también comprueba el rechazo de un lote incompleto. Typecheck/build no se modifican porque esta entrega incorpora exclusivamente JavaScript ESM y datos.

## 6. Efecto en el estado global

Esta entrega aumenta la cantidad de borradores de texto original disponibles para revisión, pero **no cambia** los contadores de adquisición aprobada:

- 30/30 paquetes con manifiesto estructural.
- 97 variantes objetivo.
- 14 familias requeridas por variante: 1.358 pares.
- 60 pares declarados (léxico y ortografía/Unicode en los 30 tags base).
- 1.298 pares sin recurso declarado.
- 0 pares con revisión aprobada.
- 0/30 paquetes `READY_OFFLINE`.
- G-DATA-30 continúa `BLOCKED`.

No iniciar LNG-012 ni interpretación lingüística a partir de esta colección. El paso siguiente es revisión real por hablantes competentes de cada idioma, corrección solo con evidencia y adquisición de materiales con autoría/derechos directos suficientes. Después se prepara una colección documental auténtica por variante, no se convierten estos borradores en corpus humanos por decisión automática.

## Evidencia CI — LNG-011B.17 (2026-12-01)

**Workflow:** https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46692796574  
**Commit probado:** `d3163b458a5c7b4aaff68fbda599304906826bfc`.

- Type-check y build de las áreas 1, 2 y 3: correctos.
- Las tres pruebas de la colección nueva pasaron en Área 1: casos 808, 809 y 810 (90 registros/30 idiomas, parseo y estados de revisión pendientes, rechazo del lote incompleto).
- Área 1: 991/994 pruebas; las tres fallidas no pertenecen a la colección nueva:
  1. `tests/cldr-supplemental-reference-data.test.mjs:38`: digest de `attributeValueValidity.xml` distinto del valor fijado en el manifiesto (esperado `4ad5862f…`, observado `146734bb…`).
  2. `tests/ucd-reference-data.test.mjs:12`: el test espera 28 recursos y el inventario actual devuelve 29.
  3. `tests/ucd-reference-data.test.mjs:48`: `auxiliary/LineBreakTest.txt` conserva digest provisional de ceros; el archivo leído devuelve `fd9ff9ec…`.
- Integración real entre áreas: 21/21 aprobada.
- El workflow completo terminó en FAILURE por fallos independientes de las suites de áreas 1, 2 y 3; no se declara CI global verde.

**Conclusión acotada:** la compilación y las tres pruebas nuevas de LNG-011B.17 están verificadas en el commit indicado. No se acredita revisión lingüística humana, derechos/privacidad aprobados, corpus empírico ni gold. G-DATA-30 sigue bloqueada y la cobertura oficial no cambia.


## Continuidad de producción — AUT-DATA-30

La revisión por hablantes competentes sigue pendiente para poder corregir y aprobar estas muestras, pero no detiene la producción de nuevos datos originales. La prioridad operativa es ampliar los 30 idiomas y las 97 variantes con nuevos textos y recursos estructurados, conforme a docs/ORDEN_CONTENIDO_LINGUISTICO_30_IDIOMAS.md. Los borradores creados sí cuentan como contenido original producido; no se convierten automáticamente en corpus humanos, gold ni recursos aprobados.
