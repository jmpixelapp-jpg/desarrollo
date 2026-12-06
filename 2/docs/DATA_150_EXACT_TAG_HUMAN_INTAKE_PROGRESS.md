> **ACLARACIÓN NORMATIVA DATA-189 — 2026-12-06:** los campos `humanReviewPendingPercent` y `pending-human-review` describen el contrato histórico de seguimiento de intake humano. No deben interpretarse como una obligación de revisión lingüística humana. La evaluación de idioma/naturalidad/calidad corresponde al asistente de IA conforme a DATA-189. Mantener por separado los indicadores de verificación de autoría, derechos, privacidad y firmas; migrar los nombres y cálculos heredados antes de afirmar que el informe mide la evaluación DATA-189.

# DATA-150 — seguimiento de recepción por los 97 tags

## Objetivo

Ampliar el informe de DATA-149 para que el avance de recepción humana no quede agregado únicamente por idioma base. La unidad operativa es cada tag exacto del catálogo: 97 tags y dos familias separadas por tag (literatura y diálogo), equivalentes a 194 slots.

## Cambios

- `createHumanAcquisitionQueue()` valida que existan exactamente 97 tags únicos y 194 combinaciones tag/familia, sin duplicados ni familias ausentes.
- Comprueba que los 30 idiomas base declarados coincidan con los idiomas representados en el inventario de tags.
- Reconcilia los contadores agregados del preflight con la suma de las 194 ranuras antes de emitir el informe.
- Añade `tagProgress`: un resumen por tag exacto con documentos recibidos, slots recibidos, familias estructuralmente completas, estados por familia y siguiente acción.
- Recalcula `languageProgress` desde el desglose real de tags para conservar la vista de 30 idiomas sin perder detalle regional.
- Expone porcentajes de recepción (`slotReceiptPercent`), cumplimiento estructural (`structuralCompletionPercent`), revisión humana pendiente (`humanReviewPendingPercent`) y firma pendiente (`signaturePendingPercent`) por tag, idioma y proyecto. Todos usan slots como denominador y se redondean a dos decimales.
- Añade exportación CSV agregada de 97 filas mediante `--format tag-csv`.
- Conserva exportación JSON y CSV anterior de 194 filas. No incluye manuscritos, IDs internos, hashes, rutas privadas ni identidades.

## Uso

Desde la raíz del repositorio, con el workspace privado real previamente preparado y un identificador de proyecto:

```bash
npm --prefix 2 run report:human-acquisition-queue -- --project-id ID --format json
npm --prefix 2 run report:human-acquisition-queue -- --project-id ID --format tag-csv --output RUTA_PRIVADA
```

El informe JSON contiene `tagProgress` y `languageProgress`. El CSV `tag-csv` contiene una cabecera y 97 filas, una por tag. El CSV original `--format csv` conserva las 194 filas (una por tag/familia).

## Estados y seguridad

Cada familia mantiene su propio estado: `not-received`, `partial`, `blocked`, `pending-human-review` o `pending-signature-verification`. El estado agregado del tag identifica cobertura mixta como parcial cuando solo una familia está recibida o estructuralmente completa.

El informe es una cola de trabajo, no una admisión. No crea autores, obras, revisores, derechos, firmas o textos; no autentica identidad ni competencia lingüística; no convierte texto asistido por IA o corpus externo en originales humanos. No altera DATA-30, G-DATA-30 ni G-EXTRACT-30 y no habilita COMPRENSIÓN-30.

### Interpretación de porcentajes

- `slotReceiptPercent`: porcentaje de slots que contienen al menos un documento recibido; no demuestra que se cumplan los mínimos.
- `structuralCompletionPercent`: porcentaje de slots que cumplen todos los mínimos estructurales del preflight; no significa revisión aprobada.
- `humanReviewPendingPercent`: porcentaje de slots que ya esperan revisión humana independiente.
- `signaturePendingPercent`: porcentaje de slots que ya esperan verificación de firmas.

Los cuatro porcentajes tienen como denominador el número de slots del ámbito: 2 por tag, 2 × variantes por idioma o 194 a nivel de proyecto. Un porcentaje estructural del 100 % no autentica autores, revisores, derechos ni firmas y no abre ninguna puerta de producto.

## Pruebas

`npm --prefix 2 test`

Las pruebas nuevas cubren 97 filas, la conciliación de 194 slots, inventario duplicado y los estados independientes de literatura y diálogo. La aprobación final depende del CI ejecutado sobre el HEAD de esta rama.
