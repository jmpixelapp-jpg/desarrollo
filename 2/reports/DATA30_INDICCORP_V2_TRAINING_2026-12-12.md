# DATA-30 — IndicCorpV2: entrenamiento real, ablaciones y corrección del muestreo

**Fecha:** 2026-12-12  
**Ámbito:** exclusivamente `2/`  
**Fuente:** IndicCorpV2 5K, subset `bn`, `hi`, `ta`, `ur`  
**Release upstream inmutable:** `cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb`  
**Licencia admitida:** CC0 1.0  
**Estado:** adquisición CC0 y entrenamientos reales verificados; v5 y v6 rechazados; el candidato arquitectónico v0.7 mejora métricas held-out y supera la puerta de robustez en 30 idiomas/97 variantes, pero sigue siendo experimental y no apto para producción.

## 1. Integridad, volumen y alcance real

La fuente se admite exclusivamente como material externo train-only. No se clasifica como corpus original del proyecto, no crea cobertura de variantes regionales y no puede entrar en calibración ni test. El importador valida el commit y el árbol Git fijados, el SHA-1 de cada blob, tamaño, SHA-256 del archivo y los textos, UTF-8 estricto, calidad de escritura, duplicados y solapamiento.

El helper de adquisición tiene un límite predeterminado de 1.024 documentos por idioma, pero el entrenador principal solicita explícitamente hasta 4.096 por idioma. En las ejecuciones reales se admitieron **13.607 documentos** después de los controles:

| Idioma | Documentos train-only admitidos |
|---|---:|
| Bengalí (`bn`) | 3.332 |
| Hindi (`hi`) | 3.730 |
| Tamil (`ta`) | 3.606 |
| Urdu (`ur`) | 2.939 |
| **Total** | **13.607** |

La cantidad de documentos admitidos no equivale a cobertura demostrada en 30 idiomas ni en 97 variantes. Esta fuente aporta datos solo a los cuatro idiomas indicados y a sus etiquetas base.

## 2. Primer entrenamiento real: mejora agregada, retrocesos lingüísticos

