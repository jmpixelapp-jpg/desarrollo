# Auditoría lineal de cadenas de acontecimientos — COMPRENSIÓN-30

## Cambio

La auditoría de cadenas temporales y causales construía previamente las listas de adyacencia filtrando todas las aristas para cada acontecimiento. En narrativas extensas, esto multiplicaba el coste por el número de nodos.

Ahora:

1. Valida y construye por separado las aristas temporales y causales, manteniendo correlación fuera del grafo causal.
2. Crea cuatro índices de adyacencia (entrada/salida temporal y entrada/salida causal).
3. Distribuye cada arista una sola vez en los índices.
4. Construye los nodos consultando únicamente sus listas de adyacencia.

El coste de construir adyacencias pasa a ser lineal en nodos y aristas, además del ordenamiento determinista de resultados y salidas.

## Regresión

La prueba sintética añade una cadena de 1.800 acontecimientos con 1.799 relaciones temporales y 1.799 causales, y verifica las cuatro adyacencias del nodo intermedio.

## Límites semánticos

La optimización no cambia la interpretación: las relaciones temporales siguen siendo candidatas o ambiguas; correlación no se convierte en causalidad; el orden documental no establece cronología; la topología no demuestra caminos narrativos ni continuidad de identidad. Se necesita validación humana para confirmar las anotaciones.
