# Detectores léxicos de negación y modalidad

## Alcance real

Los módulos `multilingual-negation-candidates.ts` y `multilingual-modality-candidates.ts` buscan formas de un inventario inicial por idioma. Sus resultados son candidatos con offsets y evidencia literal; no son análisis sintácticos ni interpretaciones semánticas. El contexto adjunto es un segmento ortográfico aproximado, no una oración analizada.

## Colisiones entre categorías modales

Una misma forma puede estar en varias listas de modalidad. Por ejemplo, `may` puede ser posibilidad o permiso; `puede` puede recibir etiquetas de posibilidad y permiso en el inventario español. Antes, el detector emitía dos candidatos sin marcar en el objeto que compartían la misma evidencia.

Ahora cada candidato incluye `categoryAmbiguity`:

- `cross-category-ambiguous`: el mismo tramo literal fue detectado en más de una categoría. Se conservan las alternativas y no se elige una.
- `single-category-lexical-cue`: solo una categoría del inventario coincide con ese tramo; tampoco equivale a una interpretación confirmada.

Las pruebas comprueban los dos casos anteriores y un ejemplo de obligación sin colisión. Esta marca evita confundir duplicidad de etiquetas con dos operadores distintos.

## Limitaciones pendientes

- No se resuelve ambigüedad mediante sintaxis, sujeto, tiempo, aspecto o contexto discursivo.
- No hay etiquetado humano ni validación por hablantes incorporada en estos fixtures.
- Los inventarios son pequeños y no exhaustivos; las formas morfológicas productivas y variantes regionales requieren trabajo específico.
- La segmentación de contexto por puntuación es aproximada.
- Los ejemplos de pruebas son sintéticos y no demuestran comprensión efectiva en los 30 idiomas.
