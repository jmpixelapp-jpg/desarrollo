# DATA-30 — estado verificable de entrenamiento y prioridades inmediatas

**Fecha de corte:** 2026-12-10  
**Ámbito de cambios:** exclusivamente `2/`  
**Rama de trabajo:** `data30/estado-entrenamiento-2026-12-10`  
**Objetivo:** consolidar evidencia reproducible reciente y evitar que los indicadores de adquisición se confundan con aprendizaje o comprensión.

## Ejecuciones verificadas

| Ejecución | Resultado confirmado | Qué demuestra | Qué no demuestra |
|---|---|---|---|
| [48464778005](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48464778005) | success | Gate de derechos por obra, adquisición Tatoeba CC0 + Wikisource revisado, preparación privada, entrenamiento de caracteres y candidatos BPE/Transformer, evaluación y limpieza de staging/checkpoints. | No certifica revisión jurídica independiente, calidad lingüística humana ni comprensión. |
| [48465667278](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48465667278) | success | Smoke DATA-77-only: entrenamiento de candidatos, calibración/test, cobertura 30 idiomas/97 variantes y generación mecánica. | No contiene Tatoeba/Wikisource; no es evidencia de entrenamiento externo. |
| [48466070132](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48466070132) | success | Build independiente de Área 2, auditorías de corpus y suite de pruebas de Área 2 e integración narrativa. | No convierte las etiquetas débiles en gold humano. |
| [48466070179](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48466070179) | success | Build, auditorías y suites de las áreas 1, 2 y 3 en el contrato de integración. | No autoriza cambios en las otras carpetas desde esta tarea. |

## Evidencia de adquisición y uso externo

La ejecución 48464778005 confirmó:

- 457 documentos originales DATA-30 usados para entrenamiento.
- 86.954 frases Tatoeba con licencia CC0-1.0 fijadas a una versión concreta.
- 1.436 documentos únicos de Wikisource con revisión de derechos por obra y de la licencia de transcripción.
- 88.847 documentos/frases en el conjunto de origen de entrenamiento.
- El conjunto externo aporta cobertura de 30 idiomas base combinando Tatoeba y Wikisource; Tatoeba aporta 20 y Wikisource 30.
- Los textos externos se mantuvieron en train-only. No se contabilizan como evaluación retenida.
- Los artefactos privados y textos fuente se eliminaron al terminar el workflow.

En el modelo generativo de caracteres participaron 10.023 muestras: 7.795 originales, 659 Tatoeba y 1.569 Wikisource. La evaluación retenida reportó cross-entropy 4,1957, perplejidad 66,40 y exactitud de siguiente carácter 18,84 %. La exactitud macro fue 17,53 % por idioma y 19,20 % por variante.

Estos números son evidencia de ejecución y predicción de siguiente carácter; no equivalen a fluidez ni comprensión.

## Comparación BPE y Transformer con datos externos

Los dos candidatos recibieron el mismo presupuesto de 2.364 muestras, con distribución idéntica por origen:

- 1.440 muestras originales DATA-30.
- 335 muestras Tatoeba CC0.
- 589 muestras Wikisource.

| Métrica retenida | BPE-MLP | Transformer causal pequeño |
|---|---:|---:|
| Cross-entropy | 6,5191 | 6,4692 |
| Perplejidad | 677,96 | 644,96 |
| Exactitud siguiente token | 3,57 % | 1,28 % |
| Cross-entropy macro de calibración | 6,5401 | 6,4951 |

Aunque el Transformer tuvo menor cross-entropy media, empeoró más de 0,02 en 32 de 97 variantes y tuvo una regresión máxima de 0,589 frente al BPE-MLP. La compuerta robusta lo rechazó. Se conserva BPE-MLP como candidato experimental seleccionado dentro de la familia BPE, no como ganador frente al modelo de caracteres ni como modelo apto para producción.

