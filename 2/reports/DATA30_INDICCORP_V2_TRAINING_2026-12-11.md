# DATA-30 — IndicCorpV2 5K: incorporación train-only

**Fecha:** 2026-12-11  
**Ámbito:** exclusivamente `2/`  
**Estado de este documento:** histórico, redactado antes de las primeras ejecuciones reales. Para resultados y estado vigente consultar [DATA30_INDICCORP_V2_TRAINING_2026-12-12.md](./DATA30_INDICCORP_V2_TRAINING_2026-12-12.md).

## Fuente y derechos

- Fuente upstream: https://huggingface.co/datasets/ai4bharat/IndicCorpV2
- Mirror de subset: https://github.com/rony0000013/indiccorpV2-5k
- Release inmutable: `cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb`
- Licencia declarada por AI4Bharat para el corpus: CC0; el README del mirror declara que el subset hereda CC-0.
- Cita: Doddapaneni et al. (2023), *Towards Leaving No Indic Language Behind*, ACL 2023: https://aclanthology.org/2023.acl-long.693/

El mirror contiene 5.000 líneas no vacías por idioma y una línea por muestra. El importador descarga solo cuatro ficheros fijados: bengalí (`bn`), hindi (`hi`), tamil (`ta`) y urdu (`ur`). Cada descarga debe coincidir con el commit, el árbol Git, el SHA-1 del objeto blob y el tamaño; después se calcula SHA-256 de los bytes completos y de cada texto.

## Integración sin contaminación

El material es **externo y train-only**. No se añade al inventario de escritos originales del proyecto, no crea evidencia para variantes regionales, no entra en calibración/test y no se publica texto bruto, IDs ni hashes por documento.

Cada línea se valida con UTF-8 estricto, longitud Unicode, proporción de escritura esperada, detección de datos de contacto y deduplicación. Se seleccionan de forma determinista hasta 1.024 documentos por idioma, y el gate exige al menos 128 únicos por idioma. Antes del entrenamiento se vuelve a comprobar procedencia, idioma exacto, hash de texto, partición y solapamiento con entrenamiento/calibración/test.

La CI no aceptará la fuente como «entrenada» por el mero hecho de descargarla: debe mostrar muestras efectivas de los cuatro idiomas en el LM autoregresivo de caracteres, el BPE-MLP y el Transformer BPE, además de documentos seleccionados para el tokenizador.

## Resultado pendiente al redactar este informe (estado histórico)

No se declara aumento de capacidad ni mejora de calidad por la mera admisión del subset. La evaluación se compara con DATA-77 retenido (30 idiomas/97 variantes), con pérdida, perplejidad, exactitud y bits por byte, manteniendo el test fuera de la selección de hiperparámetros. Solo un recibo externo posterior puede demostrar la cantidad realmente consumida y cualquier efecto en métricas.


## Ablación de contribución al modelo

En cada entrenamiento externo con IndicCorpV2 activo, se ejecuta también un control del LM autoregresivo que excluye únicamente los documentos IndicCorpV2. El control usa exactamente los hiperparámetros seleccionados por calibración para el modelo completo y se evalúa en el mismo test DATA-77 retenido. No se cambia la partición ni se seleccionan hiperparámetros con el test.

El recibo informa pérdida, bits por byte y exactitud del control frente al modelo con IndicCorpV2; desglosa bengalí, hindi, tamil y urdu y registra deltas por las 97 variantes. Una mejora positiva de entropía cruzada significa que la incorporación baja la pérdida. Si no se observan mejoras, se registrará el resultado y se revisarán calidad, longitud o balance de los datos en vez de declarar éxito por volumen.


## Ruta independiente de entrenamiento — 2026-12-12

Se corrigió la activación del importador: IndicCorpV2 ya no depende de que estén presentes Tatoeba o un paquete Wikisource. El módulo `2/scripts/indiccorp-v2-training-mode.mjs` habilita la fuente solo cuando se selecciona explícitamente con `DATA30_ENABLE_INDICCORP_V2_TRAINING=1`, o cuando se solicita el flujo histórico combinado. Una configuración parcial de Tatoeba sigue llegando al entrenador para que este rechace la pareja de archivos incompleta en vez de omitirla silenciosamente.

