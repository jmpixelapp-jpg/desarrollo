# DATA-30 — resultados del entrenamiento real y diagnóstico del Transformer

**Fecha:** 18 de diciembre de 2026  
**Rama:** `codex/data30-long-doc-balanced-retrieval-20261218`  
**Ámbito:** `2/`  
**Estado:** tres entrenamientos reales completados; el experimento de clipping 12.5 mejoró el Transformer en test independiente; el nuevo límite de muestras externas por locale está en validación.

## 1. Corrección BPE validada por entrenamiento real

La corrección de decodificación UTF-8 con `TextDecoder(..., { ignoreBOM: true })` y la regresión de BOM quedaron incorporadas en:
- `2/scripts/multilingual-subword-tokenizer.mjs`
- `2/tests/multilingual-subword-tokenizer.test.mjs`

Dos ejecuciones terminaron correctamente con el entrenador real:
- [Run 50346576902 — push](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50346576902), commit `c2ff6c2`, artefacto `data30-neural-run-13`.
- [Run 50346589648 — pull request](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50346589648), commit `ce68ee0`, artefacto `data30-neural-run-14`.

Ambas ejecuciones tienen el mismo reporte de modelos, la misma huella de test y los mismos resultados deterministas. La segunda ejecutó además la prueba de regresión añadida.

## 2. Evidencia del run 14

- Corpus original: 1.940 documentos.
- Split propio: 1.164 train, 194 validation, 582 test.
- Fuente externa verificada: IndicCorpV2 CC0, 4.096 documentos train-only.
- Documentos externos por idioma: bengalí 1.024; hindi 1.024; tamil 1.024; urdu 1.024.
- Tokenizador: vocabulario 1.536; 765 tokens de caracteres; 256 tokens de fallback UTF-8; 512 merges.
- 8 épocas completadas por MLP y Transformer.
- 5.820 muestras efectivamente consumidas por cada optimizador.
- Recibos reconciliados para 30 idiomas y 97 variantes; ninguna lengua/variante ausente en el recibo del optimizador.
- Test independiente: 4.216 targets evaluados por modelo; 30 idiomas y 97 variantes.
- Generación smoke-test ejecutada para 30 idiomas; esto solo acredita que la inferencia produjo una salida y conservó el prefijo, no calidad lingüística ni comprensión narrativa.

Los artefactos descargables contienen `report.json`, tokenizador, pesos finales MLP/Transformer y checkpoints por época. No contienen textos del corpus:
- [Artefacto run 13](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50346576902/artifacts/17248909714), 2.475.136 bytes.
- [Artefacto run 14](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50346589648/artifacts/17248273888), 2.475.136 bytes.
La retención configurada es de 14 días; no se consideran almacenamiento permanente.

## 3. Métricas run 14

| Métrica held-out | MLP | Transformer |
|---|---:|---:|
| Pérdida de entrenamiento, época 1 | 6,9699 | 7,1057 |
| Pérdida de entrenamiento, época 8 | 5,3674 | 6,3585 |
| Perplexity validation | 142,9415 | 434,0605 |
| Bits/byte validation | 4,0611 | 4,9701 |
| Precisión validation | 14,2397% | 12,5000% |
| Perplexity test | 158,5760 | 445,1356 |
| Bits/byte test | 4,0535 | 4,8793 |
| Precisión test | 13,9706% | 12,3102% |

La pérdida de entrenamiento descendió en ambos modelos. El MLP supera al Transformer en estas métricas. No se declara comprensión narrativa.

## 4. Comparación con el baseline sin IndicCorp

El artefacto anterior [run 50345543292 / data30-neural-run-9](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50345543292) fue inspeccionado directamente. Su huella de documentos test coincide exactamente con la del run 14:

`e318cf666166c966d03054e72811ed149aae5057261e7e50b39bd95072b7be54`

| Métrica test | Baseline MLP | Run 14 MLP | Baseline Transformer | Run 14 Transformer |
|---|---:|---:|---:|---:|
| Perplexity | 185,8490 | 158,5760 | 522,1069 | 445,1356 |
| Bits/byte | 4,0859 | 4,0535 | 4,8937 | 4,8793 |
| Precisión | 13,8283% | 13,9706% | 11,9782% | 12,3102% |

