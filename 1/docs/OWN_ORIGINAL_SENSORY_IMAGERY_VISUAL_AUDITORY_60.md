# OWN-BASE-SENSORY-IMAGERY-VISUAL-AUDITORY-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-sensory-imagery-visual-auditory-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base; una imagen visual y una auditiva por idioma.

## Contenido creado

- **30 muestras visuales** (`visual`): Niko observa una franja estrecha de luz solar de tono ámbar que cruza el suelo del archivo.
- **30 muestras auditivas** (`auditory`): Niko oye una contraventana suelta golpear el marco durante las ráfagas de viento.

Cada registro anota quién percibe, la expresión sensorial completa, la pista léxica y el estímulo visible o sonoro. Los fragmentos están alineados con offsets UTF-16 de la oración original.

## Criterio interpretativo y cautela

Las muestras registran percepción descrita en el texto, no interpretaciones psicológicas ni simbolismos atribuidos a la luz o al sonido. La identificación del estímulo expresa el referente narrativo textual y no prueba por sí sola una explicación física externa. La naturalidad, el registro y las colocaciones necesitan revisión lingüística competente.

Los ejemplos se redactaron directamente en cada lengua objetivo. No se tradujeron desde una oración pivote ni se copiaron, importaron o adaptaron textos o corpus de terceros.

## Anotación e integridad

Cada fila contiene idioma/tag base, escritura, dirección, autoría/procedencia, estados de revisión, oración y spans UTF-16 para:
- persona perceptora (`experiencerSpan`);
- expresión sensorial completa;
- pista léxica (`sensoryCueSpan`);
- estímulo (`stimulusSpan`).

Prevalidación:
- 60 filas JSONL, cobertura 30/30 y dos modalidades por idioma.
- 30 imágenes visuales y 30 auditivas.
- 60 IDs y 60 oraciones únicas.
- 300 spans UTF-16 exactos (cinco por registro).
- Todas las pistas y estímulos están contenidos dentro de la expresión sensorial correspondiente.

## Verificación automatizada

- Verificador: `scripts/verify-own-sensory-imagery-visual-auditory-60.mjs`.
- Pruebas: `tests/own-sensory-imagery-visual-auditory-60.test.mjs`.
- Comando: `npm run verify:sensory-visual-auditory`.

La comprobación estructural no certifica naturalidad ni interpretación perceptiva humana.

## Estado y límites

Borradores originales asistidos por IA (`candidate`). Revisión por hablantes competentes, derechos y privacidad pendientes. No son corpus empírico humano, gold, material aprobado ni paquetes integrados. No modificar manifiestos activos ni aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por la creación de este lote.


## CI — ejecución #46825456155 (snapshot inicial del lote)

Workflow [#46825456155](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46825456155), commit `3d3f188ca5e1028a10c8f8445f23cfc01438baaf`: Carpeta 1 type-check/build y suite unitaria **PASS**, incluyendo los cuatro tests del lote visual/auditivo. Carpeta 2 type-check/build, auditoría de paquetes de 30 idiomas, verificación de muestras base e ingesta local **PASS**. El type-check/build de Carpeta 3 reportó **FAILURE**; su suite e integración quedaron omitidas. Al consultar, la suite de Carpeta 2 y la auditoría QA 30/97 seguían pendientes; no se declara resultado global ni de Carpeta 2 completo. No se modificaron otras áreas. CI estructural no sustituye revisión lingüística competente, derechos ni privacidad.


## Resultado final CI — ejecución #46825456155

La ejecución [#46825456155](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46825456155) terminó `failure` por bloqueos externos a Carpeta 1. Carpeta 1 type-check/build **PASS** y suite unitaria **PASS (1280/1280)**, incluidos los cuatro tests de este lote; verificación de muestras base/ingesta y auditoría QA de 30 idiomas/97 variantes **PASS**. Carpeta 2 suite **FAIL (1020/1021)** en `2/tests/written-corpus-30.test.mjs`: el test espera 67 documentos de diálogo pero el snapshot contiene 97 tags/diálogos, con 388 textos completos; la expectativa está desactualizada respecto a la expansión regional DATA-57. Carpeta 3 type-check/build **FAILURE** por parámetros implícitos `any` y tipos `unknown` en `narrative-cross-document-character-dossiers.ts`, `narrative-pronoun-context-fusion.ts`, `narrative-pronoun-document-trail.ts` y `narrative-work-context.ts`. Las suites de Carpeta 3 e integración cruzada quedaron omitidas. No se modificaron archivos fuera de Carpeta 1. La CI estructural de Carpeta 1 no reemplaza revisión lingüística competente, derechos ni privacidad.
