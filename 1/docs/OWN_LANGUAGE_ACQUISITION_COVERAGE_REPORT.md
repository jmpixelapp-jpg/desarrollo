# Informe de cobertura de adquisición propia — esquema 1.1.0

**Área:** 1 — Ingesta  
**Comando:** §npm --prefix 1 run audit:own-data§  
**Fuente de verdad:** `registry.json` y cada `packages/{code}/manifest.json`.  
**Estado actual al documentar:** 30 paquetes, 97 variantes objetivo, 14 familias por variante, 1358 pares requeridos. No se incorporaron corpus reales en esta actualización.

## 1. Qué resuelve

El informe anterior contaba pares familia × variante faltantes, pero no enumeraba cada brecha. El esquema 1.1.0 presenta el detalle completo para que la incorporación progresiva por variante se pueda planificar, revisar y auditar.

No descarga datos ni rellena documentos. Solo inspecciona los archivos presentes en el paquete local, valida los manifiestos y vuelve a calcular la integridad SHA-256 de cada recurso.

## 2. Resumen global

El reporte incluye:
- `packageCount`: paquetes del registro maestro;
- `scopedPackageCount`: paquetes con alcance de variantes válido;
- `targetVariantCount`: suma de etiquetas objetivo de los manifiestos actuales;
- `requiredFamilyCountPerVariant`: 14;
- `requiredFamilyVariantPairCount`: pares necesarios, esperado actualmente 97 × 14 = 1358;
- `declaredFamilyVariantPairCount`: pares que tienen por lo menos un recurso declarado en el manifiesto;
- `integrityVerifiedFamilyVariantPairCount`: pares cuyos recursos superaron verificación de bytes/SHA-256;
- `reviewApprovedFamilyVariantPairCount`: pares cuyos recursos están aprobados;
- `missingFamilyVariantPairCount`: pares sin recurso declarado;
- `unverifiedFamilyVariantPairCount`: pares sin bytes verificados (incluye faltantes y paquetes con integridad bloqueada);
- `unapprovedFamilyVariantPairCount`: pares no aprobados (incluye faltantes, recursos pendientes/rechazados y paquetes bloqueados);
- `missingFamilyVariantPairs[]`, `unverifiedFamilyVariantPairs[]` y `unapprovedFamilyVariantPairs[]`: listas con `baseLanguage`, `family`, `variantTag` e identidad compuesta del par;
- `readyOffline`, `partial`, `pending`, `blocked`, el contador `blocked` y `gateGData30`.

Se comprueban tres igualdades obligatorias:

- `declaredFamilyVariantPairCount + missingFamilyVariantPairCount === requiredFamilyVariantPairCount`;
- `integrityVerifiedFamilyVariantPairCount + unverifiedFamilyVariantPairCount === requiredFamilyVariantPairCount`;
- `reviewApprovedFamilyVariantPairCount + unapprovedFamilyVariantPairCount === requiredFamilyVariantPairCount`.

La separación evita confundir una línea del manifiesto con un archivo íntegro o una revisión aceptada.

Si el manifiesto de algún paquete no se puede validar, no se considera un paquete con cobertura conocida; se informa como bloqueado y no se inventa su alcance.

## 3. Detalle por paquete y variante

Cada elemento de `packages[]` contiene:
- el estado del paquete (`PENDING`, `PARTIAL`, `BLOCKED` o `READY_OFFLINE`);
- las etiquetas objetivo copiadas del manifiesto;
- números separados de pares declarados, íntegros, aprobados y de las tres categorías de faltante;
- listas `missingFamilyVariantPairs[]`, `unverifiedFamilyVariantPairs[]` y `unapprovedFamilyVariantPairs[]`;
- referencias de recursos en revisión pendiente o rechazados;
`variantCoverage[]` produce un registro por tag y separa:
- `declaredFamilies[]` / `missingFamilies[]`;
- `integrityVerifiedFamilies[]` / `unverifiedFamilies[]`;
- `reviewApprovedFamilies[]` / `unapprovedFamilies[]`;
- contadores y tres estados independientes: `familyCoverageStatus`, `integrityCoverageStatus` y `reviewCoverageStatus`.

Una familia está **declarada** para una variante si existe al menos un recurso cuyo `family` incluye ese tag en `variantTags`. Solo pasa a **íntegra** si todos los archivos del paquete superan verificación por streaming de longitud y SHA-256. Solo pasa a **aprobada** si todos los recursos que sostienen ese par tienen revisión `approved`. La cobertura declarada no sustituye la integridad ni la revisión; un recurso `pending` o rechazado impide que el paquete sea `READY_OFFLINE`.

## 4. Cómo interpretar los estados

| Estado | Significado |
|---|---|
| `PENDING` | El paquete es plantilla vacía; no tiene recursos. |
| `PARTIAL` | Hay archivos verificados, pero faltan familias/variantes o revisiones aprobadas. |
| `BLOCKED` | Error de manifiesto, ruta, archivo, lectura o digest; las declaraciones pueden verse, pero no se cuentan como bytes verificados. |
| `READY_OFFLINE` | Todas las familias/variantes están presentes, revisiones aceptadas y archivos verificados. La aceptación legal/lingüística global todavía exige revisión documental humana. |

