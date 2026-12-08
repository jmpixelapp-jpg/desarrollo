# DATA-30 + RUNTIME-30 + COMPRENSIÓN-30 — Seguimiento paralelo (2026-12-08)

## Objetivo operativo

Continuar en paralelo la adquisición/preparación de corpus autorizados (DATA-30), el entrenamiento y la inferencia propios (RUNTIME-30), y los adaptadores/evaluación narrativa (COMPRENSIÓN-30), manteniendo procedencia, licencias, privacidad y pruebas reproducibles.

## Estado observado en GitHub Actions

| Ejecución | Estado observado | Evidencia |
|---|---|---|
| Área 3 — calidad literaria | Éxito | Run 47962780729, commit `5cffdb02e4f637b6d7a098a20b833441ecf03078` |
| Integración Área 2 → Área 3 | Éxito | Run 47962780711 terminó correctamente |
| Integración transversal 1–2–3 | Run anterior cancelado tras completar suites y 34 pruebas de integración; sustituido por nueva ejecución | Run 47962780809 cancelado; 34/34 pruebas de integración aprobadas en sus logs. Nueva ejecución #47963465224 activa en commit `5e5dcb8` |
| Integración Área 2 → Área 3 | En curso | Run #47963465169, commit `5e5dcb8` |
| Entrenamiento multitarea COMPRENSIÓN-30 | Éxito técnico con weak labels; sin corpus externo | Run #47963465091: 2.985 pruebas aprobadas; 3.656 ejemplos train, 1.496 calibración, 10.368 evaluación, `externalExamples=0`; informe publicado |
| Adquisición y entrenamiento privado RUNTIME-30 | Éxito en rama de trabajo; main aún requiere verificación | Run 47959191464, rama `work/runtime30-add-portuguese-public-domain-work-2026-12-07`, commit `6d5890d` |

La ejecución de calidad del Área 3 ya ha pasado después de que main incorporara los metadatos `title` y `authorOrRightsholder` requeridos en el manifiesto de derechos (commit `f7245394...`). Una propuesta duplicada de esa misma corrección se cerró para evitar mantener dos cambios equivalentes.

## Registro de fuentes autorizadas revisado

La allowlist versionada `1/data/external-corpus/authorized-literature-sources-v1.json` contiene 141 entradas candidatas: 31 archivos de sentence-collector CC0 de Common Voice, 102 obras de la colección CC0 con comprobación individual de dominio público, 7 obras de Project Gutenberg y 1 escaneo público indonesio. Las 30 lenguas base tienen al menos dos entradas registradas. Este recuento describe fuentes autorizadas en el manifiesto, NO obras ya descargadas, texto validado, ejemplos admitidos ni entrenamiento completado.

El commit `95e5e9a8` endurece el workflow privado de COMPRENSIÓN-30: no permite informar éxito de entrenamiento externo si faltan ejemplos reales de train y test, evaluación externa y al menos dos obras distintas revisadas en derechos.

## Entrenamiento real verificado en rama de trabajo

El run #47959191464 terminó `success` y sus logs completos fueron recuperados. En esa ejecución se observaron 144 fuentes individualmente permitidas adquiridas y validadas en 30 idiomas base; 1.665.170 puntos de código muestreados; 1.247.148 ejemplos de entrenamiento neuronal; dos épocas; pérdida final 3,478640745 y NLL de holdout 3,593680952 con 415.766 ejemplos. El motor neuronal reportó `neuralModelTrained=true`. El motor especialista procesó 1.728 documentos en nueve capas: morfología, sintaxis, relaciones gramaticales, semántica, relaciones semánticas, pragmática, pragmática cultural, modismos y ambigüedad. Se generaron perfiles/checkpoints locales temporales; los logs confirman que el texto original no se persistió ni subió.

**Límite crítico:** el almacenamiento privado no estaba configurado: `RUNTIME30_CHECKPOINT_STORE_URL`, `RUNTIME30_CHECKPOINT_STORE_TOKEN` y `RUNTIME30_CHECKPOINT_ENCRYPTION_KEY` estaban vacíos. El job lo declara expresamente y no reclama persistencia incremental. No hay artefactos publicados; el checkpoint de 45.853.489 bytes y los otros outputs quedaron en el directorio temporal del runner y se eliminaron al finalizar. Este entrenamiento real ocurrió en una rama de trabajo y no demuestra todavía que los resultados estén integrados en `main`.

