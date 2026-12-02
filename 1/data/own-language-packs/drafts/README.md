# Borradores lingüísticos no registrados

El índice `lexicon-v0.3.0/registry.json` cataloga 30 archivos (960 filas), con Git blob SHA-1 extraído del árbol de GitHub y longitud exacta. Los JSONL están en `packages/{code}/drafts/` y no forman parte de los manifiestos funcionales.

Son propuestas asistidas por IA, no corpus humanos ni gold; todas siguen pendientes de revisión nativa. No se importaron datasets externos para redactarlas.

Ejecutar desde `1/`: `npm run verify:lexicon-drafts`. El verificador comprueba identidad de objeto Git, byteLength, SHA-256 calculado por Node, filas, etiquetas y manifiestos activos.

`punctuation-typography-v0.1.0/` contiene 180 muestras originales en seis casos por cada uno de los 30 idiomas base. Sigue sin registrar en paquetes, con revisión lingüística nativa y derechos pendientes. No es corpus ni gold. Ejecutar `npm run verify:punctuation-drafts`.


## Validación cruzada del léxico v0.3.0

El verificador de v0.3.0 aplica también el contrato JSONL compartido a los 30 lotes y a los 60 recursos activos. Compara conceptos y IDs entre borradores y contenido activo y rechaza cualquier solapamiento; además, exige mantener los 960 registros fuera de los manifiestos. La prueba de regresión modifica una copia temporal de un paquete para simular un concepto repetido y exige que el verificador lo rechace.

La validación de estructura e integridad no convierte los 960 registros en vocabulario empírico ni aprobado. Continúan siendo originales asistidos por IA con revisión nativa pendiente. El script realiza build antes de importar el contrato compartido; ejecutarlo como `npm run verify:lexicon-drafts`.


## Verificación cruzada de léxico v0.3.0 — CI 2026-12-01

Ejecución: https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46583625793 (commit probado 2dcef9ca558359839924ccaf901c0814aa13e013).

Type-check/build de las tres áreas: correcto. Área 1: **988/991**; las pruebas nuevas de validación de borradores, los 30 idiomas, el contrato léxico compartido y la mutación negativa de solapamiento pasaron. Tres pruebas ajenas a este cambio siguen fallando en referencias CLDR/UCD (320, 961, 963). Área 2: **855/855**. Área 3: **1185/1190**, con cinco fallos del catálogo de variantes (595, 600, 601, 602, 617). Integración entre áreas: **21/21**. Workflow global: **FAILURE**, no verde.

El verificador confirma 30 archivos de borrador con 32 filas por idioma (960), 60 recursos activos con 48 filas por idioma (1.440), y cero solapamientos de conceptId entre v0.3.0 y el contenido activo. La prueba negativa cambia una copia temporal de un concepto activo a BREAD y confirma que el verificador lo rechaza. v0.3.0 sigue fuera de manifiestos, revisión nativa pendiente; no aumenta la cobertura ni sustituye la integración pendiente con Área 2.


## Regla permanente de creación propia — AUT-DATA-30

Por instrucción expresa del propietario (2026-12-01), no se espera a que el usuario suministre material faltante: el equipo de esta carpeta crea textos, datos, ejemplos, verificadores y documentación desde cero para los 30 idiomas y sus 97 variantes. No se incorpora contenido ni software de terceros. Cada lote asistido por IA queda etiquetado como borrador original, con revisión pendiente y sin fingir fuente, autor, revisor o permiso.

## Borrador regional v0.1.0 — 2026-12-01

`own-regional-variant-seeds-67-v0.1.0.jsonl` contiene un párrafo nuevo por cada una de las 67 etiquetas adicionales (incluye las cuatro etiquetas Bokmål/Nynorsk no/no-NO/nb/nb-NO/nn/nn-NO que completan el grupo noruego conforme al manifiesto). El lote llega a las 97 etiquetas objetivo cuando se combina con las 30 muestras base, pero no representa una familia completa ni se registra en los manifiestos. Ver `docs/OWN_ORIGINAL_REGIONAL_VARIANT_SEEDS_67.md` y ejecutar `npm run verify:regional-variant-seeds`.


## Suplemento regional v0.1.0 — 134 textos originales

El archivo `own-regional-variant-supplement-134-v0.1.0.jsonl` añade dos muestras por cada una de las 67 variantes regionales: micro-narrativa y diálogo. Sumadas al párrafo regional anterior, hay tres clases de borrador por variante. Con las 90 muestras de los 30 tags base, el total es **291 borradores / 97 etiquetas**. No son corpus empíricos ni gold y siguen fuera de los manifiestos. Ver `docs/OWN_ORIGINAL_REGIONAL_VARIANT_SUPPLEMENT_134.md`; comando `npm run verify:regional-variant-supplements`.


## Orthography regional variants — 67 tags / 402 samples (LNG-011B.20)

Se añadió `orthography-regional-variants-67-v0.1.0/` con seis tipos propios de muestra para cada una de las 67 variantes adicionales (402 registros): escritura base, secuencia distintiva, composición/combinación, puntuación, cifras y texto mixto. Borrador no registrado; no altera recursos funcionales ni G-DATA-30. Índice y SHA-256 están en `registry.json`; comando `npm run verify:regional-orthography-drafts`. Revisión nativa y derechos pendientes.


## Resultado de integridad — orthography regional variants v0.1.0

Se corrigió el espacio final detectado por CI en una muestra mixta y se recalcularon todos los codepoints/digests. Digest final: `b3171c72540f507dea20eec8622078f9736edde8d2433634807220d12ff0a691`; 409.466 bytes; 402 registros; 67 variantes × 6 tipos. Los cuatro tests nuevos pasaron en workflow 46699327222 (819–822). Typecheck/build correctos; CI global sigue FAILURE por tres verificaciones CLDR/UCD previas en Área 1 y seis fallos de readiness/report/locale en Área 3. La colección permanece en borradores con revisión y derechos pendientes.


## Sondas candidatas de grafemas regionales — LNG-011B.21

Se creó `grapheme-segmentation-regional-67-v0.1.0/`: 402 sondas, seis tipos × 67 tags, con `candidateClusters` y offsets UTF-16 candidatos. El archivo mide 258.052 bytes; SHA-256 `feb1c55337e20a2888457227e1edc7ca081334b037c1912ccfecca19f7da4871`. Está no registrado, no gold ni corpus empírico. Ver `docs/OWN_ORIGINAL_GRAPHEME_SEGMENTATION_67.md`; comando `npm run verify:grapheme-segmentation-drafts`.


## Grapheme segmentation regional probes v0.1.0

Se añadió `grapheme-segmentation-regional-67-v0.1.0/`: 402 sondas, seis clases por cada una de las 67 variantes. SHA-256 `feb1c55337e20a2888457227e1edc7ca081334b037c1912ccfecca19f7da4871`, 258.052 bytes. Los cuatro tests nuevos pasaron en CI 46700995728 (443–446). Área 1 1005/1008 por tres verificaciones CLDR/UCD anteriores; Área 2 893/893; Área 3 no compiló por errores de tipos en su carpeta y la integración se omitió. Los clusters son propuestas, no gold. Ver `docs/OWN_ORIGINAL_GRAPHEME_SEGMENTATION_67.md`; comando `npm run verify:grapheme-segmentation-drafts`.


## Léxico base compartido para 67 variantes — LNG-011B.24

`lexicon-regional-67-v0.1.0/` contiene dos lotes JSONL con **1.072 registros (16 conceptos × 67 etiquetas no-base)**. Reutiliza las 16 entradas originales internas del léxico base de cada idioma y cambia la etiqueta/ID de variante; no crea ni afirma regionalismos. Cada fila está marcada `assistant-generated-original-draft`, `pending-native-speaker-review` y `no-third-party-dataset-used`. El registro marca `regionalFormDifferenceClaimed=false`, `not-empirical-corpus` y `packageIntegration=false`. No sumar al intake productivo ni a G-DATA-30.

Generación reproducible: `npm run draft:regional-lexicon` (crea los archivos y no sobrescribe). Verificación y prueba contra datos reales del repositorio: `npm run verify:regional-lexicon-drafts`. Ver `docs/OWN_REGIONAL_LEXICON_DRAFT_67.md`.


## Puntuación/tipografía para 62 variantes — LNG-011B.25

`punctuation-regional-variants-67-v0.1.0/` contiene 372 muestras (6 tipos × 62 variantes compatibles) distribuidas en dos JSONL. Cinco tags Hant/TW/HK quedan excluidos porque la fuente china disponible usa escritura simplificada. La colección está marcada como borrador IA no empírico, con revisión lingüística y de derechos pendiente, sin integración al paquete ni efecto en G-DATA-30. Ver `docs/OWN_REGIONAL_PUNCTUATION_DRAFT_62.md`. La prueba reproducible contrasta el contenido de ambos lotes y los hashes con los archivos publicados.


## Suplemento de puntuación en chino tradicional — LNG-011B.26

`punctuation-traditional-chinese-v0.1.0/` aporta 30 muestras originales en escritura Hant para las cinco etiquetas previamente excluidas: seis por tag, 22.489 bytes UTF-8, SHA-256 `fe8d4ea442c709a3682c2d863785b45c06d6845953600d4d36712c1030ccadae`. Con el lote de 62 variantes, la familia tipográfica tiene 402 muestras candidatas para las 67 variantes no-base. No son corpus humano ni normas regionales aprobadas; revisión y derechos pendientes, sin integración al paquete.


## Segmentación de palabras para 97 variantes — LNG-011B.27

