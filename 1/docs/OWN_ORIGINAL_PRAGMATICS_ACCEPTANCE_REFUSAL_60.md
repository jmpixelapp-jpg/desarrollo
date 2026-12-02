# OWN-BASE-PRAGMATICS-ACCEPTANCE-REFUSAL-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-pragmatics-acceptance-refusal-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base; una aceptación con compromiso y un rechazo condicionado con alternativa por idioma.

## Contenido creado

El lote contiene **30 pares de intercambios** para una misma situación narrativa: Mara pregunta a Niko si puede abrir ahora la sala del archivo.

- **30 aceptaciones con compromiso** (`acceptance-commitment`): Niko acepta la petición y se compromete a abrir la sala y acercar el registro a la mesa de lectura.
- **30 rechazos condicionados con alternativa** (`refusal-with-alternative`): Niko explica que no puede abrir la sala antes de que se firme el inventario y ofrece llevar el registro después.

Cada par conserva un `dialoguePairId` y el mismo `requestTurn` en su idioma. Las respuestas se redactaron separadamente en cada lengua objetivo; no se tradujo una respuesta pivote.

## Criterio pragmático y cautela

La aceptación se anota como compromiso candidato porque la respuesta contiene aceptación y una acción asumida por quien habla. El rechazo se considera condicionado, no absoluto: limita la acción inmediata por una condición y propone una alternativa posterior.

Los marcadores, la fuerza ilocutiva, el grado de cortesía y la naturalidad dependen del registro y del contexto conversacional. Las etiquetas son interpretaciones candidatas, no reglas universales de cada idioma. La revisión por hablantes competentes sigue pendiente.

## Anotación e integridad

Cada registro contiene idioma/tag base, escritura, dirección, procedencia, estados de revisión, petición contextual, respuesta y spans UTF-16:
- `responseTurn`: respuesta completa;
- `actMarkerSpan`: marcador de aceptación o rechazo;
- `taskSpan`: acción solicitada;
- `commitmentSpan`: compromiso expresado en la aceptación;
- `conditionSpan` y `alternativeSpan`: condición y alternativa en el rechazo.

Prevalidación:
- 60 filas JSONL: 30 aceptaciones y 30 rechazos condicionados.
- 30 idiomas y 30 pares de contexto, dos respuestas por par.
- 60 IDs y 60 respuestas únicas.
- 270 spans UTF-16 exactos: cuatro por aceptación y cinco por rechazo.
- Cada pareja comparte la misma petición y tiene exactamente una respuesta de cada clase.

## Verificación automatizada

- Verificador: `scripts/verify-own-pragmatics-acceptance-refusal-60.mjs`.
- Pruebas: `tests/own-pragmatics-acceptance-refusal-60.test.mjs`.
- Comando: `npm run verify:pragmatics-acceptance-refusal`.

La validación estructural no certifica por sí sola naturalidad, cortesía, adecuación sociolingüística ni interpretación pragmática humana.

## Estado y límites

Borradores originales asistidos por IA (`candidate`). Revisión por hablantes competentes, derechos y privacidad pendientes. No son corpus empírico humano, gold, material aprobado ni paquetes integrados. No modificar manifiestos activos ni aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por la creación de este lote.
