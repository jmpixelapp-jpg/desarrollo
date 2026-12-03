# Ejecución privada de corpus externo y perfiles n-gram — 2026-12-03

## Alcance de la ejecución

Este protocolo activa una única preparación real del flujo ya implementado en Área 1:

- Fuente consultada: Tatoeba, mediante el registro de idiomas y filtros de licencia que aplica el adquiridor del proyecto.
- Cobertura solicitada: los 30 idiomas base.
- Límite: hasta 4.000 registros por idioma, en páginas de hasta 1.000 registros.
- Robustez de red configurada: timeout de 15 segundos por solicitud y presupuesto de reintentos de 60 segundos.
- Uso: adquisición privada → auditoría de derechos/integridad → manifiesto con hash → lector streaming verificado → auditoría de calidad → perfil Unicode de n-gramas de caracteres.

## Aislamiento y privacidad

El workflow escribe el lote y el perfil únicamente bajo `RUNNER_TEMP`. No debe copiar oraciones al repositorio, crear artefactos descargables ni conservar datos fuera del runner efímero. El informe de salida contiene métricas, estado y hashes; no debe imprimir texto fuente. El perfil declara explícitamente que ni las oraciones crudas ni las cadenas de n-gramas se conservan.

## Qué significa «entrenamiento» aquí

La operación construye perfiles estadísticos Unicode de n-gramas de caracteres a partir de los registros verificados. **No entrena un modelo neuronal ni implementa por sí sola comprensión semántica, morfología o traducción.** La cobertura de 30 idiomas es una condición técnica de adquisición/entrenamiento, no una certificación de calidad lingüística.

## Criterios de aceptación de la ejecución

El workflow solo debe terminar con éxito si:

1. Los 30 idiomas tienen datos y no hubo errores de adquisición.
2. La auditoría no registra incidencias y el manifiesto queda listo.
3. Los conteos y el SHA-256 del manifiesto coinciden con el lector streaming.
4. La auditoría de calidad analiza exactamente los registros del manifiesto sin almacenar ni imprimir texto crudo.
5. El perfil se entrena con el mismo número de registros verificados, coincide el SHA-256 recalculado y declara `neuralModelTrained: false`.
6. El resultado declara cobertura completa de los 30 idiomas y confirma almacenamiento temporal privado, sin escritura en el repositorio ni subida de artefactos.

Un fallo o una lengua sin registros debe dejarse como brecha explícita; no se completa con muestras sintéticas ni se cuenta como cobertura real. Los recuentos por idioma son descriptivos, no umbrales de suficiencia lingüística.

## Disparador

La ejecución de una sola vez está asociada al paso «One-time live expanded private external-data preparation and profile training» de `.github/workflows/area-1-runtime-and-corpus.yml`, que se activa mediante el marcador `[live-private-external-training-data-4000]` en el mensaje del commit. Los resultados deben revisarse desde los logs de ese workflow antes de actualizar cualquier contador de cobertura.
