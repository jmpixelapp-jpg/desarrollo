# DATA-82 — U+0BE4/U+0BE5 reservados no se segmentan como puntuación tamil

**Área:** 2 — adquisición de unidades de texto  
**Módulo:** `src/source-text-units.ts`  
**Versión:** 0.6.1  
**Estado:** corrección, regresiones y CI de Área 2→3 confirmados. Run [46880667051](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46880667051), HEAD probado `7f8e13c9da0c59e947f6c4c31c798b44140d49a6`: typecheck/build de Áreas 2 y 3, suite de Área 2 **1.057/1.057**, auditoría QA 30/97, suite de Área 3 **2.243/2.243** e integración real 2→3 **16/16**, todo en success.

## Inconsistencia

DATA-79 corrigió la segmentación de oraciones y DATA-80 la clasificación de superficie: U+0BE4 y U+0BE5 están reservados, no son signos tamil asignados. Sin embargo, el segmentador de unidades todavía los incluía en su lista explícita de puntuación. Así podían dividir una secuencia ortográfica y contarse como unidades de puntuación aun cuando los otros módulos los trataban correctamente como puntos reservados.

## Referencia oficial

El índice Unicode del bloque tamil marca U+0BE4 y U+0BE5 como `<reserved>` y remite a U+0964 DEVANAGARI DANDA y U+0965 DEVANAGARI DOUBLE DANDA para la puntuación de danda.

https://www.unicode.org/Public/UCD/latest/charts/nameslist/0b80/

## Corrección ejecutable

- Se eliminan U+0BE4 y U+0BE5 de `isPunctuationCodePoint`.
- U+0964 y U+0965 siguen identificándose como puntuación; no se pierde la separación de los dandas genéricos admitidos en texto tamil.
- Los puntos reservados se conservan literalmente dentro del tramo ortográfico; no se sustituyen ni se descartan.
- Cuando el texto contiene U+0BE4/U+0BE5, el resultado incluye una advertencia que indica su estado reservado y recuerda los puntos de código genéricos asignados.
- Se incrementa el contrato `source-text-units` de 0.6.0 a 0.6.1.

## Regresiones

1. Los dandas genéricos U+0964/U+0965 dividen las unidades de puntuación esperadas.
2. U+0BE4/U+0BE5 no crean unidades de puntuación, permanecen dentro de los tramos de texto y activan la advertencia correspondiente.
3. El texto reconstruido desde las unidades conserva exactamente todos los puntos de código originales.

Las pruebas son fixtures técnicos propios; no se cuentan como corpus, ejemplos lingüísticos humanos ni gold. La corrección alinea el segmentador con la tabla Unicode, pero no implementa un validador completo de puntos asignados/no asignados.

## Alcance y gates

Este cambio armoniza la segmentación de unidades con DATA-79 y DATA-80. No añade escritos a DATA-30 ni altera G-DATA-30, G-EXTRACT-30, RUNTIME-30 o la puerta de interpretación.

