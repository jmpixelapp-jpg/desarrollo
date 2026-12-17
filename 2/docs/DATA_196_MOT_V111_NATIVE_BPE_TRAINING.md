# DATA-196 — consumo de MOT v1.11 en los optimizadores BPE nativos

**Fecha:** 17 de diciembre de 2026  
**Área:** 2 — DATA-30 / integración de corpus externo train-only  
**Fuente:** Multilingual Open Text (MOT) v1.11, colección CC BY 4.0 con nueve assets y SHA-256 fijados.

## Objetivo

Añadir una fuente multilingüe adicional para reforzar nueve idiomas con menos datos en el BPE MLP y BPE Transformer nativos de DATA-30, sin contaminar la evaluación independiente ni presentar la presencia de etiquetas como aprendizaje demostrado.

## Admisión y derechos

El entrypoint `npm --prefix 2 run train:wikisource-native:mot` activa la adquisición opt-in y, cuando no hay overrides del operador, resuelve 48.000 muestras, 3 épocas, 64 muestras por documento y límites de 1.600 por locale/idioma. Los valores `DATA30_NATIVE_*` definidos en el entorno prevalecen; la huella y los checkpoints reflejan el perfil final. La adquisición y el entrenador seleccionan hasta 512 artículos únicos por cada idioma MOT de forma determinista, con override `DATA30_MOT_MAX_DOCUMENTS_PER_LANGUAGE` entre 32 y 2.048; nunca se duplican textos para rellenar esa cantidad. La admisión vuelve a comprobar:

- Release v1.11, licencia CC BY 4.0 y atribución exacta recibida en el informe de adquisición.
- Nueve assets declarados, tamaño y SHA-256 fijados, idioma y tag base esperados.
- Tipo de registro y metadatos de artículo, URL HTTPS sin credenciales, título/autores/fecha, ID de registro.
- Texto NFC, longitud mínima y SHA-256 por texto.
- Partición `train` únicamente. MOT no añade datos a calibration/test, inventario de escritos originales ni variantes regionales.

Los nueve idiomas base admitidos son bengalí, griego, persa, coreano, portugués, tailandés, urdu, vietnamita y chino. MOT aporta tags base solamente; no se infiere ninguna variante regional.

## Deduplicación y separación de evaluación

Antes de formar el feed, los hashes de texto NFC se comparan con el corpus original train, suplementos propios y fuentes externas Tatoeba, Wikisource e IndicCorpV2. Los duplicados de train se excluyen. Cualquier coincidencia con el split held-out propio se excluye y se cuenta por separado.

La ejecución requiere al menos 32 documentos únicos admitidos por cada uno de los nueve idiomas después de aplicar todos los filtros. Un ID de documento duplicado o un registro que no supere procedencia/hash/licencia es un error fatal, no un motivo de omisión silenciosa.

## Consumo y recuperación

El recibo exige muestras MOT positivas en los dos optimizadores, y presencia de muestras en cada uno de los nueve idiomas. Registra documentos preparados/admitidos, conteos por idioma, duplicados, solapamientos held-out, cuarentena por asset y muestras realmente consumidas.

Solo se puede omitir MOT como fuente auxiliar ante fallos transitorios de disponibilidad: timeout, error de conexión o HTTP 408/425/429/5xx. Un 4xx no transitorio, hash alterado, licencia/atribución incorrecta, archivo inseguro, URL/idioma inválido o volumen insuficiente aborta el entrenamiento. Otras fuentes autorizadas pueden continuar cuando MOT falla por red; un error de integridad o derechos nunca se convierte en fallback.

Cuando MOT contribuye al feed, el wrapper asigna un directorio privado con sufijo `mot-v111` y el entrenador usa IDs separados de checkpoints/tokenizer/pesos. Esto impide reanudar o sobrescribir checkpoints del modelo base sin MOT. Los artefactos y textos fuente permanecen fuera del repositorio.

## Validación y criterios de aceptación

Las pruebas unitarias validan pins, atribución, locale base, HTTPS, NFC/hash, deduplicación, held-out y política de fallback. La prueba de integración hermética entrega registros MOT deterministas al runner real de Área 2 y verifica consumo MLP/Transformer en los nueve idiomas, checkpoints aislados y el mismo split held-out de 30 idiomas/97 tags. Esta prueba de fixture valida el cableado, no una descarga pública.

MOT solo se contabilizará como entrenamiento real tras ejecutar el comando con los nueve assets oficiales y conservar el informe privado/aggregate-only que pruebe muestras consumidas por ambos optimizadores. La integración en código o una suite con fixture no equivale a adquisición ni entrenamiento real.

`humanGold=false`, `comprehensionProven=false` y `productionEligible=false` permanecen explícitos.

## Recuperación con MOT como única fuente externa (17-12-2026)

El entrenador considera MOT una fuente de respaldo válida para la adquisición opcional de IndicCorpV2. Si el comando específico activa MOT y no hay feed Wikisource/Tatoeba ya preparado, un fallo transitorio de transporte de IndicCorpV2 permite continuar hasta la admisión MOT. La prueba de integración se ha endurecido para ejecutar el runner BPE real con MOT como única fuente externa, simulando una desconexión de IndicCorpV2; exige consumo MOT positivo en MLP y Transformer en los nueve idiomas y mantiene intacto el split held-out propio.

