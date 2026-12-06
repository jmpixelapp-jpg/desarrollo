# Desarrollo activo — comprensión lingüística real de los 30 idiomas (4 de diciembre de 2026)

> **Nota de vigencia (2026-12-06):** este informe conserva decisiones técnicas y estados al 4 de diciembre. Cualquier mención a uso externo reference-only o a la prohibición general de procesar corpus externos describe el estado documental de aquella fecha y queda sustituida por docs/POLITICA_USO_CORPUS_EXTERNOS_COMPRENSION_30.md. La autorización actual no acredita que se haya adquirido o procesado ninguna fuente.

**Alcance de este informe:** desarrolla el frente lingüístico en cinco líneas técnicas, que son un subconjunto de implementación dentro de las siete capacidades normativas de [OBJETIVO_FUNCIONAL_COMPRENSION_30.md](OBJETIVO_FUNCIONAL_COMPRENSION_30.md); no reducen ni reemplazan el mandato global.

**Mandato de este frente técnico:** desarrollar de forma práctica sus cinco líneas lingüísticas, que habilitan parcialmente las siete capacidades normativas de COMPRENSIÓN-30; no las sustituyen ni reducen. No reemplazarlas por cobertura de infraestructura:

1. Comprensión morfológica y sintáctica completa.
2. Interpretación de significados según el contexto.
3. Relaciones gramaticales y semánticas.
4. Ambigüedad, expresiones idiomáticas, pragmática y matices culturales.
5. Validación lingüística independiente por hablantes competentes.

La implementación inicial está en `src/multilingual-morphosyntax-candidate-analysis.ts`: analiza borradores morfológicos/sintácticos propios, conserva spans exactos, agrupa ambigüedades, compone indicios de negación/modalidad/conectores/verbos/diálogo/referencias y genera una cola de revisión. No es todavía una gramática completa ni un resolvedor de significado. Los modismos no tienen inventario revisado y la validación humana sigue pendiente.

**Prueba de alcance:** `tests/multilingual-morphosyntax-candidate-analysis.test.mjs` cubre el registro propio de 120 borradores (2 morfológicos + 2 sintácticos por cada idioma). Todos los borradores siguen pendientes, no gold y no integrados al producto. El resultado de CI para esta tanda se registrará después de que finalice la ejecución.

**Criterio de honestidad:** la aceptación se mantiene 0/30 idiomas y 0/97 variantes hasta revisión doble independiente, adjudicación y evaluación gold. No afirmar comprensión completa por contar muestras, coincidencias léxicas, compilaciones o pruebas sintéticas.

Documento rector: [DESARROLLO_REAL_COMPRENSION_LINGUISTICA_30_IDIOMAS.md](DESARROLLO_REAL_COMPRENSION_LINGUISTICA_30_IDIOMAS.md), con estado real y backlog para las cinco capacidades.

---

# Comprensión lingüística práctica — incremento morfosintáctico, pragmático y semántico (4 de diciembre de 2026)

Se trabaja de forma explícita en las cinco prioridades obligatorias: **comprensión morfológica y sintáctica completa; interpretación de significados según el contexto; relaciones gramaticales y semánticas; ambigüedad, expresiones idiomáticas, pragmática y matices culturales; validación lingüística independiente por hablantes competentes.** Estas capacidades aún no están completas.

### Código y recursos conectados

- `src/multilingual-morphosyntax-candidate-analysis.ts`: análisis candidato de los 120 borradores morfosintácticos (30 idiomas).
- `src/multilingual-pragmatic-figurative-candidate-analysis.ts`: actos de habla, registro, cortesía y figuras candidatas; 240 borradores en 30 idiomas. El texto objetivo puede ser distinto del ejemplo de referencia.
- `src/multilingual-contextual-lexical-sense-analysis.ts`: 180 sentidos contextuales y 60 anotaciones polisémicas. Compara características normalizadas de contexto; mantiene sentidos competidores y se abstiene si no hay evidencia suficiente o si hay empate.
- `src/multilingual-lexical-relation-candidate-analysis.ts`: 60 pares de sinonimia aproximada y 60 pares de antonimia/conversión. Solo genera candidatos si ambos miembros aparecen en el documento y mantiene sus spans/contextos separados.
- `src/multilingual-comprehension-candidate-pipeline.ts`: orquestador que ejecuta los cuatro analizadores sobre un mismo snapshot, informa cobertura parcial/completa de módulos candidatos, reúne reportes y colas de revisión sin declarar comprensión confirmada.
- `tests/multilingual-comprehension-candidate-pipeline.test.mjs`: prueba los cuatro módulos juntos y la omisión explícita cuando faltan borradores.
- `tests/integration/runtime-30-unified-comprehension-candidate-pipeline.integration.test.mjs`: conecta un documento canónico de RUNTIME-30 con la tubería unificada; pendiente de un run transversal no cancelado.
- `tests/integration/runtime-30-contextual-lexical-senses.integration.test.mjs`: conecta 30 ejemplos léxicos y 60 polisémicos con RUNTIME-30 y Área 3.
- `tests/integration/runtime-30-lexical-relations.integration.test.mjs`: conecta 60 pares sinonímicos y 60 pares antonímicos/conversos con RUNTIME-30 y Área 3.

