# OWN-BASE-SENSORY-IMAGERY-GUSTATORY-BITTER-SWEET-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-sensory-imagery-gustatory-bitter-sweet-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base; una imagen gustativa amarga y una dulce por idioma.

## Contenido creado

- **30 muestras amargas** (`bitter`): Niko prueba té y la oración describe una sensación amarga que permanece en la lengua.
- **30 muestras dulces** (`sweet`): una conserva de pera deja una sensación dulce en la lengua de Niko.

Cada entrada identifica la persona perceptora, la expresión gustativa, la pista de sabor, el alimento o bebida que actúa como estímulo y la localización corporal textual.

## Criterio interpretativo y cautela

Las muestras son descripciones candidatas de percepción gustativa. No expresan mediciones químicas, preferencias estables del personaje ni una valoración universal de los alimentos. El estímulo (té o conserva) se distingue de la sensación descrita y de su localización corporal. La naturalidad, las colocaciones y el registro requieren revisión competente en cada idioma.

Los ejemplos se redactaron directamente en cada lengua objetivo. No se tradujeron desde una oración pivote ni se copiaron, importaron o adaptaron textos o corpus de terceros.

## Anotación e integridad

Cada fila incluye idioma/tag base, escritura, dirección, procedencia, estados de revisión, oración y offsets UTF-16 para:
- persona perceptora (`experiencerSpan`);
- expresión gustativa completa;
- pista léxica de sabor (`sensoryCueSpan`);
- alimento o bebida estímulo (`stimulusSpan`);
- localización corporal (`bodyLocationSpan`).

Prevalidación:
- 60 filas JSONL; cobertura 30/30 y dos ejemplos por idioma.
- 30 casos amargos y 30 dulces.
- 60 IDs y 60 oraciones únicas.
- 360 spans UTF-16 exactos (seis por registro).
- Todos los fragmentos coinciden exactamente con el texto original; pista gustativa dentro de la expresión sensorial.

## Verificación automatizada

- Verificador: `scripts/verify-own-sensory-imagery-gustatory-bitter-sweet-60.mjs`.
- Pruebas: `tests/own-sensory-imagery-gustatory-bitter-sweet-60.test.mjs`.
- Comando: `npm run verify:sensory-gustatory`.

La validación estructural no certifica naturalidad, idiomaticidad ni interpretación gustativa humana.

## Estado y límites

Borradores originales asistidos por IA (`candidate`). Revisión por hablantes competentes, derechos y privacidad pendientes. No son corpus empírico humano, gold, material aprobado ni paquetes integrados. No modificar manifiestos activos ni aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por la creación de este lote.


## CI — ejecución #46826166956

Workflow [#46826166956](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46826166956), commit `083e870cb50015f2c83e91016a572958e1dfcc1e`: Carpeta 1 type-check/build **PASS** y suite **1284/1284 PASS**, incluidos los cuatro tests gustativos; Carpeta 2 type-check/build **PASS** y suite **1021/1021 PASS**. Auditoría de los paquetes lingüísticos, verificación de muestras base, ingesta local y auditoría QA de 30 idiomas/97 variantes **PASS**. El workflow global terminó FAILURE por type-check/build de Carpeta 3, con suite e integración de esa carpeta omitidas. No se modificaron otras áreas. CI estructural no sustituye revisión lingüística competente, derechos ni privacidad.
