> **Prioridad de entrega (48 horas, cierre objetivo 3 de diciembre de 2026):** exactamente los 30 idiomas base del proyecto. Primero validar soporte y recursos originales de los 30; después ingerir esos datos en Carpeta 2; finalmente ejecutar interpretación en Carpeta 3. Las 97 variantes históricas quedan fuera del alcance P0 de esta entrega y no deben desplazar el trabajo base. Ver [sprint de entrega](../../SPRINT_ENTREGA_48_HORAS.md) y [prioridad maestra](../../PRIORIDAD_MAESTRA_30_IDIOMAS.md).

# Registro de paquetes lingüísticos propios — 30 idiomas

**Ubicación:** data/own-language-packs/
**Registro maestro:** registry.json
**Propiedad:** Motor Literario / proyecto
**Estado vigente:** 30 manifiestos; tres recursos activos en cada tag base (dos recursos léxicos y uno de ortografía/Unicode), todos con revisión pendiente; 0/30 paquetes READY_OFFLINE.

Los 30 archivos packages/{code}/manifest.json son manifiestos del proyecto, no fichas vacías: cada paquete contiene actualmente tres recursos en su tag base (dos recursos léxicos con 48 entradas en total y uno de ortografía/Unicode con seis muestras). Los tres recursos tienen revisión pendiente. Los 67 tags regionales y las demás familias siguen incompletos; el estado global continúa en 60/1.358 pares declarados/íntegros, cero aprobados y 0/30 READY_OFFLINE.

## Qué se incorpora en un paquete propio

Los recursos funcionales deben ser escritos por el equipo o encargados con una cesión/licencia expresa de derechos al proyecto. El software extractor, normalizador, segmentador, verificador y adaptador también se desarrolla dentro de este repositorio. No se incorporan programas, bibliotecas, modelos, SDK, APIs o servicios de terceros.

Cada recurso necesita archivo original preservado y ruta segura relativa al paquete; idioma, variante BCP 47, script, dirección y familia de datos; formato, byteLength y SHA-256; autor/creador, referencia de origen y fecha; titularidad del proyecto y referencia de la cesión/autoría; revisión de privacidad; revisión lingüística por dos personas con evidencia y fecha; y, para corpus/gold, al menos 3 documentos auténticos, 2 fuentes independientes, 2 géneros y 1 documento test separado.

## Familias obligatorias

El validador requiere cobertura por cada variante objetivo de: ortografía/Unicode, límites de grafema, palabra, oración, léxico, morfología, sintaxis, puntuación/tipografía, nombres/transliteración, variación regional, corpus literario, diálogo, gold de evaluación y referencia OCR.

La lista de variantes del catálogo es un objetivo inicial curado, no agota las variantes de cada idioma. Una variante nueva debe añadirse con evidencia y revisión; no se debe declarar completa por omitirla.

## Auditoría

Desde la raíz del repositorio:

    npm --prefix 1 run audit:own-data

El informe enumera el estado de los 30 paquetes, comprueba manifiestos y archivos, calcula hashes por streaming y mantiene G-DATA-30 bloqueada hasta la evidencia de 30/30.

Los corpora externos de evaluación tienen otro manifiesto (language-corpus-manifest.ts) y no pueden importarse en los paquetes funcionales propios. Los datos CLDR 49 también permanecen aislados en data/reference/ y fuera del runtime.


## Entrada local de recursos propios

Usa `npm --prefix 1 run stage:own-data -- --help` para incorporar un archivo local creado por el equipo o encargado con derechos documentados a favor del proyecto. El proceso conserva bytes, calcula SHA-256 y actualiza el manifiesto con revisión pendiente por defecto. No descarga ni genera datasets. Lee `docs/OWN_LANGUAGE_RESOURCE_INTAKE.md` antes de usarlo; incorporar un archivo no completa el idioma ni abre G-DATA-30.


## Ingreso de corpus literarios/diálogo/gold

Desde LNG-011B.3, estos recursos se aportan como JSONL 1.0.0, una fila por documento, con fuente, titular, variante, script/dirección, derechos/privacidad, originalidad y partición. Cada variante exige tres fuentes/particiones, dos titulares y dos géneros. Los contadores se derivan del texto, no se suministran manualmente. Consulta `docs/LANGUAGE_CORPUS_JSONL.md`; no confundas los fixtures de tests con datos adquiridos.


## Recepción progresiva por variante

Cada JSONL de corpus debe pasar `--variant-tags` explícito. Puede seleccionar uno o más tags del manifiesto, y todos los tags seleccionados deben estar completos dentro del archivo. Las variantes no seleccionadas permanecen pendientes y se incorporan en lotes posteriores; la puerta global sigue exigiendo las 14 familias en todas las variantes objetivo.


## Informe de brechas por familia y variante

