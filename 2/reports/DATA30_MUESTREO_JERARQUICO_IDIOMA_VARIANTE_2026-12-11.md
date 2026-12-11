# DATA-30 — muestreo jerárquico por idioma, variante, fuente y documento (2026-12-11)

## Problema comprobado

El muestreador anterior recorría todas las etiquetas exactas de variante mediante round-robin global. Esto distribuía de forma relativamente uniforme por etiqueta, pero no por idioma base: un idioma que declaraba más variantes podía recibir más muestras totales que otro con menos variantes. La cuota de fuente se equilibraba dentro de la etiqueta, pero varios documentos de una misma fuente podían consumir muestras consecutivas antes de que participaran los demás documentos.

El problema afecta a la distribución del presupuesto de optimización; no demuestra por sí solo una mejora o regresión de calidad lingüística. La cobertura de etiquetas tampoco equivale a que cada variante disponga de un corpus regional independiente.

## Corrección aplicada en esta rama

Los tres entrenadores —modelo autoregresivo de caracteres, BPE-MLP y Transformer BPE— usan ahora muestreo templado y determinista:

1. **Idioma base:** se reserva como mínimo la mitad de la cuota uniforme para cada idioma; el presupuesto restante se asigna según la raíz cuadrada de la capacidad disponible.
2. **Variante exacta:** se aplica el mismo principio dentro de cada idioma, de modo que las variantes minoritarias conservan una cuota mínima sin forzar igualdad total cuando las capacidades son distintas.
3. **Fuente:** round-robin dentro de cada variante, conservando `sourceId`.
4. **Documento:** round-robin dentro de cada fuente para evitar que una obra larga consuma por adelantado el presupuesto.
5. **Límite de variante:** se mantiene `perLocaleSampleLimit` como techo; el presupuesto total no supera `maxSamples`.

Esta política sustituye los primeros experimentos de igualdad estricta, que redujeron demasiado el peso de lenguas con múltiples variantes. La selección de modelos mantiene la compuerta de regresión en cada variante y conserva el baseline cuando el candidato no es robusto.

La selección y el orden son deterministas. Los objetivos EOS, las particiones train/calibration/test y los validadores de licencia/procedencia no se alteran.

## Evidencia y diagnóstico

El workflow DATA-30 autoregresivo más reciente inspeccionado (run [48717559867](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48717559867)) entrenó el modelo de referencia con 457 escritos DATA-77 originales y evaluó 5.000 objetivos retenidos, con 30 idiomas y 97 etiquetas. El resultado agregado fue cross-entropy 4,2438, perplejidad 69,6742, precisión de siguiente carácter 16,18 % y 3,6807 bits por byte UTF-8. Es un baseline experimental; no es evidencia de comprensión ni de mejora sobre corpus externos.

En ese mismo smoke, el candidato de tercera época fue rechazado por su calibración. La comparación BPE-MLP/Transformer mantuvo BPE-MLP como candidato experimental y rechazó la robustez del Transformer: 3/97 variantes superaron el umbral de regresión por variante, con una regresión máxima aproximada de 0,5149. Ambos permanecen fuera de producción.

## Cambios incluidos

- `scripts/neural-character-language-model.mjs`: muestreo templado por capacidad (raíz cuadrada), con cuota mínima de idioma/variante, y estadísticas `samplesByLanguage`, mínimos y políticas de asignación.
- `scripts/neural-subword-language-model.mjs`: la misma asignación templada compartida por BPE-MLP y Transformer; estadísticas por idioma base y variante.
- `scripts/train-neural-character-language-model.mjs`: compara el modelo de referencia con el candidato templado a igual presupuesto; exige cobertura positiva en 30 idiomas/97 variantes, presupuesto común entre BPE-MLP y Transformer y límites de desigualdad de muestreo.
- Pruebas adversariales con dos idiomas y número muy diferente de variantes, fuentes y documentos; verifican igualdad del presupuesto por idioma, reparto por variante, fuente y documento.
- El baseline de caracteres no se elimina; no se promueve ningún checkpoint por esta modificación.

## Fuentes externas y separación de datos

La corrección es independiente de la fuente de entrenamiento. Los corpus externos pueden alimentar únicamente el split train cuando la fuente, release, obra, transcripción y licencia concreta están aprobados y fijados en el manifiesto correspondiente. Sus textos permanecen separados de los escritos originales del proyecto, de los datos de calibración y del test. No se usan claves API obligatorias ni se publica texto fuente en los informes.

