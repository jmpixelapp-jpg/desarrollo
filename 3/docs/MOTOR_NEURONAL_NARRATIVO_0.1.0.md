# Motor neuronal narrativo propio — COMPRENSIÓN-30

**Versión inicial:** 0.1.0  
**Arquitectura:** `unicode-ngram-mlp-multitask-v1`  
**Implementación:** `src/narrative-neural-engine.ts`  
**Adaptador:** `src/narrative-neural-evidence-adapter.ts`  
**Entrenador privado:** `scripts/train-narrative-neural-engine.mjs`  
**Pruebas:** `tests/narrative-neural-engine.test.mjs`

## Alcance de esta primera implementación

El módulo implementa desde cero en TypeScript/JavaScript puro:

1. Codificación determinista Unicode mediante rasgos léxicos y n-gramas de caracteres.
2. Capa neuronal densa con activación tanh y retropropagación.
3. Cabezas softmax independientes para clasificación multitarea: personaje, acontecimiento, diálogo, referencia, temporalidad, causalidad y coherencia.
4. Entrenamiento reproducible con semilla, tasa de aprendizaje y épocas configurables.
5. Inferencia con alternativas, confianza y abstención por umbral.
6. Evaluación holdout separada del entrenamiento.
7. Validación de procedencia, licencia y derechos para cada ejemplo externo.
8. Exportación de pesos y metadatos agregados sin incorporar textos de entrenamiento.

No utiliza modelos, pesos, código, bibliotecas, APIs ni servicios neuronales de terceros.

## Uso mínimo

Los ejemplos deben incluir tarea, etiqueta, idioma, variante y procedencia completa, incluido `workId` estable para agrupar capítulos/fragmentos de una misma obra. Para datos externos se exige `origin: "external-corpus"`, `rightsVerified: true`, `rightsEvidenceUrl` HTTPS, licencia identificada y partición/finalidad coherentes. Los datos sintéticos se etiquetan `synthetic-test` y nunca se cuentan como corpus auténtico.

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

## Entrenamiento reproducible

El comando `npm run neural:train -- <train.jsonl> <test.jsonl> <checkpoint-privado.json> [epochs]` compila el paquete, entrena con ejemplos JSONL previamente admitidos, rechaza IDs y `workId` compartidos entre train/test, evalúa en un holdout por obra y guarda checkpoint/métricas agregadas con permisos privados. El checkpoint se crea fuera del directorio del paquete (rutas absolutas limitadas a `/tmp` o `/var/tmp`) y no incluye textos fuente. La entrada debe contener los campos definidos por `NarrativeNeuralExample`, incluida procedencia y finalidad. El proceso no descarga corpus ni elude las puertas de DATA-30.

El adaptador `classifyNarrativeEvidenceWithNeuralEngine` aplica las cabezas entrenadas a spans propuestos por analizadores existentes y verifica offsets exactos contra el snapshot. Las salidas permanecen en estado candidato/insuficiente; no confirma hablantes, identidades, eventos ni causas.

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
