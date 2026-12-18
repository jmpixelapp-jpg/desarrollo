# DATA-211 — generador neuronal textual condicionado por historia completa

**Fecha:** 18 de diciembre de 2026  
**Área:** exclusivamente `2/` (DATA-30)  
**Estado:** implementación, pruebas y corrección de identidad posicional de capítulos en PR #949; separación explícita de registros humanos y sintéticos añadida en la revisión siguiente.

## Objetivo

DATA-207 añadió una cabeza neuronal que clasifica el modo de respuesta (`answer`, `abstain`, `contradiction`, `continuation`), pero no genera el texto de la respuesta. DATA-211 añade un primer decodificador neuronal textual dentro de Área 2, consumidor del contrato DATA-200/201. No modifica ni sustituye el motor BPE/Transformer standalone de DATA-30.

## Arquitectura implementada

Archivo: `scripts/train-narrative-answer-generator.mjs`

- Codificador de contexto y pregunta separado, basado en bolsas de n-gramas de caracteres Unicode hasheadas. Cada documento conserva su propio segmento y un bucket de posición; la pregunta usa otro espacio de características.
- Presupuesto acotado y muestreo determinista distribuido por documento, conservando ventanas de principio, zonas intermedias y final cuando la longitud lo permite. Todos los documentos se consideran para construir las características; los textos muy extensos se reducen a ventanas distribuidas, no se conservan token por token dentro del decodificador. Los documentos no se reemplazan por los spans gold.
- Decodificador autorregresivo de caracteres con estado recurrente tanh. La representación del contexto y de la pregunta condiciona cada paso de generación.
- Entrenamiento teacher-forced por carácter, entropía cruzada, SGD, clipping global de gradiente y semilla reproducible.
- Vocabulario de salida construido exclusivamente con caracteres de respuestas train. Los caracteres no vistos en train se registran como UNK durante calibration/test.
- Checkpoint seleccionado por `calibration`: primero maximiza similitud de edición normalizada de texto generado; en empate minimiza pérdida teacher-forced. El test se utiliza una sola vez para la evaluación final del resultado seleccionado.

La inferencia `generateNarrativeAnswer(model, { question, contextDocuments })` recibe únicamente la pregunta y los documentos. No recibe `expectedAnswer`, rationale, evidencias gold ni etiqueta de tarea.

## Política de datos

El entrenador valida todo el dataset con el contrato DATA-200:
- El contrato distingue `human-verified` (revisor y fecha) de `synthetic-test` (identificador de fixture, sin atribución humana). El validador comprueba estructura y procedencia declarada, pero no autentica identidad ni corrección semántica.
- El feed DATA-200/201 solo exporta registros `human-verified`; cuenta y excluye fixtures sintéticos.
- El entrenador normal rechaza cualquier dataset `synthetic-test` y prohíbe mezclar registros sintéticos y humanos. Solo las pruebas del componente pueden activar `allowSyntheticFixtures: true`; la CLI no expone ese interruptor.
- Solo se optimizan respuestas de registros `train`.
- `calibration` selecciona la época y `test` permanece fuera de gradientes, vocabulario y selección.
- Preguntas `insufficient` se excluyen del decodificador textual. No se crea una frase ficticia para ellas; la abstención corresponde a DATA-207 y debe evaluarse por separado.
- Las respuestas de tipo contradicción y continuación conservan sus textos objetivo y se reportan por tarea.
- Se impide el truncamiento silencioso de respuestas que superen el límite de caracteres configurado.

Los pesos y el reporte se guardan fuera del repositorio en un directorio privado con permisos restrictivos. El reporte no publica textos fuente ni predicciones textuales; conserva métricas agregadas por idioma, variante y tarea.

## Evaluación incluida

El reporte ofrece:
- ejemplos textuales por partición, idioma, variante y tarea;
- idiomas y variantes ausentes, sin completar celdas vacías;
- tasa de caracteres objetivo desconocidos en cada split;
- coincidencia exacta, similitud de edición normalizada, tasa de error de caracteres y pérdida teacher-forced;
- comparación contra una inicialización aleatoria no entrenada sobre el mismo test retenido (solo diagnóstico pareado, nunca selección), y contra un baseline constante que emite el objetivo textual más frecuente de train;
- época seleccionada, historial de calibración, pasos y telemetría de clipping.

Comando:

```bash
npm run train:narrative-answer-generator -- --records /ruta/privada/narrative-reviewed.jsonl
```

La salida privada se puede cambiar con `--output` o `DATA30_NARRATIVE_GENERATOR_DIR`.

## Archivos

- `scripts/train-narrative-answer-generator.mjs`
- `tests/narrative-answer-generator.test.mjs`
- `package.json` — comando `train:narrative-answer-generator`
- `README.md` — enlace a esta ficha

Las pruebas usan fixtures con estado contractual `synthetic-test` para verificar la mecánica del decodificador, caracteres Unicode, separación de particiones, aislamiento de test, cobertura por idioma/variante y abstención. El modo sintético es explícito y está aislado del camino normal de entrenamiento. No constituyen respuestas humanas gold ni una medición lingüística del producto.

## Separación de estados y límites

**Implementado:** codificador condicionado, decodificador recurrente, CLI privado, reporte y pruebas.  
**Ejecutado:** las pruebas del componente ejecutarán entrenamiento sobre fixtures sintéticos; eso no es entrenamiento con corpus narrativo humano revisado.  
**Validado:** pendiente de la conclusión CI de este commit.  
**Mejorado mediante evidencia:** no se declara una mejora del motor general hasta disponer de un conjunto narrativo revisado independiente, con suficientes historias por idioma/tag, y una comparación reproducible contra baseline.