Las pérdidas y perplejidades de modelos de caracteres y BPE tienen unidades objetivo diferentes. No deben compararse directamente como si predijeran el mismo alfabeto. La siguiente comparación entre arquitecturas debe incluir una métrica normalizada por bytes UTF-8 o bits por byte sobre exactamente los mismos textos y posiciones evaluables.

## Problemas técnicos que siguen abiertos

1. **Cobertura desigual de corpus externos:** la cantidad bruta de documentos sigue concentrada en unos pocos idiomas. El muestreo balanceado reduce el dominio durante el entrenamiento, pero no reemplaza la adquisición de obras diversas para los idiomas de baja cobertura.
2. **Variantes regionales:** la cobertura de 97 etiquetas exactas procede principalmente del corpus original del proyecto. No se debe atribuir 97/97 al corpus externo ni inferir etiquetas regionales desde textos etiquetados solo con idioma base.
3. **Tokenizador:** la asignación por escritura redujo fallback en chino/japonés en algunos experimentos, pero empeoró coreano en las políticas v2/v3. La política debe seguir siendo experimental hasta mejorar CJK sin perjudicar las demás escrituras.
4. **Modelo BPE:** BPE-MLP y Transformer ya consumen IDs subléxicos y reciben corpus externos, pero su exactitud siguiente token sigue baja. El Transformer no pasa todavía el gate por variante.
5. **Comprensión narrativa:** las anotaciones externas son weak-label y train-only. Los resultados de character, memory, causal y coherence siguen débiles; no hay evaluación narrativa externa independiente ni gold humano suficiente.
6. **Métrica comparable:** cross-entropy por carácter y por token no es directamente comparable. Incorporar bits por byte UTF-8, junto a las métricas nativas, antes de decidir entre familias de tokenización.

## Próximas acciones priorizadas

1. Mantener el baseline de caracteres intacto y ejecutar experimentos de BPE/Transformer con muestras, semilla, particiones y fuentes idénticas.
2. Añadir evaluación comparable en bits por byte UTF-8, además de cross-entropy/perplejidad nativas y exactitud por unidad.
3. Auditar por idioma y variante: muestras train, documentos independientes, fuentes, tokens/bytes, fallback, pérdida y exactitud. Publicar mínimos y macro-promedios, no solo totales.
4. Aumentar la adquisición autorizada para persa, tamil, coreano, chino, japonés, tailandés, hindi y hebreo. Mantener licencia, procedencia, versión y SHA-256 por obra/documento.
5. Evaluar nuevas fuentes, como Multilingual Open Text, primero mediante adaptador y auditoría de licencia/atribución CC BY 4.0; no incorporarlas como CC0 ni declararlas adquiridas antes de un recibo verificable.
6. Mantener separados los splits por obra: ninguna obra puede aparecer en más de una partición. Los corpus externos aprobados para entrenamiento permanecen train-only salvo que exista una partición independiente explícita.
7. Conservar el mejor checkpoint solo mediante selección sobre calibration y compuertas de no regresión por variante. El test reservado no participa en selección.
8. Añadir pruebas narrativas por documento para referencias, personajes, eventos, temporalidad y causalidad; declarar su naturaleza weak-label o gold de forma explícita.

## Criterios de aceptación

- [ ] 30 idiomas y 97 variantes con métricas finitas y muestras positivas en cada split requerido.
- [ ] Muestreo de entrenamiento balanceado por idioma, variante y fuente; distribución registrada y reproducible.
- [ ] Mejora de bits por byte y de métricas nativas, sin regresiones inadmisibles en idiomas/variantes.
- [ ] Transformer comparado con BPE-MLP y baseline bajo presupuesto equivalente.
- [ ] Evidencia de entrenamiento externo conciliada con derechos, versión, procedencia y hashes.
- [ ] Suite de Área 2 y workflows smoke/integración aprobados en el commit candidato.
- [ ] Sin afirmaciones de comprensión ni promoción a producción basadas únicamente en generación o etiquetas débiles.

## Nota de integridad

