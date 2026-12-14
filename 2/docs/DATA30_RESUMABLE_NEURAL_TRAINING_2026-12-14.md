# DATA-30 — checkpoints reanudables del entrenamiento autoregresivo

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Estado:** implementación incorporada en una rama de trabajo; pendiente de validación CI antes de integrar.

## Problema corregido

El entrenador autoregresivo de caracteres comparaba varios candidatos, pero cada ejecución reconstruía sus pesos desde la inicialización. Una interrupción podía obligar a repetir épocas ya terminadas y trabajo de candidatos anteriores. La ruta principal tampoco conservaba un estado de entrenamiento por época que permitiera comprobar si los pesos seguían correspondiendo al mismo corpus.

## Implementación

1. `scripts/neural-character-language-model.mjs` emite un checkpoint al completar cada época cuando recibe `onEpochCheckpoint`. El estado incluye parámetros del modelo, estado del generador pseudoaleatorio, historial de pérdidas, época siguiente y una huella SHA-256.
2. La huella incluye el contenido normalizado de cada documento de entrenamiento, identificador documental, idioma, variante, partición, fuente, versión, licencia, hash/procedencia, límite de muestras, vocabulario, merges BPE, tokenizador, candidato y configuración del modelo. El número de épocas puede ampliarse al reanudar; los demás parámetros no.
3. Al cargar un estado, el entrenador comprueba versión, candidato, huella, arquitectura, vocabulario, dimensiones de pesos, valores finitos, historial y estado aleatorio. Un cambio de datos o de hiperparámetros detiene la reanudación con error explícito; nunca se reutilizan pesos silenciosamente.
4. `scripts/neural-training-checkpoint-store.mjs` mantiene archivos JSON privados, limita el tamaño, rechaza symlinks y archivos corruptos, usa permisos `0700` para el directorio y `0600` para los archivos en POSIX y almacena un envoltorio con SHA-256 del payload; verifica el hash antes de devolverlo y reemplaza el estado mediante escritura temporal y renombrado atómico.
5. `scripts/train-neural-character-language-model.mjs` guarda y recupera un checkpoint independiente por candidato de selección y para la ablación sin IndicCorpV2. La ruta por defecto es `2/.private-neural-checkpoints/`, excluida de Git. Se puede indicar otra ubicación persistente mediante `DATA30_NEURAL_CHECKPOINT_DIR`.
6. `scripts/neural-subword-language-model.mjs` aplica el mismo contrato a BPE-MLP y BPE-Transformer: checkpoints separados, pesos de cada arquitectura, semilla aleatoria, validación del tokenizador y huella SHA-256 independiente. El entrenador de producción asigna los IDs `bpe-mlp-selected` y `bpe-transformer-selected`; el recibo agrega época recuperada/completada y huella de cada modelo.
7. `scripts/neural-subword-tokenizer-checkpoint.mjs` guarda y reutiliza el tokenizador BPE privado cuando coinciden exactamente los documentos, la procedencia, la configuración, el vocabulario y los merges. Verifica un SHA-256 independiente del artefacto y lo rechaza si cambia texto, ID documental, origen, licencia, hash de fuente o parámetros. El entrenador informa si construyó el tokenizador o reutilizó un checkpoint válido.
8. `scripts/train-massive-intent-neural-head.mjs` y `scripts/train-massive-slot-presence-neural-head.mjs` guardan y restauran sus dos cabezas supervisadas MASSIVE. Cada checkpoint conserva pesos actuales y mejores pesos seleccionados por validación, índices de entrenamiento ya barajados, historial de validación, pérdidas, contador de parada temprana y época siguiente. Su huella enlaza el SHA-256 del archivo preparado con el SHA-256 del archivo público MASSIVE y la configuración de cada tarea.
9. Los dos entrenadores MASSIVE reutilizan el buffer de características por fila y los buffers del pase hacia delante (`x`, `h`, `pre`, probabilidades y objeto de salida). El entrenador de intención reutiliza además `deltaH` y `deltaX`; la cabeza de slots ya reutilizaba sus tres buffers de gradiente. Esto evita millones de asignaciones dentro del bucle de entrenamiento sin cambiar la función de pérdida, el orden de muestras ni la partición. El recibo declara `trainingAllocationOptimization`; las rutas de evaluación siguen usando buffers aislados para evitar interferencia. El tiempo de pared debe medirse en un workflow controlado antes de atribuir una ganancia de velocidad.

Los checkpoints contienen pesos, vocabulario y metadatos de entrenamiento. No contienen textos del corpus, IDs de documentos, datos de trabajadores ni el conjunto de evaluación. La huella es un identificador de integridad, no sustituye los hashes y registros de procedencia de los datasets.

