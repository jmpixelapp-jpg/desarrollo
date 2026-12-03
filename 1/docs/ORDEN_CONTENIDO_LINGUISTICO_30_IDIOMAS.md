> **ORDEN OPERATIVA ACTIVA — actualizada 2026-12-01 por solicitud del propietario.** La prioridad inmediata es crear y ampliar contenido/datos originales directamente en los 30 idiomas base dentro de `data/own-language-packs/drafts/`. Esta orden prevalece sobre las referencias históricas que la marcaban como diferida. Los borradores IA cuentan como contenido producido, pero no como corpus humano, gold ni recursos aprobados. Mantener revisión lingüística, derechos, privacidad y aceptación de runtime como contadores separados. Seguir también el mandato vigente de [INSTRUCCIONES_IA.md](../INSTRUCCIONES_IA.md).

---

# ORDEN ACTIVA CONTENIDO-30 — datos originales en los 30 idiomas

**ID:** AUT-DATA-30 / CONTENIDO-30-97  
**Área:** 1 — Ingesta  
**Rama:** main  
**Cobertura:** 30 idiomas base · 97 variantes BCP 47 · 14 familias por variante  
**Prioridad:** P0 — producir contenido lingüístico propio, no sustituirlo por tareas instrumentales.

## 1. Mandato para cada continuación

Cuando el propietario diga «continúa», «sigue» o equivalente, la tarea principal es **crear y ampliar contenido/datos lingüísticos concretos para los idiomas** y guardarlos en archivos de datos dentro de 1/data/own-language-packs/drafts/.

Una tanda de avance lingüístico debe añadir datos sustantivos: textos, filas JSONL, vocabulario, paradigmas, ejemplos, oraciones anotadas, nombres/transliteraciones u otros recursos de una familia concreta. Una sesión que solo añade planificación, metadatos, verificadores, pruebas, auditorías, kits vacíos o documentación **no cuenta como avance de idiomas**.

Las herramientas son soporte y solo se implementan cuando hacen falta para conservar, validar o proteger un lote de datos concreto. No iniciar otra tanda de herramientas cuando el contenido pueda escribirse y guardarse directamente.

Esta instrucción prevalece sobre órdenes históricas que manden revisar treebanks, diseñar pipelines, esperar corpus humanos, generar plantillas o construir kits. Esos procesos complementan la adquisición y no reemplazan la producción propia.

## 2. Qué significa avance real y cómo se contabiliza

Mantener estos contadores separados:

| Contador | Qué incluye | Qué no incluye |
|---|---|---|
| **Contenido propio creado** | Textos y datos redactados directamente para el proyecto en las lenguas objetivo: narrativa, diálogo, prosa, léxico, paradigmas, ejemplos morfológicos/sintácticos, puntuación, ortografía, nombres/transliteración y anotaciones candidatas | Metadatos sin contenido, filas duplicadas, cambios de tag sin adaptación real, plantillas vacías, fixtures creados solo para pruebas |
| **Recursos revisados/aprobados** | Contenido que además cumple derechos, privacidad, integridad, revisión lingüística competente y contrato de su familia | Borradores asistidos sin evidencia de revisión o derechos |
| **Corpus empírico humano** | Documentos auténticos de origen humano, con fuentes/titulares independientes, custodia y permisos demostrados | Texto redactado por IA |
| **Gold adjudicado** | Anotaciones de referencia con doble revisión y adjudicación trazable | Anotaciones candidatas sin revisión independiente |
| **Paquetes READY_OFFLINE** | Paquetes que pasan cobertura, derechos, privacidad, revisión y verificación de bytes para todas las familias/variantes | Cualquier borrador con requisitos pendientes |

Un texto redactado por IA es **contenido original efectivamente producido para el proyecto** y sí cuenta en el primer contador. No es por ese motivo autoría humana, corpus empírico, gold ni recurso aprobado. La separación entre esos estados nunca debe usarse como excusa para dejar de crear contenido.

## 3. Qué se debe crear directamente en los idiomas

1. **Textos nuevos en los 30 idiomas base.** Ampliar prosa explicativa, descripciones, narraciones, diálogo, instrucciones, preguntas/respuestas y registros diferentes. Cada redacción se compone directamente en su idioma; no se traduce ni adapta material de terceros.
2. **Contenido específico en las 67 variantes adicionales.** Crear textos y ejemplos propios para cada tag BCP 47. No copiar la muestra base y cambiar solamente el tag. Si la diferencia regional no puede afirmarse con seguridad, marcarla como candidata pendiente y describir el límite.
3. **Léxico.** Incorporar lemas, sentidos contextuales, formas, expresiones multipalabra, colocaciones y ejemplos originales, con IDs nuevos y sin duplicar recursos existentes.
4. **Morfología como datos.** Crear paradigmas y ejemplos de flexión/derivación por idioma, con rasgos y formas en esa lengua. No confundir la creación de datos morfológicos con desarrollar ya el motor interpretativo.
5. **Sintaxis como datos.** Crear oraciones originales y anotaciones sintácticas candidatas con etiquetas explícitas, explicación del fenómeno y estado de revisión separado.
6. **Nombres/transliteración, escritura, ortografía y puntuación.** Añadir ejemplos por idioma, escritura, dirección y variante; mantener separadas lenguas que comparten script.
7. **Narrativa y diálogo.** Ampliar los materiales originales por tag y género. El corpus humano auténtico y el gold requieren además su vía separada de derechos, fuentes, particiones y revisión.

## 4. Último lote y siguiente tarea concreta

**Último lote publicado:** `OWN-BASE-VOICE-MODALITY-60`, archivo `data/own-language-packs/drafts/own-original-voice-modality-60-v0.1.0.jsonl`, ficha `docs/OWN_ORIGINAL_VOICE_MODALITY_60.md`. Se verificaron 60 filas JSONL, 60 IDs únicos, cobertura 30/30, dos por idioma, 30 ejemplos de voz/diátesis y 30 de modalidad de obligación, offsets UTF-16 consistentes, procedencia válida y notas en español. Tamaño: 78.839 bytes UTF-8; SHA-256: `0b4ebbbe0608ca5d3642520230228fccbb25b9a25fd3284747065b41b818027b`. Commit final del archivo: `782699b9bd1e5b1b8775b39f31cd5b66d5436f1f`.

Siguiente lote recomendado: 60 registros originales para los 30 idiomas base: 30 ejemplos de aspecto verbal (progresivo, habitual, resultativo o estrategia equivalente según la lengua) y 30 ejemplos de referencia temporal/relación temporal, con construcciones propias de cada idioma, spans UTF-16 y notas de análisis en español.


## 5. Requisitos de trazabilidad por lote

Cada registro debe llevar los campos aplicables a su contrato: ID único, versión, familia y clase de contenido; idioma y tag BCP 47 exactos; variante realmente cubierta; escritura ISO 15924 y dirección declaradas; texto/dato sustantivo en la lengua objetivo; autoría assistant-authored-original-draft; translatedFrom null; externalTextCopied false; estados separados de revisión/derechos/privacidad/gold/aptitud empírica; byteLength y SHA-256.

Para variantes regionales, no simular novedad sustituyendo el tag de un texto base. Debe haber contenido redactado y descrito para ese tag; las diferencias no confirmadas se declaran como candidatas pendientes de revisión.

## 6. Límites que no se deben romper

- No copiar, raspar, importar ni traducir corpus, diccionarios, libros, sitios o textos de terceros.
- No utilizar contenido de terceros como si fuera propio ni inventar fuentes, autores, titulares, hablantes, contratos, revisores, adjudicaciones o permisos.
- No promover un borrador a approved, corpus empírico o gold por tener hash, pasar pruebas o estar versionado en Git.
- No modificar manifest.resources para aparentar cobertura. La integración solo se hace cuando el recurso cumple su contrato y tiene evidencia de derechos, privacidad y revisión.
- No iniciar ahora el motor de interpretación multilingüe como capacidad de producto. **Sí crear ahora los datos** de léxico, morfología, sintaxis y las demás familias que dicho motor necesitará.
- No pedir al propietario que aporte textos, ejemplos o una nueva lista de idiomas: la lista oficial y la autorización AUT-DATA-30 ya están documentadas.

## 7. Proporción de trabajo

El entregable principal es el contenido. Scripts, pruebas, hashes, kits y documentación son soporte.

