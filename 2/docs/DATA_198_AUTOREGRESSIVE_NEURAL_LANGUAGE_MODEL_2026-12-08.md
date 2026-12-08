## 2026-12-08 — primera ejecución externa real

- El run `48072353859` superó el intake privado de Wikisource y la validación del paquete: 29 páginas, 27 obras, 27 idiomas; obras subyacentes PD/CC0 en Brasil y capa de transcripción CC BY-SA 3.0/4.0, con atribución y share-alike conservados. La revisión de derechos es una revisión de evidencia asistida por IA, no una certificación legal/humana independiente.
- El entrenamiento RNN multitarea de COMPRENSIÓN-30 sí terminó con datos externos train-only: 3.664 ejemplos externos (458 por tarea), 7.393 ejemplos totales de entrenamiento, 1.496 de calibración y 10.368 de evaluación DATA-77. Ningún texto externo entró en calibration/test.
- Recall/precisión weak-label en test: character 10,5%/33,3%; memory 0%/0%; event 17,2%/13,0%; dialogue 47,6%/13,6%; reference 68,5%/38,3%; temporal 14,6%/19,3%; causal 12,5%/8,8%; coherence 0%/0%. Es una primera mejora de cobertura positiva en event/temporal/causal, pero sigue sin demostrar comprensión; memory y coherence siguen sin recuperar positivos.
- El modelo auxiliar autoregresivo de caracteres falló antes de entrenar por importar `rebalanceArea2OriginalWritingSplits` desde un barrel que no lo exportaba. Corregido en `2/scripts/train-neural-character-language-model.mjs` importándolo directamente desde el módulo de supervisión. El workflow ahora publicará el informe RNN aunque falle ese modelo auxiliar y limpiará siempre los datos privados.

# DATA-198 — modelo neuronal autoregresivo multilingüe

Fecha: 2026-12-08  
Estado: implementación publicada; validación completa y entrenamiento externo en ejecución automática.

## Trabajo implementado

Se incorporó en Carpeta 2 un modelo neuronal generativo de caracteres Unicode, independiente del clasificador narrativo multitarea:

- Embeddings Unicode de los dos caracteres previos, capa densa tanh y salida softmax; es una red de contexto corto, no una RNN recurrente.
- Cabeza softmax sobre el vocabulario de caracteres.
- Entrenamiento supervisado por el siguiente carácter con retropropagación.
- Generación autoregresiva condicionada por prompt, temperatura y semilla reproducible.
- Vocabulario compartido multilingüe; los textos se normalizan a NFC y las unidades de entrenamiento son puntos de código Unicode.
- Evaluación en textos reservados de DATA-77 con entropía cruzada, perplexity, exactitud del siguiente carácter y recuento de caracteres desconocidos.

El entrenador combina:
1. Escritura original de DATA-77, únicamente documentos de la partición development reequilibrada a train.
2. Fragmentos externos Wikisource que hayan superado el validador estricto de derechos por capa. Solo se aceptan ejemplos externos con purpose=training y split=train.
3. Frases de Tatoeba CC0-1.0 con snapshot y SHA-256 fijados; se usan exclusivamente como datos train-only de superficie.

Los documentos test de DATA-77 quedan reservados para evaluación. Los textos externos no se trasladan a calibration ni test. El modelo y sus pesos se escriben fuera del repositorio, en un directorio privado de ejecución; solo se publica un informe agregado sin texto ni identificadores de obra.

## Límites explícitos

Este primer generador es un modelo neuronal pequeño de predicción de caracteres, no un LLM ni un modelo de razonamiento. La generación demuestra que el motor aprende una distribución de siguiente carácter; no demuestra comprensión semántica, factualidad, calidad literaria ni competencia nativa en 30 idiomas/97 variantes. El tamaño del vocabulario y el muestreo de contextos son límites de esta versión experimental.

## Corrección de calibración del clasificador de ocho tareas