## Validación pendiente

El cambio y las pruebas se han preparado en una rama separada. La aprobación de los tests unitarios, el typecheck, la integración y el entrenamiento real con los corpus externos debe confirmarse en los workflows de esta rama antes de afirmar que la corrección está validada o que mejoró las métricas. No se fusiona automáticamente.

## Siguiente paso

Ejecutar las pruebas completas; después repetir el entrenamiento con el mismo corpus, seed, vocabulario, contexto, épocas y presupuesto global. Comparar distribución efectiva por idioma/variante/fuente/documento, calibración y test retenido, además de cross-entropy, perplejidad, precisión y bits por byte. En paralelo, continuar adquiriendo/preparando corpus autorizados para idiomas de baja cobertura y mantener separadas las evaluaciones de comprensión narrativa.


## Iteración de calibración y control de regresión (11-12-2026)

La primera ejecución de la rama (run [48727565894](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48727565894), commit inicial de esta PR) pasó el entrenamiento técnico, pero su test retenido empeoró frente al baseline DATA-77-only anterior:

| Ejecución | Muestras test | Cross-entropy | Perplejidad | Precisión siguiente carácter |
|---|---:|---:|---:|---:|
| Baseline previo, run [48717559867](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48717559867) | 5.000 | 4,2438 | 69,67 | 16,18 % |
| Primer reparto jerárquico, run [48727565894](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48727565894) | 5.000 | 4,4836 | 88,55 | 13,94 % |

No se acepta esa primera configuración como mejora. Su informe mostró muestras máximas desiguales por idioma, porque el presupuesto por variante no permitía que todas las lenguas alcanzaran la cuota. La política se corrigió para el siguiente intento:

- Caracteres: el baseline histórico DATA-77-only consumió 13.623 muestras reales. El candidato equilibrado se fija en el mismo total: 454 muestras por cada idioma y una muestra adicional para tres idiomas. La diferencia máxima entre idiomas es una muestra. El muestreador de referencia mantiene `legacyLocaleQuotaBudget=24000`, que reproduce el techo histórico; su presupuesto efectivo sigue siendo 13.623 muestras.
- BPE-MLP y Transformer: presupuesto común 4.980 = 30 × 166; límite 256 por variante para que los idiomas con menos variantes puedan alcanzar su cuota.
- La selección de candidato falla cerrada si un idioma no alcanza la cuota completa o si los dos modelos subléxicos no reciben exactamente la misma distribución.
- Se conserva la misma arquitectura pequeña, semilla, vocabulario, longitud de contexto y número de épocas; no se escala el modelo para ocultar el problema.

La primera CI con 13.500 muestras completó el smoke pero obtuvo CE 4,6089, perplejidad 100,37 y precisión 13,92 % en test; por eso no se conserva ese presupuesto reducido. La iteración de 18.000 muestras exactas por idioma completó smoke, pero obtuvo CE 4,6334, perplejidad 102,86 y precisión 13,74 %, peor que el baseline anterior. No se acepta como mejora. La comparación actual vuelve al mismo presupuesto histórico de 13.623 muestras, con un candidato legacy y otro equilibrado; el último run está pendiente de confirmar ambos resultados.

## Uso externo comprobado y límites de adquisición

Hay evidencia histórica de entrenamiento real con corpus externos, no solo de descarga:

- El run [48464778005](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48464778005) confirmó 10.023 muestras del LM de caracteres, repartidas en 7.795 muestras originales, 659 Tatoeba CC0 y 1.569 Wikisource. Test retenido de aquella configuración: CE 4,1957; perplejidad 66,40; precisión 18,84 %. Es una ejecución histórica y no se compara directamente con el smoke actual porque los presupuestos/configuraciones no son idénticos.
- El run [48526449121](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48526449121) consumió 88.847 documentos/frases de origen: 457 escritos originales, 86.954 registros Tatoeba CC0 (20 idiomas) y 1.436 documentos Wikisource (30 lenguas base). El LM seleccionó 13.623 contextos de entrenamiento y evaluó 5.000 objetivos retenidos: CE 4,4191; perplejidad 83,02; precisión 14,52 %. Es una evidencia real de uso de las dos fuentes externas, pero el resultado no mejoró el smoke DATA-77-only anterior. Los informes no deben traducir 88.847 documentos de origen en 88.847 muestras de gradiente.
- La familia BPE externa recibió 2.364 muestras comunes: 1.440 originales, 335 Tatoeba y 589 Wikisource. El Transformer tuvo menor CE media en esa ejecución, pero falló la compuerta de robustez por regresiones en variantes; BPE-MLP quedó como candidato experimental, sin promoción a producción.

