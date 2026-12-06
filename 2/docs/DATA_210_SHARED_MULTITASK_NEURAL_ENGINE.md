# DATA-210 — motor neuronal multitarea propio de DATA-30

**Fecha:** 2026-12-06  
**Alcance:** exclusivamente DATA-30 (`2/`). No modificar RUNTIME-30 (`1/`) ni COMPRENSIÓN-30 (`3/`).  
**Estado:** prototipo neuronal entrenable v0.1 añadido; validación CI pendiente; entrenamiento lingüístico real no iniciado.

## Objetivo

Implementar un motor neuronal propio con parámetros compartidos y entrenamiento multitarea coordinado para nueve objetivos: reconocimiento lingüístico, morfología, sintaxis, semántica, contexto, comprensión, generación, traducción y variantes regionales.

## Implementación v0.1

Archivo: `scripts/data30-multitask-neural-engine.mjs`

- Red neuronal CPU en JavaScript puro, sin pesos preentrenados ni servicios externos.
- Matriz de embeddings compartida, embeddings de tarea, codificador denso compartido y decodificador autoregresivo de tokens.
- Los nueve objetivos actualizan los mismos parámetros compartidos mediante retropropagación y descenso de gradiente.
- Plan de entrenamiento round-robin: intercala las nueve tareas en cada época según la cantidad de ejemplos disponibles por tarea.
- Entradas y salidas textuales supervisadas; permite tags de origen y destino separados para pares de traducción.
- Vocabulario derivado únicamente de los ejemplos entregados al entrenamiento; tokenización Unicode con `Intl.Segmenter` cuando está disponible.
- Checkpoint privado fuera del repositorio, métricas por tarea y metadatos de configuración.
- Validación estricta contra los tags exactos del catálogo DATA-30. La opción `requireAllTags` permite exigir cobertura de los 97 tags; no se debe confundir una cobertura parcial con cobertura completa.

Comandos:

```bash
npm run train:multitask-neural -- --help
npm run train:multitask-neural -- .private-training-corpus/neural-engine/training-examples.jsonl --epochs=8
```

Cada línea JSONL debe contener `task`, `languageTag` (o `sourceLanguageTag` y `targetLanguageTag`), `inputText` y `targetText`. Debe existir al menos un ejemplo para cada una de las nueve tareas. Para exigir todos los tags, la integración programática debe activar `requireAllTags: true` y aportar ejemplos etiquetados para los 97 tags.

## Significado de «entrenar todo al mismo tiempo»

Las nueve tareas no se ejecutan como nueve modelos aislados. Cada ejemplo actualiza embeddings, codificador y decodificador compartidos; el orden de tareas se intercala para que todas contribuyan durante la misma época. Cada objetivo conserva una métrica independiente para detectar desequilibrios o regresiones.

## Límites explícitos

- Este es un prototipo compacto de referencia para CPU, no un modelo de lenguaje de escala productiva ni una arquitectura Transformer.
- La existencia de retropropagación y checkpoints demuestra entrenamiento numérico, no comprensión humana ni competencia lingüística.
- El entrenamiento necesita pares supervisados de entrada/salida para cada tarea. Un corpus de frases sin anotaciones no proporciona por sí solo etiquetas fiables de morfología, sintaxis, semántica, comprensión o traducción.
- El motor no se ha entrenado con corpus externo real en esta entrega. No se descargó ni importó texto para esta prueba.
- No hay evidencia de calidad, cobertura o competencia en 30 idiomas/97 variantes. El campo de tags observados en el checkpoint registra cobertura del conjunto de entrenamiento, no dominio lingüístico.
- La generación autoregresiva es experimental y puede producir secuencias deficientes. Las métricas de entrenamiento no sustituyen evaluaciones lingüísticas retenidas, revisión de errores ni pruebas por variante.
- No introducir corpus sintéticos como evidencia de aprendizaje real. Los datos sintéticos se permiten solo en pruebas unitarias y deben quedar identificados como tales.
- Los datos de entrenamiento deben tener procedencia, licencia, versión, identificadores de registros y autorización de uso documentados antes de una ejecución real. No colocar corpus ni checkpoints privados en Git.

## Próximas etapas obligatorias

1. Ejecutar type-check, build y suite de pruebas; corregir errores en `2/` solamente.
2. Añadir validador de manifiesto de entrenamiento con procedencia/licencia por registro y separación entre corpus, anotaciones y fixtures.
3. Conectar el motor a corpus adquiridos y preparados de forma autorizada; diseñar tareas de auto-supervisión para texto sin etiquetas y anotación validada para tareas semánticas/comprensivas.
4. Implementar división train/validation/test por documento y fuente, para evitar fuga entre particiones.
5. Añadir optimizador estable, batching, clipping de gradiente, checkpoints reanudables y control de memoria antes de escalar.
6. Diseñar evaluaciones independientes por tarea, idioma y tag regional; reportar métricas, tamaño muestral, intervalos y errores.
7. Escalar la arquitectura solo después de medir rendimiento, estabilidad y calidad del prototipo.
8. Ejecutar entrenamiento real en etapas reproducibles, conservando configuraciones, semillas, hashes, logs y checkpoints privados.

**Criterio de aceptación:** no declarar el motor listo para producción ni el entrenamiento integral completado hasta que la suite pase, los manifiestos sean válidos, existan corpus y anotaciones legítimos suficientes, y las evaluaciones retenidas demuestren resultados por tarea y por tag.
