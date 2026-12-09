# DATA-222 — Wikisource público integrado al entrenamiento autoregresivo

**Fecha:** 2026-12-09  
**Área:** 2 — DATA-30 / motor neuronal propio  
**Fuente:** Wikimedia Wikisource, 35 páginas fijadas de 33 obras en 30 idiomas base  
**Workflow:** [entrenamiento autoregresivo DATA-30](https://github.com/jmpixelapp-jpg/desarrollo/actions/workflows/area2-autoregressive-neural-lm-smoke.yml)

## Objetivo

Resolver la falta de una segunda fuente de texto narrativo largo que no requiera credenciales. El pipeline existente ya mantenía un manifiesto de 35 páginas con pins de pageId/revisionId, revisión asistida por IA por obra y evidencia de derechos. Este cambio conecta esos textos preparados al entrenamiento neuronal real.

## Tratamiento de derechos y procedencia

- La obra subyacente se admite como dominio público, con evidencia HTTPS por obra.
- La licencia de la transcripción se valida por separado contra la página y el pin exacto. El manifiesto vigente contiene CC BY-SA 4.0 y CC BY-SA 3.0.
- Se preservan atribución, título, autor, URL de origen y licencia cuando corresponde; no se elimina la obligación share-alike.
- La revisión de derechos es asistida por IA, no una certificación legal ni revisión humana independiente.
- Se verifican pageId, revisionId, idioma base exacto, URL, hash SHA-256 del texto, duplicados y conteos por licencia.
- Los textos permanecen en staging privado efímero; no se incorporan al corpus original DATA-30 ni a calibration/test.

## Integración neuronal

El nuevo adaptador `scripts/wikisource-neural-corpus-adapter.mjs` convierte únicamente registros preparados y validados a ejemplos `train`. Cada documento tiene límite de muestreo propio para evitar que obras largas dominen el entrenamiento. El entrenador rechaza recibos, manifiestos, hashes, licencias, atribuciones o pins que no coincidan.

El workflow autoregresivo ahora ejecuta en el mismo job:

1. Adquisición y validación de Tatoeba CC0 (86.954 frases, 20 idiomas).
2. Adquisición privada de 35 páginas Wikisource en 30 idiomas.
3. Entrenamiento con DATA-77 + Tatoeba + Wikisource.
4. Evaluación en las mismas particiones DATA-77 reservadas.
5. Ablación controlada: modelo DATA-77-only frente a modelo aumentado, con la misma semilla, los mismos hiperparámetros seleccionados y el mismo holdout.
6. Eliminación de todo el staging privado, checkpoints y reportes de texto.

## Límites de afirmación

La cobertura de fuente no equivale a comprensión lingüística. La comparación controlada permite medir si añadir estas fuentes mejora o empeora las métricas de predicción de caracteres en el holdout; no demuestra por sí sola comprensión narrativa, fluidez ni calidad humana. Se mantiene `humanGold=false` y `productionEligible=false`.

## Credenciales

La adquisición pública de Tatoeba y Wikisource no necesita claves. El workflow manual de Common Voice MDC también termina correctamente sin clave: muestra un aviso y omite el paso privado; la credencial solo se utiliza si el operador decide configurar ese flujo opcional.


## Hallazgo de la primera integración de entrenamiento

- La adquisición de Wikisource terminó correctamente: 35 páginas / 33 obras / 30 idiomas, con 3.211.655 bytes de texto preparado en staging privado. El origen devolvió respuestas HTTP 429 durante el lote; los reintentos configurados permitieron completar la adquisición.
- El primer intento de entrenamiento se bloqueó por una discrepancia de esquema: el adaptador exigía `workLicense` en el nivel superior del documento, mientras que el preparador lo conserva dentro de `wikisource.workLicense`. Además, los campos de revisión por página se normalizan (espacios recortados) antes de guardarse.
- Corrección: el adaptador valida la licencia de obra en su ubicación real y compara los campos de revisión normalizados con la página fijada y la garantía global del manifiesto. No se relaja la validación de licencias de transcripción, pins, hash ni atribución.
- El entrenamiento autoregresivo integrado debe repetirse; hasta que pase, las 35 páginas se cuentan como adquiridas/preparadas, no como entrenamiento completado.


## CI eficiente para cambios sucesivos

El workflow de entrenamiento usa ahora `cancel-in-progress: true` por rama/PR. Si se corrige el adaptador mientras una descarga pública larga sigue activa, GitHub cancela la ejecución obsoleta y prioriza el último commit, evitando repetir descargas con código que ya fue reemplazado.
