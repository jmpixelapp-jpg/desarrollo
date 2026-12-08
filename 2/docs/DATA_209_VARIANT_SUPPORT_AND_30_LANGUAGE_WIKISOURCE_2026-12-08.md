# DATA-209 — separar tags observados de variantes con soporte de inferencia

**Fecha:** 2026-12-08  
**Estado:** código, reporte y gate CI actualizados; ejecución de validación pendiente.

## Problema encontrado en DATA-77

El informe anterior mostraba 97/97 tags con cobertura del 100% y el motor permitía seleccionar cualquier par idioma/variante si existía al menos un ejemplo. Al auditar `positiveClassSupportByTaskLanguageVariant`, se encontró que muchos tags regionales tenían exactamente un ejemplo de entrenamiento por tarea, uno de calibración y 18 de evaluación. Eso es presencia de una etiqueta, no evidencia suficiente para afirmar que el motor aprendió esa variante.

En la corrida previa, los 30 tags base tenían al menos 13 ejemplos de entrenamiento por tarea; los 67 tags regionales restantes tenían un solo ejemplo por tarea. El porcentaje 100% confundía observación de etiquetas con soporte real de enrutamiento.

## Corrección de arquitectura y evaluación

- El checkpoint ahora guarda `languageVariantTaskExampleCounts`: conteos por par exacto y por cada una de las ocho tareas.
- `supportsLanguageVariant` y `selectNarrativeNeuralSequenceEngineForDocument` requieren al menos dos ejemplos de entrenamiento por tarea y tag exacto. Un tag con un solo ejemplo por tarea queda fuera del enrutamiento y la inferencia se abstiene.
- El trainer construye el conjunto soportado con ese mínimo, y excluye los pares escasos de calibration/test puntuados. Esos ejemplos se contabilizan como abstenciones de variante no soportada, no como predicciones de éxito o fracaso.
- El informe distingue:
  - `observedVariants`: tags que aparecen al menos una vez en la partición;
  - `variants` y `coveragePercent`: tags que alcanzan el mínimo de soporte por tarea;
  - `missingVariantTags`: tags observados pero insuficientes para inferencia.
- El gate de CI verifica 30 idiomas, 97 tags observados y consistencia entre soporte y abstención; ya no exige falsamente 97 tags listos para inferencia.
- El formato de checkpoint cambia a versión `0.6.0` porque el nuevo campo de conteos es obligatorio.

## Límite de la nueva regla

Dos ejemplos por tarea son un mínimo de enrutamiento para evitar la afirmación más grave (un solo ejemplo equivale a una variante entrenada); no demuestran dominio lingüístico, dialectal ni regional. Las variantes deben seguir aumentando con corpus específicos, y la evaluación humana independiente continúa pendiente. No se declara producción ni gold.

## DATA-207 — estado Common Voice

El workflow privado ahora emite un recibo seguro si falta `MDC_API_KEY`, en lugar de fallar toda la validación. La corrida detectó que el secreto no está configurado; por tanto, no descargó ni entrenó los cinco paquetes predeterminados (`he,ko,da,vi,hi`). Ningún idioma de ese lote se cuenta como adquirido. Para habilitar la adquisición, el propietario debe añadir `MDC_API_KEY` en GitHub Settings → Secrets and variables → Actions y volver a ejecutar el workflow.

## DATA-208 — expansión Wikisource

El manifiesto ahora contiene 32 fragmentos de 30 idiomas base: se agregaron árabe, indonesio y turco con IDs/revisiones fijados y revisión asistida de derechos para Brasil. La revisión de derechos de `Turan` tiene confianza alta por la muerte del autor en 1924 y el plazo brasileño expirado; su procedencia textual conserva confianza media porque la página no identifica un facsímil fuente. La validación CI debe confirmar los metadatos antes de contar esos documentos como adquiridos.

## Criterios de aceptación

- type-check y suite de Área 3 pasan;
- validación de derechos confirma los 32 fragmentos, 30 idiomas base y CC BY-SA 4.0 de las transcripciones;
- entrenamiento con nuevo manifiesto informa conteos por idioma/tarea, soporte exacto y abstenciones;
- métricas de test se reportan solo en pares con soporte mínimo, con el resto contado como abstención;
- el modelo conserva `goldEvaluation=false` y `productionEligible=false`.