El baseline DATA-77 #48070953662 había producido 15,24% de exactitud global de etiquetas débiles y un colapso claro hacia la clase positiva (recall positivo 1,00 con precisión de 4–16% en varias tareas). Se corrigió el objetivo de umbral para optimizar una combinación de macro-F1, balanced accuracy y F2 positivo, evitando premiar una predicción positiva indiscriminada. También se cambió la selección de checkpoints para priorizar el F1 balanceado y se redujeron los exponentes de peso de clase a 0,25/0,50/0,75.

Baseline reentrenado #48071932081: 3.656 train, 1.496 calibration y 10.368 test; sin ejemplos externos en esa ejecución. Exactitud global de test 78,33%, pero esa cifra está dominada por el desequilibrio de clases. Resultados por tarea en test (etiquetas débiles, no gold):
- character: macro-F1 0,579; balanced accuracy 0,551; precisión positiva 0,600; recall positivo 0,105.
- memory: macro-F1 0,488; balanced accuracy 0,500; recall positivo 0.
- event: macro-F1 0,472; balanced accuracy 0,499; recall positivo 0.
- dialogue: macro-F1 0,420; balanced accuracy 0,515; precisión positiva 0,135; recall positivo 0,548.
- reference: macro-F1 0,534; balanced accuracy 0,597; precisión positiva 0,437; recall positivo 0,834.
- temporal: macro-F1 0,482; balanced accuracy 0,512; precisión positiva 0,600; recall positivo 0,028.
- causal: macro-F1 0,482; balanced accuracy 0,500; recall positivo 0.
- coherence: macro-F1 0,444; balanced accuracy 0,442; precisión positiva 0,065; recall positivo 0,156.

Conclusión: la corrección reduce el colapso hacia la clase positiva, pero aún no existe discriminación útil suficiente en seis tareas; reference es la cabeza con mejor señal en este test. No se promueve el checkpoint a producción.

## Verificación automática pendiente

La ejecución #48072353859 debe:
- ejecutar build y suite de Carpeta 3;
- repetir adquisición Wikisource con metadatos de página/revisión exactos;
- crear el paquete externo train-only;
- entrenar el generador autoregresivo y el RNN multitarea;
- medir perplexity y exactitud de siguiente carácter en el test DATA-77;
- publicar únicamente reportes agregados y eliminar textos y checkpoints privados.

Las pruebas unitarias del generador están en `2/tests/neural-character-language-model.test.mjs`. El workflow se activa con cambios del modelo, su entrenador o sus pruebas.


## Pruebas automatizadas de la implementación

La ejecución de integración Área 2–3 #48072230185 terminó con éxito:
- Carpeta 2: 1.392/1.392 pruebas pass, 0 fallos. Incluye las dos pruebas del modelo autoregresivo Unicode.
- Carpeta 3: 3.041/3.041 pruebas pass, 0 fallos.
- Integración real 2→3: 19/19 pass.
- Build independiente de ambas carpetas: success.

La adquisición externa y el entrenamiento conjunto se verifican en la ejecución #48072353859; al registrar esta actualización todavía estaba en el paso de descarga de las páginas Wikisource. No se declara aún un resultado de entrenamiento generativo externo.


## DATA-199 — incorporación de Tatoeba CC0 como fuente auxiliar

Se amplió el entrenamiento generativo para combinar tres entradas sin mezclar sus funciones:
- DATA-77: escritos originales del proyecto, train por obra y test reservado.
- Wikisource: fragmentos narrativos con revisión por obra, transcripción y metadatos exactos de página; exclusivamente train.
- Tatoeba: frases CC0-1.0, exclusivamente train y únicamente como señal superficial de caracteres; no se infieren tags regionales.

El workflow descarga nuevamente el export oficial `sentences_CC0.csv` a un directorio temporal privado fuera del repositorio, mediante el importador existente. Se fija la versión `2026-12-08`, SHA-256 `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`, 86.954 filas aceptadas y 20 idiomas. Cada fila preparada vuelve a comprobar dataset, versión, licencia CC0, URL HTTPS, hash del texto y asignación exacta al código base; no se asignan variantes regionales. Se limitan las muestras de entrenamiento por frase para que 86.954 frases no saturen memoria ni presupuesto.

