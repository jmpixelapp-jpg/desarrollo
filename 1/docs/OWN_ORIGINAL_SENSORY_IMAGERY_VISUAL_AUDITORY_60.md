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
