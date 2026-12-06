# Motor neuronal narrativo propio — COMPRENSIÓN-30

**Versión inicial:** 0.1.0; actualización contextual **0.2.0**  
**Arquitectura:** `unicode-ordered-ngram-mlp-multitask-v2`  
**Implementación:** `src/narrative-neural-engine.ts`  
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

## Estado de ejecución verificado — 2026-12-06

- **Código original implementado:** sí; prototipo MLP multitarea con ocho cabezas.
- **Entrenamiento ejecutado:** sí; GitHub Actions run `47646956813`, conclusión `success`.
- **Datos:** 1.940 escritos originales de proyecto DATA-77; 5.152 ejemplos de entrenamiento y 10.368 de evaluación.
- **Capacidades entrenadas en la misma ejecución:** character, memory, event, dialogue, reference, temporal, causal y coherence.
- **Pérdida final de entrenamiento:** 0.28018.
- **Concordancia global en holdout con weak labels:** 92.197%.
- **Checkpoint y reporte agregado:** artefacto de GitHub Actions (no versionado en el repositorio) `15986875908`, retención hasta 2027-01-05.
- **Elegibilidad de producción:** no; el reporte establece `productionEligible: false`.
- **Anotación gold humana:** no; las etiquetas son reglas léxicas/estructurales y el corpus no es de autoría humana.
- **Generalización multilingüe y comprensión integral:** no demostradas.

La exactitud de entrenamiento incluida en el reporte es diagnóstica, no una estimación de generalización. La aceptación requiere particiones holdout sin fuga, resultados por idioma/variante/tarea, evaluación adversarial, pruebas de memorización y revisión de artefactos.

## Actualización técnica 0.2.0 — 2026-12-06

- Se añadieron bigramas/trigramas de palabras y ocho bandas de posición relativa para que permutar palabras cambie la representación.
- El checkpoint conserva hashes de IDs de obra de entrenamiento (no los IDs ni textos) y el evaluador rechaza una obra que reaparezca en holdout.
- Los checkpoints 0.1.0 requieren reentrenamiento y no se cargan silenciosamente.
- Se añadieron regresiones para fuga por obra.
- Esta versión sigue siendo un MLP con rasgos ordenados; no es una red recurrente/transformer ni demuestra memoria narrativa de largo alcance.

## Límites técnicos pendientes

La codificación actual es una bolsa normalizada de n-gramas y no conserva una representación composicional del orden de acontecimientos a escala de obra. Las cabezas clasifican unidades de evidencia previamente segmentadas/anotadas; no extraen todavía menciones, eventos ni cadenas referenciales de texto libre. La cabeza `memory` se entrenó con señales léxicas de memoria y no equivale a memoria persistente aprendida; el componente `narrative-memory-store.ts` conserva hechos anotados con procedencia, pero no los extrae automáticamente. Estas funciones deben conectarse progresivamente con los analizadores y contratos narrativos ya presentes en Área 3, sin reemplazarlos ni convertir candidatos en hechos.

## Datos y corpus

COMPRENSIÓN-30 puede utilizar corpus externos admitidos conforme a `docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md`. Cada fuente/release debe tener derechos, licencia, finalidad, privacidad, idioma/variante, procedencia y checksum verificados. La adquisición primaria y preparación de paquetes corresponde a DATA-30; este módulo consume ejemplos admitidos mediante contratos explícitos. Los 29 archivos históricos en cuarentena no se utilizan. Los corpus brutos y los extractos protegidos no se versionan en este repositorio.

## Siguiente incremento

Añadir un codificador secuencial neuronal con contexto de oración/documento, extracción de spans y cabezas estructuradas; integrar la extracción con memoria narrativa, atribución de hablantes, cronología y causalidad; validar con anotaciones gold humanas independientes y corpus narrativo autorizado, con particiones por obra/fuente. La cobertura de los 30 idiomas y 97 variantes se informa solo tras medir datos y resultados efectivos para cada combinación.


## Registro de cambio — 2026-12-06

La versión 0.2.0 añade contexto local sensible al orden y un control de contaminación por obra en evaluación. La validación de esta revisión debe confirmarse en GitHub Actions; no se declara entrenamiento real nuevo ni mejora de métricas hasta ejecutar el workflow con un lote admitido y revisar el reporte.

## Entrenamiento verificable del checkpoint 0.2.0 — 2026-12-06

