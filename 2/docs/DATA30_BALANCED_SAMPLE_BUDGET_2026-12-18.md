# DATA-30 — ampliación del presupuesto equilibrado de muestras

**Fecha:** 18 de diciembre de 2026  
**Rama:** `codex/data30-long-doc-balanced-retrieval-20261218`  
**Ámbito:** `2/`  
**Experimento:** contexto 16 tokens + presupuesto de muestras ampliado  
**Estado:** run 91 completado y medido; validación del commit más reciente en curso.

## Evidencia que motiva el cambio

El entrenamiento real [run 72](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50359396408), anterior al experimento c16, terminó correctamente:
- 1.940 documentos originales: 1.164 train, 194 validation y 582 test.
- 4.096 documentos IndicCorpV2 CC0 admitidos exclusivamente en train.
- 5.914 muestras consumidas por cada optimizador durante ocho épocas.
- Evaluación independiente de 4.216 ventanas/targets, con 30 idiomas y 97 variantes.
- El Transformer obtuvo 3,7412 bits/byte en validation y 3,7863 en test; perplexity test 337,97 y precisión de siguiente token 3,48%.
- La pérdida de entrenamiento del Transformer descendió de 7,4852 a 5,3569.

La salida más débil incluía polaco, vietnamita, checo y turco. La cantidad admitida de documentos IndicCorp no debe confundirse con el consumo efectivo del optimizador.

## Hipótesis

El límite anterior de 8.000 muestras globales, 300 por idioma, 64 por locale y 32 por documento puede estar dejando muestras train válidas sin consumir. Se amplía el presupuesto de manera uniforme, sin seleccionar idiomas a partir de los resultados de test:

| Parámetro | Antes | Candidato |
|---|---:|---:|
| Muestras globales | 8.000 | 12.000 |
| Muestras por idioma | 300 | 400 |
| Muestras por locale | 64 | 96 |
| Muestras por documento | 32 | 48 |
| Épocas | 8 | 8 |
| Contexto efectivo | 8 | 16 tokens |

Se conserva el límite independiente de 256 muestras por locale externo y la política de equilibrio entre familias de fuentes. El límite de 400 por idioma coincide con el presupuesto global de 12.000 dividido entre 30 idiomas. La selección sigue restringida a train; validation/test no se incorporan al optimizador.

## Cambios

- `2/scripts/train-data30-neural-motor.mjs`: eleva dentro del propio entrenador los mínimos efectivos a 12.000 muestras globales, 400 por idioma, 96 por locale y 48 por documento. Los valores de entorno del workflow quedan como entradas mínimas configuradas, pero no pueden reducir el presupuesto experimental.
- `2/tests/train-data30-neural-motor.test.mjs`: verifica los límites efectivos, contexto 16 y persistencia de los checkpoints versionados y sus alias compatibles.
- `2/docs/DATA30_BALANCED_SAMPLE_BUDGET_2026-12-18.md`: este registro.

## Criterios para aceptar

1. El reporte debe confirmar que el contexto efectivo fue 16.
2. El optimizador debe consumir más de las 5.914 muestras del run 72 para que la hipótesis de mayor utilización quede respaldada; informar la cantidad exacta, no la cuota configurada.
3. Las ocho épocas deben finalizar con pesos actualizados y checkpoints recuperables, MLP, Transformer y tokenizador.
4. Deben conservarse la huella de test, la huella de ventanas UTF-8, el número de ventanas y los bytes objetivo para comparar métricas.
5. Comparar validation y test, pérdida por época, perplexity, BPC y precisión, además de las 30 lenguas y 97 variantes.
6. Si aumenta el consumo pero empeora validation, no promover el candidato. No aceptar por pérdida train aislada.
7. No atribuir comprensión narrativa al resultado de predicción de siguiente token.

## Ejecuciones

- Baseline de referencia: [run 72](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50359396408), éxito, artefacto [data30-neural-run-72](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50359396408/artifacts/17255940230).
- Experimento c16: [run 74](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50360509711), ejecución iniciada antes del último commit de pruebas.
- CI tras el commit de pruebas c16: [run 76](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50360637042), pendiente al registrar esta nota.
- La siguiente ejecución incorpora el nuevo presupuesto ampliado; todavía no hay métricas para aceptarlo o rechazarlo.

No se reemplaza ningún checkpoint anterior. El run 72 y sus artefactos se conservan como referencia hasta completar la comparación.

## Corrección de empaquetado de checkpoints por época — dentro de 2/

