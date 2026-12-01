# DATA-30 — identidad global de recurso entre variantes y familias

**Fecha:** 2026-12-01  
**Área:** 2 — adquisición de datos originales  
**Paquete:** 0.12.80  
**Preflight:** 0.6.0  
**Estado:** implementación y prueba comprometidas; CI pendiente de verificación.

## 1. Riesgo detectado

DATA-28/29 impedían reutilizar un `resourceId` entre tags BCP 47 diferentes. La auditoría agrupaba las apariciones, pero solo contaba el conflicto cuando `occurrence.tags.size >= 2`.

Por tanto, el mismo identificador todavía podía declararse en dos slots diferentes del mismo tag: uno `literary-corpus` y otro `dialogue-corpus`. Las dos cargas podían ser independientes en texto y `sourceId`, pero no en identidad de recurso. Una identidad global no debe ser compartida entre dos recursos/familias distintos. Además, una declaración resource.json con documents.jsonl vacío no puede desaparecer del mapa de identidades solo porque no haya payload: ese slot se bloquea y el resourceId participa en la unicidad. El workspace verdaderamente vacío (sin resource.json) permanece not-received.

## 2. Cambio

En `scripts/audit-original-source-intake.mjs`, la regla de unicidad de `resourceId` ahora usa el número de slots de ingesta distintos (`occurrence.slots.size`), no solo el número de tags (`occurrence.tags.size`).

En consecuencia, una misma identidad queda bloqueada si aparece en:
- dos variantes BCP 47 del mismo idioma;
- dos variantes de idiomas distintos;
- literatura y diálogo del mismo tag;
- cualquier otro par de slots distintos del workspace.

Las reglas DATA-27 para `sourceId` y SHA-256 literal siguen comprobando reutilización entre tags, sin ampliar su alcance por esta entrega.

## 3. Contrato del informe

El informe sube a **0.5.0**.

Se añade el nombre canónico:
- `duplicateResourceIdGroupCount`: grupos de resourceId declarados en más de un slot.
- `duplicateResourceIdCount`: conflictos por resourceId asignados a cada slot.

Los campos históricos `crossVariantDuplicateResourceGroupCount` y `crossVariantDuplicateResourceCount` se mantienen como alias de compatibilidad; desde 0.4.0 incluyen colisiones entre familias del mismo tag. Los nombres canónicos son `duplicateResourceIdGroupCount` y `duplicateResourceIdCount`. No se emiten IDs, hashes de texto ni contenido del corpus. Desde 0.5.0, las declaraciones con JSONL vacío también participan si existe un resource.json válido; la plantilla sin resource.json continúa not-received.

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


## 8. DATA-30.1 — declaraciones de recurso sin payload

El preflight ya no hace un continue incondicional cuando encuentra un documents.jsonl de cero bytes. Primero comprueba si existe resource.json. Si no existe, conserva el estado not-received. Si existe y contiene un resourceId no vacío, registra el reclamo antes de continuar, bloquea el slot por falta de payload y permite que ese ID participe en colisiones con otros slots.

Prueba: el slot base tiene JSONL vacío y resource.json con el mismo ID que una variante regional con JSONL válido. Ambos quedan blocked. El reporte no expone ID ni texto. El informe se versiona como 0.6.0 y el paquete como 0.12.80. Cuando existen slots bloqueados pero cero documentos recibidos, el estado global es blocked y el CLI devuelve código 2; solo un workspace sin declaraciones de recurso se clasifica empty con código 3.

Commits adicionales:
- Registro de ID para payload vacío: `052b9eb16d7779c24bceda1af7ca0363192ae5cc`.
- Regresión de declaración vacía: `8aaa62ecbc4a050232972e5d0b2930956f297b54`.
- Informe 0.5.0: `2a14ec5d75e216aefe471d5904df19e0e78f8414`.
- Expectativas de versión: `ac9ee4c17d672dc927c36c6f39cb259a995b3796`.
- Paquete 0.12.79: `2cc72276ec9bf96c39413ce5fcd49b4c7f10dfe7`.


## 9. DATA-30.2 — no confundir declaración vacía con ausencia de adquisición

Se ajusta la clasificación del estado global. Si no hay documentos recibidos y tampoco hay claims/metadatos de recursos, el lote sigue empty (CLI 3). Si hay al menos un slot bloqueado por un resource.json declarado pero sin JSONL, el lote pasa a blocked y devuelve CLI 2. Si hay documentos en otros slots y se mantienen bloqueos/faltantes, el informe global continúa partial, con los bloqueos detallados en sus contadores.

Se añade una prueba de una sola declaración resource.json con JSONL vacío y sin otro payload. Exige status blocked, un slot bloqueado, los otros 193 slots not-received, CLI 2 y ninguna filtración del resourceId. El caso ya existente de 194 slots sin declaraciones conserva status empty y CLI 3.

Informe 0.6.0; paquete 0.12.80.
Commits:
- Registro de claims vacíos: `052b9eb16d7779c24bceda1af7ca0363192ae5cc`.
- Prueba de reutilización del ID sin payload: `8aaa62ecbc4a050232972e5d0b2930956f297b54`.
- Clasificación global blocked: `3dfdd6f5d83feb7640352c4393ead4ff0e1b96f9`.
- Prueba de código CLI 2: `df7a633d66fc5760023fc7e159c7e764691f8d9f`.
- Versión del paquete: `9cbeccc1946139b7aca63d4a6c8c12d889f0a27c`.

