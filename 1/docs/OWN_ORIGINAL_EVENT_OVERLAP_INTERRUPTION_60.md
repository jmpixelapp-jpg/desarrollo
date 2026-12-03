# OWN-BASE-EVENT-OVERLAP-INTERRUPTION-60 — contenido original para 30 idiomas

**Fecha:** 2026-12-03  
**Rama:** `main`  
**Archivo:** `data/own-language-packs/drafts/own-original-event-overlap-interruption-60-v0.1.0.jsonl`  
**Estado:** borradores originales asistidos por IA (`candidate`), fuera de paquetes activos.

## Contenido incorporado

Se añadieron **60 registros**, exactamente dos por cada uno de los 30 idiomas base:

| Fenómeno | Registros | Cobertura |
|---|---:|---:|
| Solapamiento temporal de dos eventos | 30 | 30/30 |
| Interrupción de un evento en curso | 30 | 30/30 |
| **Total** | **60** | **30/30 idiomas** |

Los escenarios se redactaron de forma diferenciada por lengua y no se partió de una oración fuente única para traducir en serie. Se incluyen contextos cotidianos como práctica musical, inventario de objetos, riego, reparación, clasificación y tareas domésticas.

## Anotación

- **Solapamiento:** se anotan el evento de fondo, la actividad concurrente y la señal temporal presente en esa oración.
- **Interrupción:** se anotan el evento en curso, el evento interruptor y la señal temporal o de irrupción que aparece en el ejemplo.
- Todos los spans se expresan en offsets UTF-16 sobre la oración literal.
- Se mantienen los tags base, las escrituras ISO 15924 y la dirección del catálogo de Carpeta 1, incluidas las lenguas RTL y las escrituras múltiples.

Los marcadores no se presentan como equivalentes universales entre idiomas. En algunas lenguas la relación se expresa con subordinación; en otras, con una partícula, una forma verbal o un adverbio. La segmentación registrada describe solo estos ejemplos candidatos.

## Verificación reproducible

- Verificador: `scripts/verify-own-event-overlap-interruption-60.mjs`
- Pruebas: `tests/own-event-overlap-interruption-60.test.mjs`
- Comando: `npm run verify:event-overlap-interruption`
- Filas JSONL esperadas: 60
- IDs únicos esperados: 60
- Oraciones únicas dentro de cada idioma: 60
- Cobertura esperada: 30/30 idiomas
- Spans: evento de fondo, evento concurrente, marcador temporal, evento en curso, evento interruptor y señal de interrupción.

El verificador comprueba conteo por idioma, una fila de cada clase, metadatos de escritura/dirección, offsets UTF-16, unicidad, procedencia y estados de revisión. La suite CI del commit que incorporó los datos y el verificador está pendiente de confirmación observable.

## Límites

Son borradores originales asistidos por IA, no corpus humano/empírico, no datos gold, no material revisado por hablantes nativos, no traducciones certificadas y no recursos integrados. El paso de verificaciones estructurales demuestra consistencia del archivo, unicidad y offsets; **no** demuestra naturalidad, gramaticalidad preferida, aceptabilidad dialectal ni análisis correcto en cada lengua. Es necesaria revisión competente por idioma y variante, además de revisión de derechos y privacidad.

El lote suma únicamente CONTENIDO-30. No cambia DATA-30, G-DATA-30, RUNTIME-30 ni COMPRENSIÓN-30. No modifica otras carpetas.