La revisión del artefacto run 72 mostró que el workflow solo encontró cuatro de las seis rutas declaradas. Los nombres versionados de los checkpoints no coincidían con los nombres históricos que consume el workflow. Como el ámbito autorizado es exclusivamente `2/`, se mantuvo intacto `.github/workflows/data30-neural-training.yml` y se corrigió el entrenador:

- El entrenador conserva los checkpoints versionados c16 para reanudación segura.
- Después de validar que ambos checkpoints existen, escribe alias de contenido idéntico con los nombres históricos `data30-subword-mlp-epochs.json` y `data30-subword-transformer-epochs.json`.
- El workflow existente puede incluir esos alias sin modificaciones fuera de `2/`.
- Las pruebas exigen la presencia de ambos nombres en el directorio privado de artefactos.

La corrección está en `2/scripts/train-data30-neural-motor.mjs` y su prueba en `2/tests/train-data30-neural-motor.test.mjs`. Los cambios temporales de workflow fuera del ámbito fueron revertidos; no forman parte del estado final del trabajo. La confirmación definitiva requiere que una ejecución CI termine y que el ZIP contenga los seis archivos esperados.


## Resultado medido del presupuesto ampliado — run 91

La ejecución [run 91](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50361537503) terminó correctamente en el commit `a59213bfe50c53352193ed57e06e5b27575bec9c`. Su artefacto `data30-neural-run-91` contiene los seis archivos esperados: reporte, tokenizador, pesos MLP/Transformer y checkpoints por época MLP/Transformer.

- Configuración efectiva: 8 épocas, contexto 16, presupuesto máximo configurado 12.000, 400 por idioma, 96 por locale y 48 por documento.
- Consumo real: 8.880 muestras por optimizador (no 12.000); 8.072 del corpus original y 808 de IndicCorpV2 CC0. El recibo concilia 30 idiomas y 97 variantes, sin idiomas ni variantes ausentes.
- La huella de test coincide exactamente con la de los runs 72 y 74 (`e318cf...b7be54`); se evaluaron los mismos 582 documentos y 4.216 ventanas/targets.

| Modelo | Run 74 test BPC | Run 91 test BPC | Cambio relativo | Run 91 test perplexity |
|---|---:|---:|---:|---:|
| MLP | 3,7222 | 3,5722 | -4,03% | 243,13 |
| Transformer | 3,7539 | 3,6353 | -3,16% | 267,90 |

La validación también mejoró frente al run 74: MLP 3,6954 → 3,5444 BPC; Transformer 3,7387 → 3,6493 BPC. En test por idioma, MLP mejoró en 22/30 idiomas y empeoró en 8; Transformer mejoró en 19/30 y empeoró en 11. Entre los idiomas que aún necesitan atención están polaco, checo, turco y vietnamita; en el Transformer también aparecen retrocesos relativos en español, italiano, rumano y francés.

**Interpretación limitada:** es una mejora observada con el mismo conjunto de test, pero run 91 cambió simultáneamente presupuesto, topes por documento/locale/idioma y contexto frente a run 74. No permite atribuir la mejora a un único parámetro ni demuestra comprensión narrativa. El Transformer tampoco supera al MLP en esta evaluación.

## Corrección de la comparación pareada de contexto

Una ejecución de integración previa registró una comparación pareada inválida: la prueba esperaba que el candidato corto declarara contexto 4, pero el entrenador recibió contexto 16 (`16 !== 4`). La salida de aquella comparación (8.432 vs. 4.448 muestras; 4,1718 vs. 4,2784 BPC) no se acepta como evidencia de que contexto 4 sea peor, porque la configuración candidata no era la declarada. El commit `f07b3d8e2407ddbca62487ed377cad150f7c9173` corrigió la prueba para pasar explícitamente `contextLength: 4` a MLP y Transformer en el candidato; el rerun correspondiente sigue pendiente de resultado.

## Validación posterior

Los workflows del commit `f07b3d8e2407ddbca62487ed377cad150f7c9173` siguen en curso: entrenamiento [run 50363372841](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50363372841), integración narrativa [run 50363372801](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50363372801) e integración entre áreas [run 50363373156](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50363373156). No se declara validado el commit hasta que finalicen.


## Diagnóstico del presupuesto no utilizado: cuello de botella de corpus