El mismo informe registra `variantTrainingStatus=not-trained-separately` e `independentGoldValidation=false`: las 97 variantes no han sido entrenadas/evaluadas independientemente y no hay validación gold independiente. Los 30 idiomas base sí estuvieron en el entrenamiento, pero esto no equivale a comprensión demostrada.

El run #47960493717 sigue apareciendo `in_progress` sin actualización posterior y sin logs recuperables (`BlobNotFound`); no se debe confundir con el run exitoso anterior ni declarar que haya finalizado.

La ejecución #47960712393 acabó en `failure` con la matriz macOS cancelada; los jobs Ubuntu y Windows y el preflight de TypeScript terminaron `success`. La causa del estado global requiere revisar el detalle del run, no atribuirla a un error de adquisición.

- La integración Área 2 → Área 3 más reciente (#47962780711) terminó correctamente; su éxito valida contratos/pruebas, no acredita adquisición externa nueva.
- Las pruebas sintéticas y las auditorías de contratos no se contabilizan como corpus real ni como comprensión demostrada.

## Evidencia que todavía falta

- La ejecución privada RUNTIME-30 #47960493717 continúa reportada `in_progress` desde 01:12 UTC, sin actualización posterior y con `BlobNotFound` al recuperar logs. No se puede confirmar progreso ni resultado final.
- El workflow transversal #47962780809 fue cancelado por GitHub después de que los logs registraran suites de Área 1 y Área 2 aprobadas y 34/34 pruebas reales de integración aprobadas. No se marca como éxito global. Una nueva ejecución #47963465224 está activa en el commit `5e5dcb8`.
- La integración Área 2 → Área 3 #47963465169 está activa.
- COMPRENSIÓN-30 #47963465091 terminó su entrenamiento multitarea con 3.656 ejemplos de train, 1.496 de calibración y 10.368 de evaluación; el informe declara `externalExamples=0`. Es un entrenamiento técnico con weak labels, no entrenamiento con corpus externo autorizado ni gold humano. El workflow aprobó 2.985 pruebas y publicó un informe agregado.
- El run #47959191464 sigue siendo la evidencia de entrenamiento externo real: 144 fuentes en 30 idiomas base, pero ocurrió en una rama de trabajo. No prueba que los pesos/modelo estén integrados en `main`.
- No existe persistencia durable del checkpoint ni recuperación incremental verificada; faltan los tres secretos del almacén privado cifrado.
- La cobertura de 30 idiomas base en ese entrenamiento no demuestra entrenamiento independiente de las 97 variantes ni validación gold humana independiente.
- Las pruebas sintéticas, weak labels y auditorías de contratos no se contabilizan como corpus externo real ni como gold humano.

## Restricción de custodia

No editar ni fusionar archivos de `2/` mientras siga pendiente el handoff explícito de custodia DATA-30. Continuar únicamente con auditoría, pruebas de integración y trabajo independiente en las otras áreas, sin interferir con los colaboradores activos.

## Próximos pasos

1. Configurar los tres secretos del almacén privado cifrado y ejecutar pull → entrenamiento → push → pull de verificación, sin exponer claves ni checkpoints.
2. Integrar el entrenamiento real exitoso desde la rama de trabajo mediante PR revisada, sin sobrescribir cambios ajenos.
3. Diagnosticar el run #47960493717 estancado y comprobar la nueva integración transversal #47963465224 y Área 2→3 #47963465169.
4. Incorporar corpus externo autorizado y validación independiente gold a COMPRENSIÓN-30; completar métricas por idioma y particiones separadas para las 97 variantes.
5. Resolver la persistencia con los secretos de almacenamiento configurados por el propietario y verificar pull → entrenamiento → push → pull.
6. Mantener corpus reales, sintéticos, weak-label y gold humano separados; documentar cada resultado medido.
