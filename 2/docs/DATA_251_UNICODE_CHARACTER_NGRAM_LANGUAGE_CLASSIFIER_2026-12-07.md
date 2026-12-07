# DATA-251 — clasificación lingüística con n-gramas de caracteres Unicode

Fecha: 2026-12-07
Rama: `experiment/data30-char-ngram-language-head-20261207`
Base: piloto Tatoeba ampliado de DATA-250.

## Problema medido

En la ejecución ampliada #47790934363, Tatoeba aportó 2.959 frases originales CC0 de 20 idiomas base y el motor generó un checkpoint con 9.608 ejemplos de cinco tareas. La evaluación reservada de reconocimiento lingüístico siguió siendo deficiente:
- Dev: accuracy 8,97 %, macro-F1 0,82 %.
- Test: accuracy 10,81 %, macro-F1 0,98 %.

La mejora de tamaño de corpus no resolvió la representación lingüística. La macro-F1 extremadamente baja indica que el clasificador no distribuye correctamente sus predicciones entre las clases.

## Cambio experimental

Se añade una representación específica para las cabezas `language-recognition` y `regional-variant`:
- Normalización Unicode NFC y minúsculas por locale.
- Segmentación por grafemas con `Intl.Segmenter` cuando está disponible.
- N-gramas de grafemas de longitudes 2, 3 y 4, con límites de texto.
- Indicadores de escritura Unicode para scripts como Latin, Cyrillic, Arabic, Devanagari, Bengali, Han, Hiragana, Katakana, Hangul, Thai, Tamil, Hebrew y Greek.
- Priorización de los rasgos de clasificación al construir el vocabulario, para evitar que las palabras de tareas de generación desplacen todos los n-gramas.
- La inferencia y evaluación reservada usan exactamente la misma transformación que el entrenamiento.
- Se registra la representación en los metadatos del checkpoint.

La rama usa un vocabulario máximo de 1.024 para el experimento Tatoeba. No se cambia la fuente de datos ni se incorporan anotaciones sintéticas como si fueran corpus originales.

## Pruebas añadidas

- Rasgos de n-gramas Unicode.
- Detección de indicadores de escritura para chino, japonés y tailandés.
- Presencia de n-gramas en el vocabulario del checkpoint.
- Metadatos de representación consistentes.
- Inferencia y evaluación siguen el mismo camino de extracción de rasgos.

## Criterio de aceptación

La modificación solo se considera útil si CI pasa y las métricas de dev/test mejoran frente a DATA-250, especialmente macro-F1 y matriz de confusión. No basta con mejorar loss de entrenamiento o accuracy agregada. Si la macro-F1 continúa cerca de cero, se debe investigar el desequilibrio de clases, el muestreo, la codificación de etiquetas y la separación de los datos antes de declarar mejora.

## Límites

Esto es una rama experimental de clasificación neuronal de bajo coste, no un modelo lingüístico general ni evidencia de comprensión semántica. La cobertura observada de 20 idiomas Tatoeba no equivale a 30 idiomas ni a 97 variantes. Los scripts compartidos (por ejemplo, Latin) requieren rasgos léxicos/contextuales adicionales; los indicadores de escritura no se interpretan como identificación de idioma.

## Estado

- Código y pruebas implementados.
- Ejecución CI de la rama pendiente.
- Métricas de comparación pendientes.
- Sin declaración de competencia lingüística.

## Registro de CI y corrección

La primera ejecución sobre la rama de experimento (#47792432200) detectó un error de sintaxis en el archivo de pruebas: se había insertado el texto literal `\\n` antes de una declaración `test()`. Resultado: 1.362 pruebas aprobadas y 1 fallida; el job de adquisición MOT/rumano/tamil no llegó a entrenar y publicó `NOT_COMPLETED`. Se corrigió el separador en el commit `acca40fa0fda6cd03437dcae8961ef653a53a7c8`. La nueva ejecución tras la corrección queda pendiente; no se reutiliza la salida fallida como resultado de entrenamiento.

## Hallazgo adicional: desequilibrio extremo de etiquetas Tatoeba

El manifiesto de la ejecución #47790934363 mostró que la cobertura de 20 idiomas no era una muestra equilibrada para reconocimiento: por ejemplo, ar=2, ja=2, zh=1, cs=4, no=5, pt=17 frente a bn=500, en=500, fr=500 y ru=500. La clasificación se entrenaba con clases que tenían apenas 1–5 ejemplos, mientras otras tenían cientos. Esto explica por qué la macro-F1 se desplomó y por qué contar 20 idiomas no equivalía a disponer de suficientes ejemplos supervisados por clase.

DATA-251 añade una política independiente para la tarea de reconocimiento:
- requiere al menos 100 frases originales seleccionadas por idioma;
- limita cada clase a un máximo de 200 frases;
- conserva todos los textos originales y todos los ejemplos de sintaxis/cloze/contexto/generación para las demás tareas;
- excluye únicamente las clases con recursos insuficientes de la cabeza de reconocimiento, y registra las exclusiones y los conteos en el manifiesto.

Con la distribución observada, se esperan seis clases adecuadas para el piloto de reconocimiento: bn, en, fr, ru, sv y uk. El resultado exacto depende de la siguiente adquisición y debe leerse desde su manifiesto. Esta reducción de clases es una medida experimental para conseguir una evaluación válida, no una afirmación de cobertura 30/30.

## DATA-254 — métricas diagnósticas ampliadas

El evaluador ahora añade precisión, recall, F1 y soporte por clase, además de balanced accuracy y matriz de confusión. Esto permite detectar clases que no aparecen en el split, clases nunca predichas y errores asimétricos. La implementación está documentada en `DATA_254_CLASSIFIER_PER_CLASS_METRICS_AND_BALANCED_ACCURACY_2026-12-07.md`; CI y comparación de resultados permanecen pendientes.
