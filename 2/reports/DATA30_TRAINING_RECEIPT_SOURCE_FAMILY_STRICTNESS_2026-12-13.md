# DATA-30 — cierre estricto de familias de procedencia en recibos de entrenamiento

Fecha: 2026-12-13

## Cambio práctico

Se endureció `verifyIntermediateExternalDose` en `scripts/neural-training-candidate-policy.mjs`. El recibo de la dosis intermedia ahora debe declarar exactamente dos familias, sin categorías adicionales ni implícitas:

- `project-original`
- `licensed-external`

Ambos contadores deben ser enteros positivos y su suma debe coincidir exactamente con el total de muestras, que a su vez debe conciliar con el desglose de los 30 idiomas. Antes, un contador extra de otra familia con valor cero podía pasar inadvertido si el total seguía coincidiendo.

Se añadieron pruebas negativas para una familia no clasificada y para un total de familias que no concilia. Esto protege la trazabilidad del entrenamiento: un futuro recibo no podrá etiquetar silenciosamente como autorizado un origen que no haya pasado por la política de DATA-30.

## Alcance y límites

- Solo se modificaron archivos dentro de `2/`.
- No se añadieron secretos, API keys ni datos fuente al repositorio.
- No se alteraron los límites de muestras ni se relajaron las políticas de licencia.
- Esta guarda valida la clasificación del recibo; no demuestra por sí sola calidad lingüística ni mejora del modelo.

## Incidencia de adquisición externa observada

El workflow de Wikisource verificó el manifiesto de 35 páginas y sus revisiones de derechos, pero se detuvo antes de adquirir Wikisource porque el paso previo de reconstrucción del snapshot histórico Tatoeba 2026-12-08 obtuvo 41.873.449 bytes / SHA-256 `85a64e75fca7faf28a28d45d8846c029650d3b5d6950b27808626d3aa832e1ba`, frente al pin esperado de 41.873.598 bytes / SHA-256 `93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f`.

No se relajó el pin ni se trató el snapshot actual como si fuera el histórico: hacerlo debilitaría la reproducibilidad y la procedencia. La corrección apropiada es resolver la disponibilidad del snapshot exacto o separar operacionalmente esa adquisición, manteniendo intactos los controles de derechos. El workflow está fuera del alcance de esta tanda y no se modificó.

## Validación pendiente

Los commits de implementación y pruebas activan la validación de GitHub Actions. Hasta que el job correspondiente termine en verde, este cambio se considera implementado pero no validado por CI. No se atribuye ninguna mejora de entrenamiento o cobertura a esta guarda.
