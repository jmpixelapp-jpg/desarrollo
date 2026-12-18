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

- `.github/workflows/data30-neural-training.yml`: aumenta los límites global, por idioma, locale y documento.
- `2/tests/train-data30-neural-motor.test.mjs`: agrega una prueba que fija los límites del workflow y comprueba que el contexto configurado en CI se eleva al experimento efectivo de 16 en el entrenador.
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

## Corrección de empaquetado de checkpoints por época

La revisión de la ruta de artefactos detectó una incompatibilidad introducida al versionar los checkpoints con el contexto c16: el entrenador guarda los archivos con identificadores explícitos `data30-subword-*-epochs-vocab4096-e32-h64-c16.json`, pero el workflow todavía intentaba subir los nombres históricos `data30-subword-*-epochs.json`. El artefacto del run 72 confirma que la configuración anterior subió cuatro archivos, aunque la lista de upload declara seis rutas; por tanto, no se debe asumir que los checkpoints por época estaban incluidos.

Corrección:
- El workflow ahora sube los dos nombres c16 exactos.
- La prueba de contrato del workflow exige ambos paths.
- El reporte, tokenizador y pesos finales continúan formando parte del artefacto; no se incluye texto del corpus.
- Se mantiene la política de 14 días de retención de artefactos.

Commit de workflow: `fe89670538dd106ca03f581e8cd24d70ba4949af`.  
Commit de prueba: `e452ce935ea2a89d64b18945a83c79a082e2275c`.

La corrección aún debe ser confirmada por una ejecución CI completada y por el inventario real del ZIP. No se declara que los checkpoints c16 ya estén publicados.
