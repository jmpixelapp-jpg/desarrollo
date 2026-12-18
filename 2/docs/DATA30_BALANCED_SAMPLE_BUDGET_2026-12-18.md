# DATA-30 — ampliación del presupuesto equilibrado de muestras

**Fecha:** 18 de diciembre de 2026  
**Rama:** `codex/data30-long-doc-balanced-retrieval-20261218`  
**Ámbito:** `2/`  
**Experimento:** contexto 16 tokens + presupuesto de muestras ampliado  
**Estado:** enviado a CI; resultados pendientes.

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