El comando `npm --prefix 1 run audit:own-data` produce ahora:
- resumen global de paquetes, tags y 1358 pares familia × variante;
- `missingFamilyVariantPairs[]` con idioma, familia y tag objetivo;
- `variantCoverage[]` con las 14 familias cubiertas/faltantes por variante;
- IDs de recursos con revisión pendiente/rechazada.

Ver `docs/OWN_LANGUAGE_ACQUISITION_COVERAGE_REPORT.md`. El informe no genera ni adquiere texto.


## Tres capas en el informe de cobertura

`audit:own-data` diferencia pares declarados, archivos íntegros y recursos aprobados. Revisar `missingFamilyVariantPairs`, `unverifiedFamilyVariantPairs` y `unapprovedFamilyVariantPairs`; un manifiesto no demuestra por sí solo que el archivo existe, que su hash coincide o que la revisión está aprobada.

## Primera entrega de datos originales — 2026-11-30

Cada paquete incluye ahora `resources/own-core-lexicon-0.1.0.jsonl`, con 16 entradas iniciales originales para el idioma base. En conjunto son 480 entradas para los 30 idiomas. Las variantes regionales y las otras 13 familias siguen pendientes. Los recursos están registrados con revisión `pending`; no son material aprobado ni cierran G-DATA-30. Detalles: `docs/OWN_ORIGINAL_LEXICON_SEED_30.md`.

## Segunda entrega léxica original — 2026-11-30

Se añadió `resources/own-expanded-lexicon-0.2.0.jsonl` en cada paquete: 32 conceptos nuevos por idioma (960 registros); acumulado 48 por idioma / 1.440 total. Los manifiestos pasan a `0.0.2` y conservan ambos archivos. La etiqueta base es la única cubierta y la revisión lingüística continúa pendiente. Ver `docs/OWN_ORIGINAL_LEXICON_EXPANSION_32.md`.

## Primera entrega propia de ortografía/Unicode — 2026-11-30

Cada paquete incluye ahora `resources/own-orthography-unicode-0.1.0.jsonl` con seis muestras originales para escritura básica, letras distintivas, secuencias combinantes/composición, puntuación, cifras y mezcla de escritura. Son 180 muestras en total, con puntos de código calculados y revisión pendiente. Los manifiestos pasan a `0.0.3`. Detalles y límites: `docs/OWN_ORIGINAL_ORTHOGRAPHY_SAMPLES_30.md`.


## Borrador léxico v0.3.0 separado — 2026-12-01

Los 960 candidatos (32 × 30 idiomas base) no están registrados en manifiestos activos. Se conservan en `packages/{code}/drafts/own-expanded-lexicon-0.3.0.jsonl`, indexados en `drafts/lexicon-v0.3.0/registry.json`. Los manifiestos continúan en `0.0.3`, con tres recursos y 48 filas léxicas activas por idioma para conservar el contrato de Área 2.

Todos son borradores asistidos por IA, pendientes de revisión humana; no son corpus humanos ni gold. Verificación: `npm run verify:lexicon-drafts`. Detalle: `docs/OWN_ORIGINAL_LEXICON_EXPANSION_32_V03.md` y `docs/PROPUESTA_INTEGRACION_LEXICO_DINAMICO_AREA2.md`.

## Borrador léxico v0.3.0 separado — 2026-12-01

960 candidatos en `packages/{code}/drafts/own-expanded-lexicon-0.3.0.jsonl`, 32 × 30 idiomas base, fuera de los manifiestos. El índice registra `gitBlobSha1` y byteLength exactos; el verificador calcula SHA-256 directamente desde los bytes. Los manifiestos siguen en `0.0.3`, 3 recursos y 48 filas léxicas activas por idioma. Todas las filas son borradores IA pendientes de revisión humana, no corpus humanos ni gold. Comando: `npm run verify:lexicon-drafts`.


## Borrador tipográfico propio v0.1.0 — 2026-12-01

Las 180 muestras originales (6 × 30 tags base) de `punctuation-typography` se conservan en `drafts/punctuation-typography-v0.1.0/` y se registraron como copias exactas en los 30 manifiestos (recursos v0.1.0, paquetes v0.0.4). Todos permanecen `pending`, sin revisión nativa ni confirmación formal de derechos; no se conectan al runtime ni cuentan como pares aprobados. Las 67 variantes regionales siguen pendientes. Ver `docs/OWN_ORIGINAL_PUNCTUATION_TYPOGRAPHY_SAMPLES_30.md` y `npm run verify:punctuation-drafts`.

 
## Muestras textuales originales preliminares — 2026-12-01

