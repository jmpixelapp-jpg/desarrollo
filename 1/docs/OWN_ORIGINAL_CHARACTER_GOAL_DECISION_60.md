# OWN-BASE-CHARACTER-GOAL-DECISION-60

**Fecha:** 2026-12-02  
**Archivo:** `data/own-language-packs/drafts/own-original-character-goal-decision-60-v0.1.0.jsonl`  
**Cobertura:** 30 idiomas base; un objetivo de personaje y una decisión posterior que lo pone en tensión por idioma.

## Contenido creado

- **30 objetivos de personaje** (`stated-character-goal`): Niko declara que quiere reabrir la antigua sala de lectura de la escuela del pueblo antes del invierno.
- **30 decisiones que desafían ese objetivo** (`goal-challenging-decision`): después de que una tormenta daña el puente peatonal, Niko usa para repararlo las tablas de cedro que había reservado para la sala de lectura.

Los dos registros de cada idioma comparten `characterId`, `timelineId` y `goalId`; la decisión tiene un `decisionId` propio y un orden posterior. Se anotan la expresión del objetivo, la decisión y el recurso reasignado.

## Criterio interpretativo y cautela

La decisión se etiqueta como **tensión candidata** con el objetivo declarado, no como contradicción confirmada. La reparación del puente puede ser una prioridad urgente, un sacrificio deliberado para proteger a la comunidad o un cambio temporal de prioridades. Los datos no adjudican cuál lectura es correcta ni infieren una motivación psicológica única.

Los ejemplos se redactaron directamente en cada lengua objetivo. No se tradujeron desde una oración pivote ni se copiaron, importaron o adaptaron textos o corpus de terceros.

## Anotación e integridad

Cada fila contiene:
- código/tag base, escritura, dirección y offsets UTF-16;
- identidad candidata de personaje, línea temporal y objetivo;
- fase `established` o `challenged` y orden `100` o `200`;
- texto completo, span del personaje y span de la evidencia principal;
- para la decisión, span del recurso reservado que se reasigna y lecturas alternativas permitidas;
- autoría original asistida, política de no usar datasets externos y estados de revisión separados.

Prevalidación:
- 60 filas JSONL.
- 30/30 idiomas, dos registros por idioma.
- 30 objetivos y 30 decisiones posteriores.
- 30 pares de personaje/objetivo enlazados.
- 60 IDs y 60 ejemplos únicos.
- 210 spans UTF-16 exactos (3 por objetivo y 4 por decisión).

## Verificación automatizada

- Verificador: `scripts/verify-own-character-goal-decision-60.mjs`.
- Pruebas: `tests/own-character-goal-decision-60.test.mjs`.
- Comando: `npm run verify:character-goal-decision`.

Las pruebas comprueban cobertura, integridad de spans, vínculos de personaje/objetivo/línea temporal, precedencia, estados candidate y rechazo de IDs duplicados. Validan estructura y anotación declarada, no la naturalidad lingüística, la interpretación literaria ni la intención real del personaje.

## Estado y límites

Borradores originales asistidos por IA (`candidate`). Revisión por hablantes competentes, derechos y privacidad pendientes. No son corpus empírico humano, gold, material aprobado ni paquetes integrados. No modificar los manifiestos activos ni aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30 por la creación de este lote.