`familyCoverageStatus=complete` solo indica presencia declarada de las 14 familias. `integrityCoverageStatus=complete` indica hashes verificados para las 14 familias. `reviewCoverageStatus=complete` indica que los recursos de las 14 familias tienen revisión aprobada. Ninguno de estos contadores acredita por sí solo calidad lingüística gold ni suficiencia estadística del corpus; el estado del paquete prevalece para la puerta global.

## 5. Recepción por lotes

Usar `--variant-tags` en cada entrada JSONL para especificar el subconjunto recibido. Después de cada lote:
1. ejecutar `npm --prefix 1 run audit:own-data`;
2. consultar `missingFamilyVariantPairs[]` para priorizar el siguiente recurso;
3. revisar `pendingReviewResourceIds[]` y `rejectedReviewResourceIds[]`;
4. resolver solo las brechas que tengan archivos originales y derechos verificables;
5. no declarar completo el idioma hasta que su lista de 14×variantes esté vacía y sus archivos hayan superado la integridad/revisión.

## 6. Estado de partida documentado

Los manifiestos actuales enumeran 97 tags para los 30 grupos. Si todos siguen vacíos, el resultado esperado es:
- 30/30 paquetes en `PENDING`;
- 0/30 en `READY_OFFLINE`;
- 97 variantes objetivo;
- 1358 pares familia × variante faltantes;
- 0 pares con recursos;
- G-DATA-30 `BLOCKED`.

Los números se vuelven a calcular en cada ejecución. Este párrafo describe el estado de partida, no fija artificialmente resultados futuros.

## 7. Límites y criterio de confianza

El auditor verifica estructura de manifiestos, rutas locales, bytes, tamaños y SHA-256 declarados. No puede acreditar por sí mismo:
- que el documento sea una obra original auténtica;
- que una persona sea realmente titular o que el contrato sea jurídicamente suficiente;
- que una variedad regional haya sido identificada correctamente;
- que los géneros, lemas, morfología o anotaciones sean correctos;
- que los revisores sean independientes/competentes;
- que el corpus sea representativo en volumen y fenómenos.

Estos puntos requieren expedientes privados, revisores humanos y evidencia de calidad. Fixtures sintéticos nunca cuentan como adquisición.

**El informe no interpreta los datos.** LNG-012 solo se habilita cuando G-DATA-30 esté cerrada para los 30 paquetes y las 97 variantes requeridas.

## Actualización 2026-11-30 — dos recursos léxicos originales por idioma

La primera semilla incorporó 16 registros por idioma; LNG-011B.6 añade 32 conceptos nuevos por idioma. Acumulado: 48 registros por idioma, 1.440 registros en total. Esto **no modifica** el cálculo de G-DATA-30 por familia × variante: siguen cubiertos solamente 30 de 1.358 pares requeridos (lexicon en la variante base de cada idioma). Las otras familias y variantes siguen faltando. Los recursos están pendientes de revisión lingüística. Véase `docs/OWN_ORIGINAL_LEXICON_EXPANSION_32.md`.

## Actualización 2026-11-30 — incorporación de orthography-unicode

La adquisición original incluye ahora, en el tag base de cada uno de los 30 idiomas, dos familias declaradas: `lexicon` y `orthography-unicode`. Se han creado 180 muestras ortográficas (6 por idioma), además de 1.440 entradas léxicas. Total de registros: 1.620. Cobertura de familias × variantes: 60/1.358; íntegra y aprobada debe calcularse por auditoría de custodia y revisión. No confundir muestras con 30 variantes regionales completas ni con cierre de G-DATA-30.


## Actualización 2026-12-01 — separación de textos originales asistidos y corpus empírico

La revisión de los recursos conservados en `3/data/corpus-original-seed-30/` identifica 157 textos redactados específicamente para el proyecto: 30 semillas base, expansiones de 60, 20 y 47 textos. Los manifiestos de Área 3 los clasifican como `ORIGINAL_AUTHORED_UNREVIEWED`, con autoría asistida por IA, titularidad/revisión humana pendientes y `verifiedRealWorldCorpusContribution: 0`. Por política, no son documentos humanos independientes, no son corpus empíricos ni gold y no pueden elevar el conteo de adquisición de Área 1 ni satisfacer los mínimos por variante.

Estado de adquisición empírica constatado: 0 documentos humanos originales acreditados, 0 documentos admitidos como corpus y 0/97 variantes con readiness empírico. Los 157 textos pueden mantenerse como material original candidato de desarrollo, pero deben seguir separados de los recursos empíricos y de `READY_OFFLINE` hasta que exista evidencia humana original, custodia, cesión directa de derechos, privacidad aprobada y revisión lingüística independiente con adjudicación. No se copiarán desde Área 3 a los paquetes de Área 1 solo para incrementar contadores.