`word-segmentation-97-v0.1.0/` contiene 194 sondas candidatas (dos por cada uno de los 97 tags). Cada muestra conserva segmentos y spans candidatos UTF-16 que reconstruyen el texto. Los modos separan propuestas para unidades con espacios y para escrituras sin espacios (zh/ja/th); Hans y Hant llevan textos distintos. Las filas son borradores originales asistidos, no gold ni corpus empírico; revisión nativa y adjudicación pendientes, sin integración al paquete. Ver `docs/OWN_WORD_SEGMENTATION_DRAFTS_97.md`.


## Segmentación de oraciones para 97 variantes — LNG-011B.28

`sentence-segmentation-97-v0.1.0/` contiene 194 muestras (dos por cada uno de los 97 tags) y 388 spans candidatos. Cada muestra conserva segmentos de oración y separadores con offsets UTF-16 exactos; Hans/Hant se distinguen mediante `writingSystem` y el script Unicode `Hani`. Las fronteras son borradores IA manuales, no gold ni corpus empírico; requieren revisión nativa y adjudicación. Thai usa fronteras candidatas explícitas sin afirmar que el espacio sea un terminador normativo. No hay integración a paquetes activos. Ver `docs/OWN_SENTENCE_SEGMENTATION_DRAFTS_97.md`.


## Expediente de revisión humana para sentence-segmentation — LNG-011B.29

El script `scripts/sentence-segmentation-review-intake.mjs` crea 194 expedientes con hash SHA-256 exacto del texto, dos espacios vacíos de revisión y un esquema separado de adjudicación. Comandos: `npm run create:sentence-segmentation-review-kit` y `npm run audit:sentence-segmentation-reviews -- --reviews <archivo> [--adjudications <archivo>]`. Se exigen dos referencias de revisor distintas, evidencias de competencia/revisión y fecha UTC; desacuerdos requieren tercera persona independiente. No se almacenan nombres ni correos en Git. El auditor nunca promueve a gold ni modifica manifiestos. Ver `docs/SENTENCE_SEGMENTATION_HUMAN_REVIEW_INTAKE.md`.


## Prioridad vigente — contenido en idiomas, no kits (AUT-DATA-30)

Cada continuación debe aportar nuevos textos/datos sustantivos en los archivos de drafts/. El siguiente lote pendiente es de 120 textos originales: cuatro por cada uno de los 30 idiomas base, redactados directamente en cada lengua. Después se amplían las 67 variantes regionales con material específico y se producen datos de morfología, sintaxis, léxico y nombres/transliteración.

Las plantillas vacías de revisión de palabras/oraciones son infraestructura y no se suman al inventario de contenido. No iniciar otra tanda de kits, documentación o verificadores como sustituto de datos. Todo borrador asistido se cuenta como contenido original creado, pero nunca como corpus empírico humano, gold o recurso aprobado sin las evidencias correspondientes.


## Léxico contextual original v0.1.0 — 180 entradas / 30 idiomas

`own-contextual-lexicon-6x30-v0.1.0.jsonl` incorpora seis conceptos nuevos por idioma base (brújula, farol portátil, huella de pie, bisagra, ondulación de agua y susurrar). Cada fila contiene lema, definición contextual y ejemplo de uso escrito en la lengua objetivo. IDs `{code}-{concept}-004`. Se contrasta contra el léxico activo v0.1/v0.2 y el borrador v0.3: cero solapamientos de IDs, conceptos y lemas. Mantener como borrador fuera de manifiestos; revisión nativa, derechos y privacidad pendientes. Ver `docs/OWN_ORIGINAL_CONTEXTUAL_LEXICON_180.md`; comando `npm run verify:contextual-lexicon-180`.

## Morfología y sintaxis originales para 30 idiomas — 2026-12-01

`own-original-morphology-syntax-120-v0.1.0.jsonl` incorpora 120 registros nuevos: cuatro por idioma base (paradigma/estrategia de número, derivación/composición, cláusula simple y relación subordinada-principal). Contiene ejemplos compuestos directamente en cada lengua y spans sintácticos con offsets UTF-16. Material original asistido, fuera de manifiestos, no empírico ni gold; revisión nativa y de derechos pendiente. Detalle, cobertura, bytes y SHA-256: `docs/OWN_ORIGINAL_MORPHOLOGY_SYNTAX_120.md`.

## Variación léxica contextual para 67 tags — OWN-REGIONAL-LEXICAL-67

`own-regional-lexical-variation-67-v0.1.0.jsonl` contiene 67 entradas originales, una por cada tag regional adicional. Cada fila incluye lema, forma observada en contexto, glosa, categoría gramatical candidata y oración escrita directamente en la lengua objetivo. Las diferencias regionales son hipótesis candidatas, no normas certificadas; los términos no se describen como exclusivos sin evidencia. Borrador IA pendiente de revisión nativa/regional, derechos y privacidad; no empírico, no gold y fuera de manifiestos. Ver `docs/OWN_REGIONAL_LEXICAL_VARIATION_67.md`.

## Diálogo y micro-narrativa por cada variante regional — 2026-12-01

`own-regional-dialogue-micronarrative-67-v0.1.0.jsonl` contiene 67 filas y 134 unidades: un diálogo original de dos turnos y una micro-narrativa por cada uno de los 67 tags adicionales. Textos compuestos directamente en la lengua objetivo. Borradores asistidos, revisión nativa/regional, derechos y privacidad pendientes; no empíricos, no gold y fuera de manifiestos. Validación: 67 tags, 67 IDs, 134 unidades, 89.970 bytes UTF-8. Ficha: `docs/OWN_REGIONAL_DIALOGUE_MICRONARRATIVE_67.md`.

## Morfología y sintaxis regional — 67 tags / 134 registros (2026-12-01)

`own-regional-morphology-syntax-134-v0.1.0.jsonl` añade un registro morfológico y uno sintáctico por cada una de las 67 variantes regionales adicionales. Incluye paradigmas flexivos o construcciones analíticas y oraciones con spans UTF-16. Se mantiene como borrador asistido, con revisión nativa/regional, derechos y privacidad pendientes; no es corpus humano ni gold y no se integra a manifiestos. Bytes: 187712. SHA-256: `9df05f35e56766c31e087dc35c91221de55f9f3fb3d4353605413318b6662015`. Ficha: `docs/OWN_REGIONAL_MORPHOLOGY_SYNTAX_134.md`.

## Paradigmas verbales y sintaxis causal — 30 idiomas (2026-12-01)

`own-original-verb-syntax-60-v0.1.0.jsonl` añade 60 registros, dos por cada idioma base: 30 paradigmas verbales y 30 oraciones con subordinación causal. El archivo fue recuperado desde `main` y se verificaron filas, códigos, IDs, spans UTF-16, bytes y SHA-256. Sigue como borrador asistido, no empírico ni gold, fuera de manifiestos. Revisión nativa, derechos y privacidad pendientes. Ficha: `docs/OWN_ORIGINAL_VERB_SYNTAX_60.md`.

## Derivación y subordinación condicional — 30 idiomas (2026-12-01)

`own-original-derivation-conditional-60-v0.1.0.jsonl` contiene 60 registros: 30 de derivación/formación de palabras y 30 de subordinación condicional. Incluye ejemplos redactados en los 30 idiomas base, spans sintácticos UTF-16 y estados de revisión pendientes. Recuperado de `main`; filas, códigos, IDs y offsets verificados. Bytes: 73364; SHA-256: `19febea4a927de459b72c475748f00e87de8ed5955f3aa18a022e3bb866d9ecf`. No es corpus humano, gold ni recurso integrado. Ficha: `docs/OWN_ORIGINAL_DERIVATION_CONDITIONAL_60.md`.


## Cláusulas relativas y complementos oracionales — 30 idiomas (2026-12-01)

`own-original-relative-complement-60-v0.1.0.jsonl` añade 60 registros sintácticos originales: una cláusula relativa y un complemento oracional por cada idioma base. Las filas anotan cabeza/cláusula/relativizador o predicado matriz/complemento/complementizador, con offsets UTF-16. El archivo publicado en `main` se verificó: 60 filas, 60 IDs, 30 códigos, dos por código, offsets exactos. Tamaño: 83336 bytes UTF-8; SHA-256: `115c1a18aa320ad6889d64ceb993a62691192adbd947631478b5554de25ad62d`. Borradores asistidos por IA, sin integración, no corpus humano ni gold; revisión lingüística, derechos y privacidad pendientes. Ficha: `docs/OWN_ORIGINAL_RELATIVE_COMPLEMENT_60.md`.


## Concordancia e invariancia y orden de constituyentes — 30 idiomas (2026-12-01)

`own-original-agreement-order-60-v0.1.0.jsonl` añade 60 borradores: 30 patrones de concordancia/invariancia y 30 de orden de constituyentes, dos por idioma base. Se anotan controladores, formas concordantes, sujeto, predicado, objeto, adjunto y orden lineal con offsets UTF-16. Verificación desde `main`: 60 filas/IDs, 30 códigos, dos por idioma, cero errores de offsets/orden. Tamaño: 80936 bytes UTF-8; SHA-256: `b883c3203653515ed40d91839fc17d6e9269e2018c866661a3aaf4189c8a2cc6`. Borrador IA, no corpus humano ni gold, fuera de manifiestos y pendiente de revisión nativa, derechos y privacidad. Ficha: `docs/OWN_ORIGINAL_AGREEMENT_ORDER_60.md`.


## Negación e interrogación polar — 30 idiomas (2026-12-01)

