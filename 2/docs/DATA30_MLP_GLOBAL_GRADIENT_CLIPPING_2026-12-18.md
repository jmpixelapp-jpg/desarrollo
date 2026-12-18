# DATA-30 — MLP global-gradient update, 2026-12-18

## Change record

- Work branch: `codex/data30-long-doc-balanced-retrieval-20261218`
- Scope: `2/` only.
- Engine change: `2/scripts/neural-subword-language-model.mjs`
- Test change: `2/tests/neural-subword-language-model.test.mjs`
- Engine commit: `c84b3db1d7fd949feacd3b7931d05968f3d2d090`
- Test commit: `09a03788c462540682cec9012ee2df70045a765c`
- Current branch HEAD at this documentation update: `b9d17840ddf4af0087f807eb2a71342eff90a6a2`

## Technical hypothesis

The MLP previously updated output weights while it was still using those weights to calculate the hidden-layer gradient. It also clipped hidden-unit gradients individually, which does not bound the norm of the complete parameter update.

The MLP now computes gradients against one pre-update parameter snapshot, accumulates gradients for embeddings and all dense parameter groups, computes one global L2 norm, and applies one shared clipping scale to the complete update. Gradient buffers are reused between optimizer steps. The default MLP global clipping threshold is 5; it is persisted in the model configuration and training telemetry.

This is a stability/correctness hypothesis, not a claim of improved language quality. The change must be retained only if the automated test and held-out evaluation evidence supports it.

## Verification added

A deterministic regression test trains identical tiny multilingual MLP candidates with a deliberately restrictive clipping threshold and with a practically inactive threshold. It checks that:
- clipping actually occurs;
- the recorded gradient norms are finite;
- all model parameter groups remain finite;
- the complete parameter update differs measurably.

The serialized model report and checkpoints retain the configured clipping threshold, per-epoch gradient norms, and clipped-step counts. The workflow definition was left unchanged so the implementation diff stays within `2/`.

## Execution evidence and status

At the time of this record, the new commit's GitHub Actions runs were queued; no new training result, metric, or checkpoint had yet been produced. The workflow-only reporting edit was reverted to preserve the requested `2/` scope.

- DATA-30 PR validation: [run 50395085690](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50395007395) — pending at inspection.
- Area 2–3 integration and Folder 2 test suite: [run 50395085764](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50395007338) — pending at inspection.
- Cross-area contract integration: [run 50395085643](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50395007358) — pending at inspection.
- Push-triggered DATA-30 training for the same head: [run 50395001085](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/50395001085) — cancelled when the later reporting commit superseded it.

Earlier training runs from commits before the MLP change are not evidence for this change and must not be attributed to it. No checkpoint from this change is claimed until an artifact from a successful run is verified.

## Data and integrity

No corpus text, private intake data, credentials, or API keys were added to public artifacts. The existing train/validation/test separation remains unchanged. Test data is not passed to the optimizer. No PR merge or checkpoint deletion was performed.

## Next technical gate

1. Confirm the Folder 2 test suite passes on the current head.
2. Confirm the DATA-30 training workflow executes the modified MLP and emits the new optimizer telemetry.
3. Compare MLP validation and independent test bits-per-byte, perplexity, and next-token accuracy against the prior baseline and Transformer candidate.
4. Inspect the 30 language and 97 variant breakdowns for regressions, especially low-resource locales.
5. Keep or revert the global clipping threshold based on those measurements; do not promote a candidate on training loss alone.


## Tanda adicional — validación obligatoria de telemetría MLP

- Commit de endurecimiento del entrenador: `aa162a714a225f3d0ff3d96a232f06e33e0afacf`.
- Se hizo explícito el umbral MLP `gradientClipNorm: 5` en la configuración principal.
- Antes de evaluar o publicar el informe, el entrenador ahora exige que el modelo MLP conserve el umbral esperado y que existan métricas por época: norma media/máxima finitas y recuentos de pasos recortados dentro del número de muestras. Esto evita aceptar un informe de entrenamiento si falta la telemetría que permite auditar el nuevo optimizador.
- No se cambió ningún archivo fuera de `2/`; no se modificaron workflows ni se fusionó el PR.

### Estado de ejecución observado

En la inspección posterior, los tres runs de entrenamiento más antiguos seguían `in_progress`, pero pertenecen a SHA anteriores al cambio MLP: `30d554c3...`, `b297635c...` y `97f3a69d...`. Sus pasos de adquisición/instalación habían terminado, mientras que el paso de entrenamiento permanecía activo. GitHub no entregó los logs de esos jobs (respuesta 404 del almacén de logs), por lo que no se puede confirmar su avance interno ni atribuirles resultados al nuevo código.

Los tres runs de validación del HEAD anterior `23d8e04...` seguían `pending`; la nueva confirmación `aa162a714...` vuelve a requerir CI sobre el código actualizado. No se considera ejecutada ni aprobada esta tanda hasta revisar el nuevo run, sus logs y sus artefactos.


## Corrección de sintaxis del gate de telemetría — 18-12-2026

