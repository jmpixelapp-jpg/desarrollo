# DATA-24 — Regresiones avanzadas de límites por las 97 variantes

**Fecha:** 2026-12-01  
**Área:** 2 — adquisición de datos de superficie  
**Paquete:** 0.12.72  
**Estado:** IMPLEMENTADO; BUILD, SUITE Y AUDITOR DE ÁREA 2 APROBADOS  
**Procedencia:** fixtures sintéticos originales del proyecto; no corpus empírico.

## 1. Objetivo

Extender DATA-22 y DATA-23 con casos adversariales que recorren estructuras de escritura y puntuación que pueden quedar partidas cuando los extractores agotan un presupuesto. Los casos se ejecutan por cada tag BCP 47 del registro (30 idiomas base, 97 tags).

## 2. Cobertura

El archivo `tests/source-acquisition-boundary-regressions.test.mjs` contiene cinco pruebas:

1. **Límites de grafema:** CRLF, selector de variación (VS16), secuencia ZWJ, par de indicadores regionales (RI) y enlace Indic. Cada caso comprueba que se emita el prefijo completo y que la secuencia pendiente permanezca íntegra.
2. **Citas anidadas:** verifica el recorrido completo con profundidad dos y el agotamiento de `maxQuoteMarks` antes de cerrar la comilla interior. Conserva los dos candidatos abiertos y los delimitadores dentro del prefijo.
3. **Candidatos numéricos múltiples:** comprueba secuencias mixtas `12/٣٤`, dígitos fullwidth `５６` y una tercera secuencia `7/8/9`. Con presupuesto dos, el tercer candidato queda exactamente pendiente.
4. **Lectura escalar de texto largo:** limita a dos puntos de código un texto con emoji y cola larga. Verifica dos observaciones, tres unidades UTF-16 y offsets originales.
5. **Segmentación de texto largo:** aplica presupuesto de tres grafemas a una entrada larga con marca combinante y comprueba las superficies y offsets del prefijo.

La batería realiza **1.067 pasadas de extractor**: 485 segmentaciones (cinco casos × 97 tags), 194 pasadas de citas, 194 pasadas numéricas, 97 pasadas de superficie escalar y 97 pasadas de grafemas en texto largo.

## 3. Validación CI

Workflow Área 2 → 3: [#46707402776](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46707402776).

- Build/typecheck Área 2: **success**.
- Suite Área 2: **success**, incluidas las cinco nuevas pruebas.
- Auditor QA original: **success** para 30 idiomas / 97 variantes.
- Integración real 2→3: **success**.
- Suite Área 3: **failure** independiente de estos cambios; por ese motivo el workflow global terminó en failure.

El workflow cruzado [#46707402826](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46707402826) también muestra los pasos de build y suite de Área 2 en success, mientras hay fallos en suites de otras áreas. No se modificaron archivos de `1/` ni `3/`.

## 4. Garantías verificadas

- Superficies y spans reproducen el texto literal.
- Los offsets se mantienen en unidades UTF-16 originales.
- Los presupuestos agotados producen `partial` explícito.
- `processedTextUnits` coincide con el inicio del rango pendiente.
- La cola permanece íntegra hasta `text.length`.
- La profundidad de las citas y el siguiente candidato numérico se conservan sin inventar señales.

## 5. Alcance y puertas P0

Los fixtures son QA sintético propio. No son escritura humana, originales literarios/dialogales empíricos, revisión nativa, cobertura dialectal ni anotaciones gold. Todas las variantes reciben los mismos fixtures técnicos.

- G-DATA-30: **0/30**.
- G-EXTRACT-30 integral: **0/30**.
- Corpus humano recibido: **0 documentos**.
- Efecto sobre gates: `none`.
- Interpretación: **BLOQUEADA**.

## 6. Continuidad

1. Mantener las cinco pruebas en la suite de Área 2.
2. Auditar bytes, codificación, offsets y texto extraído cuando se incorporen originales propios.
3. Validar metadatos de titularidad, derechos y procedencia antes de admitir una fuente.
4. Mantener separados QA sintético, documentos originales recibidos, revisión humana y gold adjudicado.
5. No rellenar manifiestos productivos ni alterar gates con fixtures.
