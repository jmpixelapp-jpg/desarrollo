# DATA-193 — comparación emparejada de ejecuciones neuronales

**Fecha:** 15 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Alcance:** evaluación independiente del Transformer propio sobre el mismo conjunto held-out.

## Cambio implementado

Cada informe de `train:data30-neural-motor` incorpora ahora `evaluationIdentity`:

- SHA-256 calculado sobre la lista ordenada de IDs de documento, idioma, tag exacto y SHA-256 del texto NFC de cada documento test.
- Número de documentos held-out.
- Método de construcción del fingerprint.

El fingerprint no expone IDs ni texto. Permite rechazar comparaciones que hayan cambiado accidentalmente de partición o contenido de test.

Se añadió `scripts/compare-data30-neural-runs.mjs` y el comando:

```bash
npm --prefix 2 run compare:data30-neural-runs -- BASELINE_REPORT CANDIDATE_REPORT
```

El comparador:

1. Valida ambos informes y exige la misma huella held-out y arquitectura.
2. Exige métricas presentes para 30 idiomas y 97 tags en ambos informes.
3. Calcula delta de bits por byte general, por idioma y por variante; un delta negativo indica menor pérdida en el candidato.
4. Cuenta idiomas y variantes que mejoran o empeoran; además devuelve `worstRegressions` ordenado por delta positivo descendente, para priorizar los retrocesos más graves sin inspeccionar texto.
5. No modifica modelos, checkpoints ni informes originales.

La prueba `tests/compare-data30-neural-runs.test.mjs` verifica mejora agregada y por locale, rechazo de particiones distintas y rechazo de cobertura incompleta. La prueba del entrenador también exige que cada informe incluya un fingerprint válido.

## Uso reproducible

Conservar los dos `report.json` privados de ejecuciones distintas. Para comparar configuraciones, usar directorios privados de artefactos separados:

```bash
DATA30_NEURAL_ARTIFACT_DIR="$HOME/.data30-baseline" npm --prefix 2 run train:data30-neural-motor
DATA30_TRAINING_EPOCHS=4 DATA30_MAX_TRAINING_SAMPLES=12000 DATA30_PER_DOCUMENT_LIMIT=48 DATA30_PER_LOCALE_SAMPLE_LIMIT=96 DATA30_PER_LANGUAGE_SAMPLE_LIMIT=400 DATA30_EMBEDDING_SIZE=24 DATA30_HIDDEN_SIZE=48 DATA30_CONTEXT_LENGTH=8 DATA30_NEURAL_ARTIFACT_DIR="$HOME/.data30-candidate" npm --prefix 2 run train:data30-neural-motor
npm --prefix 2 run compare:data30-neural-runs -- "$HOME/.data30-baseline/report.json" "$HOME/.data30-candidate/report.json"
```

En Windows PowerShell, definir las variables con `$env:NOMBRE="valor"`. No ejecutar dos perfiles sobre el mismo directorio de checkpoints si se pretende una comparación independiente.

## Primera medición emparejada observada en CI — 15-12-2026

Workflow transversal #49608647877, commit del experimento `8eb9f7262f5337cc00b14c8ad542af7875ed7236`. En el log del job, el test integrado emitió:

- Mismo conjunto held-out: `sameHeldOutDocuments=true`.
- Baseline: 3 épocas, 1.920 muestras Transformer, 5.41310560 bits/byte.
- Candidato: 4 épocas, 3.840 muestras Transformer, 4.85311787 bits/byte.
- Delta agregado: **−0.55998773 bits/byte** (menor es mejor).
- Por idioma base: 27 mejoraron y 3 regresaron.
- Por tag exacto: 83 mejoraron y 14 regresaron.

Es una primera señal cuantitativa favorable en el promedio del test fijo, no una mejora uniforme: las regresiones por idioma y variante deben localizarse y orientar el próximo muestreo. La modificación posterior del test imprime las etiquetas exactas que regresan y sus deltas, ordenadas de mayor a menor regresión; esos nombres se aceptarán únicamente desde la siguiente ejecución del workflow sobre el commit que contiene ese diagnóstico.

