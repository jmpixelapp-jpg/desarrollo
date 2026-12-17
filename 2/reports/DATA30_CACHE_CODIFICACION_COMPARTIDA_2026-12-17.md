# DATA-30 — reutilización de codificación BPE en entrenamiento y evaluación (2026-12-17)

## Alcance

Cambio aplicado exclusivamente dentro de `2/`. No modifica los textos, manifiestos, licencias, particiones, semilla, configuración del optimizador ni los modelos guardados fuera del repositorio.

## Problema detectado

El runner nativo `train-data30-native-wikisource-subword.mjs` utilizaba los mismos documentos en:
- entrenamiento MLP;
- entrenamiento Transformer;
- evaluación held-out global de ambos modelos;
- evaluación agrupada por 30 idiomas y 97 variantes de ambos modelos.

Aunque los módulos BPE ya permitían recibir `encodedDocuments`, el runner no proporcionaba el caché compartido. Por ello repetía la tokenización de los mismos documentos en cada llamada.

## Implementación

1. El runner importa `encodeNeuralSubwordDocuments` y codifica una sola vez la partición `train` combinada y una sola vez el test propio.
2. MLP y Transformer reciben exactamente el mismo `encodedTrain`.
3. Las dos evaluaciones globales y las cuatro evaluaciones agrupadas (idioma y variante para MLP y Transformer) reciben el mismo `encodedOwnedTest`.
4. Cada registro codificado incluye una huella SHA-256 de la versión de formato, vocabulario, merges y mapa de decodificación; `resolveEncodedDocuments` rechaza un caché de otro vocabulario incluso cuando comparte la misma versión de formato. Además, antes de reutilizarlo compara para cada documento texto, idioma, variante, partición, ID de documento, ID de registro de origen (`sourceRecordId`), fuente, versión, licencia, SHA-256, procedencia y límite de muestras; rechaza IDs fuera del vocabulario y longitudes de token que no concilien con los bytes UTF-8 del texto.
5. `encodeDocuments` crea un codificador BPE reutilizable por partición. El mapa vocabulario→ID y el `TextEncoder` UTF-8 de longitudes de tokens se construyen una vez por pasada, no una vez por documento. La ruta de byte fallback del tokenizador también reutiliza un `TextEncoder` de módulo, en vez de crear uno por cada carácter fuera del vocabulario. El codificador aplica las reglas con una cola de prioridad por rango y posición: cada merge actualiza solo los dos pares adyacentes afectados, en lugar de volver a recorrer toda la secuencia por cada regla. Una prueba de equivalencia compara el resultado exacto contra el algoritmo secuencial anterior con más de 100 merges y textos multiescritura.
6. Se conservó la API pública `encodeMultilingualSubwordText`; ahora delega en el nuevo codificador reutilizable, y las pruebas comparan ambas salidas en escrituras distintas y fallback UTF-8.
7. Se amplían las pruebas para comprobar que el runner utiliza una sola codificación por partición y que los modelos no aceptan cachés de otro tokenizador.

## Recibos explícitos de adquisición multifuente

El informe de entrenamiento incluye ahora recibos independientes para IndicCorpV2, Tatoeba CC0 y Wikisource. Cada fuente termina en uno de dos estados verificables: `admitted-for-training` con documentos y metadatos de preparación, o `skipped-after-warning` con cero documentos y una advertencia no vacía. La ausencia de un snapshot Tatoeba del día UTC y la ausencia de un feed Wikisource preparado ya no quedan representadas únicamente por la omisión de una propiedad en el informe.

El entrypoint `npm run train:wikisource-native` ya no depende de que Tatoeba haya sido descargado antes: si no hay un feed preparado para la fecha UTC actual, llama al importador oficial `sentences_CC0.csv`, fija esa fecha como versión de recuperación, guarda el texto únicamente en un directorio privado fuera del repositorio con permisos `700` y vuelve a descubrir el feed antes de entrenar. El importador conserva los límites de 512 MiB/1.000.000 registros, valida HTTPS/host y UTF-8, y usa la política Tatoeba CC0-only; nunca sustituye el archivo por el export general CC-BY.

Si falla la descarga, el runner registra el aviso `skipped-after-warning` y puede continuar con Wikisource/IndicCorpV2; si ninguna fuente externa autorizada llega a proporcionar documentos, el optimizador falla sin inventar entrenamiento. La adquisición automática queda cubierta por pruebas de contrato y sintaxis; no equivale a que se haya ejecutado una descarga fresca en esta sesión.

La contabilidad de adquisición se mantiene separada del consumo del optimizador: los campos `samplesBySource`, `samplesByLocaleAndSource` y `samplesBySourceFamily` siguen siendo la evidencia de qué fuente aportó ejemplos al entrenamiento, no solo qué fuente se preparó. Cuando el recibo declara `admittedDocuments` y `preparedDocuments`, ahora se verifica que el total admitido coincida con el feed entregado y que no supere el total preparado. El recibo público separa ambos valores en `preparedDocuments` y `admittedDocuments`; para IndicCorpV2 también verifica que `trainingDocumentsPreparedByLanguage` sume exactamente `trainingDocumentsPrepared` y que ese total concilie con el feed.

## Equilibrio del corpus de entrenamiento del tokenizador

El ajuste del vocabulario BPE utiliza ahora `selectBalancedTokenizerDocuments` con un máximo de 48 documentos por idioma base. La selección es determinista y hace round-robin por idioma base, tag regional exacto y familia de procedencia, para que los shards del corpus propio no desplacen a una fuente externa licenciada y para que los idiomas con más documentos no monopolicen el vocabulario.