El recibo del run 91 muestra que ambos optimizadores seleccionaron 8.880 muestras y dejaron 3.120 del máximo global configurado sin usar. No es evidencia de un límite de optimizador: la suma de muestras elegibles disponibles por idioma también es exactamente 8.880. Con el límite de 96 por locale, los idiomas que solo tienen dos locales de proyecto aportan 192 muestras; los de tres locales aportan 288; alemán y francés aportan 384. En total, 21 idiomas quedan por debajo del techo de 400 por idioma: `cs`, `da`, `de`, `el`, `fa`, `fr`, `he`, `id`, `it`, `ja`, `ko`, `nl`, `pl`, `pt`, `ro`, `ru`, `sv`, `th`, `tr`, `uk` y `vi`.

La selección agotó el conjunto elegible disponible en las particiones de entrenamiento, pero eso no significa que el corpus sea suficiente: el límite actual es la cantidad de documentos y ventanas por locale. El corpus original tiene 12 documentos train por cada una de las 97 etiquetas, y los datos externos efectivamente consumidos en run 91 solo amplían cuatro idiomas (bengalí, hindi, tamil y urdu). Por tanto, aumentar otra vez el máximo global sin incorporar más texto no resolverá el cuello de botella.

Hay dos fuentes aprobadas que deben convertirse en consumo neural real, no quedarse en registros de catálogo:

- Tatoeba CC0: el registro de adquisición anterior acredita 86.954 oraciones y 20 idiomas, pero run 91 no las consumió (`DATA30_INCLUDE_TATOEBA_CC0=false`). Diez idiomas no estaban presentes en esa captura, por lo que no resuelve por sí sola la cobertura 30/97 ni la comprensión literaria de documentos largos.
- Mozilla Common Voice v27: el catálogo acredita 30 idiomas y 33 etiquetas publicadas con texto CC0 de frases, pero las 33 colecciones siguen marcadas `imported:false` y `downloaded:false`; no se deben contar como datos incorporados. Es útil como suplemento de superficie lingüística, no como corpus narrativo.

Próxima prioridad técnica: ampliar el texto train de las 21 lenguas con menos de 400 muestras, obtener datos de lectura larga con derechos verificados para comprensión narrativa, y después repetir el mismo test fijo con recibos por fuente/idioma/variante. No elevar cuotas ni inventar variantes para simular cobertura.


## Experimento siguiente: elevar el techo por locale sin tocar el conjunto de test

El cuello de botella detectado en run 91 justificó una prueba controlada de mayor utilización de las ventanas train ya existentes, sin cambiar documentos, particiones, tokenizer, arquitectura ni el test independiente:

- El suelo efectivo por locale pasa de 96 a 128 muestras.
- El suelo efectivo por idioma pasa de 400 a 512 muestras, para que los idiomas con cuatro etiquetas objetivo puedan utilizar el techo local ampliado.
- El máximo global permanece en 12.000; el máximo por documento permanece en 48; contexto 16 y 8 épocas permanecen sin cambios en la ejecución de entrenamiento.
- La prueba unitaria exige la nueva configuración efectiva. Los valores explícitos de `trainingOptions` siguen teniendo precedencia para experimentos pequeños.

**Hipótesis, no resultado:** esto puede aumentar el consumo real y reducir la infrautilización de las ventanas train por locale. También puede empeorar la generalización si las ventanas adicionales repiten demasiado los mismos documentos. Se aceptará únicamente si el recibo confirma mayor consumo real, conserva la huella exacta del test y no produce regresión material de BPC global ni de idiomas/variantes débiles. No se considera nueva adquisición de documentos ni prueba de comprensión narrativa. El resultado queda pendiente del workflow que se dispara con los commits de este experimento.


## Resultado medido del experimento 128/512 — run 95

La ejecución [run 95](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50365329203) terminó correctamente. El artefacto `data30-neural-run-95` conserva los seis archivos esperados y la huella de test permanece idéntica a la de run 94 (`e318cf...b7be54`).

- Configuración efectiva: 8 épocas, contexto 16, 12.000 máximo global, 128 por locale, 512 por idioma y 48 por documento.
- Consumo real: 10.416 muestras por optimizador; 9.616 del corpus original y 800 de IndicCorpV2 CC0. Se utilizaron 1.536 muestras más que en run 94.
- MLP test BPC: 3,5391 (run 94: 3,5722). Transformer test BPC: 3,4707 (run 94: 3,6353).
- El Transformer mejoró en 23/30 idiomas y 80/97 variantes; el MLP mejoró en 18/30 idiomas y 44/97 variantes. Los promedios no eliminan las regresiones locales.
- La validación del Transformer fue 3,4925 BPC y la de MLP 3,5439 BPC. Los resultados son de predicción del siguiente token, no de comprensión narrativa.

