# OWN-BASE-ASPECT-TEMPORAL-60 — aspecto verbal y secuencia temporal

**Fecha:** 2026-12-01  
**Estado:** borrador original asistido por IA; revisión pendiente.  
**Ruta:** `data/own-language-packs/drafts/own-original-aspect-temporal-60-v0.1.0.jsonl`

## Contenido incorporado

Se añadieron **60 registros nuevos** para los 30 idiomas base: un ejemplo por idioma de aspecto en curso (30) y un ejemplo por idioma de relación temporal en la que el primer evento precede al segundo (30). Los textos se redactaron directamente en la lengua objetivo, no se tradujeron desde una lengua pivote y no se copiaron de corpus de terceros.

| Idioma | Código | Registros |
|---|---:|---:|
| Inglés | `en` | 2 |
| Chino mandarín | `zh` | 2 |
| Español | `es` | 2 |
| Francés | `fr` | 2 |
| Alemán | `de` | 2 |
| Ruso | `ru` | 2 |
| Japonés | `ja` | 2 |
| Portugués | `pt` | 2 |
| Italiano | `it` | 2 |
| Árabe | `ar` | 2 |
| Coreano | `ko` | 2 |
| Neerlandés | `nl` | 2 |
| Hindi | `hi` | 2 |
| Bengalí | `bn` | 2 |
| Urdu | `ur` | 2 |
| Turco | `tr` | 2 |
| Polaco | `pl` | 2 |
| Sueco | `sv` | 2 |
| Persa (farsi) | `fa` | 2 |
| Indonesio | `id` | 2 |
| Vietnamita | `vi` | 2 |
| Griego | `el` | 2 |
| Hebreo | `he` | 2 |
| Ucraniano | `uk` | 2 |
| Rumano | `ro` | 2 |
| Checo | `cs` | 2 |
| Tailandés | `th` | 2 |
| Danés | `da` | 2 |
| Noruego | `no` | 2 |
| Tamil | `ta` | 2 |

## Esquema y trazabilidad

Cada fila conserva `entryId`, código/tag/variante, escritura, dirección, familia, clase, oración y nota analítica en español. Las estructuras de aspecto incluyen predicado y marcadores; las temporales incluyen marcador, primer evento y segundo evento. Todos los spans indican offsets UTF-16 y apuntan a la subcadena exacta de la oración.

La autoría queda como `assistant-authored-original-draft`, `writtenDirectlyInTargetLanguage=true`, `translatedFrom=null` y `externalTextCopied=false`. Todos los registros permanecen en `candidate`, con revisión nativa, derechos y privacidad pendientes, `not-gold`, `not-empirical-corpus` y `packageIntegration=false`.

## Verificación reproducible

Comando: `npm run verify:aspect-temporal`.

El verificador comprueba JSONL, versión/batch ID, 60 IDs únicos, 30/30 idiomas, dos registros por idioma y una fila por clase, escrituras, procedencia, estados, límites y coincidencia exacta de cada span UTF-16. Calcula longitud UTF-8 y SHA-256.

Pruebas añadidas: lote/cobertura; rechazo de offsets adulterados; rechazo de registro ausente. Se ejecutan con `node --test tests/*.test.mjs`.

## Límites y uso permitido

Estos ejemplos son borradores de producción asistida por IA. La integridad de IDs, escrituras y offsets no demuestra naturalidad, corrección gramatical ni representatividad. Algunas lenguas expresan la lectura en curso mediante imperfectivo presente, adverbios o construcciones cuya función depende del contexto; las notas evitan asumir una forma progresiva universal.

**No son corpus humano, gold, datos aprobados ni recursos funcionales.** Faltan revisión por hablantes competentes, revisión de derechos y privacidad. No se modifica ningún manifiesto de paquete ni el contador de cobertura aprobada DATA-30/G-DATA-30. Tampoco se incrementan RUNTIME-30 o COMPRENSIÓN-30.

## Siguiente contenido

La siguiente tanda debe ampliar contrastes de aspecto perfectivo/resultativo y referencia de tiempo pasado/futuro en los 30 idiomas, manteniendo estrategias propias de cada lengua y la misma trazabilidad.
