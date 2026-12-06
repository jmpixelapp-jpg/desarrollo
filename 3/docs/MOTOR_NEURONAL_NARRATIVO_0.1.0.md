# Motor neuronal narrativo propio — COMPRENSIÓN-30

**Versión inicial:** 0.1.0  
**Arquitectura:** `unicode-ngram-mlp-multitask-v1`  
**Implementación:** `src/narrative-neural-engine.ts`  
**Pruebas:** `tests/narrative-neural-engine.test.mjs`

## Alcance de esta primera implementación

El módulo implementa desde cero en TypeScript/JavaScript puro:

1. Codificación determinista Unicode mediante rasgos léxicos y n-gramas de caracteres.
2. Capa neuronal densa con activación tanh y retropropagación.
3. Cabezas softmax independientes para clasificación multitarea: personaje, memoria, acontecimiento, diálogo, referencia, temporalidad, causalidad y coherencia (ocho tareas).
4. Entrenamiento reproducible con semilla, tasa de aprendizaje y épocas configurables.
5. Inferencia con alternativas, confianza y abstención por umbral.
6. Evaluación holdout separada del entrenamiento, con métricas por tarea y variante.
7. Validación contra los 30 idiomas y 97 tags regionales objetivo.
8. Codificación explícita de idioma/variante y registro agregado de procedencia por fuente/release.
7. Validación de procedencia, licencia y derechos para cada ejemplo externo.
9. Exportación y recarga validada de pesos y metadatos agregados sin incorporar textos de entrenamiento.

No utiliza modelos, pesos, código, bibliotecas, APIs ni servicios neuronales de terceros.

## Uso mínimo

Los ejemplos deben incluir tarea, etiqueta, idioma, variante y procedencia completa, incluido `workId` estable para agrupar capítulos/fragmentos de una misma obra. Para datos externos se exige `origin: "external-corpus"`, `rightsVerified: true`, licencia identificada y partición/finalidad coherentes. Los datos sintéticos se etiquetan `synthetic-test` y nunca se cuentan como corpus auténtico.

```ts
const engine = NarrativeNeuralEngine.train(trainingExamples, {
  inputSize: 384,
  hiddenSize: 64,
  epochs: 24,
  learningRate: 0.035,
  seed: 3012026
});
const prediction = engine.predict("dialogue", evidenceText, 0.55);
const holdout = engine.evaluate(testExamples);
const artifact = engine.exportArtifact();
```

## Estado honesto

- **Código original implementado:** sí, primera arquitectura clasificadora entrenable.
- **Entrenamiento de demostración con fixtures sintéticos:** las pruebas automatizadas lo ejercitan; no equivale a entrenamiento con corpus externo.
- **Entrenamiento externo de COMPRENSIÓN-30:** no acreditado por este commit.
- **Checkpoint de producción:** no generado ni validado.
- **Generalización multilingüe:** no demostrada.
- **Comprensión integral de historias:** no alcanzada por este módulo aislado.

La exactitud de entrenamiento incluida en el reporte es diagnóstica, no una estimación de generalización. La aceptación requiere particiones holdout sin fuga, resultados por idioma/variante/tarea, evaluación adversarial, pruebas de memorización y revisión de artefactos.

## Límites técnicos pendientes

La codificación actual es una bolsa normalizada de n-gramas y no conserva una representación composicional del orden de acontecimientos a escala de obra. Las cabezas clasifican unidades de evidencia previamente segmentadas/anotadas; no extraen todavía menciones, eventos ni cadenas referenciales de texto libre. No existe aún memoria narrativa persistente dentro de los pesos ni un mecanismo neuronal de razonamiento causal. Estas funciones deben conectarse progresivamente con los analizadores y contratos narrativos ya presentes en Área 3, sin reemplazarlos ni convertir candidatos en hechos.

## Datos y corpus

COMPRENSIÓN-30 puede utilizar corpus externos admitidos conforme a `docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`. Cada fuente/release debe tener derechos, licencia, finalidad, privacidad, idioma/variante, procedencia y checksum verificados. La adquisición primaria y preparación de paquetes corresponde a DATA-30; este módulo consume ejemplos admitidos mediante contratos explícitos. Los 29 archivos históricos en cuarentena no se utilizan. Los corpus brutos y los extractos protegidos no se versionan en este repositorio.

## Siguiente incremento

Añadir un codificador secuencial neuronal con contexto de oración/documento, extracción de spans y cabezas estructuradas; integrar las representaciones con personajes, memoria, atribución de hablantes, cronología y causalidad; después ejecutar entrenamiento y evaluación real con paquetes externos licenciados y splits por obra/fuente. La cobertura de los 30 idiomas y 97 variantes se informa solo tras medir datos y resultados efectivos para cada combinación.


## Entrenamiento privado e integración en la tubería

El comando `npm run neural:train` consume un JSONL privado en `3/.private-training-corpus/comprehension30/training.jsonl` (o rutas explícitas dentro de ese directorio). Cada línea es un ejemplo `NarrativeNeuralExample` con `provenance.split` igual a `train` o `test`. Las particiones deben estar separadas por `workId` (además de conservar `sourceDocumentId` y `documentId`); los ejemplos externos requieren URL HTTPS, URL de evidencia de derechos, checksum SHA-256, licencia, derechos verificados, permisos diferenciados de entrenamiento/evaluación y revisión de privacidad. El CLI rechaza fixtures sintéticos.

Para exigir las ocho tareas en las 97 variantes: `npm run neural:train -- --require-all-97`. El checkpoint se escribe en el mismo espacio privado y nunca se versiona. El artefacto contiene pesos y metadatos agregados, no textos.

La tubería `analyzeMultilingualComprehensionCandidates` acepta `neuralModel` y `neuralTasks` opcionales. El modelo puntúa hasta 100 unidades ortográficas del snapshot; cada salida permanece como hipótesis no confirmada, sin promoverla a hecho, gold ni resultado de producción.


### Primer entrenamiento externo acotado

`npm run neural:train:litbank` ejecuta una primera tanda real con anotaciones del release fijado de LitBank (CC BY 4.0, obra subyacente revisada como dominio público en Brasil y EE. UU.). Produce un checkpoint privado en `3/.private-training-corpus/comprehension30/`. Esta muestra entrena cuatro cabezas de clasificación derivadas de anotaciones (personas, eventos, menciones de referencia y diálogo atribuido); no entrena memoria, cronología, causalidad ni coherencia global. Es un solo capítulo inglés, sin holdout independiente: sus métricas de entrenamiento son diagnósticas, no una evaluación de generalización.

StorySparkQA se admite por una compuerta separada y valida 19 pares QA/9 secciones del release MIT fijado. Su carga acredita integridad y disponibilidad del benchmark, no exactitud del modelo. Ninguna de estas dos muestras acredita cobertura de 30 idiomas o 97 variantes.
