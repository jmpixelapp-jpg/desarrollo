# Auditoría conservadora de denominaciones de personajes — COMPRENSIÓN-30

Fecha: 2026-12-02

## Módulo

`src/narrative-character-denomination-audit.ts` exporta `auditNarrativeCharacterDenominations`.

La entrada son afirmaciones explícitas upstream con:
- `entityId` asignado por el productor;
- forma textual exacta y tipo declarado: alias, título, rol, epíteto u otra denominación explícita;
- estado supported o ambiguous;
- evidencia con proyecto, documento, revisión y offsets.

El módulo valida cada evidencia contra los snapshots recibidos y agrupa las denominaciones por `entityId` y forma normalizada. Devuelve las apariciones ordenadas según la secuencia de documentos suministrada.

## Colisiones entre personajes

Si una misma forma normalizada aparece atribuida a varios `entityId`, genera `cross-entity-collision-candidate` para revisión humana. Esto no significa que los personajes sean la misma persona: puede tratarse de homónimos, títulos compartidos u otras coincidencias.

Las afirmaciones ambiguas permanecen ambiguas. Toda trayectoria requiere revisión humana; el módulo no confirma alias ni continuidad semántica.

## Límites

- No descubre alias, sobrenombres, títulos ni roles a partir del texto.
- No decide si dos formas distintas designan al mismo personaje.
- No fusiona entidades ni reconcilia identificadores.
- No interpreta morfología, transliteración, traducción ni equivalencias entre idiomas.
- La normalización NFC, espacios y minúsculas solo agrupa formas textuales; no constituye equivalencia lingüística.
- Los datos deben proceder de anotaciones upstream explícitas.

## Pruebas y validación

`tests/narrative-character-denomination-audit.test.mjs` contiene fixtures sintéticos originales para 30 códigos, más pruebas de trayectorias, colisiones, ambigüedad y evidencia inválida.

Los fixtures son estructurales y no son textos lingüísticos naturales ni gold annotations. No prueban comprensión en los 30 idiomas.

No se ejecutaron `npm test` ni `npm run typecheck` en esta actualización. La validación semántica humana continúa en **0/30 idiomas**.
