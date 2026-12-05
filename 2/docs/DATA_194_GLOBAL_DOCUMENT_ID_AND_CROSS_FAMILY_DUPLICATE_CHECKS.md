# DATA-194 — integridad global de identidad documental y duplicados entre familias

**Fecha:** 5 de diciembre de 2026  
**Área:** 2 — DATA-30  
**Estado:** implementación y regresiones incorporadas en rama; CI de esta entrega pendiente.

## Problema corregido

El preflight anterior detectaba duplicaciones de `resourceId` entre slots y `sourceId`/texto repetidos entre variantes. Sin embargo, no imponía unicidad global de `documentId` entre los 194 slots (97 tags × 2 familias). Además, el mismo texto podía repetirse entre `literary-corpus` y `dialogue-corpus` del mismo tag: la comparación anterior solo contaba tags diferentes.

Esas dos situaciones rompen la trazabilidad y permiten que una misma pieza se atribuya a más de una identidad documental o familia.

## Implementación práctica

### 1. Unicidad global de `documentId`

- El preflight inspecciona `documentId` de cada línea JSONL y registra su aparición por slot (`languageTag × family`).
- El escaneo de identidades se ejecuta antes de que un error de SHA-256, metadata ausente o declaración inválida pueda detener la auditoría del slot.
- Si el mismo ID aparece en dos o más slots, todos los slots implicados quedan `blocked`.
- El informe nunca contiene los IDs duplicados: solo agrega grupos y contadores por slot.

Campos nuevos del preflight:
- `crossSlotDuplicateDocumentIdGroupCount`
- `duplicateDocumentIdGroupCount` (alias operativo)
- `crossSlotDuplicateDocumentIdCount` y `duplicateDocumentIdCount` por slot.

### 2. Texto duplicado entre las dos familias del mismo tag

- Se mantiene el contador histórico `crossVariantDuplicateTextGroupCount` para duplicados entre tags.
- Se añade `sameTagCrossFamilyDuplicateTextGroupCount` para detectar texto idéntico entre literatura y diálogo del mismo tag.
- `crossSlotDuplicateTextGroupCount` contabiliza ambas situaciones.
- Los dos slots quedan bloqueados; el reporte solo conserva contadores, no el texto ni su hash individual.

### 3. Reportes y operación

- El JSON del preflight y el resumen CLI muestran los nuevos contadores.
- El reporte de cobertura Markdown muestra grupos de textos e IDs repetidos.
- La exportación TSV añade `duplicateTextCount` y `duplicateDocumentIdCount` por slot.
- Las instrucciones generadas para quien aporte originales indican que `documentId` debe ser único globalmente en los 194 slots y prohíben repetir texto entre familias del mismo tag.

## Pruebas de regresión

Se añadieron casos end-to-end en `tests/original-source-intake-workspace.test.mjs`:

1. Reproduce tres IDs documentales idénticos entre dos variantes con source IDs y textos distintos. Comprueba que ambos slots se bloquean, aparecen tres grupos y los IDs/textos no se filtran al informe.
2. Reproduce un texto idéntico entre literatura y diálogo del mismo tag, con IDs de fuente distintos. Comprueba que ambos slots se bloquean y se contabiliza una colisión entre familias.
3. `tests/report-original-source-coverage.test.mjs` comprueba que el resumen JSON/Markdown/TSV expone contadores y ceros cuando el workspace está vacío.

Las pruebas usan fixtures efímeros y pares de firma de prueba. No son corpus de DATA-30 y no incrementan la recepción de originales humanos.

## Comandos de validación

Desde la raíz del repositorio:

```bash
npm --prefix 2 run build
npm --prefix 2 test
npm --prefix 2 run audit:original-intake -- --project-id ID --workspace 2/.private-source-intake-v2
npm --prefix 2 run report:original-coverage -- --project-id ID --workspace 2/.private-source-intake-v2 --format json
npm --prefix 2 run report:original-coverage -- --project-id ID --workspace 2/.private-source-intake-v2 --format tsv
```

CI de esta rama debe confirmar compilación, suite completa de Área 2 e integración 2→3. No declarar PASS antes de ver la ejecución completa de GitHub Actions.

## Estado real del corpus

Este cambio mejora integridad y trazabilidad, pero no crea ni recibe escritos. El intake privado permanece en **0/194 slots humanos recibidos** hasta que autores del proyecto aporten originales reales, se verifique su clave y se completen derechos, privacidad y revisión. Los fixtures de pruebas no cuentan como originales. Ninguna puerta G-DATA-30, G-EXTRACT-30 o de interpretación cambia por esta implementación.

## Próximos pasos

1. Pasar CI completa sobre esta rama.
2. Recibir el primer original humano real y verificarlo end-to-end sin promoverlo automáticamente.
3. Repetir adquisición, preflight, revisión y firma para los 97 tags y las dos familias de cada tag.
