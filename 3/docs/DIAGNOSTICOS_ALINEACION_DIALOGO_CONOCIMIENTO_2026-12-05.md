# Diagnósticos desglosados de alineación diálogo-conocimiento

## Cambio 2026-12-05

El informe de alineación añade tres contadores:
- `ambiguousEvidence`: intervención o adquisición marcada explícitamente como ambigua.
- `timelineMismatches`: las adquisiciones explícitas encontradas pertenecen a otra cronología.
- `sourceMismatches`: la fuente anotada de la adquisición no coincide con el hablante.

Se conserva el contador agregado `ambiguous` para no romper consumidores existentes.

## Criterio interpretativo

Estos estados representan problemas distintos y no deben confundirse. Una discrepancia de cronología no es evidencia epistemológica ambigua; una discrepancia de fuente tampoco prueba que el personaje mienta o que el diálogo sea falso. La coincidencia temporal sigue sin demostrar causalidad, comprensión o aceptación.

## Regresión

La nueva prueba crea tres casos sintéticos y verifica que cada contador se active de forma independiente.

## Próximos pasos

1. Propagar los contadores a los informes narrativos agregados.
2. Verificar consumidores de los contratos aditivos.
3. Mantener la abstención cuando falte evidencia o haya ambigüedad.
