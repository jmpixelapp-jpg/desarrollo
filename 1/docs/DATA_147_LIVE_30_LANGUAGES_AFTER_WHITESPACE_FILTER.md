# DATA-147 — reejecución live Tatoeba tras filtro DATA-146

**Área:** Carpeta 1  
**Rama:** `main`  
**Estado:** ejecución activada; resultado pendiente  
**Fecha:** 2026-12-02

## Antecedentes

El ensayo DATA-138 alcanzó temporalmente 115.414 registros, 30/30 idiomas y cero errores de API, pero el lector streaming bloqueó una fila árabe por whitespace periférico. El runner era temporal y no dejó corpus/modelo persistente. DATA-146 incorpora `surrounding-whitespace` en el normalizador Tatoeba y la misma regla en la auditoría, sin reescribir el texto de origen.

## Configuración de esta ejecución

El marcador de commit `[live-private-external-training-data-4000]` activa el paso especial del workflow de Área 1. Usa el código actual de `main`:
- todos los 30 idiomas base;
- hasta 4.000 registros aceptados por idioma (objetivo teórico 120.000; disponibilidad efectiva variable);
- 1.000 registros por página;
- timeout de 15.000 ms por petición y presupuesto de reintentos de 60.000 ms para toda la adquisición;
- circuito abierto al agotarse el presupuesto;
- progreso de página e idioma solo con contadores;
- adquisición, auditoría, manifiesto, lector streaming verificado y perfil estadístico Unicode DATA-140;
- recálculo independiente del SHA-256 del modelo;
- salida exclusivamente en `RUNNER_TEMP`, sin artifacts ni contenido de corpus/modelo en Git.

## Puertas de aceptación

El job solo pasa si hay datos en los 30 idiomas, cero errores de adquisición, auditoría sin incidencias, total y hashes del manifiesto/lector coincidentes, entrenamiento de todas las filas verificadas y SHA-256 del perfil coincidente con el recálculo independiente. Los descartes `surrounding-whitespace` se informan como rechazados, no se escriben ni se alteran.

El perfil creado es estadístico ortográfico de n-gramas Unicode; no es un LLM, red neuronal ni modelo de comprensión narrativa.

## Contabilidad

No sumar los 115.414 registros temporales del intento anterior a esta ejecución. No declarar este ensayo como persistencia local del propietario ni como corpus humano/gold. Solo contabilizar datos y perfil después de leer el resultado completo del workflow y confirmar todas las puertas.