`own-original-negation-interrogative-60-v0.1.0.jsonl` contiene 60 borradores originales: una oración negativa y una pregunta polar (sí/no) por cada idioma base. Se anotan alcance de negación, partículas/afijos/auxiliares o marcadores interrogativos, orden y puntuación mediante offsets UTF-16. La versión final publicada se verificó: 60 filas/IDs, 30 códigos, dos por idioma, offsets y procedencia correctos, notas explicativas en español. Tamaño: 82738 bytes UTF-8; SHA-256: `747c2a929e0583988ad7ae6941487993b11a80b871a7fbcdcb9cef27b5110b81`. Borrador asistido por IA, no corpus humano ni gold, fuera de manifiestos y pendiente de revisión nativa, derechos y privacidad. Ficha: `docs/OWN_ORIGINAL_NEGATION_INTERROGATIVE_60.md`.


## OWN-BASE-VOICE-MODALITY-60 — 60 ejemplos originales de voz/diátesis y modalidad (2026-12-01)

`own-original-voice-modality-60-v0.1.0.jsonl` añade 60 registros nuevos: un ejemplo de voz/diátesis pasiva y uno de modalidad de obligación/necesidad por cada idioma base. Las anotaciones preservan el paciente, agente, partes del predicado y marcadores de voz, o expresión modal y alcance, usando offsets UTF-16. Se adaptan estrategias perifrásticas, morfológicas y analíticas; las lecturas sensibles al contexto quedan marcadas como candidatas. Verificación sobre el archivo recuperado de `main`: 60 filas, 60 IDs, 30 idiomas, 30 por clase, cero errores de offsets/procedencia. Bytes UTF-8: 78.839; SHA-256: `0b4ebbbe0608ca5d3642520230228fccbb25b9a25fd3284747065b41b818027b`. Ficha: `docs/OWN_ORIGINAL_VOICE_MODALITY_60.md`.

Borradores originales asistidos por IA; revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold, fuera de manifiestos y sin integración al runtime. No se ejecutaron typecheck/build/CI porque no se modificó código de runtime.

**Siguiente tanda:** 60 registros originales para los 30 idiomas base: 30 ejemplos de aspecto verbal (progresivo, habitual, resultativo o estrategia equivalente según la lengua) y 30 ejemplos de referencia temporal/relación temporal, con construcciones propias de cada idioma, spans UTF-16 y notas de análisis en español.


## Aspecto verbal y referencia temporal — 30 idiomas base

`own-original-aspect-temporal-60-v0.1.0.jsonl` añade 60 registros (30 de aspecto en curso y 30 de secuencia temporal), una fila de cada clase por idioma. Incluye anotaciones y spans UTF-16 comprobables. Son borradores originales asistidos por IA, con revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold, y fuera de manifiestos. Ficha: `docs/OWN_ORIGINAL_ASPECT_TEMPORAL_60.md`. Comando: `npm run verify:aspect-temporal`.


## Aspecto perfectivo/resultativo y referencia pasada/futura — 30 idiomas base

`own-original-perfective-past-future-60-v0.1.0.jsonl` incorpora 60 borradores originales nuevos: 30 muestras de aspecto perfectivo/resultativo y 30 muestras que contrastan un evento pasado con una referencia futura, dos por idioma base. Se anotan construcción/predicado, marcadores, eventos y spans UTF-16. Los IDs pertenecen al espacio `own-base-ext9-{code}-...`. Incluye verificador y prueba automatizada en `scripts/verify-own-perfective-past-future-60.mjs` y `tests/own-perfective-past-future-60.test.mjs`; comando `npm run verify:perfective-past-future`. Borradores asistidos por IA, revisión nativa, derechos y privacidad pendientes; no corpus humano, no gold, fuera de manifiestos y sin integración a paquetes. Ficha: `docs/OWN_ORIGINAL_PERFECTIVE_PAST_FUTURE_60.md`.


## Evidencialidad y modalidad epistémica — 30 idiomas base

`own-original-evidential-epistemic-60-v0.1.0.jsonl` incorpora 60 borradores: 30 inferencias a partir de evidencia visual y 30 ejemplos de posibilidad/incertidumbre epistémica, dos por idioma base. Se anotan señal/proposición o marcador/alcance con spans UTF-16. IDs nuevos: `own-base-ext10-{code}-...`. Verificador y pruebas: `scripts/verify-own-evidential-epistemic-60.mjs`, `tests/own-evidential-epistemic-60.test.mjs`; comando `npm run verify:evidential-epistemic`. Borradores asistidos por IA, revisión nativa/derechos/privacidad pendientes; no corpus humano, no gold, fuera de manifiestos y sin integración. Ficha: `docs/OWN_ORIGINAL_EVIDENTIAL_EPISTEMIC_60.md`.


## Comparativos y cuantificación escalar — 30 idiomas base

`own-original-comparison-quantity-60-v0.1.0.jsonl` añade 60 borradores originales: 30 comparativos de grado y 30 ejemplos de cantidad pequeña/restringida, dos por idioma. Se anotan construcción comparativa, referentes/estándar y marcador/alcance cuantificado con spans UTF-16. IDs: `own-base-ext11-{code}-...`. Verificador/pruebas: `scripts/verify-own-comparison-quantity-60.mjs`, `tests/own-comparison-quantity-60.test.mjs`; comando `npm run verify:comparison-quantity`. Borradores IA, revisión nativa/derechos/privacidad pendientes, no corpus humano, no gold ni integración. Ficha: `docs/OWN_ORIGINAL_COMPARISON_QUANTITY_60.md`.


## Relaciones espaciales y trayectorias — 30 idiomas base

`own-original-spatial-path-60-v0.1.0.jsonl` añade 60 borradores originales: 30 relaciones locativas estáticas y 30 trayectorias con actor, origen, recorrido y meta, dos por idioma. IDs: `own-base-ext12-{code}-...`. Verificador/pruebas: `scripts/verify-own-spatial-path-60.mjs`, `tests/own-spatial-path-60.test.mjs`; comando `npm run verify:spatial-path`. Borradores asistidos por IA, revisión nativa/derechos/privacidad pendientes; no corpus humano, no gold ni integración. Ficha: `docs/OWN_ORIGINAL_SPATIAL_PATH_60.md`.


## Directivas y peticiones corteses — 30 idiomas base

`own-original-directives-requests-60-v0.1.0.jsonl` incorpora 60 borradores originales asistidos: una directiva/imperativo y una petición cortés por cada idioma base (30/30). Las expresiones directivas o fórmulas de petición y las oraciones completas tienen spans UTF-16. Ver `docs/OWN_ORIGINAL_DIRECTIVES_REQUESTS_60.md`; verificador `scripts/verify-own-directives-requests-60.mjs`, test `tests/own-directives-requests-60.test.mjs` y comando `npm run verify:directives-requests`. Borradores IA, revisión lingüística nativa, derechos y privacidad pendientes; no corpus humano, no gold y fuera de manifiestos.



## Concesión y finalidad — 30 idiomas base

`own-original-concessive-purpose-60-v0.1.0.jsonl` contiene 60 oraciones originales asistidas por IA: una cláusula concesiva/contrastiva y una cláusula final/de propósito por cada idioma base (30/30). Cada fila incluye conector marcado, oración completa y offsets UTF-16. Ficha `docs/OWN_ORIGINAL_CONCESSIVE_PURPOSE_60.md`; verificador `scripts/verify-own-concessive-purpose-60.mjs`; prueba `tests/own-concessive-purpose-60.test.mjs`; comando `npm run verify:concessive-purpose`. Prevalidación de publicación: 60 IDs únicos, 60 oraciones únicas, 30/30 idiomas, 0 errores de spans. CI pendiente. Borradores IA; revisión nativa/derechos/privacidad pendientes, no corpus humano, no gold y fuera de manifiestos.


## Estado CI de las dos últimas tandas de contenido