Política operativa sin secretos obligatorios:

- **Tatoeba CC0**: exportación oficial fijada por versión y SHA-256; train-only; excluir audio, usuarios y metadatos demográficos.
- **Wikisource**: descarga pública sin clave, solo páginas/revisiones fijadas y obras con derechos revisados individualmente; registrar por separado los derechos de la obra y la licencia de transcripción; preservar atribución/share-alike cuando aplique; separar train/calibration/test por obra.
- **MASSIVE 1.1**: descarga pública CC BY 4.0 sin secreto y entrenamiento supervisado auxiliar de intención; conservar atribución y particiones originales. No convertir sus ejemplos de intención en texto literario o evidencia de comprensión narrativa.
- **Common Voice v27**: el catálogo de metadatos se puede consultar sin clave, pero el workflow separado de adquisición de frases requiere `MDC_API_KEY`. No se usará como fuente obligatoria de la ruta sin secretos ni se intentará eludir el control.
- **PleIAs Common Corpus**: la adquisición completa sigue bloqueada por el límite de 300 MB del servicio de lectura de grupos Parquet; la inspección de metadatos/footer no equivale a corpus descargado.
- **FineWeb-2**: en espera de revisión de derechos por documento; no entra al entrenamiento mientras siga en estado hold.

En la ruta sin claves, continuar primero con Tatoeba + Wikisource, ampliar obras individuales especialmente para farsi, tamil, japonés, coreano, chino, vietnamita e hindi, y usar MASSIVE solo en su tarea auxiliar. La cobertura de una lengua base no demuestra corpus regional independiente ni cubre automáticamente los 97 tags.

## Validación del cambio de código y cierre

Los workflows de PR #689 ejecutan en paralelo el smoke DATA-30, las pruebas de integración Área 2–3, los contratos entre áreas y la prueba neuronal DATA-77. La ejecución DATA-77-only valida el cambio de muestreo y el contrato del entrenador, pero no descarga corpus externos. La re-ejecución externa debe realizarse mediante el workflow externo habilitado en la rama por defecto cuando los cambios puedan entrar en el flujo aprobado; no se fusiona esta PR ni se modifican otras carpetas para forzar esa ejecución.


## Comparación de referencia con presupuesto emparejado

Se añadió un control explícito para evitar que el muestreador nuevo desplace al baseline sin demostrar una mejora:

- `baseline-v0.2` ejecuta el muestreador histórico locale→fuente, conservado solo como referencia comparativa.
- `balanced-language-v1` ejecuta idioma base→variante exacta→fuente→documento.
- Ambos deben consumir exactamente 13.623 objetivos reales: la referencia ejecuta el muestreador histórico con límite de salida 24.000 y reproduce 13.623 muestras disponibles; el candidato equilibrado se limita a 13.623, distribuido como 454/455 por idioma. Mantienen la misma semilla, vocabulario 4.096, embedding 8, hidden 16, contexto 8, dos épocas y learning rate 0,035.
- La referencia usa límite histórico 256 por locale; el candidato equilibrado usa hasta 600 por locale y debe aportar 454/455 muestras en cada uno de los 30 idiomas.
- Los dos candidatos se calibran en los mismos 30 idiomas/97 variantes. La selección se hace exclusivamente con calibración y la compuerta de regresión por variante. El test se calcula después y no participa en la selección.
- El modelo histórico permanece elegible como referencia; el candidato equilibrado solo puede desplazarlo si supera la compuerta y consigue un mejor score de calibración.
- El informe publica muestras por idioma y estrategia de muestreo de ambos candidatos, además de bits por byte UTF-8 para comparar unidades de tokenización diferentes.

