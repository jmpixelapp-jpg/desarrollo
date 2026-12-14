# DATA-30 — adquisición Wikisource reanudable con checkpoints

**Fecha:** 2026-12-14  
**Ámbito:** exclusivamente `2/`  
**Estado:** implementación preparada; validación CI pendiente de la ejecución de esta rama.

## Incidencia verificada

La ejecución `49238890439` terminó antes de entrenar. Su log confirma dos desajustes independientes:

- El workflow antiguo intentó reconstruir el snapshot histórico Tatoeba `2026-12-08`. El archivo oficial disponible no coincidía con el tamaño ni con el SHA-256 fijados. No se modificó el pin ni se trató el archivo nuevo como si fuera el snapshot antiguo.
- El mismo workflow fijó Wikisource en 35 páginas aunque el manifiesto vigente tenía 47. El importador rechazó el límite insuficiente. El flujo nuevo debe usar el manifiesto y su versión reales, sin reducir silenciosamente el conjunto.

## Cambio práctico

Se modificó `scripts/run-wikisource-pinned-public-seed.mjs` para conservar el HTML de cada revisión exacta que ya pasó la validación:

1. Antes de reutilizar un HTML, el proceso vuelve a descargar y verificar la metadata de Wikisource: `pageId`, `revisionId`, título y licencia de transcripción.
2. El HTML de una revisión se almacena en `.private-training-corpus/wikisource-checkpoints/<datasetVersion>/`, fuera del repositorio y dentro del espacio ya excluido por `.gitignore`.
3. Cada página tiene un recibo con idioma, IDs exactos, versión del dataset, licencia, longitud y SHA-256. Los archivos usan permisos privados; el HTML y el recibo se escriben mediante archivos temporales y renombrado.
4. Un checkpoint incompleto, manipulado, de otra versión, idioma, revisión o licencia nunca se admite: se descarga de nuevo.
5. Si la adquisición se interrumpe, una nueva invocación en el mismo workspace privado vuelve a comprobar la metadata y reutiliza solo las revisiones HTML cuyo hash coincide. No vuelve a descargar todas las páginas ya completas.

La metadata no se reutiliza como si fuera actual. Los recibos agregados siguen sin publicar textos fuente, URLs por documento ni identificadores documentales. No se modificaron licencias, pins, etiquetas históricas ni umbrales de admisión.

## Pruebas añadidas

Se añadieron pruebas para dos invariantes operativos:

- Reanudar tras un fallo transitorio y demostrar que una página ya descargada se reutiliza solo después de comprobar metadata y SHA-256.
- Detectar un HTML alterado frente al recibo y volver a descargarlo, reutilizando otra revisión intacta.

La prueba de adquisición existente también verifica la creación de checkpoints y conserva la salida agregada sin texto fuente. La ejecución CI de esta rama debe confirmar la suite completa antes de contar el cambio como validado.


## Límites de persistencia e integración

Los checkpoints quedan en el disco privado del workspace que ejecuta el script. Se ha probado que una segunda invocación en ese mismo workspace reanuda y verifica los HTML; **no se afirma persistencia automática entre ejecuciones hospedadas de GitHub Actions**, porque un runner nuevo no comparte el disco del anterior y el workflow actual no guarda ese directorio en un cache/artefacto. No se publican textos fuente para simular esa persistencia. Garantizar reanudación entre runners requiere una integración de cache privado en la workflow.

Además, `.github/workflows/area2-external-corpus-intake.yml` (fuera del ámbito autorizado `2/`) ejecuta Tatoeba, Wikisource e IndicCorpV2 en un mismo job y su verificador exige muestras de las tres fuentes. Por eso un fallo terminal de Wikisource puede bloquear el entrenamiento aunque Tatoeba ya esté preparado. No se modificó el workflow externo ni se atribuye resuelta esa dependencia. La independencia real de fuentes requiere una modificación coordinada de ese orquestador/verificador fuera de `2/`, o una vía de ejecución independiente autorizada.

## Qué no se contabiliza todavía

Este cambio mejora la recuperación de descargas; **no equivale a una adquisición nueva ni a entrenamiento neuronal**. Los textos de Wikisource solo se contabilizarán cuando el preparador confirme las páginas y el optimizador registre muestras efectivamente consumidas. Tatoeba solo se contará con la descarga fresca fechada y su recibo CC0 verificable. Los modelos siguen siendo experimentales y no se afirma comprensión semántica general ni aptitud de producción.

## Siguiente comprobación

Validar la suite de `2/` y el workflow de adquisición fresca desencadenado por el cambio de este importador. Después, revisar el recibo: documentos preparados, muestras por fuente/idioma, evaluación held-out de 30 idiomas y 97 variantes y limpieza de staging privado.
