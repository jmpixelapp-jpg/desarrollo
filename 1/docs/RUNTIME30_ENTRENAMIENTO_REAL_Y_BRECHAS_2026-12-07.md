# RUNTIME-30 — informe de entrenamiento real y brechas verificadas (2026-12-07)

## Ejecución

- Workflow: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47733994670
- Job: `146350321297`
- Resultado: `success`; reporte: `trained-and-runtime-verified`.
- Adquisición validada: 136 fuentes del manifiesto autorizado, con eventos de adquisición para los 30 idiomas base.
- Perfil estadístico: 9.564 registros de entrenamiento y 11.629.783 puntos de código muestreados.
- Evaluación estadística holdout: top-1 1,0 y top-3 1,0 en los 30 idiomas. Es identificación de idioma sobre segmentos reservados de las mismas obras/fuentes, no evaluación de comprensión narrativa ni una prueba gold independiente.
- Motor neuronal: 1.426.353 ejemplos de entrenamiento, una época, ventana contextual de 8 puntos de código; 2.907.088 ejemplos de holdout; NLL media 2,637634. El motor predice el siguiente punto de código: esto acredita entrenamiento neuronal ejecutado, no razonamiento semántico.
- Motor especialista: preentrenamiento autosupervisado en 30 idiomas, nueve capas (morfología, sintaxis, relaciones gramaticales, semántica, relaciones semánticas, pragmática, pragmática cultural, idiomatismos y ambigüedad). El resumen de tokenización contabiliza 206.824 oraciones y 1.637.919 tokens.
- Verificación de integración: los tres motores se ejecutaron en los 30 idiomas base sin fallos técnicos por idioma.

## Métricas de cobertura neuronal en holdout

Cobertura total por ocurrencias: 81,46% (2.368.470 de 2.907.632 puntos de código). Cobertura de caracteres distintos: 10,49% (930 de 8.866). La diferencia importa: el modelo puede acertar caracteres frecuentes y seguir desconociendo gran parte del inventario gráfico.

| Idioma | Cobertura por ocurrencias | Cobertura de caracteres distintos |
|---|---:|---:|
| Chino | 21,73% | 0,35% |
| Japonés | 17,25% | 0,80% |
| Coreano | 34,69% | 0,65% |
| Tailandés | 25,77% | 13,33% |
| Tamil | 44,81% | 15,07% |
| Griego | 43,27% | 6,59% |
| Hindi | 42,09% | 18,87% |
| Bengalí | 43,20% | 25,58% |
| Árabe | 66,90% | 24,68% |
| Inglés | 96,95% | 41,84% |
| Español | 96,57% | 44,44% |

Estos resultados obligan a priorizar cobertura Unicode real por idioma y no solo el porcentaje agregado. Los resultados de siguiente carácter tampoco son comparables como una medida única de comprensión: la exactitud top-1 varía por distribución y escritura.

## Privacidad y persistencia

- El reporte final indica `rawTextPersisted=false` y `rawTextUploaded=false`.
- Se generó un bundle privado temporal de 68.909.597 bytes, SHA-256 `a934fcb7a3030579453ed643a2d0bea6378c01ebba9e0fd6ba3febf06fea334f`.
- El almacén remoto de checkpoints no estaba configurado (no había secretos de URL/token/clave); el workflow eliminó el directorio temporal al finalizar. No hay artefacto de entrenamiento publicado ni checkpoint duradero disponible para reanudar. No afirmar persistencia incremental.
- Checkpoint neuronal temporal: SHA-256 `21565f803eb76a00a41a40831c31b531ca0358dd7c0fcf7c62f8605ab7b60076`, 64.723 bytes.
- Checkpoint especialista temporal: SHA-256 `de1b5371948be264b01df1ec1c6ef8ad2586fdd65e03c109a314b9cbb56b3825`, 13.201.247 bytes.

## Brechas y próximos pasos ejecutables

1. Mejorar cobertura de caracteres distintos en CJK, Indic, tailandés y escrituras con alta cardinalidad: revisar selección de vocabulario, normalización y fallback de unidades desconocidas; medir por locale antes/después. No aumentar el vocabulario a ciegas porque la softmax completa eleva el coste de entrenamiento.
2. Incorporar un fallback subword/byte o un vocabulario Unicode adaptativo con presupuesto explícito por escritura; mantener compatibilidad versionada de checkpoint y pruebas de regresión.
3. Mantener separadas las señales de preentrenamiento distributivo y los análisis lingüísticos basados en recursos revisados. La falta de recursos revisados debe seguir produciendo abstención.
4. Construir conjuntos gold independientes por idioma/variante, revisados por personas competentes, para evaluar morfología, sintaxis, relaciones, semántica, pragmática, idiomatismos, ambigüedad y tareas narrativas.
5. Configurar y probar el almacén remoto privado cifrado de checkpoints antes de afirmar continuidad entre ciclos.
6. DATA-30 continúa adquiriendo y auditando fuentes por locale; el catálogo de 30 idiomas no certifica 97 variantes ni volumen equilibrado.
7. COMPRENSIÓN-30 continúa con separación estricta train/calibration/test, procedencia por documento y abstención ante señales heurísticas no concluyentes.

## Interpretación correcta

Este ciclo demuestra adquisición, entrenamiento estadístico, entrenamiento neuronal de siguiente punto de código, preentrenamiento autosupervisado especialista y ejecución integrada en 30 idiomas base. No demuestra todavía comprensión semántica humana, razonamiento general, generación multilingüe de calidad, validación gold independiente ni cobertura completa de 97 variantes.