Orden de cada tanda: revisar el último estado e inventario de datos; seleccionar familia/clase pendiente; crear contenido nuevo para los idiomas/tags aplicables; guardar el lote versionado; verificar IDs, cobertura, bytes, hashes y procedencia; actualizar el inventario por idioma/tag/familia; documentar qué se creó y qué falta; publicar solo rutas 1/** en main.

Los fallos heredados de CI se documentan aparte. No bloquean la redacción de nuevos datos si el archivo puede crearse y comprobarse aisladamente. No ocultar ni atribuir al lote pruebas que no se ejecutaron.

## 8. Baseline de contenido y aprobación

Último corte auditado en la documentación: 30 idiomas base y 97 tags; 14 familias × 97 tags = 1.358 pares requeridos; 60 pares declarados y con bytes íntegros; 0 pares con revisión aprobada; 1.298 pares sin recurso declarado; 0/30 paquetes READY_OFFLINE; G-DATA-30 bloqueada.

Hay 1.440 entradas léxicas activas (48 por idioma base), 291 muestras textuales originales asistidas en los 97 tags, 960 entradas léxicas adicionales en borrador v0.3.0, y 1.072 entradas léxicas de baseline para 67 variantes que reutilizan conceptos base y no deben describirse como diferencias regionales. Existen además lotes candidatos de ortografía/Unicode, puntuación, grafemas, segmentación de palabras y oraciones.

Antes de repetir cifras, verificar recursos e índices. No contar plantillas de revisión como datos ni contar dos veces el mismo lote.

## 9. Regla operativa final

Cuando el propietario diga «continúa», avanzar los idiomas **escribiendo y ampliando sus datos**. No volver a convertir esa orden en una sesión de kits, auditorías, planificación o explicaciones. El siguiente trabajo de contenido debe verse en archivos de datos.

## Estado de las entregas de contenido

- CONTENIDO-30.2: 120 textos narrativos/procedimentales nuevos (4 × 30), publicados y validados por CI de Área 1.
- CONTEXTUAL-LEXICON-180: 180 entradas léxicas nuevas (6 × 30), cada una con lema, definición y ejemplo en la lengua objetivo; borrador separado y sin integración a paquetes.
- Inventario textual acumulado: 210 textos originales asistidos (7 × 30).
- Léxico contextual adicional en borrador: 180 registros, sin solapamiento de ID, concepto o lema con los 80 anteriores por lengua.

- OWN-BASE-VOICE-MODALITY-60: 60 registros publicados y verificados (30 ejemplos de voz/diátesis y 30 de modalidad), dos por idioma base; ficha `docs/OWN_ORIGINAL_VOICE_MODALITY_60.md`.

**Trabajo posterior ejecutado:** se publicaron 60 registros de aspecto perfectivo/resultativo y referencia pasada/futura para los 30 idiomas base. La ficha y el estado actual aparecen en el registro de entrega al final de este documento.


## Entrega posterior al lote de voz/modalidad — 2026-12-01

Se publicó `OWN-BASE-ASPECT-TEMPORAL-60`: 60 filas nuevas, 30 idiomas × 2 clases (aspecto en curso y secuencia temporal), con anotaciones y offsets UTF-16 comprobados durante la generación. Archivo: `data/own-language-packs/drafts/own-original-aspect-temporal-60-v0.1.0.jsonl`; ficha: `docs/OWN_ORIGINAL_ASPECT_TEMPORAL_60.md`; comando: `npm run verify:aspect-temporal`. Borradores IA, no corpus humano ni gold, sin integración a paquetes; revisión lingüística nativa, derechos y privacidad pendientes.

**Siguiente tanda de contenido:** crear 60 ejemplos originales de evidencialidad y modalidad epistémica (30 de fuente/evidencia del evento y 30 de posibilidad/probabilidad o certeza) para los 30 idiomas base. No repetir las construcciones aspectuales ni los contrastes temporales ya incorporados.


## Entrega posterior — OWN-BASE-PERFECTIVE-PAST-FUTURE-60 (2026-12-01)

Se añadieron 60 registros nuevos en `data/own-language-packs/drafts/own-original-perfective-past-future-60-v0.1.0.jsonl`: 30 ejemplos de aspecto perfectivo/resultativo y 30 ejemplos que contrastan evento pasado y referencia futura, dos por cada idioma base. Cada registro incluye notas en español y spans UTF-16. Ficha: `docs/OWN_ORIGINAL_PERFECTIVE_PAST_FUTURE_60.md`.

Se añadieron verificador, pruebas automatizadas y comando `npm run verify:perfective-past-future`. La prevalidación durante la generación comprobó las 60 filas, unicidad de IDs, cobertura 30/30 y subcadenas UTF-16 exactas. Se corrigieron los spans de auxiliares franceses y rumanos y la dirección RTL del hebreo antes de actualizar el inventario. No se ejecutaron Node.js/npm ni CI desde esta sesión. Los datos permanecen en borrador IA, sin revisión nativa, derechos o privacidad aprobados, sin gold, sin corpus humano y sin integración a paquetes.

**Siguiente trabajo obligatorio:** producir 60 registros de cláusulas relativas y completivas en los 30 idiomas base. La producción de contenido sigue siendo la prioridad; herramientas y documentación son soporte.


## Entrega posterior — OWN-BASE-EVIDENTIAL-EPISTEMIC-60 (2026-12-01)

Se añadieron 60 registros en `data/own-language-packs/drafts/own-original-evidential-epistemic-60-v0.1.0.jsonl`: 30 inferencias visuales y 30 ejemplos de modalidad epistémica de posibilidad/incertidumbre. Cobertura: 30/30 idiomas base, dos filas por idioma, IDs nuevos y anotaciones UTF-16. Ficha: `docs/OWN_ORIGINAL_EVIDENTIAL_EPISTEMIC_60.md`.

Se añadieron verificador, pruebas y comando `npm run verify:evidential-epistemic`. La prevalidación de generación comprobó unicidad, cobertura y offsets. Node.js/npm y CI para este lote quedan pendientes de ejecución. Los datos permanecen como borradores IA, no corpus empírico ni gold, con revisión nativa, derechos y privacidad pendientes y sin integración.

**Siguiente trabajo:** 60 ejemplos originales de gradación comparativa/superlativa y cuantificación escalar, dos por cada idioma base.


## Entrega posterior — OWN-BASE-COMPARISON-QUANTITY-60 (2026-12-01)

Se añadieron 60 registros en `data/own-language-packs/drafts/own-original-comparison-quantity-60-v0.1.0.jsonl`: 30 comparativos de grado de altura y 30 ejemplos de cuantificación de cantidad pequeña/restringida. Cobertura 30/30, dos registros por idioma, IDs nuevos, referentes y marcadores anotados con spans UTF-16. Ficha: `docs/OWN_ORIGINAL_COMPARISON_QUANTITY_60.md`.

Se añadieron verificador, pruebas y comando `npm run verify:comparison-quantity`. La prevalidación de generación comprobó IDs, cobertura y offsets; la prueba automatizada y CI para este lote quedan pendientes de ejecución. El contenido sigue como borrador IA, sin revisión nativa, derechos ni privacidad aprobados; no corpus humano, no gold y sin integración a paquetes.

**Siguiente trabajo:** 60 ejemplos originales de relaciones espaciales, trayectorias y localización, dos por idioma base.


## Entrega posterior — OWN-BASE-SPATIAL-PATH-60 (2026-12-01)

Se añadieron 60 registros en `data/own-language-packs/drafts/own-original-spatial-path-60-v0.1.0.jsonl`: 30 relaciones estáticas de posición inferior y 30 trayectorias de movimiento con actor, origen, recorrido y meta. Cobertura 30/30, dos filas por idioma, IDs nuevos, spans UTF-16. Ficha `docs/OWN_ORIGINAL_SPATIAL_PATH_60.md`.

Se añadieron verificador, pruebas y comando `npm run verify:spatial-path`. La prevalidación de generación comprobó cobertura e offsets. El workflow y las pruebas Node deben confirmarse; los registros siguen como borradores IA, con revisión nativa/derechos/privacidad pendientes, no corpus humano, no gold y sin integración.

**Siguiente trabajo:** 60 ejemplos originales de cláusulas relativas y completivas.


## Entrega — OWN-BASE-DIRECTIVES-REQUESTS-60 (2026-12-02)

Se incorporaron 60 enunciados originales asistidos por IA en los 30 idiomas base: 30 directivas/imperativos y 30 peticiones corteses, exactamente dos registros por idioma. Archivo: `data/own-language-packs/drafts/own-original-directives-requests-60-v0.1.0.jsonl`. Se marcaron la expresión directiva o la fórmula de petición y la oración completa mediante offsets UTF-16; se mantuvieron escritura, dirección, procedencia y estados de revisión.

Verificación estructural inicial sobre el archivo recuperado desde `main`: 60 filas, 60 IDs únicos, 60 oraciones únicas, cobertura 30/30, 30 directivas, 30 peticiones, 8 filas RTL, cero errores en spans de expresión/oración. El validador ejecutable y test de regresión están añadidos; la ejecución CI queda pendiente de su workflow.

Es borrador original asistido por IA; revisión nativa, derechos y privacidad pendientes. No corpus humano, no corpus empírico, no gold, no traducción profesional, no integración a manifiestos.

**Siguiente lote propuesto:** 30 construcciones concesivas/contrastivas y 30 construcciones finales/de propósito, con dos registros por idioma base, tras comprobar que no existan duplicados en el inventario.



## Entrega — OWN-BASE-CONCESSIVE-PURPOSE-60 (2026-12-02)

Se añadieron 60 oraciones originales asistidas por IA en los 30 idiomas base: 30 relaciones concesivas/contrastivas y 30 relaciones finales/de propósito, dos filas por idioma. Datos: `data/own-language-packs/drafts/own-original-concessive-purpose-60-v0.1.0.jsonl`. Se incluyen conectores candidatos, oración completa y spans UTF-16.

Prevalidación sobre el contenido recuperado de `main`: 60 filas, 60 IDs únicos, 60 oraciones únicas, 30 idiomas, dos filas por idioma, 30 concesivas, 30 finales y cero errores de spans. Se añadieron verificador, prueba automatizada y comando `npm run verify:concessive-purpose`; CI pendiente.

Borradores originales asistidos por IA, no corpus humano/empírico ni gold. Revisión lingüística competente, derechos y privacidad pendientes; sin integración en manifiestos.

**Siguiente lote propuesto:** 30 ejemplos de estructura informativa (tópico/foco) y 30 de discurso referido/indirecto, uno de cada tipo por idioma, después de comprobar que no se duplican recursos existentes.


## Validación CI de las dos últimas tandas

- `OWN-BASE-DIRECTIVES-REQUESTS-60`: workflow [#46802614579](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46802614579), commit `301f8b17fbc7465acaef59f766cde124a9520bd0`. Typecheck/build Carpeta 1 **PASS**; suite Carpeta 1 **1164/1164 PASS**; cuatro tests específicos del lote aprobados.
- `OWN-BASE-CONCESSIVE-PURPOSE-60`: workflow [#46803023046](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46803023046), commit `3c1838e67b9359f536506c8e2f335f6af617be59`. Typecheck/build Carpeta 1 **PASS**; suite Carpeta 1 **1168/1168 PASS**; cuatro tests específicos del lote aprobados.

Los dos workflows globales concluyeron FAILURE en el typecheck de Carpeta 3; no se ejecutaron los pasos posteriores de esa área. Las pruebas de Carpeta 1 permanecieron verdes. Los 120 registros añadidos se contabilizan como contenido original borrador, no como corpus empírico, gold ni recursos aprobados.



## Entrega posterior — OWN-BASE-INFORMATION-STRUCTURE-REPORTED-SPEECH-60 — 2026-12-01

Se publicaron 60 oraciones originales candidatas en `data/own-language-packs/drafts/own-original-information-structure-reported-speech-60-v0.1.0.jsonl`: 30 estructuras tópico–comentario y 30 ejemplos de discurso referido indirecto, exactamente dos registros por idioma base. La ficha está en `docs/OWN_ORIGINAL_INFORMATION_STRUCTURE_REPORTED_SPEECH_60.md`.

La prevalidación previa a la publicación comprobó 60 filas, 30/30 idiomas, 60 IDs únicos y correspondencia de todos los spans con sus subcadenas mediante offsets UTF-16. Se registró un tamaño de 99.131 bytes UTF-8. Se incorporaron verificador y pruebas en `scripts/verify-own-information-structure-reported-speech-60.mjs` y `tests/own-information-structure-reported-speech-60.test.mjs`, con el comando `npm run verify:information-structure-reported-speech`.

No se ejecutaron Node.js/npm, typecheck, build, pruebas ni CI desde esta sesión; el resultado anterior es únicamente la comprobación estructural ejecutada durante la generación. Todo el contenido sigue en estado `assistant-authored-original-draft`, con revisión lingüística nativa, derechos y privacidad pendientes; no corpus humano, no gold, no aprobado y sin integración a paquetes.

**Siguiente lote propuesto:** 30 construcciones de foco contrastivo/realce informativo y 30 preguntas indirectas o interrogativas subordinadas, una de cada clase por idioma base. Comprobar inventario e IDs antes de redactar; no duplicar este lote.



### Resultado CI observado para OWN-BASE-INFORMATION-STRUCTURE-REPORTED-SPEECH-60

El workflow `46803876137` confirmó typecheck/build de Carpeta 1 PASS y suite 1.172/1.172 PASS, incluidos los casos de validación del nuevo lote. La integración global continúa en FAILURE por una prueba de versión en Carpeta 2 (`0.5.0` esperado, `0.6.0` real) y un carácter inválido en el typecheck de Carpeta 3 (`src/narrative-event-entity-linking.ts:36`). Estos errores no pertenecen a Carpeta 1 y no se modificaron desde esta área. [Workflow #46803876137](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46803876137).



## Entrega posterior — OWN-BASE-CONTRASTIVE-FOCUS-INDIRECT-QUESTIONS-60 — 2026-12-01

Se publicaron 60 oraciones originales candidatas para los 30 idiomas base: 30 ejemplos de foco contrastivo y 30 de interrogativas indirectas/subordinadas. Archivo: `data/own-language-packs/drafts/own-original-contrastive-focus-indirect-questions-60-v0.1.0.jsonl`; ficha: `docs/OWN_ORIGINAL_CONTRASTIVE_FOCUS_INDIRECT_QUESTIONS_60.md`.

La prevalidación de generación comprobó 60 filas, 30/30 idiomas, dos registros por idioma, 60 IDs únicos, 30 focos contrastivos, 30 preguntas subordinadas (23 de contenido y 7 polares) y cero errores de spans UTF-16. Tamaño: 97.139 bytes UTF-8. Se añadieron verificador y cuatro pruebas en `scripts/verify-own-contrastive-focus-indirect-questions-60.mjs` y `tests/own-contrastive-focus-indirect-questions-60.test.mjs`; comando: `npm run verify:contrastive-focus-indirect-questions`.

Esta sesión no ejecutó Node.js/npm, typecheck, build, suite ni CI; la validación anterior corresponde a los controles ejecutados durante generación. Los datos continúan como borradores asistidos por IA, con revisión lingüística nativa/regional, derechos y privacidad pendientes; no corpus humano, no gold, no aprobado y sin integración a paquetes.

**Siguiente lote propuesto:** 30 ejemplos de evidencialidad reportativa (fuente humana/rumor/registro explícito) y 30 de reformulación/eco correctivo del discurso, uno de cada tipo por idioma base. Evitar repetir la inferencia visual y la modalidad epistémica ya incorporadas; comprobar el inventario antes de redactar.



## Entrega posterior — OWN-BASE-REPORTATIVE-EVIDENCE-DISCOURSE-SELF-REPAIR-60 — 2026-12-01

Se publicaron 60 oraciones originales candidatas: 30 ejemplos de evidencialidad reportativa atribuida a registro documental y 30 de reformulación/eco correctivo mediante autocorrección, dos filas por idioma base. Archivo: `data/own-language-packs/drafts/own-original-reportative-evidence-discourse-self-repair-60-v0.1.0.jsonl`; ficha: `docs/OWN_ORIGINAL_REPORTATIVE_EVIDENCE_DISCOURSE_SELF_REPAIR_60.md`.

Prevalidación de generación: 60 filas, 30/30 idiomas, 60 IDs únicos, dos registros por idioma y cero spans UTF-16 inconsistentes; tamaño 104.191 bytes UTF-8. Se añadieron verificador `scripts/verify-own-reportative-evidence-discourse-self-repair-60.mjs`, prueba `tests/own-reportative-evidence-discourse-self-repair-60.test.mjs` y comando `npm run verify:reportative-evidence-discourse-self-repair`.

No se ejecutaron Node.js/npm, typecheck, build, suite ni CI durante la generación. Los datos permanecen como borrador asistido por IA; revisión nativa/regional, derechos y privacidad pendientes; no corpus empírico humano, no gold, no aprobado y sin integración a manifiestos/paquetes. La mención a un registro documental en la oración inventada no acredita que exista una fuente real.

**Siguiente lote propuesto:** 30 ejemplos de evidencialidad testimonial/observacional con testigo identificado y 30 de reformulación metalingüística, una de cada clase por idioma base. Evitar repetir la inferencia visual, modalidad epistémica, registro documental y autocorrección temporal.



## Anexo de validación CI — 2026-12-02 UTC

El workflow [Cross-area contract integration #46805262186](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46805262186), ejecutado sobre el commit `7edda6ad8ae70691c8aa5e392bfcbb8223fab00c`, confirmó para Carpeta 1:

- Typecheck/build independientes: **PASS**.
- Suite completa de Carpeta 1: **1.180/1.180 PASS**, 0 fallos y 0 omitidas.
- Los cuatro casos de este lote aparecen como `ok`: cobertura reportativa/autocorrección en 30 idiomas (test 887), rechazo de fuente con span desplazado (888), rechazo de IDs duplicados (test 889 dentro de la secuencia; el registro general de duplicados también se mantiene) y rechazo de expresión corregida con span desplazado (890).

El workflow global terminó en `failure` por el typecheck de Carpeta 3: `src/narrative-event-entity-linking.ts:36` informa TS1127 (carácter inválido) y errores sintácticos derivados. Carpeta 1 no presenta fallos en esta ejecución; no se modificó la carpeta de otra área. La integración cruzada permanece pendiente.


## Entrega siguiente — OWN-BASE-TESTIMONIAL-OBSERVATION-METALINGUISTIC-60

Se publicaron 60 registros originales candidatos, dos por idioma base: 30 ejemplos de testimonio/observación auditiva directa con testigo identificado y 30 reformulaciones metalingüísticas que afinan una etiqueta léxica. Archivo: `data/own-language-packs/drafts/own-original-testimonial-observation-metalinguistic-reformulation-60-v0.1.0.jsonl`; ficha: `docs/OWN_ORIGINAL_TESTIMONIAL_OBSERVATION_METALINGUISTIC_REFORMULATION_60.md`.

Prevalidación de generación: 60 filas, 30/30 idiomas, 60 IDs únicos y cero spans UTF-16 inconsistentes; 109.418 bytes UTF-8. Se añadieron verificador, cuatro pruebas y comando `npm run verify:testimonial-observation-metalinguistic-reformulation`. CI de esta tanda queda pendiente hasta observar el workflow de la revisión actual.

Los ejemplos son borradores originales asistidos por IA. Revisión nativa/regional, derechos y privacidad pendientes; no corpus empírico humano, no gold, no aprobado y sin integración en paquetes.




## Validación CI — ejecución #46806089532

[Workflow de GitHub Actions](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46806089532), sobre la revisión que incluye estos datos, confirmó:

- Typecheck/build de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1.184/1.184 PASS**, 0 fallos y 0 omitidas.
- Los cuatro tests añadidos por este lote aparecen aprobados: cobertura 30 idiomas (test 900), identidad del testigo con span desplazado (901), ID duplicado (902) y término corregido con span desplazado (903).

La integración general encontró un error independiente en el typecheck de Carpeta 3: `src/narrative-event-entity-linking.ts:36`, TS1127 (carácter inválido), junto con errores sintácticos derivados. En el momento de registrar esta nota, el workflow seguía en curso en otros pasos. No se modificó Carpeta 3.



## Entrega CONTENIDO-30 — OWN-BASE-ALTERNATIVE-COORDINATION-RESULTATIVE-CLAUSES-60

Se publicaron 60 registros originales candidatos: 30 de coordinación alternativa/disyuntiva y 30 de cláusulas consecutivas/resultativas de grado. Dos por idioma base, en los 30 idiomas. Archivo: `data/own-language-packs/drafts/own-original-alternative-coordination-resultative-clauses-60-v0.1.0.jsonl`; ficha: `docs/OWN_ORIGINAL_ALTERNATIVE_COORDINATION_RESULTATIVE_CLAUSES_60.md`.

Prevalidación: 60 filas, 30/30 idiomas, 60 IDs únicos, 60 oraciones distintas y cero spans UTF-16 inconsistentes; 103.789 bytes UTF-8. Se añadieron verificador, cuatro pruebas y comando `npm run verify:alternative-coordination-resultative-clauses`. CI para el commit vigente: pendiente de resultado.

Los registros son borradores originales asistidos por IA; revisión nativa/regional, derechos y privacidad pendientes. No son corpus empírico humano, gold ni paquete aprobado/integrado.



## Validación CI — ejecución #46806604951

[Workflow de GitHub Actions](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46806604951), correspondiente al commit que registra el verificador npm de esta tanda:

- Typecheck/build independientes de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1.188/1.188 PASS**, 0 fallos.
- Los cuatro tests nuevos aparecen aprobados: cobertura de disyunción/resultativas (821), coordinante desplazado (822), ID duplicado (823) y cláusula resultativa desplazada (824).

El workflow global terminó en `failure` por errores independientes en Carpeta 2: `src/source-acquisition-batch.ts:172` y `src/source-acquisition-gold-evaluation.ts:180`, ambos TS1002 (`Unterminated string literal`). No se modificó Carpeta 2. La suite y compilación de Carpeta 1 sí finalizaron satisfactoriamente.


## Actualización de continuidad — 2026-12-02

Último lote de dos familias distintas incorporado: `data/own-language-packs/drafts/own-original-reflexive-causative-60-v0.1.0.jsonl` (30 reflexivas + 30 causativas, 30/30 idiomas). Ficha `docs/OWN_ORIGINAL_REFLEXIVE_CAUSATIVE_60.md`; verificador `npm run verify:reflexive-causative`; CI de Área 1: build/typecheck PASS y suite 1196/1196 PASS, tests 881–884. Ambas familias quedan cubiertas por borradores candidatos y no deben repetirse en lotes futuros.

**Corrección de control de repetición:** el lote anterior `own-original-negation-reciprocity-60-v0.1.0.jsonl` incorporó 30 registros de negación cuya familia ya se encontraba en `own-original-negation-interrogative-60-v0.1.0.jsonl`. Las oraciones nuevas cuentan como registros de contenido propio, pero la negación no cuenta como cobertura de familia nueva. La familia recíproca sí era nueva. La ficha de ese lote registra esta corrección; no crear más muestras de negación para aparentar cobertura adicional.

**Instrucción para la próxima continuación:** volver a inspeccionar todos los JSONL y documentos del inventario, seleccionar dos familias que no hayan sido cubiertas y producir contenido directamente en los 30 idiomas base. No aceptar como “familia nueva” un nombre distinto para un fenómeno ya registrado. No modificar los contadores DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni el estado candidate/revisión/derechos/privacidad.


## Continuidad — 2026-12-02: predicación posesiva y existencial

Se publicó el lote `own-original-possession-existential-60-v0.1.0.jsonl`: 30 posesivas + 30 existenciales, 30/30 idiomas. Ficha `docs/OWN_ORIGINAL_POSSESSION_EXISTENTIAL_60.md`; verificador y cuatro pruebas agregados. Las dos familias se consideran cubiertas por borradores candidatos y no deben repetirse como nuevas. La predicación existencial introduce una entidad en una escena temporal/locativa y se diferencia de la relación locativa estática del lote espacial.

La siguiente continuación debe hacer una nueva auditoría de todos los JSONL y fichas y elegir fenómenos genuinamente no cubiertos. No inferir novedad solo por un nombre de archivo distinto. Mantener los registros asistidos como candidatos; no elevar DATA-30, RUNTIME-30, COMPRENSIÓN-30, corpus empírico ni gold.


## Validación CI del lote posesión/existencia — 2026-12-02

Workflow [#46809041509](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46809041509): Carpeta 1 type-check/build PASS, suite 1200/1200 PASS, tests del lote 881–884 PASS. El workflow global registra fallos externos a esta carpeta: Área 3 TS1127 en `narrative-event-entity-linking.ts:38`; Área 2 979/980 por aserción de 194 slots (`undefined !== 97`). Mantener los cambios de Área 1 aislados y no corregir archivos ajenos.


## Continuidad — 2026-12-02: instrumental y comitativo

Se publicó `own-original-instrumental-comitative-60-v0.1.0.jsonl`: 30 construcciones instrumentales de medio/herramienta y 30 de acompañamiento comitativo, cobertura 30/30. Ficha `docs/OWN_ORIGINAL_INSTRUMENTAL_COMITATIVE_60.md`; verificador y cuatro pruebas agregados. No contar los agentes en pasivas como cobertura de instrumental inanimado en cláusulas activas, ni confundir el acompañante comitativo con un instrumento. Ambas clases quedan cubiertas por borradores candidatos y no deben repetirse como fenómenos nuevos. En la próxima sesión, inspeccionar nuevamente todos los JSONL y elegir dos fenómenos sin cobertura; mantener DATA-30, RUNTIME-30, COMPRENSIÓN-30 y aprobación humana separados.


## CI actualizada del lote instrumental/comitativo — 2026-12-02

Workflow [#46810182436](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46810182436): Área 1 build y suite 1204/1204 PASS (tests del lote 860–863); Área 2 build y suite 986/986 PASS. Auditoría de paquetes lingüísticos, muestras base e ingesta PASS. El único bloqueo global observado está en Área 3: TS1127 en `narrative-event-entity-linking.ts:38`. Mantener el límite de propiedad de carpetas y no modificar archivos ajenos.


## Entrega — OWN-BASE-MERONYMY-MATERIAL-COMPOSITION-60 (2026-12-02)

Se incorporaron 60 oraciones originales asistidas por IA en los 30 idiomas base: 30 relaciones parte–todo de componentes de artefactos y 30 relaciones de composición material. Archivo: `data/own-language-packs/drafts/own-original-meronymy-material-composition-60-v0.1.0.jsonl`. Cada idioma tiene dos filas; los textos se redactaron directamente en la lengua objetivo y contienen spans UTF-16 para la oración y las tres unidades anotadas de cada clase.

Se añadieron verificador, cuatro pruebas y comando `npm run verify:meronymy-material-composition`; ficha `docs/OWN_ORIGINAL_MERONYMY_MATERIAL_COMPOSITION_60.md`. La prevalidación de construcción comprobó 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 240 spans exactos. CI #46811116354 confirmado: Carpeta 1 type-check/build PASS y suite 1208/1208 PASS (los tests de este lote 874–877 pasaron); Carpeta 2 type-check/build PASS y suite 992/992 PASS; auditorías de paquetes/muestras e ingesta PASS. El workflow global quedó en FAILURE por TS1127 en `3/src/narrative-event-entity-linking.ts:40`, fuera del ámbito de Carpeta 1 y sin modificación de archivos de otras áreas. El workflow posterior #46811151387 sobre una revisión más reciente de main reiteró el mismo error de Carpeta 3. Los datos siguen como borradores asistidos, con revisión lingüística, derechos y privacidad pendientes; no corpus humano, no gold, no integración y sin efecto en DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Entrega — OWN-BASE-RECIPIENT-BENEFACTIVE-60 (2026-12-02)

Se añadieron 60 oraciones originales asistidas por IA: 30 eventos de entrega con destinatario explícito y 30 acciones con participante beneficiario, dos por cada idioma base. Archivo `data/own-language-packs/drafts/own-original-recipient-benefactive-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_RECIPIENT_BENEFACTIVE_60.md`. La prevalidación confirmó 60 filas, 30/30 idiomas, 60 IDs, 60 oraciones y 330 spans UTF-16 correctos. Se añadieron verificador, cuatro pruebas y comando npm. Borradores pendientes de revisión lingüística, derechos y privacidad; no corpus humano ni gold; no paquete integrado. CI de esta entrega pendiente.


## Entrega — OWN-BASE-EMOTIONAL-EXPERIENCER-STIMULUS-60 (2026-12-02)

Se añadieron 60 oraciones originales asistidas por IA en los 30 idiomas base: 30 experimentantes emocionales y 30 estímulos que desencadenan una respuesta emocional. Archivo `data/own-language-packs/drafts/own-original-emotional-experiencer-stimulus-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_EMOTIONAL_EXPERIENCER_STIMULUS_60.md`. Prevalidación: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 210 spans UTF-16 correctos. Verificador, cuatro pruebas y comando npm añadidos. CI pendiente; borradores sin revisión nativa/derechos/privacidad aprobados, no corpus humano ni gold, sin integración.


## CI — lote emocional del 2026-12-02

El workflow #46812705379 confirmó Área 1 type-check/build y suite 1216/1216 PASS, incluidos los cuatro tests propios del lote (848–851). Auditoría de paquetes, muestras base e ingesta PASS. El workflow global quedó FAILURE por suites ajenas: Área 2 1001/1002, Área 3 1535/1554 e integración entre áreas 16/23; las compilaciones de las tres áreas habían pasado. No se modificaron archivos fuera de Carpeta 1.


## Entrega nueva — OWN-BASE-VOCATIVE-DIRECT-QUOTATION-60 (2026-12-02)

Se añadieron 60 registros originales candidatos para los 30 idiomas base: 30 de vocativo/tratamiento directo y 30 de cita directa. Archivo `data/own-language-packs/drafts/own-original-vocative-direct-quotation-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_VOCATIVE_DIRECT_QUOTATION_60.md`. Cada muestra contiene oración completa y spans UTF-16 de las unidades anotadas. Verificador: `scripts/verify-own-vocative-direct-quotation-60.mjs`; cuatro pruebas; comando `npm run verify:vocative-direct-quotation`. Prevalidación de generación: 60 filas, 30/30 idiomas, IDs y oraciones únicos y 0 offsets incorrectos en 210 spans. El material es borrador asistido por IA, pendiente de revisión lingüística nativa/regional, derechos y privacidad; no es gold, corpus humano ni paquete integrado. No modifica DATA-30/RUNTIME-30/COMPRENSIÓN-30 ni estados de aprobación.

**Siguiente prioridad:** continuar la producción sustantiva tras verificar inventario; no repetir vocativos ni cita directa ni las familias ya anotadas en lotes anteriores.


## Entrega — OWN-BASE-APOLOGY-GRATITUDE-60 (2026-12-02)

Se incorporaron 60 ejemplos candidatos originales asistidos por IA en los 30 idiomas base: 30 disculpas con reconocimiento y compromiso de reparación + 30 agradecimientos por ayuda concreta. Archivo `data/own-language-packs/drafts/own-original-apology-gratitude-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_APOLOGY_GRATITUDE_60.md`; verificador, pruebas y comando `npm run verify:apology-gratitude`. Prevalidación: 60 IDs/oraciones únicas, 30/30 idiomas y 210 spans UTF-16 exactos. Revisión nativa/regional, derechos y privacidad pendientes; no corpus empírico, gold ni integración. No altera métricas de recursos aprobados.




**CI de OWN-BASE-VOCATIVE-DIRECT-QUOTATION-60:** workflow [#46816549994](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46816549994) success. Área 1 type-check/build PASS, suite 1220/1220; Área 2 1013/1013; Área 3 1556/1556; integración cruzada 23/23. No cambia el estado lingüístico candidato ni reemplaza revisión humana.




**CI de OWN-BASE-APOLOGY-GRATITUDE-60:** workflow [#46816780039](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46816780039) success: Área 1 type-check/build PASS y 1224/1224 pruebas; Área 2 1013/1013; Área 3 1556/1556; integración cruzada 23/23. La CI estructural no reemplaza revisión lingüística, derechos ni privacidad.


## Entrega posterior — OWN-BASE-ANAPHORA-CATAPHORA-60 (2026-12-02)

Se publicaron 60 ejemplos originales de cohesión referencial para los 30 idiomas base: 30 anafóricos (la expresión retoma un referente ya introducido) y 30 catafóricos (la expresión anticipa un referente posterior). Archivo `data/own-language-packs/drafts/own-original-anaphora-cataphora-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_ANAPHORA_CATAPHORA_60.md`. Cada fila incorpora el texto, el span de la expresión referencial, el span del referente, el tipo de orden discursivo, procedencia original asistida y estados de revisión separados.

La prevalidación estructural comprobó 60 filas, cobertura 30/30, dos clases con 30 filas cada una, 60 IDs y textos únicos y 180 spans UTF-16 alineados. Se añadieron verificador, test y comando `npm run verify:anaphora-cataphora`. El lote permanece como candidato asistido por IA, sin revisión nativa, derechos o privacidad aprobados, sin gold, sin corpus humano y sin integración a manifiestos activos. No incrementa DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Entrega — OWN-BASE-PERSONIFICATION-HYPERBOLE-60 (2026-12-02)

Se publicaron 60 ejemplos candidatos originales asistidos por IA en los 30 idiomas base: 30 personificaciones (acción/estado humano atribuido a entidad no humana) y 30 hipérboles (magnitud deliberadamente imposible o muy exagerada). Archivo `data/own-language-packs/drafts/own-original-personification-hyperbole-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_PERSONIFICATION_HYPERBOLE_60.md`. Cada fila conserva escritura/dirección, autoría/procedencia, oración completa y tres spans UTF-16.

Se añadieron verificador, cuatro pruebas y comando `npm run verify:personification-hyperbole`. Prevalidación directa de los bytes recuperados desde `main`: 60 filas, 30/30 idiomas, 30 registros por figura, 60 IDs y oraciones únicas, 180 spans exactos y metadatos RTL/LTR coherentes. Build, suite y CI de este lote pendientes al registrar esta nota. El material permanece candidate; revisión por hablantes competentes, derechos y privacidad pendientes; no corpus humano, no gold y sin integración a manifiestos. No incrementa DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## CI del lote — ejecución #46822080010

[Workflow de GitHub Actions](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46822080010), commit `b85cd35e14c8822bc2b0f5f4c405f6907f7e2754`: Carpeta 1 type-check/build PASS y suite unitaria PASS; Carpeta 2 type-check/build y suite PASS; auditoría de paquetes, muestras base, ingesta local y auditoría QA 30 idiomas/97 variantes PASS. El workflow global terminó FAILURE por type-check/build de Carpeta 3. La suite de Carpeta 3 y la integración cruzada quedaron omitidas por ese bloqueo. El fallo es externo a Carpeta 1; no se modificaron otras áreas. CI no reemplaza revisión lingüística competente, derechos ni privacidad.


## Entrega — OWN-BASE-CHARACTERIZATION-DIRECT-INDIRECT-60 (2026-12-02)

Se añadieron 60 ejemplos candidatos originales en los 30 idiomas base: 30 de caracterización directa (atribución explícita de paciencia) y 30 de caracterización indirecta (conducta de un personaje ficticio de la que se infiere tentativamente el mismo rasgo). Archivo `data/own-language-packs/drafts/own-original-characterization-direct-indirect-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_CHARACTERIZATION_DIRECT_INDIRECT_60.md`. Cada registro incluye personaje, concepto de rasgo, evidencia y tres spans UTF-16.

Se añadieron verificador, cuatro pruebas y comando `npm run verify:characterization-direct-indirect`. Prevalidación estructural: 60 filas, 30/30 idiomas, dos muestras por idioma, 60 IDs y oraciones únicas y 180 spans alineados. La inferencia indirecta se mantiene candidata y no exclusiva. Build/suite/CI pendientes al registrar esta nota. Revisión lingüística competente, derechos y privacidad pendientes; no corpus humano, gold ni integración a manifiestos. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Entrega — OWN-BASE-CHARACTER-GOAL-DECISION-60 (2026-12-02)

Se publicaron 60 ejemplos originales candidatos en los 30 idiomas base: 30 objetivos explícitos de un personaje ficticio (reabrir la sala de lectura del pueblo) y 30 decisiones posteriores que reasignan a una reparación urgente las tablas reservadas para ese objetivo. El lote conserva 30 pares por personaje/objetivo/línea temporal, con la meta ordenada antes de la decisión. Archivo `data/own-language-packs/drafts/own-original-character-goal-decision-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_CHARACTER_GOAL_DECISION_60.md`.

Se añadieron verificador, cuatro pruebas y comando `npm run verify:character-goal-decision`. Prevalidación recuperada desde `main`: 60 filas, cobertura 30/30, 60 IDs/oraciones únicas y 210 spans UTF-16 exactos. La decisión se etiqueta como tensión candidata, con posibles lecturas de prioridad urgente, sacrificio deliberado o cambio de prioridad; no como contradicción confirmada. Build/suite/CI pendientes. Borradores IA, revisión lingüística competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Entrega — OWN-BASE-CHARACTER-RELATIONSHIP-TRUST-60 (2026-12-02)

Se añadieron 60 ejemplos candidatos originales en los 30 idiomas base: 30 vínculos profesionales establecidos y 30 eventos posteriores de debilitamiento de confianza, siempre desde la perspectiva de Niko. Los pares comparten identidad relacional, cronología, observador y contraparte; no afirman que ambas partes compartan la misma interpretación. Archivo `data/own-language-packs/drafts/own-original-character-relationship-trust-evolution-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_CHARACTER_RELATIONSHIP_TRUST_EVOLUTION_60.md`.

Se añadieron verificador, cuatro pruebas y comando `npm run verify:character-relationship-trust`. Prevalidación directa: 60 filas, 30/30 idiomas, 30 pares, 60 IDs y oraciones únicas y 240 spans UTF-16 exactos. Build/suite/CI pendientes al registrar esta nota. Borradores IA, revisión lingüística competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No incrementar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Entrega — OWN-BASE-CHARACTER-ROLE-CHANGE-60 (2026-12-02)

Se incorporaron 60 ejemplos candidatos originales en los 30 idiomas base: 30 afirmaciones explícitas del rol inicial de responsable del archivo y 30 sustituciones posteriores por el rol de coordinador del equipo de reparación del puente. Cada par comparte entidad y línea temporal, pero cambia `roleId`; la segunda afirmación declara el rol previo y orden posterior. Archivo `data/own-language-packs/drafts/own-original-character-role-change-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_CHARACTER_ROLE_CHANGE_60.md`.

Se añadieron verificador, cuatro pruebas y comando `npm run verify:character-role-change`. Prevalidación directa: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 180 spans UTF-16 exactos. CI pendiente al registrar esta nota. Los ejemplos son borradores IA y no validan la comprensión del consumidor ni equivalencias de roles entre idiomas. Revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Entrega — OWN-BASE-SIMILE-METAPHOR-60 (2026-12-02)

Se añadieron 60 ejemplos candidatos originales en los 30 idiomas base: 30 símiles con marcador comparativo explícito y 30 metáforas que presentan el archivo como puerto para cartas sin destino. Cada idioma contiene una muestra de cada figura. El archivo es `data/own-language-packs/drafts/own-original-simile-metaphor-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_SIMILE_METAPHOR_60.md`.

El lote incluye spans UTF-16 para la oración, segmento figurativo, tema e imagen; los símiles anotan también el marcador. Verificador, cuatro pruebas y comando `npm run verify:simile-metaphor`. Prevalidación directa: 60 filas, 30/30 idiomas, IDs/textos únicos y 270 spans exactos. Build/suite/CI pendientes al registrar esta nota. Borradores IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Entrega — OWN-BASE-SENSORY-IMAGERY-TACTILE-OLFACTORY-60 (2026-12-02)

Se publicaron 60 ejemplos candidatos originales en los 30 idiomas base: 30 imágenes táctiles (cuerda mojada que roza o presiona la mano) y 30 olfativas (olor de cedro mojado procedente de tablas rotas). Cada idioma contiene una muestra de cada modalidad. Archivo `data/own-language-packs/drafts/own-original-sensory-imagery-tactile-olfactory-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_SENSORY_IMAGERY_TACTILE_OLFACTORY_60.md`.

Se añadieron verificador, cuatro pruebas y comando `npm run verify:sensory-imagery`. Cada fila contiene spans de persona perceptora, expresión, pista léxica y estímulo; los casos táctiles incluyen localización corporal. Prevalidación directa: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 330 spans UTF-16 exactos. Build/suite/CI pendientes al registrar esta nota. Borradores IA, revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Entrega — OWN-BASE-SENSORY-IMAGERY-VISUAL-AUDITORY-60 (2026-12-02)

Se añadieron 60 ejemplos candidatos originales en los 30 idiomas base: 30 imágenes visuales de una franja de luz ámbar que cruza el archivo y 30 imágenes auditivas de una contraventana suelta que golpea el marco con el viento. Cada idioma contiene una muestra de cada modalidad. Archivo `data/own-language-packs/drafts/own-original-sensory-imagery-visual-auditory-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_SENSORY_IMAGERY_VISUAL_AUDITORY_60.md`.

Se añadieron verificador, cuatro pruebas y comando `npm run verify:sensory-visual-auditory`. Cada fila anota persona perceptora, expresión sensorial, pista léxica y estímulo. Prevalidación directa: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 300 spans UTF-16 exactos. Build/suite/CI pendientes al registrar esta nota. Borradores IA, revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Entrega — OWN-BASE-SENSORY-IMAGERY-GUSTATORY-BITTER-SWEET-60 (2026-12-02)

Se incorporaron 60 ejemplos candidatos originales en los 30 idiomas base: 30 imágenes gustativas amargas (té y sensación amarga en la lengua) y 30 dulces (conserva de pera y sensación dulce en la lengua). Cada idioma contiene una muestra de cada tipo. Archivo `data/own-language-packs/drafts/own-original-sensory-imagery-gustatory-bitter-sweet-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_SENSORY_IMAGERY_GUSTATORY_BITTER_SWEET_60.md`.

Se añadieron verificador, cuatro pruebas y comando `npm run verify:sensory-gustatory`. Cada fila distingue persona perceptora, expresión y pista gustativa, estímulo y localización corporal. Prevalidación directa: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 360 spans UTF-16 exactos. Build/suite/CI pendientes al registrar esta nota. Borradores IA, revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Entrega — OWN-BASE-SENSORY-IMAGERY-THERMAL-KINESTHETIC-60 (2026-12-02)

Se incorporaron 60 ejemplos candidatos originales en los 30 idiomas base: 30 imágenes térmicas de frío percibido al tocar un pestillo de hierro y 30 imágenes cinestésicas de flexión de rodillas/desplazamiento de peso al balancearse una barca. Cada idioma contiene una muestra por modalidad. Archivo `data/own-language-packs/drafts/own-original-sensory-imagery-thermal-kinesthetic-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_SENSORY_IMAGERY_THERMAL_KINESTHETIC_60.md`.

Se añadieron verificador, cuatro pruebas y comando `npm run verify:sensory-thermal-kinesthetic`. Cada fila anota persona perceptora, expresión y pista sensorial, estímulo y zona corporal. Prevalidación directa: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 360 spans UTF-16 exactos. Build/suite/CI pendientes al registrar esta nota. Borradores IA, revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Entrega — OWN-BASE-PHONOSTYLISTICS-ONOMATOPOEIA-PARALLELISM-60 (2026-12-02)

Se incorporaron 60 ejemplos candidatos originales en los 30 idiomas base: 30 onomatopeyas de una gota que golpea una vasija vacía y 30 construcciones de paralelismo con tres cláusulas coordinadas. Cada idioma contiene una muestra de cada fenómeno. Archivo `data/own-language-packs/drafts/own-original-onomatopoeia-syntactic-parallelism-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_ONOMATOPOEIA_SYNTACTIC_PARALLELISM_60.md`.

Se añadieron verificador, cuatro pruebas y comando `npm run verify:onomatopoeia-parallelism`. Las anotaciones conservan palabra imitativa/fuente/evento y, para paralelismo, tres unidades más tres elementos repetidos. Prevalidación directa: 60 filas, 30/30 idiomas, IDs/textos únicos y 360 spans UTF-16 exactos. Build/suite/CI pendientes al registrar esta nota. Borradores IA; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Entrega — OWN-BASE-PRAGMATICS-ACCEPTANCE-REFUSAL-60 (2026-12-02)

Se añadieron 60 respuestas conversacionales candidatas originales en los 30 idiomas base: 30 aceptaciones con compromiso y 30 rechazos condicionados con alternativa. Cada idioma tiene un par para la misma petición de abrir la sala del archivo. Archivo `data/own-language-packs/drafts/own-original-pragmatics-acceptance-refusal-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_PRAGMATICS_ACCEPTANCE_REFUSAL_60.md`.

Se registraron `dialoguePairId`, petición común, respuesta y spans de marcador ilocutivo, tarea, compromiso o condición/alternativa. Se añadieron verificador, cuatro pruebas y comando `npm run verify:pragmatics-acceptance-refusal`. Prevalidación: 60 filas, 30/30 idiomas, 30 pares, IDs/respuestas únicas y 270 spans UTF-16 exactos. Build/suite/CI pendientes al registrar esta nota. Borradores IA, revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Entrega — OWN-BASE-PRAGMATICS-WARNING-REASSURANCE-60 (2026-12-02)

Se añadieron 60 intervenciones candidatas originales en los 30 idiomas base: 30 advertencias que identifican objeto, causa y consecuencia posible; y 30 tranquilizaciones con afirmación de seguridad y evidencia narrativa declarada. Cada idioma contiene una pareja para la misma situación de estantería. Archivo `data/own-language-packs/drafts/own-original-pragmatics-warning-reassurance-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_PRAGMATICS_WARNING_REASSURANCE_60.md`.

Se añadieron spans UTF-16 para marcador, objetivo, causa/consecuencia de riesgo y afirmación/evidencia de seguridad, además de verificador, cuatro pruebas y comando `npm run verify:pragmatics-warning-reassurance`. Prevalidación: 60 filas, 30/30 idiomas, 30 pares, 60 IDs/textos únicos y 270 spans exactos. Build/suite/CI pendientes al registrar esta nota. Borradores IA, revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Entrega — OWN-BASE-SPATIAL-TEMPORAL-DEIXIS-60 (2026-12-02)

Se incorporaron 60 oraciones originales candidatas en los 30 idiomas base: 30 contrastes de deixis espacial proximal/distal desde la ubicación del hablante y 30 referencias de deixis temporal ancladas al momento de enunciación. Cada idioma tiene una muestra de cada tipo. Archivo `data/own-language-packs/drafts/own-original-spatial-temporal-deixis-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_SPATIAL_TEMPORAL_DEIXIS_60.md`.

Se añadieron verificador, seis pruebas y comando `npm run verify:spatial-temporal-deixis`. Prevalidación directa: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas, 150 spans de marcadores y 60 spans de oración exactos en UTF-16. No repetir estas familias. Los registros son borradores originales IA; revisión nativa, derechos y privacidad pendientes; no corpus humano/empírico, gold ni integrados. El lote solo suma CONTENIDO-30.

## Entrega — OWN-BASE-LEXICAL-ANTONYMY-CONVERSE-60 (2026-12-02)

Se incorporaron 60 oraciones candidatas originales en los 30 idiomas base: 30 pares de antonimia gradual para temperatura y 30 pares de construcciones conversas que expresan las perspectivas de prestamista/prestatario. Cada idioma tiene una muestra de cada familia. Archivo `data/own-language-packs/drafts/own-original-lexical-antonymy-converse-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_LEXICAL_ANTONYMY_CONVERSE_60.md`.

Se añadieron verificador, seis pruebas y comando `npm run verify:lexical-antonymy-converse`. Prevalidación: 60 filas, 30/30 idiomas, 60 IDs/oraciones únicas y 180 spans UTF-16 exactos. Las construcciones conversas pueden codificar dirección mediante marcos, casos o partículas; revisión nativa necesaria. Borradores IA, derechos/privacidad/revisión pendientes; no corpus humano, gold ni integrados. El lote suma únicamente CONTENIDO-30.


## Entrega — OWN-BASE-NARRATIVE-ANALEPSIS-PROLEPSIS-60 (2026-12-02)

Se incorporaron 60 microescenas candidatas originales en los 30 idiomas base: 30 retrospecciones/analepsis con retorno explícito a la escena marco y 30 anticipaciones narrativas/prolepsis. Cada idioma tiene una muestra de cada clase. Archivo `data/own-language-packs/drafts/own-original-narrative-analepsis-prolepsis-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_NARRATIVE_ANALEPSIS_PROLEPSIS_60.md`.

Se añadieron verificador, siete pruebas y comando `npm run verify:narrative-analepsis-prolepsis`. Prevalidación: 60 registros, cobertura 30/30, 60 IDs únicos y 150 spans UTF-16 exactos. Los ejemplos siguen como borradores IA con revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integrados. El lote suma únicamente CONTENIDO-30.


## Resultado CI — OWN-BASE-NARRATIVE-ANALEPSIS-PROLEPSIS-60 (2026-12-02)

Workflow [#46831673900](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46831673900): Carpeta 1 build/type-check PASS y suite **1319/1319 PASS**, incluido el verificador de 60 registros de analepsis/prolepsis (30/30 idiomas); SHA-256 JSONL `be42ba5c635e3290e8955b64025d261ead32b5aa243fb955351214e12f6d404b`. Carpeta 2 suite **1022/1022 PASS** y auditorías QA/muestras/ingesta PASS. El workflow global terminó FAILURE por TypeScript build de Carpeta 3; sus pruebas e integración quedaron omitidas. No modificar áreas externas a Carpeta 1.


## Entrega — OWN-BASE-LEXICAL-HYPONYMY-COHYPONYMY-60 (2026-12-02)

Se incorporaron 60 oraciones candidatas originales en los 30 idiomas base: 30 casos de hiponimia (hiperónimo/hipónimo) y 30 pares de cohipónimos que comparten una categoría superordinada. Cada idioma tiene una muestra de cada relación. Archivo `data/own-language-packs/drafts/own-original-lexical-hyponymy-cohyponymy-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_LEXICAL_HYPONYMY_COHYPONYMY_60.md`.

Se añadieron verificador, siete pruebas y comando `npm run verify:lexical-hyponymy-cohyponymy`. Prevalidación: 60 registros, 30/30 idiomas, 60 IDs/oraciones únicas y 120 spans de expresiones UTF-16 correctos. Los términos y la equivalencia de categorías requieren revisión lingüística competente. Borradores IA; derechos/privacidad pendientes; no corpus humano, gold ni integrados. El lote suma únicamente CONTENIDO-30.


## Resultado CI — OWN-BASE-LEXICAL-HYPONYMY-COHYPONYMY-60 (2026-12-02)

Workflow [#46832377741](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46832377741): Carpeta 1 build/type-check PASS y suite **1326/1326 PASS**; verificador del lote 60 registros, 30/30 idiomas, 30 hiponimias y 30 cohiponimias; JSONL SHA-256 `9530a86312e07dc04bf329307639842a05cb76ae41f4c84b09c93ce73a4629a3`. Carpeta 2 suite **1023/1023 PASS**, auditorías de muestras e ingesta y QA 30/97 PASS. Workflow global FAILURE por build TypeScript de Carpeta 3; interpretación cruzada, suite F3 e integración omitidas. No modificar áreas externas a Carpeta 1.


## Entrega — OWN-BASE-LEXICAL-POLYSEMY-OPEN-60 (2026-12-02)

Se añadieron 60 oraciones originales candidatas en los 30 idiomas base: 30 usos de apertura física de una puerta y 30 usos de abrir/iniciar una reunión o sesión. Cada idioma aporta ambos contextos enlazados por un mismo grupo y lema. Archivo `data/own-language-packs/drafts/own-original-lexical-polysemy-open-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_LEXICAL_POLYSEMY_OPEN_60.md`.

Se incorporaron verificador, siete pruebas y comando `npm run verify:lexical-polysemy-open`. Prevalidación: 60 registros, 30/30 idiomas, 60 IDs/oraciones únicas y 60 spans UTF-16 exactos. La idiomaticidad del uso institucional y el análisis de polisemia siguen pendientes de revisión competente. Borradores IA; derechos/privacidad pendientes; no corpus humano, gold ni integrados. El lote suma únicamente CONTENIDO-30.


## Resultado CI — OWN-BASE-LEXICAL-POLYSEMY-OPEN-60 (2026-12-02)

Workflow [#46833051162](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46833051162): Carpeta 1 build/type-check PASS y suite **1334/1334 PASS**; verificador DATA-65: 60 registros, 30/30 idiomas, 30 contextos físicos y 30 institucionales; JSONL SHA-256 `202cdfe5cb629208bfa34d7538a3541227185a143a804887db46ad2795d132cd`. Carpeta 2 suite **1023/1023 PASS**, auditorías de paquetes, muestras, ingesta y QA 30/97 PASS. Workflow global FAILURE por build TypeScript de Carpeta 3; interpretación, suite F3 e integración omitidas. No modificar áreas externas a Carpeta 1.


## Entrega — OWN-BASE-LEXICAL-NEAR-SYNONYMY-60 (2026-12-02)

Se incorporaron 60 pares de sinonimia aproximada contextual en los 30 idiomas base: 30 para el marco de inicio de un viaje y 30 para finalización de un informe. Cada registro contiene dos alternativas de oración completas, expresión superficial y span UTF-16; se anotan posibles matices y no se afirma identidad absoluta. Archivo `data/own-language-packs/drafts/own-original-lexical-near-synonymy-60-v0.1.0.jsonl`; ficha `docs/OWN_ORIGINAL_LEXICAL_NEAR_SYNONYMY_60.md`.

Se añadieron verificador, siete pruebas y comando `npm run verify:lexical-near-synonymy`. Prevalidación: 60 registros, 30/30 idiomas, 60 IDs, 120 oraciones alternativas y 120 spans exactos. Borradores IA; naturalidad/proximidad semántica, revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integrados. El lote suma únicamente CONTENIDO-30.


## Resultado CI — OWN-BASE-LEXICAL-NEAR-SYNONYMY-60 (2026-12-02)

Workflow [#46834006264](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46834006264): Carpeta 1 build/type-check PASS y suite **1342/1342 PASS**; DATA-66 verificó 60 pares, 30/30 idiomas, 120 oraciones alternativas, SHA-256 `6d90a863ea30f81c4ee2b01fb973559bfb253bf6b2c3eeb3c6f8321058c20725`. Carpeta 2 suite **1023/1023 PASS**, auditorías de muestras/ingesta y QA 30/97 PASS. Workflow global FAILURE por build TypeScript de Carpeta 3; interpretación cruzada, suite F3 e integración omitidas. No modificar áreas externas a Carpeta 1.


## DATA-68 — colocaciones originales en los 30 idiomas (2026-12-02)

Se añadieron 60 oraciones candidatas: 30 colocaciones verbo–objeto sobre plegar un mapa y 30 colocaciones adjetivo–sustantivo sobre niebla densa, una de cada tipo en cada idioma base. Archivo: `data/own-language-packs/drafts/own-original-collocations-60-v0.1.0.jsonl`. Ficha: `docs/OWN_ORIGINAL_COLLOCATIONS_60.md`. Verificador: `npm run verify:collocations`; pruebas: `tests/own-collocations-60.test.mjs`. Se anotan componentes separados y orden superficial por offsets UTF-16. Los textos son borradores propios asistidos por IA; la frecuencia y preferencia local no se presuponen. Revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni paquete aprobado/integrado. No incrementa DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## DATA-69 — numerales cardinales y ordinales en 30 idiomas (2026-12-02)

Se añadieron 60 oraciones candidatas originales: 30 expresiones cardinales de conteo (cuatro faroles) y 30 expresiones ordinales (tercer farol), una de cada clase en cada uno de los 30 idiomas base. Archivo: `data/own-language-packs/drafts/own-original-cardinal-ordinal-numerals-60-v0.1.0.jsonl`. Ficha: `docs/OWN_ORIGINAL_CARDINAL_ORDINAL_NUMERALS_60.md`. Verificador: `npm run verify:cardinal-ordinal`; diez pruebas en `tests/own-cardinal-ordinal-numerals-60.test.mjs`. Se anotan spans UTF-16 para numeral, nombre contado, clasificador opcional y expresión ordinal. Los clasificadores solo se registran cuando aparecen en el ejemplo; frecuencia y preferencia local no se presuponen. Borradores IA candidate, revisión competente/derechos/privacidad pendientes; no corpus humano, gold ni integración. No incrementar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## DATA-70 — referencia definida e indefinida en 30 idiomas (2026-12-02)

Se añadieron 60 oraciones candidatas originales, una pareja por cada idioma base: 30 sintagmas con referente identificable y 30 sintagmas que introducen un referente nuevo. Archivo: `data/own-language-packs/drafts/own-original-definiteness-reference-60-v0.1.0.jsonl`. Ficha: `docs/OWN_ORIGINAL_DEFINITENESS_REFERENCE_60.md`. Verificador: `npm run verify:definiteness-reference`; diez pruebas en `tests/own-definiteness-reference-60.test.mjs`. Se anotan sintagmas nominales, señal referencial cuando existe y estrategia (artículo, demostrativo, numeral/clasificador, sufijo, marca de objeto específico o cero). Los ejemplos no afirman que todas las lenguas tengan artículos ni que indefinido signifique necesariamente no específico. Borradores IA candidate; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No incrementar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## DATA-71 — preguntas directas de contenido en los 30 idiomas (2026-12-02)

Se añadieron 60 preguntas directas originales, una pregunta de agente (*quién*) y otra locativa (*dónde*) por cada idioma base. Archivo: `data/own-language-packs/drafts/own-original-direct-wh-questions-60-v0.1.0.jsonl`. Ficha: `docs/OWN_ORIGINAL_DIRECT_WH_QUESTIONS_60.md`. Verificador: `npm run verify:direct-wh-questions`; diez pruebas en `tests/own-direct-wh-questions-60.test.mjs`. Se anotan expresiones interrogativas y offsets UTF-16, rol semántico, respuesta esperada y posición superficial inicial/intermedia/final. Se distingue de los lotes existentes de preguntas polares e indirectas. Son borradores IA candidate; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No incrementar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## DATA-72 — preguntas directas de objeto y tiempo en los 30 idiomas (2026-12-02)

Se añadieron 60 preguntas directas originales, una sobre objeto (*qué*) y otra temporal (*cuándo*) por cada idioma base. Archivo: `data/own-language-packs/drafts/own-original-direct-wh-object-time-60-v0.1.0.jsonl`. Ficha: `docs/OWN_ORIGINAL_DIRECT_WH_OBJECT_TIME_60.md`. Verificador: `npm run verify:direct-wh-object-time`; diez pruebas en `tests/own-direct-wh-object-time-60.test.mjs`. Se anotan expresión interrogativa, rol semántico, respuesta esperada, posición superficial y offsets UTF-16. Amplía DATA-71 sin duplicar sus roles de agente (*quién*) ni ubicación (*dónde*). Borradores IA candidate; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No aumentar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Resultado CI conjunto — DATA-71/DATA-72 (2026-12-02)

Workflow [#46838388685](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46838388685), commit `191c4be208fc8731a037858e5eb8e423bc18c6e9`: Carpeta 1 type-check/build PASS y suite **1400/1400 PASS**. DATA-71: 60 preguntas directas, 30/30 idiomas (agente 30/ubicación 30), SHA-256 `0e8733bf2686b39242a2fddb1f853e5b91d1cc7b1aa9cc9f633b47f13f3887a6`. DATA-72: 60 preguntas directas, 30/30 idiomas (objeto 30/tiempo 30), SHA-256 `dbbcd9250f1f3ff31e39129efbad4a2731908a56b35460b1f93297f4bcce8378`. El workflow global reportó FAILURE en el build de Carpeta 3, fuera del alcance de Carpeta 1. No modificar Carpetas 2 o 3.


## DATA-73 — condicionales contrafactuales y remotos en 30 idiomas (2026-12-02)

Se añadieron 60 oraciones candidatas originales, dos por cada idioma base: 30 condicionales pasados contrafactuales candidatos y 30 condicionales hipotéticos remotos. Archivo: `data/own-language-packs/drafts/own-original-counterfactual-hypothetical-60-v0.1.0.jsonl`. Ficha: `docs/OWN_ORIGINAL_COUNTERFACTUAL_HYPOTHETICAL_60.md`. Verificador: `npm run verify:counterfactual-hypothetical`; diez pruebas en `tests/own-counterfactual-hypothetical-60.test.mjs`. Se anotan condición, consecuencia, señales y offsets UTF-16. Se distinguen explícitamente de los condicionales abiertos DATA-67; no se asume un sistema modal uniforme entre lenguas. Borradores IA candidate; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No incrementar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## DATA-74 — preguntas directas de razón y manera en los 30 idiomas (2026-12-02)

Se añadieron 60 preguntas directas originales, una de razón/causa (*por qué*) y otra de manera/método (*cómo*) por cada idioma base. Archivo: `data/own-language-packs/drafts/own-original-direct-wh-reason-manner-60-v0.1.0.jsonl`. Ficha: `docs/OWN_ORIGINAL_DIRECT_WH_REASON_MANNER_60.md`. Verificador: `npm run verify:direct-wh-reason-manner`; diez pruebas en `tests/own-direct-wh-reason-manner-60.test.mjs`. Se anotan expresión interrogativa, función semántica, tipo de respuesta, posición superficial y offsets UTF-16. Completa DATA-71/72 sin repetir agente, lugar, objeto ni tiempo. Borradores IA candidate; revisión competente, derechos y privacidad pendientes; no corpus humano, gold ni integración. No incrementar DATA-30/RUNTIME-30/COMPRENSIÓN-30.


## Resultado CI — DATA-73/DATA-74 en Carpeta 1 (2026-12-02)

Workflow [#46839951774](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/46839951774), commit probado `a4dbee6b47a5cf31da7c7a9218864fafd993411b`:

- Type-check y build independientes de Carpeta 1: **PASS**.
- Suite completa de Carpeta 1: **1420/1420 PASS**, cero fallos.
- DATA-73: verificador **PASS**, 60 registros, 30/30 idiomas, 30 pasado contrafactual + 30 hipotético remoto. SHA-256: `e0c2be901f6b0175e086af6f186288ee3e00fac2a556cb7f3c59f65767c5f933`.
- DATA-74: verificador **PASS**, 60 preguntas, 30/30 idiomas, 30 de razón + 30 de manera. SHA-256: `a251cdfa1ca227b0c0039a5914ffe5ddd342e7b9db1e15d8485d09d7292d16ae`.

El workflow global terminó en `failure` exclusivamente en el paso independiente `Type-check and build Folder 3 independently`. Carpeta 1 ya completó build y suite satisfactoriamente; no se modificaron Carpetas 2 o 3. Los datos permanecen como borradores candidatos pendientes de revisión competente, derechos y privacidad, no corpus humano, no gold y no integrados.


## Entrega — OWN-BASE-EVENT-OVERLAP-INTERRUPTION-60 (2026-12-03)

Se añadieron **60 borradores originales** en los 30 idiomas base: 30 ejemplos de solapamiento temporal entre dos eventos y 30 ejemplos de interrupción de un evento en curso. El lote incluye dos registros por idioma, IDs únicos y anotaciones de evento de fondo, evento concurrente, evento en curso, evento interruptor y señal temporal. Los spans se almacenan en unidades UTF-16.

Archivo: `data/own-language-packs/drafts/own-original-event-overlap-interruption-60-v0.1.0.jsonl`. Ficha: `docs/OWN_ORIGINAL_EVENT_OVERLAP_INTERRUPTION_60.md`. Verificador: `npm run verify:event-overlap-interruption`; pruebas: `tests/own-event-overlap-interruption-60.test.mjs`.

Prevalidación de publicación: 60 filas JSONL, 30/30 idiomas, 60 IDs únicos, 30 registros por clase. El contenido se conserva como borrador IA `candidate`; revisión nativa, derechos y privacidad pendientes, no corpus humano, no gold y sin integración a paquetes. La CI del commit que incorpora la tanda queda pendiente de resultado observable; no declarar el verificador aprobado antes de ese cierre.

**Siguiente continuación:** ampliar material original en las variantes BCP 47 específicas, con redacción ajustada al locale y sin limitarse a cambiar el tag de los textos base. Mantener separada la revisión competente por variante.


## Entrega — OWN-REGIONAL-POLITE-SERVICE-REQUEST-67 (2026-12-03)

Se añadieron **67 peticiones corteses originales candidatas**, una para cada tag regional adicional, en contexto de reserva de libros. Cada registro separa marcador de cortesía, acción solicitada y referencia temporal mediante offsets UTF-16. El contenido se redactó por locale y no se reutilizó el mismo texto con tags distintos; se mantiene como hipótesis regional no exclusiva.

Archivo: `data/own-language-packs/drafts/own-regional-polite-service-requests-67-v0.1.0.jsonl`. Ficha: `docs/OWN_REGIONAL_POLITE_SERVICE_REQUESTS_67.md`. Verificador: `npm run verify:regional-polite-service-requests`; pruebas: `tests/own-regional-polite-service-requests-67.test.mjs`.

Prevalidación posterior a publicación: 67 filas, 67 tags únicos, 67 IDs únicos, 9 tags RTL y todos los spans UTF-16 reconstruyen el texto señalado. Revisión nativa/regional, derechos y privacidad pendientes; no es corpus humano, gold ni paquete integrado. La CI de Área 1 debe confirmar el verificador antes de marcar PASS.

**Siguiente continuación:** crear candidatos regionales para otros actos de habla (ofrecimiento, rechazo atenuado, aclaración y reparación conversacional), con contenido distinto por tag. No ampliar la misma petición de reserva cambiando solo palabras ni tags.
