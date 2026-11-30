# Integración de progresión de relaciones de personajes

**Fecha:** 2026-11-30. **Fuente interna:** `character-relationship-findings`.

## Contrato de entrada
La fuente exige `options.events` como lista explícita de `CharacterRelationshipEventInput`. Cada evento incluye IDs de evento y relación, personaje observador y contraparte, línea temporal, orden cronológico, estado, clase/tipo de evento relacional y evidencia textual. La forma tipada se define en `character-relationship-audit.ts`.

## Flujo
1. `auditCharacterRelationshipProgression` valida identidad, perspectivas, orden, duplicados y evidencia contra el snapshot exacto.
2. `adaptCharacterRelationshipReportToEditorialFindings` convierte transiciones anotadas en hallazgos candidatos.
3. El workflow agrega hallazgos y limitaciones a su informe priorizado.
4. Eventos ambiguos, empates de orden y transiciones no convertibles conservan estado parcial y omisiones.

## Garantías
- No se infieren vínculos ni se determina reciprocidad.
- Cada perspectiva se mantiene independiente.
- Traición, reconciliación, ruptura y cambio de clase son etiquetas aportadas por la fuente; no equivalen automáticamente a errores.
- Los resultados permanecen `candidate/unreviewed` y el manuscrito original no cambia.
- No se afirma conexión automática del productor de Área 2: el anfitrión debe aportar eventos tipados explícitos.

## Pruebas
Se añaden pruebas de transición relacional con dos evidencias, propagación parcial por ambigüedad y rechazo de eventos malformados.

## Validación CI
Área 3 #46514810438: typecheck/build y 1.033/1.033 pruebas. Área 2→3 #46514810543: Área 2 587/587, Área 3 1.033/1.033, integración 15/15. Matriz global #46514810462: Área 1 687/687, Área 2 587/587, Área 3 1.033/1.033 y E2E 21/21. Todos los workflows concluyeron success.
