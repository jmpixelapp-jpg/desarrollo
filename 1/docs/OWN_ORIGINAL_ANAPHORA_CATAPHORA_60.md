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