El recibo muestra que el límite de cuota equitativa por idioma quedó en 256 muestras: varios idiomas solo tienen dos etiquetas exactas y el límite de 128 por locale impedía alcanzar las 400 muestras por idioma. El consumo no utilizado no es falta de presupuesto global solamente; el mínimo de disponibilidad por idioma determina la cuota común.

## Experimento siguiente: igualar la cuota a 400 muestras por idioma

Se eleva únicamente el suelo efectivo por locale de 128 a 200; se mantiene el techo global en 12.000, el techo por idioma en 512, el límite por documento en 48, contexto 16, ocho épocas, tokenizador y arquitecturas. La hipótesis es que los idiomas con dos etiquetas exactas podrán aportar 400 muestras, permitiendo que la cuota común alcance 400 y que ambos optimizadores consuman hasta 12.000 muestras con cobertura equilibrada.

La prueba unitaria ahora exige 12.000 muestras ejecutadas por modelo y cuota común de 400, además de la configuración 200/512. La aceptación requiere que el informe real confirme esos valores, conserve la huella de test y no produzca regresiones materiales en validación, idiomas o variantes. Este cambio no añade documentos ni nuevas fuentes: aumenta ventanas seleccionadas de los documentos train existentes, por lo que debe vigilarse el sobreajuste.


## Resultado medido del experimento 200/512 — runs 99 y 100

Los entrenamientos [run 99](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50367675255) y [run 100](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50367690642) terminaron correctamente y publicaron seis archivos de artefactos cada uno. Ambos artefactos contienen resultados idénticos; run 100 es la repetición CI del mismo HEAD, no una segunda mejora independiente.

- Configuración: ocho épocas, contexto 16, máximo 12.000, 200 por locale, 512 por idioma, 48 por documento.
- Consumo real por optimizador: 12.000 muestras; 11.200 del corpus original y 800 de IndicCorpV2 CC0.
- Reparto: 400 muestras por cada uno de los 30 idiomas; el recibo concilia 97 variantes exactas.
- Huella del test idéntica a run 95: `e318cf666166c966d03054e72811ed149aae5057261e7e50b39bd95072b7be54`, 582 documentos y 4.216 ventanas de evaluación.

| Modelo | Run 95 validación BPC | Run 99 validación BPC | Run 95 test BPC | Run 99 test BPC |
|---|---:|---:|---:|---:|
| MLP | 3,5439 | 3,4564 | 3,5391 | 3,4294 |
| Transformer | 3,4925 | 3,5037 | 3,4707 | 3,4749 |

El MLP mejoró en 27/30 idiomas y 75/97 variantes respecto de run 95; retrocedió en 3 idiomas y 22 variantes. El Transformer mejoró en 14/30 idiomas y 41/97 variantes; retrocedió en 16 idiomas y 56 variantes. Sus mayores regresiones por idioma incluyen danés, español, bengalí, rumano e italiano. Por tanto, el aumento de muestras no se acepta como mejora general del Transformer.

### Diagnóstico del clipping del Transformer

Run 99 utilizó el umbral global 12,5. El entrenador registró 1.588 actualizaciones recortadas durante las ocho épocas. El número por época fue `[1, 28, 46, 162, 351, 325, 312, 363]`; la norma media del gradiente subió de 5,61 a 8,66. Esto muestra que el recorte se concentra al final del entrenamiento y justifica una prueba controlada del umbral, no demuestra que el clipping sea la única causa de las regresiones.

### Experimento siguiente: umbral de clipping 25,0

Se cambia solo el valor predeterminado de `DATA30_TRANSFORMER_GRADIENT_CLIP_NORM` de 12,5 a 25,0. Se conservan muestras, particiones, semilla, tokenizer, contexto, arquitectura, épocas y conjunto de evaluación. Los valores de entorno explícitos siguen prevaleciendo. Las pruebas verifican el nuevo valor predeterminado y que el valor explícito siga siendo configurable.

**Criterio de decisión:** comparar la nueva ejecución con run 99 usando la misma huella de test; comprobar validation/test BPC, pérdida por época, recuento de clipping, 30 idiomas y 97 variantes. Rechazar el candidato si aumenta la regresión de generalización, aunque mejore la pérdida train. Este experimento no demuestra comprensión narrativa ni añade corpus.


## Resultado medido del experimento de clipping 25,0 — run 101

