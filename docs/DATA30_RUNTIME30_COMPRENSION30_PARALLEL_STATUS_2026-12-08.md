# DATA-30 + RUNTIME-30 + COMPRENSIÓN-30 — Seguimiento paralelo (2026-12-08)

## Objetivo operativo

Continuar en paralelo la adquisición/preparación de corpus autorizados (DATA-30), el entrenamiento y la inferencia propios (RUNTIME-30), y los adaptadores/evaluación narrativa (COMPRENSIÓN-30), manteniendo procedencia, licencias, privacidad y pruebas reproducibles.

## Estado observado en GitHub Actions

| Ejecución | Estado observado | Evidencia |
|---|---|---|
| Área 3 — calidad literaria | Éxito | Run 47962113232, commit `f7245394f84bbea35ed9dc38689054d00961518e` |
| Integración Área 2 → Área 3 | Éxito | Run 47962113363 terminó correctamente |
| Integración transversal 1–2–3 | En curso | Run 47962113197; la interpretación de borradores sintéticos terminó y la suite del Área 1 está activa |
| Adquisición y entrenamiento privado RUNTIME-30 | En curso | Run 47960493717; paso de adquisición/entrenamiento sigue activo |

La ejecución de calidad del Área 3 ya ha pasado después de que main incorporara los metadatos `title` y `authorOrRightsholder` requeridos en el manifiesto de derechos (commit `f7245394...`). Una propuesta duplicada de esa misma corrección se cerró para evitar mantener dos cambios equivalentes.

## Registro de fuentes autorizadas revisado

La allowlist versionada `1/data/external-corpus/authorized-literature-sources-v1.json` contiene 141 entradas candidatas: 31 archivos de sentence-collector CC0 de Common Voice, 102 obras de la colección CC0 con comprobación individual de dominio público, 7 obras de Project Gutenberg y 1 escaneo público indonesio. Las 30 lenguas base tienen al menos dos entradas registradas. Este recuento describe fuentes autorizadas en el manifiesto, NO obras ya descargadas, texto validado, ejemplos admitidos ni entrenamiento completado.

El commit `95e5e9a8` endurece el workflow privado de COMPRENSIÓN-30: no permite informar éxito de entrenamiento externo si faltan ejemplos reales de train y test, evaluación externa y al menos dos obras distintas revisadas en derechos.

## Evidencia que todavía falta

- La ejecución de adquisición/entrenamiento privado #47960493717 sigue activa desde 01:12 UTC; no se han podido obtener sus logs temporales (GitHub devuelve BlobNotFound) ni artefactos publicados. Esto no demuestra por sí solo que el job haya fallado.
- La integración Área 2 → Área 3 sí terminó correctamente; su éxito valida contratos/pruebas, no acredita adquisición externa nueva.
- No se ha confirmado el número nuevo de obras externas adquiridas, fragmentos admitidos ni ejemplos externos entrenados.
- Las pruebas sintéticas y las auditorías de contratos no se contabilizan como corpus real ni como comprensión demostrada.
- La cobertura de 30 idiomas base y 97 variantes no se declara completa hasta disponer de resultados lingüísticos independientes por idioma/variante.

## Restricción de custodia

No editar ni fusionar archivos de `2/` mientras siga pendiente el handoff explícito de custodia DATA-30. Continuar únicamente con auditoría, pruebas de integración y trabajo independiente en las otras áreas, sin interferir con los colaboradores activos.

## Próximos pasos

1. Dejar terminar el run privado 47960493717; verificar resultados, errores, limpieza de fuentes y persistencia del checkpoint.
2. Obtener el resultado final de 47962113197.
3. Si falla una prueba, localizar el primer error causal y corregirlo en una rama aislada del área correspondiente.
4. Ejecutar y verificar la adquisición de las 141 entradas permitidas, registrar rechazos y errores de red por fuente, y confirmar que cada recurso realmente descargado pase licencia/permiso, atribución cuando aplique, revisión por obra/jurisdicción y checksum/procedencia.
5. Reportar métricas reales por idioma/variante y separar explícitamente datos reales, sintéticos, weak-label y gold humano.
6. Actualizar este documento con resultados medidos, sin estimar cobertura o aprendizaje a partir de builds solamente.
