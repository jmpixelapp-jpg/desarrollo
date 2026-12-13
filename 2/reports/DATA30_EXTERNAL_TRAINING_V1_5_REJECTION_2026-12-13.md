# DATA-30 — resultado real del entrenamiento externo v1.5

Fecha de análisis: 2026-12-13
Ejecución: [49093989905](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49093989905)
Commit entrenado: `45a0e7137cd92bd3d9005a4f9d4eba6d4be9b0f4`
Artefacto privado agregado: `16669191999` (se analizaron solo métricas agregadas; no se publican textos fuente).

## Adquisición y uso efectivo

| Fuente | Documentos preparados/admitidos | Muestras consumidas por el candidato v1.5 |
|---|---:|---:|
| Tatoeba CC0 | 86.970 | 562 |
| Wikisource (transcripciones CC BY-SA 3.0/4.0 de obras PD/CC0, con revisión de evidencia por obra) | 1.443 | 1.250 |
| AI4Bharat IndicCorpV2 (CC0) | 13.607 | 108 |

El candidato usó 94.759 muestras de entrenamiento en total, incluyendo corpus original del proyecto. Las tres fuentes externas aparecen en `trainingSamplesBySource`; esto acredita consumo, no cobertura externa homogénea en los 30 idiomas.

La cobertura agregada del conjunto de entrenamiento fue de 30 idiomas y 97 etiquetas de variante. Tatoeba aportó 20 idiomas; Wikisource aportó los 30; IndicCorp aportó bengalí, hindi, tamil y urdu. No se debe interpretar la cobertura agregada como si cada fuente cubriera por separado los 30 idiomas/97 variantes.

MOT v1.11 no fue admitido en esta ejecución: el control de seguridad de archivo/layout lo clasificó como `unsafe-archive-or-layout`. No se contó como dato adquirido ni entrenado.

## Resultado de v1.5: rechazado

El candidato `family-balanced-external-feed-external-ceiling-v1.5` comparó las 97 variantes, pero `robustCalibration.robustEligible` fue `false`.

| Métrica de calibración | Resultado | Umbral |
|---|---:|---:|
| Variantes regresivas | 25/97 (25,77 %) | máximo 19/97 |
| Regresión máxima individual | 0,22699 | máximo 0,25 |
| CE del peor decil | 6,35558 | máximo 6,60118 |
| Delta de exactitud macro | -0,01240 | mínimo -0,01 |

Falló por la proporción de variantes regresivas y por el descenso de exactitud macro. Que las otras dos métricas pasen no compensa estos fallos.

Evaluación held-out independiente de v1.5: 5.000 muestras, cross-entropy 3,50746, perplexity 33,36352 y exactitud del siguiente carácter 0,1706. La métrica held-out no se usa para seleccionar candidatos. Este resultado tampoco revierte el rechazo por calibración.

Como referencia, el candidato v0.7 del mismo informe obtuvo held-out CE 3,49557 y exactitud 0,1926, pero también falló robustez de calibración (34/97 regresiones; delta macro +0,01134). No es elegible para promoción con estos criterios.

## Causa exacta del fallo de workflow y corrección

El paso de verificación falló por dos defectos del control, no por falta de datos:
1. El workflow comparaba `indicLicense` con `CC0-1.0`, mientras el informe normaliza ese valor como `cc0-1.0`.
2. El control medía la longitud de `calibrationMacroByVariant`, que es un resumen macro de cinco campos, en vez de comprobar `calibrationByVariant`, que contiene las 97 métricas individuales.

Se añadió `2/scripts/verify-external-v1-5-training-report.mjs` y sus pruebas. El workflow ahora:
- normaliza la licencia IndicCorp antes de comparar;
- valida las 97 entradas de `calibrationByVariant`;
- exige consumo efectivo de Tatoeba, Wikisource e IndicCorp;
- exige `robustEligible === true` y 97 variantes en held-out;
- verifica los límites de regresión y exactitud antes de permitir que la etapa pase.

La nueva puerta debe rechazar correctamente el informe histórico v1.5: la prueba de aceptación usa una fixture robusta; el informe real no es robusto y debe fallar.

## Estado

No se promueve v1.5 ni v0.7 a producción. La ejecución también estaba entrenando el RNN multitarea integrado cuando se generó este análisis; sus resultados requieren el informe independiente de esa etapa. La nueva revisión de workflow y las pruebas quedan sujetas al CI de GitHub. No se publican pesos ni texto fuente privado.
