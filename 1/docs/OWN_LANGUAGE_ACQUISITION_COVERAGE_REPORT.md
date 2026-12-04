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


## Actualización verificada 2026-12-01 — adquisición estructural en 30 paquetes

La lectura de los 30 manifiestos y las pruebas CI de recursos reales establecen el siguiente estado de custodia:

| Indicador | Resultado |
|---|---:|
| Paquetes declarados y validados | 30/30 |
| Variantes objetivo | 97 |
| Familias obligatorias por variante | 14 |
| Pares familia × variante requeridos | 1.358 |
| Pares declarados | 60 |
| Pares con integridad de bytes/SHA-256 verificada | 60 |
| Pares con revisión aprobada | 0 |
| Pares sin recurso declarado | 1.298 |
| Pares no aprobados (faltantes o pendientes) | 1.358 |
| Paquetes READY_OFFLINE | 0/30 |

Los 60 pares actuales son exactamente `lexicon` y `orthography-unicode` para la variante base de cada idioma. Los 67 tags regionales adicionales todavía no tienen ninguno de los 14 recursos. Los 30 manifiestos tienen 3 recursos registrados cada uno: dos JSONL léxicos y uno JSONL de ortografía/Unicode. Los 90 archivos contienen 1.440 entradas léxicas y 180 muestras de ortografía/Unicode; todos mantienen revisión `pending`.

| Idioma base | Variantes objetivo | Variante con recursos | Familias declaradas | Pares faltantes |
|---|---:|---|---|---:|
| en | 5 | en | lexicon, orthography-unicode | 68 |
| zh | 9 | zh | lexicon, orthography-unicode | 124 |
| es | 5 | es | lexicon, orthography-unicode | 68 |
| fr | 4 | fr | lexicon, orthography-unicode | 54 |
| de | 4 | de | lexicon, orthography-unicode | 54 |
| ru | 3 | ru | lexicon, orthography-unicode | 40 |
| ja | 2 | ja | lexicon, orthography-unicode | 26 |
| pt | 3 | pt | lexicon, orthography-unicode | 40 |
| it | 3 | it | lexicon, orthography-unicode | 40 |
| ar | 5 | ar | lexicon, orthography-unicode | 68 |
| ko | 3 | ko | lexicon, orthography-unicode | 40 |
| nl | 3 | nl | lexicon, orthography-unicode | 40 |
| hi | 2 | hi | lexicon, orthography-unicode | 26 |
| bn | 3 | bn | lexicon, orthography-unicode | 40 |
| ur | 3 | ur | lexicon, orthography-unicode | 40 |
| tr | 2 | tr | lexicon, orthography-unicode | 26 |
| pl | 2 | pl | lexicon, orthography-unicode | 26 |
| sv | 3 | sv | lexicon, orthography-unicode | 40 |
| fa | 3 | fa | lexicon, orthography-unicode | 40 |
| id | 2 | id | lexicon, orthography-unicode | 26 |
| vi | 2 | vi | lexicon, orthography-unicode | 26 |
| el | 3 | el | lexicon, orthography-unicode | 40 |
| he | 2 | he | lexicon, orthography-unicode | 26 |
| uk | 2 | uk | lexicon, orthography-unicode | 26 |
| ro | 3 | ro | lexicon, orthography-unicode | 40 |
| cs | 2 | cs | lexicon, orthography-unicode | 26 |
| th | 2 | th | lexicon, orthography-unicode | 26 |
| da | 2 | da | lexicon, orthography-unicode | 26 |
| no | 6 | no | lexicon, orthography-unicode | 82 |
| ta | 4 | ta | lexicon, orthography-unicode | 54 |
| **Total** | **97** | **30 bases; 67 regionales sin cubrir** | **60 pares** | **1.298** |

### Qué significa este avance

- Los 60 pares superaron comprobaciones de archivos, rutas, UTF-8, byteLength y SHA-256; además, el léxico pasó validación de estructura y unicidad, y Unicode pasó correspondencia de puntos de código y seis tipos de muestra.
- **No son 60 pares lingüísticamente aprobados.** La revisión nativa sigue pendiente en todos ellos.
- El borrador separado de puntuación/tipografía contiene 180 muestras originales en 30 idiomas, pero sigue `unregistered-draft`; no se suma a los 60 pares ni a los paquetes.
- Los 157 textos de Área 3 siguen fuera del cómputo de corpus humano, y las pruebas sintéticas tampoco satisfacen los requisitos de corpus/gold.
- Los 30 paquetes permanecen `PARTIAL`; G-DATA-30 permanece `BLOCKED`. El progreso estructural no desbloquea la fase de interpretación.

