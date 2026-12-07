# DATA-30 — Evaluación de generación libre

Fecha: 2026-12-07

## Cambio

La evaluación de tareas secuenciales ahora mide dos regímenes separados:

1. **Teacher-forced**: el modelo recibe el token de referencia anterior en cada paso. Se conservan pérdida, precisión por token y coincidencia exacta teacher-forced.
2. **Free-running**: el modelo genera desde el contexto de entrada sin recibir los tokens de referencia. Se informa el número de ejemplos evaluados, coincidencias exactas y tasa de coincidencia exacta.

La generación libre está limitada a 64 tokens por ejemplo para mantener acotado el coste del piloto. La comparación normaliza ambos textos mediante el tokenizador de la etiqueta de destino.

## Interpretación

- La coincidencia exacta es estricta: una variación de puntuación, token o longitud puede producir un fallo aunque el texto sea semánticamente equivalente.
- La métrica no mide comprensión semántica, calidad humana, coherencia larga ni utilidad.
- No sustituye evaluaciones humanas ni conjuntos de referencia multilingües independientes.
- Los resultados de clasificación (identificación de idioma y variante regional) no reciben métricas de generación libre.
- El checkpoint no se modifica durante la evaluación.

## Pruebas

La prueba held-out verifica que cada tarea secuencial expone el número de ejemplos y la tasa de coincidencia libre, que las tareas de clasificación no exponen esa métrica y que la evaluación no modifica los parámetros.

## Próximos pasos

- Comparar free-running exact match con baseline de copia y baseline mayoritario donde sean aplicables.
- Añadir métricas de distancia de edición y evaluación humana por idioma, manteniendo separados los resultados por fuente y variante.
- Medir coste y latencia de decodificación en corpus de validación de mayor tamaño.
