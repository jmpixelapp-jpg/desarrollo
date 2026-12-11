# COMPRENSIÓN-30 — resultado de entrenamiento Wikisource #541

**Fecha:** 2026-12-11  
**Workflow:** `48803964793` (ejecución #541)  
**Commit de entrada:** `716c4f11e04e0b14fccca0e208abb52edca9568a`  
**Rama de entrada:** `main`  
**Artefacto de informe:** `16531844575` (`comprension30-external-narrative-training-report`)  
**Artefacto de modelo generativo auxiliar:** `16534363029`  
**Estado de ejecución:** completada correctamente.  
**Estado científico:** candidato rechazado como mejora de comprensión; no elegible para producción.

## 1. Alcance y procedencia

El workflow terminó los pasos de admisión de derechos, adquisición privada, preparación del paquete, entrenamiento, evaluación y eliminación de datos/artefactos privados.

- Modelo multitarea: `locale-segmented-unicode-token-elman-rnn-bptt-multitask-v2`, versión `0.5.0`.
- Datos originales: DATA-77, release `DATA-77-1940`.
- Datos externos: 2.465 ejemplos de supervisión débil de 33 obras, en un único paquete revisado por obra.
- Los 2.465 ejemplos externos están exclusivamente en `train`; no se incorporaron a calibración ni prueba.
- Particiones originales: 450 documentos development, 194 validation y 1.296 test.
- Obras efectivas: 490 train, 187 calibration y 1.296 evaluation.
- Ejemplos: 6.151 train (6.121 originales + 30 ventanas débiles), 1.496 calibration y 10.368 evaluation.
- Cobertura declarada: 30 idiomas y 97 variantes.
- Configuración seleccionada: tokenSize=24, hiddenSize=16, maxTokens=95, epochs=2, learningRate=0.025, seed=3012026.
- Presupuesto máximo: 1.500.000.000 operaciones; operaciones del candidato seleccionado: 747.961.600.
- Muestreo de secuencia: `uniform-ordered-document-wide`; cobertura media de tokens: 59,34%.

El checkpoint y los textos privados fueron eliminados por el propio workflow. El artefacto persistente contiene el informe agregado, no los pesos del modelo.

## 2. Resultados en el test fijo

Todas las métricas de esta sección miden concordancia con etiquetas débiles; no son gold humano. F2 se calcula como (5PR/(4P+R)) a partir de precisión y recall de la clase `signal-present`.

| Capacidad | Soporte positivo | Precisión | Recall | F1 positivo | F2 positivo | FP | FN |
|---|---:|---:|---:|---:|---:|---:|---:|
| Personajes | 57 | 0,8571 | 0,1053 | 0,1875 | 0,1277 | 1 | 51 |
| Memoria | 73 | 0,0000 | 0,0000 | 0,0000 | 0,0000 | 0 | 73 |
| Acontecimientos | 134 | 0,1114 | 0,2910 | 0,1612 | 0,2201 | 311 | 95 |
| Temporalidad | 213 | 0,1381 | 0,4085 | 0,2064 | 0,2935 | 543 | 126 |
| Causalidad | 105 | 0,0833 | 0,0762 | 0,0796 | 0,0775 | 88 | 97 |
| Coherencia | 141 | 0,0423 | 0,0922 | 0,0580 | 0,0746 | 294 | 128 |

Tareas auxiliares:

| Tarea | Precisión | Recall | F1 | F2 | FP | FN |
|---|---:|---:|---:|---:|---:|---:|
| Diálogo | 0,1809 | 0,2048 | 0,1921 | 0,1995 | 154 | 132 |
| Referencias | 0,3781 | 0,5424 | 0,4456 | 0,4990 | 431 | 221 |

El accuracy de entrenamiento de etiquetas débiles fue 0,7891; el accuracy de test de etiquetas débiles fue 0,7352. No deben interpretarse como comprensión.

## 3. Comparación de referencia

El informe de ablación previo registra el baseline DATA-77 #2307 en el mismo test fijo de 1.296 documentos y 10.368 ejemplos. Se conserva como referencia descriptiva, no como prueba de una comparación controlada de arquitectura: el candidato #541 cambia tanto la arquitectura/entrenamiento como la mezcla de datos.

| Capacidad | Baseline F2 documentado | Candidato #541 F2 | Diferencia |
|---|---:|---:|---:|
| Personajes | 0,1059 | 0,1277 | +0,0218 |
| Memoria | 0,0000 | 0,0000 | 0,0000 |
| Acontecimientos | 0,2750 | 0,2201 | -0,0549 |
| Temporalidad | 0,3781 | 0,2935 | -0,0846 |
| Causalidad | 0,0709 | 0,0775 | +0,0066 |
| Coherencia | 0,2935 | 0,0746 | -0,2189 |

La media macro descriptiva de las seis capacidades baja de 0,1872 a 0,1322. No se acepta el candidato: mejora ligeramente personajes y causalidad, no aprende positivos de memoria y presenta regresiones graves en acontecimientos, temporalidad y coherencia. La comparación no autoriza a atribuir causalmente las diferencias a una sola modificación.

## 4. Idiomas y variantes

El informe registra 30 idiomas y 97 variantes evaluadas, con 144 ejemplos por variante para las 67 variantes etiquetadas regionalmente y 24 ejemplos para cada etiqueta base sin región.

- Exactitud agregada más baja por idioma: japonés, 0,4881 (82/168).
- Más alta por idioma: neerlandés, 0,8654 (270/312).
- Exactitud agregada más baja por variante: `en`, 0,2917 (7/24), seguida de `th`, 0,3333 (8/24).
- Más alta por variante: `pl-PL`, 0,8819 (127/144).
- Otras variantes bajas: `zh-TW` 0,4653; `ja-JP` 0,4722; `zh-Hant-HK` 0,4722.

Son exactitudes agregadas de etiquetas débiles entre tareas, no métricas gold de comprensión. El propio informe declara que los resultados se puntúan solo en pares idioma/variante presentes en el checkpoint.

## 5. Diagnóstico

1. **Memoria:** el calibrador seleccionó umbral 0,5 y predijo cero positivos en test. La calibración ya tenía recall positivo cero; no es un problema que pueda repararse bajando el umbral de test.
2. **Coherencia:** 294 falsos positivos y 128 falsos negativos; F2=0,0746. La supervisión léxica no representa contradicciones y compatibilidad de hechos con suficiente precisión.
3. **Causalidad:** 88 falsos positivos y 97 falsos negativos; F2=0,0775. Señales léxicas no distinguen causa, consecuencia, habilitación, prevención y mera correlación.
4. **Personajes:** precisión alta pero recall 0,1053; solo se recuperan 6 de 57 positivos.
5. **Temporalidad:** recall 0,4085, pero 543 falsos positivos; la detección de señales temporales no equivale a reconstrucción de orden, duración o simultaneidad.
6. **Acontecimientos:** 311 falsos positivos y 95 falsos negativos; las señales no garantizan extracción de evento y participantes.
7. Las 2.465 filas externas aumentaron el soporte débil de entrenamiento, pero no crearon anotaciones semánticas humanas ni evidencia de generalización narrativa.

## 6. Decisión y siguiente experimento

**Decisión:** no promover versión 0.5.0 como mejora general, no desplegarla como comprensión narrativa y no repetir búsquedas de hiperparámetros contra este test ya utilizado.

**Próximo experimento justificable:** preparar un paquete de anotación original y humano, por obra completa y con procedencia verificable, que cubra:
- menciones, identidades y correferencias de personajes;
- hechos recordados, sujeto de cada hecho y capítulo donde se introdujo;
- eventos, participantes y consecuencias;
- relaciones temporales dirigidas;
- relaciones causales explícitas, implícitas, negativas y casos de correlación sin causalidad;
- consistencia y contradicción entre capítulos.

El paquete debe separar train/calibration/test por obra y contener suficientes ejemplos positivos y negativos por clase y variante. Las anotaciones de prueba deben permanecer congeladas y no utilizarse para ajustar el modelo. Hasta que exista esa supervisión, el entrenamiento relacional ya implementado no debe alimentarse con fixtures sintéticos ni etiquetas débiles presentadas como gold.

## 7. Evidencia y limitaciones

- Workflow #541: `48803964793`, conclusión success.
- Commit de entrada: `716c4f11e04e0b14fccca0e208abb52edca9568a`.
- Artefacto agregado: `16531844575`, SHA-256 `aac64bcf419349089c7f18a80c713670180f0f67d1017c284c0bab71681ce267`.
- El workflow completó la eliminación de textos privados, paquetes derivados, manifiestos y checkpoints.
- `goldEvaluation=false`; `productionEligible=false`.
- No hay checkpoint persistente que permita inferencia reproducible de este candidato.
- No se han calculado intervalos de confianza; el informe no aporta predicciones individuales persistentes y las etiquetas no son gold humano.
- Esta documentación registra un resultado negativo y evita repetir un experimento ya refutado; no afirma una mejora neuronal.

