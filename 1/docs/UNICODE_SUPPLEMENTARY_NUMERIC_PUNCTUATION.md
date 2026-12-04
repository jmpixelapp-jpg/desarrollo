# RUNTIME-30 — dígitos Unicode suplementarios en puntuación numérica

## Cobertura añadida

Se incorporó una regresión con dígitos matemáticos Unicode fuera del BMP (`𝟙`, `𝟚`, `𝟛`) alrededor de separadores de agrupación y decimal. La prueba verifica la clasificación de ambos separadores y sus offsets absolutos UTF-16, además de comprobar que cada span vuelve a cortar exactamente el carácter fuente.

## Alcance

La prueba valida que el analizador reconoce los caracteres numéricos Unicode como code points completos sin desplazar offsets por sus dos unidades UTF-16. No afirma que todos los dígitos, sistemas numéricos o formatos regionales estén cubiertos ni que las reglas candidatas estén validadas por hablantes nativos.

## Segmentación numérica

La regresión complementaria verifica también que el segmentador de palabras conserve la secuencia completa como un único token `number`, con offsets absolutos UTF-16 y reconstrucción exacta del texto. Esto comprueba tanto el analizador de puntuación como el consumidor de separadores numéricos.
