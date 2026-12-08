# DATA-199 — auditoría exacta de disponibilidad Common Voice v27.0

**Área:** 2 — DATA-30 / adquisición de corpus externos  
**Estado:** script, pruebas y comando npm comprometidos en la rama apilada del PR #516; CI pendiente.

## Resultado de la auditoría del registro existente

La fuente Common Voice v27.0 tiene 16 entradas de descubrimiento, pero dos son duplicados exactos de los tags `nb-NO` y `nn-NO`. El manifiesto CC0 contiene 14 tags únicos. Los 14 coinciden exactamente con los 14 tags únicos publicados y tienen evidencia CC0 en el manifiesto.

- Tags objetivo del proyecto: 97.
- Tags únicos publicados en el registro de la fuente: 14.
- Tags con manifiesto CC0 exacto: 14.
- Tags publicados y atestados: 14.
- Tags objetivo sin evidencia de publicación Common Voice en este registro: 83.
- Corpus realmente importados acreditados por esta auditoría: 0.

La cobertura de evidencia de publicación/atestación es 14/97 (14,43 %). No equivale a cobertura de adquisición, preparación, entrenamiento ni comprensión.

## Implementación

Se añadió `scripts/report-common-voice-v27-locale-coverage.mjs` y el comando:

`npm run report:common-voice-v27-locale-coverage`

El informe compara el catálogo exacto 30/97, la evidencia de publicación v27.0 y el manifiesto CC0. Deduplica duplicados idénticos, rechaza metadatos conflictivos y no infiere variantes. Declara explícitamente `importedCorpusTags: []` cuando no se suministra evidencia de importación.

Se añadieron pruebas para deduplicación exacta, conflicto de metadatos y manifiestos que no coinciden con la publicación.

## Restricciones y siguientes pasos

1. Los 83 tags restantes requieren descubrimiento verificable y revisión de licencia/tag exacto; no se agregan automáticamente al manifiesto.
2. Cada paquete debe pasar la aceptación de términos y la descarga autenticada del proveedor, con credenciales privadas del operador.
3. La cuota del proveedor sigue limitada a siete paquetes diarios; no se intentará eludirla.
4. Cada descarga debe verificarse, prepararse en staging privado y generar recibo/checksum antes de contarla como adquirida.
5. Ejecutar entrenamiento solo con registros privados preparados y luego medir cobertura por tag exacto.

La clave `MDC_API_KEY` no debe publicarse en el repositorio ni pegarse en el chat. Debe configurarse como secreto de GitHub Actions por el propietario del repositorio.
