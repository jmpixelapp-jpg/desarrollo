# DATA-30 — evaluación generativa desglosada por idioma y variante

**Fecha:** 9 de diciembre de 2026  
**Alcance:** modelo autoregresivo de caracteres de referencia, sin alterar sus pesos ni su arquitectura.

## Problema detectado

La función de evaluación devolvía pérdida (cross-entropy), perplejidad, precisión de siguiente carácter y objetivos desconocidos únicamente de forma agregada. Un promedio global podía ocultar regresiones de un idioma o variante concreta.

## Cambio implementado

`evaluateNeuralCharacterLanguageModel` conserva las métricas globales compatibles y añade:

- `byLanguage`: métricas agregadas por idioma base.
- `byLocale`: métricas por pareja exacta `language/variant`.
- `macroByLanguage`: promedio no ponderado de cross-entropy y precisión entre idiomas presentes, con perplejidad derivada de la cross-entropy macro.

Cada grupo informa cantidad de muestras, cross-entropy, perplejidad, precisión de siguiente carácter y objetivos desconocidos. Las claves se ordenan determinísticamente.

El desglose no inventa filas para idiomas/variantes ausentes del conjunto de evaluación. Un locale sin ejemplos no puede considerarse evaluado.

## Validación añadida

Se incorpora una prueba automatizada con dos idiomas y dos variantes exactas. Verifica:
1. Presencia de las dos claves de idioma y las dos claves de locale.
2. Métricas finitas y dentro de rango.
3. Cálculo del macro-promedio por idioma.
4. Compatibilidad con el entrenamiento de referencia y la evaluación de holdout.

## Estado de ejecución

- Código y prueba incorporados en una rama aislada.
- **Prueba local completa pendiente:** este entorno de edición de GitHub no ejecuta Node.js ni el conjunto de pruebas.
- La validación ejecutable debe confirmarse mediante CI de la pull request antes de integrar el cambio.
- No se declara mejora de pérdida, perplejidad, precisión, generalización ni comprensión: este cambio mejora la observabilidad de la evaluación, no el rendimiento del modelo.

## Próximo paso

Ejecutar la prueba nueva y la suite de carpeta 2 en CI; después, recalcular los informes del modelo con el mismo checkpoint y el mismo conjunto holdout, comparando el desglose de los 30 idiomas y 97 variantes disponibles. Los slots sin evidencia deben quedar explícitamente como no evaluados.