Se añadieron:
- `npm run train:indiccorp-v2`: ejecución aislada del entrenador principal con IndicCorpV2.
- `2/scripts/train-indiccorp-v2-neural-model.mjs`: wrapper que activa solo el subset CC0 fijado, desactiva MOT y elimina variables heredadas de Tatoeba/Wikisource.
- `2/tests/indiccorp-v2-training-mode.test.mjs`: pruebas de selección independiente, desactivación predeterminada y compatibilidad con el flujo combinado.

La ejecución exige recibos positivos de consumo en LM autoregresivo, BPE-MLP y BPE-Transformer para cada uno de los cuatro idiomas. También exige una ablación con los mismos hiperparámetros y el mismo test DATA-77, además de métricas por bengalí, hindi, tamil y urdu y deltas por las 97 variantes. Los checkpoints e informes detallados se escriben únicamente en un directorio temporal privado fuera del repositorio y se eliminan al finalizar; el wrapper emite solo un recibo agregado sin textos ni identificadores por documento.

## Activación automática en el entrenador principal — 2026-12-12

La política se ha cambiado para que la fuente CC0 fijada esté **activa por defecto** en las ejecuciones del entrenador principal, con independencia de Tatoeba, Wikisource o paquetes privados. La única exclusión es explícita: `DATA30_ENABLE_INDICCORP_V2_TRAINING=0`. El valor `1` la mantiene habilitada; cualquier valor distinto de `0` o `1` se rechaza. No se requieren claves, secretos ni una segunda fuente para activar IndicCorpV2.

Con IndicCorpV2 presente, el informe separa los dos candidatos de referencia `expanded-sample-budget-v0.3` y `expanded-external-feed-v0.5` en `candidateModels`, y el candidato balanceado por familias en `externalFeedCandidateModels`. Esto mantiene estable el contrato de los dos candidatos principales sin excluir el candidato que acredita el consumo de fuentes externas. La lista `heldOutCandidateResults` sigue conteniendo la comparación de todos los candidatos.

- Commit de activación predeterminada: `e4066a60b460fab9ab4a7a69097dda70fff68689`.
- Commit del entrenador y recibos separados: `71f472aa425725c2cd07661bbdc8b851a291ca97`.
- Commit del wrapper de entrenamiento independiente compatible con el nuevo esquema: `0a2ff7f218c2504d9a4920c01e24393f7378e3a5`.
- Smoke con activación por defecto: [#48972349907](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48972349907).
- Smoke con separación de candidatos: [#48972611532](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48972611532).
- Integración de Área 2 → Área 3: [#48972629834](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48972629834).

Los dos workflows de entrenamiento ejecutan realmente el entrenador principal; sus resultados, consumo por modelo/idioma, ablación y métricas reservadas deben leerse de sus recibos antes de declarar mejora. El primer run se inició antes de la separación del arreglo de candidatos; el segundo aplica el contrato de salida ya separado.


## Validación de integración de la ruta independiente

La ejecución [Area 2-3 narrative integration #48972147320](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48972147320), sobre el commit `b173c60c9cd4ca11d25f63227881bc5a1e0aef6c`, terminó `completed / success`:

- typecheck y build de Folder 2: aprobados;
- auditoría de unión de fuentes, calidad y solapamiento: aprobadas;
- suite de Folder 2: **1.493 pruebas aprobadas, 0 fallidas**;
- suite de Folder 3: **3.064 pruebas aprobadas, 0 fallidas**;
- integración real Folder 2 → Folder 3: **19 pruebas aprobadas, 0 fallidas**.

La nueva prueba de Folder 2 comprueba que `npm run train:indiccorp-v2` está registrado y que el wrapper pasa `node --check`. Esto valida la ruta de ejecución y su sintaxis, no la adquisición ni el entrenamiento externo.

**Alcance de esta nota:** el comando aislado `npm run train:indiccorp-v2` aún no se había ejecutado cuando se redactó este informe. Esto no significa que el entrenador principal no haya sido ejecutado: los smoke workflows posteriores sí entrenaron IndicCorpV2 y emitieron recibos reales. Los resultados, ablaciones y la corrección posterior del muestreo se documentan en [DATA30_INDICCORP_V2_TRAINING_2026-12-12.md](./DATA30_INDICCORP_V2_TRAINING_2026-12-12.md). No debe reutilizarse la afirmación histórica de «cero demostrado» como estado actual.