La recuperación de IndicCorpV2 y MOT usa la misma frontera de seguridad: solo errores transitorios de conexión, timeout y HTTP 408/425/429/5xx se pueden omitir cuando existe otra fuente admitida. Un SHA-256 incorrecto, licencia/atribución no aprobada, release distinta, feed malformado o cualquier fallo de admisión no se convierte en advertencia, aunque exista otra fuente. Las pruebas unitarias cubren explícitamente fallos de hash/licencia para evitar un fallback que los oculte.


## Informe pareado y comparación baseline/candidato (17-12-2026)

Cada ejecución nativa guarda además `data30NativeSubwordPairedRun` dentro de `report.json`. El sobre incluye el fingerprint held-out, evaluación MLP/Transformer general y por cada uno de los 30 idiomas y 97 variantes, licencias/releases admitidas, muestras consumidas por ambos optimizadores y el fingerprint del perfil efectivo.

El comparador existente acepta directamente los dos `report.json` privados:

```bash
npm --prefix 2 run compare:data30-neural-runs -- "$BASELINE_REPORT" "$MOT_CANDIDATE_REPORT"
```

Rechaza pares que cambien el conjunto de evaluación o el fingerprint de entrenamiento. El perfil compara experimento, dimensiones/contexto, presupuesto/épocas, cuotas, tokenizer (vocabulario, merges y frecuencia mínima), tasas de aprendizaje, semillas y balanceo de familias. El comparador valida los ajustes permitidos y rechaza overrides desconocidos que no estén incorporados a la huella; también exige que las arquitecturas MLP y Transformer coincidan. El resultado muestra los deltas de bits por byte y perplejidad, regresiones por idioma/variante y muestras externas consumidas por MLP/Transformer. No presenta una reducción de pérdida como comprensión demostrada.

Para un experimento causal de añadir MOT, la ejecución de control debe usar el mismo `DATA30_NATIVE_EXPERIMENT_ID` y los mismos overrides de `DATA30_NATIVE_*` que el candidato MOT; además, las demás fuentes y sus releases deben mantenerse iguales. El candidato MOT usa por defecto 48.000 muestras, 3 épocas, 64 posiciones por documento y 1.600 muestras por idioma/locale; el control debe aplicar esos mismos valores explícitamente. Si se comparan perfiles distintos, el comparador detiene la comparación en lugar de atribuir la diferencia a MOT.


## Política común de fallos para todas las adquisiciones auxiliares (17-12-2026)

Wikisource, Tatoeba CC0, IndicCorpV2 y MOT comparten ahora `data30-transport-failure-policy.mjs`. Solo reset/rechazo temporal de conexión, errores de timeout y HTTP 408/425/429/5xx son reintentables. El downloader Tatoeba comunica ese caso mediante el código de proceso reservado `75`; los errores de derechos, SHA-256, manifiesto, schema, compresión/archive y HTTP 4xx no reintentables mantienen código no recuperable y no activan fallback. El wrapper inicial aplica el mismo clasificador tanto a la adquisición Wikisource como a la de Tatoeba. La suite dedica pruebas al clasificador compartido y verifica estáticamente que los tres puntos de fallback permanezcan fail-closed.


## Diagnóstico de fallos posteriores a la adquisición (17-12-2026)

El entrenador de COMPRENSIÓN/Área 2 que consume Tatoeba, Wikisource, IndicCorpV2 y MOT separa ahora el rechazo de MOT por cuota train-only de los errores de descarga. Cuando una fuente produce artículos válidos pero no quedan 32 documentos únicos en cada uno de los nueve idiomas después de deduplicar contra train propio/externo y held-out, el recibo agrega:

- documentos MOT preparados y documentos únicos admitidos, con conteos preparados/admitidos por idioma;
- duplicados internos de MOT por separado de duplicados contra corpus propio y otras fuentes de entrenamiento;
- coincidencias con calibration/test excluidas;
- mínimo exigido y los idiomas que quedan bajo cuota.

Los contadores deben reconciliar: preparados = admitidos únicos + duplicados internos + duplicados contra train existente + coincidencias con evaluación reservada. Si no coinciden, el propio diagnóstico se rechaza.

No se incluyen texto, títulos, IDs de artículo ni URLs en este diagnóstico. El stage se identifica como `train-only-admission`; la fuente opcional se omite sin alterar los gates de las demás fuentes.

La validación del caché BPE también informa el índice del documento y los tipos de comprobación fallida (huella de tokenizer, metadatos de procedencia, texto/idioma/variante, IDs de token, reconstrucción de texto y bytes UTF-8). Nunca imprime contenido fuente. Esto permite corregir una discrepancia real sin eliminar el control de integridad que protege al optimizador.


## Huella efectiva en ambos caminos BPE (17-12-2026)

