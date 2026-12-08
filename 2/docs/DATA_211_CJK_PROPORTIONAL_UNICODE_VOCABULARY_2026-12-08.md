# DATA-211 — ampliar y distribuir el vocabulario Unicode para escrituras CJK

**Fecha:** 8 de diciembre de 2026  
**Área:** 2 — generador neuronal autoregresivo  
**Estado:** implementación y prueba de regresión añadidas; CI pendiente.

## Evidencia de la ejecución DATA-206/DATA-208

La ejecución combinada `48097950997` entrenó el generador v0.2.0 con:
- 88.987 documentos de entrenamiento.
- 86.954 frases Tatoeba CC0 en 20 idiomas.
- 4.240 ejemplos narrativos Wikisource en 30 obras, train-only.
- 457 documentos originales DATA-77.
- 16.000 muestras, 2 épocas, ventana de contexto 8 y vocabulario de 512 caracteres.

La evaluación de 5.000 muestras obtuvo cross-entropy 3,0813, perplexity 21,7862 y next-character accuracy 28,14%. El reporte OOV por idioma/variante mostró una asimetría importante:
- Chino: 19,3% de cobertura por frecuencia y 3,0% de cobertura de caracteres únicos.
- Japonés: 57,9% por frecuencia y 17,1% de caracteres únicos.
- Coreano: 41,7% por frecuencia y 6,8% de caracteres únicos.
- Tailandés: 63,1% por frecuencia y 41,7% de caracteres únicos.
- Hindi: 81,6% por frecuencia y 47,3% de caracteres únicos.

El vocabulario compartido anterior reservaba la misma cuota para cada idioma. Esa regla desperdiciaba capacidad en alfabetos compartidos y dejaba sin representación la mayor parte de los inventarios CJK.

## Corrección

1. Amplía el límite configurado del vocabulario generativo de 512 a 2.048 tokens Unicode, dentro del máximo ya admitido por el modelo.
2. Sustituye las cuotas iguales por asignación proporcional al número de puntos de código distintos observados en los documentos de cada idioma.
3. Distribuye restos por mayor fracción y orden estable de idioma; después rellena capacidad sobrante por frecuencia global.
4. Mantiene tres tokens especiales, contexto 8, embeddings, capa recurrente y salida autoregresiva.
5. Añade una prueba sintética de regresión que compara un inventario CJK de 400 caracteres con material latino y verifica que la cuota CJK aumenta sin eliminar la representación latina.

## Integridad

- Los documentos externos siguen siendo train-only.
- DATA-77 test continúa siendo el conjunto de evaluación.
- El informe OOV sigue publicando solo conteos agregados, sin textos ni puntos de código individuales.
- La arquitectura no se declara competente por el mero hecho de representar caracteres; se volverán a medir perplexity, accuracy y OOV por idioma y variante.

## Resultado esperado

La nueva política debe elevar la cobertura de caracteres chinos, japoneses, coreanos y tailandeses sin borrar los idiomas alfabéticos. La comparación decisiva será el siguiente entrenamiento real y su informe de cobertura; no se presupone una mejora antes de ejecutarlo.
