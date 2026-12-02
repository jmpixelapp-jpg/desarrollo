# OWN-BASE-ANAPHORA-CATAPHORA-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-anaphora-cataphora-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base; un ejemplo de referencia anafórica y uno de referencia catafórica por idioma.

## Contenido creado

- **30 referencias anafóricas** (`anaphoric-coreference`): una expresión referencial posterior retoma un referente personal ya introducido en el discurso.
- **30 referencias catafóricas** (`cataphoric-coreference`): una expresión referencial aparece antes y anticipa el referente personal que se identifica después en el mismo complejo oracional.

Los ejemplos usan nombres y expresiones en la lengua objetivo. La anotación distingue la posición del referente y la expresión referencial; no confunde la correferencia con la mera repetición del nombre ni con la referencia a un objeto distinto. Los casos son candidatos deliberadamente sencillos y no representan todas las estrategias de referencia de cada lengua.

Las oraciones se compusieron para las lenguas objetivo. No se copiaron, importaron ni tradujeron corpus o textos de terceros.

## Anotación e integridad

Cada fila conserva idioma/tag base, escritura, dirección, autoría, procedencia y estado candidate, además de:
- `sentenceSpan`: texto completo y offsets UTF-16.
- `referenceExpressionSpan`: pronombre/expresión referencial que establece el vínculo.
- `referentSpan`: expresión nominal que permite resolver la referencia.
- `referenceOrder`: indica si el referente precede a la expresión o viceversa.
- `coreferenceRelation`: identidad discursiva propuesta entre ambos spans.

Prevalidación sobre el archivo publicado:
- 60 filas JSONL.
- 30/30 idiomas, dos registros por idioma.
- 30 casos anafóricos y 30 catafóricos.
- 60 IDs y 60 ejemplos únicos.
- 180 spans UTF-16 exactos (tres por registro).
- Orden de los spans coherente con la clase de referencia.

## Verificación automatizada

- Verificador: `scripts/verify-own-anaphora-cataphora-60.mjs`.
- Pruebas: `tests/own-anaphora-cataphora-60.test.mjs`.
- Comando: `npm run verify:anaphora-cataphora`.

Las pruebas verifican cobertura, clasificación, orden de referencia, integridad de los spans UTF-16 y rechazo de IDs duplicados. Estas comprobaciones garantizan estructura y alineación, no precisión lingüística, naturalidad pragmática ni resolución de correferencia en textos libres.

## Estado y límites

Borradores originales asistidos por IA (`candidate`). La revisión por hablantes competentes, los derechos y la privacidad siguen pendientes. No son corpus empírico humano, gold, recursos aprobados ni paquetes integrados. No modificar los manifiestos activos ni aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por la mera creación de este lote.


## Validación CI — workflow #46821558864

Ejecución [Cross-area contract integration #46821558864](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46821558864), sobre el commit `2203e5b39f1bdd9c7557e29f7af52351861a18ae`: **type-check/build de Carpeta 1 PASS y suite unitaria de Carpeta 1 PASS**. También pasaron el build independiente de Carpeta 2, la auditoría de los 30 paquetes, la verificación de muestras base y la ingestión local a Carpeta 2. El workflow global terminó `failure` por `Type-check and build Folder 3 independently`; la suite de Carpeta 3 y la integración cruzada quedaron omitidas. No se atribuye ese fallo al lote ni se modifica otra carpeta.

La ejecución posterior sobre el commit de `main` `bdce352a4f774e95551e1e2d2e4812392ed05180` volvió a informar Carpeta 1 type-check/build PASS y suite PASS; en la consulta, el workflow seguía en curso y también registraba fallo de type-check en Carpeta 3. La prevalidación directa del JSONL confirma 60 filas, cobertura 30/30, 60 IDs y textos únicos, 180 spans UTF-16 válidos y orden discursivo correcto. La CI no sustituye la revisión por hablantes competentes.
