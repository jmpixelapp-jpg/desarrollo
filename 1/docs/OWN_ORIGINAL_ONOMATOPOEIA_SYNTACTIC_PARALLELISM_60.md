# OWN-BASE-PHONOSTYLISTICS-ONOMATOPOEIA-PARALLELISM-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-onomatopoeia-syntactic-parallelism-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base; una onomatopeya y una estructura sintácticamente paralela por idioma.

## Contenido creado

- **30 muestras onomatopéyicas** (`onomatopoeia`): una gota golpea una vasija vacía y la oración incluye una forma escrita que imita el sonido. Se anotan la forma sonora, la fuente, el evento y el observador.
- **30 muestras de paralelismo sintáctico** (`syntactic-parallelism`): tres cláusulas coordinadas repiten un sujeto y una estructura de acción sobre objetos del archivo. Se anotan tres unidades paralelas y los tres spans del elemento repetido.

## Criterio interpretativo y cautela

Las onomatopeyas son formas candidatas: su frecuencia, grafía convencional, registro y naturalidad pueden variar por lengua, región y contexto. No se presenta una forma como universal ni como transcripción fonética exacta.

El paralelismo se anota como una semejanza estructural candidata entre tres unidades; no implica que las cláusulas sean semánticamente equivalentes. La segmentación y la función retórica requieren revisión competente en cada idioma.

Los ejemplos se redactaron directamente en cada lengua objetivo. No se tradujeron desde una oración pivote ni se copiaron, importaron o adaptaron textos o corpus de terceros.

## Anotación e integridad

Cada registro contiene idioma/tag base, escritura, dirección, procedencia, estado de revisión y offsets UTF-16. Las filas onomatopéyicas incluyen oración, palabra imitativa, fuente, evento y observador. Las filas paralelas incluyen oración, tres spans de unidad, tres spans del elemento repetido y su forma textual.

Prevalidación:
- 60 filas JSONL, cobertura 30/30 y dos fenómenos por idioma.
- 30 onomatopeyas y 30 muestras de paralelismo.
- 60 IDs y 60 oraciones únicas.
- 360 spans UTF-16 exactos (cinco por onomatopeya y siete por paralelismo).
- Tres unidades y tres elementos repetidos en cada muestra de paralelismo.

## Verificación automatizada

- Verificador: `scripts/verify-own-onomatopoeia-syntactic-parallelism-60.mjs`.
- Pruebas: `tests/own-onomatopoeia-syntactic-parallelism-60.test.mjs`.
- Comando: `npm run verify:onomatopoeia-parallelism`.

La validación estructural no certifica naturalidad prosódica, pronunciación, registro ni juicio retórico humano.

## Estado y límites

Borradores originales asistidos por IA (`candidate`). Revisión por hablantes competentes, derechos y privacidad pendientes. No son corpus empírico humano, gold, material aprobado ni paquetes integrados. No modificar manifiestos activos ni aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por la creación de este lote.
