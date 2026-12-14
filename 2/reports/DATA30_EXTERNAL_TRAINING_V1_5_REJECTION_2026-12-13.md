# DATA-30 — resultado real del entrenamiento externo v1.5 y siguiente experimento

Fecha de análisis: 2026-12-13
Ejecución: [49093989905](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/49093989905)
Commit entrenado: `45a0e7137cd92bd3d9005a4f9d4eba6d4be9b0f4`
Artefacto agregado: `16669191999` (se analizaron solo métricas agregadas; no se publican textos fuente).

## Adquisición y uso efectivo

| Fuente | Documentos preparados/admitidos | Muestras consumidas por el candidato v1.5 |
|---|---:|---:|
| Tatoeba CC0 | 86.970 | 562 |
| Wikisource (transcripciones CC BY-SA 3.0/4.0 de obras PD/CC0, con revisión de evidencia por obra) | 1.443 | 1.250 |
| AI4Bharat IndicCorpV2 (CC0) | 13.607 | 108 |

El candidato usó 94.759 muestras de entrenamiento en total, incluyendo corpus original del proyecto. Las tres fuentes externas aparecen en `trainingSamplesBySource`; esto acredita consumo, no cobertura externa homogénea en los 30 idiomas.

La cobertura agregada del conjunto de entrenamiento fue de 30 idiomas y 97 etiquetas de variante. Tatoeba aportó 20 idiomas; Wikisource aportó 30; IndicCorp aportó bengalí, hindi, tamil y urdu. No se debe interpretar la cobertura agregada como si cada fuente cubriera por separado los 30 idiomas/97 variantes.

MOT v1.11 no fue admitido en esta ejecución: el control de seguridad de archivo/layout lo clasificó como `unsafe-archive-or-layout`. No se contó como dato adquirido ni entrenado.

## Resultado v1.5: rechazado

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
1. El workflow comparaba `indicLicense` con `CC0-1.0`, mientras el informe registra `cc0-1.0`.
2. El control medía la longitud de `calibrationMacroByVariant`, que es un resumen macro de cinco campos, en vez de comprobar `calibrationByVariant`, que contiene las 97 métricas individuales.

Se añadió `2/scripts/verify-external-v1-5-training-report.mjs` y sus pruebas. El workflow ahora:
- normaliza la licencia IndicCorp antes de comparar;
- valida las 97 entradas reales de `calibrationByVariant`;
- exige consumo efectivo de Tatoeba, Wikisource e IndicCorp;
- permite elegir solo entre los candidatos experimentales controlados v1.5, v1.6 y v1.7;
- exige robustez verdadera y held-out independiente en 97 variantes.

La nueva puerta debe rechazar correctamente el informe histórico v1.5, porque no pasa robustez. No se deben cambiar las condiciones para convertir el resultado actual en aprobado.

## Siguiente experimento v1.6/v1.7

Se agregaron dos experimentos pareados, sin cambiar seed, épocas, tasa de aprendizaje ni presupuesto total:
- v1.6: arquitectura embedding 16 / hidden 32, techo externo 256 por idioma.
- v1.7: la misma arquitectura, techo externo 128 por idioma.

La motivación es verificable en la ejecución previa: el candidato de mayor capacidad v0.9 tuvo 22/97 regresiones, peor decil 6,29559 y delta de exactitud macro +0,00807, pero su máxima regresión individual 0,31259 superó el límite 0,25. v1.4 con arquitectura menor y techo 256 redujo la máxima regresión a 0,24042 y mantuvo el peor decil, pero tuvo 26/97 variantes regresivas. Los experimentos nuevos combinan la capacidad de v0.9 con los techos de dosis externa para comprobar si pueden cumplir simultáneamente todos los umbrales.

No se afirma que v1.6 o v1.7 vayan a pasar; son candidatos a medir. La puerta selecciona solo un candidato que realmente pase robustez y tenga held-out independiente. Si ninguno pasa, la ejecución queda rechazada.

## Estado

No se promueve v1.5 ni v0.7 a producción. La etapa integrada RNN multitarea tiene su propio informe y debe evaluarse por separado. No se publican pesos ni texto fuente privado.

## Validación de la puerta y corrección de prueba

La primera suite completa del área 2 ejecutada sobre la revisión de la puerta generalizada encontró un único fallo de prueba: la expectativa buscaba el texto antiguo `did not pass`, mientras el nuevo verificador informa `no v1.5-v1.7 candidate passed robust calibration`. El comportamiento del verificador fue el correcto (rechazó un candidato no robusto); se corrigió la expresión regular de la prueba para esperar el mensaje nuevo. Las otras pruebas de esa suite no registraron fallos. La ejecución CI de la revisión posterior está en cola/en curso y debe confirmar el arreglo.

Las 14 pruebas unitarias específicas del verificador se ejecutaron con Node.js 22 en un fixture aislado: 14 correctas, 0 fallidas. Esta comprobación local no sustituye al CI completo.
