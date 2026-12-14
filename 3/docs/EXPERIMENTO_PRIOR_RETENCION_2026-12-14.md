# Experimento de prior de retención menos saturado — 2026-12-14

## Estado
Implementación experimental v0.16.1; pendiente de CI y entrenamiento externo reproducible. No promover.

## Problema observado
En el candidato stateful v0.16.0 (workflow 49234660384, artefacto 16725609324), el prior de retención 0,9 permaneció prácticamente constante tras una época:
- media observada de compuerta: 0,8999501;
- mínimo/máximo: 0,8997308 / 0,9000567;
- norma L2 de proyección de entrada de compuerta: 0,0019175;
- norma L2 de proyección recurrente: 0,0002089.
El candidato no emitió predicciones positivas en el test weak-label. En ranking, Memory obtuvo ROC-AUC 0,6806 y AP 0,6433, pero su recall de decisión fue 0. No se debe confundir ranking con clasificación ni ajustar el umbral usando test.

## Hipótesis
El prior 0,9 deja la compuerta relativamente saturada y limita la magnitud de su derivada logística a 0,09. Cambiar únicamente el prior a 0,8 eleva esa derivada inicial a 0,16 (1,78x) y duplica la mezcla inicial de contenido candidato (0,2 frente a 0,1). Esto puede permitir que las proyecciones aprendan retención dependiente del token/contexto con mayor rapidez durante el presupuesto de una época.

La contrapartida esperada es menor persistencia inicial: la semivida de una señal retenida pasa aproximadamente de 6,58 tokens (0,9) a 3,11 tokens (0,8). Por eso el cambio es experimental: puede mejorar la actualización y selectividad, pero también degradar memoria de largo alcance. El test decidirá si la hipótesis merece conservarse, no se presupone una mejora.

## Cambio implementado
- Solo cambia el prior inicial de retención: 0,9 → 0,8.
- Versión del motor: 0.16.0 → 0.16.1.
- Identificador de arquitectura versionado de v14 a v15.
- Se añade aserción de contrato para impedir que el reporte oculte el prior realmente usado.
- No cambian datos, particiones, etiquetas, tokenizer, tamaño oculto, BPTT, tasa de aprendizaje, seed, épocas, umbral ni función de pérdida.

## Comparación requerida
Reutilizar el mismo paquete externo fijado, los mismos IDs de ejemplos y los mismos work splits del run 49234660384:
- 2.495 train, 179 calibration y 232 test;
- 35 obras, separación 31/1/3;
- seed 3012026;
- tokenSize 24, hiddenSize 16, maxTokens 96, BPTT 192, una época, learning rate 0,025, clipping 100.
Comparar v0.16.1 contra el candidato v0.16.0 ya registrado y contra baseline v0.8.1. No usar test para seleccionar umbrales ni hiperparámetros.

## Criterios de decisión
1. Comprobar que la compuerta se aparta del prior de forma medible y que sus distribuciones varían por tarea/locale sin valores degenerados.
2. Comparar ranking por tarea (ROC-AUC/AP) en el mismo test weak-label.
3. Informar recall/precision/F1 de decisión por tarea; no elegir umbrales usando test.
4. Vigilar regresiones en tareas, idiomas y variantes representadas.
5. Conservar solo si la señal de aprendizaje mejora sin un deterioro relevante de recuperación de memoria; de lo contrario revertir o investigar otra parametrización.
6. Mantener `goldEvaluation=false` y `productionEligible=false`.

## Limitaciones
Etiquetas débiles, test pequeño y desbalanceado; test cubre solo tres variantes exactas. La comparación no demuestra comprensión humana ni generalización a las 97 variantes. La compuerta inicial menos saturada puede perjudicar retención; se necesita evidencia independiente y, finalmente, evaluación gold humana.
