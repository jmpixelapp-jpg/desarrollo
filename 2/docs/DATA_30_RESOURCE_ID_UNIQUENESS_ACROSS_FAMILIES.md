# DATA-30 — identidad global de recurso entre variantes y familias

**Fecha:** 2026-12-01  
**Área:** 2 — adquisición de datos originales  
**Paquete:** 0.12.78  
**Preflight:** 0.4.0  
**Estado:** implementación y prueba comprometidas; CI pendiente de verificación.

## 1. Riesgo detectado

DATA-28/29 impedían reutilizar un `resourceId` entre tags BCP 47 diferentes. La auditoría agrupaba las apariciones, pero solo contaba el conflicto cuando `occurrence.tags.size >= 2`.

Por tanto, el mismo identificador todavía podía declararse en dos slots diferentes del mismo tag: uno `literary-corpus` y otro `dialogue-corpus`. Las dos cargas podían ser independientes en texto y `sourceId`, pero no en identidad de recurso. Una identidad global no debe ser compartida entre dos recursos/familias distintos.

## 2. Cambio

En `scripts/audit-original-source-intake.mjs`, la regla de unicidad de `resourceId` ahora usa el número de slots de ingesta distintos (`occurrence.slots.size`), no solo el número de tags (`occurrence.tags.size`).

En consecuencia, una misma identidad queda bloqueada si aparece en:
- dos variantes BCP 47 del mismo idioma;
- dos variantes de idiomas distintos;
- literatura y diálogo del mismo tag;
- cualquier otro par de slots distintos del workspace.

Las reglas DATA-27 para `sourceId` y SHA-256 literal siguen comprobando reutilización entre tags, sin ampliar su alcance por esta entrega.

## 3. Contrato del informe

El informe sube a **0.4.0**.

Se añade el nombre canónico:
- `duplicateResourceIdGroupCount`: grupos de resourceId declarados en más de un slot.
- `duplicateResourceIdCount`: conflictos por resourceId asignados a cada slot.

Los campos históricos `crossVariantDuplicateResourceGroupCount` y `crossVariantDuplicateResourceCount` se mantienen como alias de compatibilidad; desde esta versión su valor también incluye colisiones entre familias del mismo tag. El mensaje y la advertencia explican el alcance global por slots. No se emiten IDs, hashes de texto ni contenido del corpus.

## 4. Regresión

Se amplía el fixture de `tests/original-source-intake-workspace.test.mjs` para generar entradas de familia literaria o dialogal. La nueva prueba presenta dos recursos del mismo tag `en` con:
- familias distintas (`literary-corpus` / `dialogue-corpus`);
- resourceId idéntico;
- sourceId distintos;
- textos literales distintos.

Ambos slots deben quedar `blocked`, con un grupo duplicado, dos slots afectados y métricas por idioma coherentes. El informe no puede filtrar el resourceId ni los textos. Esto aísla el conflicto de identidad del recurso y evita que falsos positivos por texto/sourceId oculten el caso.

## 5. Límites

DATA-30 verifica unicidad de la identidad declarada entre slots del staging privado. No autentica la identidad o autoridad del creador, titularidad, consentimiento, derechos, revisión lingüística, competencia nativa, firmas ni equivalencia semántica. No detecta alias diferentes que apunten al mismo archivo externo; las rutas del staging ya se comprueban de forma independiente.

Esta mejora no registra recursos en Área 1, no autentica firmas, no crea corpus y no abre ninguna puerta de cobertura.

## 6. Estado P0

No se recibió ni generó corpus con DATA-30. G-DATA-30 permanece **0/30**, G-EXTRACT-30 integral **0/30**, corpus literario/dialogal humano recibido **0** e interpretación **BLOQUEADA**. Los slots vacíos siguen `not-received`; los recursos sin fuente no se inventan.

**Próxima tarea productiva:** recibir originales internos reales, independientes y autorizados por tag/familia; registrar su procedencia, derechos y privacidad; obtener revisión humana independiente; registrar recursos en Área 1 y ejecutar la ruta Ed25519 de Área 2. No sustituir esa entrada por fixtures, texto generado o contenido de terceros.

## 7. Validación

Commits:
- Regla de unicidad por slot: `54f96f82530266360d335f6a4e42ae35c035ec5e`.
- Prueba inicial de fixture familiar: `0a0c5d634b5a63ca659353a7e311429c7bc40063`.
- Informe 0.4.0 y métricas canónicas: `351640b47ebec6f515eed2eab50e9ce55f2a0be7`.
- Regresión familiar depurada y resumen por idioma: `370a3b39bc2dbc542b82d20b2022ea1371ff798a`.
- Versión 0.12.78: `8ddd46d1e720b6c6cc3f8c7ea8c682beabdee1d7`.

La CI del HEAD que contiene DATA-30 todavía no está verificada. No se declara build, typecheck ni suite aprobados hasta consultar la ejecución real.