- Directivas/peticiones (`own-original-directives-requests-60-v0.1.0.jsonl`): CI [#46802614579](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46802614579), Carpeta 1 typecheck/build PASS y suite **1164/1164 PASS**.
- Concesión/finalidad (`own-original-concessive-purpose-60-v0.1.0.jsonl`): CI [#46803023046](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46803023046), Carpeta 1 typecheck/build PASS y suite **1168/1168 PASS**.

Ambos workflows globales siguen FAILURE por el typecheck de Carpeta 3. No presentar las tandas como aprobadas lingüísticamente: son borradores IA pendientes de revisión competente, derechos y privacidad.



## OWN-BASE-INFORMATION-STRUCTURE-REPORTED-SPEECH-60

- Archivo: `own-original-information-structure-reported-speech-60-v0.1.0.jsonl`.
- 60 filas, 30 idiomas base, dos por idioma: tópico–comentario y discurso indirecto.
- Procedencia: borradores originales asistidos por IA, escritos directamente en la lengua objetivo; revisión nativa/derechos/privacidad pendientes.
- Prevalidación de generación: IDs únicos y spans UTF-16 exactos; 99.131 bytes UTF-8.
- Verificador: `scripts/verify-own-information-structure-reported-speech-60.mjs`.
- Prueba: `tests/own-information-structure-reported-speech-60.test.mjs`.
- Comando: `npm run verify:information-structure-reported-speech`.
- No es corpus empírico, gold, recurso aprobado ni paquete integrado. Node/npm y CI no se ejecutaron en la sesión de publicación.



## OWN-BASE-CONTRASTIVE-FOCUS-INDIRECT-QUESTIONS-60

- Archivo: `own-original-contrastive-focus-indirect-questions-60-v0.1.0.jsonl`.
- 60 filas: 30 de foco contrastivo y 30 de interrogativas indirectas/subordinadas, 2 por cada idioma base.
- De las interrogativas: 23 preguntas de contenido y 7 polares.
- Procedencia: borrador original asistido por IA, composición directa en la lengua objetivo; revisión lingüística/derechos/privacidad pendientes.
- Prevalidación de generación: 60 IDs únicos, cobertura 30/30 y spans UTF-16 exactos; 97.139 bytes UTF-8.
- Verificador: `scripts/verify-own-contrastive-focus-indirect-questions-60.mjs`.
- Prueba: `tests/own-contrastive-focus-indirect-questions-60.test.mjs`.
- Comando: `npm run verify:contrastive-focus-indirect-questions`.
- No es corpus empírico, gold, recurso aprobado ni paquete integrado. Node/npm y CI no se ejecutaron al publicar.



## OWN-BASE-REPORTATIVE-EVIDENCE-DISCOURSE-SELF-REPAIR-60

- Archivo: `own-original-reportative-evidence-discourse-self-repair-60-v0.1.0.jsonl`.
- 60 filas: 30 evidencialidad reportativa basada en registro documental + 30 autocorrecciones/reformulaciones, dos por cada idioma base.
- Borradores originales asistidos por IA; revisión nativa/regional, derechos y privacidad pendientes.
- Prevalidación de generación: 60 IDs únicos, cobertura 30/30, spans UTF-16 exactos; 104.191 bytes UTF-8.
- Verificador: `scripts/verify-own-reportative-evidence-discourse-self-repair-60.mjs`.
- Prueba: `tests/own-reportative-evidence-discourse-self-repair-60.test.mjs`.
- Comando: `npm run verify:reportative-evidence-discourse-self-repair`.
- No es corpus humano/empírico, gold, recurso aprobado ni paquete integrado. Node/npm y CI pendientes.


## OWN-BASE-TESTIMONIAL-OBSERVATION-METALINGUISTIC-60

- Archivo: `own-original-testimonial-observation-metalinguistic-reformulation-60-v0.1.0.jsonl`.
- 60 filas: 30 observaciones directas con testigo humano identificado + 30 reformulaciones metalingüísticas de precisión léxica.
- Cobertura: 30 idiomas base, dos muestras por idioma.
- Borradores originales asistidos por IA; revisión nativa/regional, derechos y privacidad pendientes.
- Prevalidación: 60 IDs únicos, cobertura 30/30 y spans UTF-16 exactos; 109.418 bytes UTF-8.
- Verificador: `scripts/verify-own-testimonial-observation-metalinguistic-reformulation-60.mjs`.
- Prueba: `tests/own-testimonial-observation-metalinguistic-reformulation-60.test.mjs`.
- Comando: `npm run verify:testimonial-observation-metalinguistic-reformulation`.
- No es corpus empírico humano, gold, aprobado ni paquete integrado. CI pendiente.



## OWN-BASE-ALTERNATIVE-COORDINATION-RESULTATIVE-CLAUSES-60

- Archivo: `own-original-alternative-coordination-resultative-clauses-60-v0.1.0.jsonl`.
- 60 filas: 30 coordinaciones alternativas/disyuntivas + 30 cláusulas consecutivas/resultativas de grado.
- Cobertura: 30 idiomas base, dos muestras por idioma.
- Borradores originales asistidos por IA; revisión nativa/regional, derechos y privacidad pendientes.
- Prevalidación: 60 IDs únicos, 60 oraciones distintas, cobertura 30/30 y spans UTF-16 exactos; 103.789 bytes UTF-8.
- Verificador: `scripts/verify-own-alternative-coordination-resultative-clauses-60.mjs`.
- Prueba: `tests/own-alternative-coordination-resultative-clauses-60.test.mjs`.
- Comando: `npm run verify:alternative-coordination-resultative-clauses`.
- No es corpus empírico humano, gold, aprobado ni paquete integrado. CI pendiente.


## Parte–todo y composición material — 60 ejemplos / 30 idiomas

`own-original-meronymy-material-composition-60-v0.1.0.jsonl` añade dos clases semánticas no catalogadas como lotes específicos: 30 relaciones de componente estructural–todo y 30 relaciones de artefacto–material constitutivo. Dos filas por cada idioma base, frases redactadas directamente en cada lengua, IDs y oraciones únicas, spans UTF-16. Es borrador original asistido, sin revisión nativa, de derechos o privacidad aprobada, no gold, no corpus humano y sin integración a paquetes. Ver `docs/OWN_ORIGINAL_MERONYMY_MATERIAL_COMPOSITION_60.md`; comando `npm run verify:meronymy-material-composition`.


## Destinatario y benefactivo — 60 ejemplos / 30 idiomas

`own-original-recipient-benefactive-60-v0.1.0.jsonl` incorpora 30 eventos de transferencia con destinatario explícito y 30 ejemplos de participante beneficiario de una acción. Dos oraciones nuevas por cada idioma base, redacción directa en la lengua objetivo y anotaciones UTF-16. Borradores IA, con revisión nativa, derechos y privacidad pendientes; no corpus empírico, no gold y sin integración. Ver `docs/OWN_ORIGINAL_RECIPIENT_BENEFACTIVE_60.md`; comando `npm run verify:recipient-benefactive`.


## Experimentante y estímulo emocional — 60 ejemplos / 30 idiomas

`own-original-emotional-experiencer-stimulus-60-v0.1.0.jsonl` añade 30 ejemplos de experimentante emocional y 30 de estímulo que desencadena una respuesta emocional. Dos filas por cada idioma base, frases originales redactadas directamente en cada lengua, anotaciones UTF-16. Borradores IA, sin revisión nativa/derechos/privacidad aprobados, no corpus empírico, no gold y sin integración. Ver `docs/OWN_ORIGINAL_EMOTIONAL_EXPERIENCER_STIMULUS_60.md`; comando `npm run verify:emotional-experiencer-stimulus`.


## Vocativo y cita directa — 60 ejemplos / 30 idiomas

`own-original-vocative-direct-quotation-60-v0.1.0.jsonl` añade 30 vocativos de llamada directa y 30 citas directas con hablante y predicado introductor anotados. Dos oraciones originales por cada idioma base; spans UTF-16. Ficha `docs/OWN_ORIGINAL_VOCATIVE_DIRECT_QUOTATION_60.md`; verificador `scripts/verify-own-vocative-direct-quotation-60.mjs`; prueba `tests/own-vocative-direct-quotation-60.test.mjs`; comando `npm run verify:vocative-direct-quotation`. Borradores IA candidatos, revisión nativa/regional, derechos y privacidad pendientes; no corpus humano, no gold, sin integración.


## Disculpa y agradecimiento — 60 ejemplos / 30 idiomas

`own-original-apology-gratitude-60-v0.1.0.jsonl` añade 30 disculpas con reconocimiento y compromiso de reparación y 30 agradecimientos por una ayuda concreta. Dos oraciones originales por cada idioma base; spans UTF-16. Ficha `docs/OWN_ORIGINAL_APOLOGY_GRATITUDE_60.md`; verificador y pruebas en `scripts/verify-own-apology-gratitude-60.mjs` y `tests/own-apology-gratitude-60.test.mjs`; comando `npm run verify:apology-gratitude`. Borradores candidatos asistidos por IA; revisión nativa/regional, derechos y privacidad pendientes; no corpus humano ni gold, sin integración.


## Lote base — nominalización eventiva y aposición explicativa (2026-12-02)

Archivo: `own-original-nominalization-apposition-60-v0.1.0.jsonl`. Incorpora 30 nominalizaciones eventivas + 30 aposiciones explicativas, dos registros por cada idioma base (30/30), con spans UTF-16. Verificador: `npm run verify:nominalization-apposition`; ficha: `docs/OWN_ORIGINAL_NOMINALIZATION_APPOSITION_60.md`. Son borradores IA candidate; requieren revisión competente/derechos/privacidad y no se integran en paquetes. No sumar a DATA-30, RUNTIME-30 ni COMPRENSIÓN-30.


## CI del lote de nominalización/aposición — 2026-12-02

Workflow [#46817805097](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46817805097): type-check/build Área 1 PASS y suite Área 1 **1228/1228 PASS**, incluidas las cuatro pruebas del lote (890–893); integración cruzada 23/23 PASS. El workflow global falló por una prueba de Área 3 ajena al lote (caso bengalí `bn`, estado temporal ambiguo). Los borradores siguen en estado candidate, revisión competente/derechos/privacidad pendientes.


## Saludos y despedidas — 60 ejemplos / 30 idiomas

`own-original-greeting-farewell-60-v0.1.0.jsonl` incorpora 30 fórmulas de saludo/apertura fática y 30 despedidas con referencia a contacto posterior, dos registros por idioma base. Cada fila incluye fórmula/contexto y spans UTF-16. Verificador: `npm run verify:greeting-farewell`; ficha: `docs/OWN_ORIGINAL_GREETING_FAREWELL_60.md`. Borradores IA candidate, revisión nativa/derechos/privacidad pendientes, no gold ni integración. No sumar a DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## CI del lote de saludos y despedidas — 2026-12-02

Workflow [#46818641557](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46818641557): type-check/build Área 1 PASS y suite **1232/1232 PASS**, incluidas las cuatro pruebas nuevas (864–867); integración cruzada **23/23 PASS** y Área 3 **1558/1558 PASS**. El workflow global falló por once pruebas de Área 2 (1008/1019), ajenas a este lote. Los borradores permanecen candidate, con revisión competente/derechos/privacidad pendientes.


## Modificadores de manera y frecuencia de eventos — 60 ejemplos / 30 idiomas

`own-original-manner-frequency-60-v0.1.0.jsonl` añade 30 modificadores adverbiales de manera y 30 expresiones de frecuencia de eventos, dos filas por idioma base. Cada fila anota la oración, el predicado y el span del fenómeno con offsets UTF-16. Verificador: `npm run verify:manner-frequency`; ficha: `docs/OWN_ORIGINAL_MANNER_FREQUENCY_60.md`. Borradores IA candidate, revisión nativa/derechos/privacidad pendientes; no corpus empírico, no gold ni integración. No sumar a DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## CI del lote de manera/frecuencia — 2026-12-02

Workflow [#46819351555](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46819351555): type-check/build y suite de Área 1 PASS; auditoría de QA 30 idiomas/97 variantes PASS; integración cruzada 23/23 PASS. El workflow global falló en las suites de Áreas 2 y 3, fuera del lote. Los registros siguen candidate, con revisión lingüística, derechos y privacidad pendientes.


## Lecturas distributivas y colectivas — 60 ejemplos / 30 idiomas

`own-original-distributive-collective-60-v0.1.0.jsonl` añade 30 lecturas distributivas (participación miembro por miembro) y 30 colectivas (evento realizado por el grupo como unidad), dos filas por idioma base. Se anotan grupo participante, predicado y marcador con offsets UTF-16. Verificador: `npm run verify:distributive-collective`; ficha: `docs/OWN_ORIGINAL_DISTRIBUTIVE_COLLECTIVE_60.md`. Borradores IA candidate, revisión competente/derechos/privacidad pendientes; no corpus empírico, no gold ni integración. No sumar a DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## CI del lote distributivo/colectivo — 2026-12-02

Workflow [#46820129234](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46820129234) SUCCESS: Carpeta 1 1240/1240 pruebas; Carpeta 2 1019/1019; Carpeta 3 1569/1569; integración cruzada 23/23. El lote aportó cuatro pruebas propias. La aprobación lingüística, derechos y privacidad siguen pendientes; son borradores candidate.


## Duración de eventos y plazos límite — 60 ejemplos / 30 idiomas

`own-original-duration-deadline-60-v0.1.0.jsonl` añade 30 duraciones de actividad (intervalo durante el que ocurre el evento) y 30 plazos máximos de cumplimiento, dos filas por idioma base. Cada fila anota la oración, el predicado y la expresión temporal con offsets UTF-16. Verificador: `npm run verify:duration-deadline`; ficha `docs/OWN_ORIGINAL_DURATION_DEADLINE_60.md`. Borradores IA candidate, revisión competente/derechos/privacidad pendientes; no corpus empírico, no gold ni integración. No sumar a DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## CI del lote duración/deadline — 2026-12-02

Workflow [#46820813689](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46820813689) SUCCESS: Área 1 1244/1244; Área 2 1019/1019; Área 3 1570/1570; integración 23/23. Los cuatro tests del lote pasaron. El material sigue candidate, con revisión lingüística competente, derechos y privacidad pendientes.


## Borrador original de cohesión referencial — 2026-12-02

Se añadió `own-original-anaphora-cataphora-60-v0.1.0.jsonl`: 60 ejemplos, una referencia anafórica y una catafórica por cada idioma base (30/30). Incluye spans UTF-16 para la expresión referencial y el referente, y distingue si el referente aparece antes o después. Ver `docs/OWN_ORIGINAL_ANAPHORA_CATAPHORA_60.md`; validar con `npm --prefix 1 run verify:anaphora-cataphora`. Borradores asistidos por IA, sin revisión lingüística competente, derechos o privacidad aprobados; fuera de los manifiestos activos y sin integración al runtime.


## Figuras retóricas originales — personificación e hipérbole (2026-12-02)

Se añadió `own-original-personification-hyperbole-60-v0.1.0.jsonl`: 60 ejemplos en los 30 idiomas base, uno de personificación y otro de hipérbole por idioma. Los spans permiten comprobar el sujeto no humano y la acción humana atribuida, o la expresión de magnitud exagerada y su predicado. Ficha `docs/OWN_ORIGINAL_PERSONIFICATION_HYPERBOLE_60.md`; verificar con `npm --prefix 1 run verify:personification-hyperbole`. Son borradores candidatos asistidos por IA, pendientes de revisión lingüística competente, derechos y privacidad; permanecen fuera de los manifiestos activos.


## Caracterización narrativa original — directa e indirecta (2026-12-02)

Se añadió `own-original-characterization-direct-indirect-60-v0.1.0.jsonl`: 60 oraciones candidatas para los 30 idiomas base, una atribución explícita de rasgo y una muestra conductual de inferencia narrativa por idioma. Ficha `docs/OWN_ORIGINAL_CHARACTERIZATION_DIRECT_INDIRECT_60.md`; verificación con `npm --prefix 1 run verify:characterization-direct-indirect`. Borradores originales asistidos por IA, pendientes de revisión lingüística competente, derechos y privacidad; permanecen fuera de los manifiestos activos.


## Objetivos narrativos y decisiones que los desafían — 2026-12-02

Se añadió `own-original-character-goal-decision-60-v0.1.0.jsonl`: 60 registros en 30 idiomas base, uno de objetivo explícito y otro de decisión posterior por idioma. Los pares comparten personaje, objetivo y línea temporal; la decisión utiliza para una reparación urgente el recurso reservado al objetivo, pero la anotación conserva lecturas alternativas y no confirma incoherencia. Ficha `docs/OWN_ORIGINAL_CHARACTER_GOAL_DECISION_60.md`; comando `npm --prefix 1 run verify:character-goal-decision`. Borradores IA, pendientes de revisión competente, derechos y privacidad; fuera de manifiestos activos.


## Objetivos de personaje y decisiones en tensión (2026-12-02)

Se incorporó `own-original-character-goal-decision-60-v0.1.0.jsonl`: 60 registros en 30 idiomas base, un objetivo explícito y una decisión posterior por idioma. Los pares comparten personaje, objetivo y línea temporal; la decisión usa para una reparación urgente un recurso reservado para el objetivo, sin declarar contradicción confirmada. Ficha `docs/OWN_ORIGINAL_CHARACTER_GOAL_DECISION_60.md`; comando `npm --prefix 1 run verify:character-goal-decision`. Borradores IA, fuera de manifiestos activos y pendientes de revisión competente, derechos y privacidad.


## Evolución de confianza entre personajes (2026-12-02)

Se incorporó `own-original-character-relationship-trust-evolution-60-v0.1.0.jsonl`: 60 eventos en 30 idiomas base, un vínculo profesional establecido y un debilitamiento posterior de confianza por idioma. La perspectiva está limitada a Niko; no se afirma reciprocidad. Ficha `docs/OWN_ORIGINAL_CHARACTER_RELATIONSHIP_TRUST_EVOLUTION_60.md`; comando `npm --prefix 1 run verify:character-relationship-trust`. Borradores IA, fuera de manifiestos activos y pendientes de revisión competente, derechos y privacidad.


## Cambio temporal de roles narrativos (2026-12-02)

Se añadió `own-original-character-role-change-60-v0.1.0.jsonl`: 60 registros para los 30 idiomas base, un rol inicial y una sustitución explícita por idioma. Cada pareja conserva `entityId` y `timelineId`, pero cambia `roleId` y enlaza el rol previo. Ficha `docs/OWN_ORIGINAL_CHARACTER_ROLE_CHANGE_60.md`; comando `npm --prefix 1 run verify:character-role-change`. Borradores candidatos IA, pendientes de revisión competente, derechos y privacidad, fuera de los manifiestos activos.


## Símiles y metáforas (2026-12-02)

Se añadió `own-original-simile-metaphor-60-v0.1.0.jsonl`: 60 ejemplos en 30 idiomas base (30 símiles y 30 metáforas). Cada registro incluye oración, segmentos figurativos y spans UTF-16; el símil además conserva el marcador comparativo. Ficha `docs/OWN_ORIGINAL_SIMILE_METAPHOR_60.md`; comando `npm --prefix 1 run verify:simile-metaphor`. Borradores IA candidatos, pendientes de revisión competente, derechos y privacidad, fuera de manifiestos activos.


## Imágenes sensoriales táctiles y olfativas (2026-12-02)

Se incorporó `own-original-sensory-imagery-tactile-olfactory-60-v0.1.0.jsonl`: 60 muestras en 30 idiomas base (30 táctiles y 30 olfativas). Cada registro anota experiencia, pista sensorial y estímulo con spans UTF-16; la modalidad táctil incluye localización corporal. Ficha `docs/OWN_ORIGINAL_SENSORY_IMAGERY_TACTILE_OLFACTORY_60.md`; comando `npm --prefix 1 run verify:sensory-imagery`. Borradores IA candidatos, pendientes de revisión competente, derechos y privacidad, fuera de manifiestos activos.


## Imágenes sensoriales visuales y auditivas (2026-12-02)

Se añadió `own-original-sensory-imagery-visual-auditory-60-v0.1.0.jsonl`: 60 muestras en 30 idiomas base (30 visuales y 30 auditivas). Cada registro incluye la persona perceptora, expresión, pista léxica y estímulo, con spans UTF-16. Ficha `docs/OWN_ORIGINAL_SENSORY_IMAGERY_VISUAL_AUDITORY_60.md`; comando `npm --prefix 1 run verify:sensory-visual-auditory`. Borradores IA candidatos, pendientes de revisión competente, derechos y privacidad, fuera de manifiestos activos.


## Imágenes gustativas amargas y dulces (2026-12-02)

Se incorporó `own-original-sensory-imagery-gustatory-bitter-sweet-60-v0.1.0.jsonl`: 60 ejemplos en 30 idiomas base (30 amargos y 30 dulces). Cada registro distingue persona perceptora, expresión, pista de sabor, estímulo y localización corporal con spans UTF-16. Ficha `docs/OWN_ORIGINAL_SENSORY_IMAGERY_GUSTATORY_BITTER_SWEET_60.md`; comando `npm --prefix 1 run verify:sensory-gustatory`. Borradores IA candidatos, pendientes de revisión competente, derechos y privacidad, fuera de manifiestos activos.


## Imágenes térmicas y cinestésicas (2026-12-02)

Se incorporó `own-original-sensory-imagery-thermal-kinesthetic-60-v0.1.0.jsonl`: 60 muestras en 30 idiomas base (30 térmicas y 30 cinestésicas). Cada registro incluye persona perceptora, expresión, pista, estímulo y zona corporal con spans UTF-16. Ficha `docs/OWN_ORIGINAL_SENSORY_IMAGERY_THERMAL_KINESTHETIC_60.md`; comando `npm --prefix 1 run verify:sensory-thermal-kinesthetic`. Borradores IA candidatos, pendientes de revisión competente, derechos y privacidad, fuera de manifiestos activos.


## Onomatopeya y paralelismo sintáctico (2026-12-02)

Se añadió `own-original-onomatopoeia-syntactic-parallelism-60-v0.1.0.jsonl`: 60 ejemplos en 30 idiomas base (30 onomatopeyas y 30 estructuras paralelas). Se anotan fuente/evento/forma sonora y, en paralelismo, tres cláusulas y tres elementos repetidos con spans UTF-16. Ficha `docs/OWN_ORIGINAL_ONOMATOPOEIA_SYNTACTIC_PARALLELISM_60.md`; comando `npm --prefix 1 run verify:onomatopoeia-parallelism`. Borradores IA candidatos, pendientes de revisión competente, derechos y privacidad, fuera de manifiestos activos.


## Actos pragmáticos: aceptación y rechazo condicionado (2026-12-02)

Se incorporó `own-original-pragmatics-acceptance-refusal-60-v0.1.0.jsonl`: 60 respuestas en 30 idiomas base (30 aceptaciones con compromiso y 30 rechazos condicionados con alternativa), organizadas en 30 pares de petición común. Incluye spans UTF-16 para marcador, tarea y compromiso/condición/alternativa. Ficha `docs/OWN_ORIGINAL_PRAGMATICS_ACCEPTANCE_REFUSAL_60.md`; comando `npm --prefix 1 run verify:pragmatics-acceptance-refusal`. Borradores IA candidatos, pendientes de revisión competente, derechos y privacidad, fuera de manifiestos activos.


## Actos pragmáticos: advertencia y tranquilización (2026-12-02)

Se incorporó `own-original-pragmatics-warning-reassurance-60-v0.1.0.jsonl`: 60 intervenciones en 30 idiomas base (30 advertencias y 30 tranquilizaciones con evidencia narrativa), organizadas en 30 pares de situación. Incluye spans UTF-16 para marcador, objeto/causa/consecuencia o afirmación/evidencia de seguridad. Ficha `docs/OWN_ORIGINAL_PRAGMATICS_WARNING_REASSURANCE_60.md`; comando `npm --prefix 1 run verify:pragmatics-warning-reassurance`. Borradores IA candidatos, pendientes de revisión competente, derechos y privacidad, fuera de manifiestos activos.


## DATA-75 — Marcadores de confirmación / 60 ejemplos en 30 idiomas

Se incorporó `own-original-confirmation-tags-60-v0.1.0.jsonl`: una pregunta confirmatoria con aserción afirmativa y otra negativa por idioma base. Incluye polaridad, expresión final y offsets UTF-16. Ficha `docs/OWN_ORIGINAL_CONFIRMATION_TAGS_60.md`; verificar con `npm --prefix 1 run verify:confirmation-tags`. Borradores originales asistidos por IA; revisión competente, derechos y privacidad pendientes; no corpus empírico, no gold ni integración. No sumar a DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## CI confirmada — DATA-75 (2026-12-02)

Workflow https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46841259277: typecheck/build y suite de Carpeta 1 PASS (1.428/1.428, cero fallos). El verificador DATA-75 aprobó las 60 filas, 30 idiomas, 30 afirmativas y 30 negativas. El workflow global falló en el build de Carpeta 3 por errores TypeScript en módulos narrativos; no son fallos de esta carpeta. DATA-75 sigue siendo borrador IA, no corpus humano ni gold, y espera revisión competente, derechos y privacidad.


## DATA-76 — Preguntas retóricas / 60 ejemplos en 30 idiomas

Se añadió own-original-rhetorical-questions-60-v0.1.0.jsonl: una pregunta retórica de evaluación negativa y otra de afirmación evidente por idioma base. Se distinguen de preguntas informativas y confirmatorias. Ficha docs/OWN_ORIGINAL_RHETORICAL_QUESTIONS_60.md; verificar con npm --prefix 1 run verify:rhetorical-questions. Son borradores originales asistidos por IA; revisión competente, derechos y privacidad pendientes; no corpus humano, no gold, no integración. No sumar a DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## CI confirmada — DATA-76 (2026-12-02)

Workflow https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46842562247: typecheck/build y suite de Carpeta 1 PASS (1.436/1.436, cero fallos). El verificador DATA-76 aprobó 60 filas y cobertura 30/30 idiomas, con dos estrategias retóricas. El workflow global falló en el build de Carpeta 3 por errores TypeScript; no son fallos de este lote. Ejemplos IA candidatos, no corpus humano ni gold; revisión competente, derechos y privacidad pendientes.


## DATA-77 — Felicitación y condolencia / 60 ejemplos en 30 idiomas

Se incorporó `own-original-congratulation-condolence-60-v0.1.0.jsonl`: una felicitación por logro y una condolencia por duelo con ofrecimiento de compañía por cada uno de los 30 idiomas base. Ficha `docs/OWN_ORIGINAL_CONGRATULATION_CONDOLENCE_60.md`; comando `npm --prefix 1 run verify:congratulation-condolence`. Incluye spans UTF-16 para marcador, contexto y reconocimiento/oferta. Borradores IA, revisión competente/cultural, derechos y privacidad pendientes; no corpus humano, no gold, fuera de manifiestos activos.


## DATA-77 — CI tras corregir el test (2026-12-02)

Workflow https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46843890130, commit `a85472327f8223d2a23787d0269b311b9b793b94`: Carpeta 1 typecheck/build y suite **PASS**; Carpeta 2 typecheck/build, suite y auditoría QA 30/97 **PASS**. El workflow global falló por errores TypeScript del build de Carpeta 3; sus pruebas e integración se omitieron. Los dos defectos de test detectados en el primer intento de DATA-77 están corregidos. Las muestras siguen candidate, no corpus humano/gold, y pendientes de revisión lingüística/cultural, derechos y privacidad.


## DATA-78 — Invitaciones y ofrecimientos prácticos / 60 ejemplos en 30 idiomas

Se incorporó `own-original-invitation-practical-offer-60-v0.1.0.jsonl`: una invitación a una actividad conjunta y un ofrecimiento de ayuda práctica voluntaria por idioma base. Ficha `docs/OWN_ORIGINAL_INVITATION_PRACTICAL_OFFER_60.md`; verificador `npm --prefix 1 run verify:invitation-practical-offer`; nueve pruebas en `tests/own-invitation-practical-offer-60.test.mjs`. Incluye spans UTF-16 para fórmula, actividad/tarea y contexto. Borradores originales IA; revisión nativa/regional de cortesía y registro, derechos y privacidad pendientes; no corpus humano/gold ni integración.


## DATA-78 — CI confirmada (2026-12-02)

Workflow https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46845704754: Carpeta 1 build/typecheck y suite 1.453/1.453 PASS; nueve tests del lote incluidos. Carpeta 2 build PASS, suite 1.027 PASS / 3 FAIL en fixtures/recuentos DATA-70; verificación de muestras base, ingesta y QA 30/97 PASS. Build F3 FAILURE por errores TypeScript narrativos; suite e integración global omitidas. Las muestras DATA-78 permanecen candidate, no corpus humano/gold, sin integración y pendientes de revisión lingüística/cultural, derechos y privacidad.


## DATA-79 — Reparación conversacional (2026-12-02)

`own-original-clarification-repair-60-v0.1.0.jsonl` incorpora 60 ejemplos originales en los 30 idiomas base: una aclaración correctiva y una aceptación/reformulación por idioma. Se mantiene fuera de manifiestos y paquetes activos, con revisión nativa/regional, derechos y privacidad pendientes. Ver `docs/OWN_ORIGINAL_CLARIFICATION_REPAIR_60.md`; ejecutar `npm run verify:clarification-repair`.


## DATA-80 — Litotes y circunloquio eufemístico (2026-12-02)

`own-original-litotes-euphemism-60-v0.1.0.jsonl` añade 60 borradores originales en los 30 idiomas base: 30 litotes y 30 circunloquios eufemísticos sobre la muerte. Incluye spans UTF-16 de oración completa y metadatos de revisión cultural; permanece fuera de manifiestos y paquetes activos. Ver `docs/OWN_ORIGINAL_LITOTES_EUPHEMISM_60.md`; comando `npm run verify:litotes-euphemism`.


## DATA-81 — Contraste de registro formal/informal (2026-12-02)

`own-original-register-contrast-60-v0.1.0.jsonl` añade 60 borradores originales en los 30 idiomas base: una petición formal/deferente y otra informal/familiar para la misma situación por idioma. Incluye spans UTF-16 y revisión sociolingüística pendiente; no presupone una oposición binaria universal ni se integra en paquetes activos. Ver `docs/OWN_ORIGINAL_REGISTER_CONTRAST_60.md`; comando `npm run verify:register-contrast`.


## DATA-82 — Acuerdo matizado y desacuerdo respetuoso (2026-12-02)

Se añadió `own-original-qualified-agreement-disagreement-60-v0.1.0.jsonl`: 60 borradores en los 30 idiomas base, con un acuerdo matizado y un desacuerdo respetuoso por idioma, dentro de un escenario editorial común. Incluye spans UTF-16 para la pista de postura y metadatos de procedencia/revisión. Ver `docs/OWN_ORIGINAL_QUALIFIED_AGREEMENT_DISAGREEMENT_60.md`; ejecutar `npm --prefix 1 run verify:qualified-agreement-disagreement`. Borradores IA candidatos, no corpus humano/empírico ni gold; revisión nativa, regional, cultural, derechos y privacidad pendientes; fuera de paquetes activos.


## DATA-83 — Disculpa responsable y reparación concreta (2026-12-02)

Se añadió `own-original-apology-accountable-repair-60-v0.1.0.jsonl`: 60 borradores en los 30 idiomas base, con una disculpa por incumplir un plazo acordado y un compromiso concreto de reparación por idioma. Incluye spans UTF-16, escenario común y metadatos de procedencia/revisión. Ver `docs/OWN_ORIGINAL_APOLOGY_ACCOUNTABLE_REPAIR_60.md`; ejecutar `npm --prefix 1 run verify:apology-accountable-repair`. Borradores IA candidatos, no corpus humano/empírico ni gold; revisión nativa, regional, cultural, derechos y privacidad pendientes; fuera de paquetes activos.


## DATA-84 — Solicitud de permiso y consentimiento condicionado (2026-12-02)

Se añadió `own-original-permission-consent-conditions-60-v0.1.0.jsonl`: 60 borradores en los 30 idiomas base, con una solicitud para citar una frase de un borrador y una concesión condicionada por idioma. Incluye spans UTF-16 y metadatos de procedencia/revisión. Ver `docs/OWN_ORIGINAL_PERMISSION_CONSENT_CONDITIONS_60.md`; ejecutar `npm --prefix 1 run verify:permission-consent-conditions`. Borradores IA candidatos, no corpus humano/empírico ni gold; revisión nativa, regional, cultural, derechos y privacidad pendientes; fuera de paquetes activos.


## DATA-85 — Incertidumbre calibrada y compromiso de verificación (2026-12-02)

Se añadió `own-original-uncertainty-verification-60-v0.1.0.jsonl`: 60 borradores originales en 30 idiomas, con una expresión de posibilidad aún no verificada y un compromiso de contrastar aviso reciente y calendario antes de confirmar, por idioma. Incluye spans UTF-16 y metadatos de procedencia/revisión. Ver `docs/OWN_ORIGINAL_UNCERTAINTY_VERIFICATION_60.md`; ejecutar `npm --prefix 1 run verify:uncertainty-verification`. Borradores IA candidatos, no corpus humano/empírico ni gold; revisión nativa/regional, derechos y privacidad pendientes; fuera de paquetes activos.


## DATA-86 — Delimitación de alcance y entrega acotada (2026-12-02)

`own-original-scope-boundary-delivery-60-v0.1.0.jsonl` añade 60 borradores originales IA en 30 idiomas: una delimitación explícita del alcance de revisión y un compromiso de entrega priorizada por idioma. Incluye spans UTF-16 y escenario emparejado. Ver `docs/OWN_ORIGINAL_SCOPE_BOUNDARY_DELIVERY_60.md`; ejecutar `npm --prefix 1 run verify:scope-boundary-delivery`. No es corpus humano/empírico ni gold; revisión nativa/regional, derechos y privacidad pendientes; fuera de paquetes activos.


## DATA-87 — Elipsis verbal y sustitución mediante proforma (2026-12-02)

`own-original-ellipsis-proform-substitution-60-v0.1.0.jsonl` añade 60 borradores originales IA en 30 idiomas: 30 ejemplos candidatos de elipsis o predicado compartido en coordinación y 30 de sustitución nominal mediante proforma/estrategia equivalente. Incluye spans UTF-16 y dos estructuras por escenario. Ver `docs/OWN_ORIGINAL_ELLIPSIS_PROFORM_SUBSTITUTION_60.md`; ejecutar `npm --prefix 1 run verify:ellipsis-proform-substitution`. No es corpus humano/empírico ni gold; revisión competente y regional, derechos y privacidad pendientes; fuera de paquetes activos.


## DATA-88 — Evidencialidad y atribución de la fuente (2026-12-02)

`own-original-evidential-source-attribution-60-v0.1.0.jsonl` añade 60 borradores originales IA en 30 idiomas: 30 enunciados de observación directa y 30 reportes atribuidos a una fuente, con falta de verificación personal explícita. Cada idioma contiene la pareja en un escenario compartido. Ver `docs/OWN_ORIGINAL_EVIDENTIAL_SOURCE_ATTRIBUTION_60.md`; ejecutar `npm --prefix 1 run verify:evidential-source-attribution`. No es corpus humano/empírico ni gold; revisión nativa/regional, derechos y privacidad pendientes; fuera de paquetes activos.


## DATA-89 — Relaciones concesivas y consecutivas (2026-12-02)

`own-original-concession-result-relations-60-v0.1.0.jsonl` añade 60 borradores originales IA en 30 idiomas: 30 relaciones concesivas y 30 consecutivas/resultativas, dos por idioma en escenario editorial compartido. Ver `docs/OWN_ORIGINAL_CONCESSION_RESULT_RELATIONS_60.md`; ejecutar `npm --prefix 1 run verify:concession-result-relations`. Son hipótesis funcionales candidatas, no corpus humano/empírico ni gold; revisión nativa/regional, derechos y privacidad pendientes; fuera de paquetes activos.


## DATA-90 — Relaciones temporales de anterioridad y posterioridad (2026-12-02)

`own-original-temporal-anteriority-posteriority-60-v0.1.0.jsonl` añade 60 borradores originales IA en 30 idiomas: 30 casos de anterioridad y 30 de posterioridad, dos por idioma en escenario compartido. Ver `docs/OWN_ORIGINAL_TEMPORAL_ANTERIORITY_POSTERIORITY_60.md`; ejecutar `npm --prefix 1 run verify:temporal-anteriority-posteriority`. No es corpus humano/empírico ni gold; revisión nativa/regional, derechos y privacidad pendientes; fuera de paquetes activos.


## DATA-91 — Condicionales abiertas y construcciones exceptivas (2026-12-02)

`own-original-conditional-unless-60-v0.1.0.jsonl` añade 60 borradores originales IA en 30 idiomas: 30 condiciones abiertas con consecuencia y 30 estrategias condicionales negativas/exceptivas. Ver `docs/OWN_ORIGINAL_CONDITIONAL_UNLESS_60.md`; ejecutar `npm --prefix 1 run verify:conditional-unless`. No es corpus humano/empírico ni gold; revisión nativa/regional, derechos y privacidad pendientes; fuera de paquetes activos.


## DATA-92 — Deixis demostrativa proximal y distal (2026-12-02)

`own-original-demonstrative-proximal-distal-60-v0.1.0.jsonl` añade 60 borradores originales IA en 30 idiomas: 30 referencias proximales y 30 distales. Ver `docs/OWN_ORIGINAL_DEMONSTRATIVE_PROXIMAL_DISTAL_60.md`; ejecutar `npm --prefix 1 run verify:demonstrative-proximal-distal`. No es corpus humano/empírico ni gold; revisión nativa/regional, derechos y privacidad pendientes; fuera de paquetes activos.


## DATA-93 — Número gramatical singular y plural (2026-12-02)

`own-original-number-singular-plural-60-v0.1.0.jsonl` añade 60 borradores originales IA en 30 idiomas: 30 referencias singulares y 30 plurales. Ver `docs/OWN_ORIGINAL_NUMBER_SINGULAR_PLURAL_60.md`; ejecutar `npm --prefix 1 run verify:number-singular-plural`. No es corpus humano/empírico ni gold; revisión nativa/regional, derechos y privacidad pendientes; fuera de paquetes activos.


## DATA-94 — Cuatro formas de texto en 30 idiomas

`own-original-four-text-forms-120-v0.1.0.jsonl` contiene 120 textos originales breves (4 × 30): observación descriptiva, instrucción procedimental, micro-narrativa y discurso directo. Borradores IA con spans UTF-16, revisión pendiente, no corpus empírico ni gold, sin integración. Ver `docs/OWN_ORIGINAL_FOUR_TEXT_FORMS_120.md`; ejecutar `npm run verify:four-text-forms`.


## DATA-95 — Polaridad afirmativa y negativa (2026-12-02)

`own-original-polarity-affirmative-negative-60-v0.1.0.jsonl` añade 60 borradores originales IA: un par afirmativo/negativo por idioma base. Ver `docs/OWN_ORIGINAL_POLARITY_AFFIRMATIVE_NEGATIVE_60.md`; ejecutar `npm --prefix 1 run verify:polarity`. La negación se expresa según cada lengua y requiere revisión humana. No corpus empírico ni gold, no integración.


## DATA-96 — Grado comparativo y superlativo (2026-12-02)

`own-original-degree-comparative-superlative-60-v0.1.0.jsonl` añade 60 borradores originales IA: un comparativo y un superlativo por idioma base. Ver `docs/OWN_ORIGINAL_DEGREE_COMPARATIVE_SUPERLATIVE_60.md`; ejecutar `npm --prefix 1 run verify:degree`. No corpus empírico ni gold, revisión humana pendiente, sin integración.


## DATA-97 — Localización espacial interior/exterior (2026-12-02)

`own-original-spatial-containment-in-out-60-v0.1.0.jsonl` añade 60 borradores originales IA: una localización interior y otra exterior por idioma base. Ver `docs/OWN_ORIGINAL_SPATIAL_CONTAINMENT_IN_OUT_60.md`; ejecutar `npm --prefix 1 run verify:spatial-containment`. No corpus empírico ni gold, revisión humana pendiente, sin integración.


## DATA-98 — Localización espacial arriba/abajo (2026-12-02)

`own-original-spatial-above-below-60-v0.1.0.jsonl` añade 60 borradores originales IA: una localización superior y otra inferior por idioma base. Ver `docs/OWN_ORIGINAL_SPATIAL_ABOVE_BELOW_60.md`; ejecutar `npm --prefix 1 run verify:spatial-above-below`. No corpus empírico ni gold, revisión humana pendiente, sin integración.


## DATA-99 — Localización espacial delante/detrás (2026-12-02)

`own-original-spatial-front-behind-60-v0.1.0.jsonl` añade 60 borradores originales IA: una localización anterior y otra posterior por idioma base. Ver `docs/OWN_ORIGINAL_SPATIAL_FRONT_BEHIND_60.md`; ejecutar `npm --prefix 1 run verify:spatial-front-behind`. No corpus empírico ni gold, revisión humana pendiente, sin integración.


## DATA-100 — Movimiento hacia/desde un punto (2026-12-02)

`own-original-motion-toward-away-60-v0.1.0.jsonl` añade 60 borradores originales IA: una trayectoria hacia la estación y otra que se aleja de ella por idioma base. Ver `docs/OWN_ORIGINAL_MOTION_TOWARD_AWAY_60.md`; ejecutar `npm --prefix 1 run verify:motion-toward-away`. No corpus empírico ni gold, revisión humana pendiente, sin integración.


## DATA-101 — Directiva afirmativa y prohibición (2026-12-02)

`own-original-imperative-prohibitive-60-v0.1.0.jsonl` añade 60 borradores originales IA: una petición afirmativa y una prohibición cortés por idioma base. Ver `docs/OWN_ORIGINAL_IMPERATIVE_PROHIBITIVE_60.md`; ejecutar `npm --prefix 1 run verify:imperative-prohibitive`. No corpus empírico ni gold, revisión humana pendiente, sin integración.


## DATA-102 — Modalidad: capacidad y obligación (2026-12-02)

`own-original-modality-ability-obligation-60-v0.1.0.jsonl` añade 60 borradores originales IA: una expresión de capacidad y otra de obligación por idioma base. Ver `docs/OWN_ORIGINAL_MODALITY_ABILITY_OBLIGATION_60.md`; ejecutar `npm --prefix 1 run verify:modality-ability-obligation`. No corpus empírico ni gold, revisión humana pendiente, sin integración.


## DATA-103 — Voz activa y pasiva/foco en paciente (2026-12-02)

`own-original-voice-active-passive-60-v0.1.0.jsonl` añade 60 borradores originales IA: una oración activa y otra pasiva o equivalente centrada en paciente por idioma base. Ver `docs/OWN_ORIGINAL_VOICE_ACTIVE_PASSIVE_60.md`; ejecutar `npm --prefix 1 run verify:voice-active-passive`. No corpus empírico ni gold, revisión humana pendiente, sin integración.


## DATA-104 — Relaciones causales y de propósito (2026-12-02)

`own-original-cause-purpose-60-v0.1.0.jsonl` añade 60 borradores originales IA: una explicación causal y una cláusula de propósito por cada idioma base. Documentación: `docs/OWN_ORIGINAL_CAUSE_PURPOSE_60.md`; verificación: `npm --prefix 1 run verify:cause-purpose`. No corpus empírico ni gold; revisión humana pendiente y sin integración.


## DATA-105 — Preguntas de lugar y tiempo (2026-12-02)

`own-original-interrogative-place-time-60-v0.1.0.jsonl` añade 60 borradores originales IA: una pregunta de lugar y otra de tiempo por cada idioma base. Documentación: `docs/OWN_ORIGINAL_INTERROGATIVE_PLACE_TIME_60.md`; verificación: `npm --prefix 1 run verify:interrogative-place-time`. No corpus empírico ni gold; revisión humana pendiente y sin integración.


## DATA-106 — Lecturas distributivas y colectivas (2026-12-02)

`own-original-distributive-collective-60-v0.1.0.jsonl` incorpora 60 borradores originales IA: una lectura distributiva y otra colectiva por idioma base. Ficha: `docs/OWN_ORIGINAL_DISTRIBUTIVE_COLLECTIVE_60.md`; ejecutar `npm --prefix 1 run verify:distributive-collective`. La CI #46820129234 confirmó build y 1240/1240 pruebas PASS. La revisión lingüística humana sigue pendiente; no corpus empírico ni gold, sin integración.


## DATA-107 — Aspecto progresivo y habitual (2026-12-02)

`own-original-aspect-progressive-habitual-60-v0.1.0.jsonl` incorpora 60 borradores originales IA: una lectura en curso y una habitual por idioma base. Ficha `docs/OWN_ORIGINAL_ASPECT_PROGRESSIVE_HABITUAL_60.md`; verificación `npm --prefix 1 run verify:aspect-progressive-habitual`. No corpus empírico ni gold; revisión humana pendiente, sin integración.


## DATA-108 — Cantidad numérica exacta y aproximada (2026-12-02)

`own-original-exact-approximate-quantity-60-v0.1.0.jsonl` añade 60 borradores originales IA: una cantidad exacta y una aproximada por idioma base. Ficha `docs/OWN_ORIGINAL_EXACT_APPROXIMATE_QUANTITY_60.md`; verificación `npm --prefix 1 run verify:exact-approximate-quantity`. Revisión humana pendiente; no corpus empírico ni gold, sin integración.


## DATA-109 — transferencia y recepción (2026-12-02)

`own-original-transfer-receipt-60-v0.1.0.jsonl` contiene 60 registros candidate: una perspectiva de entrega y otra de recepción por cada uno de los 30 idiomas base. Los roles se marcan en spans superficiales UTF-16. Son borradores propios asistidos por IA, sin corpus externo, no empíricos, no gold y no integrados. Revisión nativa, regional, cultural, derechos y privacidad pendientes. Ver `docs/OWN_ORIGINAL_TRANSFER_RECEIPT_60.md`.


## DATA-110 — gestión de turnos conversacionales (2026-12-02)

`own-original-turn-management-60-v0.1.0.jsonl` contiene dos actos candidatos en cada uno de los 30 idiomas base: una respuesta de escucha activa sin reclamar explícitamente el turno y una fórmula para pedir espacio y completar la intervención actual. Los spans se calculan en UTF-16. Borradores propios asistidos por IA, no corpus empírico ni gold, fuera de paquetes funcionales; revisión nativa, pragmática regional, cultura, derechos y privacidad pendientes. Ver `docs/OWN_ORIGINAL_TURN_MANAGEMENT_60.md`.


## DATA-111 — eventos meteorológicos (2026-12-02)

`own-original-meteorological-events-60-v0.1.0.jsonl` contiene 60 borradores candidate: lluvia y viento fuerte, uno de cada clase por idioma base. Los spans marcan fenómeno, predicado, tiempo y lugar en UTF-16. Borradores propios asistidos por IA, sin corpus externo, no empíricos, no gold y no integrados. Revisión nativa, regional, cultural, derechos y privacidad pendientes. Ver `docs/OWN_ORIGINAL_METEOROLOGICAL_EVENTS_60.md`.


## DATA-112 — transiciones de fase (2026-12-02)

`own-original-phase-transitions-60-v0.1.0.jsonl` incorpora 60 borradores candidate: congelación del agua y fusión del hielo, uno de cada clase en cada idioma base. Los spans marcan material/estado inicial, transición, resultado, tiempo y ubicación en UTF-16. Autoría asistida por IA, sin textos ni datasets externos; no son corpus empírico, gold ni registros integrados. Revisión nativa, regional, cultural, derechos y privacidad pendientes. Ver `docs/OWN_ORIGINAL_PHASE_TRANSITIONS_60.md`.


## DATA-113 — evaporación y condensación (2026-12-02)

`own-original-evaporation-condensation-60-v0.1.0.jsonl` contiene 60 borradores candidate, uno de evaporación y otro de condensación por idioma base. Complementa DATA-112 (congelación y fusión); no duplica esas transiciones. Los spans UTF-16 marcan el material de origen, la transición, el resultado, el tiempo y el lugar. Autoría original asistida por IA; no corpus empírico, no gold ni integrado. Revisión nativa/regional, cultural, de derechos y privacidad pendiente. Ver `docs/OWN_ORIGINAL_EVAPORATION_CONDENSATION_60.md`.