### Validación

Área 3 [CI #47451460645](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47451460645), SHA `78b28534`: **2.698/2.698 PASS**, type-check y build exitosos. Incluye el orquestador y su prueba de los cuatro módulos sobre el mismo snapshot. La integración RUNTIME-30→tubería está añadida, pero el workflow global 1→2→3 se canceló; Área 2→3 continúa en ejecución. No declarar la integración transversal aprobada.

Los 120/240/180/60 registros fuente continúan pendientes de revisión y no-gold. Ningún módulo los incorpora al producto. La aceptación sigue **0/30 idiomas y 0/97 variantes**. Modismos revisados: aún no hay inventario; la pragmática/cultura se mantiene como candidata y requiere revisión nativa regional.

---

# Actualización integrada — validación contextual y bloques estructurales (4 de diciembre de 2026)

## Desarrollo técnico en main

- HEAD: `11d52474fc9fca7277a5decbfaefaeca18b1f570`.
- `understandMultilingualDocument(snapshot)` expone `readingContext`: expedientes por acontecimiento con evidencia exacta, oración anterior/posterior, referencias pronominales, citas, hablantes candidatos, entidades coaparecidas, relaciones temporales y fragmentos causales.
- Se añadieron índices por oración/acontecimiento para escalar documentos con 300 eventos en regresión sintética.
- Se añadieron bloques estructurales delimitados por líneas en blanco o U+2029. Los saltos simples permanecen dentro del bloque. Cada expediente conserva `blockId` y evidencia del bloque; el estado es candidato, no párrafo/escena confirmado.
- Contrato y límites: [lectura contextual por acontecimiento](docs/LECTURA_CONTEXTUAL_POR_ACONTECIMIENTO_0.1.0.md).

## CI verificado

- Área 3 [#47439817460](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439817460): SUCCESS; type-check/build y **2.661/2.661 pruebas**, 0 fallos, 0 omitidas.
- Área 2→3 [#47439817511](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439817511): SUCCESS; Área 2 **1.235/1.235**, Área 3 **2.661/2.661**, integración E2E real **16/16**, sin fallos ni omisiones.
- Transversal 1→2→3 [#47439817538](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47439817538): en ejecución en la última consulta. Builds y auditorías iniciales completados; pruebas de Área 2 en curso. No declarar success hasta conclusión terminal.

## Política y aceptación

- **Registro histórico de esa ejecución:** adquisición/minería externa DATA-101/DATA-110, publicación de cola DATA-149 y auditoría de solapamiento externo terminaron `skipped`; no se incorporó corpus externo en ese run. La frase «como exige la política vigente» queda retirada: desde la reafirmación de permisos del 2026-12-06, COMPRENSIÓN-30 puede usar corpus externos como datos si cada fuente/release/finalidad supera la revisión aplicable. El resultado `skipped` describe el run, no una prohibición operativa actual.
- Intake privado de originales propios, auditoría de disponibilidad/integridad y de calidad/duplicados de recursos locales: success.
- La aceptación lingüística permanece **0/30 idiomas y 0/97 variantes**. Los tests de código, muestras sintéticas y E2E no sustituyen corpus humano original, revisión nativa, anotación doble y adjudicación.

## Próximos pasos priorizados

1. Cerrar y documentar la integración transversal #47439817538 cuando termine.
2. Conectar DTOs semánticos aprobados de Área 2 para anáforas/catáforas, discurso indirecto, participantes y papeles de predicado, conservando ambigüedad.
3. Ampliar escena y continuidad interdocumental mediante referencias explícitas y consenso de identidad.
4. Recibir originales propios con derechos/procedencia y revisores nativos por variante; ejecutar doble anotación y adjudicación.
5. Mantener 0/30 y 0/97 hasta satisfacer las puertas gold.

---

## Corrección del fixture estructural — 4 de diciembre de 2026

- El workflow Área 3 del commit bb440583ee7396bc328f22d939ae7a26cd63f1db pasó Type-check y falló 1 de 2.661 pruebas.
- El fixture tenía doble escape de nueva línea en lugar de saltos de línea reales; por eso el motor correctamente devolvió un único bloque. Se corrigen entradas/expectativas a saltos reales.
- La implementación permanece igual; se conserva la regla conservadora de separar solo por línea en blanco/U+2029. Nueva CI pendiente.

---

## Contexto por bloques estructurales — 4 de diciembre de 2026

- Añadido agrupamiento conservador de bloques delimitados por líneas en blanco o U+2029. Los saltos simples permanecen dentro del bloque.
- Cada expediente de acontecimiento conserva blockId y evidencia del bloque; el informe incluye ordinal, eventos/oraciones vinculados y contadores.
- No se etiqueta el bloque como párrafo, escena o capítulo confirmado.
- Dos regresiones nuevas: documento con dos bloques y saltos simples internos; documento sin líneas en blanco que queda en un solo bloque.
- CI para este incremento: pendiente.

---

## Incremento de escalabilidad — lectura contextual por acontecimiento (4 de diciembre de 2026)

- Se añaden índices por oración para pronombres, citas, hablantes y fragmentos causales; índices por ID para eventos y menciones de entidad; posiciones de oración precomputadas. La asignación por intervalo usa búsqueda binaria.
- Se añade regresión sintética de 300 acontecimientos y se valida que el orden de lectura conserve el encadenamiento anterior/siguiente.
- Base validada antes de esta optimización: commit `2432a8ba11c2c115638ecdc5d09a13e2f15f5e7a`, Área 3 workflow #47438924458 success, 2.658/2.658 tests.
- CI de la optimización actual: pendiente. No atribuirle todavía el resultado del commit base.

---

## Corrección de fixture de prueba — 4 de diciembre de 2026

- El workflow Área 3 del commit `e8467a0c85d2f789498a64e82902d0992851285c` pasó Type-check pero falló 1 prueba nueva: el fixture usaba `arrived`, no incluido en el lexicón de eventos inglés, así que no podía exigir un segundo candidato.
- Se sustituye por `went`, ya presente en el lexicón del proyecto. La aserción conserva su intención (dos eventos observados, orden de lectura explícito).
- CI del nuevo commit pendiente. Se conserva el fallo anterior para trazabilidad.

---

## Corrección de validación — 4 de diciembre de 2026

- Primera CI del incremento `16b86623488d9905d698f022f32285217f7c4d95` falló en Type-check (TS2345): el reporte de relaciones temporales no expone cabecera `projectId/documentId/revision`.
- Corrección aplicada en la capa nueva: cada evidencia temporal se valida individualmente contra el snapshot exacto; no se confía en metadatos inexistentes.
- Se conserva el fallo histórico y se dispara nueva CI para el commit correctivo. Aún no hay aprobación técnica terminal de esta capacidad.

---

# Actualización COMPRENSIÓN-30 — lectura contextual por acontecimiento (4 de diciembre de 2026)

## Implementación integrada en el paquete

- Se añadió `3/src/multilingual-document-reading-context.ts` v0.1.0 con `buildMultilingualDocumentReadingContext`.
- `understandMultilingualDocument(snapshot)` devuelve ahora `readingContext`, con expedientes por acontecimiento y contexto anterior/posterior, indicios pronominales, citas/hablantes candidatos, coapariciones de entidades, relaciones temporales y fragmentos causales.
- Nuevo export público desde `3/src/index.ts`.
- Pruebas: `3/tests/multilingual-document-reading-context.test.mjs`, con fixtures sintéticos originales.
- Contrato detallado: [3/docs/LECTURA_CONTEXTUAL_POR_ACONTECIMIENTO_0.1.0.md](docs/LECTURA_CONTEXTUAL_POR_ACONTECIMIENTO_0.1.0.md).

## Estado de evidencia y aceptación

- Type-check/build/tests: ejecución CI pendiente para el commit que integra esta capa; no se atribuye resultado antes de consultar el workflow.
- Los tests de esta capa prueban composición técnica y conservación de evidencia, no calidad lingüística humana.
- COMPRENSIÓN-30: permanece **0/30 idiomas y 0/97 variantes aceptados lingüísticamente** mientras falten corpus originales admitidos, revisión nativa, anotación doble y adjudicación.
- No se modifica la política de referencia externa ni se procesan corpus de terceros. Los 29 textos históricos permanecen en cuarentena.

## Próximos pasos priorizados

1. Verificar el workflow asociado al nuevo commit (type-check, build y suite completa); corregir y volver a validar si aparece algún fallo.
2. Añadir revisión de anáforas/catáforas, deixis, discurso indirecto y referencias interdocumentales solo con evidencia/DTOs explícitos.
3. Completar estructura de párrafos/escenas y ventanas contextuales sin fabricar offsets ni concatenar documentos.
4. Conectar los informes con el producto anfitrión y probar el flujo real Área 1 → Área 2 → Área 3 cuando se disponga de snapshots admitidos.
5. Mantener separados implementación técnica, cobertura sintética y aceptación lingüística humana.

---

# Actualización integrada — contexto de obra y cadenas de acontecimientos (3 de diciembre de 2026)

## Desarrollo incorporado a main

- PR [#155](https://github.com/jmpixelapp-jpg/desarrollo/pull/155) fusionada por squash; commit `cd1442e3c8937322d16fe1679ceaa52db3d6afd8`.
- `understandMultilingualProject` acepta informes narrativos por documento y compila `workContext`: inventario de capítulos, acontecimientos, relaciones temporales, vínculos causales/correlacionales e impactos.
- Añade `eventChainAudit`: topología de aristas temporales explícitas `after`/`before`, ramificación y convergencia. Mantiene aparte causalidad y correlación.
- Las evidencias se validan contra el snapshot y revisión exactos. Los capítulos sin informe permanecen inventariados. No se fusionan identidades por ID coincidente ni se infiere cronología desde el orden de entrada.
- Pruebas y ficha técnica: `3/tests/multilingual-project-understanding.test.mjs` y `3/docs/INTEGRACION_CONTEXTO_OBRA_PROYECTO_0.1.0_2026-12-03.md`.

## CI verificado

Para el HEAD exacto previo a la fusión (`df50c4e877f25936acdf630cdad8aacf02d83c4a)):

- Área 3 [#47188880864](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47188880864): **2.394/2.394 pruebas PASS**, type-check y build correctos.
- Integración Área 2→3 [#47188881073](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47188881073): **SUCCESS**, compilaciones, pruebas, auditoría QA e integración real de productores/consumidores.
- Integración transversal [#47188880719](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47188880719): **SUCCESS**, compilaciones de Áreas 1–3, tres suites y **23/23 pruebas de integración cruzada**.

Después de la fusión, Área 3 volvió a pasar en [#47189376708](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47189376708). Las ejecuciones de integración post-merge de Área 2→3 y transversal estaban en curso al registrar esta nota; no se les atribuye éxito terminal aquí.

## Puertas que permanecen abiertas

- Esta entrega acredita integración de contratos y ejecución técnica; sus fixtures de storyline son sintéticos.
- No acredita comprensión semántica validada por hablantes ni precisión/recall en corpus independientes.
- El estado de aceptación publicado por Área 1 continúa en **0/30 idiomas base y 0/97 variantes con aceptación lingüística integral**.
- La matriz de Área 3 no dispone aún de corpus humano/gold aprobado ni métricas reales completas por idioma/fenómeno. Los paquetes originales asistidos por IA de QA no sustituyen ese requisito.
- No se eleva ningún idioma, variante, gate de datos ni estado de comprensión por el mero resultado de CI.

Próximo trabajo de aceptación: recibir corpus/snapshots autorizados con procedencia y derechos, separar train/dev/test por obra, obtener anotación doble/adjudicada, y publicar métricas independientes por idioma, variante y fenómeno. Hasta entonces COMPRENSIÓN-30 sigue en desarrollo técnico, no en aceptación lingüística final.

---

## COMPRENSIÓN-30 — primera pasada documental y ejecución por capítulos (3 de diciembre de 2026)

Se incorporó en `main` una ruta ejecutable desde el escrito original completo:

- `understandMultilingualDocument(snapshot)` compone integridad Unicode, segmentación de unidades, hipótesis de límites de cláusula, conectores, negación, modalidad, señales verbales, citas y candidatos de referencia pronominal.
- La atribución de diálogo busca verbos de habla en los 30 códigos base y conserva contexto; el hablante queda sin resolver.
- El detector pronominal aporta candidatos personales, demostrativos, relativos, posesivos, reflexivos, interrogativos e indefinidos en 30 códigos base; el antecedente permanece sin resolver.
- Los informes conservan proyecto, documento, revisión, idioma, spans UTF-16, extracto literal, límites y abstenciones. Los candidatos no se elevan automáticamente a eventos, identidades, causas o hechos.
- Se registró la operación snapshot-first `multilingual-document-understanding` en el motor y la operación `multilingual-document-understanding-batch` para procesar una lista ordenada de capítulos explícitos, con resultados individuales y agregados por idioma. El batch verifica cancelación, IDs únicos y correspondencia de cada snapshot.
- Se añadió `npm run document:understand --` para entrada por archivo o stdin y para lotes JSON de capítulos.

**Validación de Área 3:** GitHub Actions [47184446375](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47184446375), commit `9b5c24d313ab92b25d8a1f27cb68e8b5526a4c41`: TypeScript, build y **2.345/2.345 pruebas aprobadas**. **Integración transversal:** [47184446445](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47184446445), mismo commit, `success`. El flujo Área 2→3 [47184446506](https://github.com/jmpixelapp-jpg/desarrollo/actions/runs/47184446506) seguía en ejecución al escribir esta entrada.

**Límite de aceptación:** esta entrega prueba el recorrido técnico de señales superficiales y el transporte por capítulo; no es todavía comprensión semántica completa, no acredita precisión nativa ni variantes regionales, y no reemplaza corpus humano/gold. Las puertas de datos reales y evaluación independiente no se modifican. Las identidades, antecedentes, agentes, hablantes, causalidad, cronología y continuidad solo pueden resolverse con evidencia/DTOs explícitos y evaluación válida.

---
# Estado de Fase 3 — Interpretación de datos originales en 30 idiomas

**Corte de auditoría:** 2026-12-02. **Estado:** analizadores en desarrollo paralelo; validación integrada pendiente de paquetes de datos de Área 2.

## Evidencia inspeccionada
- Carpeta 3 contiene analizadores y adaptadores para calidad textual, métricas de estilo y análisis narrativo.
- Los fixtures sintéticos cubren casos técnicos y no constituyen corpus humano ni validación lingüística.
- La existencia de analizadores, fixtures y pruebas no demuestra interpretación real de lotes persistidos de los 30 idiomas.
- El propietario autorizó el uso de corpus externos como datos de referencia, entrenamiento propio cuando proceda y evaluación; la autorización no cubre código, dependencias, APIs, modelos ni pesos de terceros.
- La política de desarrollo propio registra esta excepción de datos. Área 3 consume paquetes entregados por Área 2 y no realiza adquisición primaria.

## Estado de corpus externo
- Documentos externos descargados/admitidos por Área 3: **0**.
- Universal Dependencies: 30 candidatos preliminares documentados; las licencias y derechos de los textos fuente requieren aprobación por documento.
- PleIAs Common Corpus: candidato con 12 códigos coincidentes según la ficha revisada; requiere inventario versionado y licencia por documento.
- Solicitud a Área 2: registrada en docs/SOLICITUD_CORPUS_EXTERNO_A_AREA2_2026-12-02.md.
- Entrenamiento de modelo: **no ejecutado**; no se declara capacidad de entrenamiento implementada.

## Próximo trabajo
1. Consumir paquetes de corpus/snapshots autorizados que entregue Área 2, conservando ID, hash, licencia, idioma y variante.
2. Separar entrenamiento, validación y test; no usar etiquetas automáticas como gold.
3. Ejecutar análisis por idioma/fenómeno y persistir resultados trazables.
4. Registrar versión de analizador, métricas, hallazgos, errores y limitaciones.
5. Publicar matriz de los 30 idiomas con resultados reales; marcar cero donde no exista evidencia.

No declarar interpretación completada a partir de código compilado, fixtures ni ejemplos desconectados. La autorización de corpus no equivale a descarga, entrenamiento ni validación.