La prueba adversarial confirma el motivo de la corrección: con un idioma que tiene una variante y otro que tiene cuatro, el muestreador histórico asigna 60/240 bajo un presupuesto de 300; el nuevo reparte 150/150 (y cuando el presupuesto no es divisible, asigna el resto de forma determinista, con diferencia máxima de una muestra). El CI de esta comparación está en [run 48729136577](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48729136577). Sus métricas finales se añadirán cuando el job complete y no se infieren a partir de la prueba sintética.

## Iteración templada v2 — resultados verificables (run 48730685533)

La CI de entrenamiento DATA-30-only terminó correctamente con dos candidatos de caracteres y sin fallos de ejecución:

| Indicador | Referencia histórica | Candidato templado |
|---|---:|---:|
| Muestras de entrenamiento | 13.623 | 13.623 |
| Mínimo de muestras por idioma | 319 | 434 |
| Máximo de muestras por idioma | 823 | 502 |
| Cross-entropy de calibración compuesta | 4,1334 | 4,1486 |
| Regresiones de variante en calibración (>0,02) | 0 | 54/97 |
| Regresión máxima de variante | 0 | 0,6922 |
| Elegible por compuerta robusta | Sí | No |

La distribución templada redujo el rango entre idiomas y conservó la misma cantidad total de muestras. El candidato obtuvo una mejora en el test retenido:

| Métrica de test | Referencia | Candidato templado |
|---|---:|---:|
| Cross-entropy | 5,0746 | **4,6755** |
| Perplejidad | 159,90 | **107,28** |
| Precisión siguiente carácter | 13,18 % | **13,56 %** |
| Bits por byte UTF-8 | 4,3923 | **4,0468** |

Aun con la mejora agregada de test, el candidato fue rechazado por la compuerta de calibración: 54 de 97 variantes empeoraron más de 0,02 y la peor regresión fue 0,6922. **El modelo histórico se conserva como checkpoint seleccionado.** El test no participa en la elección del candidato.

El diagnóstico de regresiones muestra concentración en las variantes chinas y en algunas variantes de italiano, indonesio, tamil y árabe; otras lenguas, entre ellas hindi, vietnamita, coreano, tailandés, polaco y griego, mejoraron. El siguiente experimento debe mantener la cuota mínima, revisar las cuotas por escritura y evitar que la igualdad o la raíz cuadrada de capacidad perjudiquen a familias lingüísticas con mucha diversidad gráfica.

### BPE-MLP y Transformer en la misma ejecución

Los dos modelos subléxicos recibieron el mismo presupuesto de 4.980 muestras, con cobertura positiva en 30 idiomas y 97 variantes. El reparto por idioma osciló entre 162 y 181 muestras y se mantuvo la misma distribución por fuente/locale. En test retenido:

| Métrica | BPE-MLP | Transformer causal |
|---|---:|---:|
| Cross-entropy por token | 6,6019 | 6,0936 |
| Perplejidad por token | 736,47 | 443,02 |
| Precisión siguiente token | 3,30 % | 4,06 % |
| Bits por byte UTF-8 | 4,8778 | 4,5023 |

El Transformer mejoró estas métricas agregadas, pero falló la compuerta robusta de variantes (4/97 con regresión superior al umbral y regresión máxima 0,6856). Se conserva BPE-MLP como candidato de la familia subléxica y ninguno se promociona a producción.

Los valores de pérdida/perplejidad por token de BPE no se comparan directamente con los de caracteres. Bits por byte sí permite una comparación normalizada, pero no sustituye la evaluación por variante ni la revisión de errores Unicode y de generación.

### Alcance de los datos de esta CI

La ejecución 48730685533 fue un smoke DATA-77-only: 457 escritos originales; externalTrainingExamples=0. **No es una nueva ejecución de entrenamiento externo.** La evidencia histórica de Tatoeba CC0 y Wikisource sigue siendo la de los runs documentados arriba. La siguiente validación externa requiere ejecutar el flujo de corpus autorizado sobre un head aprobado con las correcciones de adquisición; no se fusiona la PR desde esta tarea.

## Auditoría de diversidad documental por variante exacta (run 48731993553)

Se añadieron los contadores independientes de documentos por idioma y por etiqueta exacta, separados de los contadores de ventanas de gradiente. La nueva ejecución de smoke terminó correctamente; los resultados muestran:

| Indicador del corpus original DATA-77 | Resultado |
|---|---:|
| Idiomas base representados | 30/30 |
| Etiquetas exactas representadas | 97/97 |
| Etiquetas exactas con al menos 2 documentos | 30/97 |
| Etiquetas exactas con un único documento | 67/97 |
| Documentos originales de entrenamiento | 457 |

