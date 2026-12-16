# DATA-30 — estabilidad del optimizador neuronal (2026-12-16)

## Cambio aplicado

Se incorporó clipping por norma global al paso de actualización del Transformer BPE en `2/scripts/neural-subword-language-model.mjs`.

- Umbral predeterminado: 1.0.
- Parámetro configurable: `gradientClipNorm`, validado entre 0 y 100.
- La misma escala se aplica a embeddings de tokens y posiciones, matrices de atención Q/K/V, capa feed-forward, proyección de salida y sesgos.
- Se rechaza explícitamente una norma de gradiente no finita antes de modificar pesos, evitando propagar NaN/Infinity silenciosamente.
- El umbral forma parte de la configuración serializada y de la huella del entrenamiento; un checkpoint con otra configuración no se reanuda como si fuera compatible.

## Prueba añadida

`2/tests/neural-subword-language-model.test.mjs` ahora entrena el Transformer de prueba con `gradientClipNorm: 0.5`, verifica que el umbral quede persistido, comprueba que los parámetros principales sigan siendo finitos y compara una segunda ejecución determinista con umbral 100 para demostrar que el clipping cambia efectivamente la actualización del optimizador.

## Commits

- `0c1f2f7fe9ba461c316f7581ee435913a249be5c` — clipping global.
- `7a23d6cd20b0e2a37755f0aa7d60dcb2cf490f21` — prueba de estabilidad.
- `fc9dd093c33ec916c891f58fb4d4a986159e1002` — rechazo de gradientes no finitos.
- `18671457d3c9e96773a5f84046f653658a09a6e2` — prueba de que el clipping modifica la actualización respecto al control de umbral alto.

Todos los archivos modificados están dentro de `2/`.

## Validación pendiente

Los workflows de integración asociados a los commits de esta tanda están en ejecución o pendientes. Hasta que finalicen no se afirma que la suite haya pasado ni que el clipping haya mejorado bits/byte en el corpus completo.

El smoke de entrenamiento previo `49790897479` sigue detenido en la etapa de entrenamiento DATA-77; el paso DATA-30 subléxico todavía no ha comenzado. No se atribuye a ese run ninguna métrica nueva de DATA-30.

## Criterio para aceptar la optimización

Comparar el mismo corpus, partición holdout, tokenizador, semilla, muestra, épocas y arquitectura con umbral anterior y clipping global. Conservar el cambio solo si las pruebas pasan, no aparecen valores no finitos y la evaluación no empeora de forma sistemática en los idiomas o variantes de menor cobertura. El clipping es una salvaguarda de estabilidad, no evidencia de comprensión lingüística.


## Segunda tanda: clipping global verificable por contrato (16-12-2026)

Se extrajo el cálculo de norma global a `measureGlobalGradientClip` en
`2/scripts/neural-subword-language-model.mjs`. El optimizador Transformer y
la prueba unitaria consumen la misma función. El helper:

- valida que todos los tensores sean arreglos tipados y que cada gradiente sea finito;
- calcula una única norma L2 conjunta, no una norma independiente por capa;
- devuelve un único factor de escala común y un indicador `clipped`;
- no modifica los tensores durante la medición, de modo que la aplicación del
  factor sigue centralizada en el paso de actualización.

La nueva prueba usa tensores con norma conjunta conocida (13), verifica el
factor exacto (0,5 para umbral 6,5), verifica el caso sin clipping y rechaza
NaN y umbral inválido. Esto prueba matemáticamente el mecanismo; no sustituye
una comparación de bits/byte ni una evaluación lingüística del modelo.

Commits de esta tanda:
- `cd1cdc87b8b81b6d61469bb38f167c6fa880b051` — helper reutilizable y conectado al optimizador.
- `83cc889944d7ef99f073f8b95d10df92b57163c6` — prueba directa de norma, escala y entradas inválidas.
- `a4f2141b0e424fac7ef0b2cf6dc2f7e3c92e5ab6` — limpieza del resultado consumido por el optimizador.

Validación CI de estos commits: pendiente de ejecución/confirmación al redactar esta actualización.
