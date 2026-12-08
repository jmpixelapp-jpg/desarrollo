# DATA-205 — precisión de señales débiles de diálogo

**Fecha:** 2026-12-08  
**Estado:** detector y pruebas publicados en rama PR; CI pendiente.

## Hallazgo basado en evaluación real

La corrida DATA-77 #48081943410 evaluó 1.296 ejemplos de diálogo en el holdout. La regla anterior marcaba como diálogo cualquier aparición de comillas, incluso citas dentro de narración. El modelo acabó prediciendo la clase positiva en 1.286/1.296 ejemplos: recall positivo 98,8%, pero precisión positiva 12,8% y accuracy 13,3%. Esto no es una señal de capacidad narrativa; es una etiqueta débil demasiado amplia y una salida descalibrada.

## Corrección

En `3/src/narrative-neural-corpus-supervision.ts`, la detección de diálogo ya no acepta cualquier comilla aislada. Ahora requiere al menos una de estas estructuras:

- línea de intervención con raya de diálogo;
- cita breve asociada a un verbo de habla o atribución de hablante, en varios idiomas;
- dos líneas consecutivas con intervenciones entrecomilladas;
- términos explícitos de diálogo/conversación.

La regla conserva el soporte CJK y añade atribuciones como `林问`, además de verbos de habla japoneses, coreanos, árabes, hindi y europeos incluidos en el patrón. Las citas incidentales como `“danger”` o un cartel citado dejan de producir una etiqueta positiva por sí solas.

## Pruebas añadidas

- Cita narrativa aislada: negativa.
- Texto de cartel entre comillas: negativo.
- Cita con verbo de habla antes o después: positiva.
- Intercambio de dos líneas: positivo.
- Atribución japonesa: positiva.
- Se conservan las pruebas previas de raya de diálogo y conversación china.

## Validación y límites

El workflow de entrenamiento DATA-77 se vuelve a ejecutar por el cambio en el módulo de supervisión. Se compararán precision, recall, macro-F1 y balanced accuracy por tarea con la corrida base. La regla es determinista y no convierte las etiquetas en anotación humana. No se toca el test para ajustar reglas ni hiperparámetros; el test sigue siendo evaluación final. El resultado puede reducir el número de positivos, por lo que se revisará el soporte por idioma/variante y se mantendrá abstención cuando falte evidencia.

## Próximo trabajo

Ampliar la evidencia de memoria, coherencia y causalidad con señales lingüísticas comprobables por familia de escritura, aumentar los positivos reales en las particiones de entrenamiento y calibración, y medir la precisión/recall por cada idioma y variante. No se declara comprensión semántica hasta disponer de un conjunto de evaluación independiente con anotación humana revisada.