El importador permite ahora ubicar su staging privado mediante `AREA2_EXTERNAL_TRAINING_PRIVATE_ROOT`; el workflow lo fija en `$RUNNER_TEMP` y elimina los archivos al finalizar. El modelo generativo usa las frases CC0 solo para aprender patrones de caracteres, no como etiquetas narrativas ni gold.

La nueva ejecución de entrenamiento debe confirmar el recibo CC0, las 86.954 frases, las 20 lenguas, el corpus Wikisource y la evaluación reservada DATA-77 antes de publicar métricas. La adquisición Tatoeba de DATA-187 anterior informó 86.954 filas CC0, 20/30 idiomas y 20/97 tags; esos números describen la fuente, no el desempeño generativo.


## Resultado de adquisición y RNN — ejecución #48074678099

La ejecución completó adquisición y validación de las dos fuentes:
- Tatoeba: 86.954 frases CC0-1.0, 20 idiomas; snapshot `2026-12-08`, SHA-256 `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`.
- Wikisource: 29 páginas en 27 idiomas; 3.664 ejemplos weak-label, 458 por tarea, todos train-only.
- DATA-77 y fuentes externas: 7.384 ejemplos train, 1.496 calibration y 10.368 test reservado; cobertura declarada 30/30 idiomas y 97/97 variantes en el corpus propio. Tatoeba no se usa como gold ni se infieren tags regionales.

El RNN multitarea completó entrenamiento, evaluación y publicación del informe. Seleccionó 2 épocas, hidden size 16, token size 24, max tokens 52 y class-loss exponent 0,75. Métricas por tarea sobre etiquetas débiles:
- character: macro-F1 0,567; balanced accuracy 0,548; precisión/recall positivos 0,333/0,105.
- memory: macro-F1 0,488; balanced accuracy 0,500; recall positivo 0.
- event: macro-F1 0,489; balanced accuracy 0,500; precisión/recall positivos 0,103/0,030.
- dialogue: macro-F1 0,288; balanced accuracy 0,510; precisión/recall positivos 0,131/0,801.
- reference: macro-F1 0,538; balanced accuracy 0,570; precisión/recall positivos 0,427/0,694.
- temporal: macro-F1 0,511; balanced accuracy 0,511; precisión/recall positivos 0,185/0,155.
- causal: macro-F1 0,442; balanced accuracy 0,522; precisión/recall positivos 0,075/0,409.
- coherence: macro-F1 0,471; balanced accuracy 0,500; recall positivo 0.

Conclusión: el RNN ya entrena con la unión de datos propios y Wikisource y conserva test reservado, pero seis cabezas siguen con discriminación débil; dialogue sobrepredice positivos y memory/coherence no recuperan positivos. No se declara comprensión ni preparación para producción.

## Fallo del generador con frases cortas y corrección

En esa misma ejecución, el paso generativo falló al validar Tatoeba: el validador exigía 20 caracteres UTF-16 por documento, pero el corpus de frases CC0 contiene sentencias válidas más cortas. Se cambió el mínimo a cuatro puntos de código Unicode, coherente con el filtro de admisión de Tatoeba. El nuevo entrenamiento también reserva muestras por idioma/variante, reserva vocabulario por idioma para evitar que lenguas de alto volumen excluyan escrituras minoritarias y medirá perplexity/accuracy por 30 idiomas y 97 tags.

Para acelerar el ciclo sin entrenar dos veces el mismo tipo de modelo, el importador Tatoeba añade `--skip-profile`: conserva descarga, hash, licencia, procedencia y preparado privado, pero omite el perfil n-gram auxiliar. El generador neuronal propio será quien aprenda de esas frases. Los ficheros raw/preparados/checkpoints siguen en staging privado y se eliminan al terminar.
