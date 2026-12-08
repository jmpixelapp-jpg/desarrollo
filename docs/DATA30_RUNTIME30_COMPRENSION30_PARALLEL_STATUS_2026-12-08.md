# DATA-30 + RUNTIME-30 + COMPRENSIÓN-30 — Seguimiento paralelo (2026-12-08)

## Objetivo operativo

Continuar en paralelo la adquisición/preparación de corpus autorizados (DATA-30), el entrenamiento y la inferencia propios (RUNTIME-30), y los adaptadores/evaluación narrativa (COMPRENSIÓN-30), manteniendo procedencia, licencias, privacidad y pruebas reproducibles.

## Estado observado en GitHub Actions

| Ejecución | Estado observado | Evidencia |
|---|---|---|
| Área 3 — calidad literaria | Éxito | Run 47962780729, commit `5cffdb02e4f637b6d7a098a20b833441ecf03078` |
| Integración Área 2 → Área 3 | Éxito | Run 47962780711 terminó correctamente |
| Integración transversal 1–2–3 | En curso | Run 47962780809; Área 1: 2.445 + 9 pruebas aprobadas, 0 fallos; Área 2: 1.315 aprobadas, 0 fallos; Área 3 pendiente de cierre del job |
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

- La ejecución de adquisición/entrenamiento privado #47960493717 sigue marcada `in_progress` desde 01:12 UTC, sin actualización posterior ni logs recuperables (`BlobNotFound`). No se puede confirmar que esté avanzando o que haya terminado; no cancelar mientras no exista evidencia de fallo.
- La ejecución #47962780809 permanece activa. Sus logs verifican 2.445 pruebas + 9 comprobaciones del Área 1 y 1.315 pruebas del Área 2, todas aprobadas hasta el punto registrado. El job todavía no ha terminado; falta confirmar Área 3 y el resultado global.
- El run #47959191464 es evidencia real de adquisición/entrenamiento, pero pertenece a una rama de trabajo y no prueba que el modelo o sus parámetros estén integrados en `main`.
- No existe persistencia durable del checkpoint ni recuperación incremental verificada; faltan los tres secretos del almacén privado cifrado.
- La cobertura de 30 idiomas base en ese entrenamiento no demuestra entrenamiento independiente de las 97 variantes ni validación gold humana independiente.
- Las pruebas sintéticas y las auditorías de contratos no se contabilizan como corpus real ni como comprensión demostrada.

## Restricción de custodia

No editar ni fusionar archivos de `2/` mientras siga pendiente el handoff explícito de custodia DATA-30. Continuar únicamente con auditoría, pruebas de integración y trabajo independiente en las otras áreas, sin interferir con los colaboradores activos.

## Próximos pasos

1. Configurar los tres secretos del almacén privado cifrado y ejecutar pull → entrenamiento → push → pull de verificación, sin exponer claves ni checkpoints.
2. Integrar el entrenamiento real exitoso desde la rama de trabajo mediante PR revisada, sin sobrescribir cambios ajenos.
3. Diagnosticar el run #47960493717 estancado y comprobar la finalización del run #47962780809.
4. Completar evaluación independiente gold y métricas por idioma; crear particiones y pruebas separadas para las 97 variantes.
5. Resolver la persistencia con los secretos de almacenamiento configurados por el propietario y verificar pull → entrenamiento → push → pull.
6. Mantener corpus reales, sintéticos, weak-label y gold humano separados; documentar cada resultado medido.