Esto revela una limitación más importante que el conteo de muestras: varias variantes regionales no tienen diversidad documental independiente. Repetir o extraer más ventanas de ese único documento aumenta los gradientes, pero no la variedad de autores, obras, situaciones o vocabulario regional.

### Caracteres frente a BPE/Transformer

- El candidato de caracteres recibe ventanas por variante que, en las 67 etiquetas de un solo documento, rondan entre 47 y 96 según la longitud y el límite efectivo del documento. El contador documental sigue siendo uno; no debe interpretarse como 47–96 documentos regionales.
- En BPE-MLP y Transformer, 67 de las 97 variantes reciben exactamente 12 ventanas, todas procedentes de una sola obra/documento. En la auditoría del run, las 67 etiquetas regionales de un documento quedaron por debajo de 32 muestras de gradiente.
- Las 30 etiquetas con más de un documento coinciden con las etiquetas base del catálogo de entrenamiento. El catálogo tiene 97 tags, pero esa cifra no equivale a 97 corpus regionales independientes.

### Decisión de adquisición derivada

Priorizar la obtención de obras/frases adicionales, etiquetadas regionalmente solo cuando la procedencia respalde esa variante, para las 67 etiquetas con un documento. No se copiará ni se relabelará automáticamente material de la etiqueta base a una variante regional. La adquisición externa debe aumentar el número de documentos/obras independientes, no únicamente el número de ventanas.

Los informes siguientes deben publicar siempre por idioma y variante: documentos únicos, fuentes/obras independientes, muestras de entrenamiento, muestras de calibración/test, CE/perplejidad, exactitud y bits por byte UTF-8. La etiqueta y sus muestras positivas son cobertura técnica; la diversidad documental es otra métrica y no implica comprensión.

## Estado de la validación más reciente

- Smoke DATA-30 DATA-77-only: [run 48731993553](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48731993553), success; 13.623 muestras en ambos candidatos, salida de calibración/test y contadores por idioma/variante/fuente/documento.
- Entrenamiento multitarea DATA-77: [run 48731993498](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48731993498), success. Es una prueba del corpus original para cabezas narrativas, no evidencia de nueva adquisición externa.
- Integración Área 2–3 de la revisión previa: [run 48731935733](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48731935733), success; 3.060 pruebas de carpeta 2 y 19 pruebas de integración sin fallos.
- Integración de contratos entre áreas de la revisión previa: [run 48731931694](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48731931694), success. La ejecución más reciente del mismo contrato sigue en marcha y debe confirmarse al cierre.

Importante: el smoke actual usa 457 escritos originales y `externalTrainingExamples=0`. El entrenamiento externo real sí está acreditado en los runs históricos Tatoeba CC0/Wikisource descritos en la sección anterior, pero la repetición de ese entrenamiento con el último muestreador sigue pendiente.

## Bloqueos de la ruta de entrenamiento externo

- La ejecución Wikisource [48599207611](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48599207611) registró respuestas HTTP 429 repetidas y luego `Maximum call stack size exceeded` en el entrenador de semilla. Las correcciones independientes están propuestas en [PR #683](https://github.com/jmpixelapp-jpg/desarrollo/pull/683) (expansión segura de secuencias largas) y [PR #686](https://github.com/jmpixelapp-jpg/desarrollo/pull/686) (Retry-After y backoff con límites). Ambas permanecen en ramas separadas y no se han fusionado desde esta tarea.
- Tatoeba CC0 y Wikisource siguen siendo rutas viables sin claves API obligatorias, sujetas al recibo fijado por versión/hash y a la revisión de derechos por obra. MASSIVE 1.1 se mantiene limitado a clasificación auxiliar con licencia CC BY 4.0.
- Common Voice v27 no se convierte en dependencia sin secretos: la descarga de corpus requiere `MDC_API_KEY`. PleIAs sigue bloqueado por el límite de lectura de archivos Parquet y FineWeb-2 continúa en revisión de derechos por documento.
- El smoke de esta PR no puede sustituir el entrenamiento externo. La nueva ejecución externa con el muestreador templado requiere autorización para incorporar el cambio a la rama/base que ejecuta el workflow externo; no se ha fusionado esta PR ni modificado otras carpetas.
