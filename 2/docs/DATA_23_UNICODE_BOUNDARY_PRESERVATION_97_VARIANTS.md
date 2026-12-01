# DATA-23 — Cortes en límites Unicode sin fragmentar secuencias

**Fecha:** 2026-12-01  
**Área:** 2 — adquisición de superficie  
**Paquete:** 0.12.71  
**Estado:** IMPLEMENTADO; BUILD ÁREA 2, SUITE Y AUDITOR APROBADOS  
**Procedencia:** sondas originales de QA; no corpus empírico.

## 1. Objetivo

Comprobar en las 97 variantes que los límites de presupuesto no emiten fragmentos inválidos cuando el corte cae:
- entre un carácter base y su marca combinante;
- dentro de un par surrogate UTF-16;
- antes de la siguiente secuencia numérica reconocida.

El principio aplicado es conservador: si el extractor no puede cerrar una unidad completa, no publica un fragmento parcial; devuelve el rango pendiente desde el inicio seguro.

## 2. Casos por variante

### Grafema y marca combinante

Texto: a\u0301b; presupuesto maxCodePoints: 1.

La sonda exige:
- status: partial;
- cero clusters emitidos;
- processedTextUnits: 0;
- unprocessedRange: [0, text.length);
- preservación literal de la secuencia completa, incluida la marca combinante.

Esto impide que la letra base se publique como un grafema completo antes de saber si la siguiente marca pertenece al mismo cluster.

### Par surrogate de emoji

Texto: 😀«cita»; presupuesto maxTextUnits: 1.

El límite de una unidad UTF-16 caería dentro del par surrogate del emoji. El validador de citas debe ajustar el corte al límite escalar seguro: estado partial, cero texto procesado, cero delimitadores emitidos y cola literal desde el offset cero. No puede crear un carácter sustituto ni interpretar la comilla posterior.

### Siguiente secuencia numérica

Texto: 12/٣٤ ５６; presupuesto maxCandidates: 1.

La primera secuencia mixta 12/٣٤ se conserva como único candidato. La segunda ５６ debe permanecer en el rango pendiente, que comienza exactamente en su primer dígito y mantiene su superficie literal.

## 3. Resultado CI de 0.12.71

Workflow Área 2 → 3: [#46706174326](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46706174326). Workflow cruzado: [#46706174323](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46706174323).

- Build/typecheck Área 2: **success**.
- Suite Área 2: **893/893**.
- Auditor: **success**.
- Sondas de frontera Unicode: **97/97 verificadas**.
- Cortes parciales de grafema/cita/número de DATA-22: **97/97 por cada capa**.
- El control numérico preserva el siguiente candidato; la prueba de grafema no emite cluster incompleto; la prueba de cita no emite delimitadores tras cortar el surrogate.

El workflow global termina en failure por compilación externa de Área 3 (TS2345/TS18048/TS2532 en src/multilingual-corpus-readiness.ts, líneas 176/180/182) y pruebas externas de Área 1. Sus pruebas downstream se saltan. No se modificaron 1/ ni 3/.

Informe por variante: 2/reports/DATA-23-unicode-boundaries-97-2026-12-01.json.

## 4. Alcance y límites

Las sondas demuestran el comportamiento del software en estos tres límites concretos. No certifican la implementación Unicode completa, no amplían el léxico, no validan pronunciación ni gramática y no son evidencia dialectal. Los textos de prueba son sintéticos y originales de QA.

## 5. Puertas oficiales

- G-DATA-30: **0/30**.
- G-EXTRACT-30 integral: **0/30**.
- Corpus humano recibido: **0 documentos**.
- Efecto sobre puertas: gateEffect: none.
- Interpretación: **BLOQUEADA**.

## 6. Continuidad

1. Mantener las tres sondas de límite en cada CI de Área 2.
2. Añadir límites entre CRLF, variation selectors, ZWJ, pares RI, marcas Indic y secuencias de comillas anidadas.
3. Revisar que ningún productor reporte más unidades procesadas que las que realmente emitió.
4. Continuar diferenciando complete, partial, malformed y unresolved.
5. No promover QA sintético a corpus humano o gold.

## DATA-24 — ampliación de fronteras complejas

El seguimiento de DATA-23 se completa en `DATA_24_ADVANCED_BOUNDARY_REGRESSIONS_97_VARIANTS.md`: CRLF, VS16, ZWJ, RI, enlaces Indic, citas anidadas, varios candidatos numéricos y presupuestos de textos largos en 97 tags. CI de Área 2, auditor e integración 2→3 aprobados. Los fixtures continúan siendo QA sintético propio y no alteran los gates.
