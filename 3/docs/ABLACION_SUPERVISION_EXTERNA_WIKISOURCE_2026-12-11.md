# COMPRENSIÓN-30 — evaluación de supervisión externa Wikisource

**Fecha:** 2026-12-11  
**Estado:** no aceptado como entrenamiento multitarea principal; se conserva como experimento de investigación.

## Diseño comparable

Todos los candidatos usan el mismo test fijo: 1.296 documentos, 10.368 ejemplos, mismos criterios y mismo baseline DATA-77. El corpus externo se asigna solo a train. Los checkpoints privados se eliminan tras cada workflow; los informes agregados se conservan.

- Baseline DATA-77 #2307: 3.686 ejemplos train; calibración macro-task positive F2 = 0,3680.
- Wikisource cap 24, run #515: 2.560 ejemplos externos, 33 obras; 6.246 ejemplos train; calibración macro F2 = 0,2434.
- Wikisource cap 8, run #524: 1.218 ejemplos externos, 33 obras; 4.904 ejemplos train; calibración macro F2 = 0,2721. 30 idiomas/97 variantes, 100% externo train-only.
- El candidato cap 8 confirmó continuidad en el RNN: 33 grupos, 1.218 ejemplos, máximo de 5 capítulos reales y profundidad media 1,351. El contexto se muestreó por capítulo real, no por fragmento.

## Test fijo: F1 y F2 de la clase positiva

| Tarea | Baseline F1/F2 | Cap 24 F1/F2 | Cap 8 F1/F2 |
|---|---:|---:|---:|
| Personajes | 0,1538 / 0,1059 | 0,0444 / 0,0631 | 0,0536 / 0,0759 |
| Memoria | 0 / 0 | 0,0675 / 0,1104 | 0 / 0 |
| Acontecimientos | 0,1818 / 0,2750 | 0,1538 / 0,1556 | 0,1649 / 0,2439 |
| Diálogo | 0,2013 / 0,3017 | 0,1694 / 0,1794 | 0,2079 / 0,3326 |
| Referencias | 0,5181 / 0,5678 | 0,4836 / 0,5743 | 0,4103 / 0,3801 |
| Temporalidad | 0,2518 / 0,3781 | 0,1994 / 0,2645 | 0,1062 / 0,0886 |
| Causalidad | 0,0782 / 0,0709 | 0,0562 / 0,0507 | 0,0631 / 0,0652 |
| Coherencia | 0,2027 / 0,2935 | 0,0220 / 0,0254 | 0,0858 / 0,1243 |

## Falsos positivos / falsos negativos

| Tarea | Baseline FP/FN | Cap 24 FP/FN | Cap 8 FP/FN |
|---|---:|---:|---:|
| Personajes | 3 / 52 | 163 / 52 | 161 / 51 |
| Memoria | 0 / 73 | 328 / 59 | 0 / 73 |
| Acontecimientos | 426 / 78 | 118 / 113 | 400 / 86 |
| Diálogo | 504 / 91 | 169 / 135 | 627 / 74 |
| Referencias | 355 / 190 | 511 / 166 | 195 / 308 |
| Temporalidad | 627 / 92 | 437 / 141 | 90 / 196 |
| Causalidad | 67 / 98 | 68 / 100 | 110 / 98 |
| Coherencia | 382 / 82 | 218 / 137 | 417 / 116 |

## Decisión

Ninguna configuración externa supera el baseline en calibración global ni evita regresiones. Cap 24 produce 328 falsos positivos en memoria; cap 8 vuelve a F2=0 en memoria y degrada temporalidad y coherencia. Aunque algunos F2 mejoran en diálogo y referencias en un candidato, el conjunto no cumple la regla de no degradación.

El hecho de que los 1.218 ejemplos lleguen al RNN y de que el motor procese cinco capítulos confirma integración técnica, no comprensión. Se rechaza el uso de estas etiquetas débiles como supervisión multitarea general.

## Siguiente cuello de botella

La memoria y la causalidad requieren supervisión relacional explícita: hechos vinculados a personajes, recuperación de hechos previos, eventos con participantes, y pares causa→efecto. Las etiquetas actuales de presencia/ausencia de señales léxicas no entrenan esas operaciones. No se ajustará el test fijo para ocultar el problema; se necesita construir una partición de anotaciones humanas independientes antes de afirmar una mejora semántica.
