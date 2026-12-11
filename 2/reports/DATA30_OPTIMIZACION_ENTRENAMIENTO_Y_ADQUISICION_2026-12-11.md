# DATA-30 — reparación de adquisición y verificación del entrenamiento

**Fecha:** 11 de diciembre de 2026  
**Ámbito:** exclusivamente carpeta `2/`  
**Última revisión de código recogida:** `a5c29d543e432b633f4164c977eced2a6ec83402`

## Cambios implementados

### 1. Reparación de la adquisición MOT v1.11

El flujo fallaba en `audit-mot-v1-11-public-corpus.mjs`: cinco llamadas utilizaban `sha256()` sin que existiera esa función. Eso interrumpía la auditoría de artículos antes de que el corpus pudiera llegar al entrenamiento.

Se incorporó `sha256MotValue()`, basada en `node:crypto`, con entrada UTF-8 validada. Se sustituyeron las cinco llamadas y se añadió una prueba con el vector SHA-256 conocido de `abc`, determinismo y rechazo de valores que no sean cadenas.

No se relajaron los controles de release, SHA-256 de los nueve archivos, idioma de sitio, tipo de contenido, URL HTTPS, integridad UTF-8, deduplicación, separación train-only, atribución CC BY 4.0 ni privacidad del staging.

### 2. Verificación de muestras que realmente llegan al optimizador

Se añadió `summarizeTrainingSampleSourceCoverage()` en `training-source-coverage.mjs` y se conectó a los dos candidatos subléxicos del entrenador: BPE-MLP y BPE-Transformer.

La verificación deriva las parejas fuente/idioma de los documentos que fueron seleccionados para el lote de entrenamiento y las contrasta con `samplesByLocaleAndSource`, `samplesBySource` y `training.samples` devueltos por el modelo. Rechaza:
- una fuente/idioma presente en los documentos pero sin muestras consumidas por el optimizador;
- muestras atribuidas a una fuente/idioma ausente del lote seleccionado;
- recuentos por locale/fuente que no concilian con los totales por fuente o con el total de muestras.

El recibo agregado se incorpora a la evidencia de cada candidato. Mantiene separados idioma base y locale exacto; no infiere variantes regionales que una fuente no declara. No publica texto ni IDs de documentos.

Se añadieron tres pruebas: conciliación correcta de fuentes/idiomas, rechazo de un idioma sin muestras reales y rechazo de recibos con totales incoherentes.

### 3. Evitar descargas pesadas en el smoke del corpus propio

El entrenador ejecutaba la adquisición MOT incluso en el trabajo llamado DATA-77-only, que no recibía ningún paquete externo. Ahora MOT solo se adquiere cuando existe una entrada externa de Tatoeba o un paquete externo de entrenamiento, o cuando se establece explícitamente `DATA30_INCLUDE_MOT_TRAINING=true`.

Así, el entrenamiento externo con Tatoeba/Wikisource sigue incorporando MOT automáticamente; el smoke sin corpus externo no debe descargar los nueve archivos MOT. El informe mantiene los contadores MOT en cero/nulos cuando no se solicitó esta fuente, en vez de fingir que fue adquirida o entrenada.

Esta última separación está en la revisión `a5c29d5`; al cerrar este informe, las nuevas ejecuciones Actions para esa revisión todavía no habían finalizado.

## Validación ejecutada

La revisión `8274166` terminó satisfactoriamente en los flujos de integración:

| Validación | Resultado observado |
|---|---:|
| Compilación/type-check de carpeta 2 | Correcto |
| Auditoría de unión de corpus externos | Correcta |
| Compilación/type-check de carpeta 3 | Correcto |
| Pruebas de carpeta 2 | 1.455 pasaron; 0 fallaron |
| Pruebas de carpeta 3 | 3.060 pasaron; 0 fallaron |
| Integración real 2 → 3 | 19 pasaron; 0 fallaron |

