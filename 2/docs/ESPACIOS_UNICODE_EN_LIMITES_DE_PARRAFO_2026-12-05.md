# Espacios Unicode en límites de párrafo

## Cambio

El detector de límites de párrafo para antecedentes pronominales acepta espacios Unicode entre dos separadores de línea, excluyendo explícitamente CR, LF, U+2028 y U+2029 del espacio intermedio.

## Motivo

Una línea visualmente vacía puede contener espacios tipográficos Unicode, como EM SPACE (U+2003). Si el extractor solo reconoce espacio ASCII, podría buscar un antecedente en el párrafo anterior y proponer un personaje que no pertenece al contexto inmediato.

## Regresión

Se añadió un caso sintético con U+2028 + U+2003 + U+2028. El personaje del párrafo previo debe quedar fuera de candidatos. La salida sigue siendo una lista de candidatos no confirmados; no se infiere correferencia.

## Próximos pasos

1. Ejecutar pruebas de DATA-30 y la integración con el segmentador estructural.
2. Extender pruebas a otros espacios Unicode horizontales.
3. Mantener la separación entre evidencia textual, candidato de antecedente y resolución confirmada.