Este componente es deliberadamente pequeño: el codificador usa n-gramas hasheadas y no conserva una representación secuencial aprendida de todos los eventos. La similitud de edición y la coincidencia textual no prueban corrección semántica ni coherencia narrativa. La inferencia no genera citas verificadas ni demuestra que la respuesta esté sustentada. No se declara cobertura/competencia completa en 30 idiomas y 97 variantes por tener métricas vacías para los tags sin ejemplos.

DATA-201 documenta que todavía no se han incorporado registros narrativos humanos revisados nuevos. Por tanto, no se declara en esta entrega un entrenamiento real de este decodificador con respuestas gold ni un checkpoint resultante de un dataset real. El próximo hito de aprendizaje requiere recibir y validar registros suficientes, ejecutar este comando en almacenamiento privado, conservar el artefacto y evaluar historias no vistas.


## Corrección de identidad de capítulos en historias largas

La primera versión asignaba a cada documento el namespace `document-(índice módulo 16)`. En historias con más de 16 documentos, esa operación reutilizaba identidades posicionales y podía hacer que capítulos separados compartieran el mismo espacio de características. Se sustituyó por el índice completo del documento (`document-0`, `document-1`, etc.), manteniendo determinismo y el orden recibido.

Se añadió una regresión con 18 capítulos: intercambiar el capítulo 1 y el 17 debe cambiar la representación del contexto. Esto verifica que las posiciones no colisionan al superar el antiguo límite de 16. La corrección conserva el límite de ventanas y no convierte el codificador en un Transformer ni prueba comprensión semántica; únicamente elimina una colisión estructural de entrada.


## Separación contractual entre revisión humana y fixtures sintéticos

El contrato admite dos estados distintos: `human-verified`, que requiere identificador de revisor y fecha, y `synthetic-test`, que requiere un identificador de fixture y no permite fingir un revisor. La auditoría cuenta ambos estados por separado. El feed DATA-200/201 excluye fixtures sintéticos de los ejemplos de entrenamiento. El generador rechaza por defecto cualquier registro sintético y también rechaza mezclas de registros sintéticos y humanos; únicamente las pruebas del módulo habilitan explícitamente `allowSyntheticFixtures`. La CLI de entrenamiento no ofrece ese parámetro. Esta separación evita que los tests de software se contabilicen como supervisión humana o como entrenamiento real del producto.

## Equilibrado de gradientes por idioma base

La actualización del generador calcula, en cada conjunto de entrenamiento, un peso por ejemplo inversamente proporcional al número de ejemplos de su idioma base observado. Así, cada idioma que sí está presente recibe el mismo peso nominal agregado de muestras, aunque sus cantidades de ejemplos sean distintas. El clipping de gradiente por ejemplo puede cambiar la magnitud efectiva de cada actualización. La suma de pesos permanece igual al número de ejemplos, manteniendo la escala media de actualización.

El reporte incluye trainingBalance.policy, el número de idiomas observados y, por idioma y variante observada, cantidad de ejemplos, peso por ejemplo y peso nominal total. El balance jerárquico se calcula solo con train; no consulta calibration ni test, y no modifica sus métricas.

El clipping por ejemplo usa un umbral proporcional al peso nominal de esa muestra. Como los gradientes ya están ponderados, escalar también el umbral conserva el mismo factor de clipping que tendría el gradiente sin ponderar. Así se evita que un umbral fijo posterior a la ponderación aplaste los pesos altos y deshaga parcialmente el balance. La norma absoluta del gradiente actualizado puede crecer con el peso, mientras que la norma equivalente sin ponderar sigue limitada por el umbral configurado.

**Límite explícito:** un idioma ausente de train no recibe ejemplos ni peso. El mecanismo no crea datos, no sustituye la revisión humana y no permite afirmar cobertura de 30 idiomas o 97 variantes. Tampoco equilibra automáticamente tags regionales dentro de cada idioma. La validación del comportamiento se realiza con un fixture sintético deliberadamente desbalanceado; esa prueba verifica la aritmética del muestreo ponderado, no una mejora de calidad lingüística.


## Equilibrado jerárquico de variantes y clipping ponderado

La política anterior igualaba el peso nominal por idioma base, pero no distribuía ese peso entre variantes cuando un idioma tenía varios tags presentes. Ahora el presupuesto de cada idioma se reparte por igual entre sus variantes observadas y, después, entre los ejemplos de cada variante. La prueba incorpora español de España y de México con cantidades distintas de ejemplos y verifica que cada tag recibe la misma cuota; los idiomas chino y árabe conservan la misma cuota total por idioma.

También se corrigió la interacción entre ponderación y clipping. Antes se escalaba el gradiente por el peso y luego se aplicaba un límite fijo, que podía saturar los ejemplos con mayor peso y reducir la diferencia que el balance intentaba introducir. El umbral se escala ahora por el mismo peso, preservando el factor de clipping relativo del gradiente no ponderado. Las pruebas comprueban el cálculo del umbral y el balance jerárquico.

**Límite:** solo se equilibran idiomas y variantes que tienen ejemplos en train. Los tags ausentes siguen sin datos, y los fixtures sintéticos prueban el mecanismo, no la calidad lingüística ni la cobertura de 30 idiomas / 97 variantes.
