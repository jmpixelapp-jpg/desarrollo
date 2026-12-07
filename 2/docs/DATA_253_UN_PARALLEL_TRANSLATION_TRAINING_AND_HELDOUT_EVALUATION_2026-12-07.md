# DATA-253 — entrenamiento real de traducción con UN Parallel Corpus

Fecha: 2026-12-07
Rama: `experiment/data30-char-ngram-language-head-20261207`
Fuente: United Nations Parallel Corpus v1.0, subcorpus alineado de seis idiomas.

## Objetivo

Convertir el corpus paralelo oficial en ejemplos de traducción supervisada por alineación de origen, y entrenar/evaluar el objetivo `translation` del motor DATA-30 sin fingir etiquetas para las otras ocho tareas.

## Idiomas y procedencia

- Inglés `en`, francés `fr`, español `es`, ruso `ru`, chino `zh` y árabe `ar`.
- Cada fila conserva ID de alineación, idioma fuente/destino, URL oficial, base de derechos declarada, hash SHA-256 y referencia a los ficheros de idioma/IDs de origen.
- Se conserva atribución a Naciones Unidas y la referencia bibliográfica de Ziemski, Junczys-Dowmunt y Pouliquen (LREC 2016).
- Solo se usa el archivo oficial de entrenamiento de seis vías; el archivo oficial de test/dev no se incorpora al entrenamiento.

## Cambio de preparación

`2/scripts/import-un-parallel-translation.mjs` ahora:
- crea los 30 sentidos dirigidos entre seis idiomas (6 × 5);
- limita este primer experimento CPU a 120 filas alineadas seleccionadas de forma reproducible;
- asigna cada ID de oración alineada a train/dev/test (90/5/5) antes de derivar las 30 direcciones, evitando que traducciones de la misma fila se filtren entre particiones;
- produce tres JSONL separados y hashes por split;
- declara explícitamente que dev/test son una retención interna del archivo de entrenamiento, no el testset oficial de Naciones Unidas.

## Entrenamiento

El workflow `.github/workflows/data30-acquire-un-corpus.yml` ejecuta:
1. adquisición, hash y extracción segura del corpus oficial;
2. pruebas del importador;
3. preparación de los ejemplos paralelos;
4. entrenamiento de la tarea `translation` en modo subset, sin fingir que las otras ocho tareas fueron entrenadas;
5. evaluación teacher-forced en dev/test, sin actualizar pesos;
6. publicación del checkpoint experimental, métricas y manifiestos compactos.

Configuración de este piloto: una época, embedding 8, vocabulario máximo 256 y 48 tokens objetivo. Es una prueba de integración de aprendizaje real de traducción y evaluación retenida, no un modelo de traducción competente ni una medida suficiente de calidad de generación libre.

## Pruebas nuevas

`2/tests/import-un-parallel-translation.test.mjs` comprueba:
- los seis idiomas admitidos;
- asignación determinista de ID a un solo split;
- las 30 direcciones sin pares idioma-igual;
- procedencia y tipo de supervisión source-annotated;
- rechazo de splits inválidos.

## Estado de ejecución

Workflow disparado por el commit `c9a4cf214acb08263f92e91fba5129ce06ec5c38`, run [47794917015](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47794917015).
Al registrar este documento, la adquisición oficial y extracción seguían en curso; las pruebas, importación, entrenamiento y evaluación estaban pendientes. No se atribuye todavía número de filas adquiridas, checkpoint entrenado ni métricas. El resultado se añadirá tras finalizar el job y revisar su artefacto.

## Límites y siguientes pasos

- Este corpus aporta supervisión fuente-anotada solo para traducción entre seis idiomas base.
- No cubre variantes regionales ni demuestra cobertura 30/97.
- No supervisa semántica, razonamiento o comprensión general.
- El split dev/test de este piloto es interno por ID de alineación; después se debe añadir evaluación separada sobre el paquete oficial test/dev, con protocolo explícito y sin mezclarlo con entrenamiento.
- Tras medir este piloto, aumentar gradualmente el tamaño de muestra y capacidad solo si tiempo, memoria y calidad retenida lo justifican.
- Mantener en paralelo los flujos Tatoeba, literatura CC0, ELTeC/MOT/tamil, el motor de nueve objetivos y la validación de integración.

## Resultado medido — run #47794917015

<badge>CI SUCCESS</badge>

La adquisición oficial y la ejecución completa del primer piloto finalizaron correctamente.

- Filas alineadas examinadas: 11.365.709.
- Muestra determinista: 120 filas alineadas.
- Partición por ID alineado: 107 train, 5 dev, 8 test.
- Ejemplos de traducción: 3.210 train, 150 dev, 240 test (30 direcciones entre seis idiomas).
- Entrenamiento: una época, 3.210 actualizaciones, embedding 8, vocabulario 256.
- Loss media de entrenamiento: 2,620476.
- Dev: token accuracy 52,973 %, loss 3,017216, exact match 0 %.
- Test: token accuracy 57,322 %, loss 2,767754, exact match 0 %.
- Sin etiquetas no observadas en los splits.

El resultado acredita adquisición real, preparación con pares paralelos source-annotated y actualización real de pesos para la tarea `translation`. **No acredita traducción correcta de frases completas**: exact match es 0 %, la evaluación es teacher-forced y el piloto es pequeño. Tampoco acredita comprensión semántica o razonamiento.

El artefacto de la ejecución contiene manifiesto, hashes, splits, resultado de entrenamiento y checkpoint. El corpus original y los textos permanecen en el workspace privado del runner y no se publicaron como artefacto.

## Evaluación por dirección

Se añade `perLanguageDirection` para informar loss, token accuracy y exact match por cada dirección fuente→destino en los splits retenidos. El objetivo es detectar asimetrías y no depender solo del promedio de la tarea. Está documentado en DATA-257; CI pendiente.
