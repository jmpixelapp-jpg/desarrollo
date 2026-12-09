# DATA-185 — métricas de clasificación neuronal MASSIVE por locale

**Fecha:** 2026-12-08  
**Área:** DATA-30 / motor neuronal auxiliar  
**Estado de implementación:** código integrado en `main`; pruebas unitarias añadidas; ejecución de entrenamiento real no acreditada por esta ficha.

## Cambio implementado

El entrenador `scripts/train-massive-intent-neural-head.mjs` ya calculaba exactitud por locale, pero no mostraba F1 macro por locale. Esto podía ocultar desequilibrios entre clases y diferencias importantes entre idiomas dentro de una evaluación global.

Se añadió:

- `summarizeConfusionMatrix(confusion)`, función exportada que valida la matriz y calcula precisión, recall, F1 por clase, F1 macro y número de clases activas.
- Una matriz de confusión independiente para cada locale durante cada evaluación.
- Campos `macroF1` y `evaluatedClasses` en `validation.byLocale` y `test.byLocale`, junto a ejemplos y exactitud.
- Pruebas específicas para el cálculo de F1 macro con clases ausentes y para matrices mal formadas: `tests/massive-intent-neural-head.test.mjs`.

## Alcance del modelo

El componente actual es un MLP supervisado auxiliar de clasificación de intención, con embeddings de n-gramas de caracteres, una capa oculta y salida softmax. El entrenamiento conserva las particiones MASSIVE train/validation/test, selección de checkpoint por validación y reporte de test sin usarlo para optimización.

MASSIVE 1.1 está bajo CC BY 4.0 y exige atribución. Su mapa de datos cubre 29 locales exactos y 28 idiomas base; no contiene los 30 idiomas objetivo completos. Es adecuado para intención y escenarios conversacionales con etiquetas, no para afirmar comprensión narrativa, memoria de personajes, causalidad, cronología o coherencia literaria. No se amplía su cobertura por inferencia.

## Datos y privacidad

El corpus preparado y los artefactos del modelo se mantienen en staging privado. No se publican utterances, identificadores de trabajadores ni juicios de anotadores. El informe conserva atribución, versión, hash del archivo de origen, particiones y métricas agregadas. La modificación no añade texto de entrenamiento al repositorio ni cambia DATA-30 propio, G-DATA-30, G-EXTRACT-30 o la admisión al runtime.

## Validación y límites

- Pruebas añadidas: 2 casos de regresión de la función de métricas.
- CI posterior a estos commits: pendiente de ejecución/confirmación; no declarar tests aprobados hasta observar un workflow completado.
- Adquisición MASSIVE real y entrenamiento del MLP: no declarados como ejecutados por esta modificación.
- Common Voice: no se inicia descarga ni se solicita clave/API key; la vía actual del importador requiere `MDC_API_KEY`, por lo que no se usa como dependencia de esta entrega.

## Próximos pasos

1. Ejecutar la suite de Área 2 y corregir cualquier regresión.
2. Ejecutar adquisición MASSIVE 1.1 desde la fuente oficial y comprobar checksum, licencia y conteos por locale.
3. Entrenar el MLP en el entorno privado y revisar F1 macro global y por locale, recall de clases minoritarias y baseline.
4. Añadir cabezas independientes para slots/entidades/eventos solo cuando haya corpus y etiquetas compatibles; no extrapolar las etiquetas de intención a comprensión narrativa.
5. Ampliar corpus narrativos licenciados en los idiomas deficitarios mediante manifiestos por obra, edición, jurisdicción y tag exacto; conservar datos externos separados de originales asistidos por IA.

## DATA-30 — cabeza auxiliar de presencia de tipos de slot MASSIVE

Se añade `scripts/train-massive-slot-presence-head.mjs`, una cabeza logística multietiqueta propia que utiliza las anotaciones de slots ya incluidas en MASSIVE 1.1. Entrena exclusivamente con la partición `train`; usa `validation` y `test` solo para evaluación. Informa micro/macro-F1 por tipo de slot, locale e idioma base, y reporta por separado etiquetas no observadas en train.

**Límite funcional:** predice presencia de tipos de slot en una utterance. No localiza ni extrae el valor/span del slot y no demuestra extracción de entidades narrativas, comprensión de documentos largos ni razonamiento. El resultado MASSIVE cubre 29 locales exactos y 28 idiomas base; checo y ucraniano siguen fuera de este dataset.

El modelo y el JSONL se guardan exclusivamente en `2/.private-training-corpus/massive-1.1/`; no se versiona texto, identificadores de trabajadores, juicios ni pesos en CI pública. La fuente CC BY 4.0 requiere conservar la atribución de MASSIVE en el informe y modelo privado. La adquisición se mantiene separada del inventario de escritos originales DATA-30.

Comando: `npm run train:massive-slot-presence-neural-head`.

**Estado:** implementación y pruebas incorporadas; entrenamiento real de esta cabeza pendiente de ejecutar en staging privado. No publicar métricas hasta ejecutar el comando sobre el JSONL preparado y comprobar procedencia/hash.


## DATA-186 — corrección de serialización del informe de slots

La primera ejecución de CI completó la adquisición MASSIVE 1.1 y entrenó ambas cabezas privadas, pero la verificación final falló al leer `massive-slot-presence-training-report.json`: el serializador añadía los caracteres literales `\\n` tras el objeto JSON. Se corrigió el generador para añadir un salto de línea real y se incorporó una prueba de regresión que vuelve a analizar el informe con `JSON.parse`. El fallo afectó a la validación/publicación del informe, no a la adquisición ni al cálculo del entrenamiento. La ejecución posterior debe completar la verificación agregada y publicar el artefacto antes de considerar acreditadas las métricas.


## DATA-187 — calibración de umbral por slot sin contaminar test

La evaluación inicial mostró un sesgo de sobrepredicción: el muestreo balanceado de train combinado con un umbral fijo de 0,5 producía demasiados falsos positivos en varios idiomas. La cabeza ahora selecciona un umbral independiente por tipo de slot maximizando F1 en `validation` (búsqueda determinista de 0,025 a 0,975); el conjunto `test` permanece intacto y se evalúa una sola vez después de fijar los umbrales. La inferencia usa por defecto los umbrales guardados por slot, aunque permite un umbral global explícito para diagnóstico. Se añaden pruebas de umbrales válidos, inválidos y de precedencia del parámetro explícito. Esta calibración puede mejorar el equilibrio precisión/recobrado, pero el resultado debe confirmarse en la nueva ejecución y no se garantiza una mejora antes de medir.


## DATA-188 — sincronización de prueba del manifiesto Wikisource

La suite completa de carpeta 2 detectó una aserción de snapshot obsoleta: seguía esperando 32 páginas y la versión del manifiesto del 8 de diciembre después de ampliar el manifiesto a 34 páginas/30 idiomas el 9 de diciembre. Se actualizó la prueba para exigir el `datasetVersion` vigente, 34 páginas, 30 idiomas base y 33 transcripciones CC BY-SA 4.0 más una CC BY-SA 3.0. La prueba conserva la validación de que no se inventan tags regionales. Este era un desfase de fixture/test, no una pérdida de datos ni un fallo de adquisición.