Este documento consolida resultados de workflows ya completados. No afirma que se haya ejecutado localmente el entrenamiento desde esta sesión, ni que se hayan descargado aquí los corpus privados. Las ejecuciones y sus informes agregados son la evidencia de ejecución. No se modifican archivos fuera de `2/`.


## Corrección de entrenamiento aplicada en PR #672

Se encontró y corrigió un defecto en el generador de muestras autoregresivas de caracteres y BPE: las posiciones de predicción se distribuían sobre `length` en vez de `length + 1`. En documentos cortos esto podía repetir posiciones y omitir el objetivo EOS (fin de documento). El modelo perdía ejemplos de cierre de secuencia y el muestreo no recorría correctamente todos los puntos posibles.

La corrección distribuye las posiciones sobre el intervalo completo, incluido EOS, en ambos modelos. Se añadió una prueba de regresión con un documento corto. La validación automática está ejecutándose en el PR [#672](https://github.com/jmpixelapp-jpg/desarrollo/pull/672); no se debe considerar aprobada hasta que los workflows terminen en verde.

**Límite del cambio:** no añade datos ni afirma una mejora de calidad por sí mismo. Corrige el conjunto de objetivos disponibles para el entrenamiento; la mejora en pérdida/perplejidad y generalización debe medirse con una nueva ejecución completa y splits intactos.

## Validación posterior de la corrección EOS — commit 323147d

La ejecución [48502711770](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48502711770) terminó en **success** sobre el commit `323147d1d3aaee21aafe545e700502f9f5d7af23`. El job completó instalación, build de contratos, entrenamiento smoke de ambos candidatos autoregresivos sobre DATA-77, comprobaciones de calibración/evaluación retenida/generación en 30 idiomas y eliminación de artefactos privados.

La ejecución [48502712834](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48502712834) también terminó en **success** para el baseline multitarea DATA-77. Es una comprobación de integración de referencia, no entrenamiento con Tatoeba/Wikisource ni evidencia de comprensión gold.

En el último chequeo, [48502711783](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48502711783) seguía ejecutando la integración narrativa Área 2–3 y [48502711797](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48502711797) permanecía pendiente. El PR #672 sigue abierto como borrador y no está fusionado.

**Separación de evidencias:** el entrenamiento externo Tatoeba/Wikisource corresponde a la ejecución anterior [48464778005](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48464778005). No se atribuye corpus externo al smoke DATA-77 ni se afirma que la corrección EOS haya mejorado métricas hasta ejecutar una evaluación externa posterior con los mismos splits y presupuesto.


## 2026-12-10 — ampliación de muestreo externo y presupuesto por variante

Se ajustó el adaptador de Tatoeba CC0 para extraer hasta 8 posiciones de entrenamiento por frase, en lugar de 2. La muestra sigue siendo determinista, train-only y sometida al reparto por fuente dentro de cada par idioma-variante; el límite de cada documento y la cuota de cada locale siguen impidiendo que un idioma o una fuente monopolice el entrenamiento.

Se amplió el presupuesto de los dos candidatos ya contemplados por el contrato CI: hasta 24.000 muestras y cuota máxima de 256 por par idioma-variante (antes 16.000 y 128). Se mantuvieron exactamente dos candidatos porque el workflow de smoke valida ese contrato. La selección sigue dependiendo de calibración, comparación por variante y los mismos límites de regresión; ampliar el presupuesto no convierte automáticamente al candidato en ganador ni en modelo de producción.

Se añadió una prueba que verifica que el presupuesto ampliado de una frase Tatoeba se respeta y contabiliza como ocho muestras. La validación CI del cambio está pendiente; no se atribuye todavía mejora de pérdida, perplejidad o exactitud. La siguiente comprobación es ejecutar los tres candidatos con la adquisición externa autorizada y comparar los resultados por 30 idiomas y 97 variantes.


### Corrección del fallo de CI

La primera ejecución del nuevo cambio entrenó ambos modelos, produjo calibración para 30 idiomas y 97 variantes y generó texto para los 30 idiomas, pero falló en el paso de verificación porque el workflow de smoke exige exactamente dos candidatos y el cambio anterior había añadido un tercero. Se corrigió dentro de `2/`: se conservaron los dos candidatos exigidos y se amplió el presupuesto de ambos a 24.000 muestras/256 por locale. La ampliación de Tatoeba a ocho posiciones por frase y su prueba de regresión se mantienen. El siguiente run debe confirmar que el contrato de CI vuelve a pasar; no se atribuye mejora de métricas hasta la comparación retenida.


## Diagnóstico adicional de cobertura Unicode

El log del smoke test anterior confirmó generación para los 30 idiomas y evaluación para 97 variantes, pero también mostró una debilidad clara de cobertura de caracteres chinos en el vocabulario: en varias variantes chinas la cobertura de puntos de código observada estuvo aproximadamente entre 74% y 86%, con cobertura de caracteres únicos más baja. No es un indicador de comprensión, pero sí identifica pérdida de representación antes de entrenar.

Se amplió el límite de vocabulario de los dos candidatos de 2.048 a 4.096 unidades Unicode para dar más espacio a escrituras de alta diversidad, especialmente chino simplificado y tradicional. Se mantienen el reparto por locale, los límites de muestras y la evaluación retenida. La nueva cobertura debe medirse en CI; no se presume que el aumento del vocabulario mejore por sí solo la pérdida ni la generación.


### Corrección adicional de prueba unitaria

La suite completa de Folder 2 detectó que la nueva prueba de muestreo usaba `maxSamples: 32`, por debajo del mínimo contractual de 100 del entrenador. El error estaba en la configuración de la prueba, no en el muestreador. Se ajustó a 100 manteniendo la expectativa de ocho muestras efectivas para la frase externa. La siguiente ejecución debe confirmar la suite completa y el smoke autoregresivo con el contrato de dos candidatos.


### Ajuste de la prueba de muestreo de frases cortas

La segunda ejecución integral reveló que la prueba intentaba entrenar un modelo completo con solo ocho muestras, cuando el entrenador exige al menos 100 contextos. El objetivo de la prueba era verificar el adaptador de muestreo, no entrenar con un único ejemplo. Se corrigió para probar directamente `makeNeuralCharacterSamples`: comprueba ocho posiciones, inclusión de EOS y conservación de la procedencia Tatoeba. Así se valida el comportamiento real del muestreador sin contradecir el mínimo de datos requerido por el entrenador.


## Validación posterior a las correcciones — 2026-12-10

- Run DATA-30 autoregressive smoke `48505099343`: SUCCESS.
- Run COMPRENSIÓN-30 DATA-77 baseline `48505099497`: SUCCESS.
- Run integración Área 2–3 `48505077479`: SUCCESS; la suite de Folder 2 terminó con 1.444 pruebas aprobadas y 0 fallidas.
- La ejecución smoke usó el corpus original DATA-77: 457 documentos, 30 idiomas y 97 variantes; vocabulario máximo 4.096, presupuesto máximo 24.000 muestras y cuota máxima 256 por locale. El candidato seleccionado fue baseline-v0.2, con calibración macro cross-entropy 4,0571 y exactitud de siguiente carácter 17,72%; evaluación retenida general: cross-entropy 4,2438, perplexity 69,67 y exactitud 16,18% sobre 5.000 muestras.
- Importante: este smoke reporta `externalTrainingExamples: 0`; valida el código y el entrenamiento con datos propios, no una nueva ronda externa. La ejecución externa histórica `48464778005` sí incorporó Tatoeba CC0 y Wikisource; aún falta repetirla después de los cambios EOS y del presupuesto ampliado. El workflow externo requiere ejecución en `main`/dispatch y no se ha simulado desde esta rama.
- El smoke confirma ejecución técnica y generación en 30 idiomas; no demuestra comprensión, calidad humana ni aptitud de producción. El modelo permanece `productionEligible: false`.

El cambio de prueba quedó corregido en el límite adecuado: ocho muestras y EOS se verifican directamente en el muestreador, sin pretender entrenar un modelo con solo ocho ejemplos.


## Diagnóstico de vocabulario y selección de candidato — smoke 48505591102

La ejecución DATA-77-only más reciente comparó los dos candidatos con idénticos documentos y particiones:

| Candidato | CE macro calibración | Exactitud macro siguiente carácter | Gate robusto |
|---|---:|---:|---|
| baseline-v0.2 (2 épocas, LR 0,035) | 4,0571 | 17,72 % | Aprobado |
| lower-rate-third-epoch-v0.4 (3 épocas, LR 0,025) | 4,0704 | 15,02 % | Rechazado |

El candidato de tres épocas empeoró 41 de 97 variantes (42,27 %) y su regresión máxima fue 0,2543, por encima del límite 0,25. Se mantuvo baseline-v0.2. En el test retenido general del candidato elegido: CE 4,2438, perplejidad 69,67 y exactitud 16,18 % sobre 5.000 muestras. La macro de test fue CE 4,2337 / exactitud 15,65 % para idiomas y CE 4,2422 / exactitud 15,24 % para variantes. El smoke sigue siendo DATA-77-only: 457 documentos originales, cero ejemplos externos y no es una nueva ronda de entrenamiento Tatoeba/Wikisource.

El diagnóstico Unicode identificó la principal carencia del modelo de caracteres en chino: 79,46 % de cobertura de puntos de código, pero solo 42,63 % de cobertura de caracteres únicos en el conjunto retenido (602 de 1.412). En contraste, Tamil alcanzó 99,95 % de cobertura de puntos de código y 96,67 % de caracteres únicos. Esta diferencia no se debe ocultar con la cobertura agregada.

### Experimento de vocabulario y decisión

Se probó temporalmente un límite de 8.192 unidades, pero el smoke demostró que el vocabulario real seguía teniendo solo 1.629 unidades y que la cobertura china no cambiaba. El cambio se revirtió y se conserva el límite de 4.096, con prueba de capacidad correspondiente. La evidencia indica que se necesita ampliar la exposición a caracteres chinos en los documentos train mediante fuentes autorizadas; aumentar el límite del modelo no resuelve la ausencia de ejemplos.


### Resultado del experimento 8.192 y corrección de rumbo

El smoke `48509448129` pasó con el límite de 8.192, pero el informe mostró que el vocabulario real contenía solo 1.629 unidades (1.626 caracteres observados más tres tokens reservados). Las métricas y la cobertura china permanecieron idénticas: 602/1.412 caracteres únicos (42,63 %). Por tanto, el límite superior no era el cuello de botella: faltan ejemplos de esos caracteres en el corpus de entrenamiento original. Se revirtió el límite a 4.096 para evitar ampliar coste de cómputo sin beneficio y se mantiene la prueba de capacidad 4.096.

La corrección prioritaria es aportar más texto externo train-only en chino y otras escrituras de baja cobertura, y verificar la contribución real por fuente y locale. No se debe intentar resolver una carencia de datos aumentando el tamaño del vocabulario vacío.


## Confirmación final del límite de vocabulario y estado de CI

El smoke `48509902822` volvió a pasar tras revertir el experimento de 8.192. Se confirmó el tamaño real del vocabulario: 1.629 unidades. La evaluación retenida permaneció en CE 4,2438, perplejidad 69,67 y exactitud 16,18 % sobre 5.000 objetivos. Esto confirma que aumentar el límite de 4.096 a 8.192 no cambia el vocabulario efectivo ni la cobertura de chino; el problema es la escasez de caracteres observados en el particionado train original, no el límite de capacidad. Se conserva el límite 4.096.

El último smoke de la rama mantiene `externalTrainingExamples: 0`. La ejecución real con Tatoeba/Wikisource sigue siendo la referencia histórica `48464778005`; debe repetirse con los cambios nuevos en el workflow de `main`. El workflow externo no se activa en esta rama y el PR #672 permanece draft. No se han cambiado archivos fuera de `2/` ni se ha integrado el PR.

## 2026-12-10 — corrección EOS integrada y nueva ejecución en main

- PR [#672](https://github.com/jmpixelapp-jpg/desarrollo/pull/672) se integró en `main` mediante squash: commit `a087ddc119876cdb93ee2b8877f4cbbf2ca9a09e`.
- La corrección distribuye posiciones de muestreo autoregresivo sobre `length + 1`, incluyendo el objetivo EOS, tanto en el modelo de caracteres como en el subléxico BPE. Añade regresión para documentos cortos. No modifica licencias, procedencia ni los splits train/calibration/test.
- Smoke posterior [48526449187](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48526449187): **success**. Entrenó y evaluó los candidatos con 457 documentos originales; 30 idiomas base y 97 etiquetas exactas; generación mecánica comprobada en 30/30 idiomas. Este smoke declara explícitamente `externalTrainingExamples=0`; no se atribuye entrenamiento externo a esta ejecución.
- Métricas del candidato de caracteres en test retenido: cross-entropy 4,2438, perplejidad 69,67 y exactitud de siguiente carácter 16,18 %. Macro: CE 4,2337 / exactitud 15,65 % por idioma y CE 4,2422 / exactitud 15,24 % por variante. El candidato BPE de este smoke obtuvo macro CE 4,0704 y exactitud 15,02 % por idioma en calibración; no se presenta como mejora del modelo de caracteres.
- Se activaron en paralelo tras el merge: [entrenamiento externo autorizado #48526449121](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48526449121), [suite Área 2 e integración narrativa #48526449196](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48526449196) y [validación transversal #48526449111](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48526449111).
- En el último chequeo, #48526449121 había superado build y gate de derechos, adquirido Tatoeba CC0 fijado y estaba adquiriendo las obras Wikisource revisadas por obra. Las otras dos ejecuciones habían superado build/auditorías previas y continuaban con sus suites. Los resultados finales quedan pendientes de sus propios estados de Actions.

**Próximo paso obligatorio:** confirmar adquisición efectiva y entrenamiento con fuentes externas en #48526449121; revisar métricas por idioma/variante y contribución por fuente. No confundir el smoke original-only con el entrenamiento externo ni promover un candidato sin pasar la evaluación retenida y los gates de no regresión.

### Actualización de CI — 2026-12-10 10:36 UTC

- [#48526449196](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48526449196) terminó **success**: build de las carpetas 2 y 3, auditoría de unión de corpus externos (30 idiomas base), preparación/auditoría de intake, calidad de corpus original, auditoría de solapamiento privado, suite de Área 2 y suite de Área 3/integración. El job terminó sin fallos.
- [#48526449111](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48526449111) seguía ejecutando la suite de Área 2 tras completar los builds independientes y las auditorías iniciales de las áreas 1, 2 y 3.
- [#48526449121](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48526449121) seguía en adquisición de las obras Wikisource tras superar build, gate de derechos y descarga/validación de Tatoeba CC0. Aún no se contabiliza entrenamiento externo hasta que termine el job y su informe concilie documentos, fuentes y métricas.

### Cierre de validaciones paralelas — 2026-12-10

- [#48526449111](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48526449111) terminó **success** después de completar las suites de las áreas 1, 2 y 3 y la validación transversal. No se registraron pasos fallidos.
- [#48526449196](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48526449196) terminó **success**; incluye auditorías de corpus externo, calidad/solapamiento y suites de Área 2 e integración narrativa.
- [#48526449187](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48526449187) terminó **success** para el smoke de modelos DATA-77-only. Se mantiene separado del entrenamiento externo.
- En [#48526449121](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48526449121), los gates de derechos, descarga fijada Tatoeba CC0 (86.954 registros/20 idiomas), adquisición Wikisource (35 páginas/30 idiomas), verificación de release/privacidad, manifiesto train-only y preparación de paquete narrativo terminaron **success**. El job está en la fase de entrenamiento autoregresivo; evaluación retenida, RNN integrado, informe agregado y borrado de temporales aún están pendientes. No se declaran pesos nuevos aceptados ni resultados finales hasta que esos pasos terminen.

## Resultado final de entrenamiento externo — ejecución #48526449121

**Estado final de Actions:** `completed / success` (2026-12-10 10:40:22 UTC). [Ejecución #48526449121](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48526449121).

### Adquisición y uso real en entrenamiento

- El modelo autoregresivo consumió 88.847 documentos: 457 del corpus original, 86.954 registros Tatoeba CC0 y 1.436 documentos únicos preparados desde Wikisource. Dos fuentes externas autorizadas participaron efectivamente.
- Muestras autoregresivas: 13.623. El modelo evaluó 5.000 muestras retenidas.
- Cobertura agregada declarada: 30 idiomas base y 97 etiquetas de variante. Esta cobertura combina los metadatos de DATA-77 con las etiquetas disponibles en los corpus; no significa que las 97 variantes tengan corpus regional independiente ni volumen equilibrado.
- Evaluación autoregresiva retenida: cross-entropy 4,4191; perplejidad 83,02; exactitud de siguiente carácter 14,52 %. Macro por idioma: CE 4,4100 / exactitud 15,42 %; macro por variante: CE 4,3665 / exactitud 15,87 %. Estos resultados son un baseline experimental, no evidencia de comprensión semántica ni de mejora frente al smoke DATA-77-only.

### RNN narrativo integrado

- Estado: `trained-calibrated-and-evaluated`, versión 0.5.0, arquitectura Elman RNN multilingüe con BPTT y ocho tareas.
- Consumió 2.465 ejemplos externos de Wikisource, derivados de 35 registros/33 obras y distribuidos únicamente en `train`; 0 ejemplos externos entraron en calibración o test.
- Conteo de entrenamiento del informe: 6.121 ejemplos originales + 30 ventanas débiles añadidas = 6.151 ejemplos consumidos. Evaluación retenida original: 10.368 ejemplos; calibración: 1.496.
- Cobertura nominal reportada por el paquete: 30 idiomas / 97 variantes, pero las 2.465 señales externas vienen de 33 obras en 30 idiomas base, no de 97 corpus regionales.
- Exactitud global sobre etiquetas débiles: 73,64 %. Esta cifra está sesgada por desbalance y no debe interpretarse sola. La exactitud balanceada por tarea fue: character 55,18 %, memory 50,00 %, event 52,70 %, dialogue 48,90 %, reference 49,97 %, temporal 43,64 %, causal 49,08 %, coherence 50,00 %. La recuperación de positivos fue especialmente baja en character (10,53 %), memory (0 %), event (14,18 %), causal (8,57 %) y coherence (0 %).
- `goldEvaluation=false` y `productionEligible=false`: las etiquetas son señales débiles generadas por el proyecto, no anotación humana de referencia. El RNN no está listo para producción.

### Diagnóstico y prioridad de corrección

1. El cuello de botella inmediato del RNN no es la descarga: es el desequilibrio de etiquetas y la escasa recuperación de señales positivas. La exactitud simple de 73,64 % oculta que varias tareas casi nunca detectan positivos.
2. Preparar más ejemplos externos de obras aprobadas, manteniendo separación por obra y split, y mejorar el generador de señales débiles para que no etiquete como ausente un fenómeno solo porque no coincide con una heurística.
3. Ajustar calibración/pesos por tarea usando únicamente train y calibration; elegir umbrales con calibration y reportar test una sola vez. No subir pesos a producción hasta demostrar mejoras en balanced accuracy, macro-F1 y recall positivo sin regresiones por idioma.
4. El modelo autoregresivo necesita una evaluación comparativa contra el smoke de DATA-77-only con idéntico holdout y muestreo. No afirmar mejora por el mero aumento de documentos.
5. Ampliar primero los idiomas con baja cantidad real de documentos y las variantes con solo un registro sintético/etiquetado. No presentar la etiqueta regional como adquisición de texto regional.
6. El job terminó correctamente y borró los textos, paquetes, manifiestos y checkpoints temporales privados; solo publicó informes agregados sin texto fuente.

**Corrección de estado:** las notas anteriores que describían #48526449121 como “en curso” quedan superadas por este resultado final. Las validaciones paralelas #48526449111 y #48526449196 también finalizaron en success.


## Cambio DATA-30 — métrica comparable normalizada por bytes UTF-8

**Rama:** `data30/utf8-bits-per-byte-evaluation-2026-12-10`  
**Commits de implementación:** `bd780ad6f8b1026338df1f32a2706ded0cddcb28` (muestreo y scoring) y `d436682c031f4d780f30f9019c77f65807024efd` (informe del entrenador).

Se añade `bitsPerByte` al evaluador del modelo autoregresivo de caracteres. El denominador cuenta los bytes UTF-8 reales de cada carácter objetivo evaluado, incluidos caracteres desconocidos; EOS aporta cero bytes. La métrica se calcula como:

`bitsPerByte = suma(crossEntropyNats) / (ln(2) × bytesObjetivoUTF8)`

El informe del entrenamiento ahora publica `targetUtf8Bytes` y `bitsPerByte` globales. Los resultados agrupados por idioma y variante también conservan ambos campos porque se generan mediante el mismo evaluador.

**Por qué importa:** cross-entropy por carácter no es comparable directamente con cross-entropy por token BPE. Bits por byte permite una comparación normalizada de familias de tokenización cuando se evalúan exactamente los mismos textos, posiciones y splits. No autoriza comparar runs con holdouts o muestreos distintos.

**Prueba añadida:** un fixture japonés de cinco puntos de código debe producir seis objetivos (cinco caracteres + EOS) y exactamente 15 bytes UTF-8 en el denominador. Se verifica además la fórmula numérica y que el resultado sea finito.

**Estado:** código y prueba añadidos; validación CI pendiente. No se declara mejora de calidad ni de entrenamiento hasta que el workflow compile y ejecute la suite. La métrica nueva es diagnóstica/comparativa; no cambia el optimizador, los datos, los splits ni la selección del checkpoint.


## Validación CI y ampliación de macro-métricas — 2026-12-10

El PR [#675](https://github.com/jmpixelapp-jpg/desarrollo/pull/675) se integró en `main` mediante squash (commit `d78833d60c37bfbd4b68bc4792cb63a3999dd012`). Los cuatro workflows asociados terminaron en `success`, incluidos la suite de Área 2, el smoke autoregresivo y las integraciones. La métrica global `bitsPerByte` y los campos por idioma/variante quedan integrados; la validación japonesa confirma el denominador UTF-8 real.

La siguiente mejora añade `meanBitsPerByte` a las macro-métricas con ponderación igual por grupo lingüístico y cuenta explícita de grupos con bytes evaluables. Así se evita que los idiomas con más bytes de test dominen el promedio macro. Los grupos sin bytes evaluables se excluyen solo de esta macro-métrica y se contabilizan por separado. Se añade una prueba con dos grupos válidos y uno sin denominador.

**Límite:** la macro de bits por byte mejora el diagnóstico y la comparación de tokenizadores; no modifica entrenamiento, no demuestra mejora de calidad y no convierte cobertura de tags en corpus regional independiente. Common Voice v27 permanece sin adquisición: su importador actual requiere `MDC_API_KEY`, por lo que no se ejecuta bajo el requisito del proyecto de no depender de secretos/API keys.


### Corrección de precisión numérica detectada por CI — 2026-12-10

La primera ejecución de CI de la macro-métrica detectó una aserción demasiado estricta en la prueba de tasa de objetivos desconocidos: la media calculada por IEEE-754 fue `0.10000000000000002` frente al decimal esperado `0.1`. Las 3.060 pruebas restantes de la suite de Área 2 pasaron; el fallo estaba aislado en esa comparación exacta, no en el cálculo de bits por byte. Se sustituyó la igualdad exacta por una tolerancia numérica de `1e-12`. La corrección está en el mismo PR #676 y requiere volver a pasar CI antes de integrar.
