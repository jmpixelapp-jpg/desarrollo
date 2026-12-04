# DATA-144 — adquisición Tatoeba reanudable con checkpoints privados

> **HISTÓRICO / SUPLANTADO — NO EJECUTAR:** esta ficha describe un pipeline, adquisición, auditoría o importación anterior de material lingüístico externo. La política vigente `OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03` permite solo consulta lícita como referencia para desarrollo independiente; no autoriza copiar/descargar, importar, procesar, probar con texto externo, entrenar, redistribuir ni integrar esos materiales. No reutilizar corpus, perfiles o resultados históricos. Consultar [PROJECT_PERMISSIONS.md](../../PROJECT_PERMISSIONS.md) y [AGENTS.md](../../AGENTS.md).


**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** Área 1 CI aprobada para la versión de compatibilidad actual; integración cruzada pendiente de cierre  
**Fecha:** 2026-12-02

## Objetivo

Una descarga larga puede detenerse por timeout, límite de API, corte de CI o cierre del proceso. DATA-144 conserva cada página aceptada en un checkpoint privado para continuar después sin volver a construir el corpus desde cero ni duplicar registros.

## Comandos

Adquisición directa:

```bash
npm run acquire:tatoeba --prefix 1 -- --languages=all --max-per-language=4000
npm run acquire:tatoeba --prefix 1 -- --languages=all --max-per-language=4000 --resume
```

Preparación privada con manifiesto y lector:

```bash
npm run prepare:external-training-data --prefix 1 -- --languages=all --max-per-language=4000
npm run prepare:external-training-data --prefix 1 -- --languages=all --max-per-language=4000 --resume
```

Pipeline completo hasta el perfil estadístico Unicode:

```bash
npm run prepare:and-train:external-profiles --prefix 1 -- --languages=all --max-per-language=4000
npm run prepare:and-train:external-profiles --prefix 1 -- --languages=all --max-per-language=4000 --resume
```

En todos los casos, el destino predeterminado está bajo `1/data/external-corpus/acquired/`, excluido de Git. Los checkpoints, el corpus, los manifiestos y los perfiles no se suben como artifacts.

## Archivos privados

Durante una adquisición se conserva:
- `tatoeba-resume-state.json`: fecha y contrato exacto de idiomas/códigos de fuente, licencias, objetivo por idioma y tamaño de página.
- `tatoeba-{idioma}-{fecha}.partial.jsonl`: snapshot atómico de registros aceptados del idioma, actualizado después de cada página.
- `tatoeba-{idioma}-{fecha}.training.jsonl`: archivo final, solo cuando el idioma termina sin errores.
- `tatoeba-{fecha}.summary.json`: distingue `totalRecords` de archivos finales y `partialRecords`/`partialFiles` de checkpoints no terminados.

El checkpoint se reemplaza mediante archivo temporal y rename. Una interrupción durante una escritura conserva la última versión completa, no una línea JSONL cortada.

## Reanudación y validación

`--resume` solo acepta el mismo contrato de adquisición: mismos idiomas y códigos de Tatoeba, licencias, `max-per-language` y `page-size`. La fecha de captura original se recupera del estado guardado. `--resume` y `--overwrite` son incompatibles.

Antes de consultar de nuevo a Tatoeba, el importador lee y valida cualquier JSONL final/parcial existente: UTF-8 estricto, estructura exacta del registro, idioma, licencia, atribución, ID, texto y SHA-256. Rechaza registros duplicados, contenido alterado, archivos truncados o archivos que excedan el límite por idioma.

Por seguridad y sencillez, la reanudación vuelve a recorrer las páginas desde la primera consulta guardada por el endpoint y omite localmente IDs/textos ya aceptados. No depende de que el cursor de paginación temporal siga siendo válido. Puede volver a solicitar algunas páginas al origen, pero no duplica filas persistidas.

Los idiomas que ya tienen un archivo final válido se reutilizan sin volver a descargarlos. Si un idioma terminó correctamente sin registros, ese estado vacío también se conserva para que la reanudación no repita su consulta.

## Puertas de seguridad

- Cualquier ejecución con errores conserva el checkpoint y el resumen `partial-with-errors`; no produce un manifiesto aceptable ni entra al entrenamiento.
- La auditoría Tatoeba emite `incomplete-acquisition` si el resumen declara checkpoints parciales.
- Solo cuando todos los idiomas solicitados finalizan sin errores se publican los JSONL finales, se eliminan los checkpoints y se retira el estado de reanudación.
- Después, la preparación puede auditar, generar manifiesto y verificar el lector streaming; el pipeline combinado puede crear el perfil estadístico. No se generan validation/test a partir del corpus train.
- Si el checkpoint no supera validación, el proceso se detiene antes de hacer nuevas consultas. Para descartar expresamente el lote local y empezar desde cero existe `--overwrite`; esta opción es destructiva para los archivos de la fecha/idiomas seleccionados.

## Auditoría de los archivos físicos

La auditoría también inspecciona el directorio privado. La presencia de `tatoeba-resume-state.json` o de un archivo `.partial.jsonl` correspondiente a la fecha auditada bloquea el lote, incluso si los campos `status`, `partialRecords` o `partialFiles` del resumen se alterasen. Así, los checkpoints no pueden hacerse pasar por corpus completo mediante una edición del resumen.

## Límites

Reanudar conserva registros capturados y validados; no garantiza que Tatoeba mantenga exactamente el mismo orden o conjunto entre consultas. La repetición de páginas anteriores más la deduplicación por ID y hash por idioma evita duplicar registros ya guardados, pero no constituye una instantánea transaccional del proveedor.

Los checkpoints siguen siendo datos parciales, no corpus aprobado ni entrenamiento. No aumentan DATA-30/RUNTIME-30/COMPRENSIÓN-30. El perfil de n-gramas que pueda producir DATA-140 es una referencia estadística ortográfica, no un LLM ni un modelo neuronal.

## Evidencia CI

La primera versión completa del flujo y la recuperación de estados intermedios terminó en éxito:
- Área 1 [#47027984386](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47027984386): **1.765/1.765 pruebas PASS**, 0 fallos.
- Integración cruzada [#47027984368](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47027984368): `success`.

La prueba dedicada de interrupción/reanudación también pasó en Área 1 [#47027783614](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47027783614): 1.763/1.763, 0 fallos. Después se añadió una salvaguarda adicional para recuperar el caso de archivo final y checkpoint idénticos si el proceso se interrumpe entre ambos cambios. Una última mejora de compatibilidad con estados previos está en la CI actual; no se considera aprobada hasta que finalice.


## CI de la versión actual

La corrección de compatibilidad del estado guardado y comparación completa de snapshots quedó validada en Área 1 [#47028249965](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47028249965): **1.765/1.765 pruebas PASS**, 0 fallos y 0 cancelaciones. La integración cruzada [#47028250008](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47028250008) seguía `in_progress` al documentar este estado y no se declara aprobada todavía.