Evidencia de CI: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46582265331. Type-check/build de las tres áreas correcto; el workflow global sigue fallando por tres referencias CLDR/UCD en Área 1 y cinco fallos del contrato de idiomas/variantes en Área 3. Las pruebas de los 30 paquetes léxicos y los 30 paquetes Unicode pasan.


## Auditoría de la expansión léxica v0.3.0 — 2026-12-01

Se verificaron además **30 archivos de borrador v0.3.0, 32 términos por idioma (960 filas)**. El mismo validador JSONL aplicado a los recursos activos y a estos borradores confirma esquema válido y **cero solapamiento de conceptId** con los 1.440 términos activos (48 por idioma). Una prueba de mutación demuestra que el auditor rechaza el caso de solapamiento si se introduce artificialmente en una copia temporal.

Estos 960 términos siguen fuera de los manifiestos y no cuentan como adquisición aceptada. Son borradores originales asistidos por IA con revisión nativa pendiente. La integración permanece bloqueada hasta actualizar y probar el contrato/consumidor de Área 2; esta auditoría no cambia los 60 pares activos, los 1.298 pares faltantes ni el estado 0/30 READY_OFFLINE.

Ejecución de CI de la validación cruzada: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46583625793. Type-check/build correctos; nuevas pruebas aprobadas. Workflow global no verde por los tres fallos CLDR/UCD previos de Área 1 y cinco fallos del catálogo de variantes de Área 3.


## Actualización verificada — staging de puntuación/tipografía en 30 idiomas (2026-12-04)

Se incorporó `punctuation-typography` como tercera familia declarada en el tag base de cada paquete. El lote original contiene 180 muestras (6 × 30); cada una de las 30 copias registradas tiene byteLength y SHA-256 del subflujo maestro correspondiente. Los paquetes pasan a versión `0.0.4`.

| Indicador | Resultado tras el staging |
|---|---:|
| Paquetes | 30/30 |
| Variantes del catálogo | 97 |
| Pares familia × variante requeridos | 1.358 |
| Pares declarados | 90 |
| Pares declarados con revisión aprobada | 0 |
| Pares sin recurso declarado | 1.268 |
| Pares no aprobados (faltantes o pendientes) | 1.358 |
| Recursos tipográficos registrados | 30 |
| Muestras tipográficas registradas | 180 |
| Muestras gold / humanas aprobadas | 0 |
| READY_OFFLINE | 0/30 |

Los 90 pares declarados corresponden a tres familias base por idioma: `lexicon`, `orthography-unicode` y `punctuation-typography`. No se añade cobertura a ninguna variante regional. Los recursos tipográficos se conservan con `review=pending`, revisión nativa pendiente y confirmación de derechos pendiente. El runtime no los consume. Este staging mejora la custodia y la cobertura estructural declarada; no certifica comprensión, norma editorial ni aceptación lingüística.


## DATA-30 — cobertura del manifiesto bajo fallos de integridad

El auditor diferencia ahora la cobertura que declara un manifiesto válido de la integridad de los archivos que referencia. Si el manifiesto se valida pero un recurso falta, no puede leerse o escapa de la carpeta permitida, el paquete se informa como `BLOCKED`; aun así, el reporte conserva sus tags objetivo y sus pares familia × variante. Esos pares se contabilizan como no verificados, nunca como íntegros o aprobados.

El reporte incluye `unscopedPackageCount` y `manifestCoverageScopeComplete` para que un manifiesto inválido o inaccesible no desaparezca silenciosamente del denominador. **Este último campo solo indica que se pudo obtener el alcance de los 30 manifiestos; no indica que los archivos estén íntegros ni que el paquete esté aprobado.**

La regresión `tests/own-language-package-audit-fault-injection.test.mjs` copia los recursos a un directorio temporal, elimina un archivo de un paquete y ejecuta el auditor. Espera salida de fallo, estado `BLOCKED`, alcance completo 30/30 y 97 tags conservados. La prueba limpia la copia temporal y no modifica los recursos del repositorio.