En el mismo job, la suite de Área 2 terminó con **1.610/1.610 pruebas aprobadas, 0 fallos**. La auditoría técnica del corpus asistido por IA registró 30 idiomas, 97 tags y 291 documentos (3 por tag), 291 observaciones completas y 0 parciales. Esa auditoría también reporta probes con presupuestos deliberadamente limitados; “input audit complete” no equivale a revisión lingüística nativa ni a cobertura narrativa completa. Posteriormente, el workflow #49608647877 terminó **success**: las 34 pruebas de integración transversal también aprobaron (34/34, 0 fallos). El resultado confirma la ejecución del commit del experimento indicado, no el cambio posterior que añade etiquetas de regresión al log.

## DATA-194 — recibo de disponibilidad y equilibrio del muestreo (15-12-2026)

El informe del entrenador incorpora `trainingBalance` para MLP y Transformer, derivado del selector real de muestras:

- Disponibilidad de muestras elegibles por cada uno de los 30 idiomas base.
- Cuota común por idioma, presupuesto global, número de variantes por idioma y muestras efectivamente seleccionadas. El diagnóstico calcula también el límite configurable efectivo, considerando el tope por variante cuando el selector no equilibra familias de fuentes. Cuando el equilibrio por familias está activo, el selector no aplica ese tope por variante y el recibo lo refleja para no confundir una restricción inexistente con falta de corpus.
- Idiomas con disponibilidad mínima y máxima.
- Indicador `quotaLimitedByCorpus`, verdadero solo cuando la disponibilidad mínima es estrictamente menor que el límite configurado por idioma y el presupuesto global; así distingue falta de datos elegibles de un límite impuesto por hiperparámetros.
- Límites configurados por documento, variante y lengua.

El recibo contiene solo conteos y etiquetas de idioma; no publica textos, muestras ni identificadores. Una menor disponibilidad se convierte en señal concreta para priorizar adquisición, sin sobremuestrear artificialmente el idioma con menos datos. La prueba del motor verifica que ambos modelos reporten los 30 idiomas y que las cuotas declaradas sean coherentes con el entrenamiento. Una prueba unitaria adicional simula explícitamente un idioma con 12 muestras disponibles frente a una cuota de 80 (cuello de botella de corpus) y un escenario con disponibilidad de 100 frente a una cuota configurada de 80 (límite de presupuesto, no del corpus).

**Estado:** implementación y prueba añadidas; la validación del workflow que contiene este cambio está pendiente.

## Límites

- El comparador solo es válido si ambos informes usan exactamente el mismo test.
- Bits por byte y perplexity miden predicción del siguiente token; no miden comprensión narrativa, calidad literaria ni dominio dialectal.
- La cobertura 30/97 es cobertura de evaluación, no evidencia de calidad homogénea ni de datos humanos gold.
- Los informes y checkpoints contienen artefactos privados; no subirlos a Git.
- El cambio de código requiere CI verde antes de considerarlo validado en la rama.

**Estado:** fingerprint y comparador implementados; ejecución comparativa real pendiente de producir dos informes privados con la misma huella test.

## Evaluación emparejada automatizada en CI

La prueba integrada del entrenador ejecuta ahora dos entrenamientos reales en directorios privados temporales:

- Baseline: perfil de entrenamiento predeterminado.
- Candidato: 4 épocas, hasta 4.800 muestras, límite de 32 por documento, 64 por tag y 240 por idioma.
- Ambos usan el mismo corpus original, tokenizer determinista y conjunto held-out. El comparador exige que coincidan el fingerprint SHA-256 y la arquitectura.
- CI emite únicamente agregados: muestras/épocas, bits por byte antes/después y conteos de idiomas/variantes que mejoran o empeoran. Los modelos y textos se eliminan al terminar la prueba.

Esto permite medir una mejora o regresión real en CI sin guardar corpus ni pesos como artefactos. **No se presupone que el candidato mejore**: la dirección y magnitud se toman de la salida efectiva del workflow. Esta ampliación aún necesita un workflow verde antes de considerarse validada.