El perfil común `resolveData30NativeTrainingConfig` ya incorpora y valida cuatro grupos de configuración: dimensiones/épocas/presupuesto del modelo; vocabulario/merges/frecuencia del tokenizer; selección de documentos para tokenizer y feed BPE; semillas y política de balanceo de MLP/Transformer. La huella SHA-256 se guarda en el informe pareado y se utiliza en el identificador de checkpoints.

El runner nativo `train-data30-native-wikisource-subword.mjs` resuelve el perfil antes de seleccionar datos. `tokenizerDocumentsPerLanguage` limita de forma equilibrada los documentos usados para ajustar el tokenizer. `subwordTrainingDocumentCapPerLanguage=0` significa sin recorte adicional del feed de entrenamiento BPE; un valor positivo activa el límite por idioma y vuelve a exigir cobertura de 30/97. Los recibos de fuentes externas cuentan los documentos seleccionados que efectivamente entran al feed BPE, mientras que los recibos de adquisición retienen por separado preparados/admitidos.

El pipeline público que generó el recibo de IndicCorpV2 (`train-neural-character-language-model.mjs`) utiliza el mismo resolver y ahora entrega `trainingProfile` al informe `data30NativeSubwordPairedRun`. Su configuración histórica BPE quedó explícita: 8/16 dimensiones, contexto 4, 3 épocas, 48.000 muestras, 64 por documento, cuotas 1.600 por locale/idioma; vocabulario 4.096, merges 256, frecuencia mínima 2; tokenizer 192 documentos por idioma; feed BPE hasta 512 documentos por idioma; semillas MLP/Transformer 30.121.026; learning rates 0,025 y 0,015. Los IDs de checkpoints incorporan la huella del perfil para evitar reanudar pesos de otra configuración.

La ejecución de 17-12-2026 resumida en `DATA30_NATIVE_BPE_INDICCORP_CI_RUN_2026-12-17.md` antecede a este cambio y llevaba `trainingProfile=null`; por ello sus métricas son una evidencia de entrenamiento real, pero no forman una pareja de comparación estricta con perfiles posteriores. La siguiente ejecución de ese pipeline debe emitir la huella antes de poder compararse de manera causal. El comparador ahora rechaza cualquier pareja de informes con MLP BPE cuando uno o ambos carecen de perfil efectivo, aunque ambos carezcan de él; los informes históricos sin huella quedan como evidencia descriptiva, no como baseline pareado.

## Deduplicación con ámbito de idioma base (17-12-2026)

La comparación de SHA-256 de MOT contra train propio, otras fuentes y el split held-out usa ahora la clave compuesta `baseLanguage + SHA-256(texto NFC)`. Un texto idéntico bajo etiquetas de idioma distintas no se descarta como duplicado ni como contaminación held-out; los duplicados del mismo idioma siguen excluyéndose. Los IDs de documento continúan siendo globalmente únicos. La regresión sintética cubre coincidencias cruzadas contra train y held-out, además de un duplicado real dentro del mismo idioma. No representa una descarga ni consumo real de MOT.

### Identificadores únicos en corpus de referencia (17-12-2026)

La readmisión MOT ahora rechaza corpus de entrenamiento propio, feeds externos o conjuntos held-out que repitan un `documentId` dentro de la misma colección. Los identificadores duplicados hacen ambiguos los recibos y la trazabilidad por documento, aunque el contenido textual difiera. La comprobación se ejecuta antes de comparar hashes por idioma base; los textos iguales entre idiomas distintos siguen siendo admisibles. La prueba de integración usa dos documentos propios con el mismo ID y contenidos diferentes, y exige rechazo explícito. Esta validación de contrato no acredita adquisición ni entrenamiento con assets remotos.

## Colisiones de IDs entre colecciones (17-12-2026)

La admisión MOT compara ahora también la unicidad global de `documentId` entre las colecciones de evaluación reservada, entrenamiento propio y otras fuentes externas. Antes de admitir registros MOT, la suma de IDs únicos de cada colección debe coincidir con el tamaño de la unión; cualquier colisión cruzada aborta la admisión. La regresión cubre un ID reutilizado entre train propio y feed externo, además de los duplicados internos ya comprobados. Esto protege la trazabilidad por documento y evita que el mismo identificador represente procedencias distintas. La prueba es de integridad de entrada y no acredita nueva adquisición ni entrenamiento remoto.

## Validación estricta de metadatos de procedencia (17-12-2026)

La admisión de registros MOT ahora rechaza títulos vacíos o compuestos solo por espacios, nombres de autor no textuales/vacíos cuando se suministran y fechas de publicación que no puedan analizarse como fecha. Se permiten listas de autores vacías para no inventar autoría en registros anónimos. Los autores declarados deben contener nombres no vacíos; la suite también verifica que las fechas ISO válidas sigan admitiéndose. Se añadieron regresiones para IDs duplicados dentro del propio lote MOT, títulos vacíos y fechas inválidas; las pruebas mantienen la separación train/held-out y la trazabilidad por documento.

Este endurecimiento valida la consistencia de metadatos, no certifica legalmente la licencia ni acredita nueva adquisición, ejecución de entrenamiento ni comprensión neuronal. La ejecución CI de los cambios debe revisarse por separado.