Los indicadores agregados mejoran en ambos modelos. La perplexity baja aproximadamente 14,7% en ambos; la mejora en bits/byte es menor. Sin embargo, el tokenizador se entrenó con una mezcla distinta de fuentes y, aunque el conjunto de documentos held-out es idéntico, el número de bytes objetivo medidos cambió de 7.778 a 7.602 porque la segmentación BPE y las ventanas evaluadas dependen del tokenizador. Por ello, esta comparación es prometedora, pero no aísla causalmente el efecto de añadir IndicCorp ni garantiza que se hayan evaluado exactamente los mismos intervalos de bytes.

## 5. Uso efectivo de la fuente externa

Aunque se admitieron 4.096 documentos IndicCorp, cada optimizador seleccionó:
- 5.564 muestras de documentos originales;
- 256 muestras IndicCorp (64 por cada uno de bn, hi, ta y ur).

Por tanto, solo 4,4% de las muestras realmente consumidas procedió de IndicCorp. La fuente externa está presente y verificada, pero su uso efectivo queda limitado por el presupuesto por locale y por la política de muestreo. No se debe equiparar 4.096 documentos admitidos con 4.096 muestras optimizadas.

La fuente no cubre chino, japonés ni coreano. Esos idiomas continúan entre los peores del test y requieren una adquisición autorizada específica, sin inferir variantes regionales a partir de registros base.

## 6. Diagnóstico del clipping del Transformer

En el run 14, el umbral global de clipping era 1.0. Los 5.820 pasos fueron recortados en cada una de las ocho épocas. La norma media de gradiente creció de 2,70 en la primera época hasta aproximadamente 11,20 en la octava; el máximo final fue 13,17. La pérdida del Transformer se aplanó hacia 6,36.

Hipótesis: el umbral 1.0 puede estar reduciendo excesivamente las actualizaciones. Se implementó una opción numérica validada y acotada, con valor experimental predeterminado 12.5, que queda registrada en la configuración del informe. Se añadió una prueba de validación de entrada. La hipótesis solo se aceptará si la siguiente ejecución mantiene gradientes y pesos finitos, reduce el recorte excesivo y mejora validation/test sin regresiones desproporcionadas.

