# DATA-30 — impacto del muestreo BPE con corpus externos
**Fecha:** 2026-12-11  
**Rama:** `main`  
**Commit evaluado:** `0b8c0a6888bbd7d6d4fa29ea902f6ec7260d8df6`  
**Archivo modificado:** `2/scripts/train-neural-character-language-model.mjs`

## Cambio ejecutado
Se elevaron los presupuestos de entrenamiento de ambos candidatos subléxicos (BPE-MLP y Transformer) de 5.000 a 24.000 muestras máximas y de 64 a 256 muestras por locale exacto. Se mantuvo el límite de 12 ventanas por documento, los mismos documentos, semillas, arquitectura, épocas y condiciones de evaluación.

Se añadió una guarda para el entrenamiento con fuentes externas: cuando Tatoeba CC0 y Wikisource están presentes, el candidato BPE debe consumir al menos 5.000 muestras y registrar contribuciones no nulas de ambas fuentes. La ejecución termina con error si una fuente queda fuera del gradiente.

## Comparación externa antes/después
Comparación de los informes de entrenamiento de los runs [48531913853](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48531913853) y [48745126396](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48745126396). Se mantuvieron el mismo inventario de 88.847 documentos, las mismas 2.861 unidades documentales seleccionadas para el modelo BPE y los mismos 4.204 objetivos de prueba retenidos. El modelo evaluado es BPE-MLP experimental.

| Indicador | Antes | Después |
|---|---:|---:|
| Ventanas/muestras BPE realmente entrenadas | 2.364 | **8.120** |
| Corpus propio | 1.440 | **3.967** |
| Tatoeba CC0 | 335 | **1.484** |
| Wikisource | 589 | **2.669** |
| Evaluación retenida: cross-entropy | 6,1851 | **5,5943** |
| Evaluación retenida: perplejidad | 485,46 | **268,90** |
| Evaluación retenida: acierto del siguiente token | 11,70 % | **14,65 %** |
| Macro cross-entropy retenida, 30 idiomas | 6,1476 | **5,5160** |
| Macro acierto retenido, 30 idiomas | 12,32 % | **15,58 %** |
| Macro cross-entropy retenida, 97 variantes | 6,1692 | **5,5786** |
| Macro acierto retenido, 97 variantes | 12,50 % | **14,50 %** |

Cambios relativos: las muestras BPE subieron un 243,5 % (3,44 veces); la cross-entropy global retenida bajó un 9,55 %; la perplejidad bajó un 44,61 %; el acierto global subió 2,95 puntos porcentuales. La macro cross-entropy bajó un 10,27 % en los 30 idiomas y un 9,57 % en los 97 tags.

La comparación es del mismo split retenido y el mismo inventario de corpus entre los dos runs. Las cifras por idioma y variante son promedios macro, no promedios ponderados por volumen.

## Procedencia y derechos de los datos
El inventario del run externo contiene:
- 457 documentos originales del proyecto, cubriendo 30 idiomas y 97 tags;
- 86.954 documentos Tatoeba, release fijada `2026-12-08`, licencia CC0-1.0, 20 idiomas, SHA-256 `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`;
- 1.436 documentos únicos de Wikisource, 30 idiomas y 33 obras; el conjunto preparado incluye 34 capas de transcripción CC BY-SA 4.0 y una capa declarada CC BY-SA 3.0.

El informe BPE confirma que las 8.120 muestras proceden de las tres fuentes (3.967 propias, 1.484 Tatoeba y 2.669 Wikisource). Los documentos y textos originales permanecen en staging privado efímero; el repositorio solo publica informes agregados sin texto fuente.

