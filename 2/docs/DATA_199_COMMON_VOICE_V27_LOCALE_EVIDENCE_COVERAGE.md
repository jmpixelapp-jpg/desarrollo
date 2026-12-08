# DATA-199 — auditoría exacta de disponibilidad Common Voice v27.0

**Área:** 2 — DATA-30 / adquisición de corpus externos  
**Estado:** auditor y pruebas en rama apilada del PR #516; validar CI tras el último commit.

## Resultado de la auditoría del registro existente

El registro contiene 16 filas de descubrimiento, pero dos son entradas preliminares de catálogo (nb-NO y nn-NO) que no contienen un identificador estable de paquete. El auditor ahora las trata solo como pistas de descubrimiento y da prioridad a las páginas de detalle verificadas. El manifiesto CC0 contiene 14 tags únicos, todos respaldados por una página de detalle y con coincidencia exacta de URL/tag/idioma base.

- Tags objetivo del proyecto: 97.
- Tags únicos con página de detalle publicada: 14.
- Tags con manifiesto CC0 exacto: 14.
- Tags publicados y atestados: 14.
- Tags objetivo sin evidencia de publicación Common Voice en este registro: 83.
- Corpus realmente importados acreditados por esta auditoría: 0.

La cobertura de evidencia de publicación/atestación es 14/97 (14,43 %). No equivale a cobertura de adquisición, preparación, entrenamiento ni comprensión.

## Implementación y corrección

Comando: `npm run report:common-voice-v27-locale-coverage`

El informe compara el catálogo exacto 30/97, las páginas de detalle v27.0 y el manifiesto CC0. Las filas preliminares de catálogo no se consideran paquetes publicados ni provocan falsos conflictos con sus páginas de detalle. Los duplicados de detalle idénticos se deduplican; los conflictos entre detalles se rechazan. Se valida además que los 97 tags objetivo sean únicos.

Las pruebas cubren: prioridad de detalle frente a listado preliminar, deduplicación, conflicto de detalles y manifiesto sin evidencia exacta. El informe mantiene `importedCorpusTags: []` cuando no se suministran recibos de importación.

## Restricciones y siguientes pasos

1. Los 83 tags restantes requieren descubrimiento verificable y revisión de licencia/tag exacto; no se agregan automáticamente al manifiesto.
2. Cada paquete requiere credenciales propias del operador y aceptación de términos del proveedor.
3. La cuota del proveedor sigue limitada a siete paquetes diarios; no se intentará eludirla.
4. Cada descarga debe verificarse, prepararse en staging privado y generar recibo/checksum antes de contarla como adquirida.
5. Ejecutar entrenamiento solo con registros privados preparados y luego medir cobertura por tag exacto.

La clave `MDC_API_KEY` no debe publicarse en el repositorio ni pegarse en el chat. Debe configurarse como secreto de GitHub Actions por el propietario del repositorio.