Se añadió `drafts/own-original-language-samples-30-v0.1.0.jsonl`: 90 textos breves asistidos (descripción, micro-narración y diálogo) para los 30 idiomas base. Este lote se mantiene fuera de los manifiestos funcionales. Todos los textos requieren revisión por hablantes competentes, comprobación de derechos y privacidad; no son corpus empírico, gold ni prueba de cobertura regional. No modifica el estado de los paquetes ni G-DATA-30. Ver `docs/OWN_ORIGINAL_LANGUAGE_SAMPLE_DRAFTS_30.md` y ejecutar `npm --prefix 1 run verify:original-language-samples`.


## Orden de trabajo vigente — AUT-DATA-30 / CONTENIDO-30-97

La prioridad de cada sesión es producir contenido nuevo en los idiomas, no ampliar primero las herramientas. Primer lote pendiente: 120 textos nuevos (4 por cada uno de los 30 idiomas base), redactados directamente en cada lengua. Después ampliar los 67 tags regionales con contenido propio específico y añadir datos estructurados de léxico, morfología, sintaxis, nombres/transliteración, narrativa y diálogo.

Un texto asistido por IA es contenido original candidato del proyecto y se contabiliza en el inventario de producción propia. No es por ello corpus humano, gold o recurso aprobado. Revisión lingüística, derechos, privacidad e integridad se mantienen como estados separados. Las herramientas de staging/auditoría protegen el lote; no sustituyen su creación.

Corte estructural posterior al staging tipográfico: 30 idiomas, 97 variantes; 90/1.358 pares declarados (30 lexicon, 30 orthography-unicode, 30 punctuation-typography en los tags base), 0 aprobados y 1.268 pares sin recurso declarado. Los 90 recursos declarados tienen revisión pending; 0/30 READY_OFFLINE. No describir los manifiestos como vacíos ni borrar los recursos activos existentes.


## Segundo lote de textos originales — v0.2.0 (2026-12-01)

Se publicó `drafts/own-original-language-content-120-v0.2.0.jsonl`: **120 textos nuevos, cuatro por cada uno de los 30 idiomas base**. Cada idioma incorpora descripción, micro-narración, instrucciones procedimentales y diálogo de varios turnos. Los IDs nuevos van de `{code}-004` a `{code}-007`; el lote anterior conserva `001`–`003`. Total acumulado: **210 borradores originales (7 por idioma)**.

El lote está redactado directamente en cada lengua; no se tradujo desde una matriz ni se importó contenido de terceros. Los registros siguen con revisión por hablantes, derechos y privacidad pendientes; no son corpus humanos ni gold. No se modifican manifiestos activos ni se incrementa DATA-30/READY_OFFLINE. Ver `docs/OWN_ORIGINAL_LANGUAGE_CONTENT_BATCH_120.md`; comprobar con `npm --prefix 1 run verify:content-batch-120`.


## Léxico contextual original — CONTEXTUAL-LEXICON-180

El lote `drafts/own-contextual-lexicon-6x30-v0.1.0.jsonl` incorpora 180 entradas nuevas (seis conceptos × 30 idiomas base) con lema, definición contextual y oración de ejemplo en la lengua objetivo. Se añaden brújula, farol portátil, huella de pie, bisagra, ondulación y susurrar; no se repiten los 80 conceptos anteriores por idioma. Los datos permanecen fuera de manifiestos activos y en revisión pendiente. Ver `docs/OWN_ORIGINAL_CONTEXTUAL_LEXICON_180.md`; validar con `npm --prefix 1 run verify:contextual-lexicon-180`.


## OWN-BASE-VOICE-MODALITY-60 — 60 ejemplos originales de voz/diátesis y modalidad (2026-12-01)

`own-original-voice-modality-60-v0.1.0.jsonl` añade 60 registros nuevos: un ejemplo de voz/diátesis pasiva y uno de modalidad de obligación/necesidad por cada idioma base. Las anotaciones preservan el paciente, agente, partes del predicado y marcadores de voz, o expresión modal y alcance, usando offsets UTF-16. Se adaptan estrategias perifrásticas, morfológicas y analíticas; las lecturas sensibles al contexto quedan marcadas como candidatas. Verificación sobre el archivo recuperado de `main`: 60 filas, 60 IDs, 30 idiomas, 30 por clase, cero errores de offsets/procedencia. Bytes UTF-8: 78.839; SHA-256: `0b4ebbbe0608ca5d3642520230228fccbb25b9a25fd3284747065b41b818027b`. Ficha: `docs/OWN_ORIGINAL_VOICE_MODALITY_60.md`.

Borradores originales asistidos por IA; revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold, fuera de manifiestos y sin integración al runtime. No se ejecutaron typecheck/build/CI porque no se modificó código de runtime.

**Siguiente tanda:** 60 registros originales para los 30 idiomas base: 30 ejemplos de aspecto verbal (progresivo, habitual, resultativo o estrategia equivalente según la lengua) y 30 ejemplos de referencia temporal/relación temporal, con construcciones propias de cada idioma, spans UTF-16 y notas de análisis en español.
