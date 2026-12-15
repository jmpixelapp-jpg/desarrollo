# DATA-192 — primera ejecución neuronal real y evidencia reproducible

**Fecha:** 15 de diciembre de 2026  
**Área:** 2 — DATA-30 / motor neuronal propio  
**Workflow:** [Folder 2 producers and Folder 3 consumers #49589491707](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49589491707)  
**Commit probado:** `f5d0c53c81cc37ea79d803ab05826d4922d82a87`  
**Job:** `152702692707` — `Verify Folder 2 producers and Folder 3 consumers`

## Evidencia de entrenamiento ejecutado

La suite de Carpeta 2 ejecutó el test de integración `tests/train-data30-neural-motor.test.mjs`. Ese test invocó el entrenador completo, no un mock ni un fixture de modelo, y volvió a invocarlo contra el mismo directorio privado para comprobar la recuperación de checkpoints.

Salida registrada por GitHub Actions:

```json
{
  "sourceDocuments": 1940,
  "trainDocuments": 1164,
  "validationDocuments": 194,
  "testDocuments": 582,
  "mlpSamples": 1920,
  "transformerSamples": 1920,
  "heldOutBitsPerByte": 5.41310559957862,
  "heldOutPerplexity": 226.6887463723218,
  "evaluatedLanguages": 30,
  "evaluatedVariants": 97
}
```

La ejecución tardó aproximadamente 15,3 segundos dentro del test. El test pasó y comprobó, además, que:

- Los documentos de train, validation y test mantienen cobertura de 30 idiomas y 97 tags exactos.
- MLP y Transformer consumen el mismo presupuesto de muestras y el tokenizador compartido.
- La evaluación held-out se calcula por idioma y por variante sin mezclar los documentos de test con entrenamiento.
- Se escriben tokenizer, modelos, informe y checkpoints de época en un directorio privado temporal de la prueba.
- Una segunda invocación recupera las épocas completadas de ambos modelos y conserva el historial de pérdidas.
- No se publican textos, pesos ni checkpoints en el repositorio.

## Resultado de CI

El workflow terminó `success`. La suite de Carpeta 2 pasó, al igual que la suite de Carpeta 3 y la integración real 2→3. En el job, el test de motor neuronal aparece como subtest 1476 aprobado; el total de la suite de Carpeta 3 fue 3.069 aprobados y cero fallos, y la integración 2→3 fue 19/19.

## Interpretación correcta

Esto acredita que el entrenador neuronal propio MLP y Transformer ejecutó optimización real sobre los 1.940 escritos originales asistidos por IA del proyecto, con particiones por documento, checkpoints reanudables y evaluación held-out agregada para 30/97.

Los valores `5.4131 bits/byte` y `226.6887 perplexity` son una primera línea base experimental. **No hay todavía una comparación emparejada antes/después que permita afirmar mejora**, ni una prueba de comprensión narrativa, calidad literaria, dominio de variantes o aptitud de producción. Los documentos siguen clasificados como asistidos por IA, no humanos y no gold.

## Siguiente tanda de máximo impacto

1. Conservar esta ejecución como baseline inmutable y añadir comparación automática contra cada nuevo checkpoint con el mismo test set y la misma configuración.
2. Exigir métricas por cada uno de los 30 idiomas y 97 tags, junto con macro-promedios que no permitan que los idiomas con más muestras oculten regresiones minoritarias.
3. Aumentar el presupuesto efectivo de entrenamiento de forma equilibrada, midiendo el coste y evitando que los límites actuales de 32 muestras por locale y 120 por idioma recorten innecesariamente los datos.
4. Incorporar fuentes externas únicamente tras validar licencia, release, derechos de la obra/transcripción, procedencia y hash; mantenerlas separadas del corpus propio y registrar los ejemplos que realmente llegan al optimizador.
5. Mantener checkpoints y reportes detallados fuera de GitHub; publicar únicamente métricas agregadas y evidencia reproducible.

**Estado:** entrenamiento neuronal real ejecutado y probado en CI; baseline medido; mejora comparativa y competencia lingüística siguen pendientes. No declarar DATA-30 terminado.
