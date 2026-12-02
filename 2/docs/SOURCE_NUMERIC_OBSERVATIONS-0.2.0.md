
# DATA-36 — Adquisición literal de numerales ideográficos chinos y japoneses

**Módulo:** src/source-numeric-observations.ts  
**Versión del extractor:** 0.2.0  
**Versión del paquete:** 0.12.87  
**Estado:** implementación técnica parcial; sin validación lingüística ni empírica.

## Objetivo

Ampliar la obtención de spans numéricos sin delegar la operación a bibliotecas, modelos, APIs o recursos externos. La versión anterior reconocía ocho bloques decimales explícitos, pero no recuperaba secuencias ideográficas usadas en textos chinos y japoneses.

## Implementación

El extractor incorpora la estrategia interna cjk-ideographic para los códigos declarados zh y ja. Reconoce conjuntos propios de símbolos numéricos chinos y japoneses, incluidas formas financieras tradicionales y símbolos como 〇, 零, 十, 百, 千, 万 y 億.

Cada resultado conserva:

- fragmento literal y offsets UTF-16 inclusivo/exclusivo;
- cantidad de dígitos decimales (digitCount);
- cantidad de símbolos numéricos ideográficos (ideographicNumeralCount);
- cantidad agregada de símbolos (numericSymbolCount);
- sistema numérico (numericSystems) y conteos por sistema;
- presupuesto, estado parcial y primer rango no procesado.

Se mantienen digitSystems y countsByDigitSystem como aliases compatibles; los nuevos consumidores deben preferir numericSystems y countsByNumericSystem.

## Límites y abstenciones

- Los símbolos ideográficos se recuperan como candidatos literales; no se convierten a valores.
- No se interpretan fechas, ordinales, edades, cantidades, capítulos, medidas ni relaciones temporales.
- No hay desambiguación léxica: un símbolo numeral dentro de una palabra o expresión puede producir un candidato aislado.
- La regla ideográfica solo se activa cuando la fuente declara zh o ja; no se extrapola a coreano ni a otros idiomas.
- Los ocho bloques decimales previos permanecen explícitos y no representan toda la categoría Unicode Nd.
- No hay corpus gold, revisión nativa ni métricas lingüísticas asociadas a este cambio.

## Pruebas

Se agregan cinco regresiones para numerales chinos, formas japonesas y offsets con emoji, restricción por idioma, presupuesto/parcialidad y formas financieras. Se conserva la batería previa.

**Resultado local del módulo:** TypeScript compila y Node ejecuta **15/15 pruebas aprobadas, 0 fallidas** en un harness aislado de esta operación. El harness utilizó una definición de tipos mínima para la dependencia de tipos; no equivale al build ni a la suite integral del paquete 2/.

**Pendiente:** ejecutar typecheck, build, suite completa y CI del HEAD que incorpora DATA-36. No se declara éxito de CI.

## Efecto en puertas

Este avance mejora una familia de señales para dos escrituras, pero sus pruebas son fixtures técnicos propios. No incrementa RUNTIME-30, G-DATA-30 ni G-EXTRACT-30. La adquisición integral sigue **0/30 validada** y la interpretación continúa bloqueada.

Contenido y algoritmo creados dentro del proyecto. No se incorporó contenido ni software de terceros.
