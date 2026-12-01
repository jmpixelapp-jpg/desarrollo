# DATA-28 — unicidad de identidad del recurso entre variantes

**Fecha:** 2026-12-01  
**Área:** 2 — adquisición de datos originales  
**Paquete:** 0.12.76  
**Preflight:** 0.3.0  
**Estado:** implementación y pruebas añadidas; ejecución CI pendiente de verificar.

## 1. Motivo

DATA-27 bloqueaba que la misma identidad de fuente (`sourceId`) o el mismo texto literal (SHA-256) se contaran como adquisiciones independientes bajo tags BCP 47 distintos. Quedaba un tercer identificador de nivel de recurso: `resourceId`.

Sin una comprobación transversal de ese campo, dos metadatos de recursos podían reutilizar la misma identidad de recurso en variantes distintas aunque sus documentos, `sourceId` y textos fueran diferentes. Esa repetición no demuestra que se hayan adquirido dos recursos originales independientes.

## 2. Inventario de manifiestos comprobado antes del cambio

Se inspeccionó de forma de solo lectura el registro de Área 1 y sus 30 manifiestos vigentes:

- 30 paquetes de idioma base y 97 tags BCP 47 declarados.
- Tres recursos por paquete: `lexicon` core, `lexicon` expandido y `orthography-unicode`.
- Total declarado: **90 recursos**.
- Los 90 declaran `origin: project-authored` y `review.status: pending`.
- El `variantTags` de cada recurso apunta al idioma base de su paquete; no acredita recursos independientes para cada uno de los 97 tags.
- No se observó una cuarta familia de recursos en esos manifiestos.

Esta auditoría no modificó Área 1 ni sus manifiestos. Los recursos declarados son muestras/borradores pendientes de revisión; no son corpus humano aprobado, no son gold y no abren G-DATA-30. La presencia de 90 recursos en los manifiestos tampoco equivale a 90 recursos revisados o listos para producto.

## 3. Cambio implementado en el preflight

Se amplía `scripts/audit-original-source-intake.mjs`:

1. Todo `resource.json` recibido debe contener un `resourceId` no vacío.
2. El preflight agrupa las identidades `resourceId` en memoria a través del lote de 194 slots.
3. Cuando un mismo `resourceId` aparece en más de un tag BCP 47, bloquea todos los slots implicados.
4. El informe incorpora `crossVariantDuplicateResourceGroupCount` y, por slot, `crossVariantDuplicateResourceCount`.
5. El esquema del informe pasa a **0.3.0**.
6. El informe expone solo contadores y razones genéricas; no divulga `resourceId`, `sourceId`, hashes de texto ni contenido del manuscrito.

La verificación complementa DATA-27: ahora se controlan tres niveles de duplicación entre variantes —identidad de recurso, identidad de fuente y texto literal—. Se conserva el control de proyecto, rutas, UTF-8, integridad de bytes, importación estructural, privacidad de los informes y los estados `not-received`, `blocked`, `partial`, `pending-human-review` y `pending-signature-verification`.

## 4. Pruebas de regresión

En `tests/original-source-intake-workspace.test.mjs`:

- Se actualiza la expectativa del informe a versión 0.3.0.
- Se añade un caso donde dos tags comparten `resourceId`, pero tienen `sourceId` y textos distintos. Ambos slots deben quedar `blocked`, el contador global debe ser uno y el informe no debe revelar el identificador ni los textos.
- Se añade un caso negativo para `resourceId` vacío: el recurso queda bloqueado y no se procesa ningún documento.

Las pruebas son controles de comportamiento del software con datos de prueba originales de la suite; no se incorporan al corpus ni cuentan como adquisición lingüística.

## 5. Límites y puertas

Este control detecta reutilización del mismo identificador declarado. No detecta paráfrasis, traducciones encubiertas, alias de recurso ni falsedad de autoría. Tampoco autentica identidad humana, consentimiento, titularidad, competencia lingüística, revisión nativa ni firmas.

DATA-28 no crea corpus ni modifica manifiestos. Los 194 slots privados siguen requiriendo originales internos verdaderos para cada tag/familia, metadatos de procedencia/derechos/privacidad, revisión humana independiente y la posterior ruta de registro en Área 1 e ingesta firmada Ed25519 en Área 2.

**Estado que no cambia:** G-DATA-30 = 0/30 acreditados; G-EXTRACT-30 integral = 0/30; documentos de corpus literario/dialogal humanos recibidos = 0; interpretación = **BLOQUEADA**. No convertir muestras asistidas por IA, fixtures o recursos pendientes en corpus humano/gold.

## 6. Validación

## 6.1. Coherencia del resumen por idioma

Durante la revisión del nuevo control se detectó que el resumen agregado por idioma se calculaba sobre los slots previos al bloqueo transversal. Se corrigió la proyección para que `languages[]` se derive de `assessedSlots`, igual que los contadores globales: los bloqueos por `resourceId`, `sourceId` y texto literal ahora aparecen también en `blockedSlotCount` del idioma base correspondiente. La prueba DATA-28 comprueba explícitamente que los dos slots bloqueados se reflejan en el resumen de idioma.

La implementación y las regresiones quedaron registradas en commits separados por archivo. En el momento de redactar esta ficha no se ha verificado todavía una ejecución CI del nuevo HEAD; por tanto, no se declara typecheck, build ni suite aprobados por DATA-28. El resultado se añadirá aquí solo después de consultar el estado real de GitHub Actions.

