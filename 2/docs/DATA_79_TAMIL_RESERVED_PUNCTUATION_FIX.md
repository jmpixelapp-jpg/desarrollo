# DATA-79 — corrección de terminadores reservados en tamil

**Área:** 2 — adquisición de estructura textual  
**Módulo:** `src/source-structure-observations.ts`  
**Versión del extractor:** 0.2.1  
**Estado:** corrección, prueba de regresión y CI confirmados. Área 2→3 run [46877400279](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46877400279) y cross-area run [46877400346](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46877400346), commit probado `03138ed71ede2c003ecaf03db6aa3288aa32cc61`: typecheck/build, suite de Área 2, auditoría QA 30/97, suite de Área 3 e integraciones en success.

## Defecto

El perfil anterior trataba U+0BE4 y U+0BE5 como si fueran signos de danda y doble danda tamil. Esos puntos están reservados en Unicode; no son caracteres de puntuación asignados. Al aparecer como unidades literales, el extractor podía cerrar falsamente un candidato de oración y fragmentar el texto.

La lista oficial de nombres Unicode para el bloque tamil marca U+0BE4 y U+0BE5 como `<reserved>` y remite a U+0964/U+0965 (danda y doble danda genéricos):  
https://www.unicode.org/Public/UCD/latest/charts/nameslist/0b80/

## Corrección

- Se elimina la regla tamil específica para U+0BE4/U+0BE5.
- Se conserva la tabla común, que ya reconoce U+0964/U+0965 cuando esos signos genéricos aparecen en el texto.
- La puntuación terminal común (punto, interrogación y exclamación) sigue funcionando para tamil.
- La versión del extractor sube de 0.2.0 a 0.2.1; no cambia la forma de los resultados ni sus offsets UTF-16.

## Regresión comprobada por pruebas

1. Una cadena tamil que contiene U+0BE4/U+0BE5 no debe dividirse en dos oraciones por esos valores reservados; se conserva como cola no terminada.
2. Una cadena tamil con punto, interrogación y exclamación debe producir tres candidatos terminados.
3. Las reglas de final de oración específicas de griego y tailandés permanecen intactas.

Los tests son fixtures técnicos propios. Esta corrección mejora la fidelidad del extractor; no certifica revisión humana, precisión integral, variante regional ni G-EXTRACT-30, y no habilita interpretación narrativa.

## Evidencia y límites

El fundamento de la corrección es el registro oficial de Unicode para el bloque tamil, no una inferencia a partir de la apariencia de una fuente tipográfica. Se preserva el texto fuente tal como llega y no se reemplazan puntos reservados ni se normaliza el contenido.
