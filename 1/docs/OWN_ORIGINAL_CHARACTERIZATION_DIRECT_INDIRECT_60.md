# OWN-BASE-CHARACTERIZATION-DIRECT-INDIRECT-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-characterization-direct-indirect-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base; una muestra de caracterización directa y otra indirecta por idioma.

## Contenido creado

- **30 muestras de caracterización directa** (`direct-characterization`): una voz narrativa atribuye explícitamente a Mara el rasgo de paciencia.
- **30 muestras de caracterización indirecta** (`indirect-characterization`): la conducta de Mara en un taller permite inferir tentativamente paciencia sin nombrar el rasgo dentro de la oración.

Se usa un mismo personaje ficticio y un mismo rasgo conceptual para que la diferencia entre los dos métodos de caracterización sea comparable dentro de cada idioma. La segunda clase registra evidencia conductual, no una verdad psicológica definitiva: la conducta puede admitir otras interpretaciones contextuales. Las notas advierten que la inferencia es candidata y no exclusiva.

Las oraciones se redactaron directamente en las lenguas objetivo. No se tradujeron desde una oración pivote ni se copiaron/importaron textos o corpus de terceros.

## Anotación e integridad

Cada registro conserva idioma/tag base, escritura, dirección, autoría/procedencia, estado de revisión y:
- `characterId` y `characterSpan`: referencia al personaje ficticio.
- `characterTraitConcept`: concepto semántico común usado para comparar el par.
- `evidenceSpan`: expresión explícita del rasgo o evidencia conductual.
- `evidenceType` e `inferenceStatus`: distinción entre afirmación directa e inferencia indirecta.
- `sentenceSpan`: oración completa y offsets UTF-16.

Prevalidación:
- 60 filas JSONL.
- 30/30 idiomas, dos filas por idioma.
- 30 ejemplos directos y 30 indirectos.
- 30 IDs de personaje emparejados, 60 IDs de registro únicos y 60 oraciones distintas.
- 180 spans UTF-16 comprobados (tres por registro).

## Verificación automatizada

- Verificador: `scripts/verify-own-characterization-direct-indirect-60.mjs`.
- Pruebas: `tests/own-characterization-direct-indirect-60.test.mjs`.
- Comando: `npm run verify:characterization-direct-indirect`.

Las pruebas verifican cobertura, metadatos de procedencia, distinción de tipos, escritura/dirección, spans UTF-16 y rechazo de IDs duplicados. No certifican naturalidad, adecuación cultural, consistencia del rasgo ni exactitud psicológica; todo ello requiere revisión lingüística y narrativa competente.

## Estado y límites

Borradores originales asistidos por IA (`candidate`). Revisión por hablantes competentes, derechos y privacidad pendientes. No son corpus empírico humano, gold, material aprobado ni paquetes integrados. No modificar los manifiestos activos ni aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por la creación de este lote.