- Durante la revisión posterior se detectó que el bloque de invariantes MLP se había insertado con secuencias literales `\\n` en lugar de saltos de línea. Esto podía invalidar la sintaxis del entrenador.
- Se corrigió inmediatamente en el commit `826cacfaee00fc564cb21f2e7d5c07ad2cf8a557`, limitando el cambio al bloque de validación de telemetría de `2/scripts/train-data30-neural-motor.mjs`.
- La corrección ya está en la rama de trabajo. Las ejecuciones automáticas del commit son `50396200042` (entrenamiento multifuente) y `50396199966` (entrenamiento DATA-30); ambas estaban pendientes al documentar esta corrección.
- Hasta que terminen las ejecuciones y se revisen los logs, no se declara que el entrenador compile, que las pruebas pasen ni que el MLP corregido haya entrenado.


## Tanda adicional — norma global numéricamente estable

- Se reemplazó la suma directa de cuadrados por suma de cuadrados escalada (LASSQ), que evita desbordar términos intermedios cuando la norma final todavía es representable.
- Se añadió una regresión con componentes `1e200`, que exige una norma finita próxima a `sqrt(2) * 1e200`, además de comprobar el rechazo de una norma que excede el rango finito de `Number`.
- Esta mejora es de estabilidad numérica; no demuestra por sí sola una mejora de aprendizaje. Debe validarse en CI antes de atribuirle resultados.
- Alcance limitado a los dos archivos de código/prueba y este registro dentro de `2/`. No se modifican workflows, corpus, credenciales ni checkpoints.
- Estado: cambio preparado para validación automática.

## Tanda de auditoría — contabilización de embeddings posicionales

- La revisión del paso de entrenamiento Transformer encontró que `dX` actualiza dos bloques de parámetros independientes: embeddings de tokens y embeddings posicionales. La norma global contabilizaba el gradiente una sola vez.
- Se corrigió el cálculo para contar dos contribuciones de norma (sin duplicar ni modificar el buffer), de modo que el clipping refleje todos los parámetros que reciben esa derivada.
- Se añadió una prueba que exige norma `sqrt(50)` cuando el gradiente `[3,4]` se aplica a dos bloques independientes.
- Es una corrección del umbral efectivo de clipping del Transformer; no debe confundirse con una mejora de loss ni de calidad hasta que el entrenamiento y la evaluación comparativa terminen.
- Estado: pendiente de CI.

## Ajuste adicional — clipping para gradientes pequeños

- Se eliminó el piso artificial `1e-12` del denominador del factor de clipping. Ese piso alteraba la razón exacta cuando la norma y el umbral eran positivos y menores que `1e-12`.
- El factor ahora conserva la razón `umbral / norma` para toda norma no nula y usa escala `1` cuando la norma es exactamente cero.
- Se añadieron regresiones para norma `5e-13` con umbral `1e-13` (escala esperada `0.2`) y gradiente nulo.
- Pendiente de validación CI junto con las correcciones de la tanda anterior.


## Corrección del contrato del perfil nativo — 18-12-2026

- Una ejecución de integración del commit anterior registró cuatro fallos idénticos en las pruebas nativas Tatoeba/Wikisource/MOT: el informe pareado rechazaba el perfil de entrenamiento por contener un parámetro de modelo no reconocido.
- La causa fue una omisión en `NATIVE_PROFILE_MODEL_RANGES`: el productor `resolveData30NativeTrainingConfig` ya incluía `perExternalLocaleSampleLimit` dentro de `model`, pero el validador del informe no lo permitía.
- Se añadió el rango explícito `[1, 1000]`, coherente con el límite del productor, y una regresión que verifica que el valor se conserva en el perfil validado y fingerprinted.
- Esta corrección no relaja la validación: el campo sigue siendo entero acotado y queda incluido en la huella exacta del perfil. No cambia datos, particiones, licencias, ni hiperparámetros efectivos del entrenamiento.
- Evidencia previa: en la ejecución de integración del SHA `2d7cd3a...`, cuatro pruebas fallaron con `training profile contains unsupported model settings`; 1.823 pruebas pasaron y 4 fallaron en esa suite. La ejecución no corresponde al HEAD actual y no se presenta como validación de esta corrección.
- La corrección queda pendiente de la nueva CI; no se afirma aún que las pruebas nativas hayan pasado ni que exista un resultado de entrenamiento nuevo.

## Corrección de aserción de CI — 18-12-2026

La ejecución de integración del commit anterior detectó una prueba que esperaba el texto «no es finito», mientras que el validador emite «contiene valores no finitos». El comportamiento de rechazo de gradientes NaN ya era correcto; el fallo estaba en la expresión regular de la prueba. Se alineó la aserción con el mensaje real. En la misma ejecución aparecieron cuatro fallos de perfil nativo por el campo `perExternalLocaleSampleLimit`; el contrato productor/validador y sus pruebas de límites ya se corrigieron en commits posteriores. La nueva suite debe confirmar ambas correcciones; no se consideran aprobadas hasta CI.
