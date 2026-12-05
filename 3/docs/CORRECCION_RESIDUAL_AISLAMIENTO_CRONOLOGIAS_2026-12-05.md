# Corrección residual del aislamiento de cronologías

## 2026-12-05

La primera ejecución automatizada de la mejora detectó que el filtrado por línea temporal ya limitaba la lista usada para generar evidencia, pero tres comprobaciones todavía consultaban la lista global de adquisiciones. Esto permitía que una adquisición de otra cronología alterara el orden temporal o propagara ambigüedad.

Se corrigieron los tres usos para evaluar exclusivamente la lista de la misma línea temporal:

- evaluación de ambigüedad;
- comparación del orden cronológico;
- comparación de la fuente declarada.

La prueba de regresión ahora marca deliberadamente como ambigua la adquisición de la línea alternativa. El resultado esperado permanece compatible con la adquisición posterior de la línea principal, sin incluir la evidencia alternativa.

La coincidencia temporal sigue sin demostrar causalidad ni comprensión.
