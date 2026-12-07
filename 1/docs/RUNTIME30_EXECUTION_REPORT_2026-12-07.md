# RUNTIME-30 — informe verificable de ejecución

**Fecha del registro:** 2026-12-07  
**Repositorio:** `jmpixelapp-jpg/desarrollo`  
**Rama:** `main`  
**Workflow:** [#47754018866](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866)  
**Job:** [146413155345](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47754018866/job/146413155345)  
**Estado:** `success`

## Resultado confirmado

El workflow ejecutó adquisición de las fuentes aprobadas, entrenamiento estadístico, entrenamiento del motor neuronal propio, preentrenamiento de perfiles especialistas, comprobación de consumo por runtime y eliminación de temporales. Los once pasos del job terminaron en `success`; no se generaron artefactos descargables.

| Indicador | Resultado registrado |
|---|---:|
| Idiomas base procesados por el entrenamiento | 30/30 |
| Recursos nuevos procesados por el modo estadístico | 141 |
| Recursos nuevos procesados por el modo neuronal | 141 |
| Puntos de código usados por el muestreo neuronal | 1.432.486 |
| Ejemplos de entrenamiento neuronal | 1.430.846 |
| Idiomas entrenados por el motor neuronal | 30 |
| Tamaño del vocabulario neuronal | 6.295 (límite 8.192) |
| Ventana de contexto neuronal | 8 puntos de código |
| Secuencias de entrenamiento por idioma | 12 |
| Checkpoint neuronal temporal | 2.213.216 bytes |
| Bundle temporal de checkpoints | 72.242.953 bytes |

El log identifica el modelo como `runtime30-position-aware-char-context-v4`, modo estadístico `full-rebuild`, modo neuronal `initial-training` y modo especialista `initial-full-corpus-rebuild`.

## Integridad, privacidad y trazabilidad

- `rawTextPersisted=false` y `rawTextUploaded=false`.
- `neuralModelTrained=true`.
- `independentGoldValidation=false`.
- SHA-256 del checkpoint neuronal temporal: `74456e342b5c20565117cb1f55efda200fe5442257bc87efe2e95be496bc74f9`.
- SHA-256 del bundle temporal: `d11fcad735eab33641cf9b56ab2668fa53324f037b14c9bc0192aeb07a33ef18`.
- El job ejecutó el paso de limpieza que elimina el directorio temporal al finalizar. Los hashes permiten identificar los artefactos de esa ejecución, pero **no** significan que los pesos estén retenidos. No hay checkpoint persistente disponible acreditado por este workflow.
- No se publicaron corpus, textos brutos, OCR, checkpoints ni artefactos de entrenamiento.

## Límite crítico: variantes regionales

El propio informe de entrenamiento registra:

`variantTrainingStatus = not-trained-separately; all corpus documents are assigned to their 30 base-language profiles`.

Por tanto, el resultado acredita entrenamiento por los 30 idiomas base, **no entrenamiento separado ni aceptación de las 97 variantes**. Los tags regionales presentes en los metadatos de fuentes tampoco prueban cobertura de todas las variantes objetivo. Se requiere un ciclo posterior con asignación locale-específica, particiones y métricas por variante; no se debe inferir rendimiento regional a partir del perfil base.

## Alcance real de los motores

- **Estadístico:** rebuild de perfiles con las 141 fuentes procesadas. El perfil de n-gramas es una señal ortográfica/distribucional, no comprensión lingüística.
- **Neuronal propio:** entrenamiento real confirmado de v4 con 30 idiomas y ventana de ocho puntos de código. El objetivo registrado es predicción contextual local de caracteres; no demuestra por sí mismo morfología, sintaxis, semántica ni pragmática.
- **Lingüístico especialista:** el pipeline ejecutó el modo de preentrenamiento especialista sobre el corpus. Sus agregados no equivalen a análisis lingüístico validado ni sustituyen los recursos explícitos por idioma/variante.
- **Integración/evaluación:** el job verificó el consumo del bundle por el runtime. Esta ejecución no constituye evaluación lingüística independiente ni aceptación interna completa de las cinco capas por cada variante.

La CI técnica focal que verificó el nuevo schema y las regresiones del preentrenamiento está documentada en [#47634270618](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47634270618): 2.385/2.385 pruebas y 9/9 guardas reportadas como aprobadas. Esa CI es evidencia técnica, no gold lingüístico.

## Próximas tareas técnicas

1. Implementar retención privada persistente de checkpoints con control de acceso, versionado, manifiesto, hash y restauración comprobable; mantenerlos fuera del repositorio y de artefactos públicos.
2. Añadir muestreo, perfiles, evaluación y reporte separados por locale para las 97 variantes, sin etiquetar una variante como cubierta por herencia del idioma base.
3. Ampliar los objetivos neuronales más allá de predicción de caracteres únicamente cuando exista una tarea propia definida, datos autorizados adecuados y evaluación reproducible.
4. Ejecutar la matriz IA por idioma, variante y capa: morfología, sintaxis, semántica contextual, pragmática/cultura, integración y robustez adversarial; registrar abstenciones y fallos.
5. Medir regresiones, latencia, memoria y generalización por escritura, género y región. No convertir pérdida de entrenamiento en una medida de comprensión.

## Criterio de comunicación

Este informe separa adquisición/entrenamiento ejecutados, verificación técnica, integración observada y capacidades aún no demostradas. No declara las 97 variantes terminadas, no atribuye validación humana y no afirma que exista un checkpoint persistente.


## Verificación posterior del commit — CI #47763075665 / #47763075720

La ejecución posterior a este informe terminó correctamente:

- Runtime Node.js 26 en Windows, Ubuntu y macOS: **3/3 jobs success**.
- QA de Área 1: **2.435/2.435 pruebas aprobadas**, 0 fallidas; type-check/build, auditoría de normalización Unicode, tablas Unicode generadas y benchmark ejecutados.
- Guardas de política de corpus: **9/9 pruebas aprobadas**, incluidos rechazo de CC-BY, fuentes no verificadas y fuentes fuera de allowlist.
- Verificación de muestras originales: **90 muestras propias en 30 idiomas (3 por idioma)**; las revisiones nativas permanecen pendientes y el contador de corpus empírico de ese paquete de muestras propias es 0.
- Las etapas de adquisición Tatoeba, Universal Dependencies y Common Voice del workflow general quedaron **skipped**. No las cuento como adquisición ni entrenamiento en esta ejecución.
- El informe de cobertura de paquetes sigue mostrando estados parciales, con pares variante/familia faltantes, no verificados o sin aprobación. Por tanto, CI verde no equivale a cobertura lingüística completa.

Ejecuciones: [matriz y QA #47763075665](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47763075665) · [guardas #47763075720](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47763075720).

**Conclusión actualizada:** la base TypeScript compila y supera las regresiones técnicas en tres sistemas operativos; el pipeline de entrenamiento privado anterior está acreditado por #47754018866. La cobertura de 97 variantes, los recursos lingüísticos aprobados por variante, la evaluación IA completa y la retención remota de checkpoints todavía no están acreditados. El entrenamiento neuronal sigue siendo predicción local de siguiente carácter, no comprensión profunda.
