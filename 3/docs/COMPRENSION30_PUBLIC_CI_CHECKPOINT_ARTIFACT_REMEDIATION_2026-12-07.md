# COMPRENSIÓN-30 — corrección de exposición de checkpoints en CI público

**Fecha:** 7 de diciembre de 2026  
**Ámbito:** workflow `.github/workflows/comprension30-neural-training.yml`  
**Rama:** `area3/private-neural-checkpoint-artifact-guard-20261207`, dependiente de la rama activa de PR #421.

## Hallazgo

`PROJECT_PERMISSIONS.md`, sección de checkpoints y artefactos, establece que los artefactos CI públicos solo pueden contener hashes, metadatos no sensibles y métricas agregadas. Los checkpoints y pesos del modelo deben permanecer privados.

El repositorio `jmpixelapp-jpg/desarrollo` es público. El workflow de COMPRENSIÓN-30 subía mediante `actions/upload-artifact@v4`:
- `3/artifacts/comprension30-neural-model.json` (checkpoint/pesos propios);
- `3/artifacts/comprension30-neural-training-report.json` (informe de entrenamiento).

GitHub permite descargar artefactos de workflow a cualquier persona con acceso de lectura al repositorio. La configuración de este workflow establecía 30 días de retención. El artefacto no contiene el corpus bruto según las rutas subidas, pero el checkpoint sigue siendo un peso de modelo que la política prohíbe publicar.

## Artefactos anteriores identificados

Se verificaron siete artefactos descargables del workflow, marcados por GitHub como no expirados. Seis vencen el 6 de enero de 2027 y uno vence el 5 de enero de 2027:

| Run | Artifact ID | Tamaño |
|---|---:|---:|
| [47752490093](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47752490093) | 16031076231 | 17.602 bytes |
| [47652319162](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47652319162) | 15989081073 | 18.053 bytes |
| [47753698906](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753698906) | 16031236670 | 17.600 bytes |
| [47753736315](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753736315) | 16030904171 | 17.600 bytes |
| [47753769939](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753769939) | 16031635715 | 17.600 bytes |
| [47753930540](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47753930540) | 16030448726 | 17.600 bytes |
| [47754160958](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754160958) | 16030264912 | 17.600 bytes |

Los seis artefactos se llaman `comprension30-neural-multitask` y corresponden al mismo workflow. El artefacto 15989081073 pertenece a una ejecución anterior y también aparece como no expirado. Esta lista recoge siete IDs verificados en las ejecuciones inspeccionadas; no se interpreta como inventario histórico universal de todo el repositorio.

## Remediación implementada

- Se eliminó el paso `actions/upload-artifact@v4` que publicaba el checkpoint y el informe.
- Se añadió un paso `if: always()` que elimina los archivos `comprension30-neural-model.json` y `comprension30-neural-training-report.json` del runner al terminar, incluso cuando falla un paso previo.
- Los logs conservan solamente la salida agregada que produce el entrenador; no se sube el checkpoint a artifacts.
- Se añadió la prueba `tests/neural-training-workflow-privacy.test.mjs`, que falla si el workflow vuelve a incluir una acción de subida de artefactos y verifica la limpieza local.
- El entrenamiento futuro puede seguir ejecutándose en el runner; este cambio no altera los datos, hiperparámetros, arquitectura ni métricas calculadas.

## Artefactos anteriores: acción manual pendiente

El conector de GitHub disponible en esta ejecución permite consultar y descargar artefactos, pero no ofrece una operación para eliminarlos. Por ello, no se afirma que los seis artefactos anteriores hayan sido borrados.

Para retirarlos inmediatamente, una persona con permiso de escritura debe abrir cada run de la tabla en **Actions**, localizar el artifact `comprension30-neural-multitask` y usar la acción de eliminar artefacto. La expiración automática registrada es el 6 de enero de 2027; no conviene esperar a esa fecha si el checkpoint debe dejar de estar accesible ya.

## Validación

Validación observada en la primera revisión de esta rama:
- build de COMPRENSIÓN-30: success;
- limpieza local del checkpoint/informe: success incluso tras fallar una prueba anterior;
- el job global falló en una regresión preexistente de preparación débil: las etiquetas `reference`, `causal` y `coherence` no alcanzaron dos clases en train (61/62 pruebas focales pasaron). No es un fallo de privacidad, pero bloqueó la ejecución del resto de ese job.

Se separó el test estático de privacidad en un paso CI independiente, inmediatamente después del build. En el run posterior de revisión `47754829834`, el build y el test independiente de privacidad pasaron (`1/1`), y el paso de limpieza terminó success; el job global falló en tres contratos de admisión/entrenamiento ajenos a la prueba de privacidad. Los mensajes concretos exigen attestations independientes de derechos por capa que los fixtures de routing/admisión actuales no aportaron, en `multilingual-document-understanding-rnn.integration.test.mjs` y `narrative-neural-sequence-engine.test.mjs`. El entrenamiento y la suite completa se saltaron en ese run por la falla anterior.

**Validación completa de la configuración sin uploader:** el run `47754715056` en el HEAD `8c4bb218` terminó success: 2.944/2.944 pruebas, entrenamiento experimental ejecutado, limpieza de checkpoint/informe success y **cero artifacts** listados para el run. Entrenó 3.600 ejemplos internos, con `externalExamples=0`; cobertura de train 30/97 (30,93%) y evaluación weak-label 97/97, que no acredita cobertura lingüística humana de esas variantes. La etapa de paquete PD/CC0 se saltó explícitamente por falta de fragments/package.

La rama base siguió avanzando y el run posterior `47754829834` encontró tres fallos de integración de rights-attestation (no de publicación de checkpoint). Por eso la PR #441 sigue dependiente y requiere reconciliar estas pruebas con el contrato de derechos vigente antes de integrarse.

La prueba/ejecución anterior #47752490093 registró 2.932 tests aprobados y un entrenamiento real del RNN multitarea sobre 3.600 ejemplos, con `externalExamples=0`. El empaquetado PD/CC0 no se ejecutó por ausencia del paquete. El artefacto subido es una consecuencia de esa ejecución; la corrección aquí no reescribe su entrenamiento ni altera los resultados ya registrados.
