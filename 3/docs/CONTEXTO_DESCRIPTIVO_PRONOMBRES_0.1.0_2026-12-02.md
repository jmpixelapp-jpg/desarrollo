# Contexto descriptivo para referencias pronominales — COMPRENSIÓN-30

Fecha: 2026-12-02

## Cambio

Se añadió `src/narrative-pronoun-descriptive-context.ts`, con la función pública `connectPronounsToDescriptiveContext`, exportada desde `src/index.ts`.

El módulo conecta dos salidas ya existentes:
- referencias pronominales no confirmadas;
- referencias descriptivas adaptadas desde perfiles descriptivos previamente revisados.

Para cada pronombre, expone las menciones descriptivas del mismo snapshot cuya evidencia termina antes del inicio de la evidencia pronominal. Conserva la superficie, IDs candidatos, estado candidate/ambiguous, evidencia actual, distancia UTF-16, IDs de revisión y procedencia histórica declarada.

## Decisiones de seguridad semántica

- La precedencia textual no demuestra que una descripción y un pronombre tengan el mismo referente.
- Una descripción ambigua permanece ambigua; no se selecciona una identidad.
- El módulo no añade descripciones a la lista de antecedentes nominales del adaptador pronominal.
- No evalúa género, número, persona, rol, compatibilidad gramatical ni correferencia.
- La evidencia histórica del perfil se conserva como procedencia declarada por el adaptador descriptivo upstream; este módulo no recibe los snapshots históricos y, por tanto, no vuelve a verificarlos.
- Toda salida conserva `resolutionStatus: not-confirmed`.

## Pruebas

Se añadió `tests/narrative-pronoun-descriptive-context.test.mjs` con:
- detección estructural de menciones anteriores;
- conservación de ambigüedad;
- exclusión de menciones posteriores;
- rechazo de evidencia de otro documento;
- rechazo de IDs duplicados e inconsistencias de entidades;
- fixtures sintéticos para los 30 códigos: en, zh, es, fr, de, ru, ja, pt, it, ar, ko, nl, hi, bn, ur, tr, pl, sv, fa, id, vi, el, he, uk, ro, cs, th, da, no y ta.

Los fixtures solo verifican estructura, offsets y conservación de datos. No son frases naturales, datos humanos, anotaciones semánticas gold ni validación lingüística de esos idiomas.

## Estado de validación

No se han ejecutado `npm test` ni `npm run typecheck` en este entorno. No se afirma que compilen o pasen. La validación semántica humana continúa en **0/30 idiomas**.