La puerta anterior exige que el corpus completo de entrenamiento ya contenga todos los 30 idiomas y los 97 tags. Después de seleccionar, el runner vuelve a exigir cobertura exacta 30/97 y verifica que el vocabulario observó los 30 idiomas y los 97 tags. El límite se aplica exclusivamente al ajuste del tokenizador: MLP y Transformer continúan recibiendo el feed completo de entrenamiento.

Se añadió una prueba sintética determinista con 30 idiomas y 97 variantes que exige 48 documentos por idioma, presencia de todas las variantes y contribución de las familias original del proyecto y externa licenciada en cada variante. El recibo del runner expone los conteos efectivos por idioma, tag regional, familia de procedencia y cada par tag regional/familia, además del detalle por locale. También se añadió una comprobación del cableado del runner para asegurar que el subset solo se usa para entrenar el tokenizador, nunca para sustituir las filas del optimizador.

## Impacto operativo

Antes del cambio, el recorrido del runner podía codificar el conjunto de entrenamiento dos veces (una por optimizador) y el holdout seis veces (evaluación global, grupos por idioma y grupos por variante, repetidos para dos modelos). El recorrido ahora realiza una codificación por partición y comparte sus IDs: ocho recorridos de codificación pasan a dos, sin contar diferencias en tamaño entre train y test. Dentro de cada texto, la aplicación de merges deja de hacer un escaneo completo por cada regla: la cola de prioridad inserta inicialmente los pares adyacentes y vuelve a insertar solo las dos vecindades modificadas tras cada merge. Esto reduce estructuralmente el trabajo repetido del algoritmo de aplicación BPE; no se atribuye un porcentaje de aceleración sin benchmark cronometrado.

Esta es una reducción estructural de trabajo repetido de tokenización y asignaciones de codificadores UTF-8, no una medición de aceleración en tiempo de pared. No se publica un porcentaje de mejora de velocidad porque no se ha ejecutado un benchmark controlado en un runner con el corpus público completo.

## Integridad y equivalencia

- El caché contiene IDs BPE y longitudes UTF-8 derivados del texto original; no cambia el texto fuente ni la procedencia.
- MLP y Transformer conservan sus configuraciones, semillas, muestreo, objetivos y política de checkpoints.
- Las pruebas de equivalencia comparan entrenamiento con y sin caché y exigen igualdad de métricas y parámetros; también comparan la nueva cola BPE con el algoritmo secuencial de referencia token por token.
- Las regresiones verifican que el caché no se pueda aplicar silenciosamente a otro tokenizador, otro ID de documento/registro de origen, otra procedencia/licencia/versión, IDs inválidos o longitudes UTF-8 incoherentes.
- Las evaluaciones siguen utilizando exclusivamente la partición propia `test`; ninguna fuente externa entra en held-out.

## Archivos modificados

- `2/scripts/train-data30-native-wikisource-subword.mjs`
- `2/scripts/neural-subword-language-model.mjs`
- `2/scripts/multilingual-subword-tokenizer.mjs`
- `2/tests/neural-subword-language-model.test.mjs`
- `2/tests/multilingual-subword-tokenizer.test.mjs`
- `2/tests/train-data30-native-wikisource-subword.test.mjs`

## Estado de validación

La ejecución de integración se debe considerar aprobada solo cuando el commit que contiene este cambio termine correctamente en ambos workflows de integración y las suites incluyan las pruebas nuevas. Este informe no acredita por sí mismo un entrenamiento BPE con nuevas descargas públicas ni una mejora de bits por byte.



## Comparación pareada de candidatos BPE

El comparador `npm run compare:data30-neural-runs -- BASELINE CANDIDATE` mantiene la comparación histórica de Transformer y, para informes del runner nativo BPE, añade la comparación MLP. Cada modelo tiene métricas globales, por 30 idiomas y por 97 variantes, con rechazo si el fingerprint de held-out no coincide o si MLP falta en uno de los dos informes. Los campos superiores históricos continúan representando Transformer; el desglose de ambos modelos queda en `byModel`.

Esta extensión de evaluación no constituye por sí misma un entrenamiento ni una mejora de resultados. La comparación requiere dos reportes reales del runner nativo con el mismo fingerprint de prueba.



## Informe pareado BPE de la ejecución real

El workflow existente de Tatoeba CC0/Wikisource ejecuta `train-neural-character-language-model.mjs`, que entrena BPE-MLP y BPE-Transformer con el mismo feed. El informe privado incluye ahora `data30NativeSubwordPairedRun`: huella SHA-256 del test propio, métricas 30/97 de ambos modelos, recibos de muestras por fuente/idioma y procedencia de fuentes externas consumidas por ambos optimizadores. Los documentos que no llegaron a ninguno de los dos optimizadores se contabilizan aparte y no se declaran como aprendizaje. El comparador acepta el informe completo o el subinforme pareado. Los metadatos de MOT/IndicCorp se normalizan desde sus campos datasetVersion/license y Tatoeba desde su recibo CC0 agregado, sin cambiar los registros de corpus. Si un source agrupa obras con licencias distintas (Wikisource), el informe conserva el conjunto ordenado de licencias. No se considera mejora hasta que haya dos ejecuciones reales con el mismo fingerprint.

## Limitaciones que permanecen

- Sigue pendiente un recibo reciente de entrenamiento BPE con Tatoeba CC0, Wikisource e IndicCorpV2 cuando estén disponibles.
- La comparación causal requiere mismo fingerprint held-out, configuración comparable y desglose por idioma/variante.
- No se demuestra comprensión semántica, fluidez nativa ni calidad humana con esta optimización.
- DATA-30 permanece abierto.
