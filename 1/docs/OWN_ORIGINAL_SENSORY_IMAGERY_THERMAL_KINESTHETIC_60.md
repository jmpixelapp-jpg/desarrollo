# OWN-BASE-SENSORY-IMAGERY-THERMAL-KINESTHETIC-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-sensory-imagery-thermal-kinesthetic-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base; una imagen térmica y una cinestésica por idioma.

## Contenido creado

- **30 muestras térmicas** (`thermal`): Niko toca un pestillo de hierro y percibe frío que se extiende por las puntas de los dedos.
- **30 muestras cinestésicas** (`kinesthetic`): al balancearse una embarcación, Niko percibe la flexión de sus rodillas y el desplazamiento del peso corporal para mantener el equilibrio.

Cada fila identifica la persona perceptora, la expresión sensorial, la pista léxica, el estímulo y la zona corporal involucrada.

## Criterio interpretativo y cautela

Las muestras térmicas describen frío percibido, no una medida física de temperatura. Las cinestésicas describen movimiento corporal y equilibrio narrados; no son una evaluación clínica, fisiológica ni un diagnóstico del personaje. La naturalidad y la elección de términos corporales en cada idioma requieren revisión competente.

Los ejemplos se redactaron directamente en cada lengua objetivo. No se tradujeron desde una oración pivote ni se copiaron, importaron o adaptaron textos o corpus de terceros.

## Anotación e integridad

Cada registro incluye idioma/tag base, escritura, dirección, procedencia, estados de revisión, oración y offsets UTF-16 para:
- persona perceptora (`experiencerSpan`);
- expresión sensorial;
- pista léxica (`sensoryCueSpan`);
- estímulo externo (`stimulusSpan`);
- zona corporal (`bodyLocationSpan`).

Prevalidación:
- 60 filas JSONL, 30/30 idiomas y dos modalidades por idioma.
- 30 muestras térmicas y 30 cinestésicas.
- 60 IDs y 60 oraciones únicas.
- 360 spans UTF-16 exactos (seis por registro).
- Todos los fragmentos coinciden exactamente con la oración y la pista sensorial queda dentro de la expresión anotada.

## Verificación automatizada

- Verificador: `scripts/verify-own-sensory-imagery-thermal-kinesthetic-60.mjs`.
- Pruebas: `tests/own-sensory-imagery-thermal-kinesthetic-60.test.mjs`.
- Comando: `npm run verify:sensory-thermal-kinesthetic`.

La validación estructural no certifica naturalidad ni interpretación corporal humana.

## Estado y límites

Borradores originales asistidos por IA (`candidate`). Revisión por hablantes competentes, derechos y privacidad pendientes. No son corpus empírico humano, gold, material aprobado ni paquetes integrados. No modificar manifiestos activos ni aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por la creación de este lote.


## CI — ejecución #46826586907

Workflow [#46826586907](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46826586907), commit `5de09fbb61d49cb11660772f18adb3774c0fbf60`: Carpeta 1 type-check/build **PASS** y suite unitaria **1288/1288 PASS**, incluidos los cuatro tests térmicos/cinestésicos. Carpeta 2 type-check/build **PASS** y suite **1021/1021 PASS**. Auditoría de paquetes 30 idiomas, verificación de muestras base, ingesta local y QA 30 idiomas/97 variantes **PASS**. El workflow global terminó FAILURE por type-check/build de Carpeta 3; su suite e integración cruzada quedaron omitidas. No se modificaron otras áreas. CI estructural no sustituye revisión lingüística competente, derechos ni privacidad.
