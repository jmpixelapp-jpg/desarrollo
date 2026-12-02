# Historial temporal de roles de personajes — COMPRENSIÓN-30

Fecha: 2026-12-02

## Implementación

Se añadió `src/narrative-character-role-timeline.ts`, exportado desde `src/index.ts`. Su función pública es `analyzeNarrativeCharacterRoleTimelines`.

Recibe snapshots documentales ordenados y afirmaciones explícitas upstream con entityId, roleId, roleLabel, estado y evidencia exacta. Valida proyecto, documento, revisión, offsets, extracto y unicidad de afirmaciones. Ordena las observaciones por orden de snapshot y posición textual.

Cuando dos afirmaciones supported consecutivas para el mismo entityId presentan roleId distintos, produce una transición `temporal-role-change-candidate` con ambas evidencias y revisión humana requerida.

## Tratamiento de ambigüedad

Las afirmaciones ambiguous se conservan en el historial, pero no generan transiciones ni reemplazan la última afirmación supported. Por tanto, una secuencia supported → ambiguous → supported compara las dos observaciones supported, manteniendo explícita la presencia de ambigüedad.

## Límites semánticos

- Los roles no se extraen ni interpretan desde el texto; deben venir anotados explícitamente upstream.
- Un cambio de roleId no es una contradicción de identidad ni una transición confirmada.
- No se verifica que el entityId corresponda realmente al personaje mencionado.
- El orden de documentos es el orden recibido; no se infieren fechas ni cronología externa.
- No se infieren motivaciones, evolución psicológica, causalidad ni equivalencias de roles entre idiomas.
- La normalización de etiquetas no se usa para traducir ni equiparar roles; la comparación se hace por roleId.

## Pruebas

Se añadió `tests/narrative-character-role-timeline.test.mjs`, con casos de transición entre documentos, preservación de afirmaciones ambiguas, validación de evidencia y fixtures técnicos sintéticos para los 30 códigos.

Los fixtures solo comprueban la estructura del contrato. No son textos naturales de los 30 idiomas, anotaciones gold ni validación humana de comprensión.

## Validación pendiente

No se ejecutaron `npm test` ni `npm run typecheck` en esta actualización. No se afirma que el código compile o que las pruebas pasen. La validación semántica humana sigue en **0/30 idiomas**.