## Ejecución local en Windows PowerShell

Desde la raíz del repositorio (en Windows, `%LOCALAPPDATA%` debe pertenecer a la cuenta que ejecuta el entrenamiento y conservar sus ACL privadas):

```powershell
$env:DATA30_NEURAL_CHECKPOINT_DIR = "$env:LOCALAPPDATA\DATA-30\neural-checkpoints"
$env:COMPRENSION30_PRIVATE_ARTIFACT_DIR = "$env:LOCALAPPDATA\DATA-30\neural-run-artifacts"
node 2/scripts/train-neural-character-language-model.mjs
```

Al repetir el comando con los mismos datos y parámetros, el entrenador recupera las épocas ya completadas. Si cambia el corpus, el candidato, la arquitectura o la configuración, el fingerprint no coincide y la ejecución se detiene para evitar una reanudación incorrecta. Para iniciar desde cero, archivar o retirar los checkpoints privados correspondientes antes de volver a ejecutar.

En GitHub Actions, las rutas dentro de `RUNNER_TEMP` no sobreviven a la destrucción del runner. La carpeta privada local sí permite reanudar entre ejecuciones persistentes; para conservar checkpoints en un runner efímero se requeriría configurar explícitamente almacenamiento/cache en el workflow. Este cambio no modifica archivos fuera de `2/` ni añade secretos o servicios externos.

## Validación incorporada

- Prueba de equivalencia determinista del modelo de caracteres: entrenar una época, reanudar hasta dos y comparar todos los tensores y pérdidas con una ejecución continua de dos épocas.
- Pruebas equivalentes e independientes para BPE-MLP y BPE-Transformer, comparando todos los pesos y pérdidas de la ejecución reanudada con la ejecución continua.
- Pruebas del caché BPE para reutilización del mismo tokenizador, rechazo de cambios de texto/procedencia/configuración, artefacto manipulado y esquema malformado.
- Prueba de integración del caché BPE con el almacén privado: guarda el tokenizador, vuelve a leerlo desde el archivo atómico y comprueba que vocabulario, merges y tabla de decodificación son idénticos.
- Prueba de integración MASSIVE que interrumpe tras una época, reanuda ambas cabezas hasta dos épocas y compara pesos, pérdidas e historial contra una ejecución continua.
- Pruebas de rechazo de checkpoints cuando cambia el texto, el identificador de documento, la procedencia, el tokenizador, la arquitectura, el candidato o los hiperparámetros. MASSIVE también rechaza la reanudación si cambia el archivo JSONL preparado o el SHA-256 del archivo público.
- Pruebas del almacén: lectura/escritura y reemplazo, permisos privados, ausencia de estado, IDs de ruta inválidos, symlinks, JSON corrupto, alteración del payload/hash y límites de tamaño.
- El conjunto completo de pruebas de `2/tests/*.test.mjs` incorpora los nuevos casos mediante `scripts/run-project-tests.mjs`.

## Alcance y límites

Esta tanda incorpora recuperación por época al modelo autoregresivo de caracteres, sus candidatos, BPE-MLP, BPE-Transformer y las cabezas MASSIVE de intención y presencia de slots. No añade documentos ni descarga fuentes nuevas, y no cambia por sí sola las métricas de calidad. El checkpointing cubre las rutas de entrenamiento de DATA-30 que están conectadas a estos entrenadores; futuras arquitecturas o nuevos optimizadores deberán adoptar el mismo contrato antes de considerarse recuperables. Las ejecuciones de entrenamiento externo y sus autorizaciones/licencias siguen gobernadas por los controles específicos existentes; este cambio no los omite.

El informe experimental del 13 de diciembre continúa siendo la referencia disponible: 102.134 documentos en la preparación agregada; evaluación reservada en 30 idiomas y 97 variantes; 3,03141 bits/byte para el candidato seleccionado frente a 3,00848 de la referencia previa. Esa ejecución no acreditó mejora global, comprensión narrativa ni calidad humana. El primer reentrenamiento con checkpoints debe comparar los mismos datos, semilla, particiones y métricas sin tocar el test reservado.

## Criterio de aceptación de esta mejora

- El mismo corpus y configuración deben producir los mismos pesos y pérdidas, con o sin interrupción/reanudación.
- Un checkpoint de otro corpus o candidato debe rechazarse.
- La prueba integral del Área 2 debe compilar y ejecutar todas las pruebas.
- Las métricas de calidad siguen siendo independientes del hecho de que el entrenamiento sea reanudable; no se marca DATA-30 como terminado por añadir esta función.