## Estado de la arquitectura y límites
- BPE-MLP permanece como candidato experimental seleccionado por la puerta de regresión de variantes. `selectedForProduction=false`.
- El Transformer tuvo mejor cross-entropy agregada, pero no superó la regla de robustez por variante: registró cuatro regresiones por encima del umbral y una regresión máxima aproximada de 0,349. No se habilita para producción.
- El modelo autoregresivo de caracteres no cambió en este commit. En el run externo evaluó 5.000 objetivos, con cross-entropy 4,4191, perplejidad 83,02, acierto 14,52 % y 3,8328 bits por byte UTF-8.
- La RNN de tareas narrativas consumió 6.151 ejemplos (incluidos 2.465 ejemplos externos de entrenamiento) y se evaluó sobre 10.368 ejemplos. Sus etiquetas son supervisión débil del proyecto, no gold humano; su exactitud no demuestra comprensión narrativa humana. `goldEvaluation=false` y `productionEligible=false`.
- La cobertura de entrada del modelo autoregresivo alcanza 30 idiomas y 97 variantes, pero la cobertura de fuentes externas no es uniforme: Tatoeba aporta 20 idiomas base y Wikisource 30. Los tags regionales sin ejemplos fuente propios no deben considerarse validados individualmente por estas fuentes.

## Validación CI
Los siguientes flujos del commit terminaron correctamente:
- [DATA-30 autoregressive neural LM smoke](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48745126197): build, dos candidatos, evaluación retenida y generación en 30 idiomas.
- [COMPRENSIÓN-30 external training](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48745126396): adquisición CC0/dominio público, verificación de procedencia y licencias, entrenamiento externo, evaluación, RNN integrada y limpieza privada.
- [Area 2-3 narrative integration](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48745126239).
- [Cross-area contract integration](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48745126235).

## Próximo cuello de botella
Aumentar la diversidad y el volumen de fuentes en idiomas con menor cobertura documental (en especial tamil, persa, portugués, italiano, urdu, chino, griego, coreano y hebreo), preservando la evaluación por obra/documento. Analizar una fuente adicional pública y multilingüe solo después de fijar release, archivos, hashes y licencia por los materiales incorporados. No atribuir a la ejecución actual datos que no estén en los informes.

**Conclusión:** este ciclo no solo elevó el inventario declarado. Aumentó de 2.364 a 8.120 las muestras que BPE realmente utilizó, confirmó gradientes procedentes de Tatoeba y Wikisource y mejoró sus métricas retenidas comparables. El candidato sigue siendo experimental y requiere más datos y controles antes de cualquier uso de producción.


## MOT: estado inicial de investigación (histórico)
Se identificó Multilingual Open Text (MOT), release pública `v1.11` del 2025-05-08, distribuida en archivos comprimidos por sitio y código ISO 639-3. El README del proyecto declara 43 idiomas, material fuente de Voice of America en dominio público y colección bajo CC BY 4.0. Hay archivos candidatos para bengalí (`ben_voabangla.tgz`, 106.095.407 bytes), griego (`ell_gr_voanews.tgz`, 43.205.160 bytes), persa (`fas_ir_voanews.tgz`, 384.135.156 bytes), portugués (`por_voaportugues.tgz`, 90.729.276 bytes), tailandés (`tha_voathai.tgz`, 60.610.755 bytes), urdu (`urd_urduvoa.tgz`, 267.439.194 bytes), vietnamita (`vie_voatiengviet.tgz`, 356.287.673 bytes), coreano (`kor_voakorea.tgz`, 343.095.260 bytes) y chino mandarín (`cmn_voachinese.tgz`, 757.528.067 bytes).

