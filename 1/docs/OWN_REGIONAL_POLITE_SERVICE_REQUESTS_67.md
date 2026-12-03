# OWN-REGIONAL-POLITE-SERVICE-REQUEST-67 — peticiones corteses en 67 variantes

**Fecha:** 2026-12-03  
**Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-regional-polite-service-requests-67-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), sin integración en paquetes activos.

## Contenido producido

Se añadieron **67 oraciones originales candidatas**, una para cada tag regional adicional del catálogo. Todas representan una petición de servicio en un contexto de biblioteca: reservar o apartar un libro hasta el día siguiente o una fecha próxima. Cada registro anota tres spans UTF-16: fórmula de cortesía, acción solicitada y referencia temporal.

**Cobertura observada:** 67/67 tags, 67 IDs únicos y 9 etiquetas con dirección RTL. Los tags, la escritura declarada y la dirección se alinean con el inventario regional existente.

## Enfoque regional

Las realizaciones varían según el tag: por ejemplo, inglés norteamericano/británico/australiano, español peninsular/mexicano/rioplatense/latinoamericano, francés europeo/canadiense/belga, portugués brasileño/europeo, formas en persa iraní/dari, variedades árabes, escrituras chinas simplificadas/tradicionales, Bokmål/Nynorsk y variantes de tamil, bengalí y urdu.

Las diferencias son hipótesis editoriales de partida. La inclusión de un tag concreto no prueba que la forma sea exclusiva, frecuente o normativa en esa comunidad. La distinción entre locale de escritura y variedad oral también debe mantenerse; por ejemplo, los tags chinos con escritura tradicional no representan automáticamente un dialecto hablado distinto.

## Anotación

- `family: pragmatics`, `sampleKind: polite-service-request`, `speechAct: request`.
- `conceptId: POLITE_BOOK_RESERVATION_REQUEST`.
- Spans UTF-16 de `politenessMarker`, `requestedAction` y `timeReference`.
- IDs únicos y tags BCP 47 tomados del catálogo regional existente.
- Procedencia `assistant-authored-original-draft`, redacción directa, sin fuente ni traducción externa declarada.

## Verificación reproducible

- Verificador: `scripts/verify-own-regional-polite-service-requests-67.mjs`
- Pruebas: `tests/own-regional-polite-service-requests-67.test.mjs`
- Comando: `npm run verify:regional-polite-service-requests`
- Cobertura esperada: 67/67 tags, una fila por tag.
- Comprueba metadatos de escritura/dirección, IDs, clasificación del acto, spans UTF-16, procedencia y estados de revisión.

La comprobación estructural no demuestra por sí misma naturalidad, aceptabilidad, norma ni uso regional real; esos aspectos requieren revisión competente por variante.

## Límites

Todos los registros permanecen como borradores IA. Revisión nativa y regional, derechos y privacidad siguen pendientes; no son corpus empírico humano ni gold, y no se incorporan a los paquetes funcionales. El número de muestras no acredita suficiencia ni cobertura completa de pragmática.

## Próxima continuación

Crear muestras regionales de otros actos de habla (por ejemplo, ofrecimiento, rechazo atenuado, aclaración y reparación conversacional) con contenido distinto para cada tag. No repetir la misma petición de reserva con palabras superficiales cambiadas ni declarar equivalencias normativas sin revisión.
