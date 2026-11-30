# Auditoría de profundidad y evolución de conflictos

**Versión:** 0.1.0  
**Estado:** módulo local implementado; conexión con la fuente narrativa pendiente.

## Objetivo

Revisar trayectorias de conflictos previamente identificados: introducción, desarrollo, obstáculos, escalada, reveses, puntos de giro, confrontación, transformación, pausa, reanudación, resolución y abandono explícito. Distingue conflictos centrales, secundarios y otros según anotación upstream.

## Contrato de entrada

Cada evento requiere identidad estable de conflicto y cronología, papel narrativo, tipo de evento, efecto sobre el desarrollo, expectativa explícita de desarrollo, estado supported/ambiguous, intensidad anotada 0..10, participantes y evidencia textual exacta.

La fuente declara cobertura complete-document o partial. El módulo no interpreta por sí solo las escenas para descubrir conflictos ni deduce sus participantes.

## Métricas y señales

El resumen por conflicto informa cantidad de eventos, participantes, desarrollo, obstáculos, escaladas, puntos de giro, resoluciones, pausas, reanudaciones, abandonos e intensidad media/máxima.

- `conflict-expected-development-not-observed`: solo con cobertura completa, cuando la fuente marca expected-development y no hay desarrollo posterior anotado.
- `conflict-resolved-without-prior-development`: resolución sin evento previo de desarrollo; señal de revisión, no defecto confirmado.
- `conflict-explicitly-abandoned`: reproduce abandono explícito marcado por la fuente.
- `conflict-resumed-after-resolution`: hay nuevo desarrollo tras una resolución anotada.
- `conflict-stalled-across-events`: secuencia configurable de eventos consecutivos etiquetados explícitamente como stalls.

## Validación y límites

Máximo 10.000 eventos y 2.000.000 unidades UTF-16. Valida IDs, cronología única por conflicto/línea temporal, papel constante, enums, intensidad, participantes únicos y evidencia exacta ligada al snapshot. Excluye eventos ambiguos y congela resultados.

La intensidad 0..10 no es universal ni comparable entre fuentes sin calibración. Un conflicto breve, abierto, pausado o resuelto rápidamente puede ser intencional. La falta de desarrollo solo se señala ante expectativa explícita y cobertura completa. El módulo no califica la calidad de una resolución, no infiere causalidad y no modifica el manuscrito.

La operación solo debe ejecutarse tras petición explícita del usuario.
