# DATA-256 — codificación neuronal sensible al orden de tokens

Fecha: 2026-12-07
Rama: `experiment/data30-char-ngram-language-head-20261207`

## Hallazgo

El encoder experimental anterior promediaba embeddings de origen con pesos uniformes. Esa representación era invariante al orden de entrada: dos secuencias con los mismos tokens podían producir el mismo vector antes del proyector. Esto limita especialmente sintaxis y traducción.

## Cambio

La versión experimental `0.6.0-position-aware-pooled-encoder` sustituye el promedio uniforme por pooling ponderado por posición:
- cada token recibe un peso determinista creciente según su posición relativa;
- los pesos se normalizan para sumar uno;
- el mismo peso se aplica durante backpropagation a la actualización del embedding correspondiente;
- la representación queda compartida por entrenamiento e inferencia;
- el checkpoint declara `encoderRepresentation`.

## Validación

Se añade una prueba de normalización, monotonía de pesos y entrada inválida. La CI y el nuevo entrenamiento UN/UD con esta versión están pendientes.

## Limitación

Esto introduce sensibilidad posicional básica, pero no es self-attention, no modela dependencias largas y sigue comprimiendo toda la secuencia en un único vector. No debe describirse como Transformer ni como comprensión contextual completa.
