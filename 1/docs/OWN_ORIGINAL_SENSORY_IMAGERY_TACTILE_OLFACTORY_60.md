# OWN-BASE-SENSORY-IMAGERY-TACTILE-OLFACTORY-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-sensory-imagery-tactile-olfactory-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base; una imagen táctil y una olfativa por idioma.

## Contenido creado

- **30 muestras táctiles** (`tactile`): una cuerda mojada roza, presiona o lastima la mano de Niko mientras mueve una caja.
- **30 muestras olfativas** (`olfactory`): Niko percibe el olor intenso de madera de cedro mojada procedente de tablas rotas.

Cada registro contiene una oración completa, la persona que percibe, la expresión sensorial, la pista léxica y el estímulo. Los casos táctiles añaden la localización corporal; los olfativos no inventan una localización física.

## Criterio interpretativo y cautela

Las imágenes son candidatas de prosa sensorial. No son mediciones físicas ni una evaluación psicológica del personaje. El campo de estímulo identifica el elemento representado en la oración y no demuestra por sí solo la fuente física real de la sensación. La naturalidad, las colocaciones y el registro de cada lengua requieren revisión competente.

Los ejemplos se redactaron directamente en cada lengua objetivo. No se tradujeron desde una oración pivote ni se copiaron, importaron o adaptaron textos o corpus de terceros.

## Anotación e integridad

Cada fila contiene idioma/tag base, escritura, dirección, procedencia, estados de revisión, oración y offsets UTF-16 para:
- persona que percibe (`experiencerSpan`);
- expresión sensorial completa;
- pista léxica (`sensoryCueSpan`);
- estímulo (`stimulusSpan`);
- localización corporal (`bodyLocationSpan`, solo en la categoría táctil).

Prevalidación:
- 60 filas JSONL, cobertura 30/30 y dos categorías por idioma.
- 30 muestras táctiles y 30 olfativas.
- 60 IDs y 60 oraciones únicas.
- 330 spans UTF-16 exactos: seis por muestra táctil y cinco por muestra olfativa.
- Pistas y estímulos contenidos dentro de la expresión sensorial anotada.

## Verificación automatizada

- Verificador: `scripts/verify-own-sensory-imagery-tactile-olfactory-60.mjs`.
- Pruebas: `tests/own-sensory-imagery-tactile-olfactory-60.test.mjs`.
- Comando: `npm run verify:sensory-imagery`.

La verificación estructural no certifica naturalidad, idiomaticidad ni interpretación sensorial humana.

## Estado y límites

Borradores originales asistidos por IA (`candidate`). Revisión por hablantes competentes, derechos y privacidad pendientes. No son corpus empírico humano, gold, material aprobado ni paquetes integrados. No modificar manifiestos activos ni aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por la creación de este lote.


## CI — ejecución #46824964667 (snapshot con corrección hebrea)

Workflow [#46824964667](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46824964667), commit `c550ee868920af79e4e9c992681dda844a31c4b6`: Carpeta 1 type-check/build y suite unitaria **PASS**, incluyendo los cuatro tests del lote sensorial. Carpeta 2 type-check/build y verificación de muestras base/ingesta reportadas **PASS**. El type-check/build de Carpeta 3 reportó **FAILURE**, por lo que sus pruebas e integración cruzada no se ejecutaron. La ejecución terminó con la suite de Carpeta 2 **PASS** y auditoría de QA 30 idiomas/97 variantes **PASS**. El workflow global finalizó FAILURE por el type-check/build de Carpeta 3; su suite e integración cruzada quedaron omitidas. La corrección de la pista olfativa hebrea está incluida en este snapshot. CI estructural no sustituye revisión lingüística competente, derechos ni privacidad.