La revisión de integración transversal `8274166` también terminó en éxito:
- suite de carpeta 1: 2.445 pasaron;
- prueba adicional del contrato de carpetas: 9 pasaron;
- suite de carpeta 2: 1.455 pasaron;
- suite de carpeta 3: 3.060 pasaron;
- integración entre áreas: 34 pasaron;
- cero fallos en esas suites.

Ejecuciones:
- [Integración Área 2–3, revisión 8274166](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48764778929)
- [Integración transversal, revisión 8274166](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48764778882)

## Estado del entrenamiento y límites de las conclusiones

En la ejecución externa anterior, la adquisición de Tatoeba CC0 y de las obras Wikisource con derechos revisados había pasado los pasos de adquisición, preparación, manifiesto train-only y controles de privacidad. Sin embargo, el paso de entrenamiento seguía en ejecución al momento de la inspección. No se contabiliza esa adquisición como ejemplos ya consumidos por el optimizador.

El smoke autoregresivo también seguía entrenando, sin reporte final descargable. La revisión `a5c29d5` disparó nuevas ejecuciones para validar la separación entre smoke y corpus externos. Por tanto, este cambio **no afirma una mejora de pérdida, bits por byte, perplejidad ni calidad de generación**. Esas afirmaciones requieren el reporte final y comparación sobre la misma partición independiente.

La cobertura de un corpus registrado, descargado o preparado no equivale a muestras de entrenamiento. Para cada candidato BPE, la nueva verificación exige evidencia explícita de las parejas fuente/idioma que llegaron al optimizador.

## Revisiones de código

- `25cbe10` — reparar el helper SHA-256 de MOT.
- `df31b4e` — añadir la prueba de regresión del hash MOT.
- `36e258b` — crear la comprobación de muestras por fuente e idioma.
- `7adebef` — añadir pruebas de conciliación de muestras.
- `8274166` — exigir la comprobación en BPE-MLP y BPE-Transformer.
- `a5c29d5` — evitar descargar MOT en un smoke sin corpus externos.

Todos los cambios de código de este ciclo y este informe están dentro de `2/`. No se modificaron los archivos de otras carpetas ni se publicaron textos fuente, manifiestos privados, hashes de documentos individuales o checkpoints.


## Resultado real del smoke DATA-30 — ejecución #661

