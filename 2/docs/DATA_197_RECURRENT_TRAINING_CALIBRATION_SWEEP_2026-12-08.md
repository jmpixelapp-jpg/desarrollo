# DATA-197 — ajuste de entrenamiento recurrente con validación independiente

**Fecha:** 2026-12-08  
**Área:** 2 — seguimiento DATA-30 / integración COMPRENSIÓN-30  
**Código experimental:** `3/scripts/train-narrative-neural-multitask.mjs`  
**Ejecuciones nuevas:** [LitBank #48064496431](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48064496431) · [Wikisource #48064496231](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/48064496231)

## Motivo

La ejecución LitBank #48063873485 completó compilación, pruebas y entrenamiento real. La evaluación débil mostró alta variabilidad entre tareas y predicciones extremas en algunas clases: causal tuvo recall positivo 0; temporal 0,1878; event 0,1493; character 0,1404. En otras tareas la sensibilidad aumentó a costa de precisión. No se debe promover ese checkpoint como comprensión narrativa.

## Cambio experimental

Se amplió la comparación de entrenamiento de una a dos épocas por candidato y se redujo el rango de pesos de clase:

- Antes: exponentes `[1.0, 1.5, 2.0]`, una época por candidato.
- Ahora: exponentes `[0.5, 0.75, 1.0]`, dos épocas por candidato.
- El selector utiliza únicamente calibration para escoger el candidato.
- El split test permanece reservado y se consulta después de elegir configuración y calibrar umbrales.
- El presupuesto de operaciones sigue imponiendo un límite dinámico de tokens por documento; no se aumenta sin límite el coste de BPTT.

La hipótesis que se evalúa es que una ponderación positiva menos agresiva, junto con más pasadas, mejore el equilibrio entre recall y precisión. No se presupone que vaya a mejorar: se compararán macro-F1, balanced accuracy y métricas por clase/tarea.

## Datos y separación

- LitBank CC BY 4.0: solo spans fuente-anotados de character/reference/event/dialogue, train-only.
- Wikisource: obras y transcripciones con revisión de derechos por obra y licencia de transcripción separada; anotaciones generadas por IA marcadas como weak labels, train-only.
- DATA-77: conserva train/calibration/test por obra y los 30 idiomas/97 tags del corpus propio.
- Los ejemplos externos no se incorporan al test ni se usan para calibrar si su partición es train-only.

## Criterio de aceptación

No se declara una mejora por aumento de accuracy bruta. El nuevo experimento debe mostrar, en test reservado, cambios reproducibles en macro-F1 y balanced accuracy por tarea, sin empeorar de forma extrema la precisión positiva ni el recall positivo. Las etiquetas débiles se mantienen como tales; no equivalen a gold humano ni a evaluación lingüística nativa.

## Estado

El cambio de configuración quedó publicado en `main` en el commit `8ceab47445d9cff1d1a4ce21797b1a2ee66ee909`. Los workflows de reentrenamiento fueron encolados automáticamente. Los resultados deben añadirse cuando GitHub Actions complete ambos experimentos.