Código:
- [0691be1 — opción de clipping configurable y acotada](https://github.com/jmpixelapp-jpg/desarrollo/commit/0691be105b9cea25220c5c05a5b753bc7eedbbff)
- [8ffabba — pruebas de la opción](https://github.com/jmpixelapp-jpg/desarrollo/commit/8ffabba8787b72d181dbe272dc9864655bbe9190)

## 7. Segunda tanda: clipping global 12.5 — resultado confirmado

La ejecución [50347671339](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50347671339) terminó correctamente con el umbral 12.5. El artefacto [data30-neural-run-16](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50347671339/artifacts/17248453597) contiene los checkpoints finales y por época, el tokenizador y el informe privado-resumido; pesa 2.476.457 bytes.

Este es un experimento controlado frente al run 14:
- Misma huella de test `e318cf666166c966d03054e72811ed149aae5057261e7e50b39bd95072b7be54`.
- Mismo tokenizador (SHA-256 idéntico).
- Mismos datos, 5.820 muestras, 8 épocas, arquitectura, contexto y semillas.
- El checkpoint MLP y su historial por época tienen SHA-256 idéntico.
- Única diferencia de entrenamiento: `gradientClipNorm` del Transformer, 1.0 → 12.5.

| Métrica Transformer | Run 14 / clip 1.0 | Run 16 / clip 12.5 | Cambio |
|---|---:|---:|---:|
| Pérdida de entrenamiento, época 8 | 6,3585 | 5,2109 | -18,0% |
| Perplexity validation | 434,0605 | 129,9332 | -70,1% |
| Bits/byte validation | 4,9701 | 3,9830 | -19,9% |
| Precisión validation | 12,5000% | 15,2062% | +2,71 pp |
| Perplexity test | 445,1356 | 141,4575 | -68,2% |
| Bits/byte test | 4,8793 | 3,9621 | -18,8% |
| Precisión test | 12,3102% | 15,3937% | +3,08 pp |

El test usa los mismos 4.216 targets y los mismos 7.602 bytes objetivo en ambas ejecuciones. La mejora no procede de una nueva segmentación BPE ni de un cambio de datos.

**Diagnóstico de clipping:** con umbral 1.0 se recortaron 46.560/46.560 pasos (100%). Con 12.5 se recortaron 248/46.560 (0,53%), distribuidos como `[0, 2, 16, 23, 33, 45, 60, 69]`. Las normas medias por época fueron aproximadamente 3,62; 5,05; 5,11; 6,11; 6,45; 6,74; 6,99; 7,27. Los pesos y métricas permanecieron finitos.

**Resultado por cobertura:** bits/byte mejoró en 30/30 idiomas y 97/97 variantes, sin regresiones en esas métricas. El MLP no cambió. El Transformer ahora supera al MLP en los indicadores agregados de esta ejecución.

Esta mejora queda aceptada como avance medido del Transformer bajo este corpus y test. No demuestra comprensión narrativa ni aptitud de producción.

## 8. Tercera tanda: aumento y verificación del consumo externo

El nuevo límite separado para locales con fuente licenciada quedó validado en dos entrenamientos reales:
- [Run 50349811898 — run 29](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50349811898), artefacto [data30-neural-run-29](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50349811898/artifacts/17250673172).
- [Run 50350936317 — run 30](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50350936317), artefacto [data30-neural-run-30](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50350936317/artifacts/17251421358).
- [Run 50352297827 — run 40](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50352297827), artefacto [data30-neural-run-40](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50352297827/artifacts/17251657060).

Run 27 detectó que el MLP recibía el nuevo límite, pero el Transformer seguía llamando al muestreador con el límite antiguo. Se corrigió esa segunda llamada en [fdae0cb](https://github.com/jmpixelapp-jpg/desarrollo/commit/fdae0cb1dacd1179b4d1bd4e57e2632ca2a091a6). Se completó además el recibo de configuración del Transformer en [2466a32](https://github.com/jmpixelapp-jpg/desarrollo/commit/2466a32f545be9f0fa73d1d00bdc0cc2b0ff41e8).

**Consumo reconciliado en ambos optimizadores (runs 29 y 30):**
- Total: 5.914 muestras por modelo.
- IndicCorpV2 CC0: 537 muestras por modelo.
- Corpus original del proyecto: 5.377 muestras por modelo.
- Idiomas externos: bn 133, hi 138, ta 133 y ur 133 (el reparto puede variar levemente por modelo/selección).
- Presupuesto externo configurado: 256 por locale; límite propio conservado en 64.
- 8 épocas y 4.216 targets de test por modelo.

El consumo externo subió de 256 a 537 muestras por optimizador respecto al run 16. No se atribuyen las 4.096 entradas admitidas a muestras entrenadas: se informa por separado la cantidad realmente consumida.

**Métricas run 30:**

| Métrica | MLP | Transformer |
|---|---:|---:|
| Pérdida final de entrenamiento | 5,3429 | 5,1739 |
| Perplexity validation | 143,5128 | 130,3410 |
| Bits/byte validation | 4,0644 | 3,9856 |
| Precisión validation | 14,2397% | 15,2706% |
| Perplexity test | 155,5255 | 139,2419 |
| Bits/byte test | 4,0380 | 3,9495 |
| Precisión test | 14,6110% | 14,5398% |

Frente al run 16, el test agregado mejora ligeramente en bits/byte para ambos modelos, pero la validación empeora ligeramente:
- MLP: validation 4,0611 → 4,0644 bits/byte.
- Transformer: validation 3,9830 → 3,9856 bits/byte.

Por el criterio de selección basado en validation, el run 16 sigue siendo el checkpoint preferido para ambas arquitecturas. Run 30 queda como candidato con mayor aprovechamiento de fuente externa, no como reemplazo del mejor checkpoint.

El cambio de distribución produce resultados mixtos por idioma: mejoran 16/30 idiomas y 53/97 variantes en MLP; 17/30 idiomas y 51/97 variantes en Transformer, medido en bits/byte de test frente al run 16. Chino, coreano, japonés, vietnamita y checo siguen entre los puntos débiles. El aumento de IndicCorp no resuelve las carencias de CJK.

Run 29, run 30 y run 40 reproducen las mismas matrices de pesos y el mismo tokenizador; los dos últimos corrigen/validan la trazabilidad del límite externo en los metadatos. La comparación SHA-256 confirmó igualdad de los payloads de MLP, Transformer y tokenizador entre runs 30 y 40. Los artefactos no incluyen texto del corpus y su retención es de 14 días.

## 9. Validación narrativa y de integración — resultado aprobado

El primer pase de correcciones redujo siete fallos a uno (1.815/1.816). El último fallo correspondía a un antecedente candidato válido en una mención ambigua; se corrigió sin convertir la ambigüedad en identidad resuelta:
- [1c212d9 — conservar antecedente candidato para pronombres ambiguos](https://github.com/jmpixelapp-jpg/desarrollo/commit/1c212d98555617a225e99f3859f87661ad8bd51d).

La ejecución [50352297795](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50352297795) terminó correctamente:
- Type-check y build independientes de Área 2: correctos.
- Auditoría de unión de corpus externo para 30 idiomas base: correcta.
- Type-check y build independientes de Área 3: correctos.
- Suite de Área 2: **1.816/1.816 aprobadas; 0 fallidas**.
- Suite de Área 3: **3.078/3.078 aprobadas; 0 fallidas**.
- Integración real Área 2→3: **19/19 aprobadas; 0 fallidas**.
- Auditoría de corpus original y QA multilingüe: completadas correctamente.

Los fallos anteriores quedaron corregidos: negación antes del predicado, pronombres ambiguos, normalización de predicados, orden de diagnóstico de ciclos causales y evidencia de fixtures vinculada a documentos existentes. No se declara que esto demuestre comprensión narrativa general; acredita los contratos y validadores automatizados cubiertos por estas pruebas.

El entrenamiento real de la misma rama también se repitió correctamente en [run 50352297827](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50352297827), con artefacto run 40 y cobertura 30/30 idiomas, 97/97 variantes.

## 10. Próxima tanda

1. Completar la suite de Área 2 y la integración Área 2→3; corregir cualquier fallo restante.
2. Mejorar la cobertura de caracteres y subpalabras para chino, japonés y coreano, usando solo el corpus de entrenamiento para diseñar el tokenizador.
3. Añadir evaluación de test por documento completo o ventanas UTF-8 fijas para que las comparaciones entre tokenizadores utilicen exactamente los mismos bytes.
4. Ampliar fuentes externas autorizadas más allá de los cuatro idiomas IndicCorp; no inferir variantes regionales y no introducir datos sin procedencia/licencia.
5. Ejecutar evaluaciones narrativas independientes de continuidad de personajes, referencias, temporalidad, causalidad, contradicciones e inferencias justificadas.
6. Mantener el run 16 como mejor checkpoint por validation hasta que otro experimento lo supere; conservar run 30 como candidato de mayor consumo externo.

## 11. Evaluación por ventanas UTF-8 y diagnóstico exacto de variantes

Se incorporó una política de evaluación `utf8-byte-window-v1` para validación y test del MLP y del Transformer. Los documentos retenidos se dividen en ventanas deterministas sobre coordenadas UTF-8; los resultados incluyen el número de ventanas y una huella SHA-256 de (documento, idioma/variante, inicio y fin de ventana). La misma identidad de ventanas permite comprobar que dos tokenizadores se evalúan sobre las mismas regiones del documento, aunque produzcan secuencias de tokens distintas.

**Límite de interpretación:** esta es una estimación de pérdida por byte basada en ventanas fijas, no una evaluación exhaustiva de cada posición de token del corpus. No debe describirse como bits/byte exactos de todos los tokens de test. Para comparaciones válidas, deben coincidir las huellas de ventanas, el conjunto de documentos y la configuración de evaluación.

La cobertura del tokenizador ahora se informa por separado para entrenamiento, validación y test, con fallback de bytes por idioma y variante. Se añadió además `byLanguageVariant`, que agrupa cada combinación exacta `idioma/variante` en vez de mezclar variantes del mismo idioma o variantes homónimas de idiomas distintos. La prueba automatizada comprueba que estos grupos particionan todos los documentos codificados y conserva la comprobación de fallback UTF-8 en caracteres no vistos.

Commits:
- [41c0810 — cobertura por pareja exacta idioma/variante](https://github.com/jmpixelapp-jpg/desarrollo/commit/41c0810466f517b85a0d63bd084276331b79ab66).
- [a7ffbcf — prueba de partición por locale exacto](https://github.com/jmpixelapp-jpg/desarrollo/commit/a7ffbcfe667834627739ac0392724fc78d66e2f3).

La CI de estos cambios se disparó automáticamente en GitHub Actions. A fecha de esta actualización, las ejecuciones asociadas al HEAD nuevo están pendientes; no se declara todavía que la nueva prueba haya pasado ni que el entrenamiento de ese HEAD haya terminado. Las ejecuciones duplicadas push/PR del mismo SHA se mantienen diferenciadas por su evento. No se modificaron los datos de test ni se añadió texto de corpus a los artefactos.

## 12. Corrección de ponderación de la estimación BPC

La ejecución [run 49 — 50355315244](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50355315244) completó el entrenamiento y publicó el artefacto [data30-neural-run-49](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50355315244/artifacts/17252478355). Se procesaron 1.164 documentos train, 194 validation y 582 test; vocabulario de 1.536 entradas, 512 merges, ocho épocas y 5.914 muestras de optimizador por arquitectura. Se admitieron 4.096 documentos IndicCorp, 1.024 por cada uno de bn, hi, ta y ur. Las pérdidas de entrenamiento descendieron de 6,9822 a 5,3429 (MLP) y de 6,9655 a 5,1739 (Transformer).

La revisión del reporte detectó que la primera implementación de `utf8-byte-window-v1` sumaba el NLL de una muestra por ventana, pero dividía por todos los bytes de la ventana. Esto diluía la estimación BPC (por ejemplo, el run 49 reportó 0,1591 en test del Transformer), por lo que esos valores **no son comparables ni se deben interpretar como una mejora**. El run 49 queda conservado como evidencia de entrenamiento/checkpoint, pero sus valores BPC quedan invalidados.

Corrección aplicada:
- Cada ventana conserva sus coordenadas UTF-8 fijas y el mismo conjunto de documentos.
- La contribución del NLL se pondera por `bytes_de_ventana / bytes_UTF8_del_token_objetivo`.
- La entropía cruzada y precisión se agregan usando el peso efectivo; se expone `effectiveSamples`.
- Los bytes evaluados siguen contabilizando las ventanas; el BPC representa una estimación dispersa por ventanas, no una pasada exhaustiva de todos los tokens.
- MLP y Transformer usan la misma regla. Las evaluaciones sin ventanas mantienen peso unitario y su comportamiento anterior.

Commit correctivo: [2b5ee4c — ponderación por bytes del token objetivo](https://github.com/jmpixelapp-jpg/desarrollo/commit/2b5ee4cdf760a1d1c4b8f132e19136a716591ee7). El informe expone `effectiveSamples` en [6a9d95d](https://github.com/jmpixelapp-jpg/desarrollo/commit/6a9d95d9834f870568b76e6325739ceaf7e8170a). La prueba ahora exige pesos efectivos superiores al número de ventanas y rechaza la dilución BPC detectada: [ff84b17](https://github.com/jmpixelapp-jpg/desarrollo/commit/ff84b17a84b975a3994edae5e40b76f02db77718).

Las ejecuciones CI del código corregido deben terminar antes de aceptar esta estimación. No se cambió el conjunto test ni se usó para entrenar; no se promovió el checkpoint run 49 por encima del checkpoint de referencia.

## 13. Resultados de evaluación corregida y expansión CJK — runs 65, 67 y 70

### Baseline fijo por ventanas UTF-8 — run 65

La ejecución [50356600301 / run 65](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50356600301) completó con el vocabulario de 1.536 y arquitectura embedding 16 / hidden 32. El artefacto [data30-neural-run-65](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50356600301/artifacts/17253871634) contiene los checkpoints y el reporte, sin texto del corpus.

- MLP: BPC validación 4,0833; test 4,0357; perplexity test 266,47; precisión 2,98%.
- Transformer: BPC validación 3,9830; test 3,9246; perplexity test 228,51; precisión 3,55%.
- Ambos optimizadores procesaron 5.914 muestras; la pérdida bajó de 6,9822 a 5,3429 (MLP) y de 6,9655 a 5,1739 (Transformer).
- La comparación SHA-256 entre los payloads de pesos/tokenizador de runs 49 y 65 dio igualdad exacta: run 65 sirve para validar la corrección del estimador, no como un nuevo entrenamiento distinto.

### Expansión de caracteres — run 67

La hipótesis era que 765 tokens de caracteres eran insuficientes para 2.651 puntos de código observados. Se elevó el presupuesto de vocabulario a 4.096, conservando 512 merges BPE. El vocabulario efectivo resultó 3.422, con 2.651 tokens de caracteres directos.

La ejecución [50357549695 / run 67](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50357549695) terminó correctamente. Artefacto [data30-neural-run-67](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50357549695/artifacts/17255020225).

| Test | MLP | Transformer |
|---|---:|---:|
| BPC | 3,9384 | 3,8701 |
| Perplexity | 427,01 | 384,42 |
| Precisión siguiente token | 3,10% | 2,85% |

El BPC bajó frente al run 65, pero la perplexity subió y la precisión del Transformer bajó. La mayor cobertura de caracteres no bastó para mantener el rendimiento de predicción con la capacidad 16/32.

Cobertura de fallback por bytes:
- Test global: 7,2884% → 0,3150% (reducción 95,7%).
- Chino: 50,48% → 3,28% (reducción 93,5%).
- Coreano: 28,06% → 2,63% (reducción 90,6%).
- Japonés: 23,24% → 2,49% (reducción 89,3%).
- En entrenamiento, el fallback por bytes quedó en 0%; en validación, 0,3528%; en test, 0,3150%.

La asignación observada de caracteres fue Han 1.384, Kana 77, Hangul 399, Cyrillic 62, Greek 54, Hebrew 29, Arabic 112, Devanagari 74, Bengali 74, Tamil 48, Thai 58, Latin 195 y Common/Inherited 58, además de las categorías minoritarias. Las 97 etiquetas exactas se conservan en `byLanguageVariant`; el peor fallback residual de test se concentra en variantes chinas tradicionales y algunas etiquetas japonesas/coreanas.

### Capacidad de modelo — run 70

Como el vocabulario grande había mejorado BPC pero perjudicado perplexity, se mantuvo exactamente el mismo presupuesto de datos y se amplió la arquitectura a embedding 32 / hidden 64. Los identificadores de checkpoint se versionaron como `vocab4096-e32-h64` para impedir que se reanuden pesos de la configuración 16/32.

La ejecución [50358517734 / run 70](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50358517734) terminó correctamente. Artefacto [data30-neural-run-70](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50358517734/artifacts/17254786180).

| Test | MLP | Transformer |
|---|---:|---:|
| BPC validación | 3,7003 | 3,7412 |
| BPC test | 3,7579 | 3,7863 |
| Perplexity test | 323,52 | 337,97 |
| Precisión siguiente token | 2,69% | 3,48% |

Frente al run 67 con el mismo vocabulario:
- MLP BPC test mejora 3,9384 → 3,7579 y perplexity 427,01 → 323,52.
- Transformer BPC test mejora 3,8701 → 3,7863 y perplexity 384,42 → 337,97; precisión test mejora 2,85% → 3,48%.
- La cobertura de fallback se conserva: 0% train, 0,3528% validation y 0,3150% test.

El run 70 es la mejor candidata experimental de esta tanda para el equilibrio de las métricas observadas, pero no se declara modelo definitivo: la precisión MLP sigue baja, la precisión agregada es limitada y no se ha demostrado comprensión narrativa general. Los checkpoints anteriores permanecen disponibles.

### Validación del código y estado de PR

Los fallos de la suite detectados en la tanda intermedia fueron de expectativas de prueba: una etiqueta `en/en-GB` inexistente en el fixture, el tamaño insuficiente del fixture de entrenamiento CJK y, después, expectativas antiguas de embedding/hidden y nombres de checkpoints. Se corrigieron las expectativas y el fixture sin relajar validaciones del motor.

- [Commit a12d62c — capacidad 32/64 y checkpoints versionados](https://github.com/jmpixelapp-jpg/desarrollo/commit/a12d62ce3b02b361a9f09afe03a47101d645be6b).
- [Commit 79b6fa2 — expectativas de configuración y artefactos actualizadas](https://github.com/jmpixelapp-jpg/desarrollo/commit/79b6fa2afdf215a9ffc39bc82d04c3e5c700606c).

La ejecución [50359396270](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50359396270) está ejecutando la suite de Área 2 para el HEAD 79b6fa2; las ejecuciones de entrenamiento y contrato del mismo HEAD siguen pendientes/en curso. Por ello, la corrección de expectativas aún no se declara aprobada por CI. El PR 961 permanece abierto y sin fusionar. No se modificó ningún archivo fuera de `2/`.
