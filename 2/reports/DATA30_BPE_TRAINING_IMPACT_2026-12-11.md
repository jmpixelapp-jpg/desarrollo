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


## Fuente adicional investigada, aún no incorporada
Se identificó Multilingual Open Text (MOT), release pública `v1.11` del 2025-05-08, distribuida en archivos comprimidos por sitio y código ISO 639-3. El README del proyecto declara 43 idiomas, material fuente de Voice of America en dominio público y colección bajo CC BY 4.0. Hay archivos candidatos para bengalí (`ben_voabangla.tgz`, 106.095.407 bytes), griego (`ell_gr_voanews.tgz`, 43.205.160 bytes), persa (`fas_ir_voanews.tgz`, 384.135.156 bytes), portugués (`por_voaportugues.tgz`, 90.729.276 bytes), tailandés (`tha_voathai.tgz`, 60.610.755 bytes), urdu (`urd_urduvoa.tgz`, 267.439.194 bytes), vietnamita (`vie_voatiengviet.tgz`, 356.287.673 bytes), coreano (`kor_voakorea.tgz`, 343.095.260 bytes) y chino mandarín (`cmn_voachinese.tgz`, 757.528.067 bytes).

**No se incorporó todavía al entrenamiento.** El release API no publica SHA-256 por asset y no se pudo obtener el binario desde el entorno de ejecución para fijar su hash. Antes de admitir MOT se requiere descarga controlada, hash calculado y fijado, validación del contenido JSON, extracción exclusiva del tipo `article`, deduplicación, límites por idioma y una prueba retenida sin contaminación. Referencias: [repositorio/README oficial de MOT](https://github.com/bltlab/mot) y [release v1.11](https://github.com/bltlab/mot/releases/tag/v1.11).
