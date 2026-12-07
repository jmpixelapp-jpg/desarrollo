# RUNTIME-30 — cobertura del vocabulario neuronal por idioma

**Estado:** evaluador implementado; medición incorporada al informe privado de entrenamiento. La cobertura numérica del nuevo evaluador queda pendiente de una nueva ejecución completa del entrenamiento con la versión actual del pipeline.

## Qué mide

El evaluador `evaluateRuntime30NeuralVocabularyCoverage` mide, sobre documentos de evaluación separados del entrenamiento:

- **Cobertura por ocurrencia:** proporción de puntos de código Unicode presentes en el vocabulario aprendido.
- **Cobertura de caracteres distintos:** proporción de caracteres diferentes representados, por idioma.
- **Desconocidos:** ocurrencias y caracteres distintos que el modelo representa mediante `<unk>`.
- **Desglose por etiqueta lingüística exacta** y agregados del conjunto evaluado.

Antes de contar, aplica la normalización Unicode NFC del proyecto. La métrica agregada de caracteres distintos cuenta pares idioma-caracter, de modo que un mismo carácter compartido por dos idiomas cuenta una vez en cada idioma. El informe no contiene texto fuente.

## Guardas de procedencia

- Cada documento debe pertenecer a un `sourceId` ya registrado en el checkpoint.
- La etiqueta lingüística debe existir exactamente en el checkpoint; no se usa fallback regional para ocultar una falta de cobertura.
- Se rechazan entradas vacías y documentos de fuentes no aprobadas.
- El evaluador solo informa cobertura ortográfica del vocabulario. No mide comprensión, morfología, sintaxis, semántica, pragmática ni calidad narrativa.

## Integración

El pipeline `scripts/train-approved-literature-runtime30.mjs` ejecuta esta medición sobre el mismo holdout disjunto utilizado para evaluar el predictor neuronal, antes de liberar los textos temporales. El informe privado pasa a `runtime30-authorized-literature-training-report/1.6.0` e incluye `neuralHoldoutVocabularyCoverage` tanto en el informe como en el resumen del proceso.

Los resultados por idioma y el checkpoint permanecen privados fuera del repositorio. Los logs públicos no deben publicar texto, vocabulario derivado ni pesos.

## Evidencia de entrenamiento real previa

La ejecución [47631607758](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47631607758) completó la adquisición y entrenamiento privado de las 30 fuentes autorizadas:

- 30/30 idiomas adquiridos y entrenados; 180.000 puntos de código muestreados.
- 360 segmentos de entrenamiento estadístico; 134.640 ejemplos neuronales de entrenamiento.
- 44.880 ejemplos neuronales de holdout, distribuidos en los 30 idiomas.
- NLL neuronal de holdout: 2,9098971826.
- Los tres motores se ejecutaron sin fallos de orquestación en 30/30 idiomas.
- Los nueve objetivos de preentrenamiento especializado recibieron señales en 30/30 idiomas.

La evaluación estadística interna de esa ejecución obtuvo top-1 y top-3 de 1,0 en las 30 obras. No debe interpretarse como validación general de identificación lingüística: se evaluó una obra por idioma y los repertorios de caracteres pueden separar fácilmente las escrituras. El holdout neuronal también procede de las mismas obras, no de autores/obras independientes.

## Límites y siguiente paso

La ejecución anterior precede al nuevo evaluador de cobertura; por eso no se atribuye un porcentaje de cobertura a esos pesos. La próxima ejecución privada debe registrar el desglose por idioma y servir para decidir si el vocabulario compartido de 128 puntos de código utilizado en esa corrida es suficiente o debe ampliarse/rediseñarse. No aumentar el vocabulario sin medir el coste de entrenamiento y la cobertura resultante.

El preentrenamiento especialista es autosupervisado y distribucional. Sus señales no son anotaciones gold ni recursos lingüísticos revisados. El runtime de producción debe seguir absteniéndose en capas sin paquetes exactos validados.


## Mejora propuesta — asignación adaptativa por diversidad de escritura (2026-12-07)

La medición del ciclo `47733994670` mostró que el reparto fijo de cupos por idioma no representa bien inventarios gráficos muy distintos. Se implementó en una rama aislada una asignación determinista con:
- cuota base para cada idioma;
- reparto de las plazas restantes ponderado por la raíz cuadrada del número de puntos de código distintos observados por idioma;
- límite por inventario observado y relleno global por frecuencia;
- conservación de `<unk>`, del máximo de vocabulario configurado y de la compatibilidad de los checkpoints existentes.

La ponderación sublineal evita que un idioma con un corpus enorme monopolice el vocabulario, a la vez que ofrece más plazas a escrituras de alta cardinalidad. Se añadió una prueba sintética multiescritura que exige más plazas para CJK que para alfabetos pequeños y conserva cobertura para todos los idiomas del fixture.

**Estado:** implementación y prueba añadidas en `work/runtime30-script-balanced-unicode-vocabulary-20261207`; pendiente CI y un nuevo entrenamiento privado para medir el efecto real. No se afirma todavía que la cobertura de chino, japonés o coreano haya mejorado en corpus real.