**Ejecución:** [DATA-30 autoregressive neural LM smoke #661](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48766485156)  
**Revisión entrenada:** `3ac31c932228761841d257164ef116ac463b2556`  
**Estado:** `completed / success`.

El modelo autoregresivo experimental v0.3.0 completó entrenamiento, selección por calibración, evaluación held-out y generación mecánica en 30/30 idiomas. El recibo de entrenamiento confirma que consumió 457 documentos originales, 21.033 muestras del optimizador, 30 idiomas base y 97 etiquetas exactas. No consumió Tatoeba, Wikisource ni MOT en este smoke; esas fuentes se mantienen separadas y no se cuentan aquí.

### Comparación con baseline DATA-77-only

Se comparó con el smoke anterior [#48526449187](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48526449187). Ambos informes contienen 457 documentos de entrenamiento, 187 documentos de calibración, 1.296 documentos de prueba y 5.000 objetivos held-out; modelo y particiones de evaluación coinciden. El presupuesto de entrenamiento sí es distinto (13.623 frente a 21.033 muestras), que es precisamente la variable principal que se cambió en este experimento.

| Métrica held-out | Baseline anterior | Smoke #661 | Cambio |
|---|---:|---:|---:|
| Muestras del optimizador | 13.623 | 21.033 | +54,4 % |
| Cross-entropy | 4,2438 | 4,0878 | −3,68 % |
| Perplejidad | 69,67 | 59,61 | −14,45 % |
| Exactitud siguiente carácter | 16,18 % | 13,18 % | −3,00 puntos |
| Bits por byte UTF-8 | No disponible en ese recibo | 3,5454 | No comparable |

La cross-entropy macro también bajó: de 4,2337 a 4,0143 en 30 idiomas (−5,18 %) y de 4,2422 a 4,0463 en 97 etiquetas (−4,62 %). Sin embargo, la exactitud macro bajó de 15,65 % a 13,67 % por idioma (−1,98 puntos) y de 15,24 % a 14,00 % por variante (−1,24 puntos). Por tanto, el resultado es **mixto**, no una mejora neta demostrada: el modelo asigna mejor probabilidad promedio, pero acierta menos objetivos de forma exacta.

### Diagnóstico lingüístico

Las mayores mejoras de cross-entropy por idioma se observaron en hindi, hebreo, tamil, japonés, tailandés, ucraniano y coreano. Hubo regresiones en chino, portugués, indonesio y checo. En chino, la cross-entropy empeoró de 7,4729 a 7,7151 y la exactitud de carácter permaneció en 0; la cobertura de caracteres únicos sigue siendo el cuello de botella prioritario. Portugués pasó de 2,9719 a 3,0844 de cross-entropy y de 28,91 % a 10,16 % de exactitud. Estos retrocesos justifican no aceptar el aumento de muestras sin un control de exactitud y robustez por locale.

El recibo de #661 marca `humanGold=false`, `productionEligible=false` y `rawTextPublished=false`. La generación en los 30 idiomas solo comprueba que el modelo puede emitir nuevos caracteres; no acredita calidad lingüística humana ni comprensión.

## Experimento controlado siguiente

El código de la revisión `7bea771b40d1e44021f652db0d633737473eb5bd` restaura el baseline histórico auténtico (24.000 muestras máximas y 256 por locale) y lo compara con un único candidato ampliado (48.000 y 512 por locale), manteniendo iguales arquitectura, épocas, tasa de aprendizaje, límite por documento y semilla. El gate de calibración descarta la expansión si la exactitud macro de siguiente carácter empeora más de un punto porcentual; también conserva los límites previos de regresión por variante y peor decil. El nuevo recibo incluye muestras realmente consumidas por candidato, fuente y locale.

- [Smoke controlado #663](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48767085009): en cola al registrar esta actualización.
- [Auditoría/integración Área 2–3 de la corrección de metadatos](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48766492282): terminó en éxito.
- [Validación contractual transversal de la corrección de metadatos](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48766492314): terminó en éxito.

La auditoría MOT ahora informa únicamente recuentos agregados de JSON inválidos, tipo de contenido, idioma declarado y causa de rechazo de URL; no expone nombres de archivos, URLs originales ni texto. El flujo externo debe completar la próxima ejecución para revelar qué control está rechazando los registros MOT. Hasta entonces, MOT sigue sin contarse como fuente consumida por el entrenador DATA-30.


## Resultado de la comparación controlada #663

**Ejecución:** [DATA-30 smoke #663](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48767085009)  
**Commit probado:** `7bea771b40d1e44021f652db0d633737473eb5bd`  
**Estado:** `completed / success`.

Esta ejecución comparó dos candidatos sobre el mismo corpus, calibración, partición held-out, arquitectura, tasa de aprendizaje, épocas y semilla. Solo cambió el presupuesto de muestras:

| Candidato | Muestras realmente consumidas | Límite total | Límite por locale | Resultado |
|---|---:|---:|---:|---|
| `baseline-v0.2` | 13.623 | 24.000 | 256 | **Seleccionado** |
| `expanded-sample-budget-v0.3` | 21.033 | 48.000 | 512 | Rechazado por gate robusto |

Ambos recibos contienen 97/97 parejas exactas de idioma/variante con muestras positivas, atribuibles únicamente al corpus original del proyecto. El informe guarda las cantidades por candidato, fuente y locale.

### Comparación held-out, mismas 5.000 posiciones

| Métrica | Baseline | Presupuesto ampliado | Diferencia |
|---|---:|---:|---:|
| Cross-entropy | 4,24383 | 4,08777 | −3,68 % |
| Perplejidad | 69,674 | 59,607 | −14,45 % |
| Bits por byte UTF-8 | 3,68075 | 3,54540 | −3,68 % |
| Exactitud siguiente carácter | 16,18 % | 13,18 % | −3,00 puntos |

El candidato ampliado mejora CE, perplejidad y bits por byte, pero pierde acierto exacto. En calibración, su macro de exactitud siguiente carácter fue 15,79 %, frente a 17,72 % del baseline: caída de 1,93 puntos. También tuvo 16/97 variantes con una regresión de CE superior a 0,02 (16,49 %); la regresión máxima fue 0,2369 y el peor decil mejoró. Aunque superó los límites de regresión por locale, **falló el nuevo límite de caída de exactitud macro (máximo 1 punto)** y por eso no fue seleccionado.

La evaluación held-out del candidato ampliado se conserva para análisis, pero no cambia el modelo elegido: el seleccionado es `baseline-v0.2`, con CE 4,24383, perplejidad 69,674, 16,18 % de exactitud y 3,68075 bits por byte. No se declara que el candidato ampliado sea una mejora global ni se promociona a producción.

## Auditoría reforzada por locale exacto

En la revisión `6174e3c51854703fde90911063831b3e9b0ad168` se amplió `summarizeTrainingSampleSourceCoverage()`: ya no basta con que una fuente contribuya alguna muestra a cada idioma base. Ahora exige al menos una muestra del optimizador para **cada pareja exacta fuente/locale** presente en el lote seleccionado, rechaza locales no seleccionados y concilia los totales por locale, fuente y entrenamiento.

Se añadieron pruebas negativas para: una variante regional seleccionada sin muestras, un locale extra no incluido en el lote, y la conciliación de totales. La ejecución #663 anterior a este último refuerzo ya mostraba 97/97 locales positivos en ambos candidatos; las nuevas pruebas de la compuerta exacta están en CI bajo la revisión siguiente y todavía requieren su resultado final.


## Validación ejecutada del recibo por locale exacto — smoke #669

**Ejecución:** [DATA-30 smoke #669](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48767667944)  
**Commit:** `c83f62932fe1b0cace5289756d77456c2958e900`  
**Estado:** `completed / success`.

El informe privado leído directamente del job mostró, para BPE-MLP y BPE-Transformer:
- `sourceLocalePairs = 97`;
- `inputLocales = 97` y `sampledLocales = 97`;
- todas las 97 etiquetas exactas con recuento positivo;
- suma por locale = total del optimizador = 5.484 muestras;
- estado `all-selected-source-locale-pairs-reached-optimizer`.

La cuenta por etiquetas no es uniforme: 30 etiquetas base reciben 156 muestras cada una y 67 etiquetas regionales reciben 12 cada una. La compuerta contrasta etiquetas de entrada reales; no inventa una distribución regional para fuentes que solo declaran el idioma base.

## Desacoplamiento de MOT para habilitar fuentes externas independientes

En `32a2086b2e170392e4482ba80d2b3f7aa02863d4` el corpus MOT dejó de cargarse automáticamente por el mero hecho de que Tatoeba o Wikisource estén presentes. MOT ahora requiere la opción explícita `DATA30_INCLUDE_MOT_TRAINING=true`. Esto evita que un fallo de metadatos en MOT bloquee dos fuentes independientes con derechos y particiones ya verificadas.

Tatoeba CC0 y Wikisource revisado continúan entrando como train-only, con sus recibos, atribución y controles propios. El reporte ahora emite `trainOnlyExternalSources` y construye `dataSplit` a partir de las fuentes realmente admitidas, en lugar de declarar MOT como train-only cuando no se cargó.

- [Smoke #672, versión con MOT opcional](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48767868606): `completed / success`; 457 documentos propios, 13.623 muestras de entrenamiento, 5.000 posiciones held-out, 30 idiomas y 97 etiquetas exactas.
- [Entrenamiento externo #466](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48767868500): pendiente de iniciar tras finalizar una ejecución anterior del mismo grupo de concurrencia.
- La descarga y la preparación de Tatoeba/Wikisource ya pasaron sus gates en la ejecución anterior; todavía falta el recibo del modelo DATA-30 para contabilizarlas como muestras efectivamente entrenadas.


## Validación final de integración de la compuerta exacta

La revisión `17c5f15cc4628383e041c2c83bcd1b6de5df5e0d` completó el workflow [Área 2–3, run #13491](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48767744390) con:
- Área 2: 1.457 pruebas aprobadas, 0 fallos.
- Área 3: 3.060 pruebas aprobadas, 0 fallos.
- Integración real 2→3: 19 pruebas aprobadas, 0 fallos.

El smoke #672 sobre la revisión `32a2086b2e170392e4482ba80d2b3f7aa02863d4` también terminó en éxito. Su recibo confirma 457 documentos originales, 13.623 muestras de entrenamiento, 5.000 objetivos held-out y 30/30 idiomas y 97/97 etiquetas. Como el workflow es el smoke de corpus propio, `trainOnlyExternalSources` está vacío: no se atribuye a Tatoeba ni Wikisource entrenamiento que no se realizó en esa ejecución.

La ejecución externa #460 adquirió y preparó los datos autorizados, pero la etapa de entrenamiento autoregresivo DATA-30 concluyó en fallo. La ejecución externa #466 está pendiente detrás de la anterior en el mismo grupo de concurrencia; utiliza la nueva puerta MOT opt-in. Hasta que exista su recibo exitoso de muestras por fuente, los 86.954 registros Tatoeba y los 35 fragmentos Wikisource siguen clasificados como adquiridos/preparados, no como datos consumidos por el optimizador DATA-30.


## Corrección del feed MOT y búsqueda de estabilidad de aprendizaje — 11 de diciembre de 2026

La inspección del trainer encontró un bloqueo funcional en la ruta opcional MOT: el validador consultaba `motMetadata.assetSha256` antes de construir ese mapa, por lo que rechazaba todas las filas MOT preparadas. Se añadió `buildMotAssetSha256Index()`, que construye el mapa desde el recibo de la ejecución solo después de reconciliar los nueve assets con sus SHA-256, tamaños, idiomas exactos y licencia CC BY 4.0 fijados en el registro. El trainer valida ahora cada documento contra ese mapa antes de añadirlo al lote; la comprobación no rebaja ningún gate de derechos, integridad o train-only.

Se añadieron pruebas positivas y negativas para el recibo completo, asset ausente/duplicado, hash y tamaño incorrectos. Además, se agregó un tercer candidato autoregresivo con 96.000 muestras máximas y tasa de aprendizaje 0,02. La ejecución previa había mejorado la pérdida macro de calibración al elevar el presupuesto, pero falló el gate robusto por una regresión máxima de 0,279 en una variante frente al límite 0,25. El nuevo candidato comprueba si una actualización más conservadora conserva la ganancia global sin empeorar variantes concretas. El baseline y el candidato anterior permanecen; la selección usa calibración y el test retenido no participa en la elección.

**Estado al registrar el cambio:** código y pruebas preparados para CI. No se atribuye todavía ningún documento MOT al entrenamiento ni se declara mejora del nuevo candidato hasta que un recibo de entrenamiento y la evaluación retenida lo confirmen.


## MOT incorporado al recorrido de entrenamiento externo — política de ejecución (11 de diciembre de 2026)

El entrenador ahora intenta adquirir MOT v1.11 automáticamente cuando recibe Tatoeba o un paquete externo Wikisource. La ruta sigue exigiendo los nueve hashes/tamaños fijados, artículos con idioma de sitio exacto, URL HTTPS, texto UTF-8 válido, atribución CC BY 4.0, deduplicación y separación train-only. Si MOT falla en modo automático, se registra `skipped-optional-source-gate` y continúan las demás fuentes autorizadas; con `DATA30_INCLUDE_MOT_TRAINING=true` se exige la fuente y el error detiene la ejecución, y con `false` se desactiva explícitamente. Esto evita confundir un intento fallido con documentos admitidos o muestras entrenadas.

Se añadieron pruebas a la política automática, obligatoria y desactivada. La primera ejecución de entrenamiento externo con este comportamiento queda pendiente de CI; hasta que el recibo final muestre `motTrainingDocuments > 0` y `trainingSamplesBySource.multilingual-open-text-mot > 0`, MOT no se cuenta como aprendizaje efectivo.


La prueba de menor tasa de aprendizaje se ejecuta solo cuando existen documentos externos efectivamente admitidos (Tatoeba, Wikisource o MOT). El smoke DATA-77-only conserva sus dos candidatos originales para mantener intacto su contrato de CI; no se usa esa ejecución como sustituto de la comparación externa.


## DATA-30 — integración efectiva de suplementos originales 92–107 (11 de diciembre de 2026)

Se añadió ingestión directa del conjunto de 18 suplementos originales disponibles en `2/data/original-written-*`. El entrenador valida en ejecución el datasetId, recuento fijado, IDs de documento/fuente, mapeo exacto idioma/variante, partición y procedencia por fila: escritura original del proyecto asistida por IA, sin terceros, sin traducción/fuente compartida, no humana y no-gold. El recibo preserva el datasetId de origen, con contadores por conjunto; no incorpora estos textos al inventario humano ni a corpus gold.

**Política de particiones:** solo filas `development` pasan al optimizador; las cuatro filas `validation` entran en calibración; las 67 filas `test` se reservan para una evaluación held-out separada y no participan en selección ni entrenamiento. Las comparaciones canónicas continúan usando el test DATA-77 existente, para mantener continuidad con las métricas anteriores. El intake deduplica contra todo DATA-77 y entre suplementos por SHA-256 de texto NFC; los duplicados se excluyen y se contabilizan. La admisión falla cerrada ante cambios de recuento, partición, procedencia o tags.

El snapshot inspeccionado tiene **1.136 documentos** en 18 conjuntos: 1.065 marcados development, 4 validation y 67 test. El entrenamiento real y sus muestras por dataset quedan pendientes del recibo CI; el inventario no se suma a muestras del optimizador hasta que el reporte de candidato lo confirme.


La conciliación de suplementos contabiliza duplicados excluidos por partición. Si una fila de validación/test es equivalente en NFC a un texto ya presente en DATA-77 u otro suplemento, queda fuera también de su partición retenida y se registra; no se fuerza una cuota de evaluación a costa de reintroducir duplicados. La evaluación de los 67 textos suplementarios marcados test se publica como conjunto independiente y no interviene en la selección del candidato.


## Resultados medidos DATA-30 — suplementos al optimizador (11 de diciembre de 2026)

**Ejecución smoke:** [48777046177](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48777046177), commit `b8901a4553d45541d56a7af10499f055bd08db5e`, éxito. El recibo del entrenador confirma 1.522 documentos de entrenamiento (457 DATA-77 + 1.065 suplementos originales), 4 suplementos de validación añadidos a calibración, 67 escritos suplementarios reservados para evaluación separada y 0 textos suplementarios duplicados excluidos. Los 1.065 suplementos fueron efectivamente muestreados por el optimizador; el total seleccionado consumió **94.175 muestras**.

| Comparación sobre el mismo test DATA-77 (5.000 objetivos) | Presupuesto 48k | Presupuesto 96k |
|---|---:|---:|
| Muestras realmente consumidas | 48.000 | 94.175 |
| Entropía cruzada | 3,6890 | **3,5772** |
| Perplejidad | 40,0059 | **35,7718** |
| Exactitud siguiente carácter | 16,78 % | **17,08 %** |
| Bits por byte UTF-8 | 3,1996 | **3,1025** |

El candidato de 96k fue elegido por calibración macro (CE 3,4611 frente a 3,6970) y superó el gate robusto: 8/97 variantes con regresión CE >0,02; tasa 8,25 %; máximo 0,2238 (límite 0,25); peor decil 6,2571 frente a 6,4852; exactitud macro de calibración +0,87 puntos. Las cifras del test no participaron en la selección.

Evaluación independiente adicional de los **67 textos suplementarios** retenidos: 5.000 objetivos, CE 3,5311, perplejidad 34,1622, exactitud 17,10 % y 3,0356 bits/byte; 30 idiomas base y 67 tags evaluados. Son escritos del proyecto asistidos por IA, no test humano/gold ni certificación de calidad nativa. El modelo continúa experimental (`humanGold=false`, `productionEligible=false`).

Los contadores de muestras por dataset de origen están en el recibo `projectSupplementTrainingSamplesByDataset`; no se infiere volumen de gradientes a partir del inventario documental.

## Decisiones experimentales y siguiente prueba de capacidad

La ejecución externa [48775745529](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48775745529) entrenó 35.883 muestras reales: 19.735 DATA-77, 4.595 Tatoeba CC0 y 11.553 Wikisource. En el mismo test de 5.000 posiciones obtuvo CE 3,9182, perplejidad 50,3089, exactitud 16,40 % y 3,3983 bits/byte. Los 86.954 registros Tatoeba y 1.436 documentos Wikisource no se cuentan como muestras: solo se contabilizan los 4.595 y 11.553 consumidos. MOT fue intentado automáticamente, pero su gate opcional falló; el recibo marca `skipped-optional-source-gate`, 0 documentos MOT y 0 muestras MOT. Por tanto, MOT no se considera aprendido.

En esa ejecución se rechazó el candidato con tasa de aprendizaje 0,02: macro CE de calibración 4,0781 frente a 3,7546 del candidato estándar, 42/97 variantes con regresión >0,02 y regresión máxima 0,4933; no es una estrategia que debamos volver a entrenar sin una hipótesis nueva. Se sustituye por una prueba de capacidad de red con embedding 16 / hidden 32, manteniendo los mismos documentos, muestras, repartos por locale/fuente, épocas, semilla y tasa de aprendizaje del candidato estándar. El trainer verifica la igualdad de distribuciones antes de comparar. La selección seguirá usando solo calibración y el test se mantendrá retenido.

Se añadió `classifyMotTrainingFailure()`: los recibos agregados mostrarán una clase diagnóstica (timeout, red, integridad SHA, release, tar/layout, idioma, URL, licencia/atribución, contenido, staging o volumen/deduplicación) sin publicar el mensaje crudo, rutas, URL o texto fuente. La fuente seguirá opcional cuando se auto-intenta; la clasificación debe permitir corregir el bloqueo en la siguiente ejecución sin impedir Tatoeba/Wikisource.


## Robustez del descargador MOT — Content-Length opcional (11 de diciembre de 2026)

El adaptador MOT ahora trata `Content-Length` como metadato opcional de la respuesta HTTP: cuando existe debe ser decimal y coincidir con el tamaño fijado de release; cuando falta, se permite continuar porque el descargador verifica obligatoriamente los bytes realmente recibidos contra el tamaño fijado y el SHA-256 del asset antes de extraerlo. Se añadieron pruebas para encabezado ausente, valor correcto, discrepancia y valor inválido. No se reduce ningún control de integridad.


## Recibo de política MOT por ejecución

El reporte privado de cada entrenamiento ahora identifica si MOT fue omitido por no haber corpus externo, desactivado por el operador, exigido explícitamente o intentado automáticamente como fuente opcional. Esta política se registra junto con el estado y clase agregada de fallo; no se confunde la mera tentativa con documentos admitidos ni con muestras consumidas.
