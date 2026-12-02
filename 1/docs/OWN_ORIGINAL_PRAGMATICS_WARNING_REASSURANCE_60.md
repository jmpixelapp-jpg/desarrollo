# OWN-BASE-PRAGMATICS-WARNING-REASSURANCE-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-pragmatics-warning-reassurance-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base; una advertencia y una tranquilización con evidencia por idioma.

## Contenido creado

El lote contiene **30 pares de intervenciones** en una situación común: Mara advierte a Niko sobre una estantería oeste cuyo soporte superior está suelto; más tarde, una segunda intervención informa que se ha ajustado y comprobado.

- **30 advertencias** (`warning`): identifican el objeto, la causa del riesgo y una consecuencia posible.
- **30 tranquilizaciones** (`reassurance`): afirman que el objeto está seguro y citan una acción de reparación o comprobación como evidencia narrativa.

Cada pareja comparte `dialoguePairId` y `situationContext` en el idioma correspondiente.

## Criterio pragmático y cautela

La advertencia se anota como acto preventivo candidato; su forma gramatical puede ser imperativa, declarativa o una construcción convencional de aviso según el idioma. La tranquilización se distingue de una simple afirmación: incluye una pretensión de seguridad y una evidencia que el hablante presenta como fundamento.

Los textos no verifican físicamente la estantería y no deben interpretarse como un registro de seguridad real. Los actos de habla, el tono y la naturalidad requieren revisión por hablantes competentes.

Los ejemplos se redactaron directamente en cada lengua objetivo. No se tradujeron desde una oración pivote ni se copiaron, importaron o adaptaron textos o corpus de terceros.

## Anotación e integridad

Cada registro contiene idioma/tag base, escritura, dirección, procedencia, estados de revisión, situación, intervención y spans UTF-16:
- `utterance`: intervención completa;
- `actMarkerSpan`: marcador de la advertencia o tranquilización;
- advertencias: `targetSpan`, `riskCauseSpan`, `riskConsequenceSpan`;
- tranquilizaciones: `safetyClaimSpan`, `supportingEvidenceSpan`.

Prevalidación:
- 60 filas JSONL: 30 advertencias y 30 tranquilizaciones.
- 30 idiomas y 30 parejas de situación.
- 60 IDs y 60 intervenciones únicas.
- 270 spans UTF-16 exactos (cinco por advertencia y cuatro por tranquilización).
- Cada pareja conserva la misma situación contextual.

## Verificación automatizada

- Verificador: `scripts/verify-own-pragmatics-warning-reassurance-60.mjs`.
- Pruebas: `tests/own-pragmatics-warning-reassurance-60.test.mjs`.
- Comando: `npm run verify:pragmatics-warning-reassurance`.

La comprobación estructural no acredita por sí sola validez factual de la advertencia, adecuación sociolingüística ni interpretación pragmática humana.

## Estado y límites

Borradores originales asistidos por IA (`candidate`). Revisión por hablantes competentes, derechos y privacidad pendientes. No son corpus empírico humano, gold, material aprobado ni paquetes integrados. No modificar manifiestos activos ni aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por la creación de este lote.
