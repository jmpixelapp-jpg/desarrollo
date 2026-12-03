# DATA-135 — 97 notas de campo sobre rutas de enfriamiento urbano

**Área:** 2 — adquisición y preparación de escritos.  
**Fecha:** 3 de diciembre de 2026.  
**Lote:** 30 idiomas base + 67 tags regionales, un escrito por tag.  
**Estado:** contenido, registro, preparador y regresiones CJK implementados; CI pendiente sobre el HEAD de esta rama.

## Contenido

Se redactaron 97 informes de campo distintos sobre rutas comunitarias para atravesar zonas calurosas, encontrar agua potable, localizar sombra, acceder a espacios de enfriamiento y evaluar condiciones de paso. Cada escrito tiene tres párrafos: contexto/localización, método de verificación y resultado con limitaciones.

- JSONL: `data/original-written-urban-cooling-route-fieldnotes-97/urban-cooling-route-fieldnotes-data135.jsonl`
- Registro: `data/original-written-urban-cooling-route-fieldnotes-97/registry.json`
- 97 tags, 97 IDs de documento, 97 IDs de fuente y 97 textos únicos.
- 48.379 puntos de código en el lote; longitud mínima de 175 puntos de código.
- La comparación literal con el lote anterior rechazado DATA-133 devolvió cero colisiones después de reemplazar tres textos repetidos antes de continuar.

## Procedencia

Cada registro declara escritura original del proyecto asistida por IA: `humanAuthored:false`, `thirdPartyContentUsed:false`, `translationSource:null`, `sharedSeedReference:null`, `goldStatus:not-gold`, `nativeSpeakerReviewed:false` y `productIntakeEligible:false`. No se declara validación experta de los horarios, puntos de agua, accesibilidad o información local descrita en los textos.

## Preparación real

- Preparador: `scripts/prepare-original-urban-cooling-route-fieldnotes-97.mjs`.
- Comando: `npm --prefix 2 run prepare:original-urban-cooling-route-fieldnotes-97`.
- Suite: `tests/original-urban-cooling-route-fieldnotes-97.test.mjs`.
- Valida el catálogo exacto 30/97, 30 tags base + 67 regionales, IDs y textos únicos, tres párrafos, metadatos, longitud y procedencia.
- Deduplica por SHA-256 contra el corpus principal DATA-30 y los suplementos DATA-92 a DATA-107; ejecuta `acquireSourceText` en cada escrito.
- El informe agrega métricas por idioma y tag, sin emitir textos, superficies, IDs o hashes individuales.

## Integración de calidad CJK

El lote aporta 13 documentos CJK: 9 chinos, 2 japoneses y 2 tailandeses. Se incorporaron al minero train/holdout y a las pruebas de auditoría.

- Total CJK esperado: 428 documentos.
- Recuento por idioma: zh 292, ja 68, th 68.
- Recuento por tags: 13 tags CJK conciliados.
- Inserción automática al léxico: desactivada; revisión manual de candidatos sigue siendo necesaria.
- Se comprueban superficies, offsets y privacidad de informes.

## Criterios de aceptación

1. Exactamente 97 escritos y cobertura 97/97, repartidos 30/67.
2. Cero textos duplicados dentro del lote y frente a los escritos previamente integrados.
3. `acquireSourceText`: 97 completos, 0 parciales, 0 discrepancias de escritura/dirección.
4. Dedupe previo concilia 2.989 documentos y el inventario suplementario provisional asciende a 3.086.
5. Minería y auditoría CJK concilian 428 documentos, train/holdout por tag, cero inserciones automáticas.
6. Suite Área 2, auditoría QA 30/97, Área 2→3 y transversal terminan en éxito sobre el mismo HEAD.

## Límites

Este lote es original y distinto de DATA-133, pero sigue siendo escritura asistida por IA: no es escritura humana certificada, no es gold y no tiene revisión nativa autenticada. No se mezcla con fuentes externas ni con QA/gold, no modifica el conjunto principal DATA-30 de 1.940 escritos, no cambia G-DATA-30/G-EXTRACT-30 y no inicia COMPRENSIÓN-30.