- GitHub Actions: [run 47651741310](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47651741310), conclusión `success`.
- Checkpoint y reporte agregados privados: artefacto `15987829030` (`comprension30-neural-multitask`); no se versionaron pesos ni textos fuente.
- Fuente: DATA-77, 1.940 escritos originales asistidos por IA del proyecto; no son escritos humanos ni corpus externo.
- Ejemplos: 5.152 entrenamiento y 10.368 evaluación, con ocho tareas presentes en ambas particiones. La evaluación cubrió 30 idiomas y 97 etiquetas de variante en el reporte.
- Pérdida final: 0,283792; exactitud de entrenamiento frente a etiquetas débiles: 86,0443%; concordancia de evaluación frente a etiquetas débiles: 92,1296%.
- Por tarea, la concordancia de evaluación fue: character 92,28%; memory 97,45%; event 95,68%; dialogue 86,65%; reference 85,19%; temporal 87,58%; causal 98,07%; coherence 94,14%.
- La evaluación en inglés fue 64,50% y en `en-US` 59,03%; no se ocultan brechas por idioma/variante.
- `goldEvaluation=false` y `productionEligible=false`: estas cifras miden concordancia con reglas léxicas/estructurales de weak supervision, no comprensión humana, generalización narrativa ni aceptación lingüística.
- No se entrenó con corpus externo en esta ejecución. El registro de Área 2 incluye fuentes candidatas/auxiliares, pero no hay un paquete narrativo externo de Área 3 admitido y adquirido en esta ejecución. El lote histórico de 29 archivos de `3/corpus/human/` sigue en cuarentena.

## Motor secuencial recurrente propio — versión 0.1.0

- Implementación: `src/narrative-neural-sequence-engine.ts`; arquitectura `unicode-token-elman-rnn-bptt-multitask-v1`.
- Algoritmo: RNN Elman entrenable con BPTT, embeddings de tokens Unicode con hashing determinista, ocho cabezas de clasificación compartidas, checkpoint rehidratable y evaluación por tarea/idioma/variante.
- Integración: `src/narrative-neural-sequence-evidence-adapter.ts` clasifica spans exactos que ya proponen los analizadores; no crea spans ni confirma hechos.
- Entrenamiento final con muestreo uniforme: [run 47652658755](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47652658755), `success`; artefacto privado `15988724139`.
- Datos: DATA-77, 1.940 escritos originales asistidos por IA; 5.152 ejemplos train, 10.368 holdout, 644 hashes de obra train; ocho tareas; 30 idiomas y 97 tags observados.
- Métricas débiles finales: pérdida 0,319388; exactitud train 85,7531%; concordancia holdout 89,8148%. La muestra cubre principio, medio y final del documento. Por tarea: character 92,67%; memory 97,45%; event 95,68%; dialogue 84,95%; reference 67,90%; temporal 87,58%; causal 98,07%; coherence 94,21%.
- Inglés 62,67%; `en-US` 56,94%. El holdout completo tiene 30 idiomas y 97 tags, pero esto solo describe presencia de ejemplos y concordancia con etiquetas débiles.
- Corrección: la métrica inicial de truncamiento estaba mal calculada. El checkpoint reproducible final usa muestreo uniforme ordenado; solo 80/5.152 ejemplos train necesitaron muestreo y la cobertura media de tokens fue 99,6687%. La memoria recurrente se limita a 96 tokens.
- Comparación: el MLP ordenado v0.2.0 obtuvo 92,13% de concordancia con las mismas etiquetas; el RNN v0.1.0 obtiene 89,81%. La RNN añade estado secuencial, pero no mejora todavía la métrica global y no se promueve como sustituto aceptado.
- Validación final: [Área 3 CI 47652786960](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47652786960), 2.899/2.899 pruebas aprobadas.
- Datos externos: el contrato `docs/PAQUETE_EXTERNO_NARRATIVO_AREA2.md` y el validador `src/narrative-neural-external-package.ts` ya permiten consumir un JSONL privado con derechos del texto y de las anotaciones revisados por separado. En esta ejecución `externalExamples=0`; no se usó corpus externo.
- `goldEvaluation=false` y `productionEligible=false`. No se ha demostrado comprensión narrativa humana, memoria intercapítulo ni cobertura lingüística cualitativa.


## Muestreo uniforme reproducible — 2026-12-06

- Script: `scripts/train-narrative-neural-multitask.mjs`; muestreo `uniform-stride-v1` distribuido sobre el documento completo.
- Run `47652658755`: pérdida 0,319388; train 85,7531%; holdout 89,8148% frente a weak labels; 80/5.152 ejemplos train muestreados; cobertura media 99,6687%.
- La RNN sigue por debajo del MLP ordenado (89,81% frente a 92,13%); no se declara superioridad. Referencias 67,90%, inglés 62,67%, `en-US` 56,94%.
- CI `47652786960`: 2.899/2.899 pruebas aprobadas.
- El validador externo exige manifiesto por obra con fuente, release, SHA-256, licencias separadas, permisos, privacidad, retención, acceso, atribución y revisión de variante. La ejecución actual sigue en `externalExamples=0`.