La ejecución [run 101](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50370394669) terminó correctamente y publicó el artefacto `data30-neural-run-101`. Se comparó con run 99 usando la misma huella de test `e318cf666166c966d03054e72811ed149aae5057261e7e50b39bd95072b7be54`, 582 documentos y 4.216 ventanas.

- Configuración: 8 épocas, 12.000 muestras por optimizador, 400 por cada idioma, contexto 16 y umbral de clipping 25,0.
- MLP: validación 3,45636 BPC y test 3,42935 BPC; idéntico a run 99.
- Transformer: validación 3,50818 BPC y test 3,48335 BPC, frente a 3,50370 y 3,47485 BPC en run 99. Test perplexity subió de 209,34 a 212,09; precisión de siguiente token bajó de 4,68% a 4,30%.
- Transformer: mejoró en 9/30 idiomas y empeoró en 21/30; mejoró en 36/97 variantes y empeoró en 61/97.
- Clipping: el umbral 25 recortó solo 3 pasos (uno en cada una de las tres últimas épocas), frente a 1.588 en run 99. La norma media por época subió de 5,61 a 8,61 y la máxima llegó a 26,49.

**Decisión:** rechazar el umbral 25 como valor predeterminado. Aunque redujo los pasos recortados, empeoró la generalización del Transformer en el conjunto fijo. Se restaura 12,5 como baseline medido. El recuento de clipping no es un objetivo aislado y no justifica degradar BPC, validación o cobertura por idioma/variante. El MLP no cambió porque este parámetro solo afecta al Transformer.

Esta ejecución sigue midiendo predicción del siguiente token; no acredita comprensión narrativa, razonamiento ni generación de calidad. El corpus de entrenamiento continúa siendo 1.940 documentos originales de proyecto más 4.096 documentos externos IndicCorp admitidos, con 800 ventanas externas consumidas por optimizador; Tatoeba no formó parte de esta ejecución.

## Siguiente experimento controlado

Con el umbral 12,5 restaurado, no se debe cambiar simultáneamente tokenizer, particiones, datos, contexto ni arquitectura. La siguiente hipótesis debe evaluarse como una modificación independiente del optimizador Transformer, con el mismo conjunto de test y el mismo presupuesto. Se aceptará solo si mejora BPC de validación y test sin degradación material de idiomas/variantes débiles; se conservará siempre el checkpoint de referencia. No se elevarán afirmaciones de comprensión a partir de métricas de siguiente token.


## Integración DATA-95 + DATA-105 (18-12-2026)

Se conectan 194 narrativas originales asistidas por IA: 97 microhistorias DATA-95 y 97 relatos DATA-105, en 30 idiomas y 97 tags regionales. El cargador reejecuta los preparadores y valida completitud, procedencia, estructura, NFC, identidad, cobertura exacta y deduplicación.

Los documentos se incorporan exclusivamente al conjunto de entrenamiento. El corpus principal continúa con 1.940 documentos; validación y prueba no se modifican. El informe separa las dos fuentes y exige recibos positivos de consumo por MLP y Transformer para contar esta integración como entrenamiento real.

No son datos gold ni humanos certificados. Su uso amplía la exposición a narrativas, pero no demuestra comprensión narrativa. BPC, perplejidad y precisión siguen midiendo predicción del siguiente token.


## Resultado de integración de narrativas DATA-95/DATA-105 — run 111

El run 111 incorporó 194 documentos originales asistidos por IA (97 por cada fuente) solo a train. Ambos optimizadores consumieron 12.000 muestras: 800 IndicCorp CC0, 4.479 DATA-30 principal, 3.326 DATA-95 y 3.395 DATA-105. Se conservó el test fijo de 582 documentos/4.216 ventanas.

El Transformer mejoró de 3,47485 a 3,45367 BPC en test y de 3,50370 a 3,42895 en validación; mejoró 17/30 idiomas y 55/97 variantes. El MLP empeoró de 3,42935 a 3,56382 en test y de 3,45636 a 3,49832 en validación; solo mejoró 5/30 idiomas y 27/97 variantes. Run 112 reprodujo los mismos resultados, por lo que no cuenta como ganancia independiente.

**Decisión:** el consumo de suplementos está probado, pero no se declara una mejora general del motor. Se limita la exposición suplementaria a 16 ventanas por documento (frente al tope principal de 48) y se ejecutará una comparación controlada con el mismo test. El criterio de aceptación considera los dos modelos y el desglose por idioma/variante; no basta la mejora agregada del Transformer.