**Estado al preparar esta sección:** MOT todavía no se había incorporado al entrenamiento. Posteriormente se fijó la release y los nueve assets, y se implementaron controles de integridad, extracción segura y admisión train-only. La ejecución externa actual sigue pendiente de recibo y se describe más abajo; esta sección conserva el estado histórico de la investigación inicial. Referencias: [repositorio/README oficial de MOT](https://github.com/bltlab/mot) y [release v1.11](https://github.com/bltlab/mot/releases/tag/v1.11).


## Validación BPE/LM en el HEAD actual — smoke #48803965117 (11-12-2026)

**Commit probado:** `716c4f11e04e0b14fccca0e208abb52edca9568a`  
**Ejecución:** [DATA-30 autoregressive neural LM smoke #48803965117](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48803965117) — `completed / success`.  
**Job:** `150049153268`. El recibo agregado se obtuvo de la salida del job; los artefactos privados se eliminaron al terminar.

### BPE: muestras reales y comparación retenida

La ejecución entrenó BPE-MLP y BPE-Transformer con **las mismas 43.200 muestras del optimizador**, tomadas de **1.522 documentos originales del proyecto** (457 documentos DATA-77 y 1.065 suplementos admitidos). Cada uno de los 30 idiomas base aportó exactamente **1.440 muestras**; las 97 variantes exactas tuvieron muestras positivas. No se utilizaron Tatoeba, Wikisource ni MOT en este smoke.

La calibración y el test retenido puntuaron 64 objetivos por cada variante (97/97); las agrupaciones por idioma tuvieron entre 128 y 256 objetivos. Ambos candidatos usaron la misma distribución de entrenamiento y los mismos datos retenidos.

| Test retenido, media macro | BPE-MLP | BPE-Transformer |
|---|---:|---:|
| Cross-entropy, 30 idiomas | 4,9861 | **4,5974** |
| Perplejidad, 30 idiomas | 182,7173 | **122,4237** |
| Acierto del siguiente token, 30 idiomas | 4,64 % | **6,50 %** |
| Bits/byte UTF-8, 30 idiomas | 3,6452 | **3,4095** |
| Cross-entropy, 97 variantes | 5,0662 | **4,6876** |
| Perplejidad, 97 variantes | 217,1393 | **143,3629** |
| Acierto del siguiente token, 97 variantes | 4,72 % | **6,39 %** |
| Bits/byte UTF-8, 97 variantes | 3,7632 | **3,5251** |

La comparación retenida favorece al Transformer: cross-entropy −7,80 % en macro por idioma y −7,47 % por variante; bits/byte −6,47 % y −6,33 %, respectivamente. El acierto siguiente-token también mejora 1,86 y 1,68 puntos porcentuales. Son promedios macro de grupos, no medias ponderadas por volumen.

La selección se hizo exclusivamente con calibración, no con el test. El Transformer quedó dentro de la compuerta: 11/97 variantes con regresión CE superior a 0,02 (11,34 %), regresión máxima 0,1594 (límite 0,25) y peor decil CE 6,2823 frente a 6,7782 del MLP. Resultado: `selectedCandidateId=bpe-transformer`, `robustEligible=true`, `selectedForProduction=false`. Se conserva como candidato experimental.

### LM autoregresivo de caracteres: confirmación de suplementos en el optimizador

El mismo smoke confirmó **94.175 muestras realmente consumidas** por el candidato seleccionado de caracteres, desde los mismos 1.522 documentos propios. En los 5.000 objetivos del test retenido obtuvo CE 3,5772, perplejidad 35,7718, acierto del siguiente carácter 17,08 % y 3,1025 bits/byte.

En la comparación emparejada ya registrada para el mismo test DATA-77, el presupuesto de 48.000 muestras había obtenido CE 3,6890, perplejidad 40,0059, acierto 16,78 % y 3,1996 bits/byte; el candidato de 94.175 muestras reduce CE un 3,03 % y bits/byte un 3,04 %, reduce perplejidad un 10,58 % y eleva el acierto 0,30 puntos. El recibo actual vuelve a confirmar la configuración de 96.000 como máximo y el consumo efectivo de 94.175; no se cuenta el límite configurado como si fueran muestras consumidas.

### Fuentes externas y MOT: no atribuir aprendizaje antes del recibo

La ejecución paralela [COMPRENSIÓN-30 external training #48803964793](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48803964793) superó adquisición y preparación de Tatoeba CC0 y las 35 páginas Wikisource revisadas, y llegó a la etapa de entrenamiento autoregresivo. **Al cerrar este informe, el job seguía en esa etapa**; no hay todavía recibo final de muestras por fuente ni evaluación retenida. Por tanto, los documentos externos adquiridos/preparados no se suman a las 43.200 muestras BPE ni a las 94.175 muestras de caracteres de este smoke.

En este smoke sin corpus externo, el recibo MOT indica `not-requested`, cero documentos y política `no-external-corpus`. El intento automático de MOT pertenece a la ejecución externa paralela; solo se contabilizará si su recibo final confirma documentos admitidos y muestras positivas consumidas por el optimizador. No se atribuye a MOT aprendizaje en este resultado.

**Límite:** la selección del Transformer mejora métricas retenidas del modelo experimental bajo el corpus propio disponible, pero no demuestra comprensión humana ni calidad nativa certificada. Ningún candidato es elegible para producción.


## Experimento controlado del vocabulario BPE 4.096 — smoke #48808564428 (11-12-2026)

**Commit de entrenamiento:** `d949ebb2b95aaeeb4a444dcb35dc7f4f5e11a6af`  
**Prueba unitaria e integración:** [Área 2–3, run #48808573192](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48808573192) — éxito.  
**Smoke:** [DATA-30 autoregressive neural LM smoke #48808564428](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48808564428) — éxito.

Se amplió `maxVocabulary` de **2.048 a 4.096**, manteniendo fijas las **256 fusiones BPE**. La finalidad es asignar más IDs directos a caracteres Unicode poco representados y reducir la dependencia de byte fallback, especialmente en chino, japonés y coreano.

La comparación usa el mismo corpus propio (1.522 documentos), los mismos repartos, semilla, arquitecturas, entrenamiento y test DATA-77 retenido. BPE-MLP y Transformer consumieron **43.200 muestras cada uno**, 1.440 por idioma base y cobertura positiva de las 97 variantes. No entraron Tatoeba, Wikisource, IndicCorpV2 ni MOT en este smoke.

### Cobertura Unicode observada en el test retenido

| Indicador | Vocabulario 2.048 | Vocabulario 4.096 |
|---|---:|---:|
| Tokens de carácter dedicados | 1.533 | **2.809** |
| Fusiones BPE | 256 | 256 |
| Byte fallback medio por idioma (30) | 2,5188 % | **0,5275 %** |
| Round-trip failures | 0 | 0 |

La tasa de byte fallback bajó **79,1 %** en promedio macro por idioma. En las escrituras CJK:

| Idioma | Fallback, 2.048 | Fallback, 4.096 | Bits/byte Transformer, 2.048 | Bits/byte Transformer, 4.096 |
|---|---:|---:|---:|---:|
| Japonés | 17,90 % | **3,55 %** | 3,1533 | **3,0578** |
| Coreano | 19,24 % | **3,73 %** | 3,5728 | **3,3891** |
| Chino | 37,59 % | **7,72 %** | 4,6053 | **4,3036** |

Los bits por byte retenidos mejoraron **3,03 % en japonés, 5,14 % en coreano y 6,55 % en chino**. En el agregado macro, mejoraron 0,89 % por idioma (3,4095 → 3,3793) y 1,55 % por variante (3,5251 → 3,4706).

La entropía cruzada y la perplejidad **por token** no son comparables directamente entre tokenizadores con distinto tamaño y segmentación. En esta prueba, la CE macro Transformer por idioma aumentó 1,43 % y por variante 3,20 %, mientras los bits por byte mejoraron. Por eso la comparación entre tamaños de vocabulario se interpreta usando bits por byte y cobertura Unicode, no una CE por token aislada.

### Selección BPE y robustez

Con el vocabulario 4.096, el Transformer siguió siendo el candidato seleccionado frente al BPE-MLP mediante calibración. La compuerta de variantes registró **3/97 regresiones superiores a 0,02 (3,09 %)**, regresión máxima **0,1075** (límite 0,25) y peor decil de calibración **7,1452**, frente a 7,8232 del BPE-MLP. Los 97 grupos superaron la profundidad mínima de evaluación (mínimo observado 53, requisito 32). `selectedCandidateId=bpe-transformer`; `selectedForProduction=false`.

### Validación

El run de integración #48808573192 terminó con:
- Área 2: **1.477 pruebas aprobadas, 0 fallos**. Incluye las nuevas pruebas del importador IndicCorpV2 y la regresión de reducción de byte fallback CJK.
- Área 3: **3.064 aprobadas, 0 fallos**.
- Integración real entre áreas: **34 aprobadas, 0 fallos**.

**Decisión:** conservar el presupuesto de vocabulario 4.096 como candidato experimental. La mejora de cobertura Unicode y bits por byte es medible en el test retenido; la regresión de CE por token debe permanecer documentada y el modelo no se promueve a producción. La siguiente comparación externa debe repetir este experimento con Tatoeba, Wikisource e IndicCorpV2 efectivamente consumidos, y confirmar que las ganancias CJK no generan regresiones en los otros idiomas.


## Recibo externo completado: Tatoeba CC0 y Wikisource en los optimizadores — run #48803964793

**Commit probado:** `716c4f11e04e0b14fccca0e208abb52edca9568a`  
**Ejecución:** [COMPRENSIÓN-30 external training #48803964793](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48803964793) — `completed / success`. El job acabó la adquisición, los dos entrenamientos, la evaluación y la limpieza del staging privado.

### Recibos de entrenamiento efectivo

La entrada del entrenador incluyó **89.912 documentos**: 1.522 documentos propios del proyecto, 86.954 documentos Tatoeba CC0 y 1.436 documentos únicos Wikisource. Las cuentas por fuente/optimizador fueron:

| Modelo | Muestras consumidas | Tatoeba CC0 | Wikisource | MOT |
|---|---:|---:|---:|---:|
| LM autoregresivo de caracteres | **94.175** | 937 | 1.678 | 0 |
| BPE-MLP | **43.200** | 569 | 914 | 0 |
| BPE-Transformer | **43.200** | 569 | 914 | 0 |

Así queda confirmado que Tatoeba y Wikisource no solo se descargaron: sus muestras aparecen en los contadores del optimizador tanto de caracteres como de ambos candidatos BPE. Los presupuestos y límites configurados no se confunden con el número de muestras realmente consumidas.

### Evaluación retenida del LM de caracteres

Con el mismo test DATA-77 de 5.000 objetivos y 8.317 bytes UTF-8, la comparación frente al smoke solo con datos propios fue:

| Métrica | Solo corpus propio | Tatoeba + Wikisource | Cambio |
|---|---:|---:|---:|
| Cross-entropy | 3,5772 | **3,5069** | −1,96 % |
| Perplejidad | 35,7718 | **33,3436** | −6,79 % |
| Acierto siguiente carácter | 17,08 % | **18,92 %** | +1,84 puntos |
| Bits/byte UTF-8 | 3,1025 | **3,0416** | −1,96 % |

La evaluación se mantuvo retenida y fuera de la selección de hiperparámetros. Es una mejora medida del LM de caracteres con esa mezcla de entrenamiento; no acredita por sí sola mejoras equivalentes en los 97 tags regionales ni calidad humana/nativa.

### Comparación entre candidatos BPE en el run externo

Sobre la evaluación retenida de 3.840 objetivos del propio run externo:

| Métrica | BPE-MLP | BPE-Transformer |
|---|---:|---:|
| Cross-entropy | 4,8631 | **4,5133** |
| Perplejidad | 129,4294 | **91,2211** |
| Acierto siguiente token | 6,48 % | **6,90 %** |
| Bits/byte UTF-8 | 3,4804 | **3,2300** |

El Transformer fue seleccionado por calibración y compuerta de variantes, no por el test retenido. Ambos candidatos consumieron exactamente la misma distribución de muestras BPE por fuente.

### MOT sigue excluido

MOT v1.11 fue intentado automáticamente, pero el recibo marca `skipped-optional-source-gate`, clase `unsafe-archive-or-layout`, cero documentos admitidos y cero muestras del optimizador. No se relajan los pins SHA-256, la validación de miembros tar ni los controles de derechos para forzar su entrada. MOT solo se contará como entrenado después de superar la auditoría de archivo y aparecer con muestras positivas en cada recibo.

### IndicCorpV2: integración validada, efecto de aprendizaje aún no medido

La revisión posterior `7c778bcf86e38bf05597064b31ad5e61470d5acb` añadió el subset CC0 de IndicCorpV2 para bn, hi, ta y ur, con commit, Git blob SHA-1, tamaño, SHA-256, validación de escritura, deduplicación y admisión train-only. Las pruebas de importación y política pasaron en la suite de Área 2 del run #48808573192. **En el momento de esta actualización, la ejecución externa que debe demostrar su consumo y ablación seguía entrenando**; estos registros no se suman todavía a las muestras aprendidas. Tampoco se infieren variantes regionales a partir de las cuatro etiquetas base.

Esta sección corrige la situación pendiente descrita en la sección del smoke #48803965117: el entrenamiento externo finalizó y sus recibos confirman el consumo indicado arriba.