El workflow [DATA-30 smoke #48972611532](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48972611532), sobre el commit `71f472aa425725c2cd07661bbdc8b851a291ca97`, terminó correctamente. Entrenó el LM de caracteres y los dos modelos BPE con documentos de IndicCorp:

| Modelo | Muestras IndicCorp consumidas | Muestras por idioma (bn / hi / ta / ur) |
|---|---:|---|
| LM autoregresivo de caracteres | 1.980 | 495 / 495 / 495 / 495 |
| BPE-MLP | 124 | 28 / 47 / 21 / 28 |
| BPE-Transformer | 124 | 28 / 47 / 21 / 28 |

En 5.000 objetivos de prueba DATA-77, con el mismo test para el control emparejado:

| Métrica | Con IndicCorp | Control sin IndicCorp |
|---|---:|---:|
| Entropía cruzada | 3,557406 | 3,577159 |
| Perplejidad | 35,0721 | 35,7718 |
| Exactitud del siguiente carácter | 19,70 % | 17,08 % |
| Bits por byte | 3,085399 | 3,102531 |

El delta agregado favoreció a IndicCorp: entropía cruzada −0,019753, bits por byte −0,017132 y exactitud +2,62 puntos porcentuales. Sin embargo, la macro de los cuatro idiomas objetivo **empeoró** en entropía cruzada (−0,01157 de mejora, es decir, retroceso). Bengalí y tamil mejoraron, pero hindi y urdu empeoraron. En las 97 variantes, 58 mejoraron y 39 empeoraron.

Por tanto, el primer resultado es una mejora agregada del modelo de caracteres, no una mejora uniforme ni una prueba de comprensión general.

## 3. El muestreo por idioma reveló una regresión

La ejecución [#48973297701](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48973297701) incorporó un presupuesto compartido por idioma base, pero dividió primero las muestras entre todas las variantes regionales. Como IndicCorp está etiquetado en `bn/bn`, `hi/hi`, `ta/ta` y `ur/ur`, los escritos de proyecto situados en otras variantes diluyeron sus muestras.

Resultado observado:

- El LM de caracteres cayó de 495 a **58 muestras IndicCorp por idioma** (232 en total).
- La pérdida de prueba con IndicCorp subió a 3,581730, frente a 3,577159 del control sin IndicCorp.
- La ablación emparejada empeoró en pérdida global (+0,004571) y bits por byte (+0,003964).
- En 97 variantes, 49 mejoraron y 48 empeoraron.

La ejecución [#48973828056](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48973828056) mantuvo ese resultado del LM de caracteres y elevó el consumo BPE a 1.060 muestras por modelo (bn 240, hi 400, ta 180, ur 240). Aun así, el candidato de caracteres `family-balanced-external-feed-v0.9` solo consumió 1.422 muestras licenciadas frente a 58.098 originales; su pérdida held-out fue 3,652336, peor que 3,581730 del candidato de referencia.

Estos recibos mostraron que el reparto por variante y el intercalado por familia dentro de cada variante no bastaban: una familia que existe solo en la etiqueta base seguía diluyéndose al combinar idiomas con múltiples etiquetas regionales.

## 4. Nuevo muestreador v5: equilibrio después de agrupar variantes

Se implementó una nueva estrategia, identificada de forma explícita como:

`round-robin-by-base-language-and-source-family-across-variants-v5`

El muestreo ahora:

1. reúne las variantes exactas de cada idioma base;
2. separa las muestras en familias de procedencia (`licensed-external`, `project-original`, u otra familia clasificada);
3. intercala variantes dentro de cada familia;
4. intercala las familias después de combinar las variantes;
5. mantiene un presupuesto total compartido por idioma base y limita cada pareja variante/familia antes del tope final del idioma.

El límite por variante se aplica por familia en este modo balanceado. El presupuesto total por idioma sigue siendo el límite duro: el ajuste no aumenta automáticamente el número de actualizaciones asignadas a cada idioma.

Se aplicó el mismo principio al BPE-MLP y al BPE-Transformer, con estrategias de recibo versionadas como `...source-family-across-variants-tokenized-bpe-v4` y `...source-family-across-variants-tokenized-bpe-transformer-v4`. Cuando el modo de balance por familias está desactivado, la asignación histórica por variante se conserva para que los controles sigan siendo comparables.

El candidato de caracteres que usa esta estrategia se versionó como `family-balanced-external-feed-v1.0`. El wrapper de IndicCorp ahora exige el identificador de estrategia v5, evidencia de muestras IndicCorp en los cuatro idiomas base para el candidato de caracteres, y la estrategia BPE versionada en ambos modelos. El entrenador verifica también presupuesto igual para los 30 idiomas base.

Las nuevas pruebas usan deliberadamente fuentes externas solo en la etiqueta base y fuentes originales en las etiquetas regionales. Así reproducen el patrón que provocó la dilución; no dependen de que todas las variantes tengan una fuente externa artificial.

## 5. Validación y ejecución pendiente

La integración de la versión anterior, commit `9b3db3877274dbe76017ddba06a9c0620ec8f616`, terminó correctamente:

- Folder 2: **1.496 pruebas aprobadas, 0 fallidas**.
- Folder 3: **3.064 pruebas aprobadas, 0 fallidas**.
- Integración real Folder 2 → Folder 3: **19 pruebas aprobadas, 0 fallidas**.

Posteriormente, una prueba detectó que el cambio de cuota BPE había alterado también el modo histórico no balanceado. Se corrigió para que los nuevos límites solo se apliquen con `balanceSourceFamilies=true`; la comprobación anterior de referencia permanece intacta. La compilación y el tipado pasaron en las ejecuciones que detectaron ese fallo, pero la suite completa de la corrección final todavía debe terminar.

**Estado al redactar esta actualización:** el nuevo smoke [#48975027956](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48975027956), con la estrategia v5, se encuentra pendiente en CI. Las integraciones de la última revisión también están en cola. Hasta que ese entrenamiento termine, no se declara una mejora de v5 ni se afirma que el nuevo candidato sea elegible.

## 6. Criterios para aceptar el resultado

El próximo recibo debe demostrar, como mínimo:

- consumo real de IndicCorp en LM de caracteres, BPE-MLP y BPE-Transformer, desglosado para `bn`, `hi`, `ta` y `ur`;
- cobertura de fuentes originales y externas por familia sin que la etiqueta base externa quede diluida por variantes regionales;
- comparación emparejada con control sin IndicCorp, mismos hiperparámetros y mismos 5.000 objetivos de prueba;
- entropía cruzada, bits por byte, exactitud y deltas por cada uno de los cuatro idiomas y por las 97 variantes;
- selección solo con calibración: el test no puede intervenir en la elección de hiperparámetros.

La admisión de 13.607 documentos es un resultado de adquisición y preparación. Solo una mejora sostenida en evaluación independiente puede considerarse evidencia de aumento de capacidad.


## 7. Bloqueo HTTP 403 en CI y adquisición sin API mutable

El smoke [#48975027956](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48975027956), sobre el commit `2bfd2d6dedca260a134f77ec4f15e4c33ebd9e7c`, no alcanzó el entrenamiento v5: GitHub devolvió HTTP 403 al endpoint REST de metadatos del commit. No fue un fallo de hashes ni del optimizador.

Para eliminar esa dependencia y no requerir tokens, el importador ahora usa un manifiesto local e inmutable:
- commit `cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb`;
- árbol Git `ba983aa616ed26c2e59691043ad01b3cdb429e2f`;
- ruta fija por idioma;
- Git blob SHA-1, tamaño de archivo y SHA-256 fijados independientemente para cada uno de los cuatro archivos.

La descarga sigue desde el URL raw del commit fijado. Se comprueban ambos hashes y el tamaño antes de decodificar UTF-8 o admitir líneas. Cualquier diferencia detiene la adquisición; no existe fallback que acepte contenido desconocido. El recibo del entrenador incluye el tree SHA y el nombre de la política de verificación usada.

Se añadieron pruebas para los cuatro registros de integridad inmutables. Este cambio elimina la consulta REST que produjo HTTP 403, pero **todavía no demuestra que la descarga raw de CI ni el entrenamiento v5 hayan terminado**.

- Importador con manifiesto local: `1572eb07d9849797099a11b2083e43ced04a3a98`.
- Prueba del manifiesto de hashes: `38a2e3f8d612b04ff42f0a9a6431934d2e18afab`.
- Recibo del trainer con tree SHA y estrategia de integridad: `a3ad8cd9bbabe0a7a9360a162c06454a7c1e4704`.

El smoke se activa por cambios en el trainer y el modelo de caracteres; el commit del trainer `a3ad8cd` vuelve a poner en marcha esa prueba con el importador actualizado. La prueba debe terminar antes de aceptar cualquier métrica v5.


## 8. Resultado de la primera ejecución con descarga sin API y candidato v5

El smoke [#48975508167](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48975508167) terminó **success** con la descarga del commit fijado y el manifiesto de integridad. El entrenamiento procesó 15.129 documentos train-only y 94.175 muestras para el candidato de referencia seleccionado. La adquisición volvió a admitir 13.607 documentos IndicCorp (3.332 bn, 3.730 hi, 3.606 ta, 2.939 ur).

### Candidato de referencia seleccionado en esa ejecución

- Estrategia: `deterministic-round-robin-by-locale-and-source-with-per-locale-ceiling-v2`.
- Muestras totales: 94.175.
- Muestras IndicCorp en LM de caracteres: **232** (58 por idioma).
- Held-out, 5.000 objetivos: CE 3,581730; PPL 35,93565; exactitud 19,84 %; bits/byte 3,106495.
- Ablación emparejada al excluir IndicCorp: añadir IndicCorp empeoró la CE en **0,004571** y los bits/byte en **0,003964**. La macro CE de los cuatro idiomas objetivo retrocedió 0,010653; 49/97 variantes mejoraron y 48/97 empeoraron.

### Candidato experimental v1.0/v5

- Presupuesto por idioma igualado al menor volumen disponible: 1.984 muestras por cada idioma base, 59.520 en total.
- Familias de procedencia: 3.968 muestras `licensed-external` y 55.552 `project-original`; 992 muestras IndicCorp por cada uno de bn, hi, ta y ur.
- Calibración macro CE: 3,648703 frente a 3,498336 del candidato v0.5.
- Held-out, 5.000 objetivos: CE **3,701157**, PPL 40,49412, exactitud 15,86 %, bits/byte 3,210076.
- Frente al candidato v0.5, la CE retenida fue 0,119427 peor y la exactitud fue 4,98 puntos porcentuales menor.

El aumento de consumo IndicCorp no compensó la pérdida de 34.655 muestras de entrenamiento frente al v0.5. El candidato v1.0 queda rechazado para selección y producción; se conserva únicamente como ablación documentada.

### BPE-MLP y Transformer

Ambos modelos consumieron 48.000 muestras, con 3.200 muestras IndicCorp cada uno (800 por idioma objetivo) y 44.800 de la familia original. Ambos recibos indican balance de familias activo y las estrategias BPE v4 agrupadas por idioma base y variantes.

### Siguiente ajuste: v1.1/v6

La pérdida de muestras de v1.0 se debía a que el muestreador cortaba todos los idiomas al mínimo disponible de 1.984. La versión v1.1/v6 mantiene un tope por idioma de 3.200 y un máximo global de 96.000, pero selecciona todas las muestras disponibles de cada idioma hasta ese tope; no reduce a los 29 restantes al mínimo del idioma con menos datos.

La nueva prueba sintética usa dos idiomas con volumen suficiente y uno con siete muestras: exige conservar 50, 50 y 7 respectivamente (107 totales), en lugar de truncar los tres idiomas a siete (21 totales). CI y el siguiente smoke deben validar que v1.1/v6 mantiene el equilibrio de familias, cubre las 30 lenguas y mejora la utilización sin empeorar el conjunto retenido. **No se declara una mejora de v1.1/v6 hasta recibir ese nuevo resultado.**


## 9. Resultado medido del candidato v1.1/v6 y siguiente prueba arquitectónica

El workflow DATA-30 [#48977042694](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48977042694), sobre el commit `f55a8df6373903ae6d08b5a0f4b92d5c3fc5910d`, terminó correctamente y contiene el recibo completo de los candidatos externos, incluido v1.1/v6. El resumen corto del workflow enumera únicamente los dos candidatos de referencia; el recibo completo `externalFeedCandidateModels` es el que contiene la evaluación v6.

### Consumo comprobado

- Documentos de entrenamiento admitidos en el run: **15.129**, incluidos **13.607 documentos IndicCorpV2** train-only (bn 3.332; hi 3.730; ta 3.606; ur 2.939).
- Candidato v1.1/v6: **81.441 muestras reales** consumidas por el optimizador; 77.345 `project-original` y 4.096 `licensed-external`.
- Las muestras IndicCorp se distribuyeron como 1.024 por idioma: bn 1.024, hi 1.024, ta 1.024 y ur 1.024.
- El recibo verificó ambas familias en cuatro pares de etiqueta base/variante. No se infirió cobertura de variantes regionales a partir de IndicCorp.

### Calibración y evaluación independiente

| Métrica | Referencia v0.5 | Candidato v1.1/v6 |
|---|---:|---:|
| Muestras de entrenamiento | 94.175 | 81.441 |
| Macro CE de calibración (30 idiomas + 97 variantes) | 3,498336 | 3,488173 |
| CE held-out (5.000 objetivos) | 3,581730 | 3,586682 |
| Perplejidad held-out | 35,935655 | 36,114061 |
| Exactitud siguiente carácter | 19,84 % | 17,90 % |
| Bits por byte | 3,106495 | 3,110790 |

El v6 mejoró la macro CE de calibración en aproximadamente 0,010163. En el test independiente, sin embargo, la CE global empeoró 0,004952, la perplejidad subió 0,178406, la exactitud cayó 1,94 puntos porcentuales y los bits por byte empeoraron 0,004295. La macro CE por idioma base fue mejor (3,447044 frente a 3,465466), pero la macro CE por variante empeoró (3,561403 frente a 3,553764). No es una mejora general.

### Puerta de robustez: rechazada

- 13 de 97 variantes superaron el umbral de regresión individual de 0,02 frente a la referencia (13,40 %, dentro del máximo del 20 %).
- El peor delta individual fue **+0,258713 CE**, por encima del máximo permitido de +0,25.
- El peor decil mejoró de 6,577817 a 6,560114 y la variación de exactitud macro de calibración fue −0,003138, dentro de su umbral.
- Aun así, fallar el límite de una sola variante invalida la elegibilidad robusta. El candidato v1.1/v6 queda **rechazado para selección y producción**; se mantiene como ablación experimental. La ablación de fuente IndicCorp registrada en la sección 8 corresponde al candidato seleccionado v0.5, no es una ablación emparejada de v6.

### Corrección de cobertura del experimento arquitectónico

La revisión del entrenador detectó que `expanded-external-feed-capacity-v0.7` solo se añadía cuando había Tatoeba, otro paquete externo o MOT; omitía una ejecución que solo tuviera IndicCorp. Se corrigió el predicado para incluir las cuatro familias de entrada, mediante `2/scripts/neural-training-candidate-policy.mjs`, y se añadieron pruebas para cada fuente, ausencia de fuentes y colecciones mal formadas.

- Commit del cambio del entrenador: `0c09ce7ad4a580a4d990115db315498e6e8d7373`.
- Prueba unitaria aislada: **3 aprobadas, 0 fallidas** (`node --test` sobre la función de política).
- Workflow de humo DATA-30 [#48993453939](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48993453939): **SUCCESS**; job de entrenamiento y verificación completado. Commit probado: `0c09ce7ad4a580a4d990115db315498e6e8d7373`.
- El recibo completo confirmó que el candidato `expanded-external-feed-capacity-v0.7` se entrenó; no basta con el resumen corto del workflow, que solo enumera v0.5/v0.3.
- v0.7 y v0.5 consumieron exactamente **94.175 muestras**, con la misma distribución por fuente: **93.943** `project-original` y **232** `licensed-external` (58 IndicCorp por cada uno de bn, hi, ta, ur). Por ello, la comparación no se debe a aumentar el número de muestras.
- Ambos recibos se evaluaron en los mismos **5.000 objetivos held-out** (8.317 bytes objetivo; 40 objetivos fuera de vocabulario).

### Comparación emparejada de capacidad: v0.5 → v0.7

| Métrica | v0.5 | v0.7 |
|---|---:|---:|
| Muestras de entrenamiento | 94.175 | 94.175 |
| Macro CE de calibración (30 idiomas + 97 variantes) | 3,498336 | **3,348159** |
| Macro exactitud siguiente carácter (calibración) | 18,79 % | **20,21 %** |
| CE held-out (5.000 objetivos) | 3,581730 | **3,454820** |
| Perplejidad held-out | 35,935655 | **31,652594** |
| Exactitud siguiente carácter held-out | 19,84 % | **20,62 %** |
| Bits por byte held-out | 3,106495 | **2,996424** |
| Macro CE por idioma base (30 grupos) | 3,465466 | **3,339653** |
| Macro CE por variante (97 grupos) | 3,553764 | **3,448638** |

El cambio redujo la CE held-out en **0,126910 (3,54 %)**, la perplejidad en **11,92 %**, y los bits por byte en **0,110071 (3,54 %)**; la exactitud held-out aumentó **0,78 puntos porcentuales**. La macro CE mejoró tanto en los 30 grupos base (−0,125813) como en los 97 grupos de variantes (−0,105126).

### Puerta de robustez y alcance

- Variantes con regresión individual sobre el umbral: **1/97 (1,03 %)**.
- Peor regresión individual: **+0,060219 CE**, por debajo del máximo +0,25.
- Peor decil de CE: **6,000976**, frente a 6,577817 de la referencia.
- Delta de macro exactitud siguiente carácter en calibración: **+0,030265**.
- `robustEligible=true`; las 97 variantes se evaluaron y el smoke verificó generación en los 30 idiomas base.

Esta es una **mejora experimental de la configuración de capacidad**, no una declaración de calidad humana ni de producción: el recibo general mantiene `productionEligible=false`, `humanGold=false` y texto bruto no publicado. La CI de esta ruta tampoco sustituye la evaluación independiente de los modelos auxiliares BPE ni convierte la métrica de siguiente carácter en prueba de comprensión narrativa.

### Qué demuestra y qué no demuestra IndicCorp

El candidato v0.7 usa el mismo volumen IndicCorp de v0.5: 232 muestras en el LM de caracteres (58 por cada idioma bn/hi/ta/ur). La admisión documental de IndicCorp sigue siendo 13.607 documentos train-only, pero **no** se debe confundir ese inventario con muestras efectivamente consumidas por cada arquitectura.

La ablación de fuente de esta ejecución continúa siendo mixta: la métrica por idioma empeoró al incluir IndicCorp en bengalí (delta CE −0,162445) e hindi (−0,094621), mientras mejoró en tamil (+0,155658) y urdu (+0,181386). Por ello, la mejora v0.7 se atribuye al cambio de capacidad sobre la mezcla emparejada; no prueba que añadir IndicCorp, por sí solo, mejore los cuatro idiomas. Sigue siendo necesario aumentar los ejemplos externos útiles de bn/hi/ta/ur y evaluar cada idioma por separado.



## 11. Coste de adquisición MOT y desacoplamiento del smoke base

MOT v1.11 contiene nueve archivos de release con tamaño total comprimido aproximado de **2,8 GB**. El importador verifica SHA-256 y metadatos fijados de cada archivo completo antes de admitir artículos: no basta con descargar una muestra de 512 artículos, porque el checksum y la procedencia se validan a nivel del archivo de origen. Por ello, incluir MOT automáticamente en cada smoke exclusivo de IndicCorp genera trabajo repetido de red, hash y extracción que no es necesario para comprobar el entrenamiento CC0 de IndicCorp.

- Se probó una activación automática MOT al detectar IndicCorp, manteniendo la admisión opcional y fail-open.
- La ejecución [#48994778130](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48994778130) terminó **SUCCESS**, pero la puerta opcional MOT informó `unsafe-archive-or-layout`: `motPreparedDocuments=0`, `motValidArticleDocumentsAvailable=0`, `motTrainingDocuments=0`. El LM continuó con IndicCorp; ningún documento MOT llegó al optimizador.
- En esa misma ejecución IndicCorp aportó 13.607 documentos train-only al lote de adquisición; el recibo del optimizador mostró 232 muestras del LM de caracteres y 3.200 muestras para cada uno de los dos modelos subléxicos. La lista `trainOnlyExternalSources` solo incluyó IndicCorp.
- Se desacopló MOT del smoke IndicCorp-only. Ahora el barrido MOT opcional se activa cuando ya existe un paquete narrativo externo aprobado; también puede solicitarse expresamente con `DATA30_INCLUDE_MOT_TRAINING=true`, que convierte su admisión en requerida para esa ejecución.
- Commit de desacoplamiento: `a1e175ef9068d67c07d303351a06ecbef0ea9de0`.
- La adquisición MOT sigue condicionada a los nueve assets fijados, SHA-256 exacto, CC BY 4.0, artículos, idioma de sitio exacto, URL HTTPS, deduplicación, train-only y separación de calibration/test. No se publican textos fuente ni datos personales.
- Esta decisión evita repetir una descarga pesada en los smokes ordinarios; **no** significa que MOT haya sido incorporado al LM ni que su corpus esté ya disponible en el optimizador.



## 12. Ablación de IndicCorp en el smoke completado #48994778130

El recibo de la ejecución [#48994778130](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48994778130) incluye una ablación que mantiene los hiperparámetros seleccionados de v0.7 y el test reservado idéntico (5.000 objetivos). Compara el mismo candidato con IndicCorp activo frente a una reconstrucción del lote sin IndicCorp:

| Métrica held-out | Sin IndicCorp | Con IndicCorp |
|---|---:|---:|
| Muestras evaluadas | 5.000 | 5.000 |
| Entropía cruzada | 3,467106 | **3,454820** |
| Perplejidad | 32,043859 | **31,652594** |
| Exactitud siguiente carácter | 19,04 % | **20,62 %** |
| Bits por byte | 3,007079 | **2,996424** |

La diferencia global es favorable al feed CC0: CE −0,012285, BPB −0,010655 y exactitud +1,58 puntos porcentuales. No obstante, **no es una mejora uniforme**:
- Por idioma de IndicCorp: bengalí −0,162445 CE de mejora (empeora), hindi −0,094621 (empeora), tamil +0,155658 (mejora) y urdu +0,181386 (mejora).
- En las cuatro lenguas objetivo en conjunto, la macro CE mejoró 0,019995; en la macro de los 30 idiomas empeoró 0,021735.
- Solo 41 de 97 variantes mejoraron su CE en la ablación y 56 empeoraron.

Conclusión: IndicCorp aporta una ganancia global pequeña y medible al test del candidato v0.7, pero su distribución/estilo actual perjudica bengalí e hindi y algunas variantes. No se debe aumentar su peso a ciegas. El siguiente experimento de muestreo debe preservar el rendimiento base y buscar ganancias por idioma, en particular bn/hi, mediante fuentes adicionales o mezclas que no desplacen el corpus original.



## 13. Evaluación del modelo autoregresivo BPE (MLP frente a Transformer)

En el mismo run #48994778130 se entrenaron y compararon dos arquitecturas subléxicas autoregresivas con una partición de muestras común. No se usaron datos de test para elegir el Transformer.

### Consumo real y balance

- Ambos modelos consumieron **48.000 muestras** y **3.378 documentos**.
- La mezcla fue **44.800** muestras de originales del proyecto y **3.200** de IndicCorp CC0.
- Cada uno de los 30 idiomas base aportó exactamente **1.600 muestras**.
- IndicCorp aportó **800 muestras por idioma**: bengalí, hindi, tamil y urdu.
- Los 97 grupos de variantes tuvieron al menos 53 muestras de calibración (mediana 64; mínimo requerido 32).
- El tokenizador experimental BPE v0.3.0 tuvo **0 fallos de reconstrucción** en el test reservado.
- Cada arquitectura completó generación en los 30 idiomas.

### Test independiente (3.840 objetivos, 8.097 bytes)

| Métrica | BPE-MLP | BPE-Transformer |
|---|---:|---:|
| Entropía cruzada | 5,097169 | **4,633782** |
| Perplejidad | 163,5583 | **102,9025** |
| Exactitud del siguiente token | 5,3385 % | **6,5365 %** |
| Bits por byte | 3,487472 | **3,170423** |
| Objetivos OOV | 0 | 0 |

La selección por calibración favoreció al Transformer: macro CE de 30 idiomas 4,635161 y de 97 variantes 4,774463. La puerta de robustez en calibración frente al BPE-MLP registró **4/97 variantes** con regresión superior a 0,02 (4,12 %), peor regresión +0,094856 y peor decil CE 6,992706 frente a 7,696989 del baseline; `robustEligible=true`. El test independiente confirmó mejor CE, perplejidad, exactitud y BPB globales.

El modelo y el tokenizador permanecen experimentales (`selectedForProduction=false`). Las métricas globales del test no sustituyen una evaluación semántica ni prueban comprensión de textos largos.



## 14. Experimento emparejado de capacidad v0.9 (sin resultados aún)

Se añadió `family-balanced-external-feed-capacity-v0.9` para probar si el modelo de mayor capacidad puede aprovechar la mezcla family-balanced v1.1 sin repetir la regresión global de v1.1.

- v0.9 conserva exactamente el presupuesto, semilla, épocas, tasa de aprendizaje, tokenizer, distribución por fuente, locale y fuente/locale del candidato v1.1.
- La única diferencia experimental prevista es la capacidad: embeddings 16 y capa oculta 32, en lugar de 8/16.
- La nueva función `hasSameNeuralTrainingSampleDistribution` rechaza la comparación si difiere cualquier recuento de muestras, fuente o locale; hay tests positivos y negativos.
- Commits: helper `b212bd61d551c4edf8693888942e212b1bf5ee1f`, tests `ff3ae8731089ddce45d246f9d701a6c04749c3fe`, candidato `f2f0a406b110b17fe8126f78adb9a871219b7cbb`.
- Workflow disparado: [#48996613894](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48996613894), en cola al documentar esta revisión.

**No existe todavía una métrica de v0.9**. Se aceptará solo si la paridad exacta de muestras queda verificada, el test held-out mejora y la puerta de robustez de 30 idiomas/97 variantes se mantiene.

