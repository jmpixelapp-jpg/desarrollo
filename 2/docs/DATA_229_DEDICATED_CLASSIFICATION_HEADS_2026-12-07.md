# DATA-229 — cabezas de clasificación dedicadas para idioma y variante

**Fecha:** 2026-12-07  
**Proyecto:** DATA-30 + motor neuronal compartido  
**Rama:** `work/data30-neural-engine-main-20261206`  
**PR:** https://github.com/jmpixelapp-jpg/desarrollo/pull/395

## Cambio implementado

El motor `0.2.0-task-specific-heads-experimental` tenía nueve decodificadores independientes, pero todos resolvían el mismo objetivo autoregresivo de predicción de tokens. Esto no era una formulación adecuada para reconocer idioma base y variante regional.

Se añadieron dos cabezas de clasificación softmax independientes:
- `language-recognition`: clases derivadas del conjunto de idiomas base presentes en el catálogo DATA-30.
- `regional-variant`: clases derivadas de los tags BCP-47 exactos presentes en el catálogo.

Cada cabeza usa pesos y sesgos propios. Su entrenamiento calcula entropía cruzada categórica y propaga gradientes al codificador compartido, embeddings y embedding de tarea. La inferencia para estas tareas devuelve una etiqueta de clase, no una secuencia de tokens. Las etiquetas se limitan al catálogo cargado; una etiqueta no registrada provoca error.

Los demás objetivos activos siguen utilizando la cabeza token-autoregresiva:
- `morphology`, `syntax`, `context`, `comprehension`, `generation`.

Sus ejemplos actuales son proxies de reconstrucción o continuación, no funciones expertas completas. `semantics` y `translation` permanecen bloqueadas en las fuentes que no tienen supervisión adecuada. No se afirma que esta arquitectura sea Transformer, ni que demuestre comprensión o razonamiento general.

## Pruebas añadidas

Se añadió una prueba de dos idiomas y tres locales exactos que verifica:
- El espacio de clases base `[en, es]`.
- El espacio de clases regionales `[en, es, es-MX]`.
- La existencia de matrices independientes con el tamaño correcto.
- La inferencia clasificadora en ambas tareas.
- El rechazo de etiquetas fuera del catálogo.

Se corrigió además el cálculo del gradiente del codificador para usar los pesos previos a la actualización, evitando una mezcla de parámetros anteriores y posteriores dentro del mismo paso de backpropagation.

## Validación CI

El commit de las pruebas dispara:
- [Validación estricta DATA-30](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47757931201) — pendiente al documentar.
- [Adquisición y entrenamiento literario CC0](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47757931130) — pendiente al documentar.
- [Entrenamiento mixto de nueve objetivos](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47757931129) — pendiente al documentar.

No se presenta ninguna de esas ejecuciones como exitosa hasta que finalice y se inspeccionen sus logs y artefactos.

## Próximas mejoras

1. Añadir un objetivo de clasificación morfológica solo cuando exista una definición de etiqueta validada (rasgo/categoría morfológica) y ejemplos anotados o derivación formal verificable.
2. Añadir evaluación por documento y por locale, matriz de confusión, macro-F1, balanced accuracy y calibración para las dos cabezas clasificadoras.
3. Añadir gradient checking numérico para cabezas clasificadoras y decodificadores autoregresivos.
4. Diseñar tareas expertas para semántica, traducción y comprensión a partir de corpus con licencia y anotaciones/p pares verificables; no reutilizar proxies como etiquetas gold.
5. Mantener el split por documento y medir posible fuga de fuente/estilo.


## Resultado de validación — 2026-12-07

El primer CI tras introducir las cabezas clasificadoras detectó dos tests que todavía usaban texto libre (`casa azul`) como etiqueta de idioma. Se corrigieron los fixtures para usar las etiquetas de catálogo (`es`) en las dos tareas clasificadoras; no se relajó la validación de etiquetas.

La ejecución posterior [47758230189](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47758230189) terminó SUCCESS: syntax-check correcto y **1.340 tests PASS, 0 FAIL**. El test nuevo cubre dos idiomas y tres tags exactos, matrices clasificadoras, inferencia y rechazo de etiqueta desconocida.

La adquisición de corpus real también avanzó en paralelo y queda auditada en [DATA-230](DATA_230_TATOEBA_AND_PLEIAS_ACQUISITION_RESULTS_2026-12-07.md): Tatoeba CC0 86.963 frases en 20 idiomas base y PleIAs 18 documentos PD en alemán, ambos con artefactos publicados.